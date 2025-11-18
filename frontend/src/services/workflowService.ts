import api from './api';
import { Case } from '../types';

export interface WorkflowAction {
  action: string;
  label: string;
  description: string;
  requiredRole: string[];
  allowedStatus: string[];
}

export interface CaseAssignment {
  caseId: number;
  investigatorId?: number;
  analystId?: number;
}

export interface AnalyticsData {
  caseStatusDistribution: { status: string; count: number; percentage: number }[];
  threatLevelBreakdown: { level: string; count: number; color: string }[];
  monthlyTrends: { month: string; cases: number; profiles: number }[];
  teamPerformance: { user: string; cases: number; evidence: number; profiles: number }[];
  aiAccuracy: { date: string; accuracy: number; confidence: number }[];
  totalCases?: number;
  totalEvidence?: number;
  totalProfiles?: number;
  timeRange: string;
  aiPerformance?: {
    averageConfidence: number;
    accuracyRate: number;
    highConfidenceProfiles: number;
  };
}

export interface ExportData {
  metadata: {
    export_type: string;
    generated_at: string;
    generated_by: string;
    time_period: string;
  };
  summary: {
    total_cases: number;
    total_evidence: number;
    total_profiles: number;
    closed_cases: number;
  };
  case_breakdown: any[];
  threat_analysis: any[];
  ai_performance: {
    profiles_generated: number;
    average_confidence: number;
    evidence_analyzed: number;
  };
}

// Fallback analytics data
const getFallbackAnalytics = (timeRange: string = 'month'): AnalyticsData => ({
  caseStatusDistribution: [
    { status: 'OPEN', count: 0, percentage: 0 },
    { status: 'EVIDENCE_COLLECTION', count: 0, percentage: 0 },
    { status: 'READY_FOR_ANALYSIS', count: 0, percentage: 0 },
    { status: 'UNDER_ANALYSIS', count: 0, percentage: 0 },
    { status: 'UNDER_REVIEW', count: 0, percentage: 0 },
    { status: 'CLOSED', count: 0, percentage: 0 }
  ],
  threatLevelBreakdown: [
    { level: 'LOW', count: 0, color: 'bg-green-500' },
    { level: 'MEDIUM', count: 0, color: 'bg-yellow-500' },
    { level: 'HIGH', count: 0, color: 'bg-orange-500' },
    { level: 'CRITICAL', count: 0, color: 'bg-red-500' }
  ],
  monthlyTrends: [],
  teamPerformance: [],
  aiAccuracy: [],
  totalCases: 0,
  totalEvidence: 0,
  totalProfiles: 0,
  timeRange,
  aiPerformance: {
    averageConfidence: 0.75,
    accuracyRate: 0.78,
    highConfidenceProfiles: 0
  }
});

class WorkflowService {
  // ----------------- CASE MANAGEMENT -----------------

  async getMyAssignments(): Promise<Case[]> {
    try {
      const response = await api.get('/workflow/my-assignments/');
      return response.data;
    } catch (error: any) {
      console.error('Failed to load assignments:', error);
      return [];
    }
  }

  async getAvailableCases(): Promise<Case[]> {
    try {
      const response = await api.get('/workflow/available-cases/');
      return response.data;
    } catch (error: any) {
      console.error('Failed to load available cases:', error);
      return [];
    }
  }

  async assignCaseTeam(caseId: number, investigatorId?: number, analystId?: number): Promise<any> {
    try {
      // FIXED: Use correct URL pattern
      const response = await api.post(`/workflow/cases/${caseId}/assign-team/`, {
        investigator_id: investigatorId,
        analyst_id: analystId
      });
      return response.data;
    } catch (error: any) {
      console.error('Failed to assign team:', error);
      throw new Error('Failed to assign team');
    }
  }

  async updateCaseStatus(caseId: number, status: string): Promise<any> {
    try {
      // FIXED: Use correct URL pattern
      const response = await api.post(`/workflow/cases/${caseId}/update-status/`, {
        status
      });
      return response.data;
    } catch (error: any) {
      console.error('Failed to update case status:', error);
      throw new Error('Failed to update case status');
    }
  }

  async getUsersByRole(roleName: string): Promise<any[]> {
    try {
      const roleNameUpper = roleName.toUpperCase();
      const response = await api.get(`/workflow/get-users-by-role/${roleNameUpper}/`);
      return response.data;
    } catch (error: any) {
      console.error('Failed to load users by role:', error);
      return [];
    }
  }

  // ----------------- WORKFLOW ACTIONS -----------------

  getWorkflowActions(caseData: any, userRole: string): WorkflowAction[] {
    const userRoleUpper = userRole ? userRole.toUpperCase() : '';
    
    const allActions: WorkflowAction[] = [
      {
        action: 'assign_team',
        label: 'Assign Team',
        description: 'Assign investigators and analysts to this case',
        requiredRole: ['INVESTIGATOR', 'ADMIN'],
        allowedStatus: ['OPEN']
      },
      {
        action: 'start_evidence',
        label: 'Start Evidence Collection',
        description: 'Begin collecting digital evidence for this case',
        requiredRole: ['INVESTIGATOR', 'ADMIN'],
        allowedStatus: ['OPEN']
      },
      {
        action: 'upload_evidence',
        label: 'Upload Evidence',
        description: 'Add digital evidence to support the investigation',
        requiredRole: ['INVESTIGATOR', 'ADMIN', 'ANALYST'],
        allowedStatus: ['EVIDENCE_COLLECTION']
      },
      {
        action: 'ready_analysis',
        label: 'Ready for Analysis',
        description: 'Mark case as ready for criminal profiling analysis',
        requiredRole: ['INVESTIGATOR', 'ADMIN'],
        allowedStatus: ['EVIDENCE_COLLECTION']
      },
      {
        action: 'start_analysis',
        label: 'Start Analysis',
        description: 'Begin criminal profiling analysis',
        requiredRole: ['ANALYST', 'ADMIN'],
        allowedStatus: ['READY_FOR_ANALYSIS']
      },
      {
        action: 'submit_review',
        label: 'Submit for Review',
        description: 'Submit profile for review',
        requiredRole: ['ANALYST', 'ADMIN'],
        allowedStatus: ['UNDER_ANALYSIS']
      },
      {
        action: 'approve_profile',
        label: 'Approve Profile',
        description: 'Approve the criminal profile and close case',
        requiredRole: ['ANALYST', 'ADMIN'],
        allowedStatus: ['UNDER_REVIEW']
      },
      {
        action: 'request_revision',
        label: 'Request Revision',
        description: 'Send profile back for revisions',
        requiredRole: ['ANALYST', 'ADMIN'],
        allowedStatus: ['UNDER_REVIEW']
      },
      {
        action: 'create_case',
        label: 'Create New Case',
        description: 'Create a new investigation case',
        requiredRole: ['INVESTIGATOR', 'ADMIN'],
        allowedStatus: []
      },
      {
        action: 'create_profile',
        label: 'Create Profile',
        description: 'Create a criminal profile for analysis',
        requiredRole: ['ANALYST', 'ADMIN'],
        allowedStatus: ['READY_FOR_ANALYSIS', 'UNDER_ANALYSIS']
      }
    ];

    return allActions.filter(action =>
      action.requiredRole.includes(userRoleUpper) &&
      (action.allowedStatus.includes(caseData?.status) || action.allowedStatus.length === 0)
    );
  }

  // Permission checks
  canCreateCases(userRole: string): boolean {
    const userRoleUpper = userRole ? userRole.toUpperCase() : '';
    return ['INVESTIGATOR', 'ADMIN'].includes(userRoleUpper);
  }

  canCreateProfiles(userRole: string): boolean {
    const userRoleUpper = userRole ? userRole.toUpperCase() : '';
    return ['ANALYST', 'ADMIN'].includes(userRoleUpper);
  }

  canUploadEvidence(userRole: string): boolean {
    const userRoleUpper = userRole ? userRole.toUpperCase() : '';
    return ['INVESTIGATOR', 'ADMIN', 'ANALYST'].includes(userRoleUpper);
  }

  canManageUsers(userRole: string): boolean {
    const userRoleUpper = userRole ? userRole.toUpperCase() : '';
    return ['ADMIN'].includes(userRoleUpper);
  }

  canAssignTeams(userRole: string): boolean {
    const userRoleUpper = userRole ? userRole.toUpperCase() : '';
    return ['INVESTIGATOR', 'ADMIN'].includes(userRoleUpper);
  }

  canReviewCases(userRole: string): boolean {
    const userRoleUpper = userRole ? userRole.toUpperCase() : '';
    return ['ANALYST', 'ADMIN'].includes(userRoleUpper);
  }

  // Role capabilities
  getRoleCapabilities(userRole: string) {
    const userRoleUpper = userRole ? userRole.toUpperCase() : '';
    
    switch (userRoleUpper) {
      case 'INVESTIGATOR':
        return {
          canCreateCases: true,
          canUploadEvidence: true,
          canCreateProfiles: false,
          canManageUsers: false,
          canAssignTeams: true,
          canReviewCases: false,
          canExportReports: true
        };
      case 'ANALYST':
        return {
          canCreateCases: false,
          canUploadEvidence: true,
          canCreateProfiles: true,
          canManageUsers: false,
          canAssignTeams: false,
          canReviewCases: true,
          canExportReports: true
        };
      case 'ADMIN':
        return {
          canCreateCases: true,
          canUploadEvidence: true,
          canCreateProfiles: true,
          canManageUsers: true,
          canAssignTeams: true,
          canReviewCases: true,
          canExportReports: true
        };
      default:
        return {
          canCreateCases: false,
          canUploadEvidence: false,
          canCreateProfiles: false,
          canManageUsers: false,
          canAssignTeams: false,
          canReviewCases: false,
          canExportReports: false
        };
    }
  }

  // UI helpers
  getStatusDescription(status: string): string {
    const descriptions: { [key: string]: string } = {
      'OPEN': 'Case created, needs team assignment',
      'EVIDENCE_COLLECTION': 'Investigators collecting evidence',
      'READY_FOR_ANALYSIS': 'Evidence ready for profiling',
      'UNDER_ANALYSIS': 'Analyst creating criminal profile',
      'UNDER_REVIEW': 'Profile under review',
      'CLOSED': 'Case completed'
    };
    return descriptions[status] || status;
  }

  getStatusColor(status: string): string {
    const colors: { [key: string]: string } = {
      'OPEN': 'bg-yellow-100 text-yellow-800',
      'EVIDENCE_COLLECTION': 'bg-purple-100 text-purple-800',
      'READY_FOR_ANALYSIS': 'bg-indigo-100 text-indigo-800',
      'UNDER_ANALYSIS': 'bg-orange-100 text-orange-800',
      'UNDER_REVIEW': 'bg-red-100 text-red-800',
      'CLOSED': 'bg-green-100 text-green-800'
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  }

  getConfidenceColor(confidence: number): string {
    if (confidence >= 0.8) return 'bg-green-100 text-green-800';
    if (confidence >= 0.6) return 'bg-yellow-100 text-yellow-800';
    return 'bg-red-100 text-red-800';
  }

  formatConfidence(confidence: number): string {
    return `${Math.round(confidence * 100)}% confidence`;
  }

  // ----------------- ANALYTICS & EXPORT -----------------

  async getAnalytics(timeRange: string = 'month'): Promise<AnalyticsData> {
    try {
      const response = await api.get(`/analytics/dashboard/${timeRange}/`);
      const backendData = response.data;
      
      return {
        caseStatusDistribution: backendData.breakdowns?.case_status || [],
        threatLevelBreakdown: backendData.breakdowns?.threat_level || [],
        monthlyTrends: backendData.monthlyTrends || [],
        teamPerformance: backendData.teamPerformance || [],
        aiAccuracy: backendData.aiAccuracy || [],
        totalCases: backendData.summary?.total_cases || 0,
        totalEvidence: backendData.summary?.total_evidence || 0,
        totalProfiles: backendData.summary?.total_profiles || 0,
        timeRange: backendData.period || timeRange,
        aiPerformance: backendData.aiPerformance || {
          averageConfidence: 0.75,
          accuracyRate: 0.78,
          highConfidenceProfiles: 0
        }
      };
    } catch (error: any) {
      console.error('Failed to load analytics:', error);
      return getFallbackAnalytics(timeRange);
    }
  }

  async getMyStats(): Promise<any> {
    try {
      const response = await api.get('/analytics/my-stats/');
      return response.data;
    } catch (error: any) {
      console.error('Failed to load user stats:', error);
      return {
        my_cases: 0,
        my_evidence: 0,
        my_profiles: 0,
        recent_my_cases: 0,
        recent_my_evidence: 0,
        recent_my_profiles: 0,
        user_role: 'UNKNOWN'
      };
    }
  }

  async getExportData(exportType: string = 'pdf'): Promise<ExportData> {
    try {
      const response = await api.get(`/analytics/export/${exportType}/`);
      return response.data;
    } catch (error: any) {
      console.error('Failed to load export data:', error);
      throw new Error('Export data unavailable');
    }
  }

  async generatePDFReport(): Promise<any> {
    try {
      const response = await api.post('/export/pdf/analytics/');
      return response.data;
    } catch (error: any) {
      console.error('Failed to generate PDF report:', error);
      throw new Error('PDF generation failed');
    }
  }

  async generateCasePDF(caseId: number): Promise<any> {
    try {
      const response = await api.post(`/export/pdf/case/${caseId}/`);
      return response.data;
    } catch (error: any) {
      console.error('Failed to generate case PDF:', error);
      throw new Error('Case PDF generation failed');
    }
  }
}

export const workflowService = new WorkflowService();