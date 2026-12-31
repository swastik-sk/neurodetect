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
    if (!pass) return { score: 0, label: 'None', color: '#DED5C9' };
    let score = 0;
    if (pass.length >= 8) score++;
    if (pass.length >= 12) score++;
    if (/[A-Z]/.test(pass) && /[a-z]/.test(pass)) score++;
    if (/\d/.test(pass) || /[^A-Za-z0-9]/.test(pass)) score++;

    if (score <= 1) return { score: 1, label: 'Weak (8+ chars required)', color: '#D9A69A' };
    if (score === 2) return { score: 2, label: 'Moderate', color: '#D6B56D' };
    if (score === 3) return { score: 3, label: 'Strong', color: '#C77B61' };
    return { score: 4, label: 'Excellent (Institutional Grade)', color: '#C77B61' };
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
        backgroundColor: '#FFFCF6',
        border: '1px solid #DED5C9',
        boxShadow: '0 8px 30px rgba(48, 45, 42, 0.08)',
        color: '#302D2A',
        fontFamily: "'Inter', sans-serif",
      }}
    >
      {/* Top Bar: Back Button & Logo */}
      <div
        className="flex items-center justify-between pb-4 mb-5"
        style={{ borderBottom: '1px solid #DED5C9' }}
      >
        <button
          onClick={onCancel}
          className="flex items-center gap-1.5 text-xs transition-colors cursor-pointer text-[#81766D] hover:text-[#302D2A]"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Exit</span>
        </button>
        <NeuroLogo size="sm" theme="light" />
      </div>

      {/* Header Info */}
      <div className="mb-5">
        <div className="flex items-center justify-between gap-2 mb-1">
          <span className="font-['JetBrains_Mono',monospace] text-[10px] uppercase tracking-[0.2em] text-[#C77B61]">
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
                    ? '#F4E8E2'
                    : backendHealth.status === 'connecting'
                    ? '#F7F3EA'
                    : '#F9EBE8',
                color:
                  backendHealth.status === 'connected'
                    ? '#C77B61'
                    : backendHealth.status === 'connecting'
                    ? '#81766D'
                    : '#8F4435',
                border: `1px solid ${
                  backendHealth.status === 'connected'
                    ? '#E6CEC6'
                    : backendHealth.status === 'connecting'
                    ? '#DED5C9'
                    : '#D9A69A'
                }`,
              }}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  backendHealth.status === 'connected'
                    ? 'bg-[#C77B61]'
                    : backendHealth.status === 'connecting'
                    ? 'bg-[#81766D] animate-ping'
                    : 'bg-[#8F4435]'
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
              className="p-1 text-[#81766D] hover:text-[#302D2A] cursor-pointer"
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
              backgroundColor: '#EAE2D5',
              border: '1px solid #E6CEC6',
            }}
          >
            <div className="flex items-center justify-between">
              <span className="font-['JetBrains_Mono',monospace] text-[10px] uppercase tracking-wider text-[#C77B61] font-semibold flex items-center gap-1.5">
                <Link2 className="w-3.5 h-3.5" />
                Backend API Endpoint Configuration
              </span>
              <button
                type="button"
                onClick={() => setShowEndpointConfig(false)}
                className="text-[10px] text-[#81766D] hover:text-[#302D2A] cursor-pointer"
              >
                Close ✕
              </button>
            </div>

            <div>
              <label className="block text-[10px] font-['JetBrains_Mono',monospace] uppercase text-[#81766D] mb-1">
                API Base URL (Active: {getApiBaseUrl() || 'None'})
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={endpointInput}
                  onChange={(e) => setEndpointInput(e.target.value)}
                  placeholder="http://localhost:8000"
                  className="flex-1 px-2.5 py-1 text-xs font-['JetBrains_Mono',monospace] bg-white border border-[#DED5C9] text-[#302D2A] outline-none focus:border-[#C77B61]"
                />
                <button
                  type="button"
                  onClick={() => testEndpointUrl(endpointInput)}
                  disabled={isTestingEndpoint}
                  className="px-2.5 py-1 text-[10px] font-['JetBrains_Mono',monospace] uppercase tracking-wider bg-white border border-[#E6CEC6] text-[#C77B61] hover:bg-[#F4E8E2] cursor-pointer"
                >
                  {isTestingEndpoint ? 'Testing...' : 'Test'}
                </button>
                <button
                  type="button"
                  onClick={saveEndpoint}
                  className="px-2.5 py-1 text-[10px] font-['JetBrains_Mono',monospace] uppercase tracking-wider bg-[#C77B61] text-white hover:bg-[#B26850] cursor-pointer"
                >
                  Save & Connect
                </button>
              </div>
            </div>

            {endpointTestMsg && (
              <div
                className="p-2 text-[11px] font-['JetBrains_Mono',monospace]"
                style={{
                  backgroundColor: endpointTestMsg.ok ? '#F4E8E2' : '#F9EBE8',
                  color: endpointTestMsg.ok ? '#302D2A' : '#8F4435',
                  border: `1px solid ${endpointTestMsg.ok ? '#E6CEC6' : '#D9A69A'}`,
                }}
              >
                {endpointTestMsg.text}
              </div>
            )}

            <div className="flex items-center justify-between text-[10px] text-[#81766D] pt-1.5 border-t border-[#DED5C9]">
              <span>Run locally: <code className="text-[#302D2A] font-['JetBrains_Mono',monospace]">python -m backend.server</code></span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEndpointInput('http://localhost:8000');
                    testEndpointUrl('http://localhost:8000');
                  }}
                  className="text-[#C77B61] hover:underline cursor-pointer"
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
                  className="text-[#C77B61] hover:underline cursor-pointer"
                >
                  Render Cloud
                </button>
                <span>·</span>
                <button
                  type="button"
                  onClick={resetEndpoint}
                  className="text-[#81766D] hover:underline cursor-pointer"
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
              backgroundColor: backendHealth.status === 'unavailable' ? '#EAE2D5' : '#F9EBE8',
              border: `1px solid ${backendHealth.status === 'unavailable' ? '#DED5C9' : '#D9A69A'}`,
              color: backendHealth.status === 'unavailable' ? '#81766D' : '#8F4435',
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
              className="px-2 py-0.5 text-[9px] font-['JetBrains_Mono',monospace] uppercase tracking-wider bg-white border border-[#E6CEC6] text-[#C77B61] hover:bg-[#F4E8E2] shrink-0 cursor-pointer"
            >
              Configure
            </button>
          </div>
        )}

        <h2
          className="text-2xl font-normal tracking-[-0.01em]"
          style={{ fontFamily: "'Cormorant Garamond', serif", color: '#302D2A' }}
        >
          {mode === 'login' && 'Clinical Investigator Sign In'}
          {mode === 'register' && 'Institutional Investigator Registration'}
          {mode === 'forgot' && 'Reset Account Credentials'}
        </h2>
        <p className="text-xs text-[#81766D] mt-1 leading-relaxed">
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
            backgroundColor: '#EAE2D5',
            border: '1px solid #DED5C9',
          }}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="font-['JetBrains_Mono',monospace] text-[10px] uppercase tracking-wider text-[#C77B61] font-semibold">
              Authorized Test Credentials
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={fillDemo}
                className="px-2 py-0.5 text-[9px] font-['JetBrains_Mono',monospace] uppercase tracking-wider bg-white border border-[#E6CEC6] text-[#C77B61] hover:bg-[#F4E8E2] cursor-pointer"
              >
                Researcher Demo
              </button>
              <button
                type="button"
                onClick={fillAdmin}
                className="px-2 py-0.5 text-[9px] font-['JetBrains_Mono',monospace] uppercase tracking-wider bg-white border border-[#DED5C9] text-[#302D2A] hover:bg-[#EAE2D5] cursor-pointer"
              >
                Admin
              </button>
            </div>
          </div>
          <div className="text-[11px] font-['JetBrains_Mono',monospace] text-[#81766D] space-y-0.5">
            <div>
              <strong className="text-[#302D2A]">Researcher:</strong> demo@neurodetect.org · Password123!
            </div>
            <div>
              <strong className="text-[#302D2A]">Admin:</strong> admin@neurodetect.org · AdminSecure2026!
            </div>
          </div>
        </div>
      )}

      {/* Global Alerts */}
      {error && (
        <div
          className="mb-4 p-3 flex items-start gap-2.5 text-xs animate-in fade-in"
          style={{
            backgroundColor: '#F9EBE8',
            border: '1px solid #D9A69A',
            color: '#8F4435',
          }}
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#8F4435]" />
          <div className="space-y-1 text-left leading-relaxed">
            <span className="block">{error}</span>
            {error.includes('localhost:8000') && (
              <span className="text-[10px] font-['JetBrains_Mono',monospace] text-[#81766D] block mt-1">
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
            backgroundColor: '#F4E8E2',
            border: '1px solid #E6CEC6',
            color: '#302D2A',
          }}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#C77B61]" />
          <span className="leading-relaxed">{successNotice}</span>
        </div>
      )}

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-3.5">
        {mode === 'register' && (
          <>
            <div>
              <label className="block text-[10px] uppercase tracking-[0.14em] font-['JetBrains_Mono',monospace] text-[#81766D] mb-1">
                Full Name &amp; Academic Credentials *
              </label>
              <div className="relative">
                <input
                  type="text"
                  placeholder="e.g. Dr. Sharon Vance, MD, PhD"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full text-xs text-[#302D2A] px-3 py-2 outline-none pl-8"
                  style={{
                    backgroundColor: '#FFFCF6',
                    border: `1px solid ${fieldErrors.name ? '#D9A69A' : '#DED5C9'}`,
                  }}
                  onFocus={(e) => (e.currentTarget.style.borderColor = '#C77B61')}
                  onBlur={(e) =>
                    (e.currentTarget.style.borderColor = fieldErrors.name ? '#D9A69A' : '#DED5C9')
                  }
                />
                <UserIcon className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[#81766D]" />
              </div>
              {fieldErrors.name && (
                <span className="text-[10px] text-[#8F4435] mt-0.5 block">{fieldErrors.name}</span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] uppercase tracking-[0.14em] font-['JetBrains_Mono',monospace] text-[#81766D] mb-1">
                  Institution or Hospital *
                </label>
                <div className="relative">
                  <input
                    type="text"
                    placeholder="e.g. Harvard Medical School"
                    value={institution}
                    onChange={(e) => setInstitution(e.target.value)}
                    className="w-full text-xs text-[#302D2A] px-3 py-2 outline-none pl-8"
                    style={{
                      backgroundColor: '#FFFCF6',
                      border: `1px solid ${fieldErrors.institution ? '#D9A69A' : '#DED5C9'}`,
                    }}
                    onFocus={(e) => (e.currentTarget.style.borderColor = '#C77B61')}
                    onBlur={(e) =>
                      (e.currentTarget.style.borderColor = fieldErrors.institution
                        ? '#D9A69A'
                        : '#DED5C9')
                    }
                  />
                  <Building2 className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[#81766D]" />
                </div>
                {fieldErrors.institution && (
                  <span className="text-[10px] text-[#8F4435] mt-0.5 block">
                    {fieldErrors.institution}
                  </span>
                )}
              </div>

              <div>
                <label className="block text-[10px] uppercase tracking-[0.14em] font-['JetBrains_Mono',monospace] text-[#81766D] mb-1">
                  Professional Role
                </label>
                <input
                  type="text"
                  placeholder="e.g. Principal Investigator"
                  value={designation}
                  onChange={(e) => setDesignation(e.target.value)}
                  className="w-full text-xs text-[#302D2A] px-3 py-2 outline-none"
                  style={{
                    backgroundColor: '#FFFCF6',
                    border: '1px solid #DED5C9',
                  }}
                  onFocus={(e) => (e.currentTarget.style.borderColor = '#C77B61')}
                  onBlur={(e) => (e.currentTarget.style.borderColor = '#DED5C9')}
                />
              </div>
            </div>
          </>
        )}

        <div>
          <label className="block text-[10px] uppercase tracking-[0.14em] font-['JetBrains_Mono',monospace] text-[#81766D] mb-1">
            Institutional Email Address *
          </label>
          <div className="relative">
            <input
              type="email"
              placeholder="investigator@institution.org"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full text-xs text-[#302D2A] px-3 py-2 outline-none font-['JetBrains_Mono',monospace] pl-8"
              style={{
                backgroundColor: '#FFFCF6',
                border: `1px solid ${fieldErrors.email ? '#D9A69A' : '#DED5C9'}`,
              }}
              onFocus={(e) => (e.currentTarget.style.borderColor = '#C77B61')}
              onBlur={(e) =>
                (e.currentTarget.style.borderColor = fieldErrors.email ? '#D9A69A' : '#DED5C9')
              }
            />
            <Mail className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[#81766D]" />
          </div>
          {fieldErrors.email && (
            <span className="text-[10px] text-[#8F4435] mt-0.5 block">{fieldErrors.email}</span>
          )}
        </div>

        {mode !== 'forgot' && (
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-[10px] uppercase tracking-[0.14em] font-['JetBrains_Mono',monospace] text-[#81766D]">
                Password {mode === 'register' && '(min. 8 characters)'} *
              </label>
              {mode === 'login' && (
                <button
                  type="button"
                  onClick={() => switchMode('forgot')}
                  className="text-[10px] text-[#C77B61] hover:underline cursor-pointer"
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
                className="w-full text-xs text-[#302D2A] px-3 py-2 pr-9 outline-none font-['JetBrains_Mono',monospace] pl-8"
                style={{
                  backgroundColor: '#FFFCF6',
                  border: `1px solid ${fieldErrors.password ? '#D9A69A' : '#DED5C9'}`,
                }}
                onFocus={(e) => (e.currentTarget.style.borderColor = '#C77B61')}
                onBlur={(e) =>
                  (e.currentTarget.style.borderColor = fieldErrors.password ? '#D9A69A' : '#DED5C9')
                }
              />
              <Lock className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[#81766D]" />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#81766D] hover:text-[#302D2A] cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              </button>
            </div>
            {fieldErrors.password && (
              <span className="text-[10px] text-[#8F4435] mt-0.5 block">{fieldErrors.password}</span>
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
                        backgroundColor: step <= strength.score ? strength.color : '#DED5C9',
                      }}
                    />
                  ))}
                </div>
                <div className="text-[9px] font-['JetBrains_Mono',monospace] text-[#81766D] flex justify-between">
                  <span>Strength: {strength.label}</span>
                  <span>PBKDF2-SHA256 Encrypted</span>
                </div>
              </div>
            )}
          </div>
        )}

        {mode === 'register' && (
          <div>
            <label className="block text-[10px] uppercase tracking-[0.14em] font-['JetBrains_Mono',monospace] text-[#81766D] mb-1">
              Confirm Password *
            </label>
            <input
              type="password"
              placeholder="••••••••••••"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full text-xs text-[#302D2A] px-3 py-2 outline-none font-['JetBrains_Mono',monospace]"
              style={{
                backgroundColor: '#FFFCF6',
                border: `1px solid ${fieldErrors.confirmPassword ? '#D9A69A' : '#DED5C9'}`,
              }}
              onFocus={(e) => (e.currentTarget.style.borderColor = '#C77B61')}
              onBlur={(e) =>
                (e.currentTarget.style.borderColor = fieldErrors.confirmPassword
                  ? '#D9A69A'
                  : '#DED5C9')
              }
            />
            {fieldErrors.confirmPassword && (
              <span className="text-[10px] text-[#8F4435] mt-0.5 block">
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
            backgroundColor: '#C77B61',
            color: '#FFFCF6',
            border: 'none',
            opacity: isLoading ? 0.7 : 1,
          }}
          onMouseEnter={(e) => {
            if (!isLoading) e.currentTarget.style.backgroundColor = '#B26850';
          }}
          onMouseLeave={(e) => {
            if (!isLoading) e.currentTarget.style.backgroundColor = '#C77B61';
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
        className="pt-4 mt-5 text-center text-xs text-[#81766D]"
        style={{ borderTop: '1px solid #DED5C9' }}
      >
        {mode === 'login' && (
          <p>
            New clinical investigator?{' '}
            <button
              onClick={() => switchMode('register')}
              className="text-[#C77B61] hover:underline font-medium cursor-pointer"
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
              className="text-[#C77B61] hover:underline font-medium cursor-pointer"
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
              className="text-[#C77B61] hover:underline font-medium cursor-pointer"
            >
              Back to sign in
            </button>
          </p>
        )}
      </div>
    </div>
  );
};
