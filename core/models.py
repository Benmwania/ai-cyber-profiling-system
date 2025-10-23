from django.db import models
from django.contrib.auth.models import AbstractUser
from django.conf import settings
from django.db.models import Q
from django.utils import timezone
import uuid


class User(AbstractUser):
    """
    Custom User model extending Django's AbstractUser with additional
    department and identification fields. Uses Django Groups to determine roles.
    """
    department = models.CharField(max_length=100, blank=True)
    phone_number = models.CharField(max_length=20, blank=True)
    badge_number = models.CharField(max_length=20, blank=True)

    def get_role_display(self):
        """Return the first group name as the user's role, or 'Unassigned'."""
        groups = self.groups.all()
        return groups[0].name if groups else 'Unassigned'

    def can_create_cases(self):
        """Check if user can create cases (Investigator or Admin)"""
        return self.groups.filter(name__in=['INVESTIGATOR', 'ADMIN']).exists()

    def can_upload_evidence(self):
        """Check if user can upload evidence (Forensic Expert, Admin, or Analyst)"""
        return self.groups.filter(name__in=['FORENSIC_EXPERT', 'ADMIN', 'ANALYST']).exists()

    def can_analyze_profiles(self):
        """Check if user can analyze profiles (Analyst, Admin, or Supervisor)"""
        return self.groups.filter(name__in=['ANALYST', 'ADMIN', 'SUPERVISOR']).exists()

    def can_manage_users(self):
        """Check if user can manage users (Admin only)"""
        return self.groups.filter(name='ADMIN').exists()

    def get_available_cases(self):
        """
        Returns cases where this user is assigned in any capacity
        or open cases that need assignment.
        """
        return Case.objects.filter(
            Q(assigned_investigator=self) |
            Q(assigned_forensic=self) |
            Q(assigned_analyst=self) |
            Q(created_by=self) |
            (Q(status='OPEN') & Q(assigned_investigator__isnull=True))
        ).distinct()

    def __str__(self):
        return f"{self.get_full_name() or self.username} ({self.get_role_display()})"


class Case(models.Model):
    """
    Represents an investigation case with lifecycle statuses and priorities.
    """
    CASE_STATUS = (
        ('OPEN', 'Open - Needs Assignment'),
        ('ASSIGNED', 'Assigned - Investigation Ongoing'),
        ('EVIDENCE_COLLECTION', 'Evidence Collection'),
        ('READY_FOR_ANALYSIS', 'Ready for Profiling'),
        ('UNDER_ANALYSIS', 'Under Analysis'),
        ('UNDER_REVIEW', 'Under Supervisor Review'),
        ('CLOSED', 'Closed - Completed'),
    )

    PRIORITY_LEVELS = (
        ('LOW', 'Low'),
        ('MEDIUM', 'Medium'),
        ('HIGH', 'High'),
        ('CRITICAL', 'Critical'),
    )

    case_number = models.CharField(max_length=50, unique=True, blank=True)
    name = models.CharField(max_length=255)
    description = models.TextField()
    priority = models.CharField(max_length=10, choices=PRIORITY_LEVELS, default='MEDIUM')
    status = models.CharField(max_length=20, choices=CASE_STATUS, default='OPEN')

    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='created_cases')
    assigned_investigator = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name='investigator_cases')
    assigned_forensic = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name='forensic_cases')
    assigned_analyst = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name='analyst_cases')

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    closed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ['-created_at']

    def save(self, *args, **kwargs):
        """
        Auto-generate a unique case_number when creating a new case.
        Format: CYB-YYYY-MM-XXXX (sequential per month).
        """
        if not self.case_number:
            today = timezone.now()
            year_month_cases = Case.objects.filter(
                created_at__year=today.year,
                created_at__month=today.month
            ).count()
            sequence = year_month_cases + 1
            self.case_number = f"CYB-{today.year}-{today.month:02d}-{sequence:04d}"
            
            while Case.objects.filter(case_number=self.case_number).exists():
                sequence += 1
                self.case_number = f"CYB-{today.year}-{today.month:02d}-{sequence:04d}"
                
        super().save(*args, **kwargs)

    def get_available_actions(self, user):
        """
        Determine the actions a user can take on this case
        depending on their role and case status.
        """
        actions = []
        user_role = user.get_role_display()
        user_role_upper = user_role.upper() if user_role else ''

        if user_role_upper in ['INVESTIGATOR', 'ADMIN']:
            if self.status == 'OPEN':
                actions.extend(['assign_team', 'update_details'])
            elif self.status == 'ASSIGNED':
                actions.extend(['mark_evidence_collection', 'update_progress'])

        if user_role_upper in ['FORENSIC_EXPERT', 'ADMIN'] and (user == self.assigned_forensic or user_role_upper == 'ADMIN'):
            if self.status == 'EVIDENCE_COLLECTION':
                actions.extend(['upload_evidence', 'mark_ready_for_analysis'])

        if user_role_upper in ['ANALYST', 'ADMIN'] and (user == self.assigned_analyst or user_role_upper == 'ADMIN'):
            if self.status == 'READY_FOR_ANALYSIS':
                actions.extend(['create_profile', 'start_analysis'])
            elif self.status == 'UNDER_ANALYSIS':
                actions.extend(['submit_for_review'])

        if user_role_upper in ['SUPERVISOR', 'ADMIN']:
            if self.status == 'UNDER_REVIEW':
                actions.extend(['approve_profile', 'request_revision', 'close_case'])

        return actions

    def __str__(self):
        return f"{self.case_number}: {self.name}"


class Evidence(models.Model):
    """
    Digital evidence collected for a case with optional extracted data.
    """
    EVIDENCE_TYPE = (
        ('NETWORK_LOGS', 'Network Logs'),
        ('MALWARE_SAMPLE', 'Malware Sample'),
        ('EMAIL_HEADERS', 'Email Headers'),
        ('BROWSER_HISTORY', 'Browser History'),
        ('MEMORY_DUMP', 'Memory Dump'),
        ('DISK_IMAGE', 'Disk Image'),
        ('SOCIAL_MEDIA', 'Social Media Activity'),
        ('TRANSACTION_LOGS', 'Transaction Logs'),
        ('OTHER', 'Other Digital Evidence'),
    )

    related_case = models.ForeignKey(Case, on_delete=models.CASCADE, related_name='evidence_set')
    name = models.CharField(max_length=255)
    evidence_type = models.CharField(max_length=20, choices=EVIDENCE_TYPE)
    description = models.TextField()
    file = models.FileField(upload_to='evidence/%Y/%m/%d/', null=True, blank=True)

    hash_value = models.CharField(max_length=64, blank=True)
    file_size = models.BigIntegerField(default=0)
    uploaded_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='uploaded_evidence')
    collected_at = models.DateTimeField(auto_now_add=True)

    extracted_data = models.JSONField(default=dict, blank=True)
    analysis_notes = models.TextField(blank=True)

    class Meta:
        ordering = ['-collected_at']
        verbose_name_plural = "Evidence"

    def __str__(self):
        return f"{self.name} ({self.related_case.case_number})"


# -------------------------------------------------
# UPDATED CRIMINAL PROFILE MODEL (Enhanced Version)
# -------------------------------------------------
class CriminalProfile(models.Model):
    SKILL_LEVELS = [
        ('NOVICE', 'Novice'),
        ('INTERMEDIATE', 'Intermediate'),
        ('ADVANCED', 'Advanced'),
        ('EXPERT', 'Expert'),
    ]

    THREAT_LEVELS = [
        ('LOW', 'Low'),
        ('MEDIUM', 'Medium'),
        ('HIGH', 'High'),
        ('CRITICAL', 'Critical'),
    ]

    # FIXED: Changed from OneToOneField to ForeignKey to allow multiple profiles per case
    related_case = models.ForeignKey(Case, on_delete=models.CASCADE, related_name='criminal_profiles')

    alias = models.CharField(max_length=200)
    threat_level = models.CharField(max_length=20, choices=THREAT_LEVELS, default='MEDIUM')
    skill_level = models.CharField(max_length=20, choices=SKILL_LEVELS, default='INTERMEDIATE')
    
    # JSON fields for flexible data storage
    known_aliases = models.JSONField(default=list, blank=True)
    primary_techniques = models.JSONField(default=list, blank=True)
    tools_used = models.JSONField(default=list, blank=True)
    motivations = models.JSONField(default=list, blank=True)
    common_targets = models.JSONField(default=list, blank=True)
    attack_patterns = models.JSONField(default=list, blank=True)
    infrastructure = models.JSONField(default=list, blank=True)
    iocs = models.JSONField(default=list, blank=True)  # Indicators of Compromise
    predicted_targets = models.JSONField(default=list, blank=True)
    risk_assessment = models.JSONField(default=dict, blank=True)

    # Text fields
    behavioral_analysis = models.TextField(blank=True)
    ai_generated_summary = models.TextField(blank=True)
    
    # Analysis metadata
    ai_confidence = models.FloatField(default=0.0)
    confidence_score = models.FloatField(default=0.0)
    ai_model_version = models.CharField(max_length=50, default='v2.0', blank=True)
    
    # Operational intelligence
    operational_hours = models.CharField(max_length=100, blank=True)
    probable_origin = models.CharField(max_length=100, blank=True)
    campaign_affiliation = models.CharField(max_length=200, blank=True)
    
    # Relationships and status
    related_profiles = models.ManyToManyField('self', blank=True, symmetrical=False)
    generated_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True)
    status = models.CharField(max_length=20, default='DRAFT')
    
    # Timestamps
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']
        db_table = 'criminal_profiles'

    def __str__(self):
        return f"{self.alias} (Case: {self.related_case.case_number})"

    def save(self, *args, **kwargs):
        """
        Auto-generate alias if not provided and set confidence score.
        """
        if not self.alias and self.related_case:
            # Generate a default alias based on case number
            self.alias = f"APT-{self.related_case.case_number}"
        
        # Ensure confidence score is set
        if not self.confidence_score and self.ai_confidence > 0:
            self.confidence_score = self.ai_confidence
            
        super().save(*args, **kwargs)


# -------------------------
# Signal handlers for data consistency
# -------------------------
from django.db.models.signals import post_save
from django.dispatch import receiver

@receiver(post_save, sender=CriminalProfile)
def update_case_status_on_profile_creation(sender, instance, created, **kwargs):
    """
    When a criminal profile is created, update the case status to UNDER_ANALYSIS
    if it was previously READY_FOR_ANALYSIS.
    """
    if created and instance.related_case.status == 'READY_FOR_ANALYSIS':
        instance.related_case.status = 'UNDER_ANALYSIS'
        instance.related_case.save()


# -------------------------
# Analytics and Reporting Models (NEW)
# -------------------------
class CaseAssignment(models.Model):
    """
    Tracks case assignments for workflow analytics
    """
    case = models.ForeignKey(Case, on_delete=models.CASCADE)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    role = models.CharField(max_length=50)  # INVESTIGATOR, FORENSIC, ANALYST
    assigned_at = models.DateTimeField(auto_now_add=True)
    completed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ['-assigned_at']

    def __str__(self):
        return f"{self.user.username} as {self.role} on {self.case.case_number}"


class SystemAuditLog(models.Model):
    """
    System audit log for tracking user actions
    """
    ACTION_TYPES = (
        ('LOGIN', 'User Login'),
        ('LOGOUT', 'User Logout'),
        ('CASE_CREATE', 'Case Created'),
        ('CASE_UPDATE', 'Case Updated'),
        ('EVIDENCE_UPLOAD', 'Evidence Uploaded'),
        ('PROFILE_CREATE', 'Profile Created'),
        ('PROFILE_UPDATE', 'Profile Updated'),
        ('USER_CREATE', 'User Created'),
        ('USER_UPDATE', 'User Updated'),
    )

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True)
    action_type = models.CharField(max_length=20, choices=ACTION_TYPES)
    description = models.TextField()
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    user_agent = models.TextField(blank=True)
    timestamp = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-timestamp']

    def __str__(self):
        return f"{self.user.username if self.user else 'System'} - {self.action_type} at {self.timestamp}"


# -------------------------
# Default data setup function
# -------------------------
def create_default_groups():
    """
    Create default user groups if they don't exist
    """
    from django.contrib.auth.models import Group
    
    default_groups = [
        'ADMIN',
        'SUPERVISOR', 
        'INVESTIGATOR',
        'FORENSIC_EXPERT',
        'ANALYST'
    ]
    
    for group_name in default_groups:
        Group.objects.get_or_create(name=group_name)