import hmac
import hashlib
import base64
import json
import logging
from decimal import Decimal
from django.conf import settings
from django.db import transaction
from rest_framework import status, permissions
from rest_framework.views import APIView
from rest_framework.response import Response
from orders.models import Order, OrderItem
from products.models import Product
from .models import Payment
from .serializers import CheckoutSerializer
from .services import MyFatoorahService

logger = logging.getLogger(__name__)

class CheckoutView(APIView):
    """
    Endpoint validating the cart specifications, saving the order,
    and initiating the MyFatoorah sandbox payment session.
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, *args, **kwargs):
        serializer = CheckoutSerializer(data=request.data, context={'request': request})
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        validated_data = serializer.validated_data
        cart_items = validated_data['cart_items']
        password = validated_data.get('password')

        if password:
            if len(password) < 8:
                return Response(
                    {"detail": "Password must be at least 8 characters long."},
                    status=status.HTTP_400_BAD_REQUEST
                )
            request.user.set_password(password)
            request.user.save()

        try:
            with transaction.atomic():
                # 1. Calculate total order value using safe Decimal formats with 3-decimal KWD precision
                total_amount = Decimal('0.000')
                items_to_create = []

                for item in cart_items:
                    product = Product.objects.get(id=item['product_id'])
                    qty = Decimal(str(item['quantity']))
                    line_price = (product.base_price * qty).quantize(Decimal('0.001'))
                    total_amount = (total_amount + line_price).quantize(Decimal('0.001'))

                    items_to_create.append({
                        'product': product,
                        'price': product.base_price.quantize(Decimal('0.001')),
                        'quantity': item['quantity'],
                        'upload_session_id': item.get('upload_session_id'),
                        'color': item.get('color')
                    })

                # 2. Record draft order details
                order = Order.objects.create(
                    user=request.user,
                    total_amount=total_amount,
                    status='pending',
                    shipping_name=validated_data['shipping_name'],
                    shipping_phone=validated_data['shipping_phone'],
                    shipping_email=validated_data['shipping_email'],
                    shipping_address=validated_data['shipping_address'],
                    shipping_city=validated_data['shipping_city'],
                    shipping_country=validated_data.get('shipping_country', 'Kuwait')
                )

                # 3. Create items
                for line in items_to_create:
                    OrderItem.objects.create(
                        order=order,
                        product=line['product'],
                        price=line['price'],
                        quantity=line['quantity'],
                        upload_session_id=line['upload_session_id'],
                        color=line['color']
                    )

            # Redirection triggers callback verify points
            callback_url = request.data.get('callback_url') or "http://localhost:3000/checkout/success"
            error_url = request.data.get('error_url') or "http://localhost:3000/checkout/failed"
            
            # Dynamically attach order_id parameter to URLs for easy client identification
            if '?' in callback_url:
                callback_url = f"{callback_url}&order_id={order.id}"
            else:
                callback_url = f"{callback_url}?order_id={order.id}"
                
            if '?' in error_url:
                error_url = f"{error_url}&order_id={order.id}"
            else:
                error_url = f"{error_url}?order_id={order.id}"

            payment_result = MyFatoorahService.execute_payment(order, callback_url, error_url)

            if payment_result['success']:
                # Save pending transaction log
                Payment.objects.create(
                    order=order,
                    invoice_id=str(payment_result['invoice_id']),
                    amount=order.total_amount,
                    status='pending',
                    raw_response=payment_result['raw_response']
                )

                return Response({
                    "order_id": str(order.id),
                    "total_amount": str(order.total_amount),
                    "payment_url": payment_result['payment_url'],
                    "invoice_id": payment_result['invoice_id']
                }, status=status.HTTP_201_CREATED)
            else:
                # If gateway fails to respond, delete order or mark as failed
                order.delete()
                return Response(
                    {"detail": f"MyFatoorah gateway failure: {payment_result['error']}"},
                    status=status.HTTP_400_BAD_REQUEST
                )

        except Exception as e:
            return Response(
                {"detail": f"Checkout processing encountered a failure: {str(e)}"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


class PaymentCallbackView(APIView):
    """
    Endpoint verifying MyFatoorah transactions via sandbox status lookup.
    Automatically transitions order statuses and locks session references securely.
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, *args, **kwargs):
        payment_id = request.data.get('payment_id')
        if not payment_id:
            return Response(
                {"detail": "Missing payment_id in request payload."},
                status=status.HTTP_400_BAD_REQUEST
            )

        # 1. Fetch transaction metrics from MyFatoorah
        status_result = MyFatoorahService.get_payment_status(payment_id)
        if not status_result['success']:
            return Response(
                {"detail": f"Could not verify transaction status: {status_result['error']}"},
                status=status.HTTP_400_BAD_REQUEST
            )

        invoice_id = str(status_result['invoice_id'])
        transaction_status = status_result['transaction_status']

        try:
            # 2. Match transaction log in database (Fast-path check outside atomic block)
            payment_check = Payment.objects.filter(invoice_id=invoice_id).select_related('order').first()
            if not payment_check:
                return Response(
                    {"detail": f"Payment record matching invoice {invoice_id} not found in database."},
                    status=status.HTTP_404_NOT_FOUND
                )

            # Prevent security/ownership breaches
            if payment_check.order.user != request.user:
                return Response(
                    {"detail": "Payment verification rejected: Access Denied."},
                    status=status.HTTP_403_FORBIDDEN
                )

            # Idempotency early-exit: already processed successful payments should be ignored safely
            if payment_check.status == 'success':
                return Response({
                    "order_id": str(payment_check.order.id),
                    "status": payment_check.order.status,
                    "status_display": payment_check.order.get_status_display(),
                    "amount": str(payment_check.amount),
                    "shipping_name": payment_check.order.shipping_name,
                    "message": "Payment has already been successfully processed and recorded."
                }, status=status.HTTP_200_OK)

            with transaction.atomic():
                # Lock row to prevent race conditions during concurrent callback execution
                payment = Payment.objects.select_for_update().select_related('order').filter(id=payment_check.id).first()
                if not payment:
                    return Response(
                        {"detail": "Payment record was deleted or locking failed."},
                        status=status.HTTP_404_NOT_FOUND
                    )

                # Recheck status under lock
                if payment.status == 'success':
                    return Response({
                        "order_id": str(payment.order.id),
                        "status": payment.order.status,
                        "status_display": payment.order.get_status_display(),
                        "amount": str(payment.amount),
                        "shipping_name": payment.order.shipping_name,
                        "message": "Payment has already been successfully processed and recorded."
                    }, status=status.HTTP_200_OK)

                # 3. Handle payment transition
                if transaction_status in ["Success", "Succss"]:
                    payment.status = 'success'
                    payment.payment_id = payment_id
                    payment.raw_response = status_result['raw_response']
                    payment.save()

                    # Determine final Order status based on upload session availability
                    order = payment.order
                    has_confirmed_upload = False

                    # Check if any order line items have an associated confirmed upload session
                    for item in order.items.all():
                        if item.upload_session and item.upload_session.is_confirmed:
                            has_confirmed_upload = True
                            # Force the upload session status to remain in confirmed
                            session = item.upload_session
                            if session.status != 'confirmed':
                                session.status = 'confirmed'
                                session.save()

                    # If spreads were locked before payment, move straight to 'uploaded' or 'paid'
                    # Safely check order status to prevent status regression (overwrite)
                    if order.status == 'pending':
                        if has_confirmed_upload:
                            order.status = 'uploaded'
                        else:
                            order.status = 'paid'
                        order.save()

                    return Response({
                        "order_id": str(order.id),
                        "status": order.status,
                        "status_display": order.get_status_display(),
                        "amount": str(payment.amount),
                        "shipping_name": order.shipping_name
                    }, status=status.HTTP_200_OK)
                else:
                    # Update transaction log as failed
                    payment.status = 'failed'
                    payment.payment_id = payment_id
                    payment.raw_response = status_result['raw_response']
                    payment.save()

                    return Response(
                        {"detail": f"Transaction failed at MyFatoorah gateway portal: {transaction_status}"},
                        status=status.HTTP_400_BAD_REQUEST
                    )

        except Exception as e:
            return Response(
                {"detail": f"Payment verification encountered a failure: {str(e)}"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


class PaymentWebhookView(APIView):
    """
    Cryptographically verified server-to-server webhook endpoint handling MyFatoorah notifications.
    Validates signature with HMAC-SHA256, performs authoritative server status lookups,
    and updates orders using robust transaction locking (select_for_update).
    """
    permission_classes = [permissions.AllowAny]

    def post(self, request, *args, **kwargs):
        # 1. Cryptographic Webhook Authenticity Verification
        webhook_secret = getattr(settings, 'MYFATOORAH_WEBHOOK_SECRET', None)
        
        if not webhook_secret:
            if not settings.DEBUG:
                logger.error("MyFatoorah webhook received but MYFATOORAH_WEBHOOK_SECRET is not configured in production settings.")
                return Response(
                    {"detail": "Webhook signature verification key is unconfigured on server."},
                    status=status.HTTP_500_INTERNAL_SERVER_ERROR
                )
            else:
                logger.warning("MYFATOORAH_WEBHOOK_SECRET is not configured. Skipping signature verification in local DEBUG mode.")
        else:
            received_signature = request.headers.get('MyFatoorah-Signature') or request.headers.get('myfatoorah-signature')
            if not received_signature:
                logger.warning("Webhook rejection: Missing 'MyFatoorah-Signature' header.")
                return Response(
                    {"detail": "Missing cryptographic signature header."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            # Compute HMAC SHA256 signature from raw body
            raw_body = request.body
            secret_bytes = webhook_secret.encode('utf-8')
            hash_object = hmac.new(secret_bytes, msg=raw_body, digestmod=hashlib.sha256)
            computed_signature = base64.b64encode(hash_object.digest()).decode('utf-8')

            # Constant-time comparison to prevent timing side-channel attacks
            if not hmac.compare_digest(computed_signature, received_signature):
                logger.warning("Webhook rejection: Signature mismatch.")
                return Response(
                    {"detail": "Cryptographic signature validation failed."},
                    status=status.HTTP_401_UNAUTHORIZED
                )

        # 2. Parse payload safely
        try:
            payload = json.loads(request.body.decode('utf-8'))
        except Exception as e:
            logger.error(f"Webhook received invalid JSON body format: {str(e)}")
            return Response(
                {"detail": "Invalid JSON request payload format."},
                status=status.HTTP_400_BAD_REQUEST
            )

        event_name = payload.get('Event', {}).get('Name')
        if event_name != 'PAYMENT_STATUS_CHANGED':
            logger.info(f"MyFatoorah Webhook: Ignoring unhandled event type: {event_name}")
            return Response(
                {"message": f"Webhook event '{event_name}' received and safely ignored."},
                status=status.HTTP_200_OK
            )

        # Retrieve PaymentId from standard nested transaction structure
        data_block = payload.get('Data', {})
        transaction_block = data_block.get('Transaction', {})
        payment_id = transaction_block.get('PaymentId') or data_block.get('PaymentId')

        if not payment_id:
            logger.error("Webhook payload structure missing PaymentId or transaction metadata block.")
            return Response(
                {"detail": "Missing PaymentId parameter in webhook data structure."},
                status=status.HTTP_400_BAD_REQUEST
            )

        # 3. Double-Safety verification using backend-authoritative MyFatoorah API lookup
        # This completely guarantees we do not rely on potentially spoofed payload body fields.
        logger.info(f"Querying authoritative gateway lookup for webhook payment status. Payment ID: {payment_id}")
        status_result = MyFatoorahService.get_payment_status(payment_id)
        if not status_result['success']:
            logger.error(f"Authoritative check failed for payment {payment_id}: {status_result['error']}")
            return Response(
                {"detail": f"Failed to retrieve transaction status from authoritative gateway: {status_result['error']}"},
                status=status.HTTP_400_BAD_REQUEST
            )

        invoice_id = str(status_result['invoice_id'])
        transaction_status = status_result['transaction_status']

        try:
            # 4. Match local payment record (fast pre-check without DB lock)
            payment_check = Payment.objects.filter(invoice_id=invoice_id).select_related('order').first()
            if not payment_check:
                logger.error(f"No payment record matching invoice_id: {invoice_id} exists in local database.")
                return Response(
                    {"detail": f"Payment session with invoice ID {invoice_id} is unregistered locally."},
                    status=status.HTTP_404_NOT_FOUND
                )

            # Idempotency early exit (webhook might get retried)
            if payment_check.status == 'success':
                logger.info(f"Webhook idempotent early exit: Payment invoice {invoice_id} has already been processed successfully.")
                return Response(
                    {"message": "Webhook has already processed this successful payment transaction."},
                    status=status.HTTP_200_OK
                )

            # 5. Row-locking transaction block to prevent concurrent webhook/redirect callback races
            with transaction.atomic():
                payment = Payment.objects.select_for_update().select_related('order').filter(id=payment_check.id).first()
                if not payment:
                    logger.error("Acquiring payment lock failed or row was deleted concurrently.")
                    return Response(
                        {"detail": "Concurrent conflict: Payment record lock failed."},
                        status=status.HTTP_404_NOT_FOUND
                    )

                # Recheck status under locked state to ensure safety
                if payment.status == 'success':
                    logger.info("Payment was marked successful by another thread while acquiring lock.")
                    return Response(
                        {"message": "Webhook has already processed this successful payment transaction."},
                        status=status.HTTP_200_OK
                    )

                # Enforce payment state changes safely
                if transaction_status in ["Success", "Succss"]:
                    payment.status = 'success'
                    payment.payment_id = payment_id
                    payment.raw_response = status_result['raw_response']
                    payment.save()

                    # Propagate changes to parent Order status
                    order = payment.order
                    has_confirmed_upload = False

                    # Check if any associated files are ready
                    for item in order.items.all():
                        if item.upload_session and item.upload_session.is_confirmed:
                            has_confirmed_upload = True
                            session = item.upload_session
                            if session.status != 'confirmed':
                                session.status = 'confirmed'
                                session.save()

                    if order.status == 'pending':
                        if has_confirmed_upload:
                            order.status = 'uploaded'
                        else:
                            order.status = 'paid'
                        order.save()
                        logger.info(f"Order {order.id} status successfully transitioned to '{order.status}' via webhook verification.")

                    return Response(
                        {
                            "message": "Payment verified and order status transitioned successfully.",
                            "status": order.status,
                            "order_id": str(order.id)
                        },
                        status=status.HTTP_200_OK
                    )
                else:
                    payment.status = 'failed'
                    payment.payment_id = payment_id
                    payment.raw_response = status_result['raw_response']
                    payment.save()
                    logger.warning(f"Payment invoice {invoice_id} failed verification at gateway. Gateway Status: {transaction_status}")

                    return Response(
                        {
                            "message": f"Payment verification complete. Gateway returned negative result: {transaction_status}.",
                            "status": payment.order.status
                        },
                        status=status.HTTP_200_OK
                    )

        except Exception as e:
            logger.exception(f"Unhandled critical exception during webhook processing: {str(e)}")
            return Response(
                {"detail": f"Internal database error encountered while processing webhook: {str(e)}"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


class PaymentResumeView(APIView):
    """
    Endpoint allowing clients to resume payment for a previously created pending order.
    Regenerates a secure MyFatoorah hosted session URL for payment completion.
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, *args, **kwargs):
        order_id = request.data.get('order_id')
        if not order_id:
            return Response(
                {"detail": "Missing order_id in request payload."},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            # 1. Fetch order and verify ownership
            order = Order.objects.get(id=order_id, user=request.user)
            
            # 2. Block if already paid
            if order.status != 'pending':
                return Response(
                    {"detail": f"This order has status '{order.status}' and cannot be paid again."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            # 3. Call MyFatoorah gateway
            callback_url = request.data.get('callback_url') or "http://localhost:3000/checkout/success"
            error_url = request.data.get('error_url') or "http://localhost:3000/checkout/failed"

            # Dynamically attach order_id parameter to URLs for easy client identification
            if '?' in callback_url:
                callback_url = f"{callback_url}&order_id={order.id}"
            else:
                callback_url = f"{callback_url}?order_id={order.id}"
                
            if '?' in error_url:
                error_url = f"{error_url}&order_id={order.id}"
            else:
                error_url = f"{error_url}?order_id={order.id}"

            payment_result = MyFatoorahService.execute_payment(order, callback_url, error_url)

            if payment_result['success']:
                # Save pending transaction log (or update if already exists)
                Payment.objects.update_or_create(
                    order=order,
                    invoice_id=str(payment_result['invoice_id']),
                    defaults={
                        'amount': order.total_amount,
                        'status': 'pending',
                        'raw_response': payment_result['raw_response']
                    }
                )

                return Response({
                    "order_id": str(order.id),
                    "total_amount": str(order.total_amount),
                    "payment_url": payment_result['payment_url'],
                    "invoice_id": payment_result['invoice_id']
                }, status=status.HTTP_200_OK)
            else:
                return Response(
                    {"detail": f"MyFatoorah gateway failure: {payment_result['error']}"},
                    status=status.HTTP_400_BAD_REQUEST
                )

        except Order.DoesNotExist:
            return Response(
                {"detail": "Order not found or you are not authorized to view it."},
                status=status.HTTP_404_NOT_FOUND
            )
        except Exception as e:
            return Response(
                {"detail": f"Payment resumption encountered a failure: {str(e)}"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

