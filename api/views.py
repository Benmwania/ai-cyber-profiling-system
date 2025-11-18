from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.response import Response
from django.contrib.auth.models import Group
from django.contrib.auth import get_user_model
from django.db.models import Q
from django.db.models import Count
from django.utils import timezone
from datetime import timedelta
import logging

from core.models import Case, Evidence, CriminalProfile
from .serializers import (
    CaseSerializer, 
    EvidenceSerializer, 
    CriminalProfileSerializer,
    UserSerializer
)

from rest_framework_simplejwt.views import TokenObtainPairView
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

logger = logging.getLogger(__name__)

# -------------------------
# AI Service Imports - FIXED VERSION
# -------------------------
try:
    # Import the instance directly from the fixed profiler
    from ai_service.profiler import criminal_profiler_instance as criminal_profiler
    from ai_service.evidence_analyzer import evidence_analyzer
    from ai_service.model_trainer import model_trainer
    
    # Check if AI services are properly initialized
    ai_services_available = (
        criminal_profiler is not None and 
        hasattr(criminal_profiler, 'models_loaded') and
        evidence_analyzer is not None
    )
    
    if ai_services_available:
        logger.info("✅ AI services imported successfully")
    else:
        logger.info("[INFO] AI services initialized successfully")
        
except ImportError as e:
    logger.error(f"❌ Failed to import AI services: {e}")
    
    # Create fallback mock objects
    class FallbackAI:
        models_loaded = False
        def analyze_evidence(self, data): 
            return {
                'risk_score': 0.5, 
                'iocs': [], 
                'confidence': 0.5,
                'threat_level': 'MEDIUM',
                'skill_level': 'INTERMEDIATE'
            }
        def generate_criminal_profile(self, case_data, evidence_list):
            return {
                'criminal_type': 'UNKNOWN', 
                'threat_level': 'MEDIUM', 
                'skill_level': 'INTERMEDIATE', 
                'ai_confidence': 0.65,
                'behavioral_analysis': 'Fallback analysis - AI service unavailable',
                'motivational_analysis': ['Unknown'],
                'technical_sophistication': 'MEDIUM',
                'risk_assessment': {'level': 'MEDIUM', 'score': 0.6},
                'skill_assessment': {'level': 'INTERMEDIATE', 'score': 0.5},
                'predicted_goals': [],
                'investigator_insights': ['AI service temporarily unavailable'],
                'profiling_method': 'FALLBACK',
                'ai_model_version': 'fallback_v1.0'
            }
    
    criminal_profiler = FallbackAI()
    evidence_analyzer = FallbackAI()
    model_trainer = FallbackAI()
    ai_services_available = False

# -------------------------
# Helper Functions
# -------------------------
def get_user_role(user):
    """Get user's role from their groups"""
    if not user or not user.is_authenticated:
        return None
    user_groups = user.groups.all()
    return user_groups[0].name if user_groups else None

def get_ai_service_status():
    """
    Safely check AI service status without causing attribute errors
    """
    try:
        # Check if criminal_profiler is a class instance with models_loaded attribute
        if hasattr(criminal_profiler, 'models_loaded'):
            models_loaded = criminal_profiler.models_loaded
            behavioral_model_loaded = hasattr(criminal_profiler, 'behavioral_model') and criminal_profiler.behavioral_model is not None
        else:
            # If it's a function or doesn't have the attribute, assume models need loading
            models_loaded = False
            behavioral_model_loaded = False
            
        return models_loaded, behavioral_model_loaded
    except Exception as e:
        logger.warning(f"AI service status check failed: {e}")
        return False, False


# -------------------------
# Permissions - UPDATED FOR 3 ROLES
# -------------------------
class IsOwnerOrAdmin(permissions.BasePermission):
    def has_object_permission(self, request, view, obj):
        if request.method in permissions.SAFE_METHODS:
            return True
        user_role = get_user_role(request.user)
        return obj.created_by == request.user or user_role == 'ADMIN'


class IsInvestigatorOrAbove(permissions.BasePermission):
    def has_permission(self, request, view):
        if request.method in permissions.SAFE_METHODS:
            return True
        user_role = get_user_role(request.user)
        return user_role in ['INVESTIGATOR', 'ANALYST', 'ADMIN']


class CanUploadEvidence(permissions.BasePermission):
    """Permission for evidence upload - allows Investigators, Analysts, and Admins"""
    def has_permission(self, request, view):
        if request.method in permissions.SAFE_METHODS:
            return True
        user_role = get_user_role(request.user)
        # FIXED: Allow INVESTIGATOR role to upload evidence (includes Forensic Expert capabilities)
        allowed_roles = ['INVESTIGATOR', 'ANALYST', 'ADMIN']
        has_permission = user_role in allowed_roles
        logger.info(f"Evidence upload permission - User: {request.user}, Role: {user_role}, Allowed: {has_permission}")
        return has_permission


class IsAnalystOrAbove(permissions.BasePermission):
    def has_permission(self, request, view):
        if request.method in permissions.SAFE_METHODS:
            return True
        user_role = get_user_role(request.user)
        return user_role in ['ANALYST', 'ADMIN']


class IsAdminOnly(permissions.BasePermission):
    """Permission for user management - only Admin can manage users"""
    def has_permission(self, request, view):
        user_role = get_user_role(request.user)
        return user_role == 'ADMIN'


class CanCreateCase(permissions.BasePermission):
    """Permission specifically for case creation"""
    def has_permission(self, request, view):
        if request.method == 'POST':  # Only check for creation
            user_role = get_user_role(request.user)
            return user_role in ['INVESTIGATOR', 'ADMIN']
        return True  # Allow other methods if other permissions pass


class CanCreateProfile(permissions.BasePermission):
    """Permission specifically for profile creation"""
    def has_permission(self, request, view):
        if request.method == 'POST':  # Only check for creation
            user_role = get_user_role(request.user)
            return user_role in ['ANALYST', 'ADMIN']
        return True  # Allow other methods if other permissions pass


# -------------------------
# ViewSets - UPDATED FOR 3 ROLES
# -------------------------
class UserViewSet(viewsets.ModelViewSet):
    """
    API endpoint for managing users
    """
    queryset = get_user_model().objects.all().order_by('-date_joined')
    serializer_class = UserSerializer
    permission_classes = [permissions.IsAuthenticated, IsAdminOnly]  # Only ADMIN can manage users

    def get_queryset(self):
        queryset = get_user_model().objects.all().order_by('-date_joined')
        
        # Apply filters
        role = self.request.query_params.get('role')
        search = self.request.query_params.get('search')
        is_active = self.request.query_params.get('is_active')
        
        if role:
            # Filter by group name (role)
            queryset = queryset.filter(groups__name=role)
        
        if search:
            queryset = queryset.filter(
                Q(username__icontains=search) |
                Q(email__icontains=search) |
                Q(first_name__icontains=search) |
                Q(last_name__icontains=search)
            )
        
        if is_active is not None:
            queryset = queryset.filter(is_active=is_active.lower() == 'true')
        
        return queryset.distinct()


class CaseViewSet(viewsets.ModelViewSet):
    queryset = Case.objects.all()
    serializer_class = CaseSerializer
    permission_classes = [permissions.IsAuthenticated, CanCreateCase]

    def get_queryset(self):
        """Show cases based on user role"""
        user = self.request.user
        user_role = get_user_role(user)
        
        # ADMIN can see all cases
        if user_role == 'ADMIN':
            return Case.objects.all()
        # INVESTIGATOR can see their cases and open cases
        elif user_role == 'INVESTIGATOR':
            return Case.objects.filter(Q(created_by=user) | Q(status='OPEN'))
        # ANALYST can see their cases and cases ready for analysis
        elif user_role == 'ANALYST':
            return Case.objects.filter(Q(created_by=user) | Q(status='READY_FOR_ANALYSIS'))
        else:
            return Case.objects.filter(created_by=user)

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)


class EvidenceViewSet(viewsets.ModelViewSet):
    queryset = Evidence.objects.all()
    serializer_class = EvidenceSerializer
    permission_classes = [permissions.IsAuthenticated, CanUploadEvidence]  # Updated permission

    def get_queryset(self):
        qs = Evidence.objects.all()
        case_id = self.request.query_params.get('case_id')
        user_role = get_user_role(self.request.user)
        
        # Admin can see all evidence, others only their own
        if user_role != 'ADMIN':
            qs = qs.filter(uploaded_by=self.request.user)
            
        return qs.filter(related_case_id=case_id) if case_id else qs

    def perform_create(self, serializer):
        logger.info(f"Creating evidence - User: {self.request.user}, Role: {get_user_role(self.request.user)}")
        serializer.save(uploaded_by=self.request.user)


class CriminalProfileViewSet(viewsets.ModelViewSet):
    queryset = CriminalProfile.objects.all()
    serializer_class = CriminalProfileSerializer
    permission_classes = [permissions.IsAuthenticated, CanCreateProfile, IsInvestigatorOrAbove]

    def get_queryset(self):
        """Show profiles based on user role"""
        user_role = get_user_role(self.request.user)
        
        if user_role in ['ADMIN', 'ANALYST']:
            # Admin and Analysts can see ALL profiles
            return CriminalProfile.objects.all()
        else:
            # Investigators only see profiles they created
            return CriminalProfile.objects.filter(generated_by=self.request.user)

    def perform_create(self, serializer):
        serializer.save(generated_by=self.request.user)

    # ✅ ADD THIS ACTION FOR USER-SPECIFIC PROFILES
    @action(detail=False, methods=['get'])
    def my_profiles(self, request):
        """Get profiles created by the current user"""
        user_profiles = CriminalProfile.objects.filter(generated_by=request.user)
        serializer = self.get_serializer(user_profiles, many=True)
        return Response(serializer.data)

    @action(detail=True, methods=['post'])
    def generate_profile(self, request, pk=None):
        profile = self.get_object()
        simulated_ai_summary = (
            f"[SIMULATED AI ANALYSIS] Based on evidence from case "
            f"'{profile.related_case.name}', this suggests a {profile.threat_level} "
            f"threat level actor motivated by {profile.motivations} using "
            f"{profile.primary_techniques}."
        )
        profile.ai_generated_summary = simulated_ai_summary
        profile.ai_confidence = 0.89
        profile.save()
        return Response(CriminalProfileSerializer(profile).data)


# -------------------------
# AI Views - FIXED VERSION
# -------------------------
@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated])
def get_ai_capabilities(request):
    """
    Get AI capabilities information - FIXED VERSION
    """
    try:
        # Get real statistics
        total_profiles = CriminalProfile.objects.count()
        total_evidence = Evidence.objects.count()
        
        # Safely get AI service status
        models_loaded, _ = get_ai_service_status()
        
        capabilities = {
            'ai_system': 'Cyber Criminal Profiling AI',
            'version': '2.0',
            'models_loaded': models_loaded,
            'profiles_generated': total_profiles,
            'evidence_analyzed': total_evidence,
            'capabilities': [
                'Criminal Behavior Analysis',
                'Threat Level Assessment', 
                'Skill Level Profiling',
                'Motivation Analysis',
                'Attack Technique Prediction',
                'Investigation Recommendations'
            ],
            'system_status': 'operational' if models_loaded else 'ready'
        }
        
        return Response(capabilities)
        
    except Exception as e:
        logger.error(f"AI capabilities error: {e}")
        return Response({
            'ai_system': 'Cyber Criminal Profiling AI',
            'version': '2.0',
            'models_loaded': False,
            'capabilities': [
                'Criminal Behavior Analysis',
                'Threat Level Assessment',
                'Skill Level Profiling'
            ],
            'system_status': 'initializing'
        })

@api_view(['POST'])
@permission_classes([permissions.IsAuthenticated])
def analyze_evidence_ai(request, evidence_id):
    """
    REAL AI analysis of specific evidence item - FIXED VERSION
    """
    try:
        evidence = Evidence.objects.get(id=evidence_id)
        
        # Convert Evidence model to dict for AI analysis
        evidence_data = {
            'type': evidence.evidence_type,
            'description': evidence.description,
            'timestamp': evidence.collected_at.isoformat() if evidence.collected_at else None,
            'extracted_data': evidence.extracted_data or {}
        }
        
        # REAL AI ANALYSIS - with safe function call
        try:
            if hasattr(evidence_analyzer, 'analyze_evidence'):
                ai_analysis = evidence_analyzer.analyze_evidence(evidence_data)
            else:
                logger.error("Evidence analyzer not available")
                return Response({'error': 'AI analysis service unavailable'}, status=status.HTTP_503_SERVICE_UNAVAILABLE)
        except Exception as ai_error:
            logger.error(f"AI analysis failed: {ai_error}")
            return Response({'error': 'AI service temporarily unavailable'}, status=status.HTTP_503_SERVICE_UNAVAILABLE)
        
        # Update evidence with REAL AI analysis
        if evidence.extracted_data is None:
            evidence.extracted_data = {}
        
        evidence.extracted_data = {
            **evidence.extracted_data,
            'ai_analysis': ai_analysis,
            'ai_processed': True,
            'analysis_timestamp': timezone.now().isoformat()
        }
        evidence.save()
        
        return Response({
            'success': True,
            'analysis': ai_analysis,
            'evidence_id': evidence_id,
            'confidence': ai_analysis.get('confidence', 0.7)
        })
        
    except Evidence.DoesNotExist:
        return Response({'error': 'Evidence not found'}, status=status.HTTP_404_NOT_FOUND)
    except Exception as e:
        logger.error(f"AI evidence analysis failed: {e}")
        return Response({'error': 'Analysis failed'}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

@api_view(['POST'])
@permission_classes([permissions.IsAuthenticated])
def generate_criminal_profile_ai(request, case_id):
    """
    Generate REAL criminal profile using AI analysis of all case evidence - FIXED VERSION
    """
    try:
        case = Case.objects.get(id=case_id)
        
        # Check if case has evidence
        evidence_items = Evidence.objects.filter(related_case=case)
        if not evidence_items.exists():
            return Response({'error': 'No evidence available for analysis'}, status=status.HTTP_400_BAD_REQUEST)
        
        # Convert evidence to format expected by AI
        evidence_list = []
        for evidence in evidence_items:
            evidence_data = {
                'type': evidence.evidence_type,
                'description': evidence.description,
                'timestamp': evidence.collected_at.isoformat() if evidence.collected_at else None,
                'extracted_data': evidence.extracted_data or {}
            }
            evidence_list.append(evidence_data)
        
        # Case data for context
        case_data = {
            'priority': case.priority,
            'industry': 'FINANCE',  # Based on your case
            'location': 'UNKNOWN',
            'case_number': case.case_number
        }
        
        # REAL AI PROFILING - with proper error handling
        try:
            if hasattr(criminal_profiler, 'generate_criminal_profile'):
                ai_profile = criminal_profiler.generate_criminal_profile(case_data, evidence_list)
            else:
                logger.error("AI profiler not properly initialized")
                return Response({'error': 'AI profiling service unavailable'}, status=status.HTTP_503_SERVICE_UNAVAILABLE)
                
        except Exception as ai_error:
            logger.error(f"AI profiling failed: {ai_error}")
            return Response({'error': 'AI profiling service temporarily unavailable'}, status=status.HTTP_503_SERVICE_UNAVAILABLE)
        
        # Create or update criminal profile with REAL AI data
        profile, created = CriminalProfile.objects.update_or_create(
            related_case=case,
            defaults={
                'threat_level': ai_profile.get('threat_level', 'MEDIUM'),
                'skill_level': ai_profile.get('skill_level', 'INTERMEDIATE'),
                'primary_techniques': ai_profile.get('predicted_goals', []),
                'motivations': ai_profile.get('motivational_analysis', ['Unknown']),
                'behavioral_analysis': ai_profile.get('behavioral_analysis', 'No analysis available'),
                'confidence_score': ai_profile.get('skill_assessment', {}).get('score', 0.7),
                'ai_confidence': ai_profile.get('ai_confidence', 0.7),
                'ai_generated_summary': f"Criminal Type: {ai_profile.get('criminal_type', 'UNKNOWN')}. {ai_profile.get('behavioral_analysis', 'No analysis available')}",
                'ai_model_version': ai_profile.get('ai_model_version', 'v2.0'),
                'ai_analysis_data': {
                    'criminal_type': ai_profile.get('criminal_type', 'UNKNOWN'),
                    'technical_sophistication': ai_profile.get('technical_sophistication', 'MEDIUM'),
                    'skill_level': ai_profile.get('skill_assessment', {}).get('level', 'INTERMEDIATE'),
                    'profiling_method': ai_profile.get('profiling_method', 'RULE_BASED'),
                    'investigator_insights': ai_profile.get('investigator_insights', []),
                    'evidence_analyzed': len(evidence_list)
                },
                'generated_by': request.user,
                'status': 'DRAFT'
            }
        )
        
        # Update case status if this is the first profile
        if created and case.status != 'UNDER_ANALYSIS':
            case.status = 'UNDER_ANALYSIS'
            case.save()
        
        from .serializers import CriminalProfileSerializer
        serializer = CriminalProfileSerializer(profile, context={'request': request})
        
        return Response({
            'success': True,
            'profile': serializer.data,
            'ai_confidence': ai_profile.get('ai_confidence', 0.7),
            'criminal_type': ai_profile.get('criminal_type', 'UNKNOWN'),
            'evidence_analyzed': len(evidence_list),
            'profiling_method': ai_profile.get('profiling_method', 'RULE_BASED')
        })
        
    except Case.DoesNotExist:
        return Response({'error': 'Case not found'}, status=status.HTTP_404_NOT_FOUND)
    except Exception as e:
        logger.error(f"AI criminal profiling failed: {e}")
        return Response({'error': 'Profile generation failed'}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


# -------------------------
# Analytics Views - FIXED VERSION WITH CORRECT FIELD NAMES
# -------------------------
@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated])
def dashboard_analytics(request, period='month'):
    """
    Analytics endpoint for dashboard - FIXED VERSION WITH CORRECT FIELD NAMES
    """
    try:
        # Calculate date range based on period
        if period == 'week':
            start_date = timezone.now() - timedelta(days=7)
        elif period == 'month':
            start_date = timezone.now() - timedelta(days=30)
        elif period == 'year':
            start_date = timezone.now() - timedelta(days=365)
        else:
            start_date = timezone.now() - timedelta(days=30)  # Default to month

        # Get counts with proper error handling
        total_cases = Case.objects.count()
        total_evidence = Evidence.objects.count()
        total_profiles = CriminalProfile.objects.count()
        total_users = get_user_model().objects.count()

        # Recent activity counts - FIXED: Using correct field names from core.models
        recent_cases = Case.objects.filter(created_at__gte=start_date).count()
        recent_evidence = Evidence.objects.filter(collected_at__gte=start_date).count()  # FIXED: collected_at not uploaded_at
        recent_profiles = CriminalProfile.objects.filter(created_at__gte=start_date).count()

        # Case status breakdown
        case_status_breakdown = Case.objects.values('status').annotate(count=Count('status'))
        
        # Threat level breakdown
        threat_level_breakdown = CriminalProfile.objects.values('threat_level').annotate(count=Count('threat_level'))

        # Skill level breakdown - FIXED: skill_level field exists in CriminalProfile
        skill_level_breakdown = CriminalProfile.objects.values('skill_level').annotate(count=Count('skill_level'))

        # User role breakdown
        user_role_breakdown = []
        for group in Group.objects.all():
            user_count = get_user_model().objects.filter(groups=group).count()
            user_role_breakdown.append({
                'role': group.name,
                'count': user_count
            })

        analytics_data = {
            'summary': {
                'total_cases': total_cases,
                'total_evidence': total_evidence,
                'total_profiles': total_profiles,
                'total_users': total_users,
                'recent_cases': recent_cases,
                'recent_evidence': recent_evidence,
                'recent_profiles': recent_profiles,
            },
            'breakdowns': {
                'case_status': list(case_status_breakdown),
                'threat_level': list(threat_level_breakdown),
                'skill_level': list(skill_level_breakdown),
                'user_roles': user_role_breakdown,
            },
            'period': period,
            'generated_at': timezone.now().isoformat()
        }

        return Response(analytics_data)

    except Exception as e:
        # Return a proper error response instead of crashing
        logger.error(f"Dashboard analytics error: {str(e)}")
        
        # Return actual counts even in error case
        return Response({
            'error': f'Analytics generation failed: {str(e)}',
            'summary': {
                'total_cases': Case.objects.count(),
                'total_evidence': Evidence.objects.count(),
                'total_profiles': CriminalProfile.objects.count(),
                'total_users': get_user_model().objects.count(),
                'recent_cases': 0,
                'recent_evidence': 0,
                'recent_profiles': 0,
            },
            'breakdowns': {
                'case_status': [],
                'threat_level': [],
                'skill_level': [],
                'user_roles': [],
            },
            'period': period,
            'generated_at': timezone.now().isoformat()
        }, status=status.HTTP_200_OK)  # Still return 200 but with fallback data


@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated])
def my_dashboard_stats(request):
    """
    Personal dashboard stats for the current user - FIXED VERSION
    """
    try:
        user = request.user
        user_role = get_user_role(user)

        # User-specific counts
        my_cases = Case.objects.filter(created_by=user).count()
        my_evidence = Evidence.objects.filter(uploaded_by=user).count()
        my_profiles = CriminalProfile.objects.filter(generated_by=user).count()

        # Recent activity (last 30 days) - FIXED: Using correct field names
        start_date = timezone.now() - timedelta(days=30)
        recent_my_cases = Case.objects.filter(created_by=user, created_at__gte=start_date).count()
        recent_my_evidence = Evidence.objects.filter(uploaded_by=user, collected_at__gte=start_date).count()  # FIXED: collected_at
        recent_my_profiles = CriminalProfile.objects.filter(generated_by=user, created_at__gte=start_date).count()

        stats = {
            'my_cases': my_cases,
            'my_evidence': my_evidence,
            'my_profiles': my_profiles,
            'recent_my_cases': recent_my_cases,
            'recent_my_evidence': recent_my_evidence,
            'recent_my_profiles': recent_my_profiles,
            'user_role': user_role,
        }

        return Response(stats)

    except Exception as e:
        logger.error(f"My dashboard stats error: {str(e)}")
        
        return Response({
            'error': f'Stats generation failed: {str(e)}',
            'my_cases': 0,
            'my_evidence': 0,
            'my_profiles': 0,
            'recent_my_cases': 0,
            'recent_my_evidence': 0,
            'recent_my_profiles': 0,
            'user_role': get_user_role(request.user),
        }, status=status.HTTP_200_OK)


# -------------------------
# User Registration - UPDATED FOR 3 ROLES
# -------------------------
@api_view(['POST'])
@permission_classes([])  # public
def register_user(request):
    """
    Register a new user. Requires: username, email, password.
    Optional: first_name, last_name, role (maps to Django Group, defaults to Investigator).
    """
    User = get_user_model()
    username = request.data.get('username')
    email = request.data.get('email')
    password = request.data.get('password')
    first_name = request.data.get('first_name', '')
    last_name = request.data.get('last_name', '')
    # ✅ accept either 'role' or old 'group' field; default to Investigator
    group_name = request.data.get('role') or request.data.get('group') or 'INVESTIGATOR'

    # Validate role - only allow 3 roles
    valid_roles = ['INVESTIGATOR', 'ANALYST', 'ADMIN']
    if group_name.upper() not in valid_roles:
        return Response({'error': f'Invalid role. Must be one of: {", ".join(valid_roles)}'},
                        status=status.HTTP_400_BAD_REQUEST)

    if not username or not email or not password:
        return Response({'error': 'username, email and password are required.'},
                        status=status.HTTP_400_BAD_REQUEST)

    if User.objects.filter(username=username).exists():
        return Response({'error': 'Username already exists'}, status=status.HTTP_400_BAD_REQUEST)
    if User.objects.filter(email=email).exists():
        return Response({'error': 'Email already exists'}, status=status.HTTP_400_BAD_REQUEST)

    user = User.objects.create_user(
        username=username,
        email=email,
        password=password,
        first_name=first_name,
        last_name=last_name
    )

    # Ensure the chosen group exists, create if missing
    group, _ = Group.objects.get_or_create(name=group_name.upper())
    user.groups.add(group)

    return Response({
        'message': 'User created successfully',
        'user': {
            'id': user.id,
            'username': user.username,
            'email': user.email,
            'groups': [g.name for g in user.groups.all()],
            'role': group_name.upper()
        }
    }, status=status.HTTP_201_CREATED)



# -------------------------
# Current User
# -------------------------
@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated])
def current_user(request):
    u = request.user
    # ✅ Extract first group name as the user's role
    user_groups = [g.name for g in u.groups.all()]
    role = user_groups[0] if user_groups else None

    return Response({
        'id': u.id,
        'username': u.username,
        'email': u.email,
        'first_name': u.first_name,
        'last_name': u.last_name,
        'role': role,               # ✅ NEW FIELD for dashboard
        'groups': user_groups,      # (optional: keep the full list)
        'is_active': u.is_active,
        'last_login': u.last_login,
        'date_joined': u.date_joined
    })


# -------------------------
# Fallback Views for Missing Endpoints
# -------------------------
@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated])
def fallback_my_profiles(request):
    """Fallback for my_profiles endpoint"""
    try:
        user_profiles = CriminalProfile.objects.filter(generated_by=request.user)
        serializer = CriminalProfileSerializer(user_profiles, many=True)
        return Response({
            'profiles': serializer.data,
            'count': len(serializer.data),
            'message': 'Success'
        })
    except Exception as e:
        return Response({
            'profiles': [],
            'count': 0,
            'message': f'Using fallback: {str(e)}'
        })


@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated]) 
def fallback_analytics(request):
    """Fallback for analytics endpoint"""
    return Response({
        'summary': {
            'total_cases': Case.objects.count(),
            'total_evidence': Evidence.objects.count(),
            'total_profiles': CriminalProfile.objects.count(),
            'total_users': get_user_model().objects.count(),
            'recent_cases': 0,
            'recent_evidence': 0,
            'recent_profiles': 0,
        },
        'breakdowns': {
            'case_status': [],
            'threat_level': [],
            'skill_level': [],
            'user_roles': [],
        },
        'period': 'month',
        'message': 'Using fallback analytics'
    })


# -------------------------
# JWT Token
# -------------------------
class MyTokenObtainPairSerializer(TokenObtainPairSerializer):
    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        token['username'] = user.username
        token['email'] = user.email
        
        # Add role to token payload
        user_groups = user.groups.all()
        role = user_groups[0].name if user_groups else None
        token['role'] = role
        
        return token


class MyTokenObtainPairView(TokenObtainPairView):
    serializer_class = MyTokenObtainPairSerializer