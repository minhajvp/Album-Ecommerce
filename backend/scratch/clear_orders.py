import os
import sys
import django

# Set up Django environment
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from orders.models import Order, OrderItem
from uploads.models import UploadSession, UploadedImage

def clear_orders():
    print("Clearing all OrderItems...")
    OrderItem.objects.all().delete()
    print("Clearing all Orders...")
    Order.objects.all().delete()
    print("Clearing all UploadedImages...")
    UploadedImage.objects.all().delete()
    print("Clearing all UploadSessions...")
    UploadSession.objects.all().delete()
    print("Database cleared successfully!")

if __name__ == '__main__':
    clear_orders()
