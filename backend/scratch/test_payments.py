import os
import sys
import django
from decimal import Decimal
from unittest.mock import patch

# Set up Django environment
sys.path.append(r'c:\Users\MSI PC\Desktop\Data\NextJs\Album-Ecommerce\backend')
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from django.contrib.auth import get_user_model
from rest_framework.test import APIRequestFactory, force_authenticate
from products.models import Product
from uploads.models import UploadSession, UploadedImage
from orders.models import Order, OrderItem
from payments.models import Payment
from payments.views import CheckoutView, PaymentCallbackView
from payments.services import MyFatoorahService

User = get_user_model()

def test_payments_and_orders():
    print("====================================================")
    print("STARTING E-COMMERCE CORE & PAYMENT INTEGRATION TESTS")
    print("====================================================")

    # 1. Scaffolding Users
    client, _ = User.objects.get_or_create(
        email="payment_client@aurum.com",
        defaults={"full_name": "Payment Client", "phone_number": "+96555555555", "is_active": True}
    )
    intruder, _ = User.objects.get_or_create(
        email="intruder_client@aurum.com",
        defaults={"full_name": "Intruder Client", "phone_number": "+96566666666", "is_active": True}
    )
    for u in [client, intruder]:
        if not u.password:
            u.set_password("SecureAtelier123")
            u.save()

    # Proactive cleanup of any leftover test records
    print("Performing proactive database cleanup for stale test records...")
    for s in UploadSession.objects.filter(user__in=[client, intruder]):
        if s.is_confirmed:
            s.is_confirmed = False
            s.save()
    UploadedImage.objects.filter(cloudinary_public_id="valid_image_ref_id_999").delete()
    UploadSession.objects.filter(user__in=[client, intruder]).delete()
    Order.objects.filter(shipping_email="payment_client@aurum.com").delete()
    Order.objects.filter(shipping_name="Ahmad Al-Sabah").delete()
    Payment.objects.filter(invoice_id="987654").delete()
    Payment.objects.filter(payment_id="100200300").delete()
    print("Proactive cleanup completed.")

    # 2. Scaffolding Product
    product = Product.objects.first()
    if not product:
        product = Product.objects.create(
            title="Premium Platinum Wedding Album",
            slug="premium-platinum-wedding-album",
            short_description="Atelier premium gold collection.",
            base_price=Decimal("380.000"),
            is_active=True
        )

    # 3. Create a Confirmed/Locked UploadSession for client
    session = UploadSession.objects.create(user=client, product=product, status='draft')
    # Add a dummy image so session confirmation check passes
    UploadedImage.objects.create(
        upload_session=session,
        original_image_url="https://res.cloudinary.com/aurum/image/upload/v1234/valid.jpg",
        preview_image_url="https://res.cloudinary.com/aurum/image/upload/c_scale/v1234/valid.jpg",
        cloudinary_public_id="valid_image_ref_id_999",
        display_order=1
    )
    # Confirm & lock the session
    session.is_confirmed = True
    session.status = 'confirmed'
    session.save()
    print(f"\n1. Scaffolding Confirmed Upload Session for Client: ID={session.id}")

    # ====================================================
    # TEST 1: INITIATING CHECKOUT WITH VALID SPECIFICATIONS
    # ====================================================
    print("\n[TEST 1] Initiating checkout process via CheckoutView...")
    factory = APIRequestFactory()
    
    checkout_payload = {
        "shipping_name": "Ahmad Al-Sabah",
        "shipping_phone": "+96590000001",
        "shipping_email": "payment_client@aurum.com",
        "shipping_address": "Salmiya, Block 4, Street 15, House 12",
        "shipping_city": "Hawalli",
        "shipping_country": "Kuwait",
        "cart_items": [
            {
                "product_id": str(product.id),
                "quantity": 1,
                "upload_session_id": str(session.id)
            }
        ],
        "callback_url": "http://localhost:3000/checkout/success",
        "error_url": "http://localhost:3000/checkout/error"
    }

    request = factory.post('/api/v1/payments/checkout/', checkout_payload, format='json')
    force_authenticate(request, user=client)
    checkout_view = CheckoutView.as_view()

    # Mock ExecutePayment endpoint
    mock_execute_success = {
        "success": True,
        "payment_url": "https://demo.myfatoorah.com/KWD/payment/0100223344",
        "invoice_id": 987654,
        "raw_response": "{'InvoiceId': 987654, 'InvoiceStatus': 'Pending'}"
    }

    with patch.object(MyFatoorahService, 'execute_payment', return_value=mock_execute_success):
        response = checkout_view(request)
        print(f"   Checkout status response: {response.status_code}")
        if response.status_code == 201:
            print("   SUCCESS: Order processed and payment URL fetched successfully.")
            order_id = response.data['order_id']
            invoice_id = response.data['invoice_id']
            print(f"   Created Order ID: {order_id}, Invoice ID: {invoice_id}")
        else:
            print(f"   FAILED: Checkout failed! Response: {response.data}")
            sys.exit(1)

    # Validate Order Details
    created_order = Order.objects.get(id=order_id)
    print(f"   Verifying Order details: total_amount={created_order.total_amount} KD, status={created_order.status}")
    assert created_order.total_amount == product.base_price, "Total amount mismatch"
    assert created_order.status == 'pending', "Order status should initially be pending"
    
    # Check that OrderItem maps to the UploadSession correctly
    order_item = created_order.items.first()
    assert order_item.upload_session == session, "OrderItem is not hard-linked to UploadSession"
    print("   SUCCESS: Order and OrderItem database mapping verified.")

    # ====================================================
    # TEST 2: SECURE CALLBACK VERIFICATION BY INTRUDER (EXPECTED FAILURE)
    # ====================================================
    print("\n[TEST 2] Verifying payment callback security boundaries...")
    callback_view = PaymentCallbackView.as_view()
    
    # Mock successful gateway payment status response
    mock_status_success = {
        "success": True,
        "invoice_id": 987654,
        "transaction_status": "Success",
        "raw_response": "{'InvoiceId': 987654, 'TransactionStatus': 'Success'}"
    }

    # Intruder tries to trigger payment verification for Ahmad's order
    request_intruder = factory.post('/api/v1/payments/callback/', {"payment_id": "100200300"}, format='json')
    force_authenticate(request_intruder, user=intruder)

    with patch.object(MyFatoorahService, 'get_payment_status', return_value=mock_status_success):
        response_intruder = callback_view(request_intruder)
        print(f"   Intruder callback verification response: {response_intruder.status_code}")
        if response_intruder.status_code == 403:
            print("   SUCCESS: Payment verification callback rejected intruder requests.")
        else:
            print(f"   FAILED: Intruder breached payment status callback! Response: {response_intruder.data}")
            sys.exit(1)

    # ====================================================
    # TEST 3: PROPER CALLBACK VERIFICATION & STATUS TRANSITION
    # ====================================================
    print("\n[TEST 3] Verifying callback for client payment & database transition...")
    request_client = factory.post('/api/v1/payments/callback/', {"payment_id": "100200300"}, format='json')
    force_authenticate(request_client, user=client)

    with patch.object(MyFatoorahService, 'get_payment_status', return_value=mock_status_success):
        response_client = callback_view(request_client)
        print(f"   Client callback verification response: {response_client.status_code}")
        if response_client.status_code == 200:
            print("   SUCCESS: Callback request processed.")
            # Verify final database status updates
            created_order.refresh_from_db()
            print(f"   Updated Order Status: {created_order.status} ({created_order.get_status_display()})")
            
            # CRITICAL HARD-LINKED TRANSITION CHECK: Since the order item was associated with a CONFIRMED upload session,
            # its status must progress directly to 'uploaded' rather than remaining in 'paid'
            assert created_order.status == 'uploaded', f"Expected order status to progress to 'uploaded', got '{created_order.status}'"
            print("   SUCCESS: Hard-linked mapping verified! Order transitioned directly from pending -> uploaded.")
            
            # Verify Payment transaction logs
            payment_log = Payment.objects.get(invoice_id=str(invoice_id))
            assert payment_log.status == 'success', f"Expected payment log success, got '{payment_log.status}'"
            print(f"   Payment log status: {payment_log.status}")
        else:
            print(f"   FAILED: Payment callback verification failed! Response: {response_client.data}")
            sys.exit(1)

    # ====================================================
    # TEST 4: PAYMENT IDEMPOTENCY PROTECTION
    # ====================================================
    print("\n[TEST 4] Verifying duplicate payment callback idempotency & state protection...")
    
    # Simulate an administrative state change to order (e.g. In Production)
    created_order.status = 'in_production'
    created_order.save()
    print("   Simulating order status shift to 'in_production'...")

    # Trigger second callback trigger
    request_duplicate = factory.post('/api/v1/payments/callback/', {"payment_id": "100200300"}, format='json')
    force_authenticate(request_duplicate, user=client)

    with patch.object(MyFatoorahService, 'get_payment_status', return_value=mock_status_success):
        response_duplicate = callback_view(request_duplicate)
        print(f"   Duplicate callback response status: {response_duplicate.status_code}")
        if response_duplicate.status_code == 200:
            print(f"   Duplicate callback response payload: {response_duplicate.data}")
            assert "already" in response_duplicate.data.get('message', '').lower()
            print("   SUCCESS: Duplicate call ignored cleanly with a friendly idempotency notice.")
            
            # Ensure order status did NOT get overridden back to 'uploaded'
            created_order.refresh_from_db()
            assert created_order.status == 'in_production', f"Expected status to stay 'in_production', got '{created_order.status}'"
            print("   SUCCESS: Order status is protected and did not undergo state regression.")
        else:
            print(f"   FAILED: Duplicate callback failed! Response: {response_duplicate.data}")
            sys.exit(1)

    # ====================================================
    # CLEAN UP
    # ====================================================
    print("\n4. Performing clean-up of test order & transaction database assets...")
    Payment.objects.filter(invoice_id=str(invoice_id)).delete()
    created_order.delete()
    # Before deleting session/images, temporarily reset the confirmed status to bypass locked session check
    session.is_confirmed = False
    session.save()
    UploadedImage.objects.filter(cloudinary_public_id="valid_image_ref_id_999").delete()
    session.delete()
    print("   Clean-up completed.")

    print("\n====================================================")
    print("ALL PAYMENTS & E-COMMERCE CORE TESTS PASSED SUCCESSFULLY!")
    print("====================================================")

if __name__ == "__main__":
    test_payments_and_orders()
