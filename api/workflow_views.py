# api/workflow_views.py

from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from django.db.models import Q, Count, Avg
from django.utils import timezone
from datetime import timedelta
from django.contrib.auth.models import Group
from django.contrib.auth import get_user_model
import logging

from core.models import Case, Evidence, CriminalProfile

logger = logging.getLogger(__name__)


# -------------------------
# Helper Functions - UPDATED FOR 3 ROLES
# -------------------------
def get_user_role(user):
    """Get user's role from their groups"""
    if not user or not user.is_authenticated:
        return None
    user_groups = user.groups.all()
    return user_groups[0].name if user_groups else None


def can_user_access_case(user, case):
    """Check if user can access this case"""
    user_role = get_user_role(user)
    
    # Admin can access all cases
    if user_role == 'ADMIN':
        return True
    
    # Check if user is assigned to the case or created it
    return (user == case.assigned_investigator or 
            user == case.assigned_analyst or
            user == case.created_by)


# ---------------- CASE ASSIGNMENTS & WORKFLOW ---------------- #

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def my_assignments(request):
    """Get cases assigned to current user"""
    user = request.user
    user_role = get_user_role(user)
    
    if user_role == 'ADMIN':
        # Admin can see all cases
        cases = Case.objects.all().order_by('-created_at')
    else:
        # Regular users only see cases they're involved with
        cases = Case.objects.filter(
            Q(assigned_investigator=user) |
            Q(assigned_analyst=user) |
            Q(created_by=user)
        ).distinct().order_by('-created_at')

    from .serializers import CaseSerializer
    serializer = CaseSerializer(cases, many=True, context={'request': request})
    return Response(serializer.data)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def available_cases(request):
    """Get cases available for current user to work on"""
    user = request.user
    user_role = get_user_role(user)

    if user_role == 'INVESTIGATOR':
        # Investigators see OPEN cases and their assigned cases
        cases = Case.objects.filter(
            Q(status='OPEN') |
            Q(assigned_investigator=user) |
            Q(created_by=user)
        ).distinct()
    elif user_role == 'ANALYST':
        # Analysts see READY_FOR_ANALYSIS cases and their assigned cases
        cases = Case.objects.filter(
            Q(status='READY_FOR_ANALYSIS') |
            Q(assigned_analyst=user) |
            Q(created_by=user)
        ).distinct()
    elif user_role == 'ADMIN':
        # Admin sees all cases
        cases = Case.objects.all()
    else:
        cases = Case.objects.none()

    from .serializers import CaseSerializer
    serializer = CaseSerializer(cases, many=True, context={'request': request})
    return Response(serializer.data)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def assign_case_team(request, case_id):
    """Assign team members to a case"""
    try:
        case = Case.objects.get(id=case_id)
        user = request.user
        user_role = get_user_role(user)

        # Only Admin or assigned investigator can assign team
        if not (user_role == 'ADMIN' or user == case.assigned_investigator):
            return Response({'error': 'Permission denied'}, status=status.HTTP_403_FORBIDDEN)

        investigator_id = request.data.get('investigator_id')
        analyst_id = request.data.get('analyst_id')

        if investigator_id:
            try:
                investigator = get_user_model().objects.get(id=investigator_id)
                # FIXED: Check for INVESTIGATOR role (includes forensic expert capabilities)
                if investigator.groups.filter(name='INVESTIGATOR').exists():
                    case.assigned_investigator = investigator
                    # Move directly to evidence collection when investigator assigned
                    if case.status == 'OPEN':
                        case.status = 'EVIDENCE_COLLECTION'
            except get_user_model().DoesNotExist:
                return Response({'error': 'Investigator not found'}, status=status.HTTP_404_NOT_FOUND)

        if analyst_id:
            try:
                analyst = get_user_model().objects.get(id=analyst_id)
                # FIXED: Check for ANALYST role
                if analyst.groups.filter(name='ANALYST').exists():
                    case.assigned_analyst = analyst
            except get_user_model().DoesNotExist:
                return Response({'error': 'Analyst not found'}, status=status.HTTP_404_NOT_FOUND)

        case.save()

        from .serializers import CaseSerializer
        return Response(CaseSerializer(case, context={'request': request}).data)

    except Case.DoesNotExist:
        return Response({'error': 'Case not found'}, status=status.HTTP_404_NOT_FOUND)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def update_case_status(request, case_id):
    """Update case workflow status"""
    try:
        case = Case.objects.get(id=case_id)
        new_status = request.data.get('status')
        user = request.user
        user_role = get_user_role(user)

        # Check if user can access this case
        if not can_user_access_case(user, case):
            return Response({'error': 'Access denied to this case'}, status=status.HTTP_403_FORBIDDEN)

        # Valid status transitions
        valid_transitions = {
            'OPEN': ['EVIDENCE_COLLECTION'],
            'EVIDENCE_COLLECTION': ['READY_FOR_ANALYSIS'],
            'READY_FOR_ANALYSIS': ['UNDER_ANALYSIS'],
            'UNDER_ANALYSIS': ['UNDER_REVIEW'],
            'UNDER_REVIEW': ['CLOSED', 'UNDER_ANALYSIS'],
        }

        if new_status not in valid_transitions.get(case.status, []):
            return Response({'error': 'Invalid status transition'}, status=status.HTTP_400_BAD_REQUEST)

        # Check role-based permissions for status changes
        # FIXED: INVESTIGATOR role can perform evidence collection tasks
        if new_status == 'EVIDENCE_COLLECTION' and not (user == case.assigned_investigator or user_role == 'ADMIN'):
            return Response({'error': 'Only assigned investigator can start evidence collection'}, status=status.HTTP_403_FORBIDDEN)

        if new_status == 'READY_FOR_ANALYSIS' and not (user == case.assigned_investigator or user_role == 'ADMIN'):
            return Response({'error': 'Only assigned investigator can mark ready for analysis'}, status=status.HTTP_403_FORBIDDEN)

        if new_status == 'UNDER_ANALYSIS' and not (user == case.assigned_analyst or user_role == 'ADMIN'):
            return Response({'error': 'Only assigned analyst can start analysis'}, status=status.HTTP_403_FORBIDDEN)

        if new_status == 'UNDER_REVIEW' and not (user == case.assigned_analyst or user_role == 'ADMIN'):
            return Response({'error': 'Only assigned analyst can submit for review'}, status=status.HTTP_403_FORBIDDEN)

        if new_status == 'CLOSED' and user_role != 'ADMIN':
            return Response({'error': 'Only admin can close cases'}, status=status.HTTP_403_FORBIDDEN)

        case.status = new_status
        if new_status == 'CLOSED':
            case.closed_at = timezone.now()
        case.save()

        from .serializers import CaseSerializer
        return Response(CaseSerializer(case, context={'request': request}).data)

    except Case.DoesNotExist:
        return Response({'error': 'Case not found'}, status=status.HTTP_404_NOT_FOUND)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_users_by_role(request, role):
    """
    Get users by role for assignment
    FIXED: Returns array directly for frontend compatibility
    """
    try:
        # Convert role to uppercase to match your permission system
        role_upper = role.upper()
        
        # Validate role - only allow 3 roles
        valid_roles = ['INVESTIGATOR', 'ANALYST', 'ADMIN']
        if role_upper not in valid_roles:
            return Response(
                {'error': f'Invalid role. Must be one of: {", ".join(valid_roles)}'}, 
                status=status.HTTP_400_BAD_REQUEST
            )
            
        # Get users with this role
        group = Group.objects.get(name=role_upper)
        users = get_user_model().objects.filter(
            groups=group, 
            is_active=True
        ).order_by('first_name', 'last_name')
        
        # Return simplified user data for frontend dropdowns
        user_data = []
        for user in users:
            user_data.append({
                'id': user.id,
                'username': user.username,
                'email': user.email,
                'first_name': user.first_name or '',
                'last_name': user.last_name or '',
                'full_name': f"{user.first_name or ''} {user.last_name or ''}".strip() or user.username,
                'role': role_upper
            })
        
        # FIXED: Return just the array instead of an object
        return Response(user_data)
        
    except Group.DoesNotExist:
        return Response(
            {'error': f'Role "{role}" not found. Available roles: INVESTIGATOR, ANALYST, ADMIN'}, 
            status=status.HTTP_404_NOT_FOUND
        )
    except Exception as e:
        logger.error(f"Error in get_users_by_role: {str(e)}")
        return Response(
            {'error': f'Failed to get users by role: {str(e)}'}, 
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


# ---------------- ANALYTICS & EXPORT ---------------- #

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_analytics_dashboard(request, time_range='month'):
    """
    Get comprehensive analytics data for dashboard
    time_range: 'week', 'month', 'quarter'
    """
    try:
        end_date = timezone.now()
        if time_range == 'week':
            start_date = end_date - timedelta(days=7)
        elif time_range == 'month':
            start_date = end_date - timedelta(days=30)
        else:  # quarter
            start_date = end_date - timedelta(days=90)

        user = request.user
        user_role = get_user_role(user)

        # Base querysets - apply user filters if not admin
        if user_role == 'ADMIN':
            cases_qs = Case.objects.all()
            evidence_qs = Evidence.objects.all()
            profiles_qs = CriminalProfile.objects.all()
        else:
            # Regular users only see their own data
            cases_qs = Case.objects.filter(
                Q(assigned_investigator=user) |
                Q(assigned_analyst=user) |
                Q(created_by=user)
            )
            evidence_qs = Evidence.objects.filter(uploaded_by=user)
            profiles_qs = CriminalProfile.objects.filter(generated_by=user)

        # Case Status Distribution
        case_status_distribution = cases_qs.filter(
            created_at__range=[start_date, end_date]
        ).values('status').annotate(
            count=Count('id')
        ).order_by('status')

        total_cases = sum(item['count'] for item in case_status_distribution)
        case_status_data = []
        for item in case_status_distribution:
            percentage = round((item['count'] / total_cases * 100) if total_cases > 0 else 0, 1)
            case_status_data.append({
                'status': item['status'],
                'count': item['count'],
                'percentage': percentage
            })

        # Threat Level Breakdown
        threat_level_breakdown = profiles_qs.filter(
            created_at__range=[start_date, end_date]
        ).values('threat_level').annotate(
            count=Count('id')
        ).order_by('threat_level')

        threat_data = []
        color_map = {
            'LOW': 'bg-green-500',
            'MEDIUM': 'bg-yellow-500',
            'HIGH': 'bg-orange-500',
            'CRITICAL': 'bg-red-500'
        }

        for item in threat_level_breakdown:
            threat_data.append({
                'level': item['threat_level'],
                'count': item['count'],
                'color': color_map.get(item['threat_level'], 'bg-gray-500')
            })

        # Monthly Trends (last 3 months)
        monthly_trends = []
        for i in range(3):
            month_start = end_date - timedelta(days=30 * (i + 1))
            month_end = end_date - timedelta(days=30 * i)

            cases_count = cases_qs.filter(
                created_at__range=[month_start, month_end]
            ).count()

            profiles_count = profiles_qs.filter(
                created_at__range=[month_start, month_end]
            ).count()

            monthly_trends.append({
                'month': month_start.strftime('%b'),
                'cases': cases_count,
                'profiles': profiles_count
            })

        monthly_trends.reverse()

        # Team Performance (only for admin)
        team_data = []
        if user_role == 'ADMIN':
            try:
                # FIXED: Get active users from INVESTIGATOR and ANALYST groups only
                team_users = get_user_model().objects.filter(
                    groups__name__in=['INVESTIGATOR', 'ANALYST'],
                    is_active=True
                )[:5]  # Limit to 5 users for performance

                for team_user in team_users:
                    # Count cases created by this user
                    cases_count = Case.objects.filter(
                        created_by=team_user,
                        created_at__range=[start_date, end_date]
                    ).count()

                    # Count evidence uploaded by this user
                    evidence_count = Evidence.objects.filter(
                        uploaded_by=team_user,
                        collected_at__range=[start_date, end_date]
                    ).count()

                    # Count profiles generated by this user
                    profiles_count = CriminalProfile.objects.filter(
                        generated_by=team_user,
                        created_at__range=[start_date, end_date]
                    ).count()

                    # Only include users with activity
                    if cases_count > 0 or evidence_count > 0 or profiles_count > 0:
                        team_data.append({
                            'user': f"{team_user.first_name} {team_user.last_name}".strip() or team_user.username,
                            'cases': cases_count,
                            'evidence': evidence_count,
                            'profiles': profiles_count
                        })

            except Exception as team_error:
                logger.warning(f"Team performance calculation failed: {team_error}")
                # Continue without team data rather than failing the entire request

        # AI Accuracy Data
        ai_accuracy_data = []
        
        # Calculate AI performance metrics from actual data
        total_profiles = profiles_qs.filter(
            created_at__range=[start_date, end_date]
        ).count()
        
        # Initialize variables to avoid reference before assignment
        avg_confidence = 0
        accuracy_rate = 0
        high_confidence_profiles = 0
        
        if total_profiles > 0:
            # Average confidence score across all profiles
            try:
                avg_confidence_result = profiles_qs.filter(
                    created_at__range=[start_date, end_date]
                ).aggregate(avg_conf=Avg('ai_confidence'))
                avg_confidence = avg_confidence_result['avg_conf'] or 0
            except Exception as e:
                logger.warning(f"Error calculating average confidence: {e}")
                avg_confidence = 0
            
            # Profiles with high confidence (> 0.7)
            try:
                high_confidence_profiles = profiles_qs.filter(
                    created_at__range=[start_date, end_date],
                    ai_confidence__gt=0.7
                ).count()
            except Exception as e:
                logger.warning(f"Error counting high confidence profiles: {e}")
                high_confidence_profiles = 0
            
            # Calculate accuracy based on profiles that were reviewed and approved
            try:
                approved_profiles = profiles_qs.filter(
                    created_at__range=[start_date, end_date],
                    status='APPROVED'
                ).count()
                accuracy_rate = (approved_profiles / total_profiles) if total_profiles > 0 else 0
            except Exception as e:
                logger.warning(f"Error calculating accuracy rate: {e}")
                accuracy_rate = 0
            
            # Generate monthly AI performance trend
            try:
                for i in range(3):
                    trend_start = end_date - timedelta(days=30 * (i + 1))
                    trend_end = end_date - timedelta(days=30 * i)
                    
                    month_profiles = profiles_qs.filter(
                        created_at__range=[trend_start, trend_end]
                    )
                    month_total = month_profiles.count()
                    
                    if month_total > 0:
                        try:
                            month_avg_confidence_result = month_profiles.aggregate(
                                avg_conf=Avg('ai_confidence')
                            )
                            month_avg_confidence = month_avg_confidence_result['avg_conf'] or 0
                            month_approved = month_profiles.filter(status='APPROVED').count()
                            month_accuracy = (month_approved / month_total) if month_total > 0 else 0
                        except Exception as e:
                            month_avg_confidence = 0
                            month_accuracy = 0
                    else:
                        month_avg_confidence = 0
                        month_accuracy = 0
                    
                    ai_accuracy_data.append({
                        'date': trend_start.strftime('%Y-%m'),
                        'accuracy': round(month_accuracy, 2),
                        'confidence': round(month_avg_confidence, 2)
                    })
                
                ai_accuracy_data.reverse()
            except Exception as e:
                logger.warning(f"Error generating AI accuracy trend: {e}")
                # Provide at least current month data
                ai_accuracy_data = [{
                    'date': timezone.now().strftime('%Y-%m'),
                    'accuracy': round(accuracy_rate, 2),
                    'confidence': round(avg_confidence, 2)
                }]
        else:
            # No profiles yet, return empty but realistic structure
            ai_accuracy_data = [{
                'date': timezone.now().strftime('%Y-%m'),
                'accuracy': 0,
                'confidence': 0
            }]

        analytics_data = {
            'caseStatusDistribution': case_status_data,
            'threatLevelBreakdown': threat_data,
            'monthlyTrends': monthly_trends,
            'teamPerformance': team_data,
            'aiAccuracy': ai_accuracy_data,
            'timeRange': time_range,
            'totalCases': total_cases,
            'totalEvidence': evidence_qs.filter(collected_at__range=[start_date, end_date]).count(),
            'totalProfiles': total_profiles,
            'aiPerformance': {
                'averageConfidence': round(avg_confidence, 2),
                'accuracyRate': round(accuracy_rate, 2),
                'highConfidenceProfiles': high_confidence_profiles
            }
        }

        return Response(analytics_data)

    except Exception as e:
        logger.error(f"Analytics dashboard error: {str(e)}", exc_info=True)
        return Response(
            {'error': f'Failed to load analytics data: {str(e)}'}, 
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_export_data(request, export_type='pdf'):
    """
    Prepare data for export (PDF, CSV, etc.)
    """
    try:
        end_date = timezone.now()
        start_date = end_date - timedelta(days=30)  # Last month

        user = request.user
        user_role = get_user_role(user)

        # Apply user filters if not admin
        if user_role == 'ADMIN':
            cases_qs = Case.objects.all()
            evidence_qs = Evidence.objects.all()
            profiles_qs = CriminalProfile.objects.all()
        else:
            cases_qs = Case.objects.filter(
                Q(assigned_investigator=user) |
                Q(assigned_analyst=user) |
                Q(created_by=user)
            )
            evidence_qs = Evidence.objects.filter(uploaded_by=user)
            profiles_qs = CriminalProfile.objects.filter(generated_by=user)

        export_data = {
            'metadata': {
                'export_type': export_type,
                'generated_at': timezone.now().isoformat(),
                'generated_by': f"{request.user.first_name} {request.user.last_name}",
                'time_period': f"{start_date.strftime('%Y-%m-%d')} to {end_date.strftime('%Y-%m-%d')}"
            },
            'summary': {
                'total_cases': cases_qs.filter(created_at__range=[start_date, end_date]).count(),
                'total_evidence': evidence_qs.filter(collected_at__range=[start_date, end_date]).count(),
                'total_profiles': profiles_qs.filter(created_at__range=[start_date, end_date]).count(),
                'closed_cases': cases_qs.filter(status='CLOSED', created_at__range=[start_date, end_date]).count(),
            },
            'case_breakdown': list(cases_qs.filter(
                created_at__range=[start_date, end_date]
            ).values('status').annotate(count=Count('id')).order_by('-count')),
            'threat_analysis': list(profiles_qs.filter(
                created_at__range=[start_date, end_date]
            ).values('threat_level').annotate(count=Count('id')).order_by('threat_level')),
            'ai_performance': {
                'profiles_generated': profiles_qs.filter(
                    created_at__range=[start_date, end_date]
                ).count(),
                'average_confidence': profiles_qs.filter(
                    created_at__range=[start_date, end_date]
                ).aggregate(avg_confidence=Avg('ai_confidence'))['avg_confidence'] or 0,
                'evidence_analyzed': evidence_qs.filter(
                    extracted_data__has_key='ai_analysis',
                    collected_at__range=[start_date, end_date]
                ).count()
            }
        }

        return Response(export_data)

    except Exception as e:
        logger.error(f"Export data error: {e}")
        return Response({'error': 'Failed to prepare export data'}, status=500)


# ---------------- PDF GENERATION ---------------- #

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def generate_pdf_report(request):
    """
    Generate and download PDF analytics report
    """
    try:
        # For now, return a placeholder response
        # PDF generation will be implemented when pdf_service.py is created
        return Response({
            'message': 'PDF export service is being implemented',
            'status': 'coming_soon'
        }, status=status.HTTP_501_NOT_IMPLEMENTED)

    except Exception as e:
        logger.error(f"PDF report generation failed: {e}")
        return Response({'error': 'PDF generation service not available yet'}, status=status.HTTP_501_NOT_IMPLEMENTED)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def generate_case_pdf(request, case_id):
    """
    Generate detailed PDF report for specific case
    """
    try:
        case = Case.objects.get(id=case_id)
        user = request.user

        # Check if user can access this case
        if not can_user_access_case(user, case):
            return Response({'error': 'Access denied to this case'}, status=status.HTTP_403_FORBIDDEN)

        # Placeholder: Similar implementation to analytics report
        return Response({
            'message': 'Case PDF generation service is being implemented',
            'case_id': case_id,
            'case_number': case.case_number,
            'status': 'coming_soon'
        })

    except Case.DoesNotExist:
        return Response({'error': 'Case not found'}, status=404)
    except Exception as e:
        logger.error(f"Case PDF generation failed: {e}")
        return Response({'error': 'Case PDF generation service not available yet'}, status=status.HTTP_501_NOT_IMPLEMENTED)