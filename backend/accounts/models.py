import uuid
from django.db import models
from django.contrib.auth.models import AbstractBaseUser, BaseUserManager, PermissionsMixin
from django.core.validators import RegexValidator

class UserManager(BaseUserManager):
  def create_user(self, email, full_name, phone_number, password=None, **extra_fields):
    if not email:
      raise ValueError('Users must have an email address')
    if not full_name:
      raise ValueError('Users must have a full name')
    if not phone_number:
      raise ValueError('Users must have a phone number')

    email = self.normalize_email(email)
    user = self.model(
      email=email,
      full_name=full_name,
      phone_number=phone_number,
      **extra_fields
    )

    user.set_password(password)
    user.save(using=self._db)
    return user

  def create_superuser(self, email, full_name, phone_number, password=None, **extra_fields):
    extra_fields.setdefault('is_staff', True)
    extra_fields.setdefault('is_superuser', True)
    extra_fields.setdefault('is_active', True)

    if extra_fields.get('is_staff') is not True:
      raise ValueError('Superuser must have is_staff=True.')
    if extra_fields.get('is_superuser') is not True:
      raise ValueError('Superuser must have is_superuser=True.')

    return self.create_user(email, full_name, phone_number, password, **extra_fields)


class User(AbstractBaseUser, PermissionsMixin):
  id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
  email = models.EmailField(
    verbose_name='email address',
    max_length=255,
    unique=True,
  )
  full_name = models.CharField(max_length=255)
  
  phone_regex = RegexValidator(
    regex=r'^\+?[0-9\s\-]{8,15}$',
    message="Phone number must be entered in the format: '+96512345678'. Up to 15 digits allowed."
  )
  phone_number = models.CharField(
    validators=[phone_regex],
    max_length=20,
    unique=True
  )

  is_active = models.BooleanField(default=True)
  is_staff = models.BooleanField(default=False)
  
  created_at = models.DateTimeField(auto_now_add=True)
  updated_at = models.DateTimeField(auto_now=True)

  objects = UserManager()

  USERNAME_FIELD = 'email'
  REQUIRED_FIELDS = ['full_name', 'phone_number']

  def __str__(self):
    return self.email
