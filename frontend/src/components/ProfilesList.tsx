import React, { useState, useEffect } from 'react';
import { Plus, Search, Filter, Eye, Trash2, Brain, AlertTriangle, User, Zap, Clock, BarChart3 } from 'lucide-react';
import { CriminalProfile, ProfileFilters, Case, PaginatedResponse } from '../types';
import { profilesAPI, casesAPI } from '../services/api';
import { authAPI } from '../services/api';

interface ProfilesListProps {
  onViewProfile: (profileId: number) => void;
  onCreateProfile: () => void;
  onGenerateProfile: (caseId: number) => void;
}

const ProfilesList: React.FC<ProfilesListProps> = ({ onViewProfile, onCreateProfile, onGenerateProfile }) => {
  const [profiles, setProfiles] = useState<CriminalProfile[]>([]);
  const [cases, setCases] = useState<Case[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');
  const [filters, setFilters] = useState<ProfileFilters>({});
  const [searchTerm, setSearchTerm] = useState<string>('');

  const currentUser = authAPI.getCurrentUser();

  useEffect(() => {
    loadProfiles();
    loadCases();
  }, [filters]);

  const loadProfiles = async () => {
    try {
      setIsLoading(true);
      const response = await profilesAPI.getAll();
      // FIXED: Handle both array and paginated responses
      const profilesArray = Array.isArray(response) 
        ? response 
        : (response as PaginatedResponse<CriminalProfile>)?.results || [];
      setProfiles(profilesArray);
    } catch (err: any) {
      setError('Failed to load profiles: ' + (err.response?.data?.detail || err.message));
    } finally {
      setIsLoading(false);
    }
  };

  const loadCases = async () => {
    try {
      const response = await casesAPI.getAll();
      // FIXED: Handle both array and paginated responses
      const casesArray = Array.isArray(response)
        ? response
        : (response as PaginatedResponse<Case>)?.results || [];
      setCases(casesArray);
    } catch (err: any) {
      console.error('Failed to load cases:', err);
    }
  };

  const handleDeleteProfile = async (profileId: number) => {
    if (!window.confirm('Are you sure you want to delete this profile? This action cannot be undone.')) {
      return;
    }

    try {
      await profilesAPI.delete(profileId);
      setProfiles(profiles.filter(p => p.id !== profileId));
    } catch (err: any) {
      setError('Failed to delete profile: ' + (err.response?.data?.detail || err.message));
    }
  };

  const handleGenerateAIProfile = async (profileId: number) => {
    try {
      const updatedProfile = await profilesAPI.generateProfile(profileId);
      setProfiles(profiles.map(p => p.id === profileId ? updatedProfile : p));
    } catch (err: any) {
      setError('Failed to generate AI profile: ' + (err.response?.data?.detail || err.message));
    }
  };

  const getThreatLevelIcon = (level: string) => {
    switch (level) {
      case 'LOW': return <div className="w-3 h-3 bg-green-500 rounded-full" />;
      case 'MEDIUM': return <div className="w-3 h-3 bg-yellow-500 rounded-full" />;
      case 'HIGH': return <div className="w-3 h-3 bg-orange-500 rounded-full" />;
      case 'CRITICAL': return <div className="w-3 h-3 bg-red-500 rounded-full" />;
      default: return <div className="w-3 h-3 bg-gray-500 rounded-full" />;
    }
  };

  const getThreatLevelColor = (level: string) => {
    switch (level) {
      case 'LOW': return 'bg-green-100 text-green-800';
      case 'MEDIUM': return 'bg-yellow-100 text-yellow-800';
      case 'HIGH': return 'bg-orange-100 text-orange-800';
      case 'CRITICAL': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getConfidenceColor = (score: number) => {
    if (score >= 0.8) return 'text-green-600';
    if (score >= 0.6) return 'text-yellow-600';
    return 'text-red-600';
  };

  const filteredProfiles = profiles.filter(profile => {
    const relatedCase = cases.find(c => c.id === profile.related_case);
    return (
      relatedCase?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      profile.known_aliases?.some(alias =>
        alias.toLowerCase().includes(searchTerm.toLowerCase())
      ) ||
      profile.primary_techniques?.some(tech =>
        tech.toLowerCase().includes(searchTerm.toLowerCase())
      )
    );
  });

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header and Actions */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Criminal Profiling</h2>
          <p className="text-sm text-gray-600">AI-powered criminal profile analysis and management</p>
        </div>
        
        <div className="flex space-x-3">
          <button
            onClick={onCreateProfile}
            className="flex items-center px-4 py-2 bg-purple-600 text-white rounded-md hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-purple-500"
          >
            <Plus className="h-5 w-5 mr-2" />
            New Profile
          </button>
        </div>
      </div>

      {/* Filters and Search */}
      <div className="bg-white p-4 rounded-lg shadow">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search profiles..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 pr-4 py-2 w-full border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
          
          <select
            value={filters.threat_level || ''}
            onChange={(e) => setFilters({ ...filters, threat_level: e.target.value || undefined })}
            className="px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">All Threat Levels</option>
            <option value="LOW">Low</option>
            <option value="MEDIUM">Medium</option>
            <option value="HIGH">High</option>
            <option value="CRITICAL">Critical</option>
          </select>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-md p-4">
          <div className="flex items-center">
            <div className="text-red-600 text-sm">{error}</div>
          </div>
        </div>
      )}

      {/* Profiles Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
        {filteredProfiles.map((profile) => (
          <div key={profile.id} className="bg-white rounded-lg shadow hover:shadow-md transition-shadow">
            <div className="p-6">
              {/* Header */}
              <div className="flex justify-between items-start mb-4">
                <div className="flex items-center space-x-2">
                  {getThreatLevelIcon(profile.threat_level)}
                  <span className={`px-2 py-1 text-xs font-medium rounded-full ${getThreatLevelColor(profile.threat_level)}`}>
                    {profile.threat_level}
                  </span>
                </div>
                <div className="flex space-x-2">
                  <button
                    onClick={() => profile.id && onViewProfile(profile.id)}
                    className="p-1 text-gray-400 hover:text-blue-600"
                    title="View Profile"
                  >
                    <Eye className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => profile.id && handleDeleteProfile(profile.id)}
                    className="p-1 text-gray-400 hover:text-red-600"
                    title="Delete Profile"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Case Info */}
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                {cases.find(c => c.id === profile.related_case)?.name || 'Unknown Case'}
              </h3>

              {/* Aliases */}
              {profile.known_aliases && profile.known_aliases.length > 0 && (
                <div className="mb-3">
                  <p className="text-sm text-gray-600 mb-1">Known Aliases:</p>
                  <div className="flex flex-wrap gap-1">
                    {profile.known_aliases.map((alias, index) => (
                      <span key={index} className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded">
                        {alias}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Techniques */}
              <div className="mb-3">
                <p className="text-sm text-gray-600 mb-1">Techniques:</p>
                <div className="flex flex-wrap gap-1">
                  {profile.primary_techniques?.slice(0, 3).map((tech, index) => (
                    <span key={index} className="px-2 py-1 bg-blue-100 text-blue-700 text-xs rounded">
                      {tech}
                    </span>
                  ))}
                  {profile.primary_techniques && profile.primary_techniques.length > 3 && (
                    <span className="px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded">
                      +{profile.primary_techniques.length - 3} more
                    </span>
                  )}
                </div>
              </div>

              {/* AI Analysis */}
              <div className="border-t pt-3 mt-3">
                <div className="flex items-center justify-between text-sm mb-2">
                  <span className="text-gray-600">AI Confidence:</span>
                  <span className={`font-medium ${getConfidenceColor(profile.ai_confidence || 0)}`}>
                    {((profile.ai_confidence || 0) * 100).toFixed(1)}%
                  </span>
                </div>
                
                <div className="flex items-center justify-between text-sm text-gray-600">
                  <span>Generated by {profile.generated_by_username || 'Unknown'}</span>
                  <span>{profile.generated_at ? new Date(profile.generated_at).toLocaleDateString() : 'Unknown date'}</span>
                </div>
              </div>

              {/* Generate AI Button */}
              <button
                onClick={() => profile.id && handleGenerateAIProfile(profile.id)}
                disabled={(profile.ai_confidence || 0) > 0}
                className="w-full mt-4 flex items-center justify-center px-4 py-2 bg-gradient-to-r from-purple-600 to-blue-600 text-white rounded-md hover:from-purple-700 hover:to-blue-700 focus:outline-none focus:ring-2 focus:ring-purple-500 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Brain className="h-4 w-4 mr-2" />
                {(profile.ai_confidence || 0) > 0 ? 'AI Analysis Complete' : 'Generate AI Analysis'}
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Empty State */}
      {filteredProfiles.length === 0 && !isLoading && (
        <div className="text-center py-12">
          <div className="text-gray-400 mb-4">
            <User className="h-12 w-12 mx-auto" />
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">No profiles found</h3>
          <p className="text-gray-600 mb-4">
            {searchTerm || filters.threat_level
              ? 'Try adjusting your search or filters' 
              : 'Get started by creating your first criminal profile'
            }
          </p>
          {!searchTerm && !filters.threat_level && (
            <button
              onClick={onCreateProfile}
              className="px-4 py-2 bg-purple-600 text-white rounded-md hover:bg-purple-700"
            >
              Create First Profile
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export default ProfilesList;