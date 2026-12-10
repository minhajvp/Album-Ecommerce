from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView
from django.contrib.auth import get_user_model
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.exceptions import TokenError, InvalidToken

from .serializers import (
  UserSerializer,
  UserRegistrationSerializer,
  CustomTokenObtainPairSerializer
)

User = get_user_model()

class CustomTokenObtainPairView(TokenObtainPairView):
  serializer_class = CustomTokenObtainPairSerializer


class CustomTokenRefreshView(TokenRefreshView):
  """
  Subclass standard Simple JWT TokenRefreshView to leverage custom renderers
  """
  pass


class UserRegisterView(generics.CreateAPIView):
  queryset = User.objects.all()
  serializer_class = UserRegistrationSerializer
  permission_classes = (permissions.AllowAny,)

  def create(self, request, *args, **kwargs):
    serializer = self.get_serializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    user = serializer.save()
    
    # Generate simple JWT tokens immediately upon successful registration
    refresh = RefreshToken.for_user(user)
    
    user_serializer = UserSerializer(user)
    
    return Response({
      'access': str(refresh.access_token),
      'refresh': str(refresh),
      'user': user_serializer.data
    }, status=status.HTTP_201_CREATED)


class UserProfileView(generics.RetrieveUpdateAPIView):
  serializer_class = UserSerializer
  permission_classes = (permissions.IsAuthenticated,)

  def get_object(self):
    return self.request.user


class LogoutView(APIView):
  permission_classes = (permissions.AllowAny,)

  def post(self, request):
    try:
      refresh_token = request.data.get("refresh")
      if not refresh_token:
        return Response(
          {"detail": "Refresh token is required to perform logout."},
          status=status.HTTP_400_BAD_REQUEST
        )
      
      token = RefreshToken(refresh_token)
      token.blacklist()
      
      return Response({"detail": "Successfully logged out."}, status=status.HTTP_205_RESET_CONTENT)
    except (TokenError, InvalidToken) as e:
      return Response(
        {"detail": "Invalid or expired token provided."},
        status=status.HTTP_400_BAD_REQUEST
      )


class GuestRegisterView(APIView):
  permission_classes = (permissions.AllowAny,)

  def post(self, request):
    email = request.data.get('email')
    full_name = request.data.get('full_name')
    phone_number = request.data.get('phone_number')

    if not email or not full_name or not phone_number:
      return Response(
        {"detail": "Please provide your name, email, and phone number."},
        status=status.HTTP_400_BAD_REQUEST
      )

    email = email.strip().lower()
    user = User.objects.filter(email=email).first()

    if user:
      # If they have a usable password, they are registered, prevent login here
      if user.has_usable_password():
        return Response(
          {"detail": "This email is registered to a standard account. Please sign in with your password."},
          status=status.HTTP_400_BAD_REQUEST
        )
      # Otherwise, update the existing guest profile information and log them in
      user.full_name = full_name
      user.phone_number = phone_number
      user.save()
    else:
      # Verify if phone number is already occupied by a registered user
      existing_phone = User.objects.filter(phone_number=phone_number).first()
      if existing_phone:
        if existing_phone.has_usable_password():
          return Response(
            {"detail": "This phone number is associated with a registered account. Please sign in with your password."},
            status=status.HTTP_400_BAD_REQUEST
          )
        # Update existing guest account phone mapping
        user = existing_phone
        user.email = email
        user.full_name = full_name
        user.save()
      else:
        # Create brand-new shadow guest user
        try:
          user = User.objects.create_user(
            email=email,
            full_name=full_name,
            phone_number=phone_number
          )
          user.set_unusable_password()
          user.save()
        except Exception as e:
          return Response(
            {"detail": f"Failed to establish guest checkout session: {str(e)}"},
            status=status.HTTP_400_BAD_REQUEST
          )

    # Generate valid simple JWT tokens for guest checkout session
    refresh = RefreshToken.for_user(user)
    user_serializer = UserSerializer(user)

    return Response({
      'access': str(refresh.access_token),
      'refresh': str(refresh),
      'user': {
        **user_serializer.data,
        'is_guest': True
      }
    }, status=status.HTTP_200_OK)


from rest_framework import viewsets
from rest_framework.decorators import action
from django.db.models import Q
from rest_framework.pagination import PageNumberPagination

class ThirtyResultsSetPagination(PageNumberPagination):
    page_size = 30
    page_size_query_param = 'page_size'
    max_page_size = 100

class AdminCustomerViewSet(viewsets.ModelViewSet):
    """
    Admin customer management ViewSet.
    Enforces staff/admin access only.
    """
    queryset = User.objects.all().order_by('-created_at')
    serializer_class = UserSerializer
    permission_classes = [permissions.IsAuthenticated, permissions.IsAdminUser]
    pagination_class = ThirtyResultsSetPagination

    def get_queryset(self):
        queryset = User.objects.all().order_by('-created_at')
        search_query = self.request.query_params.get('search', None)
        if search_query:
            queryset = queryset.filter(
                Q(email__icontains=search_query) |
                Q(full_name__icontains=search_query) |
                Q(phone_number__icontains=search_query)
            )
        return queryset

    @action(detail=True, methods=['post'], url_path='toggle-active')
    def toggle_active(self, request, pk=None):
        customer = self.get_object()
        
        if customer == request.user:
            return Response(
                {"detail": "You cannot block or disable your own administrator account."},
                status=status.HTTP_400_BAD_REQUEST
            )
            
        customer.is_active = not customer.is_active
        customer.save()
        action_name = "unblocked" if customer.is_active else "blocked"
        return Response({
            "detail": f"Customer has been successfully {action_name}.",
            "user": UserSerializer(customer).data
        }, status=status.HTTP_200_OK)

    @action(detail=False, methods=['get'], url_path='export-csv')
    def export_csv(self, request):
        """
        Exports registered/guest customer directory profiles as a clean, Excel-compatible CSV file.
        """
        import traceback
        try:
            # Disable pagination specifically for the full report export
            self.pagination_class = None
            queryset = self.filter_queryset(self.get_queryset())
            
            import csv
            from django.http import HttpResponse
            
            response = HttpResponse(content_type='text/csv')
            response['Content-Disposition'] = 'attachment; filename="qalbums_customers_directory.csv"'
            
            writer = csv.writer(response)
            writer.writerow(['Customer Name', 'Email', 'Phone Number', 'Account Role', 'Active Status', 'Joined Date'])
            
            for user in queryset:
                writer.writerow([
                    user.full_name,
                    user.email,
                    user.phone_number,
                    'Administrator' if user.is_staff else 'Customer',
                    'Active' if user.is_active else 'Blocked',
                    user.created_at.strftime('%Y-%m-%d %H:%M') if user.created_at else ''
                ])
                
            return response
        except Exception as e:
            traceback.print_exc()
            raise e

