from rest_framework import serializers
from django.contrib.auth import get_user_model
from core.models import Case, Evidence, CriminalProfile
from django.contrib.auth.models import Group

# Get the custom User model
User = get_user_model()


# -------------------------
# Helper Functions
# -------------------------
def get_user_display_name(user):
    """Safely get user's display name"""
    if not user:
        return None
    if user.first_name and user.last_name:
        return f"{user.first_name} {user.last_name}"
    return user.username


# -------------------------
# User Serializer
# -------------------------
class UserSerializer(serializers.ModelSerializer):
    """Serializer for returning user details including role and groups."""
    role = serializers.SerializerMethodField()
    groups = serializers.SerializerMethodField()
    display_name = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            'id', 'username', 'email', 'first_name', 'last_name',
            'role', 'groups', 'display_name', 'is_active', 'last_login', 'date_joined'
        ]
        read_only_fields = ['last_login', 'date_joined']

    def get_role(self, obj):
        groups = obj.groups.all()
        return groups[0].name if groups else None

    def get_groups(self, obj):
        return [group.name for group in obj.groups.all()]

    def get_display_name(self, obj):
        return get_user_display_name(obj)


# -------------------------
# Case / Evidence
# -------------------------
class CaseSerializer(serializers.ModelSerializer):
    created_by_name = serializers.SerializerMethodField()
    assigned_investigator_name = serializers.SerializerMethodField()
    assigned_forensic_name = serializers.SerializerMethodField()
    assigned_analyst_name = serializers.SerializerMethodField()
    available_actions = serializers.SerializerMethodField()
    evidence_count = serializers.SerializerMethodField()
    has_profile = serializers.SerializerMethodField()

    class Meta:
        model = Case
        fields = '__all__'
        read_only_fields = ['created_by', 'created_at', 'updated_at', 'closed_at']

    def get_created_by_name(self, obj):
        return get_user_display_name(obj.created_by)

    def get_assigned_investigator_name(self, obj):
        return get_user_display_name(obj.assigned_investigator)

    def get_assigned_forensic_name(self, obj):
        return get_user_display_name(obj.assigned_forensic)

    def get_assigned_analyst_name(self, obj):
        return get_user_display_name(obj.assigned_analyst)

    def get_available_actions(self, obj):
        request = self.context.get('request')
        if not request or not request.user.is_authenticated:
            return []

        user_groups = request.user.groups.all()
        user_role = user_groups[0].name if user_groups else None
        actions = []

        if obj.status == 'OPEN' and user_role in ['INVESTIGATOR', 'ADMIN']:
            actions.append('assign_team')
        if obj.status == 'ASSIGNED' and (request.user == obj.assigned_investigator or user_role in ['ADMIN', 'SUPERVISOR']):
            actions.append('start_evidence_collection')
        if obj.status == 'EVIDENCE_COLLECTION' and (request.user == obj.assigned_forensic or user_role in ['ADMIN', 'SUPERVISOR']):
            actions.append('mark_ready_for_analysis')
        if obj.status == 'READY_FOR_ANALYSIS' and (request.user == obj.assigned_analyst or user_role in ['ADMIN', 'SUPERVISOR']):
            actions.append('start_analysis')
        if obj.status == 'UNDER_ANALYSIS' and (request.user == obj.assigned_analyst or user_role in ['ADMIN', 'SUPERVISOR']):
            actions.append('submit_for_review')
        if obj.status == 'UNDER_REVIEW' and user_role in ['SUPERVISOR', 'ADMIN']:
            actions.extend(['approve', 'request_revision', 'close_case'])
        return actions

    def get_evidence_count(self, obj):
        return obj.evidence_set.count()

    def get_has_profile(self, obj):
        return hasattr(obj, 'criminalprofile')

    def create(self, validated_data):
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            validated_data['created_by'] = request.user
        return super().create(validated_data)


class EvidenceSerializer(serializers.ModelSerializer):
    uploaded_by_name = serializers.SerializerMethodField()
    case_name = serializers.CharField(source='related_case.name', read_only=True)
    case_number = serializers.CharField(source='related_case.case_number', read_only=True)

    class Meta:
        model = Evidence
        fields = '__all__'
        read_only_fields = ['uploaded_by', 'collected_at', 'extracted_data']

    def get_uploaded_by_name(self, obj):
        return get_user_display_name(obj.uploaded_by)

    def create(self, validated_data):
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            validated_data['uploaded_by'] = request.user
        return super().create(validated_data)


# -------------------------
# UPDATED CRIMINAL PROFILE SERIALIZERS
# -------------------------
class CriminalProfileSerializer(serializers.ModelSerializer):
    related_case_number = serializers.CharField(source='related_case.case_number', read_only=True)
    generated_by_name = serializers.CharField(source='generated_by.get_full_name', read_only=True)

    class Meta:
        model = CriminalProfile
        fields = [
            'id', 'alias', 'related_case', 'related_case_number', 'threat_level',
            'known_aliases', 'primary_techniques', 'tools_used', 'motivations',
            'common_targets', 'behavioral_analysis', 'ai_confidence', 'confidence_score',
            'ai_generated_summary', 'ai_model_version', 'generated_by', 'generated_by_name',
            'status', 'created_at', 'updated_at',
            # PHASE 1: New fields
            'skill_level', 'attack_patterns', 'infrastructure', 'operational_hours',
            'probable_origin', 'iocs',
            # PHASE 2: Relationship fields
            'related_profiles', 'campaign_affiliation',
            # PHASE 3: Predictive fields
            'predicted_targets', 'risk_assessment'
        ]
        read_only_fields = ['created_at', 'updated_at']


class CriminalProfileCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = CriminalProfile
        fields = [
            'alias', 'related_case', 'threat_level', 'known_aliases',
            'primary_techniques', 'tools_used', 'motivations', 'common_targets',
            'behavioral_analysis', 'skill_level', 'attack_patterns', 'infrastructure',
            'operational_hours', 'probable_origin', 'iocs'
        ]


# -------------------------
# Registration
# -------------------------
class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, required=True, min_length=8)
    password_confirm = serializers.CharField(write_only=True, required=True)
    role = serializers.CharField(write_only=True, required=False, default='INVESTIGATOR')

    class Meta:
        model = User
        fields = ('id', 'username', 'first_name', 'last_name', 'email', 'role', 'password', 'password_confirm')

    def validate(self, attrs):
        if attrs['password'] != attrs['password_confirm']:
            raise serializers.ValidationError({"password_confirm": "Passwords do not match."})
        valid_roles = ['INVESTIGATOR', 'ANALYST', 'FORENSIC_EXPERT', 'SUPERVISOR', 'ADMIN']
        role = attrs.get('role', 'INVESTIGATOR')
        if role not in valid_roles:
            raise serializers.ValidationError({"role": f"Invalid role. Must be one of: {', '.join(valid_roles)}"})
        return attrs

    def create(self, validated_data):
        password = validated_data.pop('password')
        validated_data.pop('password_confirm')
        role = validated_data.pop('role', 'INVESTIGATOR')

        user = User(**validated_data)
        user.set_password(password)
        user.save()

        group, _ = Group.objects.get_or_create(name=role)
        user.groups.add(group)
        return user


# -------------------------
# Simplified List Serializers
# -------------------------
class CaseListSerializer(serializers.ModelSerializer):
    created_by_name = serializers.SerializerMethodField()
    status_display = serializers.CharField(source='get_status_display', read_only=True)

    class Meta:
        model = Case
        fields = [
            'id', 'case_number', 'name', 'status', 'status_display',
            'created_by_name', 'created_at', 'priority'
        ]

    def get_created_by_name(self, obj):
        return get_user_display_name(obj.created_by)


class EvidenceListSerializer(serializers.ModelSerializer):
    uploaded_by_name = serializers.SerializerMethodField()
    case_number = serializers.CharField(source='related_case.case_number', read_only=True)

    class Meta:
        model = Evidence
        fields = [
            'id', 'name', 'evidence_type', 'case_number',
            'uploaded_by_name', 'collected_at'
        ]

    def get_uploaded_by_name(self, obj):
        return get_user_display_name(obj.uploaded_by)


class ProfileListSerializer(serializers.ModelSerializer):
    generated_by_name = serializers.SerializerMethodField()
    case_number = serializers.CharField(source='related_case.case_number', read_only=True)

    class Meta:
        model = CriminalProfile
        fields = [
            'id', 'alias', 'threat_level', 'case_number',
            'generated_by_name', 'created_at', 'status', 'confidence_score'
        ]

    def get_generated_by_name(self, obj):
        return get_user_display_name(obj.generated_by)
