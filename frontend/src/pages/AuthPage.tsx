import React, { useState } from 'react';
import { Eye, EyeOff, AlertCircle, RotateCw, ArrowLeft } from 'lucide-react';
import { NeuroLogo } from '../components/NeuroLogo';
import { useAuth } from '../context/AuthContext';

type AuthMode = 'login' | 'register';

interface AuthPageProps {
  onCancel: () => void;
  onSuccess: () => void;
}

export const AuthPage: React.FC<AuthPageProps> = ({ onCancel, onSuccess }) => {
  const { login, register } = useAuth();
  const [mode, setMode] = useState<AuthMode>('login');

  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const clearErrors = () => {
    setError(null);
    setFieldErrors({});
  };

  const switchMode = (m: AuthMode) => {
    setMode(m);
    clearErrors();
  };

  const validate = (): boolean => {
    const errs: Record<string, string> = {};
    if (!email.trim()) errs.email = 'Email address is required.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      errs.email = 'Enter a valid institutional email address.';

    if (mode === 'register') {
      if (!name.trim()) errs.name = 'Full name and title are required.';
      if (password.length < 8) errs.password = 'Password must be at least 8 characters.';
      if (confirmPassword !== password) errs.confirmPassword = 'Passwords do not match.';
    } else {
      if (!password) errs.password = 'Password is required.';
    }

    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearErrors();
    if (!validate()) return;

    setIsLoading(true);
    try {
      let result: { error: string | null };
      if (mode === 'login') {
        result = await login(email.trim(), password);
      } else {
        result = await register(email.trim(), name.trim(), password);
      }

      if (result.error) {
        setError(result.error);
      } else {
        onSuccess();
      }
    } finally {
      setIsLoading(false);
    }
  };

  const fillDemo = () => {
    setEmail('demo@neurodetect.org');
    setPassword('Password123!');
    clearErrors();
  };

  return (
    <div
      className="w-full max-w-md p-8 md:p-10 select-none animate-in fade-in duration-150"
      style={{
        backgroundColor: '#FFFFFF',
        border: '1px solid #E2DDD5',
        boxShadow: '0 4px 16px rgba(53, 58, 54, 0.08)',
        color: '#353A36',
        fontFamily: "'Inter', sans-serif",
      }}
    >
      {/* Top bar: Back + Logo */}
      <div
        className="flex items-center justify-between pb-5 mb-6"
        style={{ borderBottom: '1px solid #E2DDD5' }}
      >
        <button
          onClick={onCancel}
          className="flex items-center gap-1.5 text-xs transition-colors cursor-pointer"
          style={{ color: '#858983' }}
          onMouseEnter={(e) => (e.currentTarget.style.color = '#353A36')}
          onMouseLeave={(e) => (e.currentTarget.style.color = '#858983')}
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Exit</span>
        </button>
        <NeuroLogo size="sm" theme="light" />
      </div>

      {/* Title */}
      <div className="mb-6">
        <h2
          className="text-2xl font-normal tracking-[-0.01em]"
          style={{ fontFamily: "'Cormorant Garamond', serif", color: '#353A36' }}
        >
          {mode === 'login' ? 'Researcher Sign In' : 'Institutional Registration'}
        </h2>
        <p className="text-xs text-[#858983] mt-1 leading-relaxed">
          {mode === 'login'
            ? 'Access the electrophysiological signal pipeline and screening archives.'
            : 'Enroll in the academic Alzheimer’s EEG study cohort platform.'}
        </p>
      </div>

      {/* Demo Credentials Quick-Fill Pill */}
      {mode === 'login' && (
        <div
          className="mb-6 p-3 flex items-center justify-between text-xs"
          style={{
            backgroundColor: '#E3EBE4',
            border: '1px solid #D1DCD3',
          }}
        >
          <div>
            <span className="font-['JetBrains_Mono',monospace] text-[10px] uppercase tracking-wider text-[#5D8277] font-semibold block">
              Pre-Configured Demo Account
            </span>
            <span className="text-[11px] text-[#353A36]">demo@neurodetect.org · Password123!</span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={fillDemo}
              className="px-2 py-1 text-[10px] font-['JetBrains_Mono',monospace] uppercase tracking-wider transition-colors cursor-pointer bg-white border border-[#D1DCD3] text-[#353A36] hover:bg-[#FAF9F6]"
            >
              Fill
            </button>
            <button
              type="button"
              onClick={async () => {
                fillDemo();
                setIsLoading(true);
                const res = await login('demo@neurodetect.org', 'Password123!');
                setIsLoading(false);
                if (!res.error) onSuccess();
              }}
              className="px-2.5 py-1 text-[10px] font-['JetBrains_Mono',monospace] uppercase tracking-wider transition-colors cursor-pointer"
              style={{
                backgroundColor: '#5D8277',
                color: '#FFFFFF',
                border: 'none',
              }}
            >
              Sign In Now →
            </button>
          </div>
        </div>
      )}

      {/* Global Error Alert */}
      {error && (
        <div
          className="mb-5 p-3 flex items-start gap-2.5 text-xs animate-in fade-in"
          style={{
            backgroundColor: '#FDF3F2',
            border: '1px solid #DDA6A0',
            color: '#8C4E48',
          }}
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <div className="space-y-1.5 flex-1 text-left">
            <span className="block leading-relaxed whitespace-pre-line">{error}</span>
            {error.includes('Cannot connect to NeuroDetect backend') && (
              <button
                type="button"
                onClick={async () => {
                  setEmail('demo@neurodetect.org');
                  setPassword('Password123!');
                  clearErrors();
                  const res = await login('demo@neurodetect.org', 'Password123!');
                  if (!res.error) onSuccess();
                }}
                className="mt-1 text-[11px] font-['JetBrains_Mono',monospace] underline font-semibold text-[#5D8277] hover:text-[#4B6C63] block cursor-pointer"
              >
                Enter Station as Demo Investigator (Instant Offline Mode) →
              </button>
            )}
          </div>
        </div>
      )}

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-4">
        {mode === 'register' && (
          <div>
            <label className="block text-[10px] uppercase tracking-[0.14em] font-['JetBrains_Mono',monospace] text-[#858983] mb-1">
              Full Name & Clinical Credentials
            </label>
            <input
              type="text"
              placeholder="e.g. Dr. Sharon Vance, MD"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full text-xs text-[#353A36] px-3 py-2 outline-none"
              style={{
                backgroundColor: '#FFFFFF',
                border: `1px solid ${fieldErrors.name ? '#DDA6A0' : '#E2DDD5'}`,
              }}
              onFocus={(e) => (e.currentTarget.style.borderColor = '#5D8277')}
              onBlur={(e) => (e.currentTarget.style.borderColor = fieldErrors.name ? '#DDA6A0' : '#E2DDD5')}
            />
            {fieldErrors.name && (
              <span className="text-[10px] text-[#8C4E48] mt-0.5 block">{fieldErrors.name}</span>
            )}
          </div>
        )}

        <div>
          <label className="block text-[10px] uppercase tracking-[0.14em] font-['JetBrains_Mono',monospace] text-[#858983] mb-1">
            Institutional Email Address
          </label>
          <input
            type="email"
            placeholder="researcher@institution.org"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full text-xs text-[#353A36] px-3 py-2 outline-none font-['JetBrains_Mono',monospace]"
            style={{
              backgroundColor: '#FFFFFF',
              border: `1px solid ${fieldErrors.email ? '#DDA6A0' : '#E2DDD5'}`,
            }}
            onFocus={(e) => (e.currentTarget.style.borderColor = '#5D8277')}
            onBlur={(e) => (e.currentTarget.style.borderColor = fieldErrors.email ? '#DDA6A0' : '#E2DDD5')}
          />
          {fieldErrors.email && (
            <span className="text-[10px] text-[#8C4E48] mt-0.5 block">{fieldErrors.email}</span>
          )}
        </div>

        <div>
          <label className="block text-[10px] uppercase tracking-[0.14em] font-['JetBrains_Mono',monospace] text-[#858983] mb-1">
            Password {mode === 'register' && '(min. 8 characters)'}
          </label>
          <div className="relative">
            <input
              type={showPassword ? 'text' : 'password'}
              placeholder="••••••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full text-xs text-[#353A36] px-3 py-2 pr-9 outline-none font-['JetBrains_Mono',monospace]"
              style={{
                backgroundColor: '#FFFFFF',
                border: `1px solid ${fieldErrors.password ? '#DDA6A0' : '#E2DDD5'}`,
              }}
              onFocus={(e) => (e.currentTarget.style.borderColor = '#5D8277')}
              onBlur={(e) => (e.currentTarget.style.borderColor = fieldErrors.password ? '#DDA6A0' : '#E2DDD5')}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#858983] hover:text-[#353A36] cursor-pointer"
            >
              {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            </button>
          </div>
          {fieldErrors.password && (
            <span className="text-[10px] text-[#8C4E48] mt-0.5 block">{fieldErrors.password}</span>
          )}
        </div>

        {mode === 'register' && (
          <div>
            <label className="block text-[10px] uppercase tracking-[0.14em] font-['JetBrains_Mono',monospace] text-[#858983] mb-1">
              Confirm Password
            </label>
            <input
              type="password"
              placeholder="••••••••••••"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full text-xs text-[#353A36] px-3 py-2 outline-none font-['JetBrains_Mono',monospace]"
              style={{
                backgroundColor: '#FFFFFF',
                border: `1px solid ${fieldErrors.confirmPassword ? '#DDA6A0' : '#E2DDD5'}`,
              }}
              onFocus={(e) => (e.currentTarget.style.borderColor = '#5D8277')}
              onBlur={(e) => (e.currentTarget.style.borderColor = fieldErrors.confirmPassword ? '#DDA6A0' : '#E2DDD5')}
            />
            {fieldErrors.confirmPassword && (
              <span className="text-[10px] text-[#8C4E48] mt-0.5 block">{fieldErrors.confirmPassword}</span>
            )}
          </div>
        )}

        <button
          type="submit"
          disabled={isLoading}
          className="w-full py-2.5 text-xs font-['JetBrains_Mono',monospace] uppercase tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer mt-4"
          style={{
            backgroundColor: '#5D8277',
            color: '#FFFFFF',
            border: 'none',
            opacity: isLoading ? 0.7 : 1,
          }}
          onMouseEnter={(e) => {
            if (!isLoading) e.currentTarget.style.backgroundColor = '#4B6C63';
          }}
          onMouseLeave={(e) => {
            if (!isLoading) e.currentTarget.style.backgroundColor = '#5D8277';
          }}
        >
          {isLoading ? (
            <>
              <RotateCw className="w-3.5 h-3.5 animate-spin" />
              <span>Authenticating Session...</span>
            </>
          ) : (
            <span>{mode === 'login' ? 'Authorize & Enter Station' : 'Complete Registration'}</span>
          )}
        </button>
      </form>

      {/* Switch mode */}
      <div
        className="pt-5 mt-6 text-center text-xs text-[#858983]"
        style={{ borderTop: '1px solid #E2DDD5' }}
      >
        {mode === 'login' ? (
          <p>
            New investigator?{' '}
            <button
              onClick={() => switchMode('register')}
              className="text-[#5D8277] hover:underline font-medium cursor-pointer"
            >
              Create researcher profile
            </button>
          </p>
        ) : (
          <p>
            Already enrolled?{' '}
            <button
              onClick={() => switchMode('login')}
              className="text-[#5D8277] hover:underline font-medium cursor-pointer"
            >
              Sign in to active station
            </button>
          </p>
        )}
      </div>
    </div>
  );
};
