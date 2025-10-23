export interface User {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  role: string;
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
  role: string;
  password: string;
  groups?: string[];
  is_active?: boolean;
}

export interface UpdateUserRequest {
  username?: string;
  email?: string;
  first_name?: string;
  last_name?: string;
  role?: string;
  groups?: string[];
  is_active?: boolean;
  password?: string;
}

export interface UserFilters {
  role?: string;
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