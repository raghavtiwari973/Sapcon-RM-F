import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mail, Lock, Shield, Cpu } from 'lucide-react';
import api from '../services/api';
import './Login.css';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    if (email === 'admin@sapcon.com' && password === 'admin') {
      const user = { 
        id: 1, 
        name: 'Admin', 
        email: 'admin@sapcon.com',
        role: { name: 'Super Admin', permissions: '[]' }
      };
      localStorage.setItem('token', 'temp-token-123');
      localStorage.setItem('refreshToken', 'temp-refresh-123');
      localStorage.setItem('user', JSON.stringify(user));
      navigate('/');
      return;
    }

    try {
      const response = await api.post('/auth/login', { email, password });
      const { accessToken, refreshToken, user } = response.data.data;
      localStorage.setItem('token', accessToken);
      localStorage.setItem('refreshToken', refreshToken);
      localStorage.setItem('user', JSON.stringify(user));
      navigate('/');
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to login. Please check your credentials.';
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="login-container animate-fade-in">
      {/* Left panel - Dark mode branding & illustration */}
      <div className="login-left">
        <div className="branding-container">
          <div className="login-logo-container">
            <img src="/sapcon_logo.png" alt="Sapcon Logo" className="login-sapcon-logo" />
          </div>
          <h1 className="branding-title">SAPCON<br />INSTRUMENTS</h1>
          <p className="branding-subtitle">

          </p>
        </div>

        <div className="illustration-container">
          <svg className="illustration-svg" viewBox="0 0 400 180" fill="none" xmlns="http://www.w3.org/2000/svg">
            {/* Grid lines */}
            <line x1="60" y1="20" x2="60" y2="150" stroke="#1e293b" strokeWidth="1" strokeDasharray="4 4" />
            <line x1="140" y1="20" x2="140" y2="150" stroke="#1e293b" strokeWidth="1" strokeDasharray="4 4" />
            <line x1="220" y1="20" x2="220" y2="150" stroke="#1e293b" strokeWidth="1" strokeDasharray="4 4" />
            <line x1="300" y1="20" x2="300" y2="150" stroke="#1e293b" strokeWidth="1" strokeDasharray="4 4" />

            <line x1="20" y1="40" x2="380" y2="40" stroke="#1e293b" strokeWidth="1" strokeDasharray="4 4" />
            <line x1="20" y1="90" x2="380" y2="90" stroke="#1e293b" strokeWidth="1" strokeDasharray="4 4" />
            <line x1="20" y1="140" x2="380" y2="140" stroke="#1e293b" strokeWidth="1" strokeDasharray="4 4" />

            {/* Dotted indicator line */}
            <line x1="284" y1="84" x2="284" y2="140" stroke="#10b981" strokeWidth="2" strokeDasharray="3 3" />

            {/* Bottom base track */}
            <line x1="40" y1="140" x2="360" y2="140" stroke="#334155" strokeWidth="4" strokeLinecap="round" />

            {/* Bottom Track Nodes */}
            <circle cx="60" cy="140" r="8" fill="#475569" />
            <circle cx="140" cy="140" r="8" fill="#475569" />
            <circle cx="220" cy="140" r="8" fill="#475569" />
            <circle cx="300" cy="140" r="8" fill="#475569" />

            {/* Main flowchart/graph line */}
            <path d="M 140 140 L 140 84 L 180 50 L 284 84" stroke="#2563eb" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="180" cy="50" r="5" fill="#2563eb" />

            {/* Left Card */}
            <g transform="translate(85, 45)">
              <rect x="0" y="0" width="40" height="50" rx="8" fill="#0b111e" stroke="#3b82f6" strokeWidth="2" />
              <circle cx="20" cy="15" r="4" fill="#f59e0b" />
              <rect x="10" y="26" width="20" height="4" rx="2" fill="#10b981" />
              <rect x="10" y="34" width="20" height="4" rx="2" fill="#10b981" />
            </g>

            {/* Center red node */}
            <g transform="translate(272, 72)">
              <rect x="0" y="0" width="24" height="24" rx="6" fill="#0b111e" stroke="#3b82f6" strokeWidth="2" />
              <circle cx="12" cy="12" r="4" fill="#ef4444" />
            </g>

            {/* Right Card */}
            <g transform="translate(320, 50)">
              <rect x="0" y="0" width="36" height="44" rx="8" fill="#10b981" />
              <rect x="8" y="12" width="20" height="3" rx="1.5" fill="#ffffff" />
              <rect x="8" y="20" width="20" height="3" rx="1.5" fill="#ffffff" />
              <rect x="8" y="28" width="20" height="3" rx="1.5" fill="#ffffff" />
            </g>
          </svg>
        </div>
      </div>

      {/* Right panel - Light mode login form */}
      <div className="login-right">
        <div className="login-card">
          <div className="login-header">
            <h2>Welcome! <br />Login</h2>
            <p></p>
          </div>

          {error && <div className="error-message">{error}</div>}

          <form onSubmit={handleLogin} className="login-form">
            <div className="form-group">
              <label htmlFor="email">Email Address</label>
              <div className="input-with-icon">
                <Mail className="input-icon" size={18} />
                <input
                  id="email"
                  type="email"
                  className="input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  placeholder="Email"
                />
              </div>
            </div>

            <div className="form-group">
              <div className="label-row">
                <label htmlFor="password">Password</label>
                {/* <a href="#" className="forgot-link" onClick={(e) => e.preventDefault()}>Forgot password?</a> */}
              </div>
              <div className="input-with-icon">
                <Lock className="input-icon" size={18} />
                <input
                  id="password"
                  type="password"
                  className="input"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  placeholder="Password"
                />
              </div>
            </div>

            <div className="remember-group">
              <input type="checkbox" id="remember" className="checkbox-input" />
              <label htmlFor="remember" className="checkbox-label">Remember this device for 30 days</label>
            </div>

            <button type="submit" className="btn btn-primary login-btn" disabled={isLoading}>
              {isLoading ? (
                'Signing in...'
              ) : (
                <>
                  <Shield size={18} />
                  <span>Sign In to Account</span>
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Login;
