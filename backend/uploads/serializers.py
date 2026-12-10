from rest_framework import serializers
from django.core.exceptions import ValidationError
from .models import UploadSession, UploadedImage
from products.serializers import ProductSerializer

class UploadedImageSerializer(serializers.ModelSerializer):
    class Meta:
        model = UploadedImage
        fields = [
            'id',
            'upload_session',
            'original_image_url',
            'preview_image_url',
            'cloudinary_public_id',
            'display_order',
            'uploaded_at'
        ]
        read_only_fields = ['id', 'uploaded_at']

    def validate_cloudinary_public_id(self, value):
        # Prevent registering duplicates
        if UploadedImage.objects.filter(cloudinary_public_id=value).exists():
            raise serializers.ValidationError("An image with this Cloudinary public ID is already registered.")
        return value

    def validate(self, attrs):
        session = attrs.get('upload_session')
        if not session and self.instance:
            session = self.instance.upload_session

        # Ensure requesting user owns the session
        request = self.context.get('request')
        if request and session and session.user != request.user:
            raise serializers.ValidationError("You do not have permission to modify this upload session.")

        if session and session.is_confirmed:
            raise serializers.ValidationError("Cannot modify images in a confirmed upload session.")
            
        return attrs


class UploadSessionSerializer(serializers.ModelSerializer):
    images = UploadedImageSerializer(many=True, read_only=True)
    product_details = ProductSerializer(source='product', read_only=True)
    user_email = serializers.EmailField(source='user.email', read_only=True)

    class Meta:
        model = UploadSession
        fields = [
            'id',
            'user',
            'user_email',
            'product',
            'product_details',
            'status',
            'is_confirmed',
            'confirmed_at',
            'logo_image_url',
            'logo_preview_url',
            'logo_cloudinary_public_id',
            'created_at',
            'updated_at',
            'images'
        ]
        read_only_fields = [
            'id',
            'user',
            'is_confirmed',
            'confirmed_at',
            'created_at',
            'updated_at',
            'images'
        ]

    def validate(self, attrs):
        if self.instance and self.instance.is_confirmed:
            raise serializers.ValidationError("This upload session is locked and cannot be updated.")
        return attrs
