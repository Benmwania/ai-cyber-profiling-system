// User related types
export interface User {
  id: number;
  username: string;
  first_name: string;
  last_name: string;
  email: string;
  role: string;
  groups: string[];
  is_active?: boolean;
  is_staff?: boolean;
  is_superuser?: boolean;
  last_login?: string;
  date_joined?: string;
}

export interface LoginCredentials {
  username: string;
  password: string;
}

// Case related types
export interface Case {
  id?: number;
  name: string;
  description: string;
  status: 'OPEN' | 'UNDER_REVIEW' | 'CLOSED' | 'EVIDENCE_COLLECTION' | 'READY_FOR_ANALYSIS' | 'UNDER_ANALYSIS';
  created_by?: number;
  created_by_username?: string;
  assigned_to?: number | null;
  created_at?: string;
  updated_at?: string;
  case_number: string;
  assigned_forensic?: number;
  assigned_analyst?: number;
  evidence_count?: number;
  priority?: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  closed_at?: string;
}

// Evidence related types
export interface Evidence {
  id?: number;
  name: string;
  type: 'NETWORK' | 'MALWARE' | 'USERACTION' | 'OTHER';
  description: string;
  file?: File | null;
  extracted_data?: any;
  related_case: number;
  uploaded_by?: number;
  uploaded_by_username?: string;
  uploaded_at?: string;
  case_name?: string;
  collected_by?: number;
  collected_by_username?: string;
  collected_at?: string;
  evidence_type?: string;
  file_url?: string;
  status?: 'COLLECTED' | 'ANALYZING' | 'PROCESSED' | 'DISCARDED';
  file_size?: number;
  analysis_report?: string;
}

// ✅ UPDATED: Criminal Profile related types
export interface CriminalProfile {
  id: number;
  alias: string;
  related_case: number;
  threat_level: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  known_aliases: string[];
  primary_techniques: string[];
  tools_used: string[];
  motivations: string[];
  common_targets: string[];
  behavioral_analysis: string;
  ai_confidence: number;
  confidence_score: number;
  ai_generated_summary: string;
  ai_model_version: string;
  generated_by?: number;
  status: string;
  created_at: string;
  updated_at: string;

  // PHASE 1: Professional Fields
  skill_level: 'NOVICE' | 'INTERMEDIATE' | 'ADVANCED' | 'EXPERT';
  attack_patterns: string[];  // MITRE ATT&CK codes
  infrastructure: string[];   // IPs, domains, servers
  operational_hours: string;  // "09:00-17:00 EST"
  probable_origin: string;    // "Eastern Europe"
  iocs: string[];             // Indicators of Compromise

  // PHASE 2: Relationship Fields
  related_profiles?: number[];
  campaign_affiliation?: string;

  // PHASE 3: Predictive Fields
  predicted_targets?: string[];
  risk_assessment?: {
    financial_risk: number;
    reputational_risk: number;
    operational_risk: number;
    overall_risk: number;
  };

  // Computed fields
  related_case_number?: string;
  generated_by_name?: string;
  generated_by_username?: string; // ✅ ADDED: For backward compatibility
  generated_at?: string; // ✅ ADDED: For backward compatibility
  created_by?: number; // ✅ ADDED: For backward compatibility
}

// API Response types
export interface ApiResponse<T> {
  data: T;
  status: number;
  statusText: string;
}

export interface AuthTokens {
  token: string;
  refresh?: string;
}

// Filter types
export interface CaseFilters {
  status?: string;
  assigned_to?: number;
  created_by?: number;
  priority?: string;
  search?: string;
}

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export interface EvidenceFilters {
  case_id?: number;
  type?: string;
  uploaded_by?: number;
  status?: string;
  search?: string;
}

export interface EvidenceUploadForm {
  name: string;
  type: string;
  description: string;
  related_case: number;
  file?: File;
}

export interface ProfileFilters {
  threat_level?: string;
  generated_by?: number;
  related_case?: number;
}

export interface ProfileGenerationRequest {
  case_id: number;
  techniques: string[];
  motivations: string[];
  threat_level: string;
}

// AI Capabilities type
export interface AICapabilities {
  models_loaded: boolean;
  accuracy_rate: number;
  model_version?: string;
  supported_features?: string[];
  system_status?: 'ONLINE' | 'OFFLINE' | 'MAINTENANCE';
  profiles_generated?: number;
  evidence_analyzed?: number;
  ai_confidence?: number;
}

// Workflow Action type
export interface WorkflowAction {
  label: string;
  action: string;
  status: string;
  allowed_roles: string[];
}

// ✅ ADDED: AI Service Response types for enhanced profiling
export interface AIProfileGenerationResponse {
  success: boolean;
  profile?: {
    threat_level: string;
    primary_techniques: string[];
    motivations: string[];
    behavioral_analysis: string;
    confidence_score: number;
    ai_confidence: number;
    ai_generated_summary?: string;
    ai_model_version?: string;
    // Enhanced fields
    skill_level?: string;
    attack_patterns?: string[];
    infrastructure?: string[];
    operational_hours?: string;
    probable_origin?: string;
    iocs?: string[];
    campaign_affiliation?: string;
    predicted_targets?: string[];
  };
  error?: string;
  message?: string;
}

// Keep the original AIProfileResponse for backward compatibility
export interface AIProfileResponse {
  success: boolean;
  profile?: CriminalProfile;
  error?: string;
  message?: string;
}

// Analytics types
export interface AnalyticsData {
  caseStatusDistribution: { status: string; count: number; percentage: number }[];
  threatLevelBreakdown: { level: string; count: number; color: string }[];
  monthlyTrends: { month: string; cases: number; profiles: number }[];
  teamPerformance: { user: string; cases: number; evidence: number; profiles: number }[];
  aiAccuracy: { date: string; accuracy: number; confidence: number }[];
}

// Form Data types
export interface CaseFormData {
  name: string;
  description: string;
  status?: string;
  priority?: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  assigned_forensic?: number;
  assigned_analyst?: number;
  assigned_investigator?: number;
}

// ✅ UPDATED: Profile Form Data with enhanced fields
export interface ProfileFormData {
  alias: string;
  related_case: number;
  known_aliases: string[];
  primary_techniques: string[];
  tools_used: string[];
  motivations: string[];
  common_targets: string[];
  threat_level: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  behavioral_analysis: string;
  ai_confidence: number;
  confidence_score: number;
  ai_generated_summary?: string;
  ai_model_version?: string;
  // Enhanced fields
  skill_level?: 'NOVICE' | 'INTERMEDIATE' | 'ADVANCED' | 'EXPERT';
  attack_patterns?: string[];
  infrastructure?: string[];
  operational_hours?: string;
  probable_origin?: string;
  iocs?: string[];
  campaign_affiliation?: string;
  predicted_targets?: string[];
}

// Service Response types
export interface ServiceResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

// Dashboard Stats types
export interface DashboardStats {
  totalCases: number;
  activeInvestigations: number;
  totalEvidence: number;
  profilesGenerated: number;
  aiAccuracy: number;
  userStats?: {
    assignedCases: number;
    pendingActions: number;
    recentActivity: number;
    completionRate: number;
  };
}

// File Upload types
export interface FileUploadResponse {
  id: number;
  name: string;
  url: string;
  size: number;
  uploaded_at: string;
}

// Search types
export interface SearchFilters {
  query?: string;
  type?: string;
  status?: string;
  date_from?: string;
  date_to?: string;
  limit?: number;
  offset?: number;
}

// Export types
export interface ExportOptions {
  format: 'PDF' | 'CSV' | 'JSON';
  include_charts?: boolean;
  date_range?: {
    from: string;
    to: string;
  };
}

// ✅ ADDED: Enhanced Evidence Analysis Types
export interface EvidenceAnalysis {
  iocs: Array<{
    type: string;
    value: string;
    confidence: number;
    criminal_context: string;
    profiling_relevance: 'HIGH' | 'MEDIUM' | 'LOW';
  }>;
  risk_score: number;
  techniques_identified: string[];
  confidence: number;
  criminal_insights: {
    technical_sophistication: number;
    operational_security: number;
    persistence_level: number;
    financial_motivation: boolean;
    data_targeting: boolean;
    campaign_indicators: string[];
    resource_level: 'INDIVIDUAL' | 'GROUP' | 'STATE_SPONSORED';
    attribution_confidence: 'LOW' | 'MEDIUM' | 'HIGH';
  };
  behavioral_patterns: string[];
  skill_assessment: {
    level: 'NOVICE' | 'INTERMEDIATE' | 'ADVANCED' | 'EXPERT';
    score: number;
    strengths: string[];
    weaknesses: string[];
    learning_curve: 'FLAT' | 'MODERATE' | 'STEEP';
  };
  mitre_attack: string[];
  infrastructure_analysis: {
    complexity: 'LOW' | 'MEDIUM' | 'HIGH';
    resilience: 'LOW' | 'MEDIUM' | 'HIGH';
    scale: 'SMALL' | 'MEDIUM' | 'LARGE';
    types: string[];
  };
  operational_patterns: {
    frequency: 'SPORADIC' | 'FREQUENT' | 'CONTINUOUS';
    consistency: 'LOW' | 'MEDIUM' | 'HIGH';
    adaptation: 'STATIC' | 'MODERATE' | 'DYNAMIC';
    coordination: 'INDIVIDUAL' | 'COORDINATED' | 'ORGANIZED';
  };
}

// ✅ ADDED: Batch Evidence Analysis Type
export interface BatchEvidenceAnalysis {
  profiler_analysis: any; // From EnhancedCriminalProfiler
  individual_analyses: EvidenceAnalysis[];
  summary_metrics: {
    total_evidence_analyzed: number;
    total_iocs_extracted: number;
    average_risk_score: number;
    average_confidence: number;
    profiler_confidence: number;
    threat_level: string;
    skill_level: string;
  };
  criminal_profile_ready: boolean;
  analysis_timestamp: string;
}