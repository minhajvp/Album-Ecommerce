import os
import sys
import django
import requests

# Set up Django environment
sys.path.append(r'c:\Users\MSI PC\Desktop\Data\NextJs\Album-Ecommerce\backend')
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from payments.services import MyFatoorahService

class DummyUser:
    email = "test@example.com"
    def get_full_name(self):
        return "Test Customer"

class DummyOrder:
    id = "12345"
    shipping_name = "Ahmad Al-Sabah"
    shipping_phone = "55555555"
    shipping_email = "ahmad@example.com"
    total_amount = 135.000
    user = DummyUser()

def run_test():
    import os
    from django.conf import settings
    from pathlib import Path
    base_dir = Path(__file__).resolve().parent.parent
    env_path = base_dir / '.env'
    print(f"DEBUG: Reading .env file from path: {env_path}")
    if env_path.exists():
        with open(env_path, 'r') as f:
            print("DEBUG: .env content:")
            print(f.read())
    else:
        print("DEBUG: .env file does not exist at that path!")
    print(f"DEBUG: settings.MYFATOORAH_API_TOKEN = {settings.MYFATOORAH_API_TOKEN}")
    print(f"DEBUG: os.environ.get('MYFATOORAH_API_TOKEN') = {os.environ.get('MYFATOORAH_API_TOKEN')}")
    print("Executing MyFatoorah ExecutePayment manually to see raw HTTP response...")
    order = DummyOrder()
    callback_url = "http://localhost:3000/checkout/success"
    error_url = "http://localhost:3000/checkout/error"
    
    url = f"{MyFatoorahService._get_base_url()}/v2/ExecutePayment"
    payload = {
        "CustomerName": order.shipping_name,
        "DisplayCurrencyIso": "KWD",
        "CustomerMobile": order.shipping_phone,
        "CustomerEmail": order.shipping_email,
        "InvoiceValue": float(order.total_amount),
        "CallBackUrl": callback_url,
        "ErrorUrl": error_url,
        "Language": "en",
        "NotificationOption": "LNK",
    }
    
    # Test 1: With Environment Token
    headers = MyFatoorahService._get_headers()
    print("--- Test 1: With Environment Token ---")
    print("Headers Authorization:", headers.get("Authorization")[:30] + "...")
    try:
        response = requests.post(url, json=payload, headers=headers, timeout=15)
        print(f"Status Code: {response.status_code}")
        print("Response Text:", response.text)
    except Exception as e:
        print(f"Request failed: {str(e)}")

    # Test 2: With Fallback Sandbox Token
    print("\n--- Test 2: With Fallback Sandbox Token ---")
    fallback_headers = {
        "Content-Type": "application/json",
        "Authorization": f"Bearer {MyFatoorahService.execute_payment.__globals__['MYFATOORAH_TEST_TOKEN']}"
    }
    print("Headers Authorization:", fallback_headers.get("Authorization")[:30] + "...")
    try:
        response = requests.post(url, json=payload, headers=fallback_headers, timeout=15)
        print(f"Status Code: {response.status_code}")
        print("Response Text:", response.text)
    except Exception as e:
        print(f"Request failed: {str(e)}")

if __name__ == '__main__':
    run_test()
