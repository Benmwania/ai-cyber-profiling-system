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
# Helper Functions
# -------------------------
def get_user_role(user):
    """Get user's role from their groups"""
    if not user or not user.is_authenticated:
        return None
    user_groups = user.groups.all()
    return user_groups[0].name if user_groups else None


# -------------------------
# Permissions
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
        return user_role in ['INVESTIGATOR', 'ANALYST', 'FORENSIC_EXPERT', 'FORENSIC', 'SUPERVISOR', 'ADMIN']


class IsForensicAnalystOrAbove(permissions.BasePermission):
    """Permission for evidence upload - allows Forensic Experts, Analysts, and Admins"""
    def has_permission(self, request, view):
        if request.method in permissions.SAFE_METHODS:
            return True
        user_role = get_user_role(request.user)
        return user_role in ['FORENSIC_EXPERT', 'FORENSIC', 'ANALYST', 'ADMIN']


class IsAnalystOrAbove(permissions.BasePermission):
    def has_permission(self, request, view):
        if request.method in permissions.SAFE_METHODS:
            return True
        user_role = get_user_role(request.user)
        return user_role in ['ANALYST', 'SUPERVISOR', 'ADMIN']


class IsAdminOrSupervisor(permissions.BasePermission):
    """Permission for user management - only Admin and Supervisor can manage users"""
    def has_permission(self, request, view):
        user_role = get_user_role(request.user)
        return user_role in ['ADMIN', 'SUPERVISOR']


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
# ViewSets
# -------------------------
class UserViewSet(viewsets.ModelViewSet):
    """
    API endpoint for managing users
    """
    queryset = get_user_model().objects.all().order_by('-date_joined')
    serializer_class = UserSerializer
    permission_classes = [permissions.IsAuthenticated, IsAdminOrSupervisor]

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
        
        # For presentation - show ALL cases to forensic experts
        if user_role in ['FORENSIC_EXPERT', 'FORENSIC']:
            return Case.objects.all()
        elif user_role == 'INVESTIGATOR':
            return Case.objects.filter(Q(created_by=user) | Q(status='OPEN'))
        elif user_role == 'ANALYST':
            return Case.objects.filter(Q(created_by=user) | Q(status='READY_FOR_ANALYSIS'))
        elif user_role in ['ADMIN', 'SUPERVISOR']:
            return Case.objects.all()
        else:
            return Case.objects.filter(created_by=user)

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)


class EvidenceViewSet(viewsets.ModelViewSet):
    queryset = Evidence.objects.all()
    serializer_class = EvidenceSerializer
    permission_classes = [permissions.IsAuthenticated, IsForensicAnalystOrAbove]

    def get_queryset(self):
        qs = Evidence.objects.all()
        case_id = self.request.query_params.get('case_id')
        user_role = get_user_role(self.request.user)
        
        # Admin/Supervisor can see all evidence, others only their own
        if user_role not in ['ADMIN', 'SUPERVISOR']:
            qs = qs.filter(uploaded_by=self.request.user)
            
        return qs.filter(related_case_id=case_id) if case_id else qs

    def perform_create(self, serializer):
        serializer.save(uploaded_by=self.request.user)


class CriminalProfileViewSet(viewsets.ModelViewSet):
    queryset = CriminalProfile.objects.all()
    serializer_class = CriminalProfileSerializer
    permission_classes = [permissions.IsAuthenticated, CanCreateProfile, IsInvestigatorOrAbove]

    def get_queryset(self):
        """Show profiles based on user role - FIXED: Analysts can see all profiles"""
        user_role = get_user_role(self.request.user)
        
        if user_role in ['ADMIN', 'SUPERVISOR', 'ANALYST']:
            # Admin, Supervisor, and Analysts can see ALL profiles
            return CriminalProfile.objects.all()
        else:
            # Other roles only see profiles they created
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
# User Registration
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
    group_name = request.data.get('role') or request.data.get('group') or 'Investigator'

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
    group, _ = Group.objects.get_or_create(name=group_name)
    user.groups.add(group)

    return Response({
        'message': 'User created successfully',
        'user': {
            'id': user.id,
            'username': user.username,
            'email': user.email,
            'groups': [g.name for g in user.groups.all()]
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