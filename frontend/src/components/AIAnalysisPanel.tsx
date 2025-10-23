import React, { useState, useEffect } from 'react';
import { Brain, Zap, AlertCircle, CheckCircle, Clock, X } from 'lucide-react';
import { aiService } from '../services/aiService';
import { AIAnalysisResult, AIProfileResult } from '../services/aiService';

interface AIAnalysisPanelProps {
  caseId?: number;
  evidenceId?: number;
  onAnalysisComplete?: (result: any) => void;
  onClose?: () => void;
}

const AIAnalysisPanel: React.FC<AIAnalysisPanelProps> = ({
  caseId,
  evidenceId,
  onAnalysisComplete,
  onClose
}) => {
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState<AIAnalysisResult | AIProfileResult | null>(null);
  const [error, setError] = useState('');

  // Auto-analyze evidence when panel opens with evidenceId
  useEffect(() => {
    if (evidenceId && !result) {
      analyzeEvidence();
    }
  }, [evidenceId]);

  const analyzeEvidence = async () => {
    if (!evidenceId) return;
    
    setAnalyzing(true);
    setError('');
    setResult(null);
    
    try {
      const analysisResult = await aiService.analyzeEvidence(evidenceId);
      setResult(analysisResult);
      
      if (analysisResult.success && onAnalysisComplete) {
        onAnalysisComplete(analysisResult);
      } else if (analysisResult.error) {
        setError(analysisResult.error);
      }
    } catch (err: any) {
      setError('Analysis failed: ' + (err.message || 'Unknown error'));
    } finally {
      setAnalyzing(false);
    }
  };

  const generateProfile = async () => {
    if (!caseId) return;
    
    setAnalyzing(true);
    setError('');
    setResult(null);
    
    try {
      const profileResult = await aiService.generateCriminalProfile(caseId);
      setResult(profileResult);
      
      if (profileResult.success && onAnalysisComplete) {
        onAnalysisComplete(profileResult);
      } else if (profileResult.error) {
        setError(profileResult.error);
      }
    } catch (err: any) {
      setError('Profile generation failed: ' + (err.message || 'Unknown error'));
    } finally {
      setAnalyzing(false);
    }
  };

  const renderEvidenceAnalysis = () => {
    if (!result || !result.success) return null;
    
    const analysis = (result as AIAnalysisResult).analysis;
    if (!analysis) return null;
    
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-3 gap-4">
          <div className="bg-red-50 rounded-lg p-4 text-center">
            <p className="text-sm text-red-600">Risk Score</p>
            <p className="text-2xl font-bold text-red-800">
              {Math.round(analysis.risk_score * 100)}%
            </p>
          </div>
          <div className="bg-green-50 rounded-lg p-4 text-center">
            <p className="text-sm text-green-600">AI Confidence</p>
            <p className="text-2xl font-bold text-green-800">
              {Math.round(analysis.confidence * 100)}%
            </p>
          </div>
          <div className="bg-blue-50 rounded-lg p-4 text-center">
            <p className="text-sm text-blue-600">IOCs Found</p>
            <p className="text-2xl font-bold text-blue-800">
              {analysis.iocs.length}
            </p>
          </div>
        </div>

        {analysis.iocs.length > 0 && (
          <div>
            <h4 className="font-medium text-gray-900 mb-2">Indicators of Compromise</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {analysis.iocs.map((ioc, index) => (
                <div key={index} className="bg-gray-50 rounded-lg p-3 border border-gray-200">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="font-mono text-sm text-gray-900">{ioc.value}</p>
                      <p className="text-xs text-gray-600 capitalize">
                        {ioc.type.replace('_', ' ')}
                      </p>
                    </div>
                    <span className={`px-2 py-1 text-xs rounded-full ${
                      ioc.confidence >= 0.8 ? 'bg-green-100 text-green-800' :
                      ioc.confidence >= 0.6 ? 'bg-yellow-100 text-yellow-800' :
                      'bg-red-100 text-red-800'
                    }`}>
                      {Math.round(ioc.confidence * 100)}% conf
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {analysis.techniques_identified.length > 0 && (
          <div>
            <h4 className="font-medium text-gray-900 mb-2">Techniques Identified</h4>
            <div className="flex flex-wrap gap-2">
              {analysis.techniques_identified.map((technique, index) => (
                <span
                  key={index}
                  className="px-3 py-1 bg-blue-100 text-blue-800 text-sm rounded-full"
                >
                  {technique}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderProfileResult = () => {
    if (!result || !result.success) return null;
    
    const profileResult = result as AIProfileResult;
    
    return (
      <div className="space-y-4">
        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
          <div className="flex items-center">
            <CheckCircle className="h-5 w-5 text-green-600 mr-2" />
            <span className="text-green-800 font-medium">
              AI Profile Generated Successfully
            </span>
          </div>
          <p className="text-green-700 text-sm mt-1">
            Analyzed {profileResult.evidence_analyzed || 0} evidence items with {
              profileResult.ai_confidence ? Math.round(profileResult.ai_confidence * 100) : 0
            }% confidence
          </p>
        </div>

        {profileResult.profile && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <h4 className="font-medium text-blue-900 mb-2">Generated Profile</h4>
            <div className="space-y-2 text-sm">
              <p><strong>Threat Level:</strong> {profileResult.profile.threat_level}</p>
              <p><strong>Techniques:</strong> {profileResult.profile.primary_techniques?.join(', ')}</p>
              <p><strong>Motivations:</strong> {profileResult.profile.motivations?.join(', ')}</p>
              {profileResult.profile.ai_generated_summary && (
                <p><strong>Summary:</strong> {profileResult.profile.ai_generated_summary}</p>
              )}
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="bg-white rounded-lg shadow-lg border border-purple-200">
      {/* Header */}
      <div className="bg-gradient-to-r from-purple-50 to-blue-50 px-6 py-4 border-b border-purple-200 rounded-t-lg">
        <div className="flex items-center justify-between">
          <div className="flex items-center">
            <Brain className="h-6 w-6 text-purple-600 mr-3" />
            <div>
              <h3 className="text-lg font-semibold text-gray-900">AI Analysis</h3>
              <p className="text-sm text-gray-600">
                {evidenceId ? 'Evidence Analysis' : caseId ? 'Criminal Profiling' : 'AI Analysis'}
              </p>
            </div>
          </div>
          {onClose && (
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 transition-colors"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>
      </div>

      <div className="p-6">
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-md p-4 mb-4">
            <div className="flex items-center">
              <AlertCircle className="h-5 w-5 text-red-600 mr-2" />
              <span className="text-red-800 font-medium">Error</span>
            </div>
            <p className="text-red-700 text-sm mt-1">{error}</p>
          </div>
        )}

        {/* Analysis Status */}
        {analyzing && (
          <div className="flex items-center justify-center py-8">
            <div className="text-center">
              <Clock className="h-8 w-8 text-blue-600 animate-spin mx-auto mb-2" />
              <p className="text-gray-600">AI is analyzing...</p>
              <p className="text-sm text-gray-500">This may take a few moments</p>
            </div>
          </div>
        )}

        {/* Action Buttons - Only show if not analyzing and no result */}
        {!analyzing && !result && (
          <div className="space-y-4">
            {evidenceId && (
              <div className="flex items-center justify-between p-4 bg-blue-50 rounded-lg">
                <div>
                  <p className="font-medium text-gray-900">Evidence Analysis</p>
                  <p className="text-sm text-gray-600">
                    Analyze this evidence item for IOCs and techniques
                  </p>
                </div>
                <button
                  onClick={analyzeEvidence}
                  className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
                >
                  <Zap className="h-4 w-4 mr-2" />
                  Analyze Evidence
                </button>
              </div>
            )}

            {caseId && (
              <div className="flex items-center justify-between p-4 bg-purple-50 rounded-lg">
                <div>
                  <p className="font-medium text-gray-900">Criminal Profiling</p>
                  <p className="text-sm text-gray-600">
                    Generate comprehensive criminal profile from all case evidence
                  </p>
                </div>
                <button
                  onClick={generateProfile}
                  className="flex items-center px-4 py-2 bg-purple-600 text-white rounded-md hover:bg-purple-700 transition-colors"
                >
                  <Brain className="h-4 w-4 mr-2" />
                  Generate Profile
                </button>
              </div>
            )}
          </div>
        )}

        {/* Results */}
        {result && !analyzing && (
          <div className="space-y-4">
            {evidenceId && renderEvidenceAnalysis()}
            {caseId && renderProfileResult()}
            
            {/* Retry/Close Buttons */}
            <div className="flex justify-end space-x-3 pt-4 border-t">
              <button
                onClick={() => {
                  setResult(null);
                  setError('');
                }}
                className="px-4 py-2 text-gray-600 border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
              >
                Analyze Again
              </button>
              {onClose && (
                <button
                  onClick={onClose}
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
                >
                  Close
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AIAnalysisPanel;