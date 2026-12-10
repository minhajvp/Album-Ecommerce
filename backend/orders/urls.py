from django.urls import path, include
from rest_framework.routers import DefaultRouter
from . import views

router = DefaultRouter()
# Admin endpoints
router.register(r'admin', views.AdminOrderViewSet, basename='admin-orders')
# Customer endpoints
router.register(r'customer', views.CustomerOrderViewSet, basename='customer-orders')

urlpatterns = [
    path('', include(router.urls)),
]
