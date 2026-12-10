from rest_framework import serializers
from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

User = get_user_model()

class UserSerializer(serializers.ModelSerializer):
  class Meta:
    model = User
    fields = ('id', 'email', 'full_name', 'phone_number', 'is_staff', 'is_active')
    read_only_fields = ('id', 'is_staff', 'is_active')


class UserRegistrationSerializer(serializers.ModelSerializer):
  password = serializers.CharField(write_only=True, min_length=8)

  class Meta:
    model = User
    fields = ('email', 'full_name', 'phone_number', 'password')

  def validate_email(self, value):
    if User.objects.filter(email=value).exists():
      raise serializers.ValidationError("A user with this email address already exists.")
    return value

  def validate_phone_number(self, value):
    if User.objects.filter(phone_number=value).exists():
      raise serializers.ValidationError("A user with this phone number already exists.")
    return value

  def validate_password(self, value):
    try:
      validate_password(value)
    except DjangoValidationError as e:
      raise serializers.ValidationError(list(e.messages))
    return value

  def create(self, validated_data):
    # AbstractBaseUser helper set_password handles secure password hashing
    user = User.objects.create_user(
      email=validated_data['email'],
      full_name=validated_data['full_name'],
      phone_number=validated_data['phone_number'],
      password=validated_data['password']
    )
    return user


class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
  def validate(self, attrs):
    data = super().validate(attrs)
    
    # Inject user details directly into the response payload
    user_serializer = UserSerializer(self.user)
    data['user'] = user_serializer.data
    
    return data
