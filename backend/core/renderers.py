from rest_framework.renderers import JSONRenderer

class CustomJSONRenderer(JSONRenderer):
  charset = 'utf-8'

  def render(self, data, accepted_media_type=None, renderer_context=None):
    response = renderer_context.get('response') if renderer_context else None
    
    # Check if this is an error response or already formatted
    if response and response.status_code >= 400:
      # If exception handler already formatted it
      if isinstance(data, dict) and 'success' in data and not data['success']:
        return super(CustomJSONRenderer, self).render(data, accepted_media_type, renderer_context)
      
      # Fallback wrapper for errors that bypassed exception handler
      formatted_data = {
        'success': False,
        'error': {
          'code': 'SERVER_ERROR',
          'message': data.get('detail') if isinstance(data, dict) else str(data) or 'An error occurred.',
          'details': data if isinstance(data, dict) and 'detail' not in data else {}
        }
      }
      return super(CustomJSONRenderer, self).render(formatted_data, accepted_media_type, renderer_context)

    # Standard data wrapping for all successful requests
    formatted_data = {
      'success': True,
      'data': data
    }
    
    # If the response is already in our custom success wrapper format, bypass re-wrapping
    if isinstance(data, dict) and 'success' in data:
      formatted_data = data

    return super(CustomJSONRenderer, self).render(formatted_data, accepted_media_type, renderer_context)
