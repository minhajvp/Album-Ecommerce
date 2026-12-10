import logging
import requests
from django.conf import settings

logger = logging.getLogger(__name__)

# Standard MyFatoorah Sandbox Configuration
MYFATOORAH_TEST_TOKEN = (
    "rLtt6JWvbUaE97ANFI7ujKB3aNEXNuV9yFUPuTNQIu4A1Ia7A9p3o97nmx9_c3p0wPh59y12Kx5i0j77mL37aG1Hdfc81g62"
    "y61UHwNWyHrR75TUNyS5qjZO5szsW6Gqhp9wzM9VWpg87XUzJ75TiWycpFYLI85_Af3gtoUTGCXT35RdiIMFHNGAxQkNH1g"
    "4V1a3eDIglCHjaN1KclrSp25rfG4Csp1iQpvz6L3IBM_JA1s21cMv9LE5C9nH5nd0GHg1OI74nFQwt3cxs7Re1A4SkaK18J"
    "DYYRIapwcLxF56c1t15g5wZ7mvg1C_5_E212S61J24KBt9C5ooms91375sg124115ss1e21151ss"
)
MYFATOORAH_TEST_BASE_URL = "https://apitest.myfatoorah.com"

class MyFatoorahService:
    """
    Service helper integrating with Kuwait's MyFatoorah Sandbox payment gateway API.
    Handles executing payment flows and querying transaction statuses.
    """
    
    @staticmethod
    def _get_headers():
        # Load custom token from environment settings if specified, otherwise fall back to standard sandbox token
        token = getattr(settings, 'MYFATOORAH_API_TOKEN', MYFATOORAH_TEST_TOKEN)
        return {
            "Content-Type": "application/json",
            "Authorization": f"Bearer {token}"
        }

    @staticmethod
    def _get_base_url():
        base_url = getattr(settings, 'MYFATOORAH_BASE_URL', MYFATOORAH_TEST_BASE_URL)
        return base_url.rstrip('/') if base_url else ""

    @classmethod
    def execute_payment(cls, order, callback_url: str, error_url: str):
        """
        Calls MyFatoorah's /v2/SendPayment endpoint to generate a secure hosted checkout session URL.
        """
        url = f"{cls._get_base_url()}/v2/SendPayment"
        
        # Sanitize CustomerMobile: must be digits-only and maximum 11 characters
        raw_phone = order.shipping_phone or "00000000"
        digits_phone = "".join(c for c in raw_phone if c.isdigit())
        if digits_phone.startswith('00'):
            digits_phone = digits_phone[2:]
        if len(digits_phone) > 11:
            digits_phone = digits_phone[-11:]
        if not digits_phone:
            digits_phone = "00000000"

        # Enforce MyFatoorah payload specs
        payload = {
            "CustomerName": order.shipping_name or order.user.get_full_name() or "Premium Customer",
            "DisplayCurrencyIso": "KWD",
            "CustomerMobile": digits_phone,
            "CustomerEmail": order.shipping_email or order.user.email,
            "InvoiceValue": float(order.total_amount),
            "CallBackUrl": callback_url,
            "ErrorUrl": error_url,
            "Language": "en",
            "NotificationOption": "LNK", # Send Link via callback URL directly
        }


        try:
            logger.info(f"Initiating MyFatoorah payment session for Order {order.id}. Amount: KD {order.total_amount}")
            response = requests.post(url, json=payload, headers=cls._get_headers(), timeout=15)
            
            try:
                response_json = response.json()
            except ValueError:
                logger.error(f"MyFatoorah execute payment returned non-JSON response (Status {response.status_code}): {response.text}")
                return {
                    "success": False,
                    "error": f"Gateway returned invalid response format (Status {response.status_code}).",
                    "raw_response": response.text
                }
            
            if response.status_code == 200 and response_json.get("IsSuccess") is True:
                data = response_json.get("Data", {})
                return {
                    "success": True,
                    "payment_url": data.get("InvoiceURL") or data.get("PaymentURL"),
                    "invoice_id": data.get("InvoiceId"),
                    "raw_response": response.text
                }

            else:
                logger.error(f"MyFatoorah execute payment failed (Status {response.status_code}): {response.text}")
                return {
                    "success": False,
                    "error": response_json.get("Message") or f"Gateway failed to initialize transaction (Status {response.status_code}).",
                    "raw_response": response.text
                }
        except Exception as e:
            logger.exception("A network error occurred while reaching MyFatoorah gateway.")
            return {
                "success": False,
                "error": f"Connection gateway timeout or failure: {str(e)}",
                "raw_response": ""
            }

    @classmethod
    def get_payment_status(cls, payment_id: str):
        """
        Calls MyFatoorah's /v2/GetPaymentStatus endpoint to query the final transaction metrics.
        """
        url = f"{cls._get_base_url()}/v2/GetPaymentStatus"
        payload = {
            "Key": payment_id,
            "KeyType": "PaymentId"
        }

        try:
            logger.info(f"Retrieving payment status for PaymentId: {payment_id}")
            response = requests.post(url, json=payload, headers=cls._get_headers(), timeout=15)
            
            try:
                response_json = response.json()
            except ValueError:
                logger.error(f"MyFatoorah retrieve payment status returned non-JSON response (Status {response.status_code}): {response.text}")
                return {
                    "success": False,
                    "error": f"Gateway returned invalid status response format (Status {response.status_code}).",
                    "raw_response": response.text
                }
            
            if response.status_code == 200 and response_json.get("IsSuccess") is True:
                data = response_json.get("Data", {})
                
                # Retrieve individual transaction status
                # MyFatoorah lists status inside the 'InvoiceTransactions' list
                transactions = data.get("InvoiceTransactions", [])
                transaction_status = "Failed"
                gateway_payment_id = None
                
                if transactions:
                    # Look for a successful transaction first
                    success_tx = next((tx for tx in transactions if tx.get("TransactionStatus") in ["Success", "Succss"]), None)
                    if success_tx:
                        transaction_status = "Success"
                        gateway_payment_id = success_tx.get("PaymentId")
                    else:
                        transaction_status = transactions[0].get("TransactionStatus", "Failed")
                        gateway_payment_id = transactions[0].get("PaymentId")
                
                return {
                    "success": True,
                    "invoice_id": data.get("InvoiceId"),
                    "invoice_status": data.get("InvoiceStatus"),
                    "transaction_status": transaction_status,
                    "payment_id": gateway_payment_id or payment_id,
                    "amount": data.get("InvoiceValue"),
                    "raw_response": response.text
                }
            else:
                logger.error(f"MyFatoorah retrieve payment status failed (Status {response.status_code}): {response.text}")
                return {
                    "success": False,
                    "error": response_json.get("Message") or f"Failed to query gateway payment status (Status {response.status_code}).",
                    "raw_response": response.text
                }
        except Exception as e:
            logger.exception(f"A status lookup network error occurred for PaymentId: {payment_id}")
            return {
                "success": False,
                "error": f"Connection gateway timeout or status failure: {str(e)}",
                "raw_response": ""
            }
