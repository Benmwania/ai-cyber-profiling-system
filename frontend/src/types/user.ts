export interface User {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  role: 'INVESTIGATOR' | 'ANALYST' | 'ADMIN'; // Updated to 3 roles
  groups: string[];
  is_active: boolean;
  last_login?: string;
  date_joined?: string;
  is_staff?: boolean;
  is_superuser?: boolean;
  profile?: {
    department?: string;
    phone_number?: string;
    specialization?: string;
  };
}

export interface CreateUserRequest {
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  role: 'INVESTIGATOR' | 'ANALYST' | 'ADMIN'; // Updated to 3 roles
  password: string;
  groups?: string[];
  is_active?: boolean;
}

export interface UpdateUserRequest {
  username?: string;
  email?: string;
  first_name?: string;
  last_name?: string;
  role?: 'INVESTIGATOR' | 'ANALYST' | 'ADMIN'; // Updated to 3 roles
  groups?: string[];
  is_active?: boolean;
  password?: string;
}

export interface UserFilters {
  role?: 'INVESTIGATOR' | 'ANALYST' | 'ADMIN' | 'all'; // Updated to 3 roles
  is_active?: boolean;
  search?: string;
  department?: string;
}

export interface UserStats {
  total_users: number;
  active_users: number;
  by_role: { role: string; count: number }[];
  by_department: { department: string; count: number }[];
}

export interface UserProfile {
  user: number;
  department?: string;
  phone_number?: string;
  specialization?: string;
  bio?: string;
  avatar?: string;
}

export interface ChangePasswordRequest {
  current_password: string;
  new_password: string;
  confirm_password?: string;
}

// Role permission types
export interface RolePermissions {
  canCreateCases: boolean;
  canUploadEvidence: boolean;
  canCreateProfiles: boolean;
  canManageUsers: boolean;
  canAssignTeams: boolean;
  canReviewCases: boolean;
  canExportReports: boolean;
}

// Role display names
export const ROLE_DISPLAY_NAMES = {
  INVESTIGATOR: 'Investigator',
  ANALYST: 'Analyst', 
  ADMIN: 'Admin'
} as const;

// Role descriptions
export const ROLE_DESCRIPTIONS = {
  INVESTIGATOR: 'Case management, evidence collection, and investigation',
  ANALYST: 'Criminal profiling, analysis, and case supervision',
  ADMIN: 'System administration and user management'
} as const;