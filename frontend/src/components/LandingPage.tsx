import React from 'react';
import { Shield, Users, Brain, Search, ArrowRight, FileText, Zap, BarChart3, Lock, CheckCircle } from 'lucide-react';

interface LandingPageProps {
  onGetStarted: () => void;
}

const LandingPage: React.FC<LandingPageProps> = ({ onGetStarted }) => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-blue-900 to-purple-900">
      {/* Header */}
      <header className="px-6 py-6">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="relative">
              <Shield className="h-10 w-10 text-blue-400" />
              <div className="absolute -top-1 -right-1 w-3 h-3 bg-green-400 rounded-full animate-pulse"></div>
            </div>
            <span className="text-2xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
              CyberProfiler AI
            </span>
          </div>
          <div className="hidden md:flex items-center space-x-4">
            <span className="text-blue-200 text-sm bg-white/10 px-3 py-1 rounded-full">
              Law Enforcement Grade
            </span>
            <span className="text-blue-200 text-sm">v2.1.0</span>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="px-6 py-20">
        <div className="max-w-7xl mx-auto text-center">
          <div className="inline-flex items-center px-4 py-2 bg-white/10 rounded-full mb-6 border border-white/20">
            <Zap className="h-4 w-4 text-yellow-400 mr-2" />
            <span className="text-blue-100 text-sm font-medium">AI-Powered Criminal Intelligence Platform</span>
          </div>
          
          <h1 className="text-5xl md:text-7xl font-bold text-white mb-6 leading-tight">
            Transform Digital
            <span className="block bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
              Investigations
            </span>
          </h1>
          
          <p className="text-xl text-blue-100 mb-10 max-w-4xl mx-auto leading-relaxed">
            Advanced investigative platform that leverages artificial intelligence to analyze digital evidence, 
            generate criminal profiles, and accelerate cyber crime investigations with military-grade accuracy 
            and enterprise security.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center mb-16">
            <button
              onClick={onGetStarted}
              className="group inline-flex items-center px-8 py-4 bg-gradient-to-r from-blue-500 to-purple-600 text-white font-bold rounded-xl hover:from-blue-600 hover:to-purple-700 transition-all duration-200 transform hover:scale-105 shadow-2xl hover:shadow-blue-500/25"
            >
              Launch Investigation Platform
              <ArrowRight className="ml-3 h-5 w-5 group-hover:translate-x-2 transition-transform" />
            </button>
            <button className="inline-flex items-center px-8 py-4 border-2 border-white/20 text-white font-bold rounded-xl hover:bg-white/10 transition-all duration-200 backdrop-blur-sm">
              View Demo Case
            </button>
          </div>

          {/* Enhanced Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 max-w-3xl mx-auto">
            <div className="text-center p-4 bg-white/5 rounded-lg backdrop-blur-sm">
              <div className="text-3xl font-bold text-white mb-1">99.8%</div>
              <div className="text-blue-200 text-sm">Accuracy Rate</div>
            </div>
            <div className="text-center p-4 bg-white/5 rounded-lg backdrop-blur-sm">
              <div className="text-3xl font-bold text-white mb-1">24/7</div>
              <div className="text-blue-200 text-sm">Real-time Analysis</div>
            </div>
            <div className="text-center p-4 bg-white/5 rounded-lg backdrop-blur-sm">
              <div className="text-3xl font-bold text-white mb-1">50ms</div>
              <div className="text-blue-200 text-sm">Response Time</div>
            </div>
            <div className="text-center p-4 bg-white/5 rounded-lg backdrop-blur-sm">
              <div className="text-3xl font-bold text-white mb-1">AES-256</div>
              <div className="text-blue-200 text-sm">Encryption</div>
            </div>
          </div>
        </div>
      </main>

      {/* Features Section */}
      <section className="px-6 py-20 bg-black/20 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-white mb-4">Enterprise-Grade Investigation Platform</h2>
            <p className="text-xl text-blue-200 max-w-3xl mx-auto">
              Designed for law enforcement agencies, corporate security teams, and cyber crime units
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {/* Feature 1 */}
            <div className="group text-center p-8 bg-gradient-to-br from-white/5 to-white/10 rounded-2xl backdrop-blur-sm border border-white/10 hover:border-blue-400/30 transition-all duration-300 hover:transform hover:-translate-y-2">
              <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl mb-6 group-hover:scale-110 transition-transform">
                <Brain className="h-10 w-10 text-white" />
              </div>
              <h3 className="text-2xl font-semibold text-white mb-4">AI Criminal Profiling</h3>
              <p className="text-blue-100 leading-relaxed mb-4">
                Machine learning algorithms analyze behavioral patterns and generate comprehensive suspect profiles.
              </p>
              <div className="flex flex-col space-y-2 text-sm text-blue-200">
                <div className="flex items-center justify-center">
                  <CheckCircle className="h-4 w-4 mr-2 text-green-400" />
                  Behavioral Analysis
                </div>
                <div className="flex items-center justify-center">
                  <CheckCircle className="h-4 w-4 mr-2 text-green-400" />
                  Threat Level Scoring
                </div>
                <div className="flex items-center justify-center">
                  <CheckCircle className="h-4 w-4 mr-2 text-green-400" />
                  Confidence Metrics
                </div>
              </div>
            </div>

            {/* Feature 2 */}
            <div className="group text-center p-8 bg-gradient-to-br from-white/5 to-white/10 rounded-2xl backdrop-blur-sm border border-white/10 hover:border-green-400/30 transition-all duration-300 hover:transform hover:-translate-y-2">
              <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-green-500 to-green-600 rounded-2xl mb-6 group-hover:scale-110 transition-transform">
                <Search className="h-10 w-10 text-white" />
              </div>
              <h3 className="text-2xl font-semibold text-white mb-4">Evidence Intelligence</h3>
              <p className="text-blue-100 leading-relaxed mb-4">
                Automated IOC extraction and real-time risk assessment across multiple evidence sources.
              </p>
              <div className="flex flex-col space-y-2 text-sm text-blue-200">
                <div className="flex items-center justify-center">
                  <CheckCircle className="h-4 w-4 mr-2 text-green-400" />
                  IOC Extraction
                </div>
                <div className="flex items-center justify-center">
                  <CheckCircle className="h-4 w-4 mr-2 text-green-400" />
                  Pattern Recognition
                </div>
                <div className="flex items-center justify-center">
                  <CheckCircle className="h-4 w-4 mr-2 text-green-400" />
                  Risk Assessment
                </div>
              </div>
            </div>

            {/* Feature 3 */}
            <div className="group text-center p-8 bg-gradient-to-br from-white/5 to-white/10 rounded-2xl backdrop-blur-sm border border-white/10 hover:border-purple-400/30 transition-all duration-300 hover:transform hover:-translate-y-2">
              <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-purple-500 to-purple-600 rounded-2xl mb-6 group-hover:scale-110 transition-transform">
                <Users className="h-10 w-10 text-white" />
              </div>
              <h3 className="text-2xl font-semibold text-white mb-4">Team Collaboration</h3>
              <p className="text-blue-100 leading-relaxed mb-4">
                Role-based access control and streamlined case management for investigative teams.
              </p>
              <div className="flex flex-col space-y-2 text-sm text-blue-200">
                <div className="flex items-center justify-center">
                  <CheckCircle className="h-4 w-4 mr-2 text-green-400" />
                  Role-Based Access
                </div>
                <div className="flex items-center justify-center">
                  <CheckCircle className="h-4 w-4 mr-2 text-green-400" />
                  Case Management
                </div>
                <div className="flex items-center justify-center">
                  <CheckCircle className="h-4 w-4 mr-2 text-green-400" />
                  Workflow Automation
                </div>
              </div>
            </div>

            {/* Feature 4 */}
            <div className="group text-center p-8 bg-gradient-to-br from-white/5 to-white/10 rounded-2xl backdrop-blur-sm border border-white/10 hover:border-orange-400/30 transition-all duration-300 hover:transform hover:-translate-y-2">
              <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-orange-500 to-orange-600 rounded-2xl mb-6 group-hover:scale-110 transition-transform">
                <BarChart3 className="h-10 w-10 text-white" />
              </div>
              <h3 className="text-2xl font-semibold text-white mb-4">Advanced Analytics</h3>
              <p className="text-blue-100 leading-relaxed mb-4">
                Real-time dashboards with threat intelligence and professional reporting capabilities.
              </p>
              <div className="flex flex-col space-y-2 text-sm text-blue-200">
                <div className="flex items-center justify-center">
                  <CheckCircle className="h-4 w-4 mr-2 text-green-400" />
                  Real-time Dashboard
                </div>
                <div className="flex items-center justify-center">
                  <CheckCircle className="h-4 w-4 mr-2 text-green-400" />
                  PDF Reporting
                </div>
                <div className="flex items-center justify-center">
                  <CheckCircle className="h-4 w-4 mr-2 text-green-400" />
                  Performance Metrics
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Security Section */}
      <section className="px-6 py-20 bg-gradient-to-br from-blue-900/50 to-purple-900/50">
        <div className="max-w-7xl mx-auto text-center">
          <div className="inline-flex items-center px-4 py-2 bg-white/10 rounded-full mb-6 border border-white/20">
            <Lock className="h-4 w-4 text-green-400 mr-2" />
            <span className="text-blue-100 text-sm font-medium">Military-Grade Security</span>
          </div>
          
          <h2 className="text-4xl font-bold text-white mb-6">Built for Sensitive Investigations</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-4xl mx-auto">
            <div className="p-6 bg-white/5 rounded-xl backdrop-blur-sm border border-white/10 hover:border-white/20 transition-colors">
              <FileText className="h-12 w-12 text-blue-400 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-white mb-2">Chain of Custody</h3>
              <p className="text-blue-200">Complete audit trails and evidence tracking</p>
            </div>
            <div className="p-6 bg-white/5 rounded-xl backdrop-blur-sm border border-white/10 hover:border-white/20 transition-colors">
              <Shield className="h-12 w-12 text-green-400 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-white mb-2">Data Encryption</h3>
              <p className="text-blue-200">End-to-end encryption for all sensitive data</p>
            </div>
            <div className="p-6 bg-white/5 rounded-xl backdrop-blur-sm border border-white/10 hover:border-white/20 transition-colors">
              <Users className="h-12 w-12 text-purple-400 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-white mb-2">Access Control</h3>
              <p className="text-blue-200">Granular permissions and role-based security</p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="px-6 py-20">
        <div className="max-w-4xl mx-auto text-center bg-gradient-to-r from-blue-600/20 to-purple-600/20 rounded-3xl p-12 border border-white/10 backdrop-blur-sm">
          <h2 className="text-4xl font-bold text-white mb-6">Ready to Transform Your Investigations?</h2>
          <p className="text-xl text-blue-100 mb-8 max-w-2xl mx-auto">
            Join law enforcement agencies and security teams worldwide using AI to solve cyber crimes faster and more accurately.
          </p>
          <button
            onClick={onGetStarted}
            className="group inline-flex items-center px-10 py-5 bg-gradient-to-r from-blue-500 to-purple-600 text-white font-bold rounded-xl hover:from-blue-600 hover:to-purple-700 transition-all duration-200 transform hover:scale-105 shadow-2xl hover:shadow-blue-500/25 text-lg"
          >
            Start Your First Investigation
            <ArrowRight className="ml-3 h-6 w-6 group-hover:translate-x-2 transition-transform" />
          </button>
          <p className="text-blue-300 text-sm mt-4">
            No credit card required • Free trial for law enforcement agencies
          </p>
        </div>
      </section>

      {/* Footer */}
      <footer className="px-6 py-12 border-t border-white/10 bg-black/20">
        <div className="max-w-7xl mx-auto text-center">
          <div className="flex items-center justify-center space-x-2 mb-4">
            <Shield className="h-6 w-6 text-blue-400" />
            <span className="text-xl font-bold text-white">CyberProfiler AI</span>
          </div>
          <p className="text-blue-200 mb-4">Advanced Cyber Criminal Profiling System</p>
          <p className="text-blue-300 text-sm">© 2025 CyberProfiler AI. All rights reserved. For authorized law enforcement use only.</p>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;