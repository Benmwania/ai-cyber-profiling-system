import React, { useState } from 'react';
import { LogIn, Eye, EyeOff } from 'lucide-react';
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

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setCredentials({ ...credentials, [e.target.name]: e.target.value });
  };

  const handleLogin = async () => {
    setLoading(true);
    setError(null);

    try {
      const { access, refresh, user } = await authAPI.login(credentials);

      console.log('=== LOGIN SUCCESS ===');
      console.log('User role received:', user.role);

      // If role is still wrong, try to refresh user data
      if (user.role === 'user' || !user.role) {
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
      setError(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto mt-20 p-6 bg-white rounded-lg shadow">
      <h2 className="text-2xl font-semibold text-gray-900 mb-6 flex items-center">
        <LogIn className="mr-2" /> Login
      </h2>

      {error && <p className="text-red-600 mb-4">{error}</p>}

      <div className="mb-4">
        <label className="block text-gray-700 mb-2">Username</label>
        <input
          type="text"
          name="username"
          value={credentials.username}
          onChange={handleChange}
          className="w-full border border-gray-300 p-2 rounded"
        />
      </div>

      <div className="mb-4 relative">
        <label className="block text-gray-700 mb-2">Password</label>
        <input
          type={showPassword ? 'text' : 'password'}
          name="password"
          value={credentials.password}
          onChange={handleChange}
          className="w-full border border-gray-300 p-2 rounded"
        />
        <button
          type="button"
          className="absolute right-2 top-8 text-gray-500"
          onClick={() => setShowPassword(!showPassword)}
        >
          {showPassword ? <EyeOff /> : <Eye />}
        </button>
      </div>

      <button
        onClick={handleLogin}
        disabled={loading}
        className="w-full bg-blue-600 text-white py-2 px-4 rounded hover:bg-blue-700 mb-4"
      >
        {loading ? 'Logging in...' : 'Login'}
      </button>

      <div className="flex justify-between text-sm text-gray-600">
        {onBack && (
          <button className="underline" onClick={onBack}>
            ← Back
          </button>
        )}
        {onRegisterInstead && (
          <button className="underline" onClick={onRegisterInstead}>
            Register instead
          </button>
        )}
      </div>
    </div>
  );
};

export default Login;
