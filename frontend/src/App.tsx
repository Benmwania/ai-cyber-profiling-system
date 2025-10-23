import React, { useState, useEffect } from 'react';
import LandingPage from './components/LandingPage';
import Register from './components/Register';
import Login from './components/Login';
import Dashboard from './components/Dashboard';
import { authAPI } from './services/api';

type AppState = 'landing' | 'register' | 'login' | 'dashboard';

function App() {
  const [currentView, setCurrentView] = useState<AppState>('landing');
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    // ✅ Check if user is already logged in
    const token = localStorage.getItem('authToken');
    const user = localStorage.getItem('user');

    if (token && user) {
      authAPI.setAuth(token, JSON.parse(user));
      setCurrentView('dashboard');
    }
    setIsLoading(false);
  }, []);

  // ---------- Navigation Handlers ----------
  const handleGetStarted = () => setCurrentView('register');
  const handleRegisterSuccess = () => setCurrentView('login');
  const handleLoginSuccess = () => setCurrentView('dashboard');
  const handleBackToLanding = () => setCurrentView('landing');
  const handleLoginInstead = () => setCurrentView('login');
  const handleRegisterInstead = () => setCurrentView('register');
  const handleLogout = () => {
    authAPI.logout();
    setCurrentView('landing');
  };

  // ---------- Loading Spinner ----------
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  // ---------- View Rendering ----------
  return (
    <div className="App">
      {currentView === 'landing' && (
        <LandingPage onGetStarted={handleGetStarted} />
      )}

      {currentView === 'register' && (
        <Register
          onBack={handleBackToLanding}
          onRegisterSuccess={handleRegisterSuccess}
          onLoginInstead={handleLoginInstead}
        />
      )}

      {currentView === 'login' && (
        <Login
          onLogin={handleLoginSuccess}
          onBack={handleBackToLanding}
          onRegisterInstead={handleRegisterInstead}
        />
      )}

      {currentView === 'dashboard' && (
        <Dashboard onLogout={handleLogout} />
      )}
    </div>
  );
}

export default App;
