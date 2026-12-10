import os
import sys
import django
import cloudinary
import cloudinary.api

# Set up Django environment
sys.path.append(r'c:\Users\MSI PC\Desktop\Data\NextJs\Album-Ecommerce\backend')
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

def list_presets():
    print("Connecting to Cloudinary to query upload presets...")
    try:
        # List upload presets
        presets = cloudinary.api.upload_presets()
        print("Success! Presets retrieved:")
        for preset in presets.get('presets', []):
            print(f" - Name: {preset.get('name')}, Unsigned: {preset.get('unsigned')}, Folder: {preset.get('folder')}")
        if not presets.get('presets'):
            print("No presets found in this Cloudinary account.")
    except Exception as e:
        print(f"Error querying presets: {str(e)}")

if __name__ == '__main__':
    list_presets()
