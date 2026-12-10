from django.urls import path
from rest_framework.routers import DefaultRouter
from .views import (
  UserRegisterView,
  UserProfileView,
  CustomTokenObtainPairView,
  CustomTokenRefreshView,
  LogoutView,
  GuestRegisterView,
  AdminCustomerViewSet
)

router = DefaultRouter()
router.register('admin/customers', AdminCustomerViewSet, basename='admin_customers')

urlpatterns = [
  path('register/', UserRegisterView.as_view(), name='auth_register'),
  path('login/', CustomTokenObtainPairView.as_view(), name='auth_login'),
  path('logout/', LogoutView.as_view(), name='auth_logout'),
  path('refresh/', CustomTokenRefreshView.as_view(), name='auth_refresh'),
  path('me/', UserProfileView.as_view(), name='auth_me'),
  path('guest/', GuestRegisterView.as_view(), name='auth_guest'),
] + router.urls
