import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  Edit,
  Users,
  Calendar,
  FileText,
  Shield,
  User,
  Brain,
  Upload,
  Activity,
  Zap,
  Cpu,
  Globe,
  Clock,
  Link,
  AlertTriangle,
  Target,
  Network,
  BarChart3,
  Plus,
} from 'lucide-react';
import { Case, Evidence, CriminalProfile, PaginatedResponse } from '../types';
import { casesAPI, evidenceAPI, profilesAPI, authAPI } from '../services/api';
import { workflowService } from '../services/workflowService';
import { aiService } from '../services/aiService';
import CaseAssignmentModal from './CaseAssignmentModal';
import EvidenceForm from './EvidenceForm';

interface CaseDetailProps {
  caseId: number;
  onBack: () => void;
  onEdit: (caseData: Case) => void;
}

const CaseDetail: React.FC<CaseDetailProps> = ({ caseId, onBack, onEdit }) => {
  const [caseData, setCaseData] = useState<Case | null>(null);
  const [evidence, setEvidence] = useState<Evidence[]>([]);
  const [profile, setProfile] = useState<CriminalProfile | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');
  const [showAssignmentModal, setShowAssignmentModal] = useState(false);
  const [showEvidenceForm, setShowEvidenceForm] = useState(false);
  const [workflowActions, setWorkflowActions] = useState<any[]>([]);
  const [aiGenerating, setAiGenerating] = useState(false);
  const [aiError, setAiError] = useState('');

  // Get current user role
  const getCurrentUserRole = () => {
    const currentUser = authAPI.getCurrentUser();
    return currentUser?.groups?.[0] || currentUser?.role || 'Unassigned';
  };

  const userRole = getCurrentUserRole();

  useEffect(() => {
    loadCaseData();
  }, [caseId]);

  useEffect(() => {
    if (caseData) {
      const actions = workflowService.getWorkflowActions(caseData, userRole);
      setWorkflowActions(actions);
    }
  }, [caseData, userRole]);

  // Helper function to handle API responses (both array and paginated)
  const handleApiResponse = <T,>(response: PaginatedResponse<T> | T[]): T[] => {
    if (Array.isArray(response)) {
      return response;
    }
    return (response as PaginatedResponse<T>)?.results || [];
  };

  const loadCaseData = async () => {
    try {
      setIsLoading(true);
      const [caseResponse, evidenceResponse, profilesResponse] = await Promise.all([
        casesAPI.getById(caseId),
        evidenceAPI.getAll({ case_id: caseId }),
        profilesAPI.getAll(),
      ]);

      setCaseData(caseResponse);
      
      // Use helper function to handle both array and paginated responses
      const evidenceData = handleApiResponse(evidenceResponse);
      const profilesData = handleApiResponse(profilesResponse);

      setEvidence(evidenceData);

      const caseProfile = profilesData.find((p: CriminalProfile) => p.related_case === caseId);
      if (caseProfile) {
        setProfile(caseProfile);
      } else {
        setProfile(null);
      }
    } catch (err: any) {
      setError('Failed to load case data: ' + (err.response?.data?.detail || err.message));
    } finally {
      setIsLoading(false);
    }
  };

  const handleWorkflowAction = async (action: string) => {
    if (!caseData || !caseData.id) return;

    try {
      let newStatus = '';

      switch (action) {
        case 'start_evidence':
          newStatus = 'EVIDENCE_COLLECTION';
          break;
        case 'ready_analysis':
          newStatus = 'READY_FOR_ANALYSIS';
          break;
        case 'start_analysis':
          newStatus = 'UNDER_ANALYSIS';
          break;
        case 'submit_review':
          newStatus = 'UNDER_REVIEW';
          break;
        case 'approve_profile':
          newStatus = 'CLOSED';
          break;
        case 'request_revision':
          newStatus = 'UNDER_ANALYSIS';
          break;
        default:
          return;
      }

      await workflowService.updateCaseStatus(caseData.id, newStatus);
      loadCaseData();
    } catch (error: any) {
      setError('Failed to update case status: ' + (error.message || 'Unknown error'));
    }
  };

  const generateAIProfile = async () => {
    if (!caseData || !caseData.id) return;
    
    // Check if case has evidence first
    if (evidence.length === 0) {
      setAiError('Cannot generate AI profile: No evidence available for analysis');
      return;
    }
    
    setAiGenerating(true);
    setAiError('');
    
    try {
      const result = await aiService.generateCriminalProfile(caseData.id);
      
      if (result.success) {
        // Reload case data to show the new profile
        loadCaseData();
        setAiError('');
      } else {
        setAiError(result.error || 'AI profile generation failed');
      }
    } catch (error: any) {
      setAiError('AI service error: ' + (error.message || 'Unknown error'));
    } finally {
      setAiGenerating(false);
    }
  };

  const handleUploadEvidence = () => {
    const canUpload = workflowService.canUploadEvidence(userRole);

    if (canUpload) {
      setShowEvidenceForm(true);
    } else {
      alert('Only Investigators, Analysts, and Admins can upload evidence.');
    }
  };

  const handleSaveEvidence = () => {
    setShowEvidenceForm(false);
    loadCaseData(); // Refresh evidence list
  };

  // Check if user can generate AI profiles (Analysts and Admins only)
  const canGenerateAIProfile = () => {
    return userRole === 'ANALYST' || userRole === 'ADMIN';
  };

  const getActionIcon = (action: string) => {
    switch (action) {
      case 'assign_team':
        return <Users className="h-4 w-4" />;
      case 'start_evidence':
      case 'upload_evidence':
        return <Upload className="h-4 w-4" />;
      case 'ready_analysis':
      case 'start_analysis':
        return <Brain className="h-4 w-4" />;
      case 'submit_review':
      case 'approve_profile':
        return <Shield className="h-4 w-4" />;
      default:
        return <Activity className="h-4 w-4" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'OPEN':
        return 'bg-green-100 text-green-800';
      case 'UNDER_REVIEW':
        return 'bg-yellow-100 text-yellow-800';
      case 'CLOSED':
        return 'bg-gray-100 text-gray-800';
      case 'EVIDENCE_COLLECTION':
        return 'bg-indigo-100 text-indigo-800';
      case 'READY_FOR_ANALYSIS':
        return 'bg-purple-100 text-purple-800';
      case 'UNDER_ANALYSIS':
        return 'bg-pink-100 text-pink-800';
      default:
        return 'bg-blue-100 text-blue-800';
    }
  };

  // Helper function to get AI confidence display
  const getAIConfidenceDisplay = (profile: CriminalProfile | null) => {
    if (!profile?.ai_confidence) return 'Pending';
    return `${(profile.ai_confidence * 100).toFixed(0)}%`;
  };

  // Helper function to get AI confidence color
  const getAIConfidenceColor = (confidence: number) => {
    if (confidence >= 0.8) return 'bg-green-100 text-green-800';
    if (confidence >= 0.6) return 'bg-yellow-100 text-yellow-800';
    return 'bg-red-100 text-red-800';
  };

  // Helper function to format AI confidence
  const formatAIConfidence = (confidence: number) => {
    return `${(confidence * 100).toFixed(1)}%`;
  };

  // Helper function to get skill level color
  const getSkillLevelColor = (skillLevel: string) => {
    switch (skillLevel) {
      case 'EXPERT':
        return 'bg-red-100 text-red-800';
      case 'ADVANCED':
        return 'bg-orange-100 text-orange-800';
      case 'INTERMEDIATE':
        return 'bg-yellow-100 text-yellow-800';
      case 'NOVICE':
        return 'bg-green-100 text-green-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  // Helper to format MITRE ATT&CK codes for display
  const formatMitreTechnique = (technique: string) => {
    if (technique.includes(' - ')) {
      return technique; // Already formatted
    }
    
    // Basic formatting for raw technique codes
    const mitreMap: { [key: string]: string } = {
      'T1566.001': 'T1566.001 - Spearphishing Attachment',
      'T1486': 'T1486 - Data Encrypted for Impact',
      'T1021': 'T1021 - Remote Services',
      'T1003': 'T1003 - OS Credential Dumping',
      'T1048': 'T1048 - Exfiltration Over Alternative Protocol',
      'T1547': 'T1547 - Boot or Logon Autostart Execution',
      'T1562': 'T1562 - Impair Defenses',
      'T1589': 'T1589 - Gather Victim Identity Information',
      'T1071': 'T1071 - Application Layer Protocol',
      'T1055': 'T1055 - Process Injection'
    };
    
    return mitreMap[technique] || technique;
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!caseData) {
    return (
      <div className="text-center py-12">
        <div className="text-gray-400 mb-4">
          <FileText className="h-12 w-12 mx-auto" />
        </div>
        <h3 className="text-lg font-medium text-gray-900 mb-2">Case not found</h3>
        <button
          onClick={onBack}
          className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
        >
          Back to Cases
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <button
            onClick={onBack}
            className="flex items-center text-blue-600 hover:text-blue-800"
          >
            <ArrowLeft className="h-5 w-5 mr-1" />
            Back to Cases
          </button>
          <h2 className="text-2xl font-bold text-gray-900">Case Details</h2>
        </div>

        <div className="flex space-x-3">
          {/* Upload Evidence Button */}
          <button
            onClick={handleUploadEvidence}
            className="flex items-center px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700"
          >
            <Upload className="h-4 w-4 mr-2" />
            Upload Evidence
          </button>

          {/* AI Profile Generation Button - ONLY for Analysts & Admins */}
          {caseData.status === 'READY_FOR_ANALYSIS' && !profile && canGenerateAIProfile() && (
            <button
              onClick={generateAIProfile}
              disabled={aiGenerating}
              className="flex items-center px-4 py-2 bg-purple-600 text-white rounded-md hover:bg-purple-700 disabled:opacity-50"
            >
              {aiGenerating ? (
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
              ) : (
                <Brain className="h-4 w-4 mr-2" />
              )}
              {aiGenerating ? 'AI Generating...' : 'Generate AI Profile'}
            </button>
          )}

          {workflowActions.map((action) => (
            <button
              key={action.action}
              onClick={() => handleWorkflowAction(action.action)}
              className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
            >
              {getActionIcon(action.action)}
              <span className="ml-2">{action.label}</span>
            </button>
          ))}
          
          <button
            onClick={() => setShowAssignmentModal(true)}
            className="flex items-center px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700"
          >
            <Users className="h-4 w-4 mr-2" />
            Assign Team
          </button>
          
          <button
            onClick={() => onEdit(caseData)}
            className="flex items-center px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700"
          >
            <Edit className="h-4 w-4 mr-2" />
            Edit Case
          </button>
        </div>
      </div>

      {/* Error Messages */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-md p-4">
          <div className="text-red-600 text-sm">{error}</div>
        </div>
      )}

      {aiError && (
        <div className="bg-red-50 border border-red-200 rounded-md p-4">
          <div className="text-red-600 text-sm">{aiError}</div>
        </div>
      )}

      {/* Case Information */}
      <div className="bg-white rounded-lg shadow p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Basic Info */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Case Information</h3>
            <div className="space-y-3">
              <div className="flex items-center">
                <FileText className="h-5 w-5 text-gray-400 mr-3" />
                <div>
                  <p className="text-sm text-gray-600">Case Name</p>
                  <p className="font-medium text-gray-900">{caseData.name}</p>
                </div>
              </div>

              <div className="flex items-center">
                <Shield className="h-5 w-5 text-gray-400 mr-3" />
                <div>
                  <p className="text-sm text-gray-600">Status</p>
                  <span
                    className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(
                      caseData.status
                    )}`}
                  >
                    {caseData.status.replace(/_/g, ' ')}
                  </span>
                </div>
              </div>

              <div className="flex items-center">
                <Users className="h-5 w-5 text-gray-400 mr-3" />
                <div>
                  <p className="text-sm text-gray-600">Created By</p>
                  <p className="font-medium text-gray-900">{caseData.created_by_username || 'Unknown'}</p>
                </div>
              </div>

              <div className="flex items-center">
                <Calendar className="h-5 w-5 text-gray-400 mr-3" />
                <div>
                  <p className="text-sm text-gray-600">Created Date</p>
                  <p className="font-medium text-gray-900">
                    {caseData.created_at ? new Date(caseData.created_at).toLocaleDateString() : 'Unknown'}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Description */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Description</h3>
            <div className="bg-gray-50 rounded-md p-4">
              <p className="text-gray-700 whitespace-pre-wrap">
                {caseData.description || 'No description provided.'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Enhanced Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <FileText className="h-8 w-8 text-blue-600 mr-3" />
            <div>
              <p className="text-sm text-gray-600">Evidence Items</p>
              <p className="text-2xl font-bold text-gray-900">{evidence.length}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <User className="h-8 w-8 text-purple-600 mr-3" />
            <div>
              <p className="text-sm text-gray-600">Criminal Profile</p>
              <p className="text-2xl font-bold text-gray-900">
                {profile ? 'Available' : 'Not Created'}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <Brain className="h-8 w-8 text-green-600 mr-3" />
            <div>
              <p className="text-sm text-gray-600">AI Analysis</p>
              <p className="text-2xl font-bold text-gray-900">
                {getAIConfidenceDisplay(profile)}
              </p>
            </div>
          </div>
        </div>

        {/* New Skill Level Card */}
        {profile && (
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <BarChart3 className="h-8 w-8 text-orange-600 mr-3" />
              <div>
                <p className="text-sm text-gray-600">Skill Level</p>
                <p className="text-2xl font-bold text-gray-900 capitalize">
                  {profile.skill_level?.toLowerCase() || 'Unknown'}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Evidence Section */}
      <div className="bg-white rounded-lg shadow">
        <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">Evidence</h3>
            <p className="text-sm text-gray-600">{evidence.length} items collected</p>
          </div>
          <button
            onClick={handleUploadEvidence}
            className="flex items-center px-3 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 text-sm"
          >
            <Plus className="h-4 w-4 mr-1" />
            Add Evidence
          </button>
        </div>
        <div className="p-6">
          {evidence.length > 0 ? (
            <div className="space-y-4">
              {evidence.slice(0, 5).map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between p-3 bg-gray-50 rounded-md"
                >
                  <div className="flex items-center">
                    <FileText className="h-4 w-4 text-gray-400 mr-3" />
                    <span className="text-sm font-medium text-gray-900">{item.name}</span>
                  </div>
                  <span className="text-xs text-gray-500 capitalize">
                    {(item?.type || '').toLowerCase()}
                  </span>
                </div>
              ))}
              {evidence.length > 5 && (
                <p className="text-sm text-gray-600 text-center">
                  +{evidence.length - 5} more evidence items...
                </p>
              )}
            </div>
          ) : (
            <div className="text-center py-8">
              <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h4 className="text-lg font-medium text-gray-900 mb-2">No Evidence Yet</h4>
              <p className="text-gray-600 mb-4">Start the investigation by uploading evidence</p>
              <button
                onClick={handleUploadEvidence}
                className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700"
              >
                Upload First Evidence
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Enhanced Profile Section */}
      {profile && (
        <div className="bg-white rounded-lg shadow">
          <div className="px-6 py-4 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold text-gray-900">Criminal Profile</h3>
                <p className="text-sm text-gray-600">
                  Professional AI-generated analysis
                  {profile.ai_confidence > 0 && (
                    <span className={`ml-2 px-2 py-1 text-xs font-medium rounded-full ${
                      getAIConfidenceColor(profile.ai_confidence)
                    }`}>
                      {formatAIConfidence(profile.ai_confidence)} AI Confidence
                    </span>
                  )}
                </p>
              </div>
              <div className="flex items-center space-x-4">
                {profile.skill_level && (
                  <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                    getSkillLevelColor(profile.skill_level)
                  }`}>
                    {profile.skill_level} Skill Level
                  </span>
                )}
                {profile.ai_model_version && (
                  <span className="text-xs text-gray-500">AI Model: {profile.ai_model_version}</span>
                )}
              </div>
            </div>
          </div>
          <div className="p-6">
            {/* Professional Assessment Row */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
              {/* Threat Assessment */}
              <div className="bg-gray-50 rounded-lg p-4">
                <h4 className="font-medium text-gray-900 mb-3 flex items-center">
                  <Shield className="h-4 w-4 mr-2" />
                  Threat Assessment
                </h4>
                <div className="flex items-center mb-2">
                  <span
                    className={`px-3 py-1 text-xs font-medium rounded-full ${getStatusColor(
                      profile.threat_level
                    )}`}
                  >
                    {profile.threat_level} Threat
                  </span>
                  <span className="ml-3 text-sm text-gray-600">
                    {formatAIConfidence(profile.ai_confidence)} confidence
                  </span>
                </div>
                {profile.probable_origin && (
                  <div className="mt-2 flex items-center text-sm text-gray-600">
                    <Globe className="h-3 w-3 mr-1" />
                    Probable Origin: {profile.probable_origin}
                  </div>
                )}
              </div>

              {/* Skill & Infrastructure */}
              <div className="bg-gray-50 rounded-lg p-4">
                <h4 className="font-medium text-gray-900 mb-3 flex items-center">
                  <Cpu className="h-4 w-4 mr-2" />
                  Capability Assessment
                </h4>
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Skill Level:</span>
                    <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                      getSkillLevelColor(profile.skill_level)
                    }`}>
                      {profile.skill_level}
                    </span>
                  </div>
                  {profile.operational_hours && (
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-600">Operational Hours:</span>
                      <span className="text-xs text-gray-700">{profile.operational_hours}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Campaign & Infrastructure */}
              <div className="bg-gray-50 rounded-lg p-4">
                <h4 className="font-medium text-gray-900 mb-3 flex items-center">
                  <Network className="h-4 w-4 mr-2" />
                  Infrastructure & Campaign
                </h4>
                <div className="space-y-2">
                  {profile.campaign_affiliation && (
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-600">Campaign:</span>
                      <span className="text-xs text-blue-700 font-medium">{profile.campaign_affiliation}</span>
                    </div>
                  )}
                  {profile.infrastructure && profile.infrastructure.length > 0 && (
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-600">Infrastructure:</span>
                      <span className="text-xs text-gray-700">{profile.infrastructure.length} indicators</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Main Profile Content */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Left Column - Identity & Techniques */}
              <div className="space-y-6">
                {/* Known Aliases */}
                <div>
                  <h4 className="font-medium text-gray-900 mb-3 flex items-center">
                    <User className="h-4 w-4 mr-2" />
                    Known Aliases
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {(profile.known_aliases || []).map((alias, index) => (
                      <span
                        key={index}
                        className="px-2 py-1 bg-gray-100 text-gray-700 text-sm rounded"
                      >
                        {alias}
                      </span>
                    ))}
                    {(!profile.known_aliases || profile.known_aliases.length === 0) && (
                      <span className="text-sm text-gray-500">No known aliases</span>
                    )}
                  </div>
                </div>

                {/* MITRE ATT&CK Techniques */}
                {profile.attack_patterns && profile.attack_patterns.length > 0 && (
                  <div>
                    <h4 className="font-medium text-gray-900 mb-3 flex items-center">
                      <Target className="h-4 w-4 mr-2" />
                      MITRE ATT&CK Techniques
                    </h4>
                    <div className="space-y-2">
                      {profile.attack_patterns.slice(0, 8).map((technique, index) => (
                        <div
                          key={index}
                          className="flex items-center justify-between p-2 bg-red-50 rounded-md"
                        >
                          <span className="text-xs text-red-700 font-mono">
                            {formatMitreTechnique(technique)}
                          </span>
                        </div>
                      ))}
                      {profile.attack_patterns.length > 8 && (
                        <p className="text-xs text-gray-500 text-center">
                          +{profile.attack_patterns.length - 8} more techniques...
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {/* Primary Techniques */}
                <div>
                  <h4 className="font-medium text-gray-900 mb-3">Primary Techniques</h4>
                  <div className="flex flex-wrap gap-2">
                    {(profile.primary_techniques || []).map((tech, index) => (
                      <span
                        key={index}
                        className="px-2 py-1 bg-blue-100 text-blue-700 text-sm rounded"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right Column - Motivations & Infrastructure */}
              <div className="space-y-6">
                {/* Motivations */}
                <div>
                  <h4 className="font-medium text-gray-900 mb-3">Motivations</h4>
                  <div className="flex flex-wrap gap-2">
                    {(profile.motivations || []).map((motivation, index) => (
                      <span
                        key={index}
                        className="px-2 py-1 bg-green-100 text-green-700 text-sm rounded"
                      >
                        {motivation}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Infrastructure Indicators */}
                {profile.infrastructure && profile.infrastructure.length > 0 && (
                  <div>
                    <h4 className="font-medium text-gray-900 mb-3 flex items-center">
                      <Network className="h-4 w-4 mr-2" />
                      Infrastructure Indicators
                    </h4>
                    <div className="space-y-2 max-h-40 overflow-y-auto">
                      {profile.infrastructure.slice(0, 6).map((item, index) => (
                        <div
                          key={index}
                          className="flex items-center justify-between p-2 bg-purple-50 rounded-md"
                        >
                          <span className="text-xs text-purple-700 font-mono truncate">
                            {item}
                          </span>
                        </div>
                      ))}
                      {profile.infrastructure.length > 6 && (
                        <p className="text-xs text-gray-500 text-center">
                          +{profile.infrastructure.length - 6} more indicators...
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {/* IOCs */}
                {profile.iocs && profile.iocs.length > 0 && (
                  <div>
                    <h4 className="font-medium text-gray-900 mb-3 flex items-center">
                      <AlertTriangle className="h-4 w-4 mr-2" />
                      Indicators of Compromise (IOCs)
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {profile.iocs.slice(0, 6).map((ioc, index) => (
                        <span
                          key={index}
                          className="px-2 py-1 bg-red-100 text-red-700 text-xs rounded"
                        >
                          {ioc}
                        </span>
                      ))}
                      {profile.iocs.length > 6 && (
                        <span className="text-xs text-gray-500">
                          +{profile.iocs.length - 6} more
                        </span>
                      )}
                    </div>
                  </div>
                )}

                {/* Predicted Targets */}
                {profile.predicted_targets && profile.predicted_targets.length > 0 && (
                  <div>
                    <h4 className="font-medium text-gray-900 mb-3 flex items-center">
                      <Target className="h-4 w-4 mr-2" />
                      Likely Future Targets
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {profile.predicted_targets.slice(0, 4).map((target, index) => (
                        <span
                          key={index}
                          className="px-2 py-1 bg-orange-100 text-orange-700 text-xs rounded"
                        >
                          {target}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Behavioral Analysis */}
            {profile.behavioral_analysis && (
              <div className="mt-8 pt-6 border-t">
                <h4 className="font-medium text-gray-900 mb-3">Behavioral Analysis</h4>
                <div className="bg-blue-50 rounded-md p-4">
                  <p className="text-sm text-blue-800 whitespace-pre-wrap">
                    {profile.behavioral_analysis}
                  </p>
                </div>
              </div>
            )}

            {/* AI Generated Summary */}
            {profile.ai_generated_summary && (
              <div className="mt-6 pt-6 border-t">
                <h4 className="font-medium text-gray-900 mb-3 flex items-center">
                  <Brain className="h-4 w-4 mr-2" />
                  AI Analysis Summary
                </h4>
                <div className="bg-green-50 rounded-md p-4">
                  <p className="text-sm text-green-800 whitespace-pre-wrap">
                    {profile.ai_generated_summary}
                  </p>
                  <div className="mt-2 flex items-center justify-between text-xs text-green-700">
                    <span>AI Model: {profile.ai_model_version || 'Enhanced Profiler v2.1'}</span>
                    <span>Confidence: {formatAIConfidence(profile.ai_confidence)}</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Assignment Modal */}
      {showAssignmentModal && caseData && (
        <CaseAssignmentModal
          caseData={caseData}
          onSave={() => {
            setShowAssignmentModal(false);
            loadCaseData();
          }}
          onCancel={() => setShowAssignmentModal(false)}
        />
      )}

      {/* Evidence Form Modal */}
      {showEvidenceForm && (
        <EvidenceForm
          onSave={handleSaveEvidence}
          onCancel={() => setShowEvidenceForm(false)}
        />
      )}
    </div>
  );
};

export default CaseDetail;