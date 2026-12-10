import os
import sys
import django

# Setup Django environment
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from django.contrib.auth import get_user_model
from orders.models import Order
from rest_framework.exceptions import ValidationError
from orders.serializers import OrderAdminStatusUpdateSerializer

User = get_user_model()

def test_state_machine():
    print("=== TESTING SYSTEM OPERATIONS & STATUS MACHINE ===")
    
    # Get or create a test customer
    user, created = User.objects.get_or_create(
        email='test_ops_customer@aurum.com',
        defaults={
            'full_name': 'Sarah Al-Sabah',
            'phone_number': '+965 9999 1111',
            'is_active': True
        }
    )
    if created:
        user.set_password('ops_pass_123')
        user.save()
        print("Created test client profiles.")

    # Create an order
    order = Order.objects.create(
        user=user,
        total_amount=285.000,
        status='pending',
        shipping_name='Sarah Al-Sabah',
        shipping_phone='+965 9999 1111',
        shipping_email='test_ops_customer@aurum.com',
        shipping_address='Al-Hamra Tower, Floor 50',
        shipping_city='Kuwait City',
        shipping_country='Kuwait'
    )
    print(f"Created draft transaction: #{order.id} with status: {order.status}")

    # 1. Test standard progression: pending -> paid
    print("\n1. Testing standard progression: pending -> paid...")
    serializer = OrderAdminStatusUpdateSerializer(order, data={'status': 'paid'}, partial=True)
    if serializer.is_valid():
        serializer.save()
        print(f"SUCCESS: Order transitioned to: {order.status}")
    else:
        print("FAIL: Validation rejected valid pending->paid transition.", serializer.errors)

    # 2. Test status regression: paid -> pending (Must fail!)
    print("\n2. Testing status regression: paid -> pending...")
    serializer = OrderAdminStatusUpdateSerializer(order, data={'status': 'pending'}, partial=True)
    try:
        serializer.is_valid(raise_exception=True)
        print("FAIL: Validation allowed paid->pending regression!")
    except ValidationError as e:
        print("SUCCESS: Status regression correctly blocked:", e.detail)

    # 3. Test skipping/advancing multiple steps: paid -> printed
    print("\n3. Testing advance: paid -> printed...")
    serializer = OrderAdminStatusUpdateSerializer(order, data={'status': 'printed'}, partial=True)
    if serializer.is_valid():
        serializer.save()
        print(f"SUCCESS: Advanced multiple steps forward to: {order.status}")
    else:
        print("FAIL: Advanced check failed:", serializer.errors)

    # 4. Test cancellation from active state
    print("\n4. Testing cancellation: printed -> cancelled...")
    serializer = OrderAdminStatusUpdateSerializer(order, data={'status': 'cancelled'}, partial=True)
    if serializer.is_valid():
        serializer.save()
        print(f"SUCCESS: Cancelled from active state: {order.status}")
    else:
        print("FAIL: Cancellation check failed:", serializer.errors)

    # 5. Test changing status from final cancelled state (Must fail!)
    print("\n5. Testing transition from final state cancelled -> paid...")
    serializer = OrderAdminStatusUpdateSerializer(order, data={'status': 'paid'}, partial=True)
    try:
        serializer.is_valid(raise_exception=True)
        print("FAIL: Allowed transition from final state cancelled!")
    except ValidationError as e:
        print("SUCCESS: State machine correctly locked final state:", e.detail)

    # Cleanup
    order.delete()
    print("\n=== SYSTEM METRICS VERIFICATION COMPLETE ===")

if __name__ == '__main__':
    test_state_machine()
