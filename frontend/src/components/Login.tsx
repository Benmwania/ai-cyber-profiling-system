import React, { useState } from 'react';
import { LogIn, Eye, EyeOff, Loader2, AlertCircle } from 'lucide-react';
import { authAPI } from '../services/api';
import { LoginCredentials } from '../types';
import { User as AppUser } from '../types/user';

interface LoginProps {
  onLogin: (user: AppUser) => void;
  onBack?: () => void;
  onRegisterInstead?: () => void;
}

const Login: React.FC<LoginProps> = ({ onLogin, onBack, onRegisterInstead }) => {
  const [credentials, setCredentials] = useState<LoginCredentials>({
    username: '',
    password: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [touched, setTouched] = useState({
    username: false,
    password: false,
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setCredentials(prev => ({ ...prev, [name]: value }));
    // Clear error when user starts typing
    if (error) setError(null);
  };

  const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    const { name } = e.target;
    setTouched(prev => ({ ...prev, [name]: true }));
  };

  const validateForm = (): boolean => {
    if (!credentials.username.trim() || !credentials.password) {
      setError('Please fill in all required fields');
      return false;
    }
    if (credentials.password.length < 6) {
      setError('Password must be at least 6 characters long');
      return false;
    }
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) return;

    setLoading(true);
    setError(null);

    try {
      const { access, refresh, user } = await authAPI.login(credentials);

      console.log('=== LOGIN SUCCESS ===');
      console.log('User role received:', user.role);

      // If role is missing or invalid, try to refresh user data
      if (!user.role) {
        console.log('🔄 Role seems incorrect, refreshing user data...');
        try {
          const refreshedUser = await authAPI.fetchCurrentUser();
          console.log('Refreshed user role:', refreshedUser.role);
          onLogin(refreshedUser);
        } catch (refreshError) {
          console.warn('Could not refresh user data, using original');
          onLogin(user);
        }
      } else {
        onLogin(user);
      }
    } catch (err: any) {
      console.error('Login error:', err);
      const errorMessage = err.response?.data?.message || err.message || 'Login failed. Please try again.';
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const getFieldError = (fieldName: keyof typeof credentials): string | null => {
    if (!touched[fieldName]) return null;
    
    if (fieldName === 'username' && !credentials.username.trim()) {
      return 'Username is required';
    }
    if (fieldName === 'password') {
      if (!credentials.password) return 'Password is required';
      if (credentials.password.length < 6) return 'Password must be at least 6 characters';
    }
    return null;
  };

  const isFormValid = credentials.username.trim() && credentials.password.length >= 6;

  return (
    <div className="max-w-md w-full mx-auto p-8 bg-white rounded-xl shadow-lg border border-gray-100">
      <div className="text-center mb-8">
        <div className="inline-flex items-center justify-center w-12 h-12 bg-blue-100 rounded-full mb-4">
          <LogIn className="w-6 h-6 text-blue-600" />
        </div>
        <h2 className="text-2xl font-bold text-gray-900">Welcome Back</h2>
        <p className="text-gray-600 mt-2">Sign in to your account</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {error && (
          <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="space-y-2">
          <label htmlFor="username" className="block text-sm font-medium text-gray-700">
            Username *
          </label>
          <input
            id="username"
            type="text"
            name="username"
            value={credentials.username}
            onChange={handleChange}
            onBlur={handleBlur}
            disabled={loading}
            className={`w-full px-3 py-2 border rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:border-transparent transition-colors ${
              getFieldError('username')
                ? 'border-red-300 focus:ring-red-500'
                : 'border-gray-300 focus:ring-blue-500 focus:border-blue-500'
            } disabled:bg-gray-50 disabled:text-gray-500`}
            placeholder="Enter your username"
          />
          {getFieldError('username') && (
            <p className="text-red-600 text-xs flex items-center gap-1">
              <AlertCircle className="w-3 h-3" />
              {getFieldError('username')}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <label htmlFor="password" className="block text-sm font-medium text-gray-700">
            Password *
          </label>
          <div className="relative">
            <input
              id="password"
              type={showPassword ? 'text' : 'password'}
              name="password"
              value={credentials.password}
              onChange={handleChange}
              onBlur={handleBlur}
              disabled={loading}
              className={`w-full px-3 py-2 pr-10 border rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:border-transparent transition-colors ${
                getFieldError('password')
                  ? 'border-red-300 focus:ring-red-500'
                  : 'border-gray-300 focus:ring-blue-500 focus:border-blue-500'
              } disabled:bg-gray-50 disabled:text-gray-500`}
              placeholder="Enter your password"
            />
            <button
              type="button"
              disabled={loading}
              className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              onClick={() => setShowPassword(!showPassword)}
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          {getFieldError('password') && (
            <p className="text-red-600 text-xs flex items-center gap-1">
              <AlertCircle className="w-3 h-3" />
              {getFieldError('password')}
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={loading || !isFormValid}
          className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg font-medium hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Signing in...
            </>
          ) : (
            'Sign in'
          )}
        </button>
      </form>

      <div className="mt-6 pt-6 border-t border-gray-200">
        <div className="flex justify-between text-sm text-gray-600">
          {onBack && (
            <button
              onClick={onBack}
              disabled={loading}
              className="hover:text-gray-900 disabled:opacity-50 transition-colors"
            >
              ← Back to home
            </button>
          )}
          {onRegisterInstead && (
            <button
              onClick={onRegisterInstead}
              disabled={loading}
              className="text-blue-600 hover:text-blue-700 font-medium disabled:opacity-50 transition-colors"
            >
              Create an account
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default Login;