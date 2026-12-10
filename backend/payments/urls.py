from django.urls import path
from .views import CheckoutView, PaymentCallbackView, PaymentWebhookView, PaymentResumeView

urlpatterns = [
    path('checkout/', CheckoutView.as_view(), name='payment-checkout'),
    path('verify/', PaymentCallbackView.as_view(), name='payment-verify'),
    path('webhook/', PaymentWebhookView.as_view(), name='payment-webhook'),
    path('resume/', PaymentResumeView.as_view(), name='payment-resume'),
]

