import React, { useState, useEffect } from 'react';
import {
  Eye,
  EyeOff,
  AlertCircle,
  RotateCw,
  ArrowLeft,
  CheckCircle2,
  Building2,
  Mail,
  ShieldCheck,
  Server,
  Lock,
  User as UserIcon,
} from 'lucide-react';
import { NeuroLogo } from '../components/NeuroLogo';
import { useAuth } from '../context/AuthContext';
import { checkBackendConnection, type ConnectionStatus, type ServerHealthInfo } from '../api/client';

type AuthMode = 'login' | 'register' | 'forgot';

interface AuthPageProps {
  onCancel: () => void;
  onSuccess: () => void;
  initialMode?: AuthMode;
}

export const AuthPage: React.FC<AuthPageProps> = ({ onCancel, onSuccess, initialMode = 'login' }) => {
  const { login, register } = useAuth();
  const [mode, setMode] = useState<AuthMode>(initialMode);

  // Form Fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [institution, setInstitution] = useState('');
  const [designation, setDesignation] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // States
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successNotice, setSuccessNotice] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  // Real Backend Connection Status
  const [backendHealth, setBackendHealth] = useState<ServerHealthInfo>({
    status: 'connecting',
  });

  const checkConnection = async () => {
    setBackendHealth({ status: 'connecting' });
    const health = await checkBackendConnection();
    setBackendHealth(health);
  };

  useEffect(() => {
    checkConnection();
    const interval = setInterval(checkConnection, 10000);
    return () => clearInterval(interval);
  }, []);

  const clearErrors = () => {
    setError(null);
    setFieldErrors({});
    setSuccessNotice(null);
  };

  const switchMode = (m: AuthMode) => {
    setMode(m);
    clearErrors();
  };

  // Password Strength Calculation (0 - 4)
  const getPasswordStrength = (pass: string): { score: number; label: string; color: string } => {
    if (!pass) return { score: 0, label: 'None', color: '#D9D4CB' };
    let score = 0;
    if (pass.length >= 8) score++;
    if (pass.length >= 12) score++;
    if (/[A-Z]/.test(pass) && /[a-z]/.test(pass)) score++;
    if (/\d/.test(pass) || /[^A-Za-z0-9]/.test(pass)) score++;

    if (score <= 1) return { score: 1, label: 'Weak (8+ chars required)', color: '#DDA6A0' };
    if (score === 2) return { score: 2, label: 'Moderate', color: '#E4C58A' };
    if (score === 3) return { score: 3, label: 'Strong', color: '#789483' };
    return { score: 4, label: 'Excellent (Institutional Grade)', color: '#5D8277' };
  };

  const strength = getPasswordStrength(password);

  const validate = (): boolean => {
    const errs: Record<string, string> = {};
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!email.trim()) {
      errs.email = 'Institutional email address is required.';
    } else if (!emailRegex.test(email)) {
      errs.email = 'Enter a valid institutional email address.';
    }

    if (mode === 'register') {
      if (!name.trim()) errs.name = 'Full name and title are required.';
      if (!institution.trim()) errs.institution = 'Institution or hospital name is required.';
      if (password.length < 8) errs.password = 'Password must be at least 8 characters long.';
      if (confirmPassword !== password) errs.confirmPassword = 'Passwords do not match.';
    } else if (mode === 'login') {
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
      if (mode === 'login') {
        const res = await login(email.trim(), password);
        if (res.error) {
          setError(res.error);
        } else {
          onSuccess();
        }
      } else if (mode === 'register') {
        const res = await register({
          email: email.trim(),
          name: name.trim(),
          password,
          confirm_password: confirmPassword,
          institution: institution.trim(),
          designation: designation.trim() || 'Clinical Researcher',
        });

        if (res.error) {
          setError(res.error);
        } else {
          const emailSent = res.email_delivery?.sent;
          setSuccessNotice(
            emailSent
              ? `Account created successfully! An automated confirmation email has been dispatched to ${email}.`
              : `Account created successfully! Welcome, ${res.user?.name}.`
          );
          // Redirect to login after 2 seconds
          setTimeout(() => {
            setMode('login');
            setPassword('');
            setConfirmPassword('');
          }, 2200);
        }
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

  const fillAdmin = () => {
    setEmail('admin@neurodetect.org');
    setPassword('AdminSecure2026!');
    clearErrors();
  };

  return (
    <div
      className="w-full max-w-lg p-6 sm:p-9 select-none animate-in fade-in duration-150 text-left"
      style={{
        backgroundColor: '#FFFFFF',
        border: '1px solid #E2DDD5',
        boxShadow: '0 8px 30px rgba(53, 58, 54, 0.08)',
        color: '#353A36',
        fontFamily: "'Inter', sans-serif",
      }}
    >
      {/* Top Bar: Back Button & Logo */}
      <div
        className="flex items-center justify-between pb-4 mb-5"
        style={{ borderBottom: '1px solid #ECE7DF' }}
      >
        <button
          onClick={onCancel}
          className="flex items-center gap-1.5 text-xs transition-colors cursor-pointer text-[#858983] hover:text-[#353A36]"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Exit</span>
        </button>
        <NeuroLogo size="sm" theme="light" />
      </div>

      {/* Header Info */}
      <div className="mb-5">
        <div className="flex items-center justify-between gap-2 mb-1">
          <span className="font-['JetBrains_Mono',monospace] text-[10px] uppercase tracking-[0.2em] text-[#789483]">
            {mode === 'login' && '§ 01 — AUTHENTICATED ACCESS'}
            {mode === 'register' && '§ 02 — INSTITUTIONAL ENROLLMENT'}
            {mode === 'forgot' && '§ 03 — CREDENTIAL RECOVERY'}
          </span>

          {/* Actual Backend Connectivity Status Pill */}
          <div
            className="inline-flex items-center gap-1.5 px-2 py-0.5 text-[9px] font-['JetBrains_Mono',monospace] uppercase tracking-wider shrink-0 cursor-pointer"
            onClick={checkConnection}
            title="Click to re-verify connection to backend server"
            style={{
              backgroundColor:
                backendHealth.status === 'connected'
                  ? '#E3EBE4'
                  : backendHealth.status === 'connecting'
                  ? '#F6F4EF'
                  : '#FDF3F2',
              color:
                backendHealth.status === 'connected'
                  ? '#5D8277'
                  : backendHealth.status === 'connecting'
                  ? '#858983'
                  : '#8C4E48',
              border: `1px solid ${
                backendHealth.status === 'connected'
                  ? '#D1DCD3'
                  : backendHealth.status === 'connecting'
                  ? '#E2DDD5'
                  : '#DDA6A0'
              }`,
            }}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                backendHealth.status === 'connected'
                  ? 'bg-[#5D8277]'
                  : backendHealth.status === 'connecting'
                  ? 'bg-[#858983] animate-ping'
                  : 'bg-[#8C4E48]'
              }`}
            />
            <span>
              {backendHealth.status === 'connected' && 'BACKEND: CONNECTED'}
              {backendHealth.status === 'connecting' && 'CHECKING BACKEND...'}
              {backendHealth.status === 'disconnected' && 'SERVER DISCONNECTED'}
              {backendHealth.status === 'unavailable' && 'STATIC DEMO HOST'}
            </span>
          </div>
        </div>

        <h2
          className="text-2xl font-normal tracking-[-0.01em]"
          style={{ fontFamily: "'Cormorant Garamond', serif", color: '#353A36' }}
        >
          {mode === 'login' && 'Clinical Investigator Sign In'}
          {mode === 'register' && 'Institutional Investigator Registration'}
          {mode === 'forgot' && 'Reset Account Credentials'}
        </h2>
        <p className="text-xs text-[#858983] mt-1 leading-relaxed">
          {mode === 'login' &&
            'Access the electrophysiological signal pipeline, OASIS cohort database, and screening records.'}
          {mode === 'register' &&
            'Enrolled accounts receive automated confirmation emails and permanent audit logging.'}
          {mode === 'forgot' &&
            'Enter your registered institutional email to receive a secure password reset link.'}
        </p>
      </div>

      {/* Pre-configured Credentials Bar in Login Mode */}
      {mode === 'login' && (
        <div
          className="mb-5 p-3 text-xs"
          style={{
            backgroundColor: '#FAF9F6',
            border: '1px solid #E2DDD5',
          }}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="font-['JetBrains_Mono',monospace] text-[10px] uppercase tracking-wider text-[#789483] font-semibold">
              Authorized Test Credentials
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={fillDemo}
                className="px-2 py-0.5 text-[9px] font-['JetBrains_Mono',monospace] uppercase tracking-wider bg-white border border-[#D1DCD3] text-[#5D8277] hover:bg-[#E3EBE4] cursor-pointer"
              >
                Researcher Demo
              </button>
              <button
                type="button"
                onClick={fillAdmin}
                className="px-2 py-0.5 text-[9px] font-['JetBrains_Mono',monospace] uppercase tracking-wider bg-white border border-[#E2DDD5] text-[#353A36] hover:bg-[#FAF9F6] cursor-pointer"
              >
                Admin
              </button>
            </div>
          </div>
          <div className="text-[11px] font-['JetBrains_Mono',monospace] text-[#6F7570] space-y-0.5">
            <div>
              <strong className="text-[#353A36]">Researcher:</strong> demo@neurodetect.org · Password123!
            </div>
            <div>
              <strong className="text-[#353A36]">Admin:</strong> admin@neurodetect.org · AdminSecure2026!
            </div>
          </div>
        </div>
      )}

      {/* Global Alerts */}
      {error && (
        <div
          className="mb-4 p-3 flex items-start gap-2.5 text-xs animate-in fade-in"
          style={{
            backgroundColor: '#FDF3F2',
            border: '1px solid #DDA6A0',
            color: '#8C4E48',
          }}
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#8C4E48]" />
          <div className="space-y-1 text-left leading-relaxed">
            <span className="block">{error}</span>
            {error.includes('localhost:8000') && (
              <span className="text-[10px] font-['JetBrains_Mono',monospace] text-[#858983] block mt-1">
                Tip: Run <code>venv\Scripts\python.exe -m backend.server</code> in terminal.
              </span>
            )}
          </div>
        </div>
      )}

      {successNotice && (
        <div
          className="mb-4 p-3 flex items-start gap-2.5 text-xs animate-in fade-in"
          style={{
            backgroundColor: '#E3EBE4',
            border: '1px solid #D1DCD3',
            color: '#353A36',
          }}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#5D8277]" />
          <span className="leading-relaxed">{successNotice}</span>
        </div>
      )}

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-3.5">
        {mode === 'register' && (
          <>
            <div>
              <label className="block text-[10px] uppercase tracking-[0.14em] font-['JetBrains_Mono',monospace] text-[#858983] mb-1">
                Full Name &amp; Academic Credentials *
              </label>
              <div className="relative">
                <input
                  type="text"
                  placeholder="e.g. Dr. Sharon Vance, MD, PhD"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full text-xs text-[#353A36] px-3 py-2 outline-none pl-8"
                  style={{
                    backgroundColor: '#FFFFFF',
                    border: `1px solid ${fieldErrors.name ? '#DDA6A0' : '#E2DDD5'}`,
                  }}
                  onFocus={(e) => (e.currentTarget.style.borderColor = '#5D8277')}
                  onBlur={(e) =>
                    (e.currentTarget.style.borderColor = fieldErrors.name ? '#DDA6A0' : '#E2DDD5')
                  }
                />
                <UserIcon className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[#858983]" />
              </div>
              {fieldErrors.name && (
                <span className="text-[10px] text-[#8C4E48] mt-0.5 block">{fieldErrors.name}</span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] uppercase tracking-[0.14em] font-['JetBrains_Mono',monospace] text-[#858983] mb-1">
                  Institution or Hospital *
                </label>
                <div className="relative">
                  <input
                    type="text"
                    placeholder="e.g. Harvard Medical School"
                    value={institution}
                    onChange={(e) => setInstitution(e.target.value)}
                    className="w-full text-xs text-[#353A36] px-3 py-2 outline-none pl-8"
                    style={{
                      backgroundColor: '#FFFFFF',
                      border: `1px solid ${fieldErrors.institution ? '#DDA6A0' : '#E2DDD5'}`,
                    }}
                    onFocus={(e) => (e.currentTarget.style.borderColor = '#5D8277')}
                    onBlur={(e) =>
                      (e.currentTarget.style.borderColor = fieldErrors.institution
                        ? '#DDA6A0'
                        : '#E2DDD5')
                    }
                  />
                  <Building2 className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[#858983]" />
                </div>
                {fieldErrors.institution && (
                  <span className="text-[10px] text-[#8C4E48] mt-0.5 block">
                    {fieldErrors.institution}
                  </span>
                )}
              </div>

              <div>
                <label className="block text-[10px] uppercase tracking-[0.14em] font-['JetBrains_Mono',monospace] text-[#858983] mb-1">
                  Professional Role
                </label>
                <input
                  type="text"
                  placeholder="e.g. Principal Investigator"
                  value={designation}
                  onChange={(e) => setDesignation(e.target.value)}
                  className="w-full text-xs text-[#353A36] px-3 py-2 outline-none"
                  style={{
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #E2DDD5',
                  }}
                  onFocus={(e) => (e.currentTarget.style.borderColor = '#5D8277')}
                  onBlur={(e) => (e.currentTarget.style.borderColor = '#E2DDD5')}
                />
              </div>
            </div>
          </>
        )}

        <div>
          <label className="block text-[10px] uppercase tracking-[0.14em] font-['JetBrains_Mono',monospace] text-[#858983] mb-1">
            Institutional Email Address *
          </label>
          <div className="relative">
            <input
              type="email"
              placeholder="investigator@institution.org"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full text-xs text-[#353A36] px-3 py-2 outline-none font-['JetBrains_Mono',monospace] pl-8"
              style={{
                backgroundColor: '#FFFFFF',
                border: `1px solid ${fieldErrors.email ? '#DDA6A0' : '#E2DDD5'}`,
              }}
              onFocus={(e) => (e.currentTarget.style.borderColor = '#5D8277')}
              onBlur={(e) =>
                (e.currentTarget.style.borderColor = fieldErrors.email ? '#DDA6A0' : '#E2DDD5')
              }
            />
            <Mail className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[#858983]" />
          </div>
          {fieldErrors.email && (
            <span className="text-[10px] text-[#8C4E48] mt-0.5 block">{fieldErrors.email}</span>
          )}
        </div>

        {mode !== 'forgot' && (
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-[10px] uppercase tracking-[0.14em] font-['JetBrains_Mono',monospace] text-[#858983]">
                Password {mode === 'register' && '(min. 8 characters)'} *
              </label>
              {mode === 'login' && (
                <button
                  type="button"
                  onClick={() => switchMode('forgot')}
                  className="text-[10px] text-[#5D8277] hover:underline cursor-pointer"
                >
                  Forgot password?
                </button>
              )}
            </div>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder="••••••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full text-xs text-[#353A36] px-3 py-2 pr-9 outline-none font-['JetBrains_Mono',monospace] pl-8"
                style={{
                  backgroundColor: '#FFFFFF',
                  border: `1px solid ${fieldErrors.password ? '#DDA6A0' : '#E2DDD5'}`,
                }}
                onFocus={(e) => (e.currentTarget.style.borderColor = '#5D8277')}
                onBlur={(e) =>
                  (e.currentTarget.style.borderColor = fieldErrors.password ? '#DDA6A0' : '#E2DDD5')
                }
              />
              <Lock className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[#858983]" />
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

            {/* Password Strength Indicator during registration */}
            {mode === 'register' && password && (
              <div className="mt-1.5 space-y-1">
                <div className="flex gap-1 h-1">
                  {[1, 2, 3, 4].map((step) => (
                    <div
                      key={step}
                      className="flex-1 rounded-[1px] transition-all"
                      style={{
                        backgroundColor: step <= strength.score ? strength.color : '#ECE7DF',
                      }}
                    />
                  ))}
                </div>
                <div className="text-[9px] font-['JetBrains_Mono',monospace] text-[#858983] flex justify-between">
                  <span>Strength: {strength.label}</span>
                  <span>PBKDF2-SHA256 Encrypted</span>
                </div>
              </div>
            )}
          </div>
        )}

        {mode === 'register' && (
          <div>
            <label className="block text-[10px] uppercase tracking-[0.14em] font-['JetBrains_Mono',monospace] text-[#858983] mb-1">
              Confirm Password *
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
              onBlur={(e) =>
                (e.currentTarget.style.borderColor = fieldErrors.confirmPassword
                  ? '#DDA6A0'
                  : '#E2DDD5')
              }
            />
            {fieldErrors.confirmPassword && (
              <span className="text-[10px] text-[#8C4E48] mt-0.5 block">
                {fieldErrors.confirmPassword}
              </span>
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
              <span>
                {mode === 'login' && 'Verifying Institutional Session...'}
                {mode === 'register' && 'Creating Account & Dispatching Email...'}
                {mode === 'forgot' && 'Sending Password Reset Link...'}
              </span>
            </>
          ) : (
            <span>
              {mode === 'login' && 'Authorize & Enter Clinical Station'}
              {mode === 'register' && 'Complete Registration & Send Email'}
              {mode === 'forgot' && 'Send Password Reset Authorization'}
            </span>
          )}
        </button>
      </form>

      {/* Switch Mode Footer */}
      <div
        className="pt-4 mt-5 text-center text-xs text-[#858983]"
        style={{ borderTop: '1px solid #ECE7DF' }}
      >
        {mode === 'login' && (
          <p>
            New clinical investigator?{' '}
            <button
              onClick={() => switchMode('register')}
              className="text-[#5D8277] hover:underline font-medium cursor-pointer"
            >
              Enroll institutional profile
            </button>
          </p>
        )}
        {mode === 'register' && (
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
        {mode === 'forgot' && (
          <p>
            Remembered your credentials?{' '}
            <button
              onClick={() => switchMode('login')}
              className="text-[#5D8277] hover:underline font-medium cursor-pointer"
            >
              Back to sign in
            </button>
          </p>
        )}
      </div>
    </div>
  );
};
