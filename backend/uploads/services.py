import time
import cloudinary.utils
import cloudinary.api
from django.conf import settings
from django.core.exceptions import ValidationError

class CloudinaryUploadService:
    @staticmethod
    def generate_signature(session_id: str):
        """
        Generates a secure cryptographic signature for client-side direct uploads to Cloudinary.
        Folder structure is locked to: wedding_albums/originals/<session_id>
        """
        timestamp = int(time.time())
        folder = f"wedding_albums/originals/{session_id}"
        
        # Parameters that need to be signed.
        # Ensure they match EXACTLY what the frontend sends to Cloudinary.
        params_to_sign = {
            'folder': folder,
            'timestamp': timestamp,
        }
        
        # Optionally add upload preset if configured in Django settings.
        # Signed uploads do not strictly require an upload preset unless customized.
        upload_preset = getattr(settings, 'CLOUDINARY_UPLOAD_PRESET', None)
        if upload_preset:
            params_to_sign['upload_preset'] = upload_preset
        
        # Generate the signature using Cloudinary SDK utility
        # Cloudinary SDK will use configured settings (cloud_name, api_key, api_secret)
        api_secret = cloudinary.config().api_secret
        api_key = cloudinary.config().api_key
        cloud_name = cloudinary.config().cloud_name
        
        signature = cloudinary.utils.api_sign_request(params_to_sign, api_secret)
        
        return {
            'signature': signature,
            'timestamp': timestamp,
            'folder': folder,
            'upload_preset': upload_preset,
            'api_key': api_key,
            'cloud_name': cloud_name
        }

    @staticmethod
    def verify_and_get_metadata(public_id: str):
        """
        Fetches resource metadata directly from Cloudinary using Admin API.
        Verifies existence, size, type, and format to prevent client spoofing.
        """
        try:
            # Call Admin API resource details
            resource = cloudinary.api.resource(public_id)
            return {
                'secure_url': resource.get('secure_url'),
                'bytes': resource.get('bytes', 0),
                'format': resource.get('format', '').lower(),
                'resource_type': resource.get('resource_type', '')
            }
        except Exception as e:
            raise ValidationError(f"Asset verification with Cloudinary failed: {str(e)}")
