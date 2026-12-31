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
  Settings,
  Link2,
  Terminal,
  ExternalLink,
} from 'lucide-react';
import { NeuroLogo } from '../components/NeuroLogo';
import { useAuth } from '../context/AuthContext';
import {
  checkBackendConnection,
  getApiBaseUrl,
  setCustomBackendUrl,
  clearCustomBackendUrl,
  type ConnectionStatus,
  type ServerHealthInfo,
} from '../api/client';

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

  // Endpoint Config State
  const [showEndpointConfig, setShowEndpointConfig] = useState(false);
  const [endpointInput, setEndpointInput] = useState(getApiBaseUrl() || 'http://localhost:8000');
  const [endpointTestMsg, setEndpointTestMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [isTestingEndpoint, setIsTestingEndpoint] = useState(false);

  const checkConnection = async () => {
    setBackendHealth({ status: 'connecting' });
    const health = await checkBackendConnection();
    setBackendHealth(health);
  };

  const testEndpointUrl = async (urlToTest: string) => {
    setIsTestingEndpoint(true);
    setEndpointTestMsg(null);
    const clean = urlToTest.trim().replace(/\/$/, "");
    if (!clean) {
      setEndpointTestMsg({ ok: false, text: "Please enter a valid URL." });
      setIsTestingEndpoint(false);
      return;
    }

    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 15000);
      const res = await fetch(`${clean}/api/health`, { signal: ctrl.signal });
      clearTimeout(t);
      if (res.ok) {
        const data = await res.json();
        setEndpointTestMsg({
          ok: true,
          text: `Verified: ${data.service} (${data.version}) · Database: ${data.database} · SMTP: ${data.smtp_configured ? 'Active' : 'Offline'}`,
        });
      } else {
        setEndpointTestMsg({ ok: false, text: `Server returned HTTP ${res.status}` });
      }
    } catch (e: any) {
      if (typeof window !== "undefined" && window.location.protocol === "https:" && clean.startsWith("http:")) {
        setEndpointTestMsg({
          ok: false,
          text: "Mixed Content: HTTPS sites cannot connect to unencrypted HTTP endpoints. Please use an HTTPS endpoint or test locally.",
        });
      } else {
        setEndpointTestMsg({
          ok: false,
          text: `Connection failed at ${clean}. Ensure backend is running: python -m backend.server`,
        });
      }
    } finally {
      setIsTestingEndpoint(false);
    }
  };

  const saveEndpoint = () => {
    setCustomBackendUrl(endpointInput);
    checkConnection();
    setShowEndpointConfig(false);
  };

  const resetEndpoint = () => {
    clearCustomBackendUrl();
    const def = getApiBaseUrl() || 'http://localhost:8000';
    setEndpointInput(def);
    checkConnection();
    setEndpointTestMsg(null);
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
    if (!pass) return { score: 0, label: 'None', color: '#DCE7F3' };
    let score = 0;
    if (pass.length >= 8) score++;
    if (pass.length >= 12) score++;
    if (/[A-Z]/.test(pass) && /[a-z]/.test(pass)) score++;
    if (/\d/.test(pass) || /[^A-Za-z0-9]/.test(pass)) score++;

    if (score <= 1) return { score: 1, label: 'Weak (8+ chars required)', color: '#56C6D8' };
    if (score === 2) return { score: 2, label: 'Moderate', color: '#C084FC' };
    if (score === 3) return { score: 3, label: 'Strong', color: '#E83E91' };
    return { score: 4, label: 'Excellent (Institutional Grade)', color: '#E83E91' };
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
        border: '1px solid #DCE7F3',
        boxShadow: '0 8px 30px rgba(16, 38, 56, 0.08)',
        color: '#102638',
        fontFamily: "'Inter', sans-serif",
      }}
    >
      {/* Top Bar: Back Button & Logo */}
      <div
        className="flex items-center justify-between pb-4 mb-5"
        style={{ borderBottom: '1px solid #DCE7F3' }}
      >
        <button
          onClick={onCancel}
          className="flex items-center gap-1.5 text-xs transition-colors cursor-pointer text-[#64748B] hover:text-[#102638]"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Exit</span>
        </button>
        <NeuroLogo size="sm" theme="light" />
      </div>

      {/* Header Info */}
      <div className="mb-5">
        <div className="flex items-center justify-between gap-2 mb-1">
          <span className="font-['JetBrains_Mono',monospace] text-[10px] uppercase tracking-[0.2em] text-[#E83E91]">
            {mode === 'login' && '§ 01 — AUTHENTICATED ACCESS'}
            {mode === 'register' && '§ 02 — INSTITUTIONAL ENROLLMENT'}
            {mode === 'forgot' && '§ 03 — CREDENTIAL RECOVERY'}
          </span>

          {/* Actual Backend Connectivity Status Pill */}
          <div className="flex items-center gap-1.5 shrink-0">
            <div
              className="inline-flex items-center gap-1.5 px-2 py-0.5 text-[9px] font-['JetBrains_Mono',monospace] uppercase tracking-wider shrink-0 cursor-pointer"
              onClick={() => setShowEndpointConfig(!showEndpointConfig)}
              title="Click to configure or re-verify backend endpoint"
              style={{
                backgroundColor:
                  backendHealth.status === 'connected'
                    ? '#FDF2F8'
                    : backendHealth.status === 'connecting'
                    ? '#F1F5F9'
                    : '#FFF1F6',
                color:
                  backendHealth.status === 'connected'
                    ? '#E83E91'
                    : backendHealth.status === 'connecting'
                    ? '#64748B'
                    : '#C21872',
                border: `1px solid ${
                  backendHealth.status === 'connected'
                    ? '#FBCFE8'
                    : backendHealth.status === 'connecting'
                    ? '#DCE7F3'
                    : '#56C6D8'
                }`,
              }}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  backendHealth.status === 'connected'
                    ? 'bg-[#E83E91]'
                    : backendHealth.status === 'connecting'
                    ? 'bg-[#64748B] animate-ping'
                    : 'bg-[#C21872]'
                }`}
              />
              <span>
                {backendHealth.status === 'connected' && 'BACKEND: CONNECTED'}
                {backendHealth.status === 'connecting' && 'CHECKING BACKEND...'}
                {backendHealth.status === 'disconnected' && 'SERVER DISCONNECTED (CONFIG)'}
                {backendHealth.status === 'unavailable' && 'CONFIGURE BACKEND (STATIC HOST)'}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setShowEndpointConfig(!showEndpointConfig)}
              className="p-1 text-[#64748B] hover:text-[#102638] cursor-pointer"
              title="Configure API Endpoint"
            >
              <Settings className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Interactive Endpoint Configuration Drawer */}
        {showEndpointConfig && (
          <div
            className="mb-4 p-3.5 text-xs space-y-2.5 animate-in fade-in duration-150"
            style={{
              backgroundColor: '#E5F0FF',
              border: '1px solid #FBCFE8',
            }}
          >
            <div className="flex items-center justify-between">
              <span className="font-['JetBrains_Mono',monospace] text-[10px] uppercase tracking-wider text-[#E83E91] font-semibold flex items-center gap-1.5">
                <Link2 className="w-3.5 h-3.5" />
                Backend API Endpoint Configuration
              </span>
              <button
                type="button"
                onClick={() => setShowEndpointConfig(false)}
                className="text-[10px] text-[#64748B] hover:text-[#102638] cursor-pointer"
              >
                Close ✕
              </button>
            </div>

            <div>
              <label className="block text-[10px] font-['JetBrains_Mono',monospace] uppercase text-[#64748B] mb-1">
                API Base URL (Active: {getApiBaseUrl() || 'None'})
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={endpointInput}
                  onChange={(e) => setEndpointInput(e.target.value)}
                  placeholder="http://localhost:8000"
                  className="flex-1 px-2.5 py-1 text-xs font-['JetBrains_Mono',monospace] bg-white border border-[#DCE7F3] text-[#102638] outline-none focus:border-[#E83E91]"
                />
                <button
                  type="button"
                  onClick={() => testEndpointUrl(endpointInput)}
                  disabled={isTestingEndpoint}
                  className="px-2.5 py-1 text-[10px] font-['JetBrains_Mono',monospace] uppercase tracking-wider bg-white border border-[#FBCFE8] text-[#E83E91] hover:bg-[#FDF2F8] cursor-pointer"
                >
                  {isTestingEndpoint ? 'Testing...' : 'Test'}
                </button>
                <button
                  type="button"
                  onClick={saveEndpoint}
                  className="px-2.5 py-1 text-[10px] font-['JetBrains_Mono',monospace] uppercase tracking-wider bg-[#E83E91] text-white hover:bg-[#C21872] cursor-pointer"
                >
                  Save & Connect
                </button>
              </div>
            </div>

            {endpointTestMsg && (
              <div
                className="p-2 text-[11px] font-['JetBrains_Mono',monospace]"
                style={{
                  backgroundColor: endpointTestMsg.ok ? '#FDF2F8' : '#FFF1F6',
                  color: endpointTestMsg.ok ? '#102638' : '#C21872',
                  border: `1px solid ${endpointTestMsg.ok ? '#FBCFE8' : '#56C6D8'}`,
                }}
              >
                {endpointTestMsg.text}
              </div>
            )}

            <div className="flex items-center justify-between text-[10px] text-[#64748B] pt-1.5 border-t border-[#DCE7F3]">
              <span>Run locally: <code className="text-[#102638] font-['JetBrains_Mono',monospace]">python -m backend.server</code></span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEndpointInput('http://localhost:8000');
                    testEndpointUrl('http://localhost:8000');
                  }}
                  className="text-[#E83E91] hover:underline cursor-pointer"
                >
                  Localhost:8000
                </button>
                <span>·</span>
                <button
                  type="button"
                  onClick={() => {
                    setEndpointInput('https://neurodetect-api-xcxc.onrender.com');
                    testEndpointUrl('https://neurodetect-api-xcxc.onrender.com');
                  }}
                  className="text-[#E83E91] hover:underline cursor-pointer"
                >
                  Render Cloud
                </button>
                <span>·</span>
                <button
                  type="button"
                  onClick={resetEndpoint}
                  className="text-[#64748B] hover:underline cursor-pointer"
                >
                  Reset
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Informative notice banner if backend is unavailable or disconnected */}
        {!showEndpointConfig && backendHealth.status !== 'connected' && backendHealth.status !== 'connecting' && (
          <div
            className="mb-4 p-2.5 text-xs flex items-center justify-between gap-2.5"
            style={{
              backgroundColor: backendHealth.status === 'unavailable' ? '#E5F0FF' : '#FFF1F6',
              border: `1px solid ${backendHealth.status === 'unavailable' ? '#DCE7F3' : '#56C6D8'}`,
              color: backendHealth.status === 'unavailable' ? '#64748B' : '#C21872',
            }}
          >
            <div className="flex items-center gap-2 min-w-0">
              <Server className="w-3.5 h-3.5 shrink-0" />
              <p className="text-[11px] truncate">
                {backendHealth.status === 'unavailable'
                  ? 'Static Host Mode — To register or sign in, connect your backend endpoint.'
                  : 'Backend server not responding. Run: python -m backend.server'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowEndpointConfig(true)}
              className="px-2 py-0.5 text-[9px] font-['JetBrains_Mono',monospace] uppercase tracking-wider bg-white border border-[#FBCFE8] text-[#E83E91] hover:bg-[#FDF2F8] shrink-0 cursor-pointer"
            >
              Configure
            </button>
          </div>
        )}

        <h2
          className="text-2xl font-normal tracking-[-0.01em]"
          style={{ fontFamily: "'Cormorant Garamond', serif", color: '#102638' }}
        >
          {mode === 'login' && 'Clinical Investigator Sign In'}
          {mode === 'register' && 'Institutional Investigator Registration'}
          {mode === 'forgot' && 'Reset Account Credentials'}
        </h2>
        <p className="text-xs text-[#64748B] mt-1 leading-relaxed">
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
            backgroundColor: '#E5F0FF',
            border: '1px solid #DCE7F3',
          }}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="font-['JetBrains_Mono',monospace] text-[10px] uppercase tracking-wider text-[#E83E91] font-semibold">
              Authorized Test Credentials
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={fillDemo}
                className="px-2 py-0.5 text-[9px] font-['JetBrains_Mono',monospace] uppercase tracking-wider bg-white border border-[#FBCFE8] text-[#E83E91] hover:bg-[#FDF2F8] cursor-pointer"
              >
                Researcher Demo
              </button>
              <button
                type="button"
                onClick={fillAdmin}
                className="px-2 py-0.5 text-[9px] font-['JetBrains_Mono',monospace] uppercase tracking-wider bg-white border border-[#DCE7F3] text-[#102638] hover:bg-[#E5F0FF] cursor-pointer"
              >
                Admin
              </button>
            </div>
          </div>
          <div className="text-[11px] font-['JetBrains_Mono',monospace] text-[#64748B] space-y-0.5">
            <div>
              <strong className="text-[#102638]">Researcher:</strong> demo@neurodetect.org · Password123!
            </div>
            <div>
              <strong className="text-[#102638]">Admin:</strong> admin@neurodetect.org · AdminSecure2026!
            </div>
          </div>
        </div>
      )}

      {/* Global Alerts */}
      {error && (
        <div
          className="mb-4 p-3 flex items-start gap-2.5 text-xs animate-in fade-in"
          style={{
            backgroundColor: '#FFF1F6',
            border: '1px solid #56C6D8',
            color: '#C21872',
          }}
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#C21872]" />
          <div className="space-y-1 text-left leading-relaxed">
            <span className="block">{error}</span>
            {error.includes('localhost:8000') && (
              <span className="text-[10px] font-['JetBrains_Mono',monospace] text-[#64748B] block mt-1">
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
            backgroundColor: '#FDF2F8',
            border: '1px solid #FBCFE8',
            color: '#102638',
          }}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#E83E91]" />
          <span className="leading-relaxed">{successNotice}</span>
        </div>
      )}

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-3.5">
        {mode === 'register' && (
          <>
            <div>
              <label className="block text-[10px] uppercase tracking-[0.14em] font-['JetBrains_Mono',monospace] text-[#64748B] mb-1">
                Full Name &amp; Academic Credentials *
              </label>
              <div className="relative">
                <input
                  type="text"
                  placeholder="e.g. Dr. Sharon Vance, MD, PhD"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full text-xs text-[#102638] px-3 py-2 outline-none pl-8"
                  style={{
                    backgroundColor: '#FFFFFF',
                    border: `1px solid ${fieldErrors.name ? '#56C6D8' : '#DCE7F3'}`,
                  }}
                  onFocus={(e) => (e.currentTarget.style.borderColor = '#E83E91')}
                  onBlur={(e) =>
                    (e.currentTarget.style.borderColor = fieldErrors.name ? '#56C6D8' : '#DCE7F3')
                  }
                />
                <UserIcon className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[#64748B]" />
              </div>
              {fieldErrors.name && (
                <span className="text-[10px] text-[#C21872] mt-0.5 block">{fieldErrors.name}</span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] uppercase tracking-[0.14em] font-['JetBrains_Mono',monospace] text-[#64748B] mb-1">
                  Institution or Hospital *
                </label>
                <div className="relative">
                  <input
                    type="text"
                    placeholder="e.g. Harvard Medical School"
                    value={institution}
                    onChange={(e) => setInstitution(e.target.value)}
                    className="w-full text-xs text-[#102638] px-3 py-2 outline-none pl-8"
                    style={{
                      backgroundColor: '#FFFFFF',
                      border: `1px solid ${fieldErrors.institution ? '#56C6D8' : '#DCE7F3'}`,
                    }}
                    onFocus={(e) => (e.currentTarget.style.borderColor = '#E83E91')}
                    onBlur={(e) =>
                      (e.currentTarget.style.borderColor = fieldErrors.institution
                        ? '#56C6D8'
                        : '#DCE7F3')
                    }
                  />
                  <Building2 className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[#64748B]" />
                </div>
                {fieldErrors.institution && (
                  <span className="text-[10px] text-[#C21872] mt-0.5 block">
                    {fieldErrors.institution}
                  </span>
                )}
              </div>

              <div>
                <label className="block text-[10px] uppercase tracking-[0.14em] font-['JetBrains_Mono',monospace] text-[#64748B] mb-1">
                  Professional Role
                </label>
                <input
                  type="text"
                  placeholder="e.g. Principal Investigator"
                  value={designation}
                  onChange={(e) => setDesignation(e.target.value)}
                  className="w-full text-xs text-[#102638] px-3 py-2 outline-none"
                  style={{
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #DCE7F3',
                  }}
                  onFocus={(e) => (e.currentTarget.style.borderColor = '#E83E91')}
                  onBlur={(e) => (e.currentTarget.style.borderColor = '#DCE7F3')}
                />
              </div>
            </div>
          </>
        )}

        <div>
          <label className="block text-[10px] uppercase tracking-[0.14em] font-['JetBrains_Mono',monospace] text-[#64748B] mb-1">
            Institutional Email Address *
          </label>
          <div className="relative">
            <input
              type="email"
              placeholder="investigator@institution.org"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full text-xs text-[#102638] px-3 py-2 outline-none font-['JetBrains_Mono',monospace] pl-8"
              style={{
                backgroundColor: '#FFFFFF',
                border: `1px solid ${fieldErrors.email ? '#56C6D8' : '#DCE7F3'}`,
              }}
              onFocus={(e) => (e.currentTarget.style.borderColor = '#E83E91')}
              onBlur={(e) =>
                (e.currentTarget.style.borderColor = fieldErrors.email ? '#56C6D8' : '#DCE7F3')
              }
            />
            <Mail className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[#64748B]" />
          </div>
          {fieldErrors.email && (
            <span className="text-[10px] text-[#C21872] mt-0.5 block">{fieldErrors.email}</span>
          )}
        </div>

        {mode !== 'forgot' && (
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-[10px] uppercase tracking-[0.14em] font-['JetBrains_Mono',monospace] text-[#64748B]">
                Password {mode === 'register' && '(min. 8 characters)'} *
              </label>
              {mode === 'login' && (
                <button
                  type="button"
                  onClick={() => switchMode('forgot')}
                  className="text-[10px] text-[#E83E91] hover:underline cursor-pointer"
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
                className="w-full text-xs text-[#102638] px-3 py-2 pr-9 outline-none font-['JetBrains_Mono',monospace] pl-8"
                style={{
                  backgroundColor: '#FFFFFF',
                  border: `1px solid ${fieldErrors.password ? '#56C6D8' : '#DCE7F3'}`,
                }}
                onFocus={(e) => (e.currentTarget.style.borderColor = '#E83E91')}
                onBlur={(e) =>
                  (e.currentTarget.style.borderColor = fieldErrors.password ? '#56C6D8' : '#DCE7F3')
                }
              />
              <Lock className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[#64748B]" />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#102638] cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              </button>
            </div>
            {fieldErrors.password && (
              <span className="text-[10px] text-[#C21872] mt-0.5 block">{fieldErrors.password}</span>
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
                        backgroundColor: step <= strength.score ? strength.color : '#DCE7F3',
                      }}
                    />
                  ))}
                </div>
                <div className="text-[9px] font-['JetBrains_Mono',monospace] text-[#64748B] flex justify-between">
                  <span>Strength: {strength.label}</span>
                  <span>PBKDF2-SHA256 Encrypted</span>
                </div>
              </div>
            )}
          </div>
        )}

        {mode === 'register' && (
          <div>
            <label className="block text-[10px] uppercase tracking-[0.14em] font-['JetBrains_Mono',monospace] text-[#64748B] mb-1">
              Confirm Password *
            </label>
            <input
              type="password"
              placeholder="••••••••••••"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full text-xs text-[#102638] px-3 py-2 outline-none font-['JetBrains_Mono',monospace]"
              style={{
                backgroundColor: '#FFFFFF',
                border: `1px solid ${fieldErrors.confirmPassword ? '#56C6D8' : '#DCE7F3'}`,
              }}
              onFocus={(e) => (e.currentTarget.style.borderColor = '#E83E91')}
              onBlur={(e) =>
                (e.currentTarget.style.borderColor = fieldErrors.confirmPassword
                  ? '#56C6D8'
                  : '#DCE7F3')
              }
            />
            {fieldErrors.confirmPassword && (
              <span className="text-[10px] text-[#C21872] mt-0.5 block">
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
            backgroundColor: '#E83E91',
            color: '#FFFFFF',
            border: 'none',
            opacity: isLoading ? 0.7 : 1,
          }}
          onMouseEnter={(e) => {
            if (!isLoading) e.currentTarget.style.backgroundColor = '#C21872';
          }}
          onMouseLeave={(e) => {
            if (!isLoading) e.currentTarget.style.backgroundColor = '#E83E91';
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
        className="pt-4 mt-5 text-center text-xs text-[#64748B]"
        style={{ borderTop: '1px solid #DCE7F3' }}
      >
        {mode === 'login' && (
          <p>
            New clinical investigator?{' '}
            <button
              onClick={() => switchMode('register')}
              className="text-[#E83E91] hover:underline font-medium cursor-pointer"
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
              className="text-[#E83E91] hover:underline font-medium cursor-pointer"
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
              className="text-[#E83E91] hover:underline font-medium cursor-pointer"
            >
              Back to sign in
            </button>
          </p>
        )}
      </div>
    </div>
  );
};
