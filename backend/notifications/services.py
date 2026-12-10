import logging
import threading
from django.core.mail import EmailMultiAlternatives
from django.utils.html import strip_tags
from django.conf import settings
from django.db import close_old_connections
from .models import NotificationLog

logger = logging.getLogger(__name__)

def _get_luxury_html(title, content_html):
    """
    Renders a unified minimal luxury HTML layout styled specifically for
    Q Albums' premium Kuwait-based wedding album brand.
    """
    return f"""
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="utf-8">
        <style>
            body {{
                background-color: #F9F9F6;
                color: #1A1A1A;
                font-family: 'Playfair Display', 'Cormorant Garamond', 'Didot', Georgia, serif;
                margin: 0;
                padding: 40px 20px;
            }}
            .container {{
                max-width: 600px;
                background-color: #FFFFFF;
                border: 1px solid #EAEAEA;
                margin: 0 auto;
                padding: 40px;
                text-align: center;
            }}
            .header {{
                border-bottom: 1px solid #F0ECE3;
                padding-bottom: 20px;
                margin-bottom: 30px;
            }}
            .logo {{
                font-size: 24px;
                font-weight: 600;
                letter-spacing: 6px;
                text-transform: uppercase;
                color: #1A1A1A;
                text-decoration: none;
            }}
            .logo-dot {{
                color: #D4AF37;
            }}
            .title {{
                font-size: 18px;
                font-weight: 500;
                margin-bottom: 20px;
                letter-spacing: 1px;
                color: #1A1A1A;
                text-transform: uppercase;
            }}
            .content {{
                font-family: 'Inter', 'Manrope', 'Helvetica Neue', Arial, sans-serif;
                font-size: 13px;
                line-height: 1.8;
                color: #4A4A4A;
                text-align: left;
                margin-bottom: 30px;
            }}
            .detail-table {{
                width: 100%;
                border-collapse: collapse;
                margin: 20px 0;
                font-size: 12px;
            }}
            .detail-table th, .detail-table td {{
                padding: 10px;
                border-bottom: 1px solid #F0ECE3;
                text-align: left;
            }}
            .detail-table th {{
                font-weight: 600;
                color: #1A1A1A;
                width: 35%;
            }}
            .btn-container {{
                text-align: center;
                margin: 30px 0;
            }}
            .btn {{
                display: inline-block;
                background-color: #1A1A1A;
                color: #F9F9F6 !important;
                text-decoration: none;
                padding: 12px 30px;
                font-size: 10px;
                font-weight: 600;
                text-transform: uppercase;
                letter-spacing: 2px;
                transition: background-color 0.3s;
            }}
            .footer {{
                border-top: 1px solid #F0ECE3;
                padding-top: 20px;
                margin-top: 40px;
                font-size: 9px;
                letter-spacing: 1px;
                text-transform: uppercase;
                color: #999999;
                font-family: 'Inter', 'Manrope', sans-serif;
            }}
        </style>
    </head>
    <body>
        <div class="container">
            <div class="header">
                <a href="#" class="logo">Q ALBUMS<span class="logo-dot">.</span></a>
            </div>
            <h2 class="title">{title}</h2>
            <div class="content">
                {content_html}
            </div>
            <div class="footer">
                © 2026 Q Albums. Kuwait.
            </div>
        </div>
    </body>
    </html>
    """

class EmailNotificationService:
    """
    Centralized communication and logging engine processing elegant HTML email newsletters
    and cataloging alert summaries inside admin database records.
    """

    @staticmethod
    def _send_luxury_mail(recipient_email, subject, title, content_html, user=None, notification_type='admin_alert'):
        """
        Private helper wrapping standard Django mail dispatches with fallback safeguards.
        Always logs notifications to the database. Dispatches SMTP mail asynchronously
        via a background thread to prevent blocking payment webhooks and admin status operations.
        """
        html_content = _get_luxury_html(title, content_html)
        text_content = strip_tags(html_content)
        from_email = getattr(settings, 'DEFAULT_FROM_EMAIL', 'Q Albums <studio@qalbums.com>')

        # 1. Guarantee immediate synchronous database logging to preserve transaction audit trail
        log_entry = NotificationLog.objects.create(
            user=user,
            notification_type=notification_type,
            title=subject,
            message=text_content,
            email_sent=False
        )

        # Verify if SMTP host and credentials are configured to prevent connection faults
        smtp_configured = all([
            getattr(settings, 'EMAIL_HOST', None),
            getattr(settings, 'EMAIL_HOST_USER', None)
        ])

        if smtp_configured:
            try:
                msg = EmailMultiAlternatives(subject, text_content, from_email, [recipient_email])
                msg.attach_alternative(html_content, "text/html")

                # 2. Defer slow network connection and transmission to a background thread
                def send_thread():
                    try:
                        msg.send(fail_silently=False)
                        # Securely update sent status in database
                        NotificationLog.objects.filter(id=log_entry.id).update(email_sent=True)
                        logger.info(f"Dispatched email '{subject}' successfully to {recipient_email} in background thread.")
                    except Exception as thread_e:
                        logger.warning(f"Background SMTP email dispatch to {recipient_email} failed: {thread_e}")
                    finally:
                        close_old_connections()

                thread = threading.Thread(target=send_thread, daemon=True)
                thread.start()
                return True
            except Exception as e:
                logger.warning(f"Failed to spawn background email sending thread for {recipient_email}: {e}")
                return False
        else:
            # Console or debug mode print
            logger.info(f"[EMAIL DEV MODE] SMTP unconfigured. Printed subject: {subject} to {recipient_email}")
            if settings.DEBUG:
                print(f"--- [EMAIL LOG fallback] ---\nTo: {recipient_email}\nSubject: {subject}\nBody:\n{text_content}\n-----------------------------")
            return False

    @classmethod
    def send_welcome_email(cls, user):
        """
        Dispatched immediately upon successful custom JWT profile registrations.
        """
        subject = "Welcome to Q Albums"
        title = "An Invitation to Elegance"
        content_html = f"""
        <p>Dear {user.full_name},</p>
        <p>Welcome to Q Albums. We are truly honored to accompany you on the journey of preserving your most sacred wedding memories.</p>
        <p>Our studio specializes in handcrafting custom, high-quality, lay-flat archival albums built using premium Italian Silks and French Velvets, specifically crafted to stand the test of time.</p>
        <p>With your custom account, you are invited to browse our premium sizes, configure specifications, and lock high-resolution layouts in our digital design suite.</p>
        <div class="btn-container">
            <a href="http://localhost:3000/albums" class="btn">Explore Collections</a>
        </div>
        """
        return cls._send_luxury_mail(user.email, subject, title, content_html, user=user, notification_type='welcome')

    @classmethod
    def send_payment_success_email(cls, order):
        """
        Dispatched upon successful checkout gateway confirmations.
        """
        subject = f"Your Order Acknowledgment — #{order.id}"
        title = "Order Successfully Received"
        content_html = f"""
        <p>Dear {order.shipping_name},</p>
        <p>We are delighted to confirm that your payment has been securely received. Your order #{order.id} is now registered in our production queues.</p>
        <p>Our artisans are currently awaiting finalization of your photo sequencing. If you have not uploaded your wedding portraits, you can immediately confirm your design layouts using the tracking link below.</p>
        
        <table class="detail-table">
            <tr>
                <th>Order Number</th>
                <td>#{order.id}</td>
            </tr>
            <tr>
                <th>Total Value</th>
                <td>KD {order.total_amount}</td>
            </tr>
            <tr>
                <th>Shipping Destination</th>
                <td>{order.shipping_address}, {order.shipping_city}, {order.shipping_country}</td>
            </tr>
            <tr>
                <th>Contact Phone</th>
                <td>{order.shipping_phone}</td>
            </tr>
        </table>

        <div class="btn-container">
            <a href="http://localhost:3000/account/orders/{order.id}" class="btn">Track Album Progress</a>
        </div>
        """
        return cls._send_luxury_mail(order.shipping_email, subject, title, content_html, user=order.user, notification_type='payment_success')

    @classmethod
    def send_shipped_email(cls, order):
        """
        Dispatched when studio handlers transition the status to shipped.
        """
        subject = f"Your Wedding Album is on the Way — #{order.id}"
        title = "Album Dispatched"
        content_html = f"""
        <p>Dear {order.shipping_name},</p>
        <p>The wait is almost over. Your wedding album is fully complete, handbound to premium specifications, and has been dispatched via our luxury courier.</p>
        <p>We have carefully packaged your physical keepsake to guard against humidity and contact, ensuring it arrives at your home in flawless condition.</p>
        <p>You can track delivery progression using the tracking link below.</p>
        
        <div class="btn-container">
            <a href="http://localhost:3000/account/orders/{order.id}" class="btn">Track Courier Delivery</a>
        </div>
        """
        return cls._send_luxury_mail(order.shipping_email, subject, title, content_html, user=order.user, notification_type='order_shipped')

    @classmethod
    def send_delivered_email(cls, order):
        """
        Dispatched when the courier reports final delivery.
        """
        subject = f"Your Handcrafted Keepsake Has Arrived — #{order.id}"
        title = "Delivery Completed"
        content_html = f"""
        <p>Dear {order.shipping_name},</p>
        <p>Our courier reports that order #{order.id} has been safely delivered to your address.</p>
        <p>We hope opening your custom wedding album brings back all the joy and emotion of your special day. Thank you for trusting Q Albums with your precious memories.</p>
        <p>If you have any feedback or wish to share your experience with our designers, please do not hesitate to contact us.</p>
        """
        return cls._send_luxury_mail(order.shipping_email, subject, title, content_html, user=order.user, notification_type='order_delivered')

    @classmethod
    def send_payment_reminder_email(cls, order):
        """
        Dispatched by administrators to remind a client about their pending order transaction.
        Contains order summary details and an actionable payment review/completion button.
        """
        subject = f"Action Required: Complete Your Payment — #{order.id}"
        title = "Payment Pending Notification"
        
        # Build direct client review/keepsake tracking link
        review_url = f"http://localhost:3000/account/orders/{order.id}"
        
        content_html = f"""
        <p>Dear {order.shipping_name},</p>
        <p>This is a gentle reminder from Q Albums Studio that the payment for order #{order.id} is currently pending.</p>
        <p>We are ready to begin craftwork and layout design on your bespoke keepsake as soon as the payment transaction is completed. Below are your order specifications for your review:</p>
        
        <table class="detail-table">
            <tr>
                <th>Order Number</th>
                <td>#{order.id}</td>
            </tr>
            <tr>
                <th>Total Value</th>
                <td>KD {order.total_amount}</td>
            </tr>
            <tr>
                <th>Shipping Destination</th>
                <td>{order.shipping_address}, {order.shipping_city}, {order.shipping_country}</td>
            </tr>
            <tr>
                <th>Contact Phone</th>
                <td>{order.shipping_phone}</td>
            </tr>
        </table>

        <div class="btn-container">
            <a href="{review_url}" class="btn">Complete Your Payment</a>
        </div>
        
        <p>Click the button above to review your custom album's specifications and safely finalize your payment transaction directly on our platform.</p>
        <p>If you have already paid or believe this is an error, please reach out to our studio at studio@qalbums.com and we will assist you immediately.</p>
        """
        return cls._send_luxury_mail(order.shipping_email, subject, title, content_html, user=order.user, notification_type='admin_alert')

    @classmethod
    def create_admin_alert(cls, title, message):
        """
        Internal system logs for new payment registrations, uploads, or failure tracking.
        """
        logger.info(f"[STUDIO ADMIN ALERT] {title}: {message}")
        
        # Log to Database so the admin dashboard alerts can pull them
        NotificationLog.objects.create(
            user=None,
            notification_type='admin_alert',
            title=title,
            message=message,
            email_sent=False
        )
