import uuid
from django.db import models
from django.conf import settings
from products.models import Product
from uploads.models import UploadSession

class Order(models.Model):
    """
    Hardened Order model to support physical wedding album transactions and shipping.
    Links to a user and tracks the overall order status and payment.
    """
    STATUS_CHOICES = (
        ('pending', 'Pending Payment'),
        ('paid', 'Paid / Upload Pending'),
        ('uploaded', 'Photos Uploaded'),
        ('in_production', 'In Production'),
        ('printed', 'Printed'),
        ('shipped', 'Shipped'),
        ('delivered', 'Delivered'),
        ('cancelled', 'Cancelled'),
    )

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='orders')
    
    # Kuwaiti Dinar (KD) precision: e.g. 999.999
    total_amount = models.DecimalField(max_digits=10, decimal_places=3)
    status = models.CharField(max_length=30, choices=STATUS_CHOICES, default='pending')
    
    # Shipping details captured during checkout
    shipping_name = models.CharField(max_length=255, blank=True)
    shipping_phone = models.CharField(max_length=50, blank=True)
    shipping_email = models.EmailField(blank=True)
    shipping_address = models.TextField(blank=True)
    shipping_city = models.CharField(max_length=100, blank=True)
    shipping_country = models.CharField(max_length=100, default='Kuwait')
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"Order {self.id} - {self.get_status_display()} - KD {self.total_amount}"


class OrderItem(models.Model):
    """
    Line item for a premium order, mapping an album product, standard or custom specifications,
    and linking to the specific photographic print UploadSession.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name='items')
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name='order_items')
    
    # Link to physical print photographic uploads
    upload_session = models.OneToOneField(
        UploadSession, 
        on_delete=models.SET_NULL, 
        null=True, 
        blank=True, 
        related_name='order_item'
    )
    
    # Captured price per item to safeguard against future catalog adjustments
    price = models.DecimalField(max_digits=10, decimal_places=3)
    quantity = models.PositiveIntegerField(default=1)
    
    # Selected color specification
    color = models.CharField(max_length=255, blank=True, null=True)

    def __str__(self):
        return f"Item {self.id} for Order {self.order.id} - {self.product.title}"
