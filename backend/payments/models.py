import uuid
from django.db import models
from orders.models import Order

class Payment(models.Model):
    """
    Model storing transaction details for wedding album client orders,
    integrating payment receipts, amounts, and statuses from external gateways (e.g. MyFatoorah).
    """
    STATUS_CHOICES = (
        ('pending', 'Pending'),
        ('success', 'Success'),
        ('failed', 'Failed'),
    )

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name='payments')
    
    # Gateway specific reference numbers
    payment_id = models.CharField(max_length=255, unique=True, null=True, blank=True, help_text="MyFatoorah PaymentId")
    invoice_id = models.CharField(max_length=255, null=True, blank=True, help_text="MyFatoorah InvoiceId")
    
    amount = models.DecimalField(max_digits=10, decimal_places=3, help_text="Transaction amount in Kuwaiti Dinar (KD)")
    status = models.CharField(max_length=30, choices=STATUS_CHOICES, default='pending')
    payment_gateway = models.CharField(max_length=100, default='MyFatoorah')
    
    raw_response = models.TextField(null=True, blank=True, help_text="Raw payload returned by gateway for auditable records.")
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"Payment {self.id} (Order {self.order.id}) - {self.status} - KD {self.amount}"
