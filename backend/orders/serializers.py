from rest_framework import serializers
from .models import Order, OrderItem
from products.serializers import ProductSerializer
from uploads.serializers import UploadSessionSerializer

class OrderItemSerializer(serializers.ModelSerializer):
    product = ProductSerializer(read_only=True)
    upload_session = UploadSessionSerializer(read_only=True)
    images_count = serializers.SerializerMethodField()

    class Meta:
        model = OrderItem
        fields = ['id', 'product', 'upload_session', 'price', 'quantity', 'color', 'images_count']

    def get_images_count(self, obj):
        if obj.upload_session:
            return obj.upload_session.images.count()
        return 0


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)
    user_email = serializers.EmailField(source='user.email', read_only=True)
    user_name = serializers.CharField(source='user.full_name', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)

    class Meta:
        model = Order
        fields = [
            'id', 'user', 'user_email', 'user_name', 'total_amount', 'status', 'status_display',
            'shipping_name', 'shipping_phone', 'shipping_email', 'shipping_address',
            'shipping_city', 'shipping_country', 'created_at', 'updated_at', 'items'
        ]
        read_only_fields = ['id', 'user', 'total_amount', 'created_at', 'updated_at', 'items']


class OrderAdminStatusUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Order
        fields = ['status']

    def validate_status(self, value):
        current_status = self.instance.status
        allowed_statuses = [choice[0] for choice in Order.STATUS_CHOICES]

        if value not in allowed_statuses:
            raise serializers.ValidationError(f"Invalid status choice: {value}")

        if current_status == value:
            return value

        # Final state check
        if current_status in ['delivered', 'cancelled']:
            raise serializers.ValidationError(f"Cannot transition order from final state '{current_status}'.")

        # Shipped order check
        if current_status == 'shipped':
            if value != 'delivered':
                raise serializers.ValidationError("Shipped orders can only transition to 'delivered'.")
            return value

        # Cancellation check
        if value == 'cancelled':
            # Cancellation allowed from any state other than shipped/delivered (which are handled above)
            return value

        # Progression check
        STATUS_ORDER = ['pending', 'paid', 'uploaded', 'in_production', 'printed', 'shipped', 'delivered']
        try:
            current_idx = STATUS_ORDER.index(current_status)
            new_idx = STATUS_ORDER.index(value)
        except ValueError:
            raise serializers.ValidationError(f"Status indexing failed for transition check.")

        if new_idx < current_idx:
            raise serializers.ValidationError(
                f"Status regression is strictly forbidden. Cannot transition from '{current_status}' back to '{value}'."
            )

        return value
