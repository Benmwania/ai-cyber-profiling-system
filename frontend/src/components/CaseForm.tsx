import React, { useState, useEffect } from 'react';
import { 
  X, Save, Shield, Brain, Zap, Users, Calendar, AlertTriangle, 
  Target, Clock, MapPin, FileText, Plus, Trash2, Search,
  CheckCircle, AlertCircle, TrendingUp, BarChart3, Cpu
} from 'lucide-react';
import { Case, User } from '../types';
import { casesAPI, authAPI } from '../services/api';
import { workflowService } from '../services/workflowService';

interface CaseFormProps {
  caseData?: Case;
  onSave: (caseData: Case) => void;
  onCancel: () => void;
}

// Enhanced case categories with AI analysis
const CASE_CATEGORIES = [
  { value: 'CYBER_CRIME', label: 'Cyber Crime', icon: '🕵️', description: 'Financial fraud, data theft, cyber extortion' },
  { value: 'APT_ATTACK', label: 'APT Attack', icon: '🎯', description: 'Advanced Persistent Threat campaigns' },
  { value: 'INSIDER_THREAT', label: 'Insider Threat', icon: '👤', description: 'Internal security breaches' },
  { value: 'RANSOMWARE', label: 'Ransomware', icon: '💀', description: 'Ransomware and extortion attacks' },
  { value: 'DATA_BREACH', label: 'Data Breach', icon: '📊', description: 'Unauthorized data access/exfiltration' },
  { value: 'NATION_STATE', label: 'Nation State', icon: '🏛️', description: 'State-sponsored cyber operations' },
  { value: 'HACKTIVISM', label: 'Hacktivism', icon: '⚡', description: 'Politically motivated attacks' },
  { value: 'CYBER_ESPIONAGE', label: 'Cyber Espionage', icon: '🔍', description: 'Corporate or government espionage' },
];

const RISK_LEVELS = [
  { value: 'LOW', label: 'Low Risk', color: 'bg-green-100 text-green-800', description: 'Minimal impact expected' },
  { value: 'MEDIUM', label: 'Medium Risk', color: 'bg-yellow-100 text-yellow-800', description: 'Moderate business impact' },
  { value: 'HIGH', label: 'High Risk', color: 'bg-orange-100 text-orange-800', description: 'Significant operational impact' },
  { value: 'CRITICAL', label: 'Critical Risk', color: 'bg-red-100 text-red-800', description: 'Severe business disruption' },
];

// Extended Case type with additional fields for form
interface ExtendedCase extends Partial<Case> {
  category?: string;
  risk_level?: string;
  estimated_timeline?: string;
  tags?: string[];
  assigned_team?: User[];
  incident_date?: string;
}

const CaseForm: React.FC<CaseFormProps> = ({ caseData, onSave, onCancel }) => {
  const [formData, setFormData] = useState<ExtendedCase>({
    name: '',
    description: '',
    status: 'OPEN',
    priority: 'MEDIUM',
    category: 'CYBER_CRIME',
    risk_level: 'MEDIUM',
    estimated_timeline: '7',
    tags: [],
    assigned_team: [],
    incident_date: new Date().toISOString().split('T')[0],
  });

  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [aiLoading, setAiLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [aiError, setAiError] = useState<string>('');
  
  // Enhanced state for team management
  const [availableUsers, setAvailableUsers] = useState<User[]>([]);
  const [teamSearch, setTeamSearch] = useState<string>('');
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  
  // AI Analysis state
  const [aiAnalysis, setAiAnalysis] = useState<{
    suggested_category: string;
    risk_assessment: string;
    recommended_team: string[];
    estimated_timeline: string;
    key_considerations: string[];
  } | null>(null);

  const currentUser = authAPI.getCurrentUser();
  const canCreateCases = workflowService.canCreateCases(currentUser?.role || '');

  useEffect(() => {
    if (caseData) {
      // Only use fields that exist in the original Case type, provide defaults for extended fields
      setFormData({
        ...caseData,
        category: 'CYBER_CRIME', // Default value for extended field
        risk_level: 'MEDIUM', // Default value for extended field
        estimated_timeline: '7', // Default value for extended field
        tags: [], // Default value for extended field
        assigned_team: [], // Default value for extended field
        incident_date: new Date().toISOString().split('T')[0], // Default value for extended field
      });
    }
    // FIXED: Removed automatic users loading to prevent 403 errors
  }, [caseData]);

  // FIXED: Only load users when needed and using workflow service
  const loadAvailableUsers = async () => {
    try {
      console.log('🔄 Loading available users for team assignment...');
      
      // Use workflow service instead of direct users API to avoid permission issues
      const investigators = await workflowService.getUsersByRole('INVESTIGATOR');
      const analysts = await workflowService.getUsersByRole('ANALYST');
      
      // Combine both roles for team assignment
      const allUsers = [...investigators, ...analysts];
      setAvailableUsers(allUsers);
      
      console.log(`✅ Loaded ${allUsers.length} users for team assignment`);
    } catch (error) {
      console.error('Failed to load users:', error);
      // Don't show error to user since this is optional functionality
    }
  };

  // Load users only when team search is activated
  const handleTeamSearchFocus = () => {
    if (availableUsers.length === 0) {
      loadAvailableUsers();
    }
  };

  // ===== Enhanced AI Analysis =====
  const analyzeWithAI = async () => {
    if (!formData.name && !formData.description) {
      setAiError('Please provide case name and description for AI analysis');
      return;
    }

    setAiLoading(true);
    setAiError('');

    try {
      // Simulate AI analysis - in real implementation, call your AI service
      const analysisResult = await simulateAIAnalysis(formData.name || '', formData.description || '');
      
      setAiAnalysis(analysisResult);

      // Auto-apply AI suggestions if fields are empty
      setFormData(prev => ({
        ...prev,
        category: prev.category || analysisResult.suggested_category,
        risk_level: prev.risk_level || analysisResult.risk_assessment as any,
        estimated_timeline: prev.estimated_timeline || analysisResult.estimated_timeline,
        tags: Array.from(new Set([...(prev.tags || []), ...analysisResult.key_considerations]))
      }));

    } catch (err: any) {
      setAiError('AI analysis failed: ' + (err.message || 'Unknown error'));
    } finally {
      setAiLoading(false);
    }
  };

  const simulateAIAnalysis = async (name: string, description: string) => {
    // Simulate API call delay
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Mock AI analysis based on content
    const lowerDesc = description.toLowerCase();
    
    let suggestedCategory = 'CYBER_CRIME';
    let riskAssessment = 'MEDIUM';
    let timeline = '14';

    if (lowerDesc.includes('ransom') || lowerDesc.includes('encrypt')) {
      suggestedCategory = 'RANSOMWARE';
      riskAssessment = 'HIGH';
      timeline = '5';
    } else if (lowerDesc.includes('nation') || lowerDesc.includes('state')) {
      suggestedCategory = 'NATION_STATE';
      riskAssessment = 'CRITICAL';
      timeline = '30';
    } else if (lowerDesc.includes('data') && lowerDesc.includes('breach')) {
      suggestedCategory = 'DATA_BREACH';
      riskAssessment = 'HIGH';
      timeline = '10';
    } else if (lowerDesc.includes('insider') || lowerDesc.includes('employee')) {
      suggestedCategory = 'INSIDER_THREAT';
      riskAssessment = 'MEDIUM';
      timeline = '7';
    }

    const mockAnalysis = {
      suggested_category: suggestedCategory,
      risk_assessment: riskAssessment,
      recommended_team: ['INVESTIGATOR', 'ANALYST'], // FIXED: Updated roles
      estimated_timeline: timeline,
      key_considerations: [
        'Immediate evidence preservation needed',
        'Legal counsel notification recommended',
        'Stakeholder communication plan required'
      ]
    };

    return mockAnalysis;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!caseData?.id && !canCreateCases) {
      setError('You do not have permission to create new cases. Only Investigators and Administrators can create cases.');
      return;
    }
    
    setIsLoading(true);
    setError('');

    try {
      let savedCase: Case;

      // Prepare data for API - only send fields that exist in the Case type
      const apiData: Partial<Case> = {
        name: formData.name,
        description: formData.description,
        status: formData.status,
        priority: formData.priority,
        // Only include extended fields if your backend supports them
        // For now, we'll only send the basic fields to avoid errors
      };

      if (caseData?.id) {
        savedCase = await casesAPI.update(caseData.id, apiData);
      } else {
        savedCase = await casesAPI.create(apiData as Omit<Case, 'id'>);
      }

      onSave(savedCase);
    } catch (err: any) {
      console.error('Case save error:', err);
      setError(
        err.response?.data?.error || 
        err.response?.data?.detail || 
        err.message || 
        'Failed to save case. Please try again.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  // Enhanced team management
  const addTeamMember = (user: User) => {
    if (!formData.assigned_team?.some((member: User) => member.id === user.id)) {
      setFormData(prev => ({
        ...prev,
        assigned_team: [...(prev.assigned_team || []), user]
      }));
    }
    setSelectedUser(null);
    setTeamSearch('');
  };

  const removeTeamMember = (userId: number) => {
    setFormData(prev => ({
      ...prev,
      assigned_team: prev.assigned_team?.filter((member: User) => member.id !== userId) || []
    }));
  };

  const addTag = (tag: string) => {
    if (tag.trim() && !formData.tags?.includes(tag.trim())) {
      setFormData(prev => ({
        ...prev,
        tags: [...(prev.tags || []), tag.trim()]
      }));
    }
  };

  const removeTag = (tag: string) => {
    setFormData(prev => ({
      ...prev,
      tags: prev.tags?.filter((t: string) => t !== tag) || []
    }));
  };

  // Permission Check for creating new cases
  if (!canCreateCases && !caseData?.id) {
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
              Only <strong>Investigators</strong> and <strong>Administrators</strong> can create new cases.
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

  const filteredUsers = availableUsers.filter(user =>
    user.username.toLowerCase().includes(teamSearch.toLowerCase()) ||
    user.email.toLowerCase().includes(teamSearch.toLowerCase()) ||
    `${user.first_name} ${user.last_name}`.toLowerCase().includes(teamSearch.toLowerCase())
  );

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full flex items-start justify-center p-4">
      <div className="relative bg-white rounded-lg shadow-lg max-w-4xl w-full mx-auto my-8 max-h-[95vh] overflow-y-auto">
        {/* Header */}
        <div className="flex justify-between items-center p-6 border-b sticky top-0 bg-white z-10">
          <div>
            <h3 className="text-xl font-semibold text-gray-900">
              {caseData?.id ? 'Edit Investigation Case' : 'Create Enhanced Investigation Case'}
            </h3>
            <p className="text-sm text-gray-500 mt-1">
              {caseData?.id 
                ? 'Update comprehensive case details and team assignment' 
                : 'Start a professional investigation with AI-powered analysis'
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

        {/* AI Analysis Section */}
        {!caseData?.id && (
          <div className="mx-6 mt-4 bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="font-medium text-blue-900 flex items-center">
                  <Brain className="h-5 w-5 mr-2" />
                  AI-Powered Case Analysis
                </h4>
                <p className="text-blue-700 text-sm mt-1">
                  Get intelligent suggestions for case categorization, risk assessment, and team assignment
                </p>
              </div>
              <button
                onClick={analyzeWithAI}
                disabled={aiLoading || (!formData.name && !formData.description)}
                className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 transition-colors"
              >
                {aiLoading ? (
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                ) : (
                  <Zap className="h-4 w-4 mr-2" />
                )}
                {aiLoading ? 'AI Analyzing...' : 'Analyze with AI'}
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
          </div>
        )}

        {/* AI Analysis Results */}
        {aiAnalysis && (
          <div className="mx-6 mt-4 bg-green-50 border border-green-200 rounded-lg p-4">
            <div className="flex items-center justify-between">
              <h4 className="font-medium text-green-900 flex items-center">
                <Brain className="h-5 w-5 mr-2" />
                AI Analysis Complete
              </h4>
              <button
                onClick={() => setAiAnalysis(null)}
                className="text-green-600 hover:text-green-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-3">
              <div>
                <span className="text-sm font-medium text-green-800">Suggested Category:</span>
                <p className="text-green-700 text-sm">
                  {CASE_CATEGORIES.find(c => c.value === aiAnalysis.suggested_category)?.label}
                </p>
              </div>
              <div>
                <span className="text-sm font-medium text-green-800">Risk Assessment:</span>
                <p className="text-green-700 text-sm">
                  {RISK_LEVELS.find(r => r.value === aiAnalysis.risk_assessment)?.label}
                </p>
              </div>
              <div>
                <span className="text-sm font-medium text-green-800">Timeline:</span>
                <p className="text-green-700 text-sm">{aiAnalysis.estimated_timeline} days</p>
              </div>
            </div>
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

        {/* Enhanced Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-8">
          
          {/* Section 1: Case Core Information */}
          <div className="space-y-6">
            <h4 className="text-lg font-semibold text-gray-900 border-b pb-2 flex items-center">
              <FileText className="h-5 w-5 mr-2" />
              Case Core Information
            </h4>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-2">
                  Case Name *
                  {aiAnalysis && (
                    <span className="ml-2 text-green-600 text-xs">(AI Analysis Ready)</span>
                  )}
                </label>
                <input
                  type="text"
                  id="name"
                  name="name"
                  required
                  value={formData.name || ''}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
                  placeholder="Enter descriptive case name (e.g., 'Q4 Financial Sector APT Investigation')"
                />
              </div>

              <div>
                <label htmlFor="category" className="block text-sm font-medium text-gray-700 mb-2">
                  Case Category *
                  {aiAnalysis && (
                    <span className="ml-2 text-green-600 text-xs">(AI Suggested)</span>
                  )}
                </label>
                <select
                  id="category"
                  name="category"
                  required
                  value={formData.category || 'CYBER_CRIME'}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
                >
                  {CASE_CATEGORIES.map(category => (
                    <option key={category.value} value={category.value}>
                      {category.icon} {category.label} - {category.description}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-2">
                Detailed Description *
                {aiAnalysis && (
                  <span className="ml-2 text-green-600 text-xs">(AI Analysis Available)</span>
                )}
              </label>
              <textarea
                id="description"
                name="description"
                rows={4}
                required
                value={formData.description || ''}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
                placeholder="Provide comprehensive case details including incident timeline, impact assessment, initial evidence, stakeholders involved, and business context..."
              />
            </div>
          </div>

          {/* Section 2: Risk & Timeline Assessment */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="space-y-4">
              <h4 className="text-lg font-semibold text-gray-900 border-b pb-2 flex items-center">
                <AlertTriangle className="h-5 w-5 mr-2" />
                Risk Assessment
              </h4>
              
              <div>
                <label htmlFor="risk_level" className="block text-sm font-medium text-gray-700 mb-2">
                  Risk Level *
                  {aiAnalysis && (
                    <span className="ml-2 text-green-600 text-xs">(AI Assessed)</span>
                  )}
                </label>
                <select
                  id="risk_level"
                  name="risk_level"
                  required
                  value={formData.risk_level || 'MEDIUM'}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
                >
                  {RISK_LEVELS.map(risk => (
                    <option key={risk.value} value={risk.value}>
                      {risk.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="priority" className="block text-sm font-medium text-gray-700 mb-2">
                  Investigation Priority
                </label>
                <select
                  id="priority"
                  name="priority"
                  value={formData.priority || 'MEDIUM'}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
                >
                  <option value="LOW">Low Priority</option>
                  <option value="MEDIUM">Medium Priority</option>
                  <option value="HIGH">High Priority</option>
                  <option value="CRITICAL">Critical Priority</option>
                </select>
              </div>
            </div>

            <div className="space-y-4">
              <h4 className="text-lg font-semibold text-gray-900 border-b pb-2 flex items-center">
                <Clock className="h-5 w-5 mr-2" />
                Timeline & Status
              </h4>

              <div>
                <label htmlFor="incident_date" className="block text-sm font-medium text-gray-700 mb-2">
                  Incident Date *
                </label>
                <input
                  type="date"
                  id="incident_date"
                  name="incident_date"
                  required
                  value={formData.incident_date || ''}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
                />
              </div>

              <div>
                <label htmlFor="estimated_timeline" className="block text-sm font-medium text-gray-700 mb-2">
                  Estimated Timeline (Days)
                  {aiAnalysis && (
                    <span className="ml-2 text-green-600 text-xs">(AI Suggested)</span>
                  )}
                </label>
                <input
                  type="number"
                  id="estimated_timeline"
                  name="estimated_timeline"
                  min="1"
                  max="90"
                  value={formData.estimated_timeline || '7'}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
                />
              </div>
            </div>

            <div className="space-y-4">
              <h4 className="text-lg font-semibold text-gray-900 border-b pb-2 flex items-center">
                <BarChart3 className="h-5 w-5 mr-2" />
                Case Status
              </h4>

              <div>
                <label htmlFor="status" className="block text-sm font-medium text-gray-700 mb-2">
                  Investigation Status
                </label>
                <select
                  id="status"
                  name="status"
                  value={formData.status || 'OPEN'}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
                >
                  <option value="OPEN">🟡 Open - Needs Assignment</option>
                  <option value="ASSIGNED">🔵 Assigned - Investigation Ongoing</option>
                  <option value="EVIDENCE_COLLECTION">🟣 Evidence Collection</option>
                  <option value="READY_FOR_ANALYSIS">🟠 Ready for Analysis</option>
                  <option value="UNDER_ANALYSIS">🟢 Under Analysis</option>
                  <option value="UNDER_REVIEW">🟤 Under Review</option>
                  <option value="CLOSED">⚫ Closed - Completed</option>
                </select>
              </div>

              {/* Tags Management */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Case Tags & Keywords
                  {aiAnalysis && (
                    <span className="ml-2 text-green-600 text-xs">(AI Suggested)</span>
                  )}
                </label>
                <div className="flex space-x-2 mb-2">
                  <input
                    type="text"
                    placeholder="Add tag (e.g., Financial Sector, APT, Data Exfiltration)"
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
                    onKeyPress={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addTag(e.currentTarget.value);
                        e.currentTarget.value = '';
                      }
                    }}
                  />
                  <button
                    type="button"
                    onClick={(e) => {
                      const input = e.currentTarget.previousSibling as HTMLInputElement;
                      if (input.value) {
                        addTag(input.value);
                        input.value = '';
                      }
                    }}
                    className="px-3 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {(formData.tags || []).map((tag: string, index: number) => (
                    <span
                      key={index}
                      className="flex items-center px-2 py-1 bg-blue-100 text-blue-700 text-sm rounded"
                    >
                      {tag}
                      <button
                        type="button"
                        onClick={() => removeTag(tag)}
                        className="ml-1 text-blue-600 hover:text-blue-800 transition-colors"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Section 3: Team Assignment (Optional Feature) */}
          <div className="space-y-4">
            <h4 className="text-lg font-semibold text-gray-900 border-b pb-2 flex items-center">
              <Users className="h-5 w-5 mr-2" />
              Investigation Team Assignment
              {aiAnalysis && (
                <span className="ml-2 text-green-600 text-xs">(AI Recommended)</span>
              )}
            </h4>

            <div className="bg-gray-50 p-4 rounded-lg">
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Add Team Members (Optional)
                </label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                  <input
                    type="text"
                    value={teamSearch}
                    onChange={(e) => setTeamSearch(e.target.value)}
                    onFocus={handleTeamSearchFocus}
                    placeholder="Search users by name, email, or role..."
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                
                {teamSearch && filteredUsers.length > 0 && (
                  <div className="mt-2 border border-gray-200 rounded-md bg-white max-h-32 overflow-y-auto">
                    {filteredUsers.map(user => (
                      <div
                        key={user.id}
                        className="flex items-center justify-between p-2 hover:bg-gray-50 cursor-pointer"
                        onClick={() => addTeamMember(user)}
                      >
                        <div>
                          <p className="font-medium text-sm">{user.first_name} {user.last_name}</p>
                          <p className="text-xs text-gray-600">@{user.username} • {user.role || user.groups?.[0]}</p>
                        </div>
                        <Plus className="h-4 w-4 text-green-600" />
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Assigned Team Members */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Assigned Team ({formData.assigned_team?.length || 0} members)
                </label>
                <div className="space-y-2">
                  {formData.assigned_team?.map((member: User) => (
                    <div key={member.id} className="flex items-center justify-between p-3 bg-white border border-gray-200 rounded-md">
                      <div>
                        <p className="font-medium text-sm">{member.first_name} {member.last_name}</p>
                        <p className="text-xs text-gray-600">@{member.username} • {member.role || member.groups?.[0]}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeTeamMember(member.id!)}
                        className="text-red-600 hover:text-red-800 transition-colors"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                  {(!formData.assigned_team || formData.assigned_team.length === 0) && (
                    <p className="text-sm text-gray-500 text-center py-4">
                      Team assignment is optional. You can assign team members later through the case management interface.
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>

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
              disabled={isLoading || !formData.name || !formData.description}
              className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <Save className="h-4 w-4 mr-2" />
              {isLoading
                ? 'Saving...'
                : caseData?.id
                ? 'Update Enhanced Case'
                : 'Create Professional Case'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CaseForm;