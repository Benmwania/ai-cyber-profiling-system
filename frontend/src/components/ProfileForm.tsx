import React, { useState, useEffect } from 'react';
import { X, Save, Plus, Trash2, Brain, Zap, AlertCircle, Shield, Globe, Clock, Cpu, Link } from 'lucide-react';
import { CriminalProfile, Case } from '../types';
import { profilesAPI, casesAPI, authAPI } from '../services/api';
import { aiService } from '../services/aiService';
import { workflowService } from '../services/workflowService';

// MITRE ATT&CK Techniques for dropdown
const MITRE_TECHNIQUES = [
  'T1566.001 - Spearphishing Attachment',
  'T1566.002 - Spearphishing Link',
  'T1078 - Valid Accounts',
  'T1078.004 - Cloud Accounts',
  'T1021 - Remote Services',
  'T1021.002 - SMB/Windows Admin Shares',
  'T1059 - Command and Scripting Interpreter',
  'T1059.003 - Windows Command Shell',
  'T1059.005 - Visual Basic',
  'T1059.006 - Python',
  'T1486 - Data Encrypted for Impact',
  'T1048 - Exfiltration Over Alternative Protocol',
  'T1003 - OS Credential Dumping',
  'T1552 - Unsecured Credentials',
  'T1552.001 - Credentials In Files',
  'T1547 - Boot or Logon Autostart Execution',
  'T1547.001 - Registry Run Keys',
  'T1037 - Boot or Logon Initialization Scripts',
  'T1136 - Create Account',
  'T1136.001 - Local Account',
  'T1210 - Exploitation of Remote Services',
  'T1190 - Exploit Public-Facing Application'
];

const SKILL_LEVELS = [
  { value: 'NOVICE', label: 'Novice - Basic tools, limited sophistication' },
  { value: 'INTERMEDIATE', label: 'Intermediate - Moderate skills, some customization' },
  { value: 'ADVANCED', label: 'Advanced - Sophisticated tools, good OpSec' },
  { value: 'EXPERT', label: 'Expert - Advanced tradecraft, high sophistication' }
];

const GEOGRAPHIC_REGIONS = [
  'Eastern Europe',
  'East Asia',
  'Southeast Asia',
  'South Asia',
  'Middle East',
  'North America',
  'South America',
  'Western Europe',
  'Africa',
  'Unknown'
];

interface ProfileFormProps {
  profileData?: CriminalProfile;
  onSave: (profileData: CriminalProfile) => void;
  onCancel: () => void;
}

const ProfileForm: React.FC<ProfileFormProps> = ({ profileData, onSave, onCancel }) => {
  const [formData, setFormData] = useState<Partial<CriminalProfile>>({
    alias: '',
    related_case: 0,
    known_aliases: [],
    primary_techniques: [],
    tools_used: [],
    motivations: [],
    common_targets: [],
    threat_level: 'MEDIUM',
    behavioral_analysis: '',
    ai_confidence: 0,
    confidence_score: 0,
    // PHASE 1: New professional fields
    skill_level: 'INTERMEDIATE',
    attack_patterns: [],
    infrastructure: [],
    operational_hours: '',
    probable_origin: '',
    iocs: [],
    // PHASE 2: Relationship fields
    campaign_affiliation: '',
    // PHASE 3: Predictive fields
    predicted_targets: []
  });

  const [cases, setCases] = useState<Case[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [aiLoading, setAiLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [aiError, setAiError] = useState<string>('');
  
  // Form field states
  const [newAlias, setNewAlias] = useState<string>('');
  const [newTechnique, setNewTechnique] = useState<string>('');
  const [newMotivation, setNewMotivation] = useState<string>('');
  const [newTarget, setNewTarget] = useState<string>('');
  const [newInfrastructure, setNewInfrastructure] = useState<string>('');
  const [newIOC, setNewIOC] = useState<string>('');
  const [selectedCase, setSelectedCase] = useState<Case | null>(null);
  const [existingProfileId, setExistingProfileId] = useState<number | null>(null);
  const [selectedMitreTechniques, setSelectedMitreTechniques] = useState<string[]>([]);

  const currentUser = authAPI.getCurrentUser();
  const canCreateProfiles = workflowService.canCreateProfiles(currentUser?.role || '');

  useEffect(() => {
    loadEligibleCases();
    if (profileData) {
      setFormData(profileData);
      setSelectedMitreTechniques(profileData.attack_patterns || []);
      setExistingProfileId(profileData.id || null);
    }
  }, [profileData]);

  useEffect(() => {
    if (formData.related_case) {
      const caseItem = cases.find(c => c.id === formData.related_case);
      setSelectedCase(caseItem || null);
      checkExistingProfile(formData.related_case);
    }
  }, [formData.related_case, cases]);

  // ===== Check for existing profile =====
  const checkExistingProfile = async (caseId: number) => {
    try {
      const profiles = await profilesAPI.getAll();
      const profilesArray = Array.isArray(profiles) ? profiles : profiles?.results || [];
      const existingProfile = profilesArray.find((p: CriminalProfile) => p.related_case === caseId);
      
      if (existingProfile && existingProfile.id) {
        setExistingProfileId(existingProfile.id);
        return existingProfile.id;
      } else {
        setExistingProfileId(null);
        return null;
      }
    } catch (error) {
      console.error('Error checking existing profile:', error);
      return null;
    }
  };

  // ===== Load Cases with Eligibility =====
  const loadEligibleCases = async () => {
    try {
      const availableCases = await casesAPI.getAll();
      const casesArray = Array.isArray(availableCases) 
        ? availableCases 
        : availableCases?.results || [];
      
      const userRole = currentUser?.role || '';
      const isAdmin = userRole === 'ADMIN';
      const isAnalyst = userRole === 'ANALYST';

      const analysisEligibleCases = casesArray.filter((caseItem: Case) => {
        if (isAdmin) return true;
        if (isAnalyst) {
          return caseItem.status === 'READY_FOR_ANALYSIS';
        }
        return true;
      });
      
      setCases(analysisEligibleCases);
      
      if (analysisEligibleCases.length > 0 && !profileData && analysisEligibleCases[0].id) {
        setFormData(prev => ({ 
          ...prev, 
          related_case: analysisEligibleCases[0].id 
        }));
      }
    } catch (err: any) {
      setError('Failed to load available cases: ' + (err.message || 'Unknown error'));
    }
  };

  // ===== Enhanced AI Generation =====
  const generateWithAI = async () => {
    if (!formData.related_case) {
      setAiError('Please select a case first');
      return;
    }

    setAiLoading(true);
    setAiError('');

    try {
      const result = await aiService.generateCriminalProfile(formData.related_case);
      
      if (result.success && result.profile) {
        // Type assertion to handle the enhanced fields safely
        const enhancedProfile = result.profile as any;
        
        setFormData(prev => ({
          ...prev,
          alias: selectedCase ? 
            `APT-${selectedCase.case_number?.split('-')[1] || 'UNK'}-${Date.now().toString().slice(-4)} - ${selectedCase.name?.substring(0, 30)}` : 
            'APT-FIN-001 - Financial Sector Threat Actor',
          threat_level: enhancedProfile.threat_level as 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL',
          primary_techniques: enhancedProfile.primary_techniques,
          motivations: enhancedProfile.motivations,
          behavioral_analysis: enhancedProfile.behavioral_analysis,
          confidence_score: enhancedProfile.confidence_score,
          ai_confidence: enhancedProfile.ai_confidence,
          ai_generated_summary: enhancedProfile.ai_generated_summary,
          ai_model_version: enhancedProfile.ai_model_version,
          // PHASE 1: Enhanced AI fields - safely accessed
          skill_level: (enhancedProfile.skill_level as 'NOVICE' | 'INTERMEDIATE' | 'ADVANCED' | 'EXPERT') || 'INTERMEDIATE',
          attack_patterns: enhancedProfile.attack_patterns || [],
          infrastructure: enhancedProfile.infrastructure || [],
          operational_hours: enhancedProfile.operational_hours || '09:00-17:00 Local Time',
          probable_origin: enhancedProfile.probable_origin || 'Unknown',
          iocs: enhancedProfile.iocs || [],
          // PHASE 2: Relationship fields
          campaign_affiliation: enhancedProfile.campaign_affiliation || '',
          // PHASE 3: Predictive fields
          predicted_targets: enhancedProfile.predicted_targets || []
        }));

        setSelectedMitreTechniques(enhancedProfile.attack_patterns || []);
        setAiError('');
      } else {
        setAiError(result.error || 'AI profile generation failed');
      }
    } catch (err: any) {
      setAiError('AI service error: ' + (err.message || 'Unknown error'));
    } finally {
      setAiLoading(false);
    }
  };

  // ===== Enhanced Form Submission =====
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!canCreateProfiles && !profileData?.id) {
      setError('You do not have permission to create profiles. Only Analysts and Administrators can create criminal profiles.');
      return;
    }
    
    if (!formData.alias?.trim()) {
      setError('Profile alias is required');
      return;
    }

    if (!formData.related_case) {
      setError('Related case is required');
      return;
    }

    if (!formData.primary_techniques || formData.primary_techniques.length === 0) {
      setError('At least one primary technique is required');
      return;
    }

    if (!formData.motivations || formData.motivations.length === 0) {
      setError('At least one motivation is required');
      return;
    }

    if (!formData.threat_level) {
      setError('Threat level is required');
      return;
    }
    
    setIsLoading(true);
    setError('');

    try {
      const payload: CriminalProfile = {
        ...formData,
        alias: formData.alias!.trim(),
        related_case: formData.related_case,
        known_aliases: formData.known_aliases || [],
        primary_techniques: formData.primary_techniques || [],
        tools_used: formData.tools_used || [],
        motivations: formData.motivations || [],
        common_targets: formData.common_targets || [],
        threat_level: formData.threat_level || 'MEDIUM',
        behavioral_analysis: formData.behavioral_analysis || '',
        ai_generated_summary: formData.ai_generated_summary || '',
        ai_confidence: formData.ai_confidence || 0,
        ai_model_version: formData.ai_model_version || 'v2.0',
        confidence_score: formData.confidence_score || 0,
        // PHASE 1: Enhanced fields
        skill_level: formData.skill_level || 'INTERMEDIATE',
        attack_patterns: selectedMitreTechniques,
        infrastructure: formData.infrastructure || [],
        operational_hours: formData.operational_hours || '',
        probable_origin: formData.probable_origin || '',
        iocs: formData.iocs || [],
        // PHASE 2: Relationship fields
        campaign_affiliation: formData.campaign_affiliation || '',
        // PHASE 3: Predictive fields
        predicted_targets: formData.predicted_targets || [],
        generated_by: currentUser?.id,
        status: 'DRAFT'
      } as CriminalProfile;

      let savedProfile: CriminalProfile;

      if (profileData?.id || existingProfileId) {
        const profileId = profileData?.id || existingProfileId;
        if (profileId) {
          savedProfile = await profilesAPI.update(profileId, payload);
        } else {
          throw new Error('Profile ID is required for update');
        }
      } else {
        savedProfile = await profilesAPI.create(payload);
      }

      onSave(savedProfile);
    } catch (err: any) {
      console.error('Profile save error:', err);
      
      if (err.response?.data?.related_case?.includes('already exists')) {
        setError('A criminal profile already exists for this case. Please edit the existing profile instead of creating a new one.');
      } else {
        setError(
          err.response?.data?.error ||
          err.response?.data?.detail || 
          err.message || 
          'Failed to save profile. Please try again.'
        );
      }
    } finally {
      setIsLoading(false);
    }
  };

  // ===== Generic Handlers =====
  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const addListItem = (
    field: keyof CriminalProfile,
    value: string,
    setter: React.Dispatch<React.SetStateAction<string>>
  ) => {
    if (value.trim() && Array.isArray(formData[field])) {
      setFormData(prev => ({
        ...prev,
        [field]: [...(prev[field] as string[]), value.trim()]
      }));
      setter('');
    }
  };

  const removeListItem = (field: keyof CriminalProfile, index: number) => {
    if (Array.isArray(formData[field])) {
      setFormData(prev => ({
        ...prev,
        [field]: (prev[field] as string[]).filter((_, i) => i !== index)
      }));
    }
  };

  const handleMitreTechniqueChange = (technique: string) => {
    setSelectedMitreTechniques(prev => 
      prev.includes(technique) 
        ? prev.filter(t => t !== technique)
        : [...prev, technique]
    );
  };

  // Helper functions
  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 0.8) return 'bg-green-100 text-green-800';
    if (confidence >= 0.6) return 'bg-yellow-100 text-yellow-800';
    return 'bg-red-100 text-red-800';
  };

  const formatConfidence = (confidence: number) => {
    if (confidence >= 0.8) return 'High';
    if (confidence >= 0.6) return 'Medium';
    return 'Low';
  };

  const showExistingProfileWarning = existingProfileId && !profileData?.id;

  if (!canCreateProfiles && !profileData?.id) {
    return (
      <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full flex items-center justify-center p-4">
        <div className="relative bg-white rounded-lg shadow-lg max-w-md w-full mx-auto">
          <div className="p-6 text-center">
            <div className="flex justify-center mb-4">
              <Shield className="h-12 w-12 text-red-500" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              Permission Required
            </h3>
            <p className="text-gray-600 mb-4">
              Only <strong>Analysts</strong> and <strong>Administrators</strong> can create criminal profiles.
            </p>
            <p className="text-sm text-gray-500 mb-4">
              Your current role: <strong>{currentUser?.role || 'Unknown'}</strong>
            </p>
            <button
              onClick={onCancel}
              className="w-full px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
            >
              Go Back
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full flex items-start justify-center p-4">
      <div className="relative bg-white rounded-lg shadow-lg max-w-6xl w-full mx-auto my-8 max-h-[95vh] overflow-y-auto">
        {/* Header */}
        <div className="flex justify-between items-center p-6 border-b sticky top-0 bg-white z-10">
          <div>
            <h3 className="text-xl font-semibold text-gray-900">
              {profileData?.id ? 'Edit Criminal Profile' : 'Create Criminal Profile'}
            </h3>
            <p className="text-sm text-gray-500 mt-1">
              {profileData?.id 
                ? 'Update criminal profile details' 
                : 'Create professional criminal profile with enhanced AI analysis'
              }
            </p>
          </div>
          <button
            onClick={onCancel}
            className="text-gray-400 hover:text-gray-600 transition-colors p-1 rounded"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        {/* Existing Profile Warning */}
        {showExistingProfileWarning && (
          <div className="mx-6 mt-4 bg-yellow-50 border border-yellow-200 rounded-lg p-4">
            <div className="flex items-center">
              <AlertCircle className="h-5 w-5 text-yellow-600 mr-2" />
              <div>
                <h4 className="font-medium text-yellow-800">Existing Profile Found</h4>
                <p className="text-yellow-700 text-sm mt-1">
                  A criminal profile already exists for this case. You are now editing the existing profile.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* AI Generation Section */}
        {!profileData?.id && (
          <div className="mx-6 mt-4 bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="font-medium text-blue-900 flex items-center">
                  <Brain className="h-5 w-5 mr-2" />
                  Enhanced AI-Powered Profile Generation
                </h4>
                <p className="text-blue-700 text-sm mt-1">
                  AI will analyze evidence and generate comprehensive criminal profile with attack patterns, infrastructure, and behavioral analysis
                </p>
              </div>
              <button
                onClick={generateWithAI}
                disabled={aiLoading || !formData.related_case}
                className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 transition-colors"
              >
                {aiLoading ? (
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                ) : (
                  <Zap className="h-4 w-4 mr-2" />
                )}
                {aiLoading ? 'AI Analyzing...' : 'Generate with Enhanced AI'}
              </button>
            </div>
            
            {aiError && (
              <div className="mt-3 bg-red-50 border border-red-200 rounded-md p-3">
                <div className="flex items-center">
                  <AlertCircle className="h-4 w-4 text-red-600 mr-2" />
                  <span className="text-red-700 text-sm">{aiError}</span>
                </div>
              </div>
            )}

            {selectedCase && (
              <div className="mt-3 text-sm text-blue-600">
                <strong>Selected Case:</strong> {selectedCase.case_number} - {selectedCase.name}
                {selectedCase.evidence_count && selectedCase.evidence_count > 0 && (
                  <span className="ml-2">({selectedCase.evidence_count} evidence items available for AI analysis)</span>
                )}
              </div>
            )}
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div className="mx-6 mt-4 bg-red-50 border border-red-200 rounded-md p-4">
            <div className="flex items-center">
              <Shield className="h-4 w-4 text-red-500 mr-2" />
              <div className="text-red-700 text-sm">{error}</div>
            </div>
          </div>
        )}

        {/* AI Confidence Display */}
        {formData.ai_confidence && formData.ai_confidence > 0 && (
          <div className="mx-6 mt-4 bg-green-50 border border-green-200 rounded-md p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <Brain className="h-5 w-5 text-green-600 mr-2" />
                <span className="text-green-800 font-medium">
                  Enhanced AI Analysis Complete
                </span>
              </div>
              <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                getConfidenceColor(formData.ai_confidence)
              }`}>
                {formatConfidence(formData.ai_confidence)} Confidence
                ({Math.round(formData.ai_confidence * 100)}%)
              </span>
            </div>
            <p className="text-green-700 text-sm mt-1">
              AI Model: {formData.ai_model_version || 'v2.0'} | Skill Level: {formData.skill_level} | Origin: {formData.probable_origin}
            </p>
          </div>
        )}

        {/* Enhanced Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-8">
          
          {/* Section 1: Basic Information */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Left Column - Core Identity */}
            <div className="space-y-4">
              <h4 className="text-lg font-semibold text-gray-900 border-b pb-2">Core Identity</h4>
              
              <div>
                <label htmlFor="alias" className="block text-sm font-medium text-gray-700 mb-2">
                  Profile Alias *
                </label>
                <input
                  type="text"
                  id="alias"
                  name="alias"
                  required
                  value={formData.alias || ''}
                  onChange={handleChange}
                  placeholder="Enter profile alias (e.g., APT-FIN-001)"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
                />
              </div>

              <div>
                <label htmlFor="related_case" className="block text-sm font-medium text-gray-700 mb-2">
                  Case *
                </label>
                <select
                  id="related_case"
                  name="related_case"
                  required
                  value={formData.related_case}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
                >
                  <option value="">Select a case for analysis</option>
                  {cases.map(caseItem => (
                    <option key={caseItem.id} value={caseItem.id}>
                      {caseItem.case_number} - {caseItem.name}
                      {caseItem.evidence_count && caseItem.evidence_count > 0 &&
                        ` (${caseItem.evidence_count} evidence items)`}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="skill_level" className="block text-sm font-medium text-gray-700 mb-2">
                  Skill Level *
                  {formData.ai_confidence && (
                    <span className="ml-2 text-green-600 text-xs">(AI Assessed)</span>
                  )}
                </label>
                <select
                  id="skill_level"
                  name="skill_level"
                  required
                  value={formData.skill_level}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
                >
                  {SKILL_LEVELS.map(level => (
                    <option key={level.value} value={level.value}>
                      {level.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="probable_origin" className="block text-sm font-medium text-gray-700 mb-2">
                  Probable Origin
                  {formData.ai_confidence && (
                    <span className="ml-2 text-green-600 text-xs">(AI Inferred)</span>
                  )}
                </label>
                <select
                  id="probable_origin"
                  name="probable_origin"
                  value={formData.probable_origin}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
                >
                  <option value="">Select probable origin</option>
                  {GEOGRAPHIC_REGIONS.map(region => (
                    <option key={region} value={region}>{region}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Right Column - Threat Assessment */}
            <div className="space-y-4">
              <h4 className="text-lg font-semibold text-gray-900 border-b pb-2">Threat Assessment</h4>
              
              <div>
                <label htmlFor="threat_level" className="block text-sm font-medium text-gray-700 mb-2">
                  Threat Level *
                  {formData.ai_confidence && (
                    <span className="ml-2 text-green-600 text-xs">(AI Suggested)</span>
                  )}
                </label>
                <select
                  id="threat_level"
                  name="threat_level"
                  required
                  value={formData.threat_level}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
                >
                  <option value="LOW">Low - Minor Threat</option>
                  <option value="MEDIUM">Medium - Moderate Threat</option>
                  <option value="HIGH">High - Significant Threat</option>
                  <option value="CRITICAL">Critical - Severe Threat</option>
                </select>
              </div>

              <div>
                <label htmlFor="operational_hours" className="block text-sm font-medium text-gray-700 mb-2">
                  Operational Hours
                  {formData.ai_confidence && (
                    <span className="ml-2 text-green-600 text-xs">(AI Pattern)</span>
                  )}
                </label>
                <input
                  type="text"
                  id="operational_hours"
                  name="operational_hours"
                  value={formData.operational_hours}
                  onChange={handleChange}
                  placeholder="e.g., 09:00-17:00 EST"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Known Aliases
                </label>
                <div className="flex space-x-2 mb-2">
                  <input
                    type="text"
                    value={newAlias}
                    onChange={e => setNewAlias(e.target.value)}
                    placeholder="Add alias..."
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => addListItem('known_aliases', newAlias, setNewAlias)}
                    className="px-3 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {(formData.known_aliases || []).map((alias, index) => (
                    <span
                      key={index}
                      className="flex items-center px-2 py-1 bg-gray-100 text-gray-700 text-sm rounded"
                    >
                      {alias}
                      <button
                        type="button"
                        onClick={() => removeListItem('known_aliases', index)}
                        className="ml-1 text-red-600 hover:text-red-800 transition-colors"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Section 2: Attack Patterns & Infrastructure */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* MITRE ATT&CK Techniques */}
            <div className="space-y-4">
              <h4 className="text-lg font-semibold text-gray-900 border-b pb-2 flex items-center">
                <Cpu className="h-5 w-5 mr-2" />
                MITRE ATT&CK Techniques
                {formData.ai_confidence && formData.attack_patterns && formData.attack_patterns.length > 0 && (
                  <span className="ml-2 text-green-600 text-xs">(AI Identified)</span>
                )}
              </h4>
              
              <div className="max-h-60 overflow-y-auto border border-gray-200 rounded-md p-3">
                {MITRE_TECHNIQUES.map(technique => (
                  <label key={technique} className="flex items-center space-x-2 py-1 hover:bg-gray-50 px-2 rounded">
                    <input
                      type="checkbox"
                      checked={selectedMitreTechniques.includes(technique)}
                      onChange={() => handleMitreTechniqueChange(technique)}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span className="text-sm text-gray-700">{technique}</span>
                  </label>
                ))}
              </div>
              <p className="text-xs text-gray-500">
                Selected: {selectedMitreTechniques.length} techniques
              </p>
            </div>

            {/* Infrastructure & IOCs */}
            <div className="space-y-4">
              <h4 className="text-lg font-semibold text-gray-900 border-b pb-2 flex items-center">
                <Globe className="h-5 w-5 mr-2" />
                Infrastructure & IOCs
                {formData.ai_confidence && formData.infrastructure && formData.infrastructure.length > 0 && (
                  <span className="ml-2 text-green-600 text-xs">(AI Detected)</span>
                )}
              </h4>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Infrastructure</label>
                <div className="flex space-x-2 mb-2">
                  <input
                    type="text"
                    value={newInfrastructure}
                    onChange={e => setNewInfrastructure(e.target.value)}
                    placeholder="Add infrastructure (IP, domain, server)..."
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => addListItem('infrastructure', newInfrastructure, setNewInfrastructure)}
                    className="px-3 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {(formData.infrastructure || []).map((item, index) => (
                    <span
                      key={index}
                      className="flex items-center px-2 py-1 bg-purple-100 text-purple-700 text-sm rounded"
                    >
                      {item}
                      <button
                        type="button"
                        onClick={() => removeListItem('infrastructure', index)}
                        className="ml-1 text-red-600 hover:text-red-800 transition-colors"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Indicators of Compromise (IOCs)</label>
                <div className="flex space-x-2 mb-2">
                  <input
                    type="text"
                    value={newIOC}
                    onChange={e => setNewIOC(e.target.value)}
                    placeholder="Add IOC (Hash, IP, Domain)..."
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => addListItem('iocs', newIOC, setNewIOC)}
                    className="px-3 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {(formData.iocs || []).map((ioc, index) => (
                    <span
                      key={index}
                      className="flex items-center px-2 py-1 bg-red-100 text-red-700 text-sm rounded"
                    >
                      {ioc}
                      <button
                        type="button"
                        onClick={() => removeListItem('iocs', index)}
                        className="ml-1 text-red-600 hover:text-red-800 transition-colors"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Section 3: Motivations & Techniques */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Primary Techniques */}
            <div className="space-y-4">
              <h4 className="text-lg font-semibold text-gray-900 border-b pb-2">
                Primary Techniques *
                {formData.ai_confidence && formData.primary_techniques && formData.primary_techniques.length > 0 && (
                  <span className="ml-2 text-green-600 text-xs">(AI Identified)</span>
                )}
              </h4>
              <div className="flex space-x-2 mb-2">
                <input
                  type="text"
                  value={newTechnique}
                  onChange={e => setNewTechnique(e.target.value)}
                  placeholder="Add technique..."
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
                />
                <button
                  type="button"
                  onClick={() => addListItem('primary_techniques', newTechnique, setNewTechnique)}
                  className="px-3 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {(formData.primary_techniques || []).map((tech, index) => (
                  <span
                    key={index}
                    className="flex items-center px-2 py-1 bg-blue-100 text-blue-700 text-sm rounded"
                  >
                    {tech}
                    <button
                      type="button"
                      onClick={() => removeListItem('primary_techniques', index)}
                      className="ml-1 text-red-600 hover:text-red-800 transition-colors"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            </div>

            {/* Motivations */}
            <div className="space-y-4">
              <h4 className="text-lg font-semibold text-gray-900 border-b pb-2">
                Motivations *
                {formData.ai_confidence && formData.motivations && formData.motivations.length > 0 && (
                  <span className="ml-2 text-green-600 text-xs">(AI Inferred)</span>
                )}
              </h4>
              <div className="flex space-x-2 mb-2">
                <input
                  type="text"
                  value={newMotivation}
                  onChange={e => setNewMotivation(e.target.value)}
                  placeholder="Add motivation..."
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
                />
                <button
                  type="button"
                  onClick={() => addListItem('motivations', newMotivation, setNewMotivation)}
                  className="px-3 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {(formData.motivations || []).map((motivation, index) => (
                  <span
                    key={index}
                    className="flex items-center px-2 py-1 bg-green-100 text-green-700 text-sm rounded"
                  >
                    {motivation}
                    <button
                      type="button"
                      onClick={() => removeListItem('motivations', index)}
                      className="ml-1 text-red-600 hover:text-red-800 transition-colors"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Section 4: Behavioral Analysis & Campaign */}
          <div className="space-y-4">
            <h4 className="text-lg font-semibold text-gray-900 border-b pb-2">Behavioral Analysis & Campaign</h4>
            
            <div>
              <label
                htmlFor="behavioral_analysis"
                className="block text-sm font-medium text-gray-700 mb-2"
              >
                Behavioral Analysis
                {formData.ai_confidence && formData.behavioral_analysis && (
                  <span className="ml-2 text-green-600 text-xs">(AI Generated)</span>
                )}
              </label>
              <textarea
                id="behavioral_analysis"
                name="behavioral_analysis"
                rows={4}
                value={formData.behavioral_analysis || ''}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
                placeholder="Describe behavioral patterns, modus operandi, psychological traits, operational security measures..."
              />
            </div>

            <div>
              <label
                htmlFor="campaign_affiliation"
                className="block text-sm font-medium text-gray-700 mb-2 flex items-center"
              >
                <Link className="h-4 w-4 mr-2" />
                Campaign Affiliation
              </label>
              <input
                type="text"
                id="campaign_affiliation"
                name="campaign_affiliation"
                value={formData.campaign_affiliation || ''}
                onChange={handleChange}
                placeholder="e.g., APT28, FIN7, Lazarus Group"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
              />
            </div>
          </div>

          {/* AI Generated Summary */}
          {formData.ai_generated_summary && (
            <div className="mt-2 p-4 bg-gray-100 rounded-md border border-gray-300">
              <h4 className="font-semibold mb-2 text-gray-800 flex items-center">
                <Brain className="h-4 w-4 mr-2" />
                AI Generated Summary
              </h4>
              <p className="text-gray-700 text-sm">{formData.ai_generated_summary}</p>
              <p className="text-gray-500 text-xs mt-2">
                Confidence: {formData.ai_confidence} | Model: {formData.ai_model_version} | 
                Skill Level: {formData.skill_level} | Origin: {formData.probable_origin}
              </p>
            </div>
          )}

          {/* Form Actions */}
          <div className="flex justify-end space-x-3 pt-6 border-t">
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2 text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-500 transition-colors"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={isLoading || !formData.related_case}
              className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <Save className="h-4 w-4 mr-2" />
              {isLoading ? 'Saving...' : (profileData?.id || existingProfileId) ? 'Update Profile' : 'Create Profile'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ProfileForm;