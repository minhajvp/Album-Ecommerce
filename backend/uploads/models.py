import uuid
from django.db import models
from django.conf import settings
from django.core.exceptions import ValidationError
from products.models import Product

class UploadSession(models.Model):
    """
    Model representing a premium user physical wedding album photos upload session.
    A session is linked to a user and the selected album product.
    Confirmed upload sessions are permanently locked from modifications.
    """
    STATUS_CHOICES = (
        ('draft', 'Draft'),
        ('uploading', 'Uploading'),
        ('confirmed', 'Confirmed'),
    )

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='upload_sessions')
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name='upload_sessions')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='draft')
    is_confirmed = models.BooleanField(default=False)
    confirmed_at = models.DateTimeField(blank=True, null=True)

    # Optional logo engraving support
    logo_image_url = models.URLField(max_length=1000, blank=True, null=True, help_text="Preserved high-resolution print-quality logo image.")
    logo_preview_url = models.URLField(max_length=1000, blank=True, null=True, help_text="Optimized, low-resolution thumbnail preview of the logo.")
    logo_cloudinary_public_id = models.CharField(max_length=255, blank=True, null=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"Upload Session {self.id} ({self.status}) for {self.user.email}"

    def clean(self):
        # Enforce is_confirmed sync with status confirmed
        if self.is_confirmed and self.status != 'confirmed':
            self.status = 'confirmed'
        super().clean()


class UploadedImage(models.Model):
    """
    Model representing high-quality print images uploaded inside an UploadSession.
    Stores separate links for the original high-resolution print image and the optimized preview.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    upload_session = models.ForeignKey(UploadSession, on_delete=models.CASCADE, related_name='images')
    original_image_url = models.URLField(max_length=1000, help_text="Preserved high-resolution print-quality image.")
    preview_image_url = models.URLField(max_length=1000, help_text="Optimized, low-resolution thumbnail preview for browser displaying.")
    cloudinary_public_id = models.CharField(max_length=255, unique=True, db_index=True)
    display_order = models.IntegerField(default=0)
    uploaded_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['display_order', 'uploaded_at']

    def __str__(self):
        return f"Image {self.id} (Order {self.display_order}) in Session {self.upload_session.id}"

    def save(self, *args, **kwargs):
        # Block saves if the parent upload session is locked
        if self.upload_session.is_confirmed:
            raise ValidationError("Cannot modify or add images to a locked and confirmed upload session.")
        
        # Enforce maximum of 100 images per session on creation
        if self._state.adding:
            current_count = self.upload_session.images.count()
            if current_count >= 100:
                raise ValidationError("Maximum image limit of 100 has been reached for this session.")
                
        super().save(*args, **kwargs)

    def delete(self, *args, **kwargs):
        # Block deletes if the parent upload session is locked
        if self.upload_session.is_confirmed:
            raise ValidationError("Cannot remove images from a locked and confirmed upload session.")
        super().delete(*args, **kwargs)
