import React, { useState, useEffect } from 'react';
import { X, Upload, Save, Shield, Brain, Zap, Cpu, AlertCircle, FileText, Hash, Search, Plus, Trash2 } from 'lucide-react';
import { EvidenceUploadForm, Case, PaginatedResponse } from '../types';
import { evidenceAPI, authAPI, casesAPI } from '../services/api';
import { aiService } from '../services/aiService';

interface EvidenceFormProps {
  onSave: () => void;
  onCancel: () => void;
}

// Enhanced evidence types with AI analysis capabilities
const EVIDENCE_TYPES = [
  { value: 'NETWORK_LOGS', label: 'Network Logs', aiCapable: true, description: 'Firewall, IDS, proxy logs' },
  { value: 'MALWARE_SAMPLE', label: 'Malware Sample', aiCapable: true, description: 'Executables, scripts, binaries' },
  { value: 'EMAIL_HEADERS', label: 'Email Headers', aiCapable: true, description: 'SMTP headers, phishing emails' },
  { value: 'BROWSER_HISTORY', label: 'Browser History', aiCapable: true, description: 'Web browsing activity' },
  { value: 'MEMORY_DUMP', label: 'Memory Dump', aiCapable: true, description: 'RAM capture, process memory' },
  { value: 'DISK_IMAGE', label: 'Disk Image', aiCapable: true, description: 'Forensic disk images' },
  { value: 'SOCIAL_MEDIA', label: 'Social Media Activity', aiCapable: true, description: 'Posts, messages, profiles' },
  { value: 'TRANSACTION_LOGS', label: 'Transaction Logs', aiCapable: true, description: 'Financial, database logs' },
  { value: 'OTHER', label: 'Other Digital Evidence', aiCapable: false, description: 'Miscellaneous digital evidence' },
];

const EvidenceForm: React.FC<EvidenceFormProps> = ({ onSave, onCancel }) => {
  const [formData, setFormData] = useState<EvidenceUploadForm>({
    name: '',
    type: 'NETWORK_LOGS',
    description: '',
    related_case: 0,
    file: undefined,
  });

  const [cases, setCases] = useState<Case[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [aiLoading, setAiLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [aiError, setAiError] = useState<string>('');
  const [file, setFile] = useState<File | null>(null);
  const [extractedData, setExtractedData] = useState<{
    iocs: string[];
    analysis_notes: string;
    suggested_tags: string[];
    file_hash?: string;
  }>({
    iocs: [],
    analysis_notes: '',
    suggested_tags: [],
  });

  const currentUser = authAPI.getCurrentUser();
  
  // FIXED: Updated permission check to use 3-role system
  const canUploadEvidence = currentUser?.role && 
    ['INVESTIGATOR', 'ANALYST', 'ADMIN'].includes(currentUser.role);

  const selectedEvidenceType = EVIDENCE_TYPES.find(type => type.value === formData.type);
  const isAICapable = selectedEvidenceType?.aiCapable || false;

  useEffect(() => {
    loadAvailableCases();
  }, []);

  const loadAvailableCases = async () => {
    try {
      console.log('🔄 Loading cases for evidence upload...');
      console.log('👤 Current user role:', currentUser?.role);
      
      const casesData = await casesAPI.getAll();
      console.log('✅ Cases API response:', casesData);
      
      let casesArray: Case[] = [];
      
      if (Array.isArray(casesData)) {
        casesArray = casesData;
      } else if (casesData && typeof casesData === 'object' && 'results' in casesData) {
        casesArray = (casesData as PaginatedResponse<Case>).results;
      } else {
        casesArray = Array.isArray(casesData) ? casesData : [];
      }

      console.log(`📋 Found ${casesArray.length} total cases in system`);
      
      setCases(casesArray);

      if (casesArray.length > 0 && casesArray[0].id) {
        setFormData(prev => ({ 
          ...prev, 
          related_case: casesArray[0].id as number 
        }));
        console.log('✅ Auto-selected first case:', casesArray[0].case_number);
      } else {
        setError('No cases found in system. Please create cases first.');
        console.log('❌ No cases available');
      }
    } catch (err: any) {
      console.error('❌ Error loading cases:', err);
      console.error('❌ Error details:', err.response?.data);
      setError('Failed to load cases. Please check if cases exist and try again.');
    }
  };

  // ===== Enhanced AI Analysis =====
  const analyzeWithAI = async () => {
    if (!file) {
      setAiError('Please select a file first for AI analysis');
      return;
    }

    if (!isAICapable) {
      setAiError('AI analysis not available for this evidence type');
      return;
    }

    setAiLoading(true);
    setAiError('');

    try {
      // Simulate AI analysis - in real implementation, this would call your AI service
      const analysisResult = await simulateAIAnalysis(file, formData.type);
      
      setExtractedData({
        iocs: analysisResult.iocs,
        analysis_notes: analysisResult.analysis_notes,
        suggested_tags: analysisResult.suggested_tags,
        file_hash: analysisResult.file_hash,
      });

      // Auto-update form description with AI insights
      if (!formData.description || formData.description.length < 50) {
        setFormData(prev => ({
          ...prev,
          description: analysisResult.analysis_notes
        }));
      }

    } catch (err: any) {
      setAiError('AI analysis failed: ' + (err.message || 'Unknown error'));
    } finally {
      setAiLoading(false);
    }
  };

  // ===== Simulate AI Analysis =====
  const simulateAIAnalysis = async (file: File, evidenceType: string) => {
    // Simulate API call delay
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    const mockAnalysis = {
      iocs: [
        'C2_IP: 192.168.1.100',
        'Malicious_Domain: evil.com',
        'MD5_Hash: 5d41402abc4b2a76b9719d911017c592',
        'Suspicious_Email: attacker@evil.com'
      ],
      analysis_notes: `AI Analysis Complete: ${evidenceType} contains indicators of compromise including C2 communication and malicious infrastructure. File appears to be part of coordinated attack campaign.`,
      suggested_tags: ['C2 Communication', 'Malicious Infrastructure', 'IOCs Detected'],
      file_hash: '5d41402abc4b2a76b9719d911017c592'
    };

    return mockAnalysis;
  };

  // ===== Calculate File Hash =====
  const calculateFileHash = async (file: File): Promise<string> => {
    // Simple mock hash calculation - in production, use proper crypto
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => {
        // Mock hash calculation
        const mockHash = Array.from(new Array(32))
          .map(() => Math.floor(Math.random() * 16).toString(16))
          .join('');
        resolve(mockHash);
      };
      reader.readAsArrayBuffer(file);
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    setIsLoading(true);
    setError('');

    try {
      const formDataToSend = new FormData();
      formDataToSend.append('name', formData.name);
      formDataToSend.append('evidence_type', formData.type);
      formDataToSend.append('description', formData.description);
      formDataToSend.append('related_case', formData.related_case.toString());

      // Add extracted data from AI analysis
      if (extractedData.iocs.length > 0) {
        formDataToSend.append('extracted_data', JSON.stringify({
          iocs: extractedData.iocs,
          analysis_notes: extractedData.analysis_notes,
          suggested_tags: extractedData.suggested_tags,
          file_hash: extractedData.file_hash
        }));
      }

      if (file) {
        formDataToSend.append('file', file);
        
        // Calculate and add file hash
        const fileHash = await calculateFileHash(file);
        formDataToSend.append('hash_value', fileHash);
      }

      console.log('📤 Uploading enhanced evidence for case:', formData.related_case);
      console.log('👤 Uploading as user role:', currentUser?.role);
      await evidenceAPI.create(formDataToSend);
      onSave();
    } catch (err: any) {
      console.error('Evidence upload error:', err);
      console.error('Error details:', err.response?.data);
      setError(
        err.response?.data?.error ||
        err.response?.data?.detail || 
        err.message || 
        'Failed to upload evidence. Please try again.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData(prev => ({ 
      ...prev, 
      [name]: name === 'related_case' ? Number(value) : value 
    }));
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      setFile(selectedFile);
      setFormData(prev => ({ 
        ...prev, 
        file: selectedFile 
      }));

      // Reset extracted data when new file is selected
      setExtractedData({
        iocs: [],
        analysis_notes: '',
        suggested_tags: [],
      });
    }
  };

  const addIOC = (ioc: string) => {
    if (ioc.trim() && !extractedData.iocs.includes(ioc.trim())) {
      setExtractedData(prev => ({
        ...prev,
        iocs: [...prev.iocs, ioc.trim()]
      }));
    }
  };

  const removeIOC = (index: number) => {
    setExtractedData(prev => ({
      ...prev,
      iocs: prev.iocs.filter((_, i) => i !== index)
    }));
  };

  if (!canUploadEvidence) {
    return (
      <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full flex items-center justify-center p-4">
        <div className="relative bg-white rounded-lg shadow-lg max-w-md w-full mx-auto">
          <div className="p-6 text-center">
            <div className="flex justify-center mb-4">
              <Shield className="h-12 w-12 text-red-500" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              Permission Required
            </h3>
            <p className="text-gray-600 mb-4">
              {/* FIXED: Updated permission message */}
              Only Investigators, Analysts, and Administrators can upload evidence.
            </p>
            <p className="text-sm text-gray-500 mb-4">
              Your role: <strong>{currentUser?.role || 'Unknown'}</strong>
            </p>
            <button
              onClick={onCancel}
              className="w-full px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
            >
              Go Back
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full flex items-start justify-center p-4">
      <div className="relative bg-white rounded-lg shadow-lg max-w-4xl w-full mx-auto my-8 max-h-[95vh] overflow-y-auto">
        {/* Header */}
        <div className="flex justify-between items-center p-6 border-b sticky top-0 bg-white z-10">
          <div>
            <h3 className="text-xl font-semibold text-gray-900">Upload Enhanced Evidence</h3>
            <p className="text-sm text-gray-500 mt-1">
              Add digital evidence with AI-powered analysis for better profiling
            </p>
            {/* FIXED: Show user role in header for debugging */}
            <p className="text-xs text-blue-600 mt-1">
              Uploading as: <strong>{currentUser?.role}</strong>
            </p>
          </div>
          <button 
            onClick={onCancel} 
            className="text-gray-400 hover:text-gray-600 transition-colors p-1 rounded"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        {/* AI Analysis Section */}
        {file && isAICapable && (
          <div className="mx-6 mt-4 bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="font-medium text-blue-900 flex items-center">
                  <Brain className="h-5 w-5 mr-2" />
                  AI-Powered Evidence Analysis
                </h4>
                <p className="text-blue-700 text-sm mt-1">
                  Extract IOCs, generate analysis notes, and enhance evidence for better criminal profiling
                </p>
              </div>
              <button
                onClick={analyzeWithAI}
                disabled={aiLoading}
                className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 transition-colors"
              >
                {aiLoading ? (
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                ) : (
                  <Zap className="h-4 w-4 mr-2" />
                )}
                {aiLoading ? 'AI Analyzing...' : 'Analyze with AI'}
              </button>
            </div>
            
            {aiError && (
              <div className="mt-3 bg-red-50 border border-red-200 rounded-md p-3">
                <div className="flex items-center">
                  <AlertCircle className="h-4 w-4 text-red-600 mr-2" />
                  <span className="text-red-700 text-sm">{aiError}</span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div className="mx-6 mt-4 bg-red-50 border border-red-200 rounded-md p-4">
            <div className="flex items-center">
              <Shield className="h-4 w-4 text-red-500 mr-2" />
              <div className="text-red-700 text-sm">{error}</div>
            </div>
          </div>
        )}

        {/* Enhanced Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-8">
          
          {/* Section 1: Case & Basic Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <h4 className="text-lg font-semibold text-gray-900 border-b pb-2">Case Information</h4>
              
              <div>
                <label htmlFor="related_case" className="block text-sm font-medium text-gray-700 mb-2">
                  Case *
                </label>
                <select
                  id="related_case"
                  name="related_case"
                  required
                  value={formData.related_case}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
                >
                  <option value={0}>Select a case</option>
                  {cases.map((caseItem) => (
                    <option key={caseItem.id} value={caseItem.id}>
                      {caseItem.case_number} - {caseItem.name} ({caseItem.status})
                    </option>
                  ))}
                </select>
                {cases.length === 0 && (
                  <p className="text-sm text-yellow-600 mt-1">
                    No cases available. Please create cases in the system first.
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-2">
                  Evidence Name *
                </label>
                <input
                  type="text"
                  id="name"
                  name="name"
                  required
                  value={formData.name}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
                  placeholder="Enter descriptive evidence name"
                />
              </div>
            </div>

            <div className="space-y-4">
              <h4 className="text-lg font-semibold text-gray-900 border-b pb-2">Evidence Details</h4>

              <div>
                <label htmlFor="type" className="block text-sm font-medium text-gray-700 mb-2">
                  Evidence Type *
                  {isAICapable && (
                    <span className="ml-2 text-green-600 text-xs">(AI Analysis Available)</span>
                  )}
                </label>
                <select
                  id="type"
                  name="type"
                  required
                  value={formData.type}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
                >
                  {EVIDENCE_TYPES.map((type) => (
                    <option key={type.value} value={type.value}>
                      {type.label} {type.aiCapable && '🤖'} - {type.description}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="file" className="block text-sm font-medium text-gray-700 mb-2">
                  Evidence File {file && isAICapable && (
                    <span className="ml-2 text-green-600 text-xs">(Ready for AI Analysis)</span>
                  )}
                </label>
                <div className="flex items-center space-x-4">
                  <label className="flex-1 relative">
                    <input
                      type="file"
                      id="file"
                      onChange={handleFileChange}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    />
                    <div className={`px-4 py-3 border-2 border-dashed rounded-md bg-white hover:bg-gray-50 cursor-pointer transition-colors ${
                      file ? 'border-green-300 bg-green-50' : 'border-gray-300'
                    }`}>
                      <div className="flex items-center justify-center">
                        <Upload className="h-5 w-5 mr-2 text-gray-400" />
                        <span className={file ? "text-green-900 font-medium" : "text-gray-500"}>
                          {file ? `📁 ${file.name}` : 'Choose file or drag and drop'}
                        </span>
                      </div>
                    </div>
                  </label>
                  {file && (
                    <button
                      type="button"
                      onClick={() => {
                        setFile(null);
                        setFormData(prev => ({ ...prev, file: undefined }));
                        setExtractedData({ iocs: [], analysis_notes: '', suggested_tags: [] });
                      }}
                      className="px-3 py-2 text-red-600 border border-red-300 rounded-md hover:bg-red-50 transition-colors"
                    >
                      Remove
                    </button>
                  )}
                </div>
                <p className="mt-2 text-sm text-gray-500">
                  Supported files: logs, documents, images, archives (Max: 50MB)
                </p>
              </div>
            </div>
          </div>

          {/* Section 2: AI Analysis Results */}
          {(extractedData.iocs.length > 0 || extractedData.analysis_notes) && (
            <div className="space-y-4">
              <h4 className="text-lg font-semibold text-gray-900 border-b pb-2 flex items-center">
                <Brain className="h-5 w-5 mr-2" />
                AI Analysis Results
              </h4>

              {/* Extracted IOCs */}
              {extractedData.iocs.length > 0 && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center">
                    <Search className="h-4 w-4 mr-2" />
                    Indicators of Compromise (IOCs)
                  </label>
                  <div className="border border-gray-200 rounded-md p-3 bg-gray-50">
                    <div className="flex flex-wrap gap-2 mb-3">
                      {extractedData.iocs.map((ioc, index) => (
                        <span
                          key={index}
                          className="flex items-center px-2 py-1 bg-red-100 text-red-700 text-sm rounded"
                        >
                          {ioc}
                          <button
                            type="button"
                            onClick={() => removeIOC(index)}
                            className="ml-1 text-red-600 hover:text-red-800 transition-colors"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                    <div className="flex space-x-2">
                      <input
                        type="text"
                        placeholder="Add custom IOC..."
                        className="flex-1 px-3 py-1 border border-gray-300 rounded text-sm"
                        onKeyPress={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            addIOC(e.currentTarget.value);
                            e.currentTarget.value = '';
                          }
                        }}
                      />
                      <button
                        type="button"
                        onClick={(e) => {
                          const input = e.currentTarget.previousSibling as HTMLInputElement;
                          if (input.value) {
                            addIOC(input.value);
                            input.value = '';
                          }
                        }}
                        className="px-3 py-1 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 transition-colors"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Analysis Notes */}
              {extractedData.analysis_notes && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center">
                    <FileText className="h-4 w-4 mr-2" />
                    AI Analysis Notes
                  </label>
                  <div className="border border-gray-200 rounded-md p-3 bg-blue-50">
                    <p className="text-sm text-gray-700">{extractedData.analysis_notes}</p>
                  </div>
                </div>
              )}

              {/* File Hash */}
              {extractedData.file_hash && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center">
                    <Hash className="h-4 w-4 mr-2" />
                    File Hash
                  </label>
                  <div className="border border-gray-200 rounded-md p-3 bg-green-50">
                    <code className="text-sm text-gray-700 font-mono">{extractedData.file_hash}</code>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Section 3: Description */}
          <div className="space-y-4">
            <h4 className="text-lg font-semibold text-gray-900 border-b pb-2">Evidence Description</h4>
            
            <div>
              <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-2">
                Description *
                {extractedData.analysis_notes && (
                  <span className="ml-2 text-green-600 text-xs">(AI Suggestions Available)</span>
                )}
              </label>
              <textarea
                id="description"
                name="description"
                rows={4}
                required
                value={formData.description}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
                placeholder="Describe the evidence, collection method, timestamp, significance to the case, and any initial observations..."
              />
              {extractedData.analysis_notes && !formData.description && (
                <button
                  type="button"
                  onClick={() => setFormData(prev => ({ ...prev, description: extractedData.analysis_notes }))}
                  className="mt-2 px-3 py-1 bg-green-600 text-white text-sm rounded hover:bg-green-700 transition-colors"
                >
                  Use AI Analysis Notes
                </button>
              )}
            </div>
          </div>

          {/* Form Actions */}
          <div className="flex justify-end space-x-3 pt-6 border-t">
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2 text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-500 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading || !formData.name || !formData.description || !formData.related_case}
              className="flex items-center px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <Save className="h-4 w-4 mr-2" />
              {isLoading ? 'Uploading...' : 'Upload Enhanced Evidence'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EvidenceForm;