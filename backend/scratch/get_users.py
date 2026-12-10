import os
import sys
import django

# Setup Django environment
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from django.contrib.auth import get_user_model
User = get_user_model()

print("Listing all staff / superuser accounts in the database:")
staff_users = User.objects.filter(is_staff=True)
if not staff_users.exists():
    print("No staff users found. Let's list all users instead:")
    all_users = User.objects.all()
    for u in all_users:
        print(f"Email: {u.email}, Full Name: {u.full_name}, Phone: {u.phone_number}, Staff: {u.is_staff}, Active: {u.is_active}")
else:
    for u in staff_users:
        print(f"Email: {u.email}, Full Name: {u.full_name}, Phone: {u.phone_number}, Staff: {u.is_staff}, Active: {u.is_active}")
