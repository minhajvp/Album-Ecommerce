import os
import sys
import django

# Setup Django environment
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from django.contrib.auth import get_user_model
User = get_user_model()

email = 'admin@qalbums.com'
password = 'AdminQAlbums2026!'

# Check if admin already exists
user, created = User.objects.get_or_create(
    email=email,
    defaults={
        'full_name': 'Admin Q Albums',
        'phone_number': '+965 9999 0000',
        'is_staff': True,
        'is_superuser': True,
        'is_active': True
    }
)

if created:
    user.set_password(password)
    user.save()
    print(f"SUCCESS: Created superuser '{email}' with password '{password}'")
else:
    # If already exists, reset staff status and password to make sure it is valid
    user.is_staff = True
    user.is_superuser = True
    user.is_active = True
    user.set_password(password)
    user.save()
    print(f"SUCCESS: Reset password and staff status for existing user '{email}' to '{password}'")
