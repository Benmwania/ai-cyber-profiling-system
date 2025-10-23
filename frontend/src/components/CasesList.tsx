import React, { useState, useEffect } from 'react';
import { Plus, Search, Edit, Trash2, Eye, Users } from 'lucide-react';
import { Case, CaseFilters, PaginatedResponse } from '../types';
import { casesAPI, authAPI } from '../services/api';
import CaseDetail from './CaseDetail';

// ✅ Updated props interface
interface CasesListProps {
  onViewCase: (caseId: number) => void;
  onCreateCase: () => void;
  onEditCase: (caseData: Case) => void;
  casesUpdated?: number;
  showDetailView?: boolean;
  selectedCaseId?: number;
  onBackToList?: () => void;
}

const CasesList: React.FC<CasesListProps> = ({
  onViewCase,
  onCreateCase,
  onEditCase,
  casesUpdated,
  showDetailView = false,
  selectedCaseId,
  onBackToList
}) => {
  const [cases, setCases] = useState<Case[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');
  const [filters, setFilters] = useState<CaseFilters>({});
  const [searchTerm, setSearchTerm] = useState<string>('');

  const currentUser = authAPI.getCurrentUser();

  // ✅ Reload cases when filters or casesUpdated change
  useEffect(() => {
    loadCases();
  }, [filters, casesUpdated]);

  // Helper function to handle API responses (both array and paginated)
  const handleApiResponse = <T,>(response: PaginatedResponse<T> | T[]): T[] => {
    if (Array.isArray(response)) {
      return response;
    }
    return (response as PaginatedResponse<T>)?.results || [];
  };

  const loadCases = async () => {
    try {
      setIsLoading(true);
      const response = await casesAPI.getAll(filters);
      const results = handleApiResponse(response);
      setCases(results);
    } catch (err: any) {
      setError('Failed to load cases: ' + (err.response?.data?.detail || err.message));
      setCases([]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteCase = async (caseId: number) => {
    if (!window.confirm('Are you sure you want to delete this case? This action cannot be undone.')) return;

    try {
      await casesAPI.delete(caseId);
      setCases(cases.filter(c => c.id !== caseId));
    } catch (err: any) {
      setError('Failed to delete case: ' + (err.response?.data?.detail || err.message));
    }
  };

  // ✅ Moved AFTER the hook so hooks order is always the same
  if (showDetailView && selectedCaseId) {
    return (
      <CaseDetail
        caseId={selectedCaseId}
        onBack={onBackToList!}
        onEdit={onEditCase}
      />
    );
  }

  const filteredCases = (cases ?? []).filter(caseItem =>
    caseItem.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    caseItem.description.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'OPEN': return 'bg-green-100 text-green-800';
      case 'UNDER_REVIEW': return 'bg-yellow-100 text-yellow-800';
      case 'CLOSED': return 'bg-gray-100 text-gray-800';
      case 'EVIDENCE_COLLECTION': return 'bg-indigo-100 text-indigo-800';
      case 'READY_FOR_ANALYSIS': return 'bg-purple-100 text-purple-800';
      case 'UNDER_ANALYSIS': return 'bg-pink-100 text-pink-800';
      default: return 'bg-blue-100 text-blue-800';
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header and Actions */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Case Management</h2>
          <p className="text-sm text-gray-600">Manage investigation cases and assignments</p>
        </div>
        
        <button
          onClick={onCreateCase}
          className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <Plus className="h-5 w-5 mr-2" />
          New Case
        </button>
      </div>

      {/* Filters and Search */}
      <div className="bg-white p-4 rounded-lg shadow">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search cases..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 pr-4 py-2 w-full border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
          
          <select
            value={filters.status || ''}
            onChange={(e) => setFilters({ ...filters, status: e.target.value || undefined })}
            className="px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">All Statuses</option>
            <option value="OPEN">Open</option>
            <option value="UNDER_REVIEW">Under Review</option>
            <option value="CLOSED">Closed</option>
            <option value="EVIDENCE_COLLECTION">Evidence Collection</option>
            <option value="READY_FOR_ANALYSIS">Ready for Analysis</option>
            <option value="UNDER_ANALYSIS">Under Analysis</option>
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

      {/* Cases Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredCases.map((caseItem) => (
          <div key={caseItem.id} className="bg-white rounded-lg shadow hover:shadow-md transition-shadow">
            <div className="p-6">
              <div className="flex justify-between items-start mb-4">
                <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(caseItem.status)}`}>
                  {caseItem.status.replace(/_/g, ' ')}
                </span>
                <div className="flex space-x-2">
                  <button
                    onClick={() => caseItem.id && onViewCase(caseItem.id)}
                    className="p-1 text-gray-400 hover:text-blue-600"
                    title="View Case"
                  >
                    <Eye className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => onEditCase(caseItem)}
                    className="p-1 text-gray-400 hover:text-green-600"
                    title="Edit Case"
                  >
                    <Edit className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => caseItem.id && handleDeleteCase(caseItem.id)}
                    className="p-1 text-gray-400 hover:text-red-600"
                    title="Delete Case"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <h3 className="text-lg font-semibold text-gray-900 mb-2">{caseItem.name}</h3>
              <p className="text-gray-600 text-sm mb-4 line-clamp-2">{caseItem.description}</p>

              <div className="flex items-center justify-between text-xs text-gray-500">
                <div className="flex items-center">
                  <Users className="h-3 w-3 mr-1" />
                  <span>Created by {caseItem.created_by_username || 'Unknown'}</span>
                </div>
                <span>{caseItem.created_at ? new Date(caseItem.created_at).toLocaleDateString() : 'Unknown'}</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Empty State */}
      {filteredCases.length === 0 && !isLoading && (
        <div className="text-center py-12">
          <div className="text-gray-400 mb-4">
            <Users className="h-12 w-12 mx-auto" />
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">No cases found</h3>
          <p className="text-gray-600 mb-4">
            {searchTerm || filters.status 
              ? 'Try adjusting your search or filters' 
              : 'Get started by creating your first case'
            }
          </p>
          {!searchTerm && !filters.status && (
            <button
              onClick={onCreateCase}
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
            >
              Create First Case
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export default CasesList;