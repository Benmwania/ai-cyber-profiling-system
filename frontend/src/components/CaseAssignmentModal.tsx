import React, { useState, useEffect } from 'react';
import { X, Users, Save, User } from 'lucide-react';
import { workflowService } from '../services/workflowService';
import { User as UserType } from '../types/user';

interface CaseAssignmentModalProps {
  caseData: any;
  onSave: (assignment: any) => void;
  onCancel: () => void;
}

const CaseAssignmentModal: React.FC<CaseAssignmentModalProps> = ({ 
  caseData, 
  onSave, 
  onCancel 
}) => {
  const [assignment, setAssignment] = useState({
    investigatorId: caseData.assigned_investigator?.id || '',
    forensicId: caseData.assigned_forensic?.id || '',
    analystId: caseData.assigned_analyst?.id || ''
  });
  const [usersByRole, setUsersByRole] = useState<{[key: string]: UserType[]}>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    loadUsersByRole();
  }, []);

  const loadUsersByRole = async () => {
    try {
      const roles = ['Investigator', 'Forensic Expert', 'Analyst'];
      const usersData: {[key: string]: UserType[]} = {};
      
      for (const role of roles) {
        const users = await workflowService.getUsersByRole(role);
        usersData[role] = users;
      }
      
      setUsersByRole(usersData);
    } catch (err: any) {
      setError('Failed to load users: ' + (err.message || 'Unknown error'));
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setError('');

    try {
      await workflowService.assignCaseTeam({
        caseId: caseData.id,
        investigatorId: assignment.investigatorId ? parseInt(assignment.investigatorId) : undefined,
        forensicId: assignment.forensicId ? parseInt(assignment.forensicId) : undefined,
        analystId: assignment.analystId ? parseInt(assignment.analystId) : undefined
      });
      
      onSave(assignment);
    } catch (err: any) {
      setError('Failed to assign team: ' + (err.message || 'Unknown error'));
    } finally {
      setSaving(false);
    }
  };

  const handleChange = (role: string, value: string) => {
    setAssignment(prev => ({
      ...prev,
      [role + 'Id']: value
    }));
  };

  if (loading) {
    return (
      <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full">
        <div className="relative top-20 mx-auto p-4 border w-full max-w-2xl shadow-lg rounded-md bg-white">
          <div className="flex justify-center items-center h-32">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full">
      <div className="relative top-20 mx-auto p-4 border w-full max-w-2xl shadow-lg rounded-md bg-white">
        {/* Header */}
        <div className="flex justify-between items-center pb-4 border-b">
          <div className="flex items-center">
            <Users className="h-6 w-6 text-blue-600 mr-2" />
            <h3 className="text-xl font-semibold text-gray-900">
              Assign Team - {caseData.case_number}
            </h3>
          </div>
          <button
            onClick={onCancel}
            className="text-gray-400 hover:text-gray-600"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        {/* Error Message */}
        {error && (
          <div className="mt-4 bg-red-50 border border-red-200 rounded-md p-4">
            <div className="text-red-600 text-sm">{error}</div>
          </div>
        )}

        {/* Assignment Form */}
        <div className="mt-4 space-y-6">
          {/* Investigator Assignment */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Lead Investigator *
            </label>
            <select
              value={assignment.investigatorId}
              onChange={(e) => handleChange('investigator', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Select Investigator</option>
              {usersByRole['Investigator']?.map((user) => (
                <option key={user.id} value={user.id}>
                  {user.first_name} {user.last_name} ({user.username})
                </option>
              ))}
            </select>
          </div>

          {/* Forensic Expert Assignment */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Forensic Expert
            </label>
            <select
              value={assignment.forensicId}
              onChange={(e) => handleChange('forensic', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Select Forensic Expert</option>
              {usersByRole['Forensic Expert']?.map((user) => (
                <option key={user.id} value={user.id}>
                  {user.first_name} {user.last_name} ({user.username})
                </option>
              ))}
            </select>
          </div>

          {/* Analyst Assignment */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Criminal Analyst
            </label>
            <select
              value={assignment.analystId}
              onChange={(e) => handleChange('analyst', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Select Analyst</option>
              {usersByRole['Analyst']?.map((user) => (
                <option key={user.id} value={user.id}>
                  {user.first_name} {user.last_name} ({user.username})
                </option>
              ))}
            </select>
          </div>

          {/* Current Status */}
          <div className="bg-gray-50 rounded-md p-4">
            <h4 className="font-medium text-gray-900 mb-2">Current Case Status</h4>
            <p className="text-sm text-gray-600">
              {caseData.status} - {workflowService.getStatusDescription(caseData.status)}
            </p>
            {assignment.investigatorId && (
              <p className="text-sm text-green-600 mt-2">
                ✓ Assigning an investigator will move the case to "ASSIGNED" status
              </p>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="flex justify-end space-x-3 pt-4 border-t mt-6">
          <button
            onClick={onCancel}
            className="px-4 py-2 text-gray-600 border border-gray-300 rounded-md hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={saving || !assignment.investigatorId}
            className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
          >
            <Save className="h-4 w-4 mr-2" />
            {saving ? 'Assigning...' : 'Assign Team'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default CaseAssignmentModal;