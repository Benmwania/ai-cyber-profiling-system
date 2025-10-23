from django.contrib import admin
from django.urls import path, include
from rest_framework.authtoken.views import obtain_auth_token  # Import view for getting auth tokens

urlpatterns = [
    path('admin/', admin.site.urls),
    # API URLS
    path('api/', include('api.urls')),  # Includes all our API endpoints (e.g., /api/cases/)
    # This endpoint allows users to get an authentication token by posting their username/password
    path('api/auth-token/', obtain_auth_token, name='api_auth_token'),
]