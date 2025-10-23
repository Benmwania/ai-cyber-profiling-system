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
  forensicId?: number;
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

// Helper function for threat level colors
const getThreatLevelColor = (level: string) => {
  switch (level) {
    case 'LOW': return 'bg-green-500';
    case 'MEDIUM': return 'bg-yellow-500';
    case 'HIGH': return 'bg-orange-500';
    case 'CRITICAL': return 'bg-red-500';
    default: return 'bg-gray-500';
  }
};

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

  // Get cases assigned to current user
  async getMyAssignments(): Promise<Case[]> {
    try {
      console.log('🔄 Fetching my assignments...');
      const response = await api.get('/workflow/my-assignments/');
      console.log('✅ My assignments loaded:', response.data?.length || 0, 'cases');
      return response.data;
    } catch (error: any) {
      console.error('❌ Failed to load assignments:', error);
      return [];
    }
  }

  // Get cases available for current user to work on
  async getAvailableCases(): Promise<Case[]> {
    try {
      console.log('🔄 Fetching available cases...');
      const response = await api.get('/workflow/available-cases/');
      console.log('✅ Available cases loaded:', response.data?.length || 0, 'cases');
      return response.data;
    } catch (error: any) {
      console.error('❌ Failed to load available cases:', error);
      return [];
    }
  }

  // TEMPORARY FIX: Get ALL cases for testing (bypass role restrictions)
  async getAllCasesForTesting(): Promise<Case[]> {
    try {
      console.log('🔄 TEMPORARY: Fetching ALL cases for testing...');
      const response = await api.get('/cases/');
      console.log('✅ ALL cases loaded:', response.data?.length || 0, 'cases');
      
      // Debug: Show case details
      if (response.data && response.data.length > 0) {
        console.log('📋 Case details:', response.data.map((c: any) => ({
          id: c.id,
          case_number: c.case_number,
          status: c.status,
          created_by: c.created_by_name,
          assigned_investigator: c.assigned_investigator_name,
          assigned_forensic: c.assigned_forensic_name,
          assigned_analyst: c.assigned_analyst_name
        })));
      }
      
      return response.data;
    } catch (error: any) {
      console.error('❌ Failed to load all cases:', error);
      return [];
    }
  }

  // Assign team members to a case
  async assignCaseTeam(assignment: CaseAssignment): Promise<any> {
    try {
      console.log('🔄 Assigning team to case:', assignment);
      const response = await api.post(`/workflow/cases/${assignment.caseId}/assign-team/`, {
        investigator_id: assignment.investigatorId,
        forensic_id: assignment.forensicId,
        analyst_id: assignment.analystId
      });
      console.log('✅ Team assigned successfully');
      return response.data;
    } catch (error: any) {
      console.error('❌ Failed to assign team:', error);
      throw new Error('Failed to assign team');
    }
  }

  // Update case status
  async updateCaseStatus(caseId: number, status: string): Promise<any> {
    try {
      console.log(`🔄 Updating case ${caseId} status to:`, status);
      const response = await api.post(`/workflow/cases/${caseId}/update-status/`, {
        status
      });
      console.log('✅ Case status updated');
      return response.data;
    } catch (error: any) {
      console.error('❌ Failed to update case status:', error);
      throw new Error('Failed to update case status');
    }
  }

  // Get users by role for assignment
  async getUsersByRole(roleName: string): Promise<any[]> {
    try {
      console.log(`🔄 Fetching users for role:`, roleName);
      const roleNameUpper = roleName.toUpperCase();
      const response = await api.get(`/workflow/users/by-role/${roleNameUpper}/`);
      console.log(`✅ Users for ${roleName}:`, response.data?.length || 0, 'users');
      return response.data;
    } catch (error: any) {
      console.error('❌ Failed to load users by role:', error);
      return [];
    }
  }

  // ----------------- WORKFLOW ACTIONS -----------------

  // Get workflow actions for a case
  getWorkflowActions(caseData: any, userRole: string): WorkflowAction[] {
    const userRoleUpper = userRole ? userRole.toUpperCase() : '';
    
    const allActions: WorkflowAction[] = [
      {
        action: 'assign_team',
        label: 'Assign Team',
        description: 'Assign investigators, forensic experts, and analysts to this case',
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
        requiredRole: ['FORENSIC_EXPERT', 'ADMIN'],
        allowedStatus: ['EVIDENCE_COLLECTION']
      },
      {
        action: 'ready_analysis',
        label: 'Ready for Analysis',
        description: 'Mark case as ready for criminal profiling analysis',
        requiredRole: ['FORENSIC_EXPERT', 'ADMIN'],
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
        description: 'Submit profile for supervisor review',
        requiredRole: ['ANALYST', 'ADMIN'],
        allowedStatus: ['UNDER_ANALYSIS']
      },
      {
        action: 'approve_profile',
        label: 'Approve Profile',
        description: 'Approve the criminal profile and close case',
        requiredRole: ['SUPERVISOR', 'ADMIN'],
        allowedStatus: ['UNDER_REVIEW']
      },
      {
        action: 'request_revision',
        label: 'Request Revision',
        description: 'Send profile back to analyst for revisions',
        requiredRole: ['SUPERVISOR', 'ADMIN'],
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

  // Check if user can create cases
  canCreateCases(userRole: string): boolean {
    const userRoleUpper = userRole ? userRole.toUpperCase() : '';
    return ['INVESTIGATOR', 'ADMIN'].includes(userRoleUpper);
  }

  // Check if user can create profiles
  canCreateProfiles(userRole: string): boolean {
    const userRoleUpper = userRole ? userRole.toUpperCase() : '';
    return ['ANALYST', 'ADMIN'].includes(userRoleUpper);
  }

  // Check if user can upload evidence
  canUploadEvidence(userRole: string): boolean {
    const userRoleUpper = userRole ? userRole.toUpperCase() : '';
    return ['FORENSIC', 'FORENSIC_EXPERT', 'ADMIN', 'ANALYST'].includes(userRoleUpper);
  }

  // Check if user can manage users
  canManageUsers(userRole: string): boolean {
    const userRoleUpper = userRole ? userRole.toUpperCase() : '';
    return ['ADMIN', 'SUPERVISOR'].includes(userRoleUpper);
  }

  // Get status description
  getStatusDescription(status: string): string {
    const descriptions: { [key: string]: string } = {
      'OPEN': 'Case created, needs team assignment',
      'EVIDENCE_COLLECTION': 'Forensic experts collecting evidence',
      'READY_FOR_ANALYSIS': 'Evidence ready for profiling',
      'UNDER_ANALYSIS': 'Analyst creating criminal profile',
      'UNDER_REVIEW': 'Supervisor reviewing profile',
      'CLOSED': 'Case completed'
    };
    return descriptions[status] || status;
  }

  // Get status color for UI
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

  // Get confidence color for AI analysis
  getConfidenceColor(confidence: number): string {
    if (confidence >= 0.8) return 'bg-green-100 text-green-800';
    if (confidence >= 0.6) return 'bg-yellow-100 text-yellow-800';
    return 'bg-red-100 text-red-800';
  }

  // Format confidence for display
  formatConfidence(confidence: number): string {
    return `${Math.round(confidence * 100)}% confidence`;
  }

  // ----------------- ANALYTICS & EXPORT -----------------

  async getAnalytics(timeRange: string = 'month'): Promise<AnalyticsData> {
    try {
      console.log('🔄 Fetching analytics...');
      const response = await api.get(`/analytics/dashboard/${timeRange}/`);
      console.log('✅ Analytics loaded');
      
      // Transform the backend response to match frontend expectations
      const backendData = response.data;
      
      return {
        caseStatusDistribution: backendData.breakdowns?.case_status?.map((item: any) => ({
          status: item.status,
          count: item.count,
          percentage: Math.round((item.count / backendData.summary?.total_cases) * 100) || 0
        })) || [],
        threatLevelBreakdown: backendData.breakdowns?.threat_level?.map((item: any) => ({
          level: item.threat_level,
          count: item.count,
          color: getThreatLevelColor(item.threat_level)
        })) || [],
        monthlyTrends: [],
        teamPerformance: [],
        aiAccuracy: [],
        totalCases: backendData.summary?.total_cases || 0,
        totalEvidence: backendData.summary?.total_evidence || 0,
        totalProfiles: backendData.summary?.total_profiles || 0,
        timeRange,
        aiPerformance: {
          averageConfidence: 0.75,
          accuracyRate: 0.78,
          highConfidenceProfiles: 0
        }
      };
    } catch (error: any) {
      console.error('❌ Failed to load analytics:', error);
      return getFallbackAnalytics(timeRange);
    }
  }

  // ADD THIS METHOD: Get user-specific stats for dashboard
  async getMyStats(): Promise<any> {
    try {
      console.log('🔄 Fetching user stats...');
      const response = await api.get('/analytics/my-stats/');
      console.log('✅ User stats loaded');
      return response.data;
    } catch (error: any) {
      console.error('❌ Failed to load user stats:', error);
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
}

export const workflowService = new WorkflowService();