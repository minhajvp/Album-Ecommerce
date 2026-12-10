import uuid
from django.db import models
from django.conf import settings

class NotificationLog(models.Model):
    """
    Model log capturing all dispatched user email notifications and internal studio system alerts.
    """
    NOTIFICATION_TYPES = (
        ('welcome', 'Account Welcome'),
        ('payment_success', 'Order Payment Received'),
        ('upload_confirmed', 'Upload Session Confirmed'),
        ('order_shipped', 'Order Dispatched'),
        ('order_delivered', 'Order Delivered'),
        ('admin_alert', 'Internal Studio System Alert'),
    )

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, 
        on_delete=models.CASCADE, 
        related_name='notifications',
        null=True,
        blank=True
    )
    notification_type = models.CharField(max_length=30, choices=NOTIFICATION_TYPES)
    title = models.CharField(max_length=255)
    message = models.TextField()
    email_sent = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.get_notification_type_display()} - {self.title} ({self.created_at})"
