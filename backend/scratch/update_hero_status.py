import os
import sys
import django

# Set up Django environment
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from products.models import Product

def update():
    print("Updating existing products to show in hero...")
    products = Product.objects.all()
    count = 0
    for product in products:
        product.show_in_hero = True
        product.save()
        print(f"Product updated: {product.title} -> show_in_hero=True")
        count += 1
    print(f"Successfully flagged {count} products for hero showcase!")

if __name__ == '__main__':
    update()
