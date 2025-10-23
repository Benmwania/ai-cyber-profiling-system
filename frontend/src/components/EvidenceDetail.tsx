import React, { useState, useEffect } from 'react';
import { ArrowLeft, Download, Calendar, User, FileText, Network, Bug, Archive, Brain, Zap } from 'lucide-react';
import { Evidence, Case } from '../types';
import { evidenceAPI, casesAPI } from '../services/api';
import { aiService } from '../services/aiService';
import AIAnalysisPanel from './AIAnalysisPanel';

interface EvidenceDetailProps {
  evidenceId: number;
  onBack: () => void;
}

const EvidenceDetail: React.FC<EvidenceDetailProps> = ({ evidenceId, onBack }) => {
  const [evidence, setEvidence] = useState<Evidence | null>(null);
  const [caseData, setCaseData] = useState<Case | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');
  const [showAIAnalysis, setShowAIAnalysis] = useState<boolean>(false);

  useEffect(() => {
    loadEvidenceData();
  }, [evidenceId]);

  const loadEvidenceData = async () => {
    try {
      setIsLoading(true);
      const evidenceResponse = await evidenceAPI.getById(evidenceId);
      setEvidence(evidenceResponse);
      
      if (evidenceResponse.related_case) {
        const caseResponse = await casesAPI.getById(evidenceResponse.related_case);
        setCaseData(caseResponse);
      }
    } catch (err: any) {
      setError('Failed to load evidence data: ' + (err.response?.data?.detail || err.message));
    } finally {
      setIsLoading(false);
    }
  };

  const getEvidenceIcon = (type: string) => {
    switch (type) {
      case 'NETWORK_LOGS': return <Network className="h-8 w-8 text-blue-600" />;
      case 'MALWARE_SAMPLE': return <Bug className="h-8 w-8 text-red-600" />;
      case 'EMAIL_HEADERS': return <FileText className="h-8 w-8 text-green-600" />;
      default: return <Archive className="h-8 w-8 text-gray-600" />;
    }
  };

  const getEvidenceTypeLabel = (type: string) => {
    switch (type) {
      case 'NETWORK_LOGS': return 'Network Logs';
      case 'MALWARE_SAMPLE': return 'Malware Sample';
      case 'EMAIL_HEADERS': return 'Email Headers';
      default: return 'Other Evidence';
    }
  };

  // Check if evidence has AI analysis
  const hasAIAnalysis = evidence?.extracted_data && 
    typeof evidence.extracted_data === 'object' && 
    'ai_analysis' in evidence.extracted_data;

  // Helper function to safely access AI analysis data
  const getAIAnalysisData = () => {
    if (!hasAIAnalysis) return null;
    
    const extractedData = evidence!.extracted_data as any;
    return extractedData.ai_analysis || null;
  };

  // Helper function to safely access extracted data
  const getExtractedData = () => {
    if (!evidence?.extracted_data) return null;
    
    if (typeof evidence.extracted_data === 'object') {
      return evidence.extracted_data;
    }
    
    try {
      return JSON.parse(evidence.extracted_data as any);
    } catch {
      return null;
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!evidence) {
    return (
      <div className="text-center py-12">
        <div className="text-gray-400 mb-4">
          <FileText className="h-12 w-12 mx-auto" />
        </div>
        <h3 className="text-lg font-medium text-gray-900 mb-2">Evidence not found</h3>
        <button
          onClick={onBack}
          className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
        >
          Back to Evidence
        </button>
      </div>
    );
  }

  const aiAnalysisData = getAIAnalysisData();
  const extractedData = getExtractedData();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <button
            onClick={onBack}
            className="flex items-center text-blue-600 hover:text-blue-800"
          >
            <ArrowLeft className="h-5 w-5 mr-1" />
            Back to Evidence
          </button>
          <h2 className="text-2xl font-bold text-gray-900">Evidence Details</h2>
        </div>
        
        <div className="flex space-x-3">
          <button
            onClick={() => setShowAIAnalysis(!showAIAnalysis)}
            className="flex items-center px-4 py-2 bg-purple-600 text-white rounded-md hover:bg-purple-700"
          >
            <Brain className="h-4 w-4 mr-2" />
            {hasAIAnalysis ? 'View AI Analysis' : 'Analyze with AI'}
          </button>
          {evidence.file && (
            <a
              href={`http://localhost:8000${evidence.file}`}
              download
              className="flex items-center px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700"
            >
              <Download className="h-4 w-4 mr-2" />
              Download File
            </a>
          )}
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-md p-4">
          <div className="text-red-600 text-sm">{error}</div>
        </div>
      )}

      {/* AI Analysis Panel */}
      {showAIAnalysis && (
        <AIAnalysisPanel
          evidenceId={evidenceId}
          onAnalysisComplete={() => {
            loadEvidenceData(); // Reload to get updated AI analysis
          }}
        />
      )}

      {/* Evidence Information */}
      <div className="bg-white rounded-lg shadow p-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Basic Info */}
          <div className="md:col-span-2">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Evidence Information</h3>
            <div className="space-y-4">
              <div className="flex items-start">
                <div className="flex-shrink-0">
                  {getEvidenceIcon(evidence.type)}
                </div>
                <div className="ml-4">
                  <p className="text-sm text-gray-600">Evidence Name</p>
                  <p className="text-xl font-bold text-gray-900">{evidence.name}</p>
                  <span className="inline-block mt-1 px-2 py-1 bg-blue-100 text-blue-800 text-xs font-medium rounded">
                    {getEvidenceTypeLabel(evidence.type)}
                  </span>
                </div>
              </div>

              <div>
                <p className="text-sm text-gray-600">Description</p>
                <p className="text-gray-700 whitespace-pre-wrap mt-1">
                  {evidence.description || 'No description provided.'}
                </p>
              </div>

              {caseData && (
                <div>
                  <p className="text-sm text-gray-600">Related Case</p>
                  <p className="text-gray-900 font-medium mt-1">{caseData.case_number} - {caseData.name}</p>
                </div>
              )}
            </div>
          </div>

          {/* Metadata */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Metadata</h3>
            <div className="space-y-3">
              <div className="flex items-center">
                <User className="h-4 w-4 text-gray-400 mr-3" />
                <div>
                  <p className="text-sm text-gray-600">Collected By</p>
                  <p className="font-medium text-gray-900">{evidence.collected_by_username || evidence.uploaded_by_username || 'Unknown'}</p>
                </div>
              </div>

              <div className="flex items-center">
                <Calendar className="h-4 w-4 text-gray-400 mr-3" />
                <div>
                  <p className="text-sm text-gray-600">Collection Date</p>
                  <p className="font-medium text-gray-900">
                    {evidence.collected_at 
                      ? new Date(evidence.collected_at).toLocaleDateString()
                      : evidence.uploaded_at
                      ? new Date(evidence.uploaded_at).toLocaleDateString()
                      : 'Unknown'
                    }
                  </p>
                </div>
              </div>

              {evidence.file && (
                <div className="flex items-center">
                  <FileText className="h-4 w-4 text-gray-400 mr-3" />
                  <div>
                    <p className="text-sm text-gray-600">File Attached</p>
                    <p className="font-medium text-gray-900">Yes</p>
                  </div>
                </div>
              )}

              {/* AI Analysis Status */}
              <div className="flex items-center">
                <Brain className="h-4 w-4 text-purple-400 mr-3" />
                <div>
                  <p className="text-sm text-gray-600">AI Analysis</p>
                  <p className="font-medium text-gray-900">
                    {hasAIAnalysis ? 'Completed' : 'Not Analyzed'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* AI Analysis Results */}
      {hasAIAnalysis && aiAnalysisData && (
        <div className="bg-white rounded-lg shadow">
          <div className="px-6 py-4 border-b border-gray-200">
            <div className="flex items-center">
              <Brain className="h-5 w-5 text-purple-600 mr-2" />
              <h3 className="text-lg font-semibold text-gray-900">AI Analysis Results</h3>
            </div>
            <p className="text-sm text-gray-600">Machine learning analysis of this evidence</p>
          </div>
          <div className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
              <div className="bg-blue-50 rounded-lg p-4 text-center">
                <p className="text-sm text-blue-600">Risk Score</p>
                <p className="text-2xl font-bold text-blue-800">
                  {Math.round((aiAnalysisData.risk_score || 0) * 100)}%
                </p>
              </div>
              <div className="bg-green-50 rounded-lg p-4 text-center">
                <p className="text-sm text-green-600">AI Confidence</p>
                <p className="text-2xl font-bold text-green-800">
                  {Math.round((aiAnalysisData.confidence || 0) * 100)}%
                </p>
              </div>
              <div className="bg-purple-50 rounded-lg p-4 text-center">
                <p className="text-sm text-purple-600">IOCs Found</p>
                <p className="text-2xl font-bold text-purple-800">
                  {Array.isArray(aiAnalysisData.iocs) ? aiAnalysisData.iocs.length : 0}
                </p>
              </div>
            </div>

            {/* IOCs */}
            {Array.isArray(aiAnalysisData.iocs) && aiAnalysisData.iocs.length > 0 && (
              <div className="mb-6">
                <h4 className="font-medium text-gray-900 mb-3">Indicators of Compromise</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {aiAnalysisData.iocs.map((ioc: any, index: number) => (
                    <div key={index} className="bg-gray-50 rounded-lg p-3">
                      <div className="flex justify-between items-start">
                        <div>
                          <p className="font-mono text-sm text-gray-900">{ioc.value}</p>
                          <p className="text-xs text-gray-600 capitalize">{(ioc.type || 'unknown').replace('_', ' ')}</p>
                        </div>
                        <span className={`px-2 py-1 text-xs rounded-full ${
                          (ioc.confidence || 0) >= 0.8 ? 'bg-green-100 text-green-800' :
                          (ioc.confidence || 0) >= 0.6 ? 'bg-yellow-100 text-yellow-800' :
                          'bg-red-100 text-red-800'
                        }`}>
                          {Math.round((ioc.confidence || 0) * 100)}% conf
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Techniques */}
            {Array.isArray(aiAnalysisData.techniques_identified) && aiAnalysisData.techniques_identified.length > 0 && (
              <div>
                <h4 className="font-medium text-gray-900 mb-3">Techniques Identified</h4>
                <div className="flex flex-wrap gap-2">
                  {aiAnalysisData.techniques_identified.map((technique: string, index: number) => (
                    <span key={index} className="px-3 py-1 bg-blue-100 text-blue-800 text-sm rounded-full">
                      {technique}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Extracted Data */}
      {extractedData && Object.keys(extractedData).length > 0 && !hasAIAnalysis && (
        <div className="bg-white rounded-lg shadow">
          <div className="px-6 py-4 border-b border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900">Extracted Data</h3>
            <p className="text-sm text-gray-600">Automatically parsed information</p>
          </div>
          <div className="p-6">
            <div className="bg-gray-50 rounded-md p-4">
              <pre className="text-sm text-gray-800 overflow-x-auto">
                {JSON.stringify(extractedData, null, 2)}
              </pre>
            </div>
          </div>
        </div>
      )}

      {/* File Information */}
      {evidence.file && (
        <div className="bg-white rounded-lg shadow">
          <div className="px-6 py-4 border-b border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900">File Information</h3>
          </div>
          <div className="p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <FileText className="h-6 w-6 text-gray-400 mr-3" />
                <div>
                  <p className="font-medium text-gray-900">Evidence File</p>
                  <p className="text-sm text-gray-600">Click download to access the file</p>
                </div>
              </div>
              <a
                href={`http://localhost:8000${evidence.file}`}
                download
                className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700"
              >
                Download File
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default EvidenceDetail;