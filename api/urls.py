# api/urls.py
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenRefreshView

from . import workflow_views, ai_views
from .views import (
    CaseViewSet, EvidenceViewSet, CriminalProfileViewSet, UserViewSet,
    register_user, current_user, MyTokenObtainPairView,
    dashboard_analytics, my_dashboard_stats, fallback_my_profiles, fallback_analytics
)

# ----------------------------
# Routers for ViewSets
# ----------------------------
router = DefaultRouter()
router.register(r'cases', CaseViewSet)
router.register(r'evidence', EvidenceViewSet)
router.register(r'profiles', CriminalProfileViewSet)
router.register(r'users', UserViewSet)

# ----------------------------
# URL patterns
# ----------------------------
urlpatterns = [
    # Core API endpoints
    path('', include(router.urls)),
    path('register/', register_user, name='register'),
    path('current_user/', current_user, name='current-user'),

    # JWT Authentication endpoints
    path('token/', MyTokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),

    # ----------------------------
    # Analytics endpoints
    # ----------------------------
    path('analytics/dashboard/month/', dashboard_analytics, name='dashboard-analytics-month'),
    path('analytics/dashboard/<str:period>/', dashboard_analytics, name='dashboard-analytics'),
    path('analytics/dashboard/', dashboard_analytics, name='dashboard-analytics-default'),
    path('analytics/my-stats/', my_dashboard_stats, name='my-dashboard-stats'),

    # Fallback endpoints for frontend compatibility
    path('profiles/my_profiles/', fallback_my_profiles, name='my-profiles-fallback'),

    # ----------------------------
    # Workflow endpoints - FIXED
    # ----------------------------
    path('workflow/my-assignments/', workflow_views.my_assignments, name='my-assignments'),
    path('workflow/available-cases/', workflow_views.available_cases, name='available-cases'),
    path('workflow/cases/<int:case_id>/assign-team/', workflow_views.assign_case_team, name='assign-case-team'),
    path('workflow/cases/<int:case_id>/update-status/', workflow_views.update_case_status, name='update-case-status'),
    
    # FIXED: Use the main endpoint that matches workflow_views.py
    path('workflow/get-users-by-role/<str:role>/', workflow_views.get_users_by_role, name='get-users-by-role'),

    # ----------------------------
    # Temporary test endpoint (added)
    # ----------------------------
    path(
        'workflow/test-users/',
        workflow_views.get_users_by_role,
        {'role': 'INVESTIGATOR'},
        name='test-users'
    ),

    # ----------------------------
    # Legacy Analytics endpoints (kept for compatibility)
    # ----------------------------
    path('analytics/dashboard/<str:time_range>/', workflow_views.get_analytics_dashboard, name='analytics-dashboard'),
    path('analytics/export/<str:export_type>/', workflow_views.get_export_data, name='analytics-export'),

    # ----------------------------
    # AI endpoints
    # ----------------------------
    path('ai/analyze-evidence/<int:evidence_id>/', ai_views.analyze_evidence_ai, name='analyze-evidence-ai'),
    path('ai/generate-profile/<int:case_id>/', ai_views.generate_criminal_profile_ai, name='generate-profile-ai'),
    path('ai/capabilities/', ai_views.get_ai_capabilities, name='ai-capabilities'),

    # New AI endpoints
    path('ai/analyze-batch/', ai_views.analyze_evidence_batch, name='analyze-evidence-batch'),
    path('ai/quick-profile/', ai_views.generate_quick_profile, name='generate-quick-profile'),
    path('ai/train-models/', ai_views.train_ai_models, name='train-ai-models'),
    path('ai/system-status/', ai_views.get_ai_system_status, name='ai-system-status'),
    path('ai/insights/', ai_views.get_ai_insights, name='ai-insights'),

    # ----------------------------
    # PDF Export endpoints
    # ----------------------------
    path('export/pdf/analytics/', workflow_views.generate_pdf_report, name='export-pdf-analytics'),
    path('export/pdf/case/<int:case_id>/', workflow_views.generate_case_pdf, name='export-pdf-case'),
]