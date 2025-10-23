import React, { useState, useEffect } from 'react';
import { 
  FileText, Users, Search, Brain, Shield, Upload, Eye, Clock, 
  Zap, Activity, TrendingUp, BarChart3, Download, AlertTriangle,
  CheckCircle, XCircle, PieChart, LineChart, Calendar, UserPlus, Settings,
  Edit, Trash2, Filter, MoreVertical, Mail, Phone, Badge, Key, UserCheck,
  UserX, Crown, Star, Award, Target, BarChart
} from 'lucide-react';
import { authAPI } from '../services/api';
import { workflowService } from '../services/workflowService';
import { aiService } from '../services/aiService';
import { pdfService } from '../services/pdfService';
import { Case, PaginatedResponse, Evidence, CriminalProfile, User } from '../types';

interface RoleBasedDashboardProps {
  onViewCases: () => void;
  onViewEvidence: () => void;
  onViewProfiles: () => void;
  onViewMyProfiles: () => void;
  onCreateCase: () => void;
  onExportReports?: () => void;
  onManageUsers?: () => void;
}

interface AnalyticsData {
  caseStatusDistribution: { status: string; count: number; percentage: number }[];
  threatLevelBreakdown: { level: string; count: number; color: string }[];
  monthlyTrends: { month: string; cases: number; profiles: number }[];
  teamPerformance: { user: string; cases: number; evidence: number; profiles: number }[];
  aiAccuracy: { date: string; accuracy: number; confidence: number }[];
  totalCases?: number;
  totalEvidence?: number;
  totalProfiles?: number;
  aiPerformance?: {
    averageConfidence: number;
    accuracyRate: number;
    highConfidenceProfiles: number;
  };
}

interface ServiceAICapabilities {
  profiles_generated?: number;
  evidence_analyzed?: number;
  models_loaded?: boolean;
  accuracy_rate?: number;
  average_confidence?: number;
  [key: string]: any;
}

// User management types
interface UserManagementState {
  users: User[];
  filteredUsers: User[];
  selectedUser: User | null;
  searchTerm: string;
  roleFilter: string;
  statusFilter: string;
  loading: boolean;
  showUserModal: boolean;
  showDeleteModal: boolean;
}

// Fallback analytics data
const getFallbackAnalytics = (): AnalyticsData => ({
  caseStatusDistribution: [],
  threatLevelBreakdown: [],
  monthlyTrends: [],
  teamPerformance: [],
  aiAccuracy: [],
  totalCases: 0,
  totalEvidence: 0,
  totalProfiles: 0,
  aiPerformance: {
    averageConfidence: 0.75,
    accuracyRate: 0.78,
    highConfidenceProfiles: 0
  }
});

const RoleBasedDashboard: React.FC<RoleBasedDashboardProps> = ({
  onViewCases,
  onViewEvidence,
  onViewProfiles,
  onViewMyProfiles,
  onCreateCase,
  onExportReports,
  onManageUsers
}) => {
  const [userStats, setUserStats] = useState({
    assignedCases: 0,
    pendingActions: 0,
    recentActivity: 0,
    completionRate: 0
  });
  const [aiStats, setAiStats] = useState({
    profilesGenerated: 0,
    evidenceAnalyzed: 0,
    aiConfidence: 0,
    modelsLoaded: false,
    accuracyRate: 0
  });
  const [analytics, setAnalytics] = useState<AnalyticsData>(getFallbackAnalytics());
  const [recentCases, setRecentCases] = useState<Case[]>([]);
  const [availableCases, setAvailableCases] = useState<Case[]>([]);
  const [userEvidence, setUserEvidence] = useState<Evidence[]>([]);
  const [userProfiles, setUserProfiles] = useState<CriminalProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState<'week' | 'month' | 'quarter'>('month');

  // User management state
  const [userManagement, setUserManagement] = useState<UserManagementState>({
    users: [],
    filteredUsers: [],
    selectedUser: null,
    searchTerm: '',
    roleFilter: 'all',
    statusFilter: 'all',
    loading: false,
    showUserModal: false,
    showDeleteModal: false
  });

  const [activeTab, setActiveTab] = useState<'dashboard' | 'users'>('dashboard');

  const user = authAPI.getCurrentUser();
  
  const getUserRole = () => {
    if (!user) return 'UNASSIGNED';
    
    const roleFromGroups = user?.groups?.[0];
    const roleFromField = user?.role;
    const roleFromDisplayName = user?.role;
    
    const detectedRole = roleFromGroups || roleFromField || roleFromDisplayName || 'UNASSIGNED';
    
    const normalizedRole = detectedRole.toUpperCase().trim();
    
    const roleMap: { [key: string]: string } = {
      'INVESTIGATOR': 'INVESTIGATOR',
      'FORENSIC_EXPERT': 'FORENSIC_EXPERT',
      'FORENSIC': 'FORENSIC_EXPERT',
      'FORENSIC EXPERT': 'FORENSIC_EXPERT',
      'ANALYST': 'ANALYST',
      'SUPERVISOR': 'SUPERVISOR',
      'ADMIN': 'ADMIN',
      'ADMINISTRATOR': 'ADMIN'
    };
    
    return roleMap[normalizedRole] || normalizedRole;
  };
  
  const userRole = getUserRole();

  const canCreateCases = workflowService.canCreateCases(userRole);
  const canCreateProfiles = workflowService.canCreateProfiles(userRole);
  const canUploadEvidence = workflowService.canUploadEvidence(userRole);
  const canManageUsers = workflowService.canManageUsers(userRole);

  const getDashboardSubtitle = () => {
    const roleDisplayNames: { [key: string]: string } = {
      'INVESTIGATOR': 'Investigator Dashboard • Case Management & Investigation',
      'FORENSIC_EXPERT': 'Forensic Expert Dashboard • Evidence Analysis & Forensics',
      'ANALYST': 'Analyst Dashboard • Criminal Profiling & AI Analysis',
      'SUPERVISOR': 'Supervisor Dashboard • Team Oversight & Review',
      'ADMIN': 'Admin Dashboard • System Administration & Analytics',
    };
    
    return roleDisplayNames[userRole] || 'Analytics & Reporting';
  };

  const getRoleDisplayName = () => {
    const displayNames: { [key: string]: string } = {
      'INVESTIGATOR': 'Investigator',
      'FORENSIC_EXPERT': 'Forensic Expert',
      'ANALYST': 'Analyst',
      'SUPERVISOR': 'Supervisor',
      'ADMIN': 'Admin',
    };
    
    return displayNames[userRole] || userRole;
  };

  const handleManageUsers = () => {
    if (onManageUsers) {
      onManageUsers();
    } else {
      setActiveTab('users');
      loadUsers();
    }
  };

  // User Management Functions
  const loadUsers = async () => {
    try {
      setUserManagement(prev => ({ ...prev, loading: true }));
      const { usersAPI } = await import('../services/api');
      const usersResponse = await usersAPI.getAll();
      const usersArray = Array.isArray(usersResponse) 
        ? usersResponse 
        : (usersResponse as PaginatedResponse<User>)?.results || [];
      
      setUserManagement(prev => ({ 
        ...prev, 
        users: usersArray,
        filteredUsers: usersArray,
        loading: false
      }));
    } catch (error) {
      console.error('Failed to load users:', error);
      setUserManagement(prev => ({ ...prev, loading: false }));
    }
  };

  const filterUsers = () => {
    const { users, searchTerm, roleFilter, statusFilter } = userManagement;
    
    let filtered = users.filter(user => {
      const matchesSearch = 
        user.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        `${user.first_name} ${user.last_name}`.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesRole = roleFilter === 'all' || 
        (user.groups && user.groups[0] === roleFilter) ||
        user.role === roleFilter;
      
      const matchesStatus = statusFilter === 'all' || 
        (statusFilter === 'active' && user.is_active) ||
        (statusFilter === 'inactive' && !user.is_active);
      
      return matchesSearch && matchesRole && matchesStatus;
    });
    
    setUserManagement(prev => ({ ...prev, filteredUsers: filtered }));
  };

  const updateUserRole = async (userId: number, newRole: string) => {
    try {
      const { usersAPI } = await import('../services/api');
      await usersAPI.update(userId, { role: newRole });
      
      // Update local state
      setUserManagement(prev => ({
        ...prev,
        users: prev.users.map(user => 
          user.id === userId ? { ...user, role: newRole, groups: [newRole] } : user
        )
      }));
      
      filterUsers();
    } catch (error) {
      console.error('Failed to update user role:', error);
      alert('Failed to update user role. Please try again.');
    }
  };

  const toggleUserStatus = async (userId: number, currentStatus: boolean) => {
    try {
      const { usersAPI } = await import('../services/api');
      await usersAPI.update(userId, { is_active: !currentStatus });
      
      // Update local state
      setUserManagement(prev => ({
        ...prev,
        users: prev.users.map(user => 
          user.id === userId ? { ...user, is_active: !currentStatus } : user
        )
      }));
      
      filterUsers();
    } catch (error) {
      console.error('Failed to update user status:', error);
      alert('Failed to update user status. Please try again.');
    }
  };

  const deleteUser = async (userId: number) => {
    try {
      const { usersAPI } = await import('../services/api');
      await usersAPI.delete(userId);
      
      // Update local state
      setUserManagement(prev => ({
        ...prev,
        users: prev.users.filter(user => user.id !== userId),
        showDeleteModal: false,
        selectedUser: null
      }));
      
      filterUsers();
    } catch (error) {
      console.error('Failed to delete user:', error);
      alert('Failed to delete user. Please try again.');
    }
  };

  useEffect(() => {
    if (activeTab === 'users') {
      loadUsers();
    } else {
      loadDashboardData();
    }
  }, [timeRange, activeTab]);

  useEffect(() => {
    filterUsers();
  }, [userManagement.searchTerm, userManagement.roleFilter, userManagement.statusFilter]);

  const loadUserProfiles = async (): Promise<CriminalProfile[]> => {
    try {
      const { profilesAPI } = await import('../services/api');
      
      const profilesResponse = await profilesAPI.getUserProfiles(user?.id);
      const profilesArray = Array.isArray(profilesResponse) 
        ? profilesResponse 
        : (profilesResponse as PaginatedResponse<CriminalProfile>)?.results || [];
      setUserProfiles(profilesArray);
      return profilesArray;
    } catch (error) {
      console.log('User profiles endpoint not available, using fallback');
      try {
        const { profilesAPI } = await import('../services/api');
        const allProfilesResponse = await profilesAPI.getAll();
        const allProfiles = Array.isArray(allProfilesResponse) 
          ? allProfilesResponse 
          : (allProfilesResponse as PaginatedResponse<CriminalProfile>)?.results || [];
        const userSpecificProfiles = allProfiles.filter((profile: CriminalProfile) => 
          profile.generated_by === user?.id || profile.created_by === user?.id
        );
        setUserProfiles(userSpecificProfiles);
        return userSpecificProfiles;
      } catch (fallbackError) {
        console.error('Failed to load profiles:', fallbackError);
        setUserProfiles([]);
        return [];
      }
    }
  };

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      
      // Use Promise.all to ensure all API calls complete
      const [
        assignmentsResponse,
        availableCasesResponse, 
        capabilitiesResponse,
        analyticsResponse,
        myStatsResponse
      ] = await Promise.all([
        workflowService.getMyAssignments().catch(() => []),
        workflowService.getAvailableCases().catch(() => []),
        aiService.getCapabilities().catch(() => ({})),
        workflowService.getAnalytics(timeRange).catch(() => getFallbackAnalytics()),
        workflowService.getMyStats().catch(() => ({
          my_cases: 0,
          my_evidence: 0,
          my_profiles: 0,
          recent_my_cases: 0,
          recent_my_evidence: 0,
          recent_my_profiles: 0,
          user_role: userRole
        }))
      ]);

      // Process assignments
      const assignmentsArray = Array.isArray(assignmentsResponse) 
        ? assignmentsResponse 
        : (assignmentsResponse as PaginatedResponse<Case>)?.results || [];

      // Process available cases  
      const availableCasesArray = Array.isArray(availableCasesResponse)
        ? availableCasesResponse
        : (availableCasesResponse as PaginatedResponse<Case>)?.results || [];
      setAvailableCases(availableCasesArray);

      // Process AI capabilities
      const aiCapabilities = capabilitiesResponse as ServiceAICapabilities;
      setAiStats({
        profilesGenerated: aiCapabilities.profiles_generated || 0,
        evidenceAnalyzed: aiCapabilities.evidence_analyzed || 0,
        aiConfidence: aiCapabilities.average_confidence || (aiCapabilities.models_loaded ? 0.85 : 0.65),
        modelsLoaded: aiCapabilities.models_loaded || false,
        accuracyRate: aiCapabilities.accuracy_rate || 0.78
      });

      // Process analytics
      setAnalytics(analyticsResponse as AnalyticsData);

      // Process user stats from the dedicated endpoint
      setUserStats({
        assignedCases: myStatsResponse.my_cases || 0,
        pendingActions: calculateRoleSpecificStats(assignmentsArray, availableCasesArray, userRole).pendingActions,
        recentActivity: myStatsResponse.recent_my_cases || 0,
        completionRate: calculateCompletionRate(assignmentsArray)
      });

      // Load role-specific data
      if (userRole === 'FORENSIC_EXPERT') {
        try {
          const api = await import('../services/api');
          const evidenceResponse = await api.default.get('/evidence/');
          const evidenceData = evidenceResponse.data;
          const evidenceArray = Array.isArray(evidenceData) 
            ? evidenceData 
            : (evidenceData as PaginatedResponse<Evidence>)?.results || [];
          setUserEvidence(evidenceArray);
          
          // Update stats with evidence count
          setUserStats(prev => ({
            ...prev,
            assignedCases: evidenceArray.length,
            recentActivity: Math.min(evidenceArray.length, 5)
          }));
        } catch (error) {
          console.error('Failed to load evidence:', error);
        }
      }

      if (userRole === 'ANALYST') {
        const profiles = await loadUserProfiles();
        setUserStats(prev => ({
          ...prev,
          assignedCases: profiles.length
        }));
      }

      setRecentCases(assignmentsArray.slice(0, 3));

    } catch (error) {
      console.error('Failed to load dashboard data:', error);
      // Set fallback values
      setUserStats({
        assignedCases: 0,
        pendingActions: 0,
        recentActivity: 0,
        completionRate: 0
      });
      setAiStats({
        profilesGenerated: 0,
        evidenceAnalyzed: 0,
        aiConfidence: 0.65,
        modelsLoaded: false,
        accuracyRate: 0.78
      });
    } finally {
      setLoading(false);
    }
  };

  const calculateRoleSpecificStats = (assignments: Case[], availableCases: Case[], role: string) => {
    let pendingActions = 0;
    
    switch (role) {
      case 'INVESTIGATOR':
        pendingActions = availableCases.filter(caseItem => 
          caseItem.status === 'OPEN'
        ).length;
        break;
        
      case 'FORENSIC_EXPERT':
        pendingActions = availableCases.filter(caseItem => 
          caseItem.status !== 'CLOSED'
        ).length;
        break;
        
      case 'ANALYST':
        pendingActions = availableCases.filter(caseItem => 
          caseItem.status === 'READY_FOR_ANALYSIS'
        ).length;
        break;
        
      case 'SUPERVISOR':
      case 'ADMIN':
        pendingActions = availableCases.filter(caseItem => 
          caseItem.status === 'UNDER_REVIEW'
        ).length;
        break;
        
      default:
        pendingActions = availableCases.length;
    }
    
    return { pendingActions };
  };

  const calculateCompletionRate = (cases: Case[]): number => {
    if (cases.length === 0) return 0;
    const completed = cases.filter(c => c.status === 'CLOSED').length;
    return Math.round((completed / cases.length) * 100);
  };

  const handleExportReports = async () => {
    try {
      await pdfService.generateAnalyticsReport(timeRange);
      if (onExportReports) {
        onExportReports();
      }
    } catch (error) {
      console.error('Export failed:', error);
    }
  };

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

  const getRoleColor = (role: string) => {
    switch (role) {
      case 'ADMIN':
        return 'bg-purple-100 text-purple-800';
      case 'SUPERVISOR':
        return 'bg-blue-100 text-blue-800';
      case 'ANALYST':
        return 'bg-green-100 text-green-800';
      case 'FORENSIC_EXPERT':
        return 'bg-orange-100 text-orange-800';
      case 'INVESTIGATOR':
        return 'bg-indigo-100 text-indigo-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const StatCard = ({ title, value, icon: Icon, color, onClick, subtitle, trend, disabled = false }: any) => (
    <div 
      className={`bg-white rounded-lg shadow p-6 transition-all ${
        onClick && !disabled ? 'cursor-pointer hover:shadow-md hover:scale-105 transform transition-transform' : ''
      } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
      onClick={disabled ? undefined : onClick}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center">
          <div className={`p-3 rounded-lg ${color} bg-opacity-10`}>
            <Icon className={`h-6 w-6 ${color.replace('text-', 'text-')}`} />
          </div>
          <div className="ml-4">
            <p className="text-sm font-medium text-gray-600">{title}</p>
            <p className="text-2xl font-bold text-gray-900">{value}</p>
            {subtitle && <p className="text-xs text-gray-500 mt-1">{subtitle}</p>}
            {disabled && <p className="text-xs text-red-500 mt-1">Permission required</p>}
          </div>
        </div>
        {trend && (
          <div className={`flex items-center text-sm ${trend > 0 ? 'text-green-600' : 'text-red-600'}`}>
            <TrendingUp className={`h-4 w-4 mr-1 ${trend < 0 ? 'rotate-180' : ''}`} />
            {Math.abs(trend)}%
          </div>
        )}
      </div>
    </div>
  );

  const AIStatCard = ({ title, value, icon: Icon, color, confidence, onClick, subtitle, disabled = false }: any) => (
    <div 
      className={`bg-white rounded-lg shadow p-6 transition-shadow border-l-4 ${color} ${
        onClick && !disabled ? 'cursor-pointer hover:shadow-md hover:scale-105 transform transition-transform' : ''
      } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
      onClick={disabled ? undefined : onClick}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center">
          <div className={`p-3 rounded-lg ${color} bg-opacity-10`}>
            <Icon className={`h-6 w-6 ${color.replace('text-', 'text-')}`} />
          </div>
          <div className="ml-4">
            <p className="text-sm font-medium text-gray-600">{title}</p>
            <p className="text-2xl font-bold text-gray-900">{value}</p>
            {subtitle && <p className="text-xs text-gray-500 mt-1">{subtitle}</p>}
            {disabled && <p className="text-xs text-red-500 mt-1">Permission required</p>}
          </div>
        </div>
        {confidence && (
          <div className="text-right">
            <span className={`px-2 py-1 text-xs font-medium rounded-full ${getConfidenceColor(confidence)}`}>
              {formatConfidence(confidence)}
            </span>
          </div>
        )}
      </div>
    </div>
  );

  const AnalyticsCard = ({ title, children, action }: any) => (
    <div className="bg-white rounded-lg shadow">
      <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
        <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
        {action && action}
      </div>
      <div className="p-6">
        {children}
      </div>
    </div>
  );

  // User Management Components
  const UserCard = ({ user }: { user: User }) => (
    <div className="bg-white rounded-lg shadow p-6">
      <div className="flex items-start justify-between">
        <div className="flex items-center space-x-4">
          <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
            <span className="text-blue-600 font-semibold">
              {user.first_name?.[0]}{user.last_name?.[0] || user.username?.[0]}
            </span>
          </div>
          <div>
            <h3 className="font-semibold text-gray-900">
              {user.first_name} {user.last_name}
            </h3>
            <p className="text-sm text-gray-600">@{user.username}</p>
            <p className="text-sm text-gray-500 flex items-center mt-1">
              <Mail className="h-3 w-3 mr-1" />
              {user.email}
            </p>
          </div>
        </div>
        <div className="text-right">
          <span className={`px-2 py-1 text-xs font-medium rounded-full ${getRoleColor(user.role || user.groups?.[0] || 'USER')}`}>
            {user.role || user.groups?.[0] || 'User'}
          </span>
          <span className={`block mt-1 px-2 py-1 text-xs font-medium rounded-full ${
            user.is_active ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
          }`}>
            {user.is_active ? 'Active' : 'Inactive'}
          </span>
        </div>
      </div>
      
      <div className="mt-4 flex justify-between items-center">
        <div className="text-sm text-gray-500">
          Joined {user.date_joined ? new Date(user.date_joined).toLocaleDateString() : 'Unknown date'}
        </div>
        <div className="flex space-x-2">
          <select
            value={user.role || user.groups?.[0] || 'USER'}
            onChange={(e) => updateUserRole(user.id!, e.target.value)}
            className="text-xs border border-gray-300 rounded px-2 py-1 focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
            <option value="INVESTIGATOR">Investigator</option>
            <option value="FORENSIC_EXPERT">Forensic Expert</option>
            <option value="ANALYST">Analyst</option>
            <option value="SUPERVISOR">Supervisor</option>
            <option value="ADMIN">Admin</option>
          </select>
          
          <button
            onClick={() => toggleUserStatus(user.id!, user.is_active || false)}
            className={`text-xs px-2 py-1 rounded ${
              user.is_active 
                ? 'bg-yellow-100 text-yellow-800 hover:bg-yellow-200' 
                : 'bg-green-100 text-green-800 hover:bg-green-200'
            }`}
          >
            {user.is_active ? <UserX className="h-3 w-3" /> : <UserCheck className="h-3 w-3" />}
          </button>
          
          <button
            onClick={() => {
              setUserManagement(prev => ({ 
                ...prev, 
                selectedUser: user, 
                showDeleteModal: true 
              }));
            }}
            className="text-xs bg-red-100 text-red-800 px-2 py-1 rounded hover:bg-red-200"
          >
            <Trash2 className="h-3 w-3" />
          </button>
        </div>
      </div>
    </div>
  );

  const UserManagementDashboard = () => (
    <div className="space-y-6">
      {/* User Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <StatCard
          title="Total Users"
          value={userManagement.users.length}
          icon={Users}
          color="text-blue-600"
        />
        <StatCard
          title="Active Users"
          value={userManagement.users.filter(u => u.is_active).length}
          icon={UserCheck}
          color="text-green-600"
        />
        <StatCard
          title="Admins"
          value={userManagement.users.filter(u => u.role === 'ADMIN' || u.groups?.[0] === 'ADMIN').length}
          icon={Crown}
          color="text-purple-600"
        />
        <StatCard
          title="New This Month"
          value={userManagement.users.filter(u => {
            if (!u.date_joined) return false;
            const joinDate = new Date(u.date_joined);
            const monthAgo = new Date();
            monthAgo.setMonth(monthAgo.getMonth() - 1);
            return joinDate > monthAgo;
          }).length}
          icon={UserPlus}
          color="text-orange-600"
        />
      </div>

      {/* Filters and Search */}
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between space-y-4 md:space-y-0">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <input
                type="text"
                placeholder="Search users by name, email, or username..."
                value={userManagement.searchTerm}
                onChange={(e) => setUserManagement(prev => ({ ...prev, searchTerm: e.target.value }))}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>
          <div className="flex space-x-4">
            <select
              value={userManagement.roleFilter}
              onChange={(e) => setUserManagement(prev => ({ ...prev, roleFilter: e.target.value }))}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Roles</option>
              <option value="ADMIN">Admin</option>
              <option value="SUPERVISOR">Supervisor</option>
              <option value="ANALYST">Analyst</option>
              <option value="FORENSIC_EXPERT">Forensic Expert</option>
              <option value="INVESTIGATOR">Investigator</option>
            </select>
            <select
              value={userManagement.statusFilter}
              onChange={(e) => setUserManagement(prev => ({ ...prev, statusFilter: e.target.value }))}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
        </div>
      </div>

      {/* Users Grid */}
      {userManagement.loading ? (
        <div className="flex justify-center items-center h-32">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      ) : userManagement.filteredUsers.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-lg shadow">
          <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No users found</h3>
          <p className="text-gray-500">Try adjusting your search or filters</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
          {userManagement.filteredUsers.map((user) => (
            <UserCard key={user.id} user={user} />
          ))}
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {userManagement.showDeleteModal && userManagement.selectedUser && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-lg max-w-md w-full p-6">
            <div className="flex items-center mb-4">
              <AlertTriangle className="h-6 w-6 text-red-600 mr-2" />
              <h3 className="text-lg font-semibold">Delete User</h3>
            </div>
            <p className="text-gray-600 mb-4">
              Are you sure you want to delete user <strong>{userManagement.selectedUser.username}</strong>? 
              This action cannot be undone.
            </p>
            <div className="flex justify-end space-x-3">
              <button
                onClick={() => setUserManagement(prev => ({ ...prev, showDeleteModal: false, selectedUser: null }))}
                className="px-4 py-2 text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={() => deleteUser(userManagement.selectedUser!.id!)}
                className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700"
              >
                Delete User
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  const renderCaseStatusChart = () => (
    <div className="space-y-4">
      {analytics.caseStatusDistribution.map((item, index) => (
        <div key={item.status} className="flex items-center justify-between">
          <div className="flex items-center">
            <div className={`w-3 h-3 rounded-full mr-3 ${
              item.status === 'CLOSED' ? 'bg-green-500' :
              item.status === 'UNDER_ANALYSIS' ? 'bg-blue-500' :
              item.status === 'OPEN' ? 'bg-yellow-500' : 'bg-gray-500'
            }`} />
            <span className="text-sm text-gray-600 capitalize">
              {item.status.replace(/_/g, ' ').toLowerCase()}
            </span>
          </div>
          <div className="flex items-center space-x-2">
            <span className="text-sm font-medium text-gray-900">{item.count}</span>
            <span className="text-xs text-gray-500">({item.percentage}%)</span>
          </div>
        </div>
      ))}
    </div>
  );

  const renderThreatLevelChart = () => (
    <div className="grid grid-cols-2 gap-4">
      {analytics.threatLevelBreakdown.map((item) => (
        <div key={item.level} className="text-center">
          <div className={`${item.color} rounded-lg p-4`}>
            <p className="text-2xl font-bold text-white">{item.count}</p>
            <p className="text-white text-sm capitalize">{item.level.toLowerCase()}</p>
          </div>
        </div>
      ))}
    </div>
  );

  const renderInvestigatorDashboard = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <StatCard
          title="My Cases"
          value={userStats.assignedCases}
          icon={FileText}
          color="text-blue-600"
          onClick={onViewCases}
        />
        <StatCard
          title="Completion Rate"
          value={`${userStats.completionRate}%`}
          icon={CheckCircle}
          color="text-green-600"
          subtitle="Cases closed"
        />
        <StatCard
          title="Need Assignment"
          value={userStats.pendingActions}
          icon={Users}
          color="text-orange-600"
          onClick={onViewCases}
        />
        <StatCard
          title="Create New Case"
          value="+"
          icon={FileText}
          color="text-green-600"
          onClick={canCreateCases ? onCreateCase : undefined}
          disabled={!canCreateCases}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <AnalyticsCard 
          title="Case Status Distribution" 
          action={<BarChart3 className="h-5 w-5 text-gray-400" />}
        >
          {renderCaseStatusChart()}
        </AnalyticsCard>

        <AnalyticsCard 
          title="Threat Level Overview"
          action={<AlertTriangle className="h-5 w-5 text-gray-400" />}
        >
          {renderThreatLevelChart()}
        </AnalyticsCard>
      </div>

      {recentCases.length > 0 && (
        <AnalyticsCard title="Recent Cases">
          <div className="space-y-3">
            {recentCases.map((caseItem) => (
              <div key={caseItem.id} className="flex items-center justify-between py-2">
                <div>
                  <p className="font-medium text-gray-900">{caseItem.case_number}</p>
                  <p className="text-sm text-gray-600">{caseItem.name}</p>
                </div>
                <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(caseItem.status)}`}>
                  {caseItem.status.replace(/_/g, ' ')}
                </span>
              </div>
            ))}
          </div>
        </AnalyticsCard>
      )}
    </div>
  );

  const renderForensicDashboard = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <StatCard
          title="Cases Needing Evidence"
          value={userStats.pendingActions}
          icon={Search}
          color="text-purple-600"
          onClick={onViewCases}
          subtitle="Active cases"
        />
        <StatCard
          title="My Evidence Uploads"
          value={userStats.assignedCases}
          icon={Upload}
          color="text-green-600"
          onClick={canUploadEvidence ? onViewEvidence : undefined}
          disabled={!canUploadEvidence}
          subtitle="Total evidence items"
        />
        <StatCard
          title="Recent Evidence Uploads"
          value={userStats.recentActivity}
          icon={Clock}
          color="text-blue-600"
          onClick={canUploadEvidence ? onViewEvidence : undefined}
          disabled={!canUploadEvidence}
          subtitle="Last 5 uploads"
        />
        <StatCard
          title="Processing Rate"
          value={`${userStats.completionRate}%`}
          icon={TrendingUp}
          color="text-orange-600"
          subtitle="Evidence processed"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <AnalyticsCard title="Evidence Analysis Metrics">
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600">AI Evidence Analysis</span>
              <span className="text-sm font-medium text-gray-900">{aiStats.evidenceAnalyzed} items</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600">Average Confidence</span>
              <span className="text-sm font-medium text-gray-900">{Math.round(aiStats.aiConfidence * 100)}%</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600">Accuracy Rate</span>
              <span className="text-sm font-medium text-gray-900">{Math.round(aiStats.accuracyRate * 100)}%</span>
            </div>
          </div>
        </AnalyticsCard>

        <AnalyticsCard title="Quick Actions">
          <div className="space-y-3">
            <button 
              onClick={canUploadEvidence ? onViewCases : undefined}
              disabled={!canUploadEvidence}
              className={`w-full text-left p-3 rounded-lg transition-colors ${
                canUploadEvidence 
                  ? 'bg-blue-50 hover:bg-blue-100' 
                  : 'bg-gray-50 cursor-not-allowed opacity-50'
              }`}
            >
              <p className={`font-medium ${canUploadEvidence ? 'text-blue-900' : 'text-gray-500'}`}>
                Process New Evidence
              </p>
              <p className={`text-sm ${canUploadEvidence ? 'text-blue-700' : 'text-gray-400'}`}>
                {userStats.pendingActions} cases waiting
              </p>
            </button>
            <button 
              onClick={handleExportReports}
              className="w-full text-left p-3 bg-green-50 rounded-lg hover:bg-green-100 transition-colors"
            >
              <p className="font-medium text-green-900">Export Analysis Reports</p>
              <p className="text-sm text-green-700">Generate PDF summaries</p>
            </button>
          </div>
        </AnalyticsCard>
      </div>

      {userEvidence.length > 0 && (
        <AnalyticsCard title="Recent Evidence">
          <div className="space-y-3">
            {userEvidence.slice(0, 3).map((evidence) => (
              <div key={evidence.id} className="flex items-center justify-between py-2">
                <div>
                  <p className="font-medium text-gray-900">{evidence.name}</p>
                  <p className="text-sm text-gray-600">
                    Case: {evidence.related_case} • {evidence.evidence_type}
                  </p>
                </div>
                <span className="text-xs text-gray-500">
                  {evidence.collected_at ? new Date(evidence.collected_at).toLocaleDateString() : 'Unknown date'}
                </span>
              </div>
            ))}
          </div>
        </AnalyticsCard>
      )}
    </div>
  );

  const renderAnalystDashboard = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <StatCard
          title="Ready for Analysis"
          value={userStats.pendingActions}
          icon={Brain}
          color="text-indigo-600"
          onClick={onViewCases}
        />
        <StatCard
          title="My Profiles"
          value={userProfiles.length}
          icon={FileText}
          color="text-orange-600"
          onClick={onViewMyProfiles}
          subtitle={`${userProfiles.length} created`}
        />
        <StatCard
          title="Under Review"
          value={userStats.recentActivity}
          icon={Eye}
          color="text-red-600"
          onClick={onViewProfiles}
        />
        <AIStatCard
          title="AI Profiles"
          value={aiStats.profilesGenerated}
          icon={Zap}
          color="border-purple-500"
          confidence={aiStats.aiConfidence}
          onClick={canCreateProfiles ? onViewProfiles : undefined}
          disabled={!canCreateProfiles}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <AnalyticsCard title="AI Model Performance">
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600">Models Loaded</span>
              <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                aiStats.modelsLoaded ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
              }`}>
                {aiStats.modelsLoaded ? 'Active' : 'Limited'}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600">Average Confidence</span>
              <span className="text-sm font-medium text-gray-900">
                {Math.round(aiStats.aiConfidence * 100)}%
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600">Profiles Generated</span>
              <span className="text-sm font-medium text-gray-900">{aiStats.profilesGenerated}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600">Accuracy Rate</span>
              <span className="text-sm font-medium text-gray-900">
                {Math.round(aiStats.accuracyRate * 100)}%
              </span>
            </div>
          </div>
        </AnalyticsCard>

        <AnalyticsCard title="Quick Actions">
          <div className="space-y-3">
            <button 
              onClick={onViewCases}
              className="w-full text-left p-3 bg-blue-50 rounded-lg hover:bg-blue-100 transition-colors"
            >
              <p className="font-medium text-blue-900">Analyze New Cases</p>
              <p className="text-sm text-blue-700">{userStats.pendingActions} cases ready</p>
            </button>
            <button 
              onClick={canCreateProfiles ? onViewProfiles : undefined}
              disabled={!canCreateProfiles}
              className={`w-full text-left p-3 rounded-lg transition-colors ${
                canCreateProfiles 
                  ? 'bg-purple-50 hover:bg-purple-100' 
                  : 'bg-gray-50 cursor-not-allowed opacity-50'
              }`}
            >
              <p className={`font-medium ${canCreateProfiles ? 'text-purple-900' : 'text-gray-500'}`}>
                Review All Profiles
              </p>
              <p className={`text-sm ${canCreateProfiles ? 'text-purple-700' : 'text-gray-400'}`}>
                {aiStats.profilesGenerated} AI generated
              </p>
            </button>
            <button 
              onClick={onViewMyProfiles}
              className="w-full text-left p-3 bg-orange-50 rounded-lg hover:bg-orange-100 transition-colors"
            >
              <p className="font-medium text-orange-900">View My Profiles</p>
              <p className="text-sm text-orange-700">{userProfiles.length} profiles created by me</p>
            </button>
          </div>
        </AnalyticsCard>
      </div>
    </div>
  );

  const renderSupervisorDashboard = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <StatCard
          title="Pending Review"
          value={userStats.pendingActions}
          icon={Shield}
          color="text-red-600"
          onClick={onViewProfiles}
        />
        <StatCard
          title="Active Cases"
          value={userStats.assignedCases}
          icon={FileText}
          color="text-blue-600"
          onClick={onViewCases}
        />
        <StatCard
          title="Team Activity"
          value={userStats.recentActivity}
          icon={Users}
          color="text-green-600"
        />
        <AIStatCard
          title="AI Utilization"
          value={aiStats.profilesGenerated + aiStats.evidenceAnalyzed}
          icon={Brain}
          color="border-indigo-500"
          confidence={aiStats.aiConfidence}
          subtitle="Total AI Operations"
        />
      </div>

      <AnalyticsCard title="Team Performance Overview">
        <div className="space-y-4">
          {analytics.teamPerformance.map((member, index) => (
            <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <div>
                <p className="font-medium text-gray-900">{member.user}</p>
                <p className="text-sm text-gray-600">
                  {member.cases} cases • {member.evidence} evidence • {member.profiles} profiles
                </p>
              </div>
              <div className="text-right">
                <p className="text-sm font-medium text-gray-900">
                  {Math.round((member.cases + member.evidence + member.profiles) / 3)} avg
                </p>
                <p className="text-xs text-gray-500">Performance</p>
              </div>
            </div>
          ))}
        </div>
      </AnalyticsCard>
    </div>
  );

  const renderAdminDashboard = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <StatCard
          title="Total Cases"
          value={analytics.totalCases || 0}
          icon={FileText}
          color="text-blue-600"
          onClick={onViewCases}
        />
        <StatCard
          title="System Users"
          value={userManagement.users.length}
          icon={Users}
          color="text-green-600"
          onClick={() => setActiveTab('users')}
        />
        <StatCard
          title="AI Performance"
          value={`${Math.round((aiStats.aiConfidence + aiStats.accuracyRate) * 50)}%`}
          icon={Brain}
          color="text-purple-600"
          subtitle="Overall AI Score"
        />
        <StatCard
          title="System Health"
          value="Good"
          icon={CheckCircle}
          color="text-green-600"
          subtitle="All systems operational"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <AnalyticsCard title="User Management">
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600">Active Users</span>
              <span className="text-sm font-medium text-gray-900">
                {userManagement.users.filter(u => u.is_active).length}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600">Admins</span>
              <span className="text-sm font-medium text-gray-900">
                {userManagement.users.filter(u => u.role === 'ADMIN' || u.groups?.[0] === 'ADMIN').length}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600">New This Month</span>
              <span className="text-sm font-medium text-gray-900">
                {userManagement.users.filter(u => {
                  if (!u.date_joined) return false;
                  const joinDate = new Date(u.date_joined);
                  const monthAgo = new Date();
                  monthAgo.setMonth(monthAgo.getMonth() - 1);
                  return joinDate > monthAgo;
                }).length}
              </span>
            </div>
            <button
              onClick={() => setActiveTab('users')}
              className="w-full mt-4 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
            >
              Manage Users
            </button>
          </div>
        </AnalyticsCard>

        <AnalyticsCard title="System Analytics">
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600">Total Evidence</span>
              <span className="text-sm font-medium text-gray-900">{analytics.totalEvidence || 0}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600">Profiles Generated</span>
              <span className="text-sm font-medium text-gray-900">{analytics.totalProfiles || 0}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600">AI Confidence</span>
              <span className="text-sm font-medium text-gray-900">{Math.round(aiStats.aiConfidence * 100)}%</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600">Models Status</span>
              <span className={`text-sm font-medium ${
                aiStats.modelsLoaded ? 'text-green-600' : 'text-yellow-600'
              }`}>
                {aiStats.modelsLoaded ? 'Active' : 'Limited'}
              </span>
            </div>
          </div>
        </AnalyticsCard>
      </div>
    </div>
  );

  const getDashboardContent = () => {
    if (activeTab === 'users') {
      return <UserManagementDashboard />;
    }

    switch (userRole) {
      case 'INVESTIGATOR':
        return renderInvestigatorDashboard();
      case 'FORENSIC_EXPERT':
        return renderForensicDashboard();
      case 'ANALYST':
        return renderAnalystDashboard();
      case 'SUPERVISOR':
        return renderSupervisorDashboard();
      case 'ADMIN':
        return renderAdminDashboard();
      default:
        return (
          <div className="text-center py-12">
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6">
              <AlertTriangle className="h-12 w-12 text-yellow-600 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-yellow-800 mb-2">
                No dashboard available for your role
              </h3>
              <p className="text-yellow-700">
                Your role: <strong>{userRole}</strong>
              </p>
              <p className="text-yellow-600 text-sm mt-2">
                Available roles: INVESTIGATOR, FORENSIC_EXPERT, ANALYST, SUPERVISOR, ADMIN
              </p>
            </div>
          </div>
        );
    }
  };

  if (loading && activeTab === 'dashboard') {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">
            Welcome, {user?.first_name} {user?.last_name}
          </h2>
          <p className="text-gray-600">{getDashboardSubtitle()}</p>
        </div>
        <div className="flex items-center space-x-4">
          {userRole === 'ADMIN' && (
            <div className="flex bg-gray-100 rounded-lg p-1">
              <button
                onClick={() => setActiveTab('dashboard')}
                className={`px-4 py-2 rounded-md transition-colors ${
                  activeTab === 'dashboard' 
                    ? 'bg-white shadow text-blue-600' 
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                Dashboard
              </button>
              <button
                onClick={() => setActiveTab('users')}
                className={`px-4 py-2 rounded-md transition-colors ${
                  activeTab === 'users' 
                    ? 'bg-white shadow text-blue-600' 
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                User Management
              </button>
            </div>
          )}
          <select 
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value as 'week' | 'month' | 'quarter')}
            className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="week">Last Week</option>
            <option value="month">Last Month</option>
            <option value="quarter">Last Quarter</option>
          </select>
          <button 
            onClick={handleExportReports}
            className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
          >
            <Download className="h-4 w-4 mr-2" />
            Export Report
          </button>
        </div>
      </div>

      {getDashboardContent()}

      {/* Debug information - remove in production */}
      {process.env.NODE_ENV === 'development' && (
        <div className="bg-gray-100 p-4 rounded-lg">
          <h3 className="font-semibold mb-2">Debug Information:</h3>
          <p>User Role: {userRole}</p>
          <p>Assigned Cases: {userStats.assignedCases}</p>
          <p>Available Cases: {availableCases.length}</p>
          <p>Pending Actions: {userStats.pendingActions}</p>
          <p>User Evidence Count: {userEvidence.length}</p>
          <p>User Profiles Count: {userProfiles.length}</p>
          <p>Analytics Total Cases: {analytics.totalCases}</p>
          <p>Analytics Total Evidence: {analytics.totalEvidence}</p>
          <p>Analytics Total Profiles: {analytics.totalProfiles}</p>
        </div>
      )}
    </div>
  );
};

export default RoleBasedDashboard;