from rest_framework import serializers
from orders.models import Order, OrderItem
from products.models import Product
from uploads.models import UploadSession

class CartItemSerializer(serializers.Serializer):
    """
    Sub-serializer representing an album line item inside the customer's cart.
    """
    product_id = serializers.UUIDField(required=True)
    quantity = serializers.IntegerField(min_value=1, default=1)
    upload_session_id = serializers.UUIDField(required=False, allow_null=True)
    color = serializers.CharField(required=False, allow_blank=True, allow_null=True)

    def validate_product_id(self, value):
        if not Product.objects.filter(id=value, is_active=True).exists():
            raise serializers.ValidationError("This premium collection product is inactive or not found.")
        return value

    def validate_upload_session_id(self, value):
        if value:
            # Enforce that the upload session exists, is confirmed, is not empty, and is not already associated with an order
            try:
                session = UploadSession.objects.get(id=value)
                if not session.is_confirmed or session.status != 'confirmed':
                    raise serializers.ValidationError("Cannot link an unconfirmed upload session to an order.")
                if session.images.count() == 0:
                    raise serializers.ValidationError("Cannot link an empty upload session to an order.")
                if hasattr(session, 'order_item'):
                    raise serializers.ValidationError("This upload session is already associated with another order.")
            except UploadSession.DoesNotExist:
                raise serializers.ValidationError("Linked photographic upload session does not exist.")
        return value


class CheckoutSerializer(serializers.Serializer):
    """
    Serializer capturing physical wedding album shipping credentials and cart lists,
    verifying constraints prior to order and gateway initiation.
    """
    shipping_name = serializers.CharField(max_length=255, required=True)
    shipping_phone = serializers.CharField(max_length=50, required=True)
    shipping_email = serializers.EmailField(required=True)
    shipping_address = serializers.CharField(required=True)
    shipping_city = serializers.CharField(max_length=100, required=True)
    shipping_country = serializers.CharField(max_length=100, default='Kuwait', required=False)
    password = serializers.CharField(required=False, allow_blank=True, allow_null=True)
    
    cart_items = CartItemSerializer(many=True, required=True, allow_empty=False)

    def validate(self, attrs):
        user = self.context['request'].user
        # Enforce that any uploaded sessions linked in cart_items belong explicitly to the requesting user
        for item in attrs.get('cart_items', []):
            session_id = item.get('upload_session_id')
            if session_id:
                session = UploadSession.objects.get(id=session_id)
                if session.user != user:
                    raise serializers.ValidationError(
                        f"Ownership mismatch: Photographic session {session_id} does not belong to your account."
                    )
        return attrs
