import axios from 'axios';
import { jwtDecode } from 'jwt-decode';
import dayjs from 'dayjs';

import {
  LoginCredentials,
  Case,
  Evidence,
  CriminalProfile,
  PaginatedResponse,
  EvidenceFilters,
  CaseFilters,
  ProfileFilters,
  AICapabilities,
  AIProfileResponse,
} from '../types';
import {
  User,
  CreateUserRequest,
  UpdateUserRequest,
  UserFilters,
} from '../types/user';

// ADD THIS IMPORT
import { workflowService } from './workflowService';

const API_BASE_URL = 'http://127.0.0.1:8000/api';

// ========================================================
// Axios instance with automatic token attach & refresh
// ========================================================
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
});

// FIXED: Improved interceptor with proper error handling
api.interceptors.request.use(async (config) => {
  let access = localStorage.getItem('authToken') || '';
  const refresh = localStorage.getItem('refreshToken') || '';

  // If no tokens, proceed without auth
  if (!access || !refresh) {
    return config;
  }

  try {
    // Check if token is expired
    const { exp }: any = jwtDecode(access);
    const isExpired = dayjs.unix(exp).diff(dayjs()) < 1;

    if (isExpired) {
      // Try to refresh the token
      try {
        const res = await axios.post(`${API_BASE_URL}/token/refresh/`, { refresh });
        access = res.data.access;
        localStorage.setItem('authToken', access);
        
        // If refresh was successful, update the header
        config.headers.Authorization = `Bearer ${access}`;
      } catch (refreshError) {
        // Refresh failed - clear tokens and redirect to login
        console.error('Token refresh failed:', refreshError);
        localStorage.removeItem('authToken');
        localStorage.removeItem('refreshToken');
        localStorage.removeItem('user');
        
        // Redirect to login page
        if (window.location.pathname !== '/login') {
          window.location.href = '/login';
        }
        
        // Throw error to prevent the API call
        throw new axios.Cancel('Authentication required');
      }
    } else {
      // Token is still valid, attach it
      config.headers.Authorization = `Bearer ${access}`;
    }
  } catch (error) {
    // If token decoding fails, clear tokens
    console.error('Token validation failed:', error);
    localStorage.removeItem('authToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');
  }

  return config;
});

// FIXED: Add response interceptor to handle auth errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Clear tokens and redirect to login on 401 errors
      localStorage.removeItem('authToken');
      localStorage.removeItem('refreshToken');
      localStorage.removeItem('user');
      
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// ========================================================
// ---------------------- Auth API -----------------------
// ========================================================
export const authAPI = {
  /**
   * Login user, store tokens, and fetch current user profile.
   */
  login: async (
    credentials: LoginCredentials
  ): Promise<{ access: string; refresh: string; user: User }> => {
    // Get JWT tokens
    const tokenResponse = await axios.post<{ access: string; refresh: string }>(
      `${API_BASE_URL}/token/`,
      credentials
    );
    const { access, refresh } = tokenResponse.data;

    // Store tokens
    localStorage.setItem('authToken', access);
    localStorage.setItem('refreshToken', refresh);

    // ✅ Fetch the current user with the new token
    const userResponse = await api.get<User>('/current_user/');
    const user = userResponse.data;

    // Save user locally
    localStorage.setItem('user', JSON.stringify(user));
    return { access, refresh, user };
  },

  fetchCurrentUser: async (): Promise<User> => {
    const response = await api.get<User>('/current_user/');
    const user = response.data;
    localStorage.setItem('user', JSON.stringify(user));
    return user;
  },

  register: async (data: CreateUserRequest): Promise<User> => {
    const res = await api.post<User>('/register/', data);
    return res.data;
  },

  logout: (): void => {
    localStorage.removeItem('authToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');
    // Redirect to login page
    window.location.href = '/login';
  },

  getCurrentUser: (): User | null => {
    const userStr = localStorage.getItem('user');
    return userStr ? JSON.parse(userStr) : null;
  },

  setAuth: (token: string, user: User): void => {
    localStorage.setItem('authToken', token);
    localStorage.setItem('user', JSON.stringify(user));
    api.defaults.headers.Authorization = `Bearer ${token}`;
  },

  // FIXED: Add method to check if user is authenticated
  isAuthenticated: (): boolean => {
    const token = localStorage.getItem('authToken');
    if (!token) return false;
    
    try {
      const { exp }: any = jwtDecode(token);
      return dayjs.unix(exp).diff(dayjs()) > 1;
    } catch {
      return false;
    }
  },

  // FIXED: Updated analytics endpoints to match backend
  getDashboardAnalytics: async (period: string = 'month'): Promise<any> => {
    try {
      const response = await api.get(`/analytics/dashboard/?period=${period}`);
      return response.data;
    } catch (error) {
      console.error('Failed to fetch dashboard analytics:', error);
      // Return fallback data structure that matches your frontend expectations
      return {
        summary: {
          total_cases: 0,
          total_evidence: 0,
          total_profiles: 0,
          total_users: 0,
          recent_cases: 0,
          recent_evidence: 0,
          recent_profiles: 0,
        },
        breakdowns: {
          case_status: [],
          threat_level: [],
          skill_level: [],
          user_roles: [],
        }
      };
    }
  },

  // FIXED: Updated endpoint to match backend
  getMyDashboardStats: async (): Promise<any> => {
    try {
      const response = await api.get('/analytics/my-stats/');
      return response.data;
    } catch (error) {
      console.error('Failed to fetch user stats:', error);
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
};

// ========================================================
// --------------------- Cases API -----------------------
// ========================================================
export const casesAPI = {
  getAll: (filters?: CaseFilters): Promise<PaginatedResponse<Case> | Case[]> =>
    api.get('/cases/', { params: filters }).then((res) => res.data),
  getById: (id: number): Promise<Case> =>
    api.get(`/cases/${id}/`).then((res) => res.data),
  create: (caseData: Partial<Case>): Promise<Case> =>
    api.post('/cases/', caseData).then((res) => res.data),
  update: (id: number, caseData: Partial<Case>): Promise<Case> =>
    api.patch(`/cases/${id}/`, caseData).then((res) => res.data),
  delete: (id: number): Promise<void> => api.delete(`/cases/${id}/`),
};

// ========================================================
// ------------------- Evidence API ----------------------
// ========================================================
export const evidenceAPI = {
  getAll: (filters?: EvidenceFilters | { case_id: number }): Promise<PaginatedResponse<Evidence> | Evidence[]> => {
    return api.get('/evidence/', { params: filters }).then((res) => res.data);
  },
  getById: (id: number): Promise<Evidence> =>
    api.get(`/evidence/${id}/`).then((res) => res.data),
  create: (evidenceData: FormData): Promise<Evidence> =>
    api.post('/evidence/', evidenceData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }).then((res) => res.data),
  update: (id: number, evidenceData: FormData): Promise<Evidence> =>
    api.put(`/evidence/${id}/`, evidenceData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }).then((res) => res.data),
  delete: (id: number): Promise<void> => api.delete(`/evidence/${id}/`),
};

// ========================================================
// ------------------- Profiles API ----------------------
// ========================================================
export const profilesAPI = {
  getAll: (filters?: ProfileFilters): Promise<PaginatedResponse<CriminalProfile> | CriminalProfile[]> =>
    api.get('/profiles/', { params: filters }).then((res) => res.data),
  getById: (id: number): Promise<CriminalProfile> =>
    api.get(`/profiles/${id}/`).then((res) => res.data),
  create: (profileData: Partial<CriminalProfile>): Promise<CriminalProfile> =>
    api.post('/profiles/', profileData).then((res) => res.data),
  update: (id: number, profileData: Partial<CriminalProfile>): Promise<CriminalProfile> =>
    api.put(`/profiles/${id}/`, profileData).then((res) => res.data),
  delete: (id: number): Promise<void> => api.delete(`/profiles/${id}/`),
  generateProfile: (id: number): Promise<CriminalProfile> =>
    api.post(`/profiles/${id}/generate_profile/`).then((res) => res.data),
  
  // ✅ ADD THIS METHOD FOR USER-SPECIFIC PROFILES
  getUserProfiles: (userId?: number): Promise<PaginatedResponse<CriminalProfile> | CriminalProfile[]> =>
    api.get('/profiles/my_profiles/').then((res) => res.data),
};

// ========================================================
// --------------------- Users API -----------------------
// ========================================================
export const usersAPI = {
  getAll: async (filters?: UserFilters): Promise<PaginatedResponse<User> | User[]> => {
    // Clean filters to remove 'all' value before sending to API
    const cleanedFilters = filters ? { ...filters } : {};
    if (cleanedFilters.role === 'all') {
      delete cleanedFilters.role;
    }
    
    const response = await api.get('/users/', { params: cleanedFilters });
    return response.data;
  },
  getById: async (id: number): Promise<User> => {
    const response = await api.get(`/users/${id}/`);
    return response.data;
  },
  create: async (userData: CreateUserRequest): Promise<User> => {
    const response = await api.post('/users/', userData);
    return response.data;
  },
  update: async (id: number, userData: UpdateUserRequest): Promise<User> => {
    const response = await api.patch(`/users/${id}/`, userData);
    return response.data;
  },
  delete: async (id: number): Promise<void> => {
    await api.delete(`/users/${id}/`);
  },
  changePassword: async (
    id: number,
    currentPassword: string,
    newPassword: string
  ): Promise<void> => {
    await api.post(`/users/${id}/change-password/`, {
      current_password: currentPassword,
      new_password: newPassword,
    });
  },
};

// ========================================================
// --------------------- AI Service ----------------------
// ========================================================
export const aiService = {
  getCapabilities: (): Promise<AICapabilities> =>
    api.get('/ai/capabilities/').then((res) => res.data),
  
  generateCriminalProfile: (caseId: number): Promise<AIProfileResponse> =>
    api.post(`/ai/generate-profile/${caseId}/`).then((res) => res.data),
  
  analyzeEvidence: (evidenceId: number): Promise<any> =>
    api.post(`/ai/analyze-evidence/${evidenceId}/`).then((res) => res.data),
};

// ========================================================
// ------------------ Analytics API ----------------------
// ========================================================
export const analyticsAPI = {
  // FIXED: Updated endpoints to match backend workflow_views.py
  getDashboardStats: (timeRange: 'week' | 'month' | 'quarter' = 'month'): Promise<any> =>
    api.get(`/workflow/analytics/?time_range=${timeRange}`).then((res) => res.data),
  
  getCaseAnalytics: (): Promise<any> =>
    api.get('/analytics/cases/').then((res) => res.data),
  
  getEvidenceAnalytics: (): Promise<any> =>
    api.get('/analytics/evidence/').then((res) => res.data),

  // FIXED: Add method for workflow analytics dashboard
  getWorkflowAnalytics: (timeRange: string = 'month'): Promise<any> =>
    api.get(`/workflow/analytics/?time_range=${timeRange}`).then((res) => res.data),

  // FIXED: Add method for export data
  getExportData: (exportType: string = 'pdf'): Promise<any> =>
    api.get(`/workflow/export/?export_type=${exportType}`).then((res) => res.data),
};

// ========================================================
// ----------------- Workflow Service --------------------
// ========================================================
export const workflowAPI = {
  // FIXED: Add all workflow endpoints from workflowService
  getMyAssignments: (): Promise<Case[]> =>
    api.get('/workflow/my-assignments/').then((res) => res.data),

  getAvailableCases: (): Promise<Case[]> =>
    api.get('/workflow/available-cases/').then((res) => res.data),

  assignCaseTeam: (caseId: number, investigatorId?: number, analystId?: number): Promise<Case> =>
    api.post(`/workflow/assign-case/${caseId}/`, {
      investigator_id: investigatorId,
      analyst_id: analystId
    }).then((res) => res.data),

  updateCaseStatus: (caseId: number, status: string): Promise<Case> =>
    api.post(`/workflow/update-case-status/${caseId}/`, {
      status
    }).then((res) => res.data),

  getUsersByRole: (role: string): Promise<User[]> =>
    api.get(`/workflow/users-by-role/${role}/`).then((res) => res.data),

  // FIXED: Add PDF generation endpoints
  generatePDFReport: (): Promise<any> =>
    api.post('/workflow/generate-pdf-report/').then((res) => res.data),

  generateCasePDF: (caseId: number): Promise<any> =>
    api.post(`/workflow/generate-case-pdf/${caseId}/`).then((res) => res.data),
};

// ADD THIS EXPORT AT THE END
export { workflowService };

export default api;