from django.utils import timezone
from rest_framework import viewsets, status, permissions
from rest_framework.decorators import action
from rest_framework.response import Response
from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework.exceptions import ValidationError as DRFValidationError
from django.db import IntegrityError

from .models import UploadSession, UploadedImage
from .serializers import UploadSessionSerializer, UploadedImageSerializer
from .services import CloudinaryUploadService

class UploadSessionViewSet(viewsets.ModelViewSet):
    """
    ViewSet for managing physical wedding album upload sessions.
    Users can create sessions, obtain Cloudinary signed signatures, register uploaded images,
    reorder, delete, and permanently confirm/lock sessions.
    """
    serializer_class = UploadSessionSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        # Enforce strict session ownership security containment:
        # Only allow users to view and modify their own upload sessions.
        # Prefetch images to avoid N+1 query problems.
        return UploadSession.objects.filter(user=self.request.user).prefetch_related('images')

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)

    @action(detail=True, methods=['post'], url_path='signature')
    def get_signature(self, request, pk=None):
        """
        Generates a secure cryptographic signature for client-side direct uploads.
        """
        session = self.get_object()
        if session.is_confirmed:
            return Response(
                {"detail": "Cannot generate upload signatures for a locked and confirmed session."},
                status=status.HTTP_400_BAD_REQUEST
            )

        signature_data = CloudinaryUploadService.generate_signature(str(session.id))
        return Response(signature_data, status=status.HTTP_200_OK)

    @action(detail=True, methods=['post'], url_path='register-image')
    def register_image(self, request, pk=None):
        """
        Registers a successfully uploaded Cloudinary image into this session.
        Verifies metadata directly via Cloudinary to prevent client spoofing.
        """
        session = self.get_object()
        if session.is_confirmed:
            return Response(
                {"detail": "Cannot register images to a locked and confirmed upload session."},
                status=status.HTTP_400_BAD_REQUEST
            )

        original_image_url = request.data.get('original_image_url')
        preview_image_url = request.data.get('preview_image_url')
        cloudinary_public_id = request.data.get('cloudinary_public_id')
        
        if not original_image_url or not preview_image_url or not cloudinary_public_id:
            return Response(
                {"detail": "Missing original_image_url, preview_image_url, or cloudinary_public_id."},
                status=status.HTTP_400_BAD_REQUEST
            )

        # 1. Enforce unique Cloudinary Public ID check
        if UploadedImage.objects.filter(cloudinary_public_id=cloudinary_public_id).exists():
            return Response(
                {"detail": "This Cloudinary image has already been registered in our system."},
                status=status.HTTP_400_BAD_REQUEST
            )

        # 2. Query Cloudinary Admin API directly to verify metadata and prevent client-side spoofing
        try:
            metadata = CloudinaryUploadService.verify_and_get_metadata(cloudinary_public_id)
        except DjangoValidationError as e:
            return Response(
                {"detail": f"Asset verification failed: {str(e)}"},
                status=status.HTTP_400_BAD_REQUEST
            )

        # 3. Size validation check directly from Cloudinary (Max 25MB)
        max_bytes = 25 * 1024 * 1024 # 25MB
        if metadata['bytes'] > max_bytes:
            return Response(
                {"detail": f"File size ({metadata['bytes'] / 1024 / 1024:.2f}MB) exceeds the maximum limit of 25MB."},
                status=status.HTTP_400_BAD_REQUEST
            )

        # 4. Format validation check directly from Cloudinary
        allowed_formats = ['jpeg', 'jpg', 'png', 'tiff', 'tif', 'webp']
        if metadata['format'] not in allowed_formats:
            return Response(
                {"detail": f"Image format '{metadata['format']}' is not supported. Allowed: JPEG, PNG, TIFF, WEBP."},
                status=status.HTTP_400_BAD_REQUEST
            )

        # 5. Resource type check
        if metadata['resource_type'] != 'image':
            return Response(
                {"detail": "Uploaded file is not an image resource type."},
                status=status.HTTP_400_BAD_REQUEST
            )

        # 6. Verify original URL matches Cloudinary secure URL
        if metadata['secure_url'] != original_image_url:
            return Response(
                {"detail": "Supplied original_image_url does not match the verified Cloudinary secure URL."},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Set display order to the end of the current sequence
        next_order = session.images.count()

        try:
            image = UploadedImage.objects.create(
                upload_session=session,
                original_image_url=original_image_url,
                preview_image_url=preview_image_url,
                cloudinary_public_id=cloudinary_public_id,
                display_order=next_order
            )
            
            # Use serializer with request context
            serializer = UploadedImageSerializer(image, context={'request': request})
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        except DjangoValidationError as e:
            return Response({"detail": str(e)}, status=status.HTTP_400_BAD_REQUEST)
        except IntegrityError:
            return Response(
                {"detail": "A database integrity collision occurred. The image might already be registered."},
                status=status.HTTP_400_BAD_REQUEST
            )

    @action(detail=True, methods=['post'], url_path='delete-image')
    def delete_image(self, request, pk=None):
        """
        Removes a draft image from the session.
        Expects 'image_id' in request body.
        """
        session = self.get_object()
        if session.is_confirmed:
            return Response(
                {"detail": "Cannot delete images from a locked and confirmed upload session."},
                status=status.HTTP_400_BAD_REQUEST
            )

        image_id = request.data.get('image_id')
        if not image_id:
            return Response(
                {"detail": "Missing image_id in request body."},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            image = session.images.get(id=image_id)
            image.delete()
            
            # Recalculate display orders to be contiguous
            images = session.images.all()
            for index, img in enumerate(images):
                if img.display_order != index:
                    img.display_order = index
                    img.save()

            return Response({"detail": "Image deleted successfully."}, status=status.HTTP_200_OK)
        except UploadedImage.DoesNotExist:
            return Response(
                {"detail": "Image not found in this upload session."},
                status=status.HTTP_404_NOT_FOUND
            )
        except DjangoValidationError as e:
            return Response({"detail": str(e)}, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=True, methods=['post'], url_path='reorder')
    def reorder_images(self, request, pk=None):
        """
        Adjusts the visual sequencing order of images in this session.
        Expects 'image_ids' as a list of UUID strings in the desired order.
        """
        session = self.get_object()
        if session.is_confirmed:
            return Response(
                {"detail": "Cannot reorder images in a locked and confirmed upload session."},
                status=status.HTTP_400_BAD_REQUEST
            )

        image_ids = request.data.get('image_ids')
        if not isinstance(image_ids, list):
            return Response(
                {"detail": "Missing or invalid image_ids in request body (must be a list)."},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Retrieve images and map them
        images_dict = {str(img.id): img for img in session.images.all()}
        
        # Verify all provided IDs exist in this session
        for img_id in image_ids:
            if img_id not in images_dict:
                return Response(
                    {"detail": f"Image ID {img_id} is not part of this upload session."},
                    status=status.HTTP_400_BAD_REQUEST
                )

        try:
            # Update display order based on index in the list
            for index, img_id in enumerate(image_ids):
                img = images_dict[img_id]
                if img.display_order != index:
                    img.display_order = index
                    img.save()

            # For any images not included in the list, place them at the end
            remaining_index = len(image_ids)
            for img_id, img in images_dict.items():
                if img_id not in image_ids:
                    img.display_order = remaining_index
                    img.save()
                    remaining_index += 1

            serializer = self.get_serializer(session)
            return Response(serializer.data, status=status.HTTP_200_OK)
        except DjangoValidationError as e:
            return Response({"detail": str(e)}, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=True, methods=['post'], url_path='confirm')
    def confirm_session(self, request, pk=None):
        """
        Permanently confirms and locks the upload session.
        Once confirmed, no additions, removals, or reorderings are allowed.
        """
        session = self.get_object()
        if session.is_confirmed:
            return Response(
                {"detail": "Upload session is already confirmed and locked."},
                status=status.HTTP_400_BAD_REQUEST
            )

        image_count = session.images.count()
        if image_count == 0:
            return Response(
                {"detail": "Cannot confirm an empty upload session. Please upload at least one image."},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Validate image count boundaries defined on the product specifications
        product = session.product
        min_photos = product.min_photo_count if product.min_photo_count is not None else 0
        max_photos = product.max_photo_count if product.max_photo_count is not None else 100

        if image_count < min_photos:
            return Response(
                {"detail": f"This album requires a minimum of {min_photos} photos. You have only uploaded {image_count}."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if image_count > max_photos:
            return Response(
                {"detail": f"This album allows a maximum of {max_photos} photos. You have uploaded {image_count}."},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            session.is_confirmed = True
            session.status = 'confirmed'
            session.confirmed_at = timezone.now()
            session.save()

            serializer = self.get_serializer(session)
            return Response(serializer.data, status=status.HTTP_200_OK)
        except DjangoValidationError as e:
            return Response({"detail": str(e)}, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=True, methods=['post'], url_path='register-logo')
    def register_logo(self, request, pk=None):
        """
        Registers a successfully uploaded Cloudinary logo image into this session.
        Verifies metadata directly via Cloudinary to prevent client spoofing.
        """
        session = self.get_object()
        if session.is_confirmed:
            return Response(
                {"detail": "Cannot register a logo to a locked and confirmed upload session."},
                status=status.HTTP_400_BAD_REQUEST
            )

        original_image_url = request.data.get('original_image_url')
        preview_image_url = request.data.get('preview_image_url')
        cloudinary_public_id = request.data.get('cloudinary_public_id')
        
        if not original_image_url or not preview_image_url or not cloudinary_public_id:
            return Response(
                {"detail": "Missing original_image_url, preview_image_url, or cloudinary_public_id."},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Verify directly via Cloudinary Admin API
        try:
            metadata = CloudinaryUploadService.verify_and_get_metadata(cloudinary_public_id)
        except DjangoValidationError as e:
            return Response(
                {"detail": f"Asset verification failed: {str(e)}"},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Max 25MB check
        max_bytes = 25 * 1024 * 1024
        if metadata['bytes'] > max_bytes:
            return Response(
                {"detail": "File size exceeds the maximum limit of 25MB."},
                status=status.HTTP_400_BAD_REQUEST
            )

        session.logo_image_url = original_image_url
        session.logo_preview_url = preview_image_url
        session.logo_cloudinary_public_id = cloudinary_public_id
        session.save()

        serializer = self.get_serializer(session)
        return Response(serializer.data, status=status.HTTP_200_OK)

    @action(detail=True, methods=['post'], url_path='delete-logo')
    def delete_logo(self, request, pk=None):
        """
        Removes the registered logo from the session.
        """
        session = self.get_object()
        if session.is_confirmed:
            return Response(
                {"detail": "Cannot delete a logo from a locked and confirmed upload session."},
                status=status.HTTP_400_BAD_REQUEST
            )

        session.logo_image_url = None
        session.logo_preview_url = None
        session.logo_cloudinary_public_id = None
        session.save()

        serializer = self.get_serializer(session)
        return Response(serializer.data, status=status.HTTP_200_OK)
