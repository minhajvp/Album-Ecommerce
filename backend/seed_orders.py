import os
import sys
import django
from django.utils import timezone

# Set up Django environment
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from django.contrib.auth import get_user_model
from products.models import Product
from uploads.models import UploadSession, UploadedImage
from orders.models import Order, OrderItem

User = get_user_model()

def seed_orders():
    print("=== SEEDING PREMIUM MOCK ORDERS ===")
    
    # 1. Gather target testing users
    target_emails = ['minhajvp.work@gmail.com', 'admin@qalbums.com']
    users = []
    for email in target_emails:
        try:
            u = User.objects.get(email=email)
            users.append(u)
            print(f"Found active testing user: {email}")
        except User.DoesNotExist:
            print(f"User {email} not found. Skipping.")
            
    if not users:
        # Fallback to any user if target ones are missing
        all_users = User.objects.all()
        if all_users.exists():
            users = [all_users.first()]
            print(f"No specific target users found. Seeding for fallback user: {users[0].email}")
        else:
            print("No users found in database. Please register an account first.")
            return

    # 2. Gather products
    products = list(Product.objects.all())
    if not products:
        print("No products found in catalog. Please seed products first via 'python seed_products.py'.")
        return
    
    silk_album = next((p for p in products if "Silk" in p.title), products[0])
    velvet_album = next((p for p in products if "Velvet" in p.title), products[0])
    linen_album = next((p for p in products if "Linen" in p.title), products[0])

    mock_photos = [
        "https://images.unsplash.com/photo-1519741497674-611481863552?q=80&w=800",
        "https://images.unsplash.com/photo-1519225495810-7512c696505a?q=80&w=800",
        "https://images.unsplash.com/photo-1532712938310-34cb3982ef74?q=80&w=800",
        "https://images.unsplash.com/photo-1465495976277-4387d4b0b4c6?q=80&w=800",
        "https://images.unsplash.com/photo-1511285560929-80b456fea0bc?q=80&w=800",
    ]

    for user in users:
        print(f"\nSeeding orders for user: {user.email}...")
        
        # Clean existing orders for this user to keep it clean and predictable
        Order.objects.filter(user=user).delete()
        UploadSession.objects.filter(user=user).delete()
        
        # ----------------------------------------------------
        # Order 1: Paid / Upload Pending (status: paid)
        # ----------------------------------------------------
        o1 = Order.objects.create(
            user=user,
            total_amount=silk_album.base_price,
            status='paid',
            shipping_name=f"{user.full_name or 'Keepsake Client'}",
            shipping_phone="+965 5500 4400",
            shipping_email=user.email,
            shipping_address="Al-Hamra Premium Corporate Suites, Floor 42, sharq",
            shipping_city="Kuwait City",
            shipping_country="Kuwait"
        )
        
        # For 'paid' status, the upload session is typically in draft (or not confirmed yet)
        s1 = UploadSession.objects.create(
            user=user,
            product=silk_album,
            status='draft',
            is_confirmed=False
        )
        
        OrderItem.objects.create(
            order=o1,
            product=silk_album,
            upload_session=s1,
            price=silk_album.base_price,
            quantity=1
        )
        print(f" -> Created Order 1 (Paid / Upload Pending) - UUID: {o1.id}")

        # ----------------------------------------------------
        # Order 2: Photos Uploaded / Print Queue (status: uploaded)
        # ----------------------------------------------------
        o2 = Order.objects.create(
            user=user,
            total_amount=velvet_album.base_price,
            status='uploaded',
            shipping_name=f"{user.full_name or 'Keepsake Client'}",
            shipping_phone="+965 6600 5500",
            shipping_email=user.email,
            shipping_address="Bayan Block 4, Street 12, Avenue 3",
            shipping_city="Hawally",
            shipping_country="Kuwait"
        )
        
        s2 = UploadSession.objects.create(
            user=user,
            product=velvet_album,
            status='draft',
            is_confirmed=False
        )
        
        # Seed images into the draft session first to pass locked constraints validation
        for idx, img_url in enumerate(mock_photos):
            UploadedImage.objects.create(
                upload_session=s2,
                original_image_url=img_url,
                preview_image_url=img_url,
                cloudinary_public_id=f"seed_o2_{user.id.hex[:6]}_{idx}",
                display_order=idx
            )
            
        # Lock and confirm session now
        s2.status = 'confirmed'
        s2.is_confirmed = True
        s2.confirmed_at = timezone.now()
        s2.save()
        
        OrderItem.objects.create(
            order=o2,
            product=velvet_album,
            upload_session=s2,
            price=velvet_album.base_price,
            quantity=1
        )
        print(f" -> Created Order 2 (Photos Uploaded & Locked) - UUID: {o2.id}")

        # ----------------------------------------------------
        # Order 3: In Production (status: in_production)
        # ----------------------------------------------------
        o3 = Order.objects.create(
            user=user,
            total_amount=linen_album.base_price,
            status='in_production',
            shipping_name=f"{user.full_name or 'Keepsake Client'}",
            shipping_phone="+965 9900 8800",
            shipping_email=user.email,
            shipping_address="Salwa Block 11, Street 25, House 9",
            shipping_city="Hawally",
            shipping_country="Kuwait"
        )
        
        s3 = UploadSession.objects.create(
            user=user,
            product=linen_album,
            status='draft',
            is_confirmed=False
        )
        
        for idx, img_url in enumerate(mock_photos[:3]):
            UploadedImage.objects.create(
                upload_session=s3,
                original_image_url=img_url,
                preview_image_url=img_url,
                cloudinary_public_id=f"seed_o3_{user.id.hex[:6]}_{idx}",
                display_order=idx
            )
            
        s3.status = 'confirmed'
        s3.is_confirmed = True
        s3.confirmed_at = timezone.now()
        s3.save()
        
        OrderItem.objects.create(
            order=o3,
            product=linen_album,
            upload_session=s3,
            price=linen_album.base_price,
            quantity=1
        )
        print(f" -> Created Order 3 (In Production) - UUID: {o3.id}")

        # ----------------------------------------------------
        # Order 4: Shipped (status: shipped)
        # ----------------------------------------------------
        o4 = Order.objects.create(
            user=user,
            total_amount=silk_album.base_price,
            status='shipped',
            shipping_name=f"{user.full_name or 'Keepsake Client'}",
            shipping_phone="+965 7700 6600",
            shipping_email=user.email,
            shipping_address="Jabriya Block 8, Street 101, Floor 2",
            shipping_city="Hawally",
            shipping_country="Kuwait"
        )
        
        s4 = UploadSession.objects.create(
            user=user,
            product=silk_album,
            status='draft',
            is_confirmed=False
        )
        
        for idx, img_url in enumerate(mock_photos[:4]):
            UploadedImage.objects.create(
                upload_session=s4,
                original_image_url=img_url,
                preview_image_url=img_url,
                cloudinary_public_id=f"seed_o4_{user.id.hex[:6]}_{idx}",
                display_order=idx
            )
            
        s4.status = 'confirmed'
        s4.is_confirmed = True
        s4.confirmed_at = timezone.now()
        s4.save()
        
        OrderItem.objects.create(
            order=o4,
            product=silk_album,
            upload_session=s4,
            price=silk_album.base_price,
            quantity=1
        )
        print(f" -> Created Order 4 (Keepsake Shipped) - UUID: {o4.id}")

        # ----------------------------------------------------
        # Order 5: Delivered & Completed (status: delivered)
        # ----------------------------------------------------
        o5 = Order.objects.create(
            user=user,
            total_amount=velvet_album.base_price + linen_album.base_price,
            status='delivered',
            shipping_name=f"{user.full_name or 'Keepsake Client'}",
            shipping_phone="+965 2200 1100",
            shipping_email=user.email,
            shipping_address="Mishref Block 2, Street 3, House 44",
            shipping_city="Hawally",
            shipping_country="Kuwait"
        )
        
        s5 = UploadSession.objects.create(
            user=user,
            product=velvet_album,
            status='draft',
            is_confirmed=False
        )
        
        for idx, img_url in enumerate(mock_photos):
            UploadedImage.objects.create(
                upload_session=s5,
                original_image_url=img_url,
                preview_image_url=img_url,
                cloudinary_public_id=f"seed_o5_{user.id.hex[:6]}_{idx}",
                display_order=idx
            )
            
        s5.status = 'confirmed'
        s5.is_confirmed = True
        s5.confirmed_at = timezone.now()
        s5.save()
        
        OrderItem.objects.create(
            order=o5,
            product=velvet_album,
            upload_session=s5,
            price=velvet_album.base_price,
            quantity=1
        )
        
        OrderItem.objects.create(
            order=o5,
            product=linen_album,
            upload_session=None, # Multi-product item with deferred upload
            price=linen_album.base_price,
            quantity=1
        )
        print(f" -> Created Order 5 (Keepsake Delivered & Completed) - UUID: {o5.id}")

    print("\nSuccessfully seeded all mock physical wedding album orders!")

if __name__ == '__main__':
    seed_orders()
