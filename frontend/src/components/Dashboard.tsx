import React, { useState, useEffect } from 'react';
import { BarChart3, Shield, FileText, User, LogOut } from 'lucide-react';
import { authAPI, casesAPI, evidenceAPI, profilesAPI } from '../services/api';
import CasesList from './CasesList';
import CaseForm from './CaseForm';
import { Case, Evidence, CriminalProfile, PaginatedResponse } from '../types';
import { User as AppUser } from '../types/user';
import EvidenceList from './EvidenceList';
import EvidenceForm from './EvidenceForm';
import ProfilesList from './ProfilesList';
import ProfileForm from './ProfileForm';
import UsersList from './UsersList';
import UserForm from './UserForm';
import RoleBasedDashboard from './RoleBasedDashboard';

interface DashboardProps {
  onLogout: () => void;
}

const Dashboard: React.FC<DashboardProps> = ({ onLogout }) => {
  const [activeView, setActiveView] = useState<'dashboard' | 'cases' | 'evidence' | 'profiles' | 'users'>('dashboard');
  const [showCaseForm, setShowCaseForm] = useState(false);
  const [showEvidenceForm, setShowEvidenceForm] = useState(false);
  const [showProfileForm, setShowProfileForm] = useState(false);
  const [showUserForm, setShowUserForm] = useState(false);

  const [editingCase, setEditingCase] = useState<Case | undefined>();
  const [editingProfile, setEditingProfile] = useState<CriminalProfile | undefined>();
  const [editingUser, setEditingUser] = useState<AppUser | undefined>();

  const [selectedCaseId, setSelectedCaseId] = useState<number | undefined>();
  const [showCaseDetail, setShowCaseDetail] = useState(false);
  const [casesUpdated, setCasesUpdated] = useState(0);
  const [evidences, setEvidences] = useState<Evidence[]>([]);

  const [user, setUser] = useState<AppUser | null>(null);
  const [stats, setStats] = useState({
    totalCases: 0,
    activeInvestigations: 0,
    totalEvidence: 0,
    profilesGenerated: 0,
    aiAccuracy: 98.7,
  });
  const [loadingStats, setLoadingStats] = useState(true);

  // Add refreshTrigger state (around line 30)
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  // Load current user
  useEffect(() => {
    const currentUser = authAPI.getCurrentUser();
    setUser(currentUser);
  }, []);

  // Role normalization function - FIXED: Updated for 3-role system
  const getNormalizedRole = (user: AppUser | null): string => {
    if (!user) return 'Unassigned';
    
    const roleFromGroups = user?.groups?.[0];
    const roleFromField = user?.role;
    
    const detectedRole = roleFromGroups || roleFromField || 'Unassigned';
    
    // Normalize role name for consistent matching
    const normalizedRole = detectedRole.toLowerCase().trim();
    
    const roleMap: { [key: string]: string } = {
      'investigator': 'Investigator',
      'analyst': 'Analyst',
      'admin': 'Admin',
      'administrator': 'Admin'
    };
    
    return roleMap[normalizedRole] || detectedRole;
  };

  const userRole = getNormalizedRole(user);

  // Fetch all stats
  useEffect(() => {
    const fetchStats = async () => {
      setLoadingStats(true);
      try {
        const casesData = await casesAPI.getAll();
        const evidenceData = await evidenceAPI.getAll();
        
        // Get current user's profiles only
        let userProfiles: CriminalProfile[] = [];
        try {
          const profilesData = await profilesAPI.getUserProfiles(user?.id);
          userProfiles = Array.isArray(profilesData) 
            ? profilesData 
            : (profilesData as PaginatedResponse<CriminalProfile>)?.results || [];
        } catch (err) {
          console.log('User profiles endpoint not available, using fallback');
          // Fallback: filter all profiles by current user
          const allProfilesData = await profilesAPI.getAll();
          const allProfiles = Array.isArray(allProfilesData) 
            ? allProfilesData 
            : (allProfilesData as PaginatedResponse<CriminalProfile>)?.results || [];
          userProfiles = allProfiles.filter((p: CriminalProfile) => 
            p.generated_by === user?.id || p.created_by === user?.id
          );
        }

        // Handle paginated responses for other data
        const casesArray = (casesData as PaginatedResponse<Case>).results || casesData as Case[];
        const evidenceArray = (evidenceData as PaginatedResponse<Evidence>).results || evidenceData as Evidence[];

        const totalCases = Array.isArray(casesArray) ? casesArray.length : 0;
        const activeInvestigations = Array.isArray(casesArray) 
          ? casesArray.filter((c: Case) => c.status === 'OPEN').length 
          : 0;
        const profilesGenerated = userProfiles.length; // Now shows user's profiles only
        const totalEvidence = Array.isArray(evidenceArray) ? evidenceArray.length : 0;

        setStats({ 
          totalCases, 
          activeInvestigations, 
          profilesGenerated, 
          totalEvidence, 
          aiAccuracy: 98.7 
        });
      } catch (err) {
        console.error('Error fetching dashboard stats:', err);
      } finally {
        setLoadingStats(false);
      }
    };

    fetchStats();
  }, [casesUpdated, user, refreshTrigger]); // Added refreshTrigger to dependencies

  const handleLogout = () => {
    authAPI.logout();
    onLogout();
  };

  // --- Case Handlers ---
  const handleCreateCase = () => {
    const currentUser = authAPI.getCurrentUser();
    const normalizedRole = getNormalizedRole(currentUser);
    const canCreate = normalizedRole === 'Investigator' || normalizedRole === 'Admin';

    if (canCreate) {
      setEditingCase(undefined);
      setShowCaseForm(true);
    } else {
      alert('Only Investigators or Admins can create new cases.');
    }
  };

  const handleEditCase = (caseData: Case) => {
    const currentUser = authAPI.getCurrentUser();
    const normalizedRole = getNormalizedRole(currentUser);
    const canEdit = normalizedRole === 'Investigator' || normalizedRole === 'Admin';

    if (canEdit) {
      setEditingCase(caseData);
      setShowCaseForm(true);
    } else {
      alert('Only Investigators or Admins can edit cases.');
    }
  };

  // MODIFIED: Added refreshTrigger update
  const handleSaveCase = () => {
    setShowCaseForm(false);
    setEditingCase(undefined);
    setCasesUpdated((prev) => prev + 1);
    setRefreshTrigger(prev => prev + 1); // ADD THIS LINE
  };

  const handleViewCase = (caseId: number) => {
    setSelectedCaseId(caseId);
    setShowCaseDetail(true);
  };

  // --- Evidence Handlers ---
  const handleUploadEvidence = () => {
    const currentUser = authAPI.getCurrentUser();
    const normalizedRole = getNormalizedRole(currentUser);
    // FIXED: Updated to allow INVESTIGATOR role (replaces Forensic Expert)
    const canUpload = normalizedRole === 'Investigator' || 
                     normalizedRole === 'Admin' || 
                     normalizedRole === 'Analyst';

    if (canUpload) {
      setShowEvidenceForm(true);
    } else {
      alert('Only Investigators, Analysts, and Admins can upload evidence.');
    }
  };

  // MODIFIED: Added refreshTrigger update
  const handleSaveEvidence = (newEvidence?: Evidence) => {
    setShowEvidenceForm(false);
    if (newEvidence) setEvidences((prev) => [...prev, newEvidence]);
    setRefreshTrigger(prev => prev + 1); // ADD THIS LINE
  };

  // --- Profile Handlers ---
  const handleCreateProfile = () => {
    const currentUser = authAPI.getCurrentUser();
    const normalizedRole = getNormalizedRole(currentUser);
    const canCreate = normalizedRole === 'Analyst' || normalizedRole === 'Admin';

    if (canCreate) {
      setEditingProfile(undefined);
      setShowProfileForm(true);
    } else {
      alert('Only Analysts and Admins can create criminal profiles.');
    }
  };

  // MODIFIED: Added refreshTrigger update
  const handleSaveProfile = () => {
    setShowProfileForm(false);
    setEditingProfile(undefined);
    setRefreshTrigger(prev => prev + 1); // ADD THIS LINE
  };

  // ✅ ADDED: Handler for viewing user's profiles
  const handleViewMyProfiles = () => {
    setActiveView('profiles');
    // You could add additional logic here to filter profiles by user
    // For now, it just navigates to the profiles view
    console.log('Viewing my profiles - would filter by current user');
  };

  // --- User Handlers ---
  const handleCreateUser = () => {
    const currentUser = authAPI.getCurrentUser();
    const normalizedRole = getNormalizedRole(currentUser);
    
    if (normalizedRole === 'Admin') {
      setEditingUser(undefined);
      setShowUserForm(true);
    } else {
      alert('Only Admins can create new users.');
    }
  };

  const handleEditUser = (editUser: AppUser) => {
    const currentUser = authAPI.getCurrentUser();
    const normalizedRole = getNormalizedRole(currentUser);
    
    if (normalizedRole === 'Admin') {
      setEditingUser(editUser);
      setShowUserForm(true);
    } else {
      alert('Only Admins can edit users.');
    }
  };

  const handleSaveUser = () => {
    setShowUserForm(false);
    setEditingUser(undefined);
  };

  const renderStats = () => {
    const statsArray = [
      { label: 'Total Cases', value: stats.totalCases, icon: FileText, color: 'text-blue-600' },
      { label: 'Active Investigations', value: stats.activeInvestigations, icon: Shield, color: 'text-orange-600' },
      { label: 'Evidence Uploaded', value: stats.totalEvidence, icon: BarChart3, color: 'text-green-600' },
      { label: 'My Profiles', value: stats.profilesGenerated, icon: User, color: 'text-purple-600' },
    ];

    if (loadingStats) {
      return <div className="text-center text-gray-500 py-6">Loading stats...</div>;
    }

    return statsArray.map((stat, i) => {
      const Icon = stat.icon;
      return (
        <div key={i} className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className={`p-2 rounded-lg ${stat.color} bg-opacity-10`}>
              <Icon className="h-6 w-6" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">{stat.label}</p>
              <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
            </div>
          </div>
        </div>
      );
    });
  };

  const renderContent = () => {
    switch (activeView) {
      case 'cases':
        return (
          <CasesList
            onViewCase={handleViewCase}
            onCreateCase={handleCreateCase}
            onEditCase={handleEditCase}
            showDetailView={showCaseDetail}
            selectedCaseId={selectedCaseId}
            onBackToList={() => setShowCaseDetail(false)}
            casesUpdated={casesUpdated}
          />
        );
      case 'evidence':
        return (
          <EvidenceList
            evidences={evidences}
            onViewEvidence={(id) => console.log('View evidence:', id)}
            onUploadEvidence={handleUploadEvidence}
          />
        );
      case 'profiles':
        return (
          <ProfilesList
            onViewProfile={(id) => console.log('View profile:', id)}
            onCreateProfile={handleCreateProfile}
            onGenerateProfile={(id) => console.log('Generate profile for case:', id)}
          />
        );
      case 'users':
        return <UsersList onCreateUser={handleCreateUser} onEditUser={handleEditUser} />;
      default:
        return (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">{renderStats()}</div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {/* Case Management */}
              <div className="bg-white rounded-lg shadow p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Case Management</h3>
                <p className="text-gray-600 mb-4">Create and manage investigation cases</p>
                <button
                  onClick={() => setActiveView('cases')}
                  className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700"
                >
                  Manage Cases
                </button>
              </div>

              {/* Evidence Management */}
              <div className="bg-white rounded-lg shadow p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Evidence Analysis</h3>
                <p className="text-gray-600 mb-4">Upload and analyze digital evidence</p>
                <button
                  onClick={() => setActiveView('evidence')}
                  className="w-full bg-green-600 text-white py-2 px-4 rounded-md hover:bg-green-700"
                >
                  Manage Evidence
                </button>
              </div>

              {/* Profile Management */}
              <div className="bg-white rounded-lg shadow p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Criminal Profiling</h3>
                <p className="text-gray-600 mb-4">Generate AI-powered criminal profiles</p>
                <button
                  onClick={() => setActiveView('profiles')}
                  className="w-full bg-purple-600 text-white py-2 px-4 rounded-md hover:bg-purple-700"
                >
                  Manage Profiles
                </button>
              </div>

              {/* User Management - FIXED: Use normalized role check */}
              {userRole === 'Admin' && (
                <div className="bg-white rounded-lg shadow p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">User Management</h3>
                  <p className="text-gray-600 mb-4">Manage system users and permissions</p>
                  <button
                    onClick={() => setActiveView('users')}
                    className="w-full bg-gray-600 text-white py-2 px-4 rounded-md hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-gray-500"
                  >
                    Manage Users
                  </button>
                </div>
              )}
            </div>

            {/* Recent Activity Placeholder */}
            <div className="mt-8 bg-white rounded-lg shadow">
              <div className="px-6 py-4 border-b border-gray-200">
                <h3 className="text-lg font-semibold text-gray-900">Recent Activity</h3>
              </div>
              <div className="p-6 text-center text-gray-600">No recent activity yet</div>
            </div>
          </>
        );
    }
  };

  return (
    <div className="min-h-screen bg-gray-100">
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center space-x-4">
              <button
                onClick={() => setActiveView('dashboard')}
                className="text-2xl font-bold text-gray-900 hover:text-blue-600"
              >
                AI Cyber Profiling System
              </button>

              {activeView !== 'dashboard' && (
                <nav className="flex space-x-4">
                  <button
                    onClick={() => setActiveView('dashboard')}
                    className="text-gray-600 hover:text-gray-900 px-3 py-2 rounded-md text-sm font-medium"
                  >
                    ← Back to Dashboard
                  </button>
                </nav>
              )}
            </div>

            <div className="flex items-center space-x-4">
              {/* FIXED: Use normalized role for display */}
              <span className="px-3 py-1 bg-blue-100 text-blue-800 text-sm font-medium rounded-full">
                {userRole}
              </span>
              <button onClick={handleLogout} className="flex items-center text-gray-600 hover:text-gray-900">
                <LogOut className="h-5 w-5 mr-1" /> Logout
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeView === 'dashboard' ? (
          <RoleBasedDashboard
            onViewCases={() => setActiveView('cases')}
            onViewEvidence={() => setActiveView('evidence')}
            onViewProfiles={() => setActiveView('profiles')}
            onViewMyProfiles={handleViewMyProfiles} // ✅ ADDED: Missing prop
            onCreateCase={handleCreateCase}
            onExportReports={() => console.log('Export reports')}
            onManageUsers={() => setActiveView('users')}
            refreshTrigger={refreshTrigger} // ADD THIS PROP
          />
        ) : (
          renderContent()
        )}
      </main>

      {showCaseForm && (
        <CaseForm caseData={editingCase} onSave={handleSaveCase} onCancel={() => setShowCaseForm(false)} />
      )}
      {showEvidenceForm && <EvidenceForm onSave={handleSaveEvidence} onCancel={() => setShowEvidenceForm(false)} />}
      {showProfileForm && (
        <ProfileForm profileData={editingProfile} onSave={handleSaveProfile} onCancel={() => setShowProfileForm(false)} />
      )}
      {showUserForm && (
        <UserForm userData={editingUser} onSave={handleSaveUser} onCancel={() => setShowUserForm(false)} />
      )}
    </div>
  );
};

export default Dashboard;