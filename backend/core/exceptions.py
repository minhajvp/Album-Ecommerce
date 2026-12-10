from rest_framework.views import exception_handler
from rest_framework.exceptions import ValidationError, AuthenticationFailed, NotAuthenticated, PermissionDenied, NotFound
from rest_framework.response import Response
from rest_framework import status

def custom_exception_handler(exc, context):
  # Call REST framework's default exception handler first to get the standard response
  response = exception_handler(exc, context)

  if response is not None:
    # Build standard error payload structure
    error_payload = {
      'success': False,
      'error': {
        'code': 'SERVER_ERROR',
        'message': 'An unexpected error occurred.',
        'details': {}
      }
    }

    # Customize code based on the exception type
    if isinstance(exc, ValidationError):
      error_payload['error']['code'] = 'VALIDATION_ERROR'
      error_payload['error']['message'] = 'Form validation failed. Please check the input fields.'
      error_payload['error']['details'] = response.data
    elif isinstance(exc, (AuthenticationFailed, NotAuthenticated)):
      error_payload['error']['code'] = 'AUTH_ERROR'
      error_payload['error']['message'] = getattr(exc, 'detail', 'Authentication credentials were not provided or are invalid.')
      if isinstance(response.data, dict):
        error_payload['error']['details'] = response.data
    elif isinstance(exc, PermissionDenied):
      error_payload['error']['code'] = 'PERMISSION_DENIED'
      error_payload['error']['message'] = getattr(exc, 'detail', 'You do not have permission to perform this action.')
    elif isinstance(exc, NotFound):
      error_payload['error']['code'] = 'NOT_FOUND'
      error_payload['error']['message'] = getattr(exc, 'detail', 'The requested resource was not found.')
    else:
      # Any other REST framework exceptions
      error_payload['error']['message'] = getattr(exc, 'detail', 'An error occurred processing the request.')
      if isinstance(response.data, dict):
        error_payload['error']['details'] = response.data

    response.data = error_payload
  else:
    # Non-DRF unhandled errors (e.g. database connection issues, standard system errors)
    # We return a standard 500 error in development/production
    response = Response({
      'success': False,
      'error': {
        'code': 'INTERNAL_SERVER_ERROR',
        'message': str(exc) if hasattr(exc, 'message') else 'A critical server-side error occurred.',
        'details': {}
      }
    }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

  return response
