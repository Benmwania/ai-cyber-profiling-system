import React, { useState, useEffect } from 'react';
import { Plus, Search, Download, Trash2, Eye, FileText, Network, Bug, User, Archive } from 'lucide-react';
import { Evidence, EvidenceFilters, Case, PaginatedResponse } from '../types';
import { evidenceAPI, casesAPI, authAPI, workflowService } from '../services/api';

interface EvidenceListProps {
  evidences?: Evidence[]; // optional prop from parent
  onViewEvidence: (evidenceId: number) => void;
  onUploadEvidence: () => void;
}

const EvidenceList: React.FC<EvidenceListProps> = ({
  evidences = [], // default to empty array
  onViewEvidence,
  onUploadEvidence
}) => {
  const [localEvidence, setLocalEvidence] = useState<Evidence[]>(evidences);
  const [cases, setCases] = useState<Case[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');
  const [filters, setFilters] = useState<EvidenceFilters>({});
  const [searchTerm, setSearchTerm] = useState<string>('');

  const currentUser = authAPI.getCurrentUser();

  // Update localEvidence if parent prop changes
  useEffect(() => {
    setLocalEvidence(evidences);
  }, [evidences]);

  // Load evidence whenever filters change
  useEffect(() => {
    loadEvidence();
  }, [filters]);

  // Load user's cases on mount
  useEffect(() => {
    loadUserCases();
  }, []);

  // Helper function to handle API responses (both array and paginated)
  const handleApiResponse = <T,>(response: PaginatedResponse<T> | T[]): T[] => {
    if (Array.isArray(response)) {
      return response;
    }
    return (response as PaginatedResponse<T>)?.results || [];
  };

  // Load evidence restricted to user's cases
  const loadEvidence = async () => {
    try {
      setIsLoading(true);

      // Get user's available cases
      const availableCases = await workflowService.getAvailableCases();
      
      // Handle both array and paginated responses
      const casesArray = handleApiResponse(availableCases);
      
      const userCaseIds = casesArray.map((caseItem: Case) => caseItem.id).filter(Boolean) as number[];

      // Build query params
      let queryParams: any = { ...filters };
      if (userCaseIds.length > 0 && !filters.case_id) {
        // Restrict evidence to user's cases unless specific case is selected
        queryParams.case_id__in = userCaseIds.join(',');
      }

      // Fixed: Pass filters as a single object parameter
      const response = await evidenceAPI.getAll({ ...filters, ...queryParams });
      
      // Handle both array and paginated responses
      const evidenceArray = handleApiResponse(response);
      
      setLocalEvidence(evidenceArray);
    } catch (err: any) {
      setError('Failed to load evidence: ' + (err.response?.data?.detail || err.message));
    } finally {
      setIsLoading(false);
    }
  };

  // Load cases available to current user
  const loadUserCases = async () => {
    try {
      const availableCases = await workflowService.getAvailableCases();
      
      // Handle both array and paginated responses
      const casesArray = handleApiResponse(availableCases);
      
      setCases(casesArray);
    } catch (err: any) {
      console.error('Failed to load cases:', err);
    }
  };

  const handleDeleteEvidence = async (evidenceId: number) => {
    if (!window.confirm('Are you sure you want to delete this evidence? This action cannot be undone.')) return;
    try {
      await evidenceAPI.delete(evidenceId);
      setLocalEvidence(localEvidence.filter(e => e.id !== evidenceId));
    } catch (err: any) {
      setError('Failed to delete evidence: ' + (err.response?.data?.detail || err.message));
    }
  };

  const getEvidenceIcon = (type: string) => {
    switch (type) {
      case 'NETWORK': return <Network className="h-5 w-5 text-blue-600" />;
      case 'MALWARE': return <Bug className="h-5 w-5 text-red-600" />;
      case 'USERACTION': return <User className="h-5 w-5 text-green-600" />;
      default: return <Archive className="h-5 w-5 text-gray-600" />;
    }
  };

  const getEvidenceTypeLabel = (type: string) => {
    switch (type) {
      case 'NETWORK': return 'Network Logs';
      case 'MALWARE': return 'Malware Sample';
      case 'USERACTION': return 'User Actions';
      default: return 'Other Evidence';
    }
  };

  const filteredEvidence = (localEvidence || []).filter(item =>
    item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.case_name?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Evidence Management</h2>
          <p className="text-sm text-gray-600">Upload and manage digital evidence for investigations</p>
        </div>
        <button
          onClick={onUploadEvidence}
          className="flex items-center px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500"
        >
          <Plus className="h-5 w-5 mr-2" />
          Upload Evidence
        </button>
      </div>

      {/* Search & Filters */}
      <div className="bg-white p-4 rounded-lg shadow">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search evidence..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 pr-4 py-2 w-full border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          
          <select
            value={filters.case_id || ''}
            onChange={(e) => setFilters({ ...filters, case_id: e.target.value ? parseInt(e.target.value) : undefined })}
            className="px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">All Cases</option>
            {(cases || []).map(c => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>

          <select
            value={filters.type || ''}
            onChange={(e) => setFilters({ ...filters, type: e.target.value || undefined })}
            className="px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">All Types</option>
            <option value="NETWORK">Network Logs</option>
            <option value="MALWARE">Malware Samples</option>
            <option value="USERACTION">User Actions</option>
            <option value="OTHER">Other Evidence</option>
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

      {/* Evidence Table or Empty State */}
      {filteredEvidence.length === 0 ? (
        <div className="text-center py-12">
          <FileText className="h-12 w-12 mx-auto text-gray-400" />
          <h3 className="text-lg font-medium text-gray-900 mt-2">No evidence found</h3>
          <p className="text-gray-600 mt-1">
            {searchTerm || filters.case_id || filters.type
              ? 'Try adjusting your search or filters'
              : 'Get started by uploading your first evidence file'}
          </p>
          {!searchTerm && !filters.case_id && !filters.type && (
            <button
              onClick={onUploadEvidence}
              className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700"
            >
              Upload First Evidence
            </button>
          )}
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Evidence</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Case</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Type</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Uploaded By</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredEvidence.map(item => (
                <tr key={item.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      {getEvidenceIcon(item.type)}
                      <div className="ml-4">
                        <div className="text-sm font-medium text-gray-900">{item.name}</div>
                        <div className="text-sm text-gray-500 truncate max-w-xs">{item.description}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {item.case_name || 'Unknown Case'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {getEvidenceTypeLabel(item.type)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {item.uploaded_by_username || 'Unknown User'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {item.uploaded_at ? new Date(item.uploaded_at).toLocaleDateString() : 'Unknown'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <div className="flex space-x-2">
                      <button 
                        onClick={() => item.id && onViewEvidence(item.id)}
                        className="text-blue-600 hover:text-blue-900 p-1 rounded hover:bg-blue-50"
                        title="View Details"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      {item.file && (
                        <button 
                          onClick={() => window.open(`http://localhost:8000${item.file}`, '_blank')}
                          className="text-green-600 hover:text-green-900 p-1 rounded hover:bg-green-50"
                          title="Download File"
                        >
                          <Download className="h-4 w-4" />
                        </button>
                      )}
                      <button 
                        onClick={() => item.id && handleDeleteEvidence(item.id)}
                        className="text-red-600 hover:text-red-900 p-1 rounded hover:bg-red-50"
                        title="Delete Evidence"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default EvidenceList;