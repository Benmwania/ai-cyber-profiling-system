// services/pdfService.ts
import api from './api';

export interface PDFGenerateRequest {
  time_range?: string;
  report_type?: 'analytics' | 'case' | 'evidence';
  case_id?: number;
  include_charts?: boolean;
}

class PDFService {
  /**
   * Generate and download analytics PDF report
   */
  async generateAnalyticsReport(timeRange: string = 'month'): Promise<void> {
    try {
      const response = await api.post(
        '/api/export/pdf/analytics/',
        { time_range: timeRange },
        { 
          responseType: 'blob',
          headers: {
            'Content-Type': 'application/json',
          }
        }
      );

      // Create blob and download
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      
      const timestamp = new Date().toISOString().split('T')[0];
      link.download = `cyber_analytics_report_${timestamp}.pdf`;
      
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      
    } catch (error: any) {
      console.error('PDF generation failed:', error);
      throw new Error('Failed to generate PDF report');
    }
  }

  /**
   * Generate case-specific PDF report
   */
  async generateCaseReport(caseId: number): Promise<void> {
    try {
      const response = await api.post(
        `/api/export/pdf/case/${caseId}/`,
        {},
        { 
          responseType: 'blob',
          headers: {
            'Content-Type': 'application/json',
          }
        }
      );

      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `case_report_${caseId}_${new Date().toISOString().split('T')[0]}.pdf`;
      
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      
    } catch (error: any) {
      console.error('Case PDF generation failed:', error);
      throw new Error('Failed to generate case PDF report');
    }
  }

  /**
   * Check if PDF service is available
   */
  async isAvailable(): Promise<boolean> {
    try {
      await api.get('/api/export/pdf/analytics/');
      return true;
    } catch {
      return false;
    }
  }
}

export const pdfService = new PDFService();