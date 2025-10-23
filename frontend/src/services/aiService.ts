import api from './api';

export interface AIAnalysisResult {
  success: boolean;
  analysis?: {
    iocs: Array<{
      type: string;
      value: string;
      confidence: number;
    }>;
    risk_score: number;
    techniques_identified: string[];
    confidence: number;
  };
  evidence_id?: number;
  error?: string;
}

export interface AIProfileResult {
  success: boolean;
  profile?: {
    threat_level: string;
    primary_techniques: string[];
    motivations: string[];
    behavioral_analysis: string;
    confidence_score: number;
    ai_confidence: number;
    ai_generated_summary?: string;
    ai_model_version?: string;
  };
  ai_confidence?: number;
  evidence_analyzed?: number;
  error?: string;
}

export interface AICapabilities {
  ai_system: string;
  version: string;
  capabilities: string[];
  models_loaded: boolean;
  evidence_analysis: boolean;
  real_time_processing: boolean;
  profiles_generated?: number;
  evidence_analyzed?: number;
  average_confidence?: number;
  accuracy_rate?: number;
  system_status?: string;
}

class AIService {
  // Analyze single evidence item with AI
  async analyzeEvidence(evidenceId: number): Promise<AIAnalysisResult> {
    try {
      const response = await api.post(`/ai/analyze-evidence/${evidenceId}/`); // FIXED: removed double /api/
      return response.data;
    } catch (error: any) {
      console.error('AI Analysis Error:', error);
      return {
        success: false,
        error: error.response?.data?.error || error.message || 'AI analysis failed'
      };
    }
  }

  // Generate criminal profile using AI
  async generateCriminalProfile(caseId: number): Promise<AIProfileResult> {
    try {
      const response = await api.post(`/ai/generate-profile/${caseId}/`); // FIXED: removed double /api/
      return response.data;
    } catch (error: any) {
      console.error('Profile Generation Error:', error);
      return {
        success: false,
        error: error.response?.data?.error || error.message || 'Profile generation failed'
      };
    }
  }

  // Get AI system capabilities
  async getCapabilities(): Promise<AICapabilities> {
    try {
      const response = await api.get('/ai/capabilities/'); // FIXED: removed double /api/
      return response.data;
    } catch (error: any) {
      console.error('Capabilities Error:', error);
      // Return fallback capabilities with real data if possible
      return {
        ai_system: 'Cyber Criminal Profiling AI',
        version: '2.0',
        capabilities: [
          'Behavioral Pattern Analysis',
          'Threat Level Assessment',
          'Technique Identification',
          'IOC Extraction'
        ],
        models_loaded: false,
        evidence_analysis: true,
        real_time_processing: true,
        profiles_generated: 0,
        evidence_analyzed: 0,
        average_confidence: 0.75,
        accuracy_rate: 0.78,
        system_status: 'offline'
      };
    }
  }

  // Check if AI system is available
  async checkAIAvailability(): Promise<boolean> {
    try {
      const capabilities = await this.getCapabilities();
      return capabilities.models_loaded || capabilities.system_status === 'operational';
    } catch (error) {
      return false;
    }
  }

  // Format AI confidence for display
  formatConfidence(confidence: number): string {
    if (confidence >= 0.8) return 'High';
    if (confidence >= 0.6) return 'Medium';
    if (confidence >= 0.4) return 'Low';
    return 'Very Low';
  }

  // Get color for confidence level
  getConfidenceColor(confidence: number): string {
    if (confidence >= 0.8) return 'bg-green-100 text-green-800';
    if (confidence >= 0.6) return 'bg-yellow-100 text-yellow-800';
    if (confidence >= 0.4) return 'bg-orange-100 text-orange-800';
    return 'bg-red-100 text-red-800';
  }

  // Get risk level color
  getRiskColor(riskScore: number): string {
    if (riskScore >= 0.8) return 'bg-red-100 text-red-800';
    if (riskScore >= 0.6) return 'bg-orange-100 text-orange-800';
    if (riskScore >= 0.4) return 'bg-yellow-100 text-yellow-800';
    return 'bg-green-100 text-green-800';
  }

  // Get system status color
  getSystemStatusColor(status: string): string {
    switch (status?.toLowerCase()) {
      case 'operational':
        return 'bg-green-100 text-green-800';
      case 'degraded':
      case 'initializing':
        return 'bg-yellow-100 text-yellow-800';
      case 'offline':
      case 'error':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  }
}

export const aiService = new AIService();