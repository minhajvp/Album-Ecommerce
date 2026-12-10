import os
import sys
import django
import requests
import io
import time
import cloudinary.utils

# Set up Django environment
sys.path.append(r'c:\Users\MSI PC\Desktop\Data\NextJs\Album-Ecommerce\backend')
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from uploads.services import CloudinaryUploadService

def run_test(use_preset, preset_name=None):
    print(f"\n--- TESTING WITH use_preset={use_preset}, preset_name={preset_name} ---")
    session_id = "test-session-12345"
    timestamp = int(time.time())
    folder = f"wedding_albums/originals/{session_id}"
    
    # Parameters that need to be signed.
    params_to_sign = {
        'folder': folder,
        'timestamp': timestamp,
    }
    
    if use_preset:
        params_to_sign['upload_preset'] = preset_name
        
    api_secret = cloudinary.config().api_secret
    api_key = cloudinary.config().api_key
    cloud_name = cloudinary.config().cloud_name
    
    signature = cloudinary.utils.api_sign_request(params_to_sign, api_secret)
    
    # Prepare fields
    payload = {
        'api_key': api_key,
        'timestamp': str(timestamp),
        'signature': signature,
        'folder': folder,
    }
    if use_preset:
        payload['upload_preset'] = preset_name

    # Dummy image file
    file_data = {
        'file': ('test.png', io.BytesIO(b'\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x06\x00\x00\x00\x1f\x15\xc4\x89\x00\x00\x00\rIDATx\x9cc\xfc\xcf\xc0\x00\x00\x03\x01\x01\x00\x18\xdd\x8d\xb0\x00\x00\x00\x00IEND\xaeB`\x82'), 'image/png')
    }

    url = f"https://api.cloudinary.com/v1_1/{cloud_name}/image/upload"
    
    try:
        response = requests.post(url, data=payload, files=file_data)
        print(f"Status Code: {response.status_code}")
        print("Response Body:")
        print(response.text)
    except Exception as e:
        print(f"Request failed: {str(e)}")

if __name__ == '__main__':
    # Test 1: With ml_default
    run_test(use_preset=True, preset_name='ml_default')
    
    # Test 2: Without any preset
    run_test(use_preset=False)
