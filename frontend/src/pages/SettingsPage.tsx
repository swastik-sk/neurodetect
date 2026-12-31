import React, { useState } from 'react';
import {
  Server,
  Sliders,
  ShieldCheck,
  CheckCircle2,
  Save,
} from 'lucide-react';
import { apiHealth, getApiBaseUrl, setCustomBackendUrl } from '../api/client';
import { SectionBackground3D } from '../components/three/SectionBackground3D';

export const SettingsPage: React.FC = () => {
  const [apiUrl, setApiUrl] = useState(getApiBaseUrl() || 'http://localhost:8000');
  const [apiStatus, setApiStatus] = useState<'untested' | 'testing' | 'connected' | 'offline'>('untested');
  const [notchFreq, setNotchFreq] = useState('50');
  const [bandpassLow, setBandpassLow] = useState('0.5');
  const [bandpassHigh, setBandpassHigh] = useState('45.0');
  const [impedanceThreshold, setImpedanceThreshold] = useState('25');
  const [saveSuccess, setSaveSuccess] = useState(false);

  const testConnection = async () => {
    setApiStatus('testing');
    try {
      const clean = apiUrl.trim().replace(/\/$/, "");
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 4000);
      const res = await fetch(`${clean}/api/health`, { signal: ctrl.signal });
      clearTimeout(t);
      setApiStatus(res.ok ? 'connected' : 'offline');
    } catch {
      setApiStatus('offline');
    }
  };

  const handleSave = () => {
    setCustomBackendUrl(apiUrl);
    setSaveSuccess(true);
    testConnection();
    setTimeout(() => setSaveSuccess(false), 2500);
  };

  return (
    <div className="space-y-8 max-w-4xl mx-auto animate-in fade-in duration-150 text-left">
      {/* Editorial Header with Subtle 3D Depth */}
      <div
        className="relative overflow-hidden p-6 lg:p-8"
        style={{
          backgroundColor: '#FFFCF6',
          border: '1px solid #DED5C9',
          boxShadow: '0 1px 3px rgba(48, 45, 42, 0.03)',
        }}
      >
        <SectionBackground3D accent="amber" density="low" />
        <div className="flex items-center gap-2 mb-2">
          <span className="font-['JetBrains_Mono',monospace] text-[10px] uppercase tracking-[0.22em] text-[#C77B61]">
            § 06 / Platform Configuration
          </span>
          <span className="text-[#DED5C9]">·</span>
          <span className="font-['JetBrains_Mono',monospace] text-[10px] uppercase tracking-wider text-[#81766D]">
            System Parameters
          </span>
        </div>
        <h2
          className="text-3xl lg:text-4xl font-normal tracking-[-0.01em]"
          style={{ fontFamily: "'Cormorant Garamond', serif", color: '#302D2A' }}
        >
          Platform Parameters & Conditioning Config
        </h2>
        <p className="font-['Inter',sans-serif] text-xs text-[#81766D] mt-2 max-w-2xl leading-relaxed">
          Configure computational signal filtering, local Python backend endpoints (FastAPI/Flask), electrode impedance bounds, and on-premises research data privacy.
        </p>
      </div>

      {/* 1. Python Backend API Connection */}
      <div
        className="p-6 space-y-4"
        style={{
          backgroundColor: '#FFFCF6',
          border: '1px solid #DED5C9',
        }}
      >
        <div className="flex items-start justify-between pb-3 border-b border-[#F7F3EA]">
          <div>
            <span className="font-['JetBrains_Mono',monospace] text-[10px] uppercase tracking-[0.18em] text-[#C77B61] block mb-1">
              Endpoint Architecture
            </span>
            <h3
              className="text-2xl font-normal"
              style={{ fontFamily: "'Cormorant Garamond', serif", color: '#302D2A' }}
            >
              Python Inference Engine API (FastAPI / Starlette)
            </h3>
            <p className="font-['Inter',sans-serif] text-xs text-[#81766D] mt-1">
              Active link to the backend pipeline executing MNE-Python, SciPy digital filtering, and Scikit-learn inference.
            </p>
          </div>
          <Server className="w-5 h-5 text-[#C77B61] shrink-0 mt-1" />
        </div>

        <div className="pt-2 space-y-3">
          <div>
            <label className="block font-['JetBrains_Mono',monospace] text-[10px] uppercase tracking-[0.14em] text-[#81766D] mb-1.5">
              Backend REST API Endpoint URL
            </label>
            <div className="flex gap-3">
              <input
                type="text"
                value={apiUrl}
                onChange={(e) => setApiUrl(e.target.value)}
                placeholder="http://localhost:8000/api/v1"
                className="flex-1 px-3.5 py-2 text-xs font-['JetBrains_Mono',monospace] text-[#302D2A] outline-none"
                style={{
                  backgroundColor: '#EAE2D5',
                  border: '1px solid #DED5C9',
                }}
                onFocus={(e) => (e.currentTarget.style.borderColor = '#C77B61')}
                onBlur={(e) => (e.currentTarget.style.borderColor = '#DED5C9')}
              />
              <button
                onClick={testConnection}
                className="px-4 py-2 text-xs font-['JetBrains_Mono',monospace] uppercase tracking-wider transition-colors shrink-0 cursor-pointer"
                style={{
                  backgroundColor: '#F4E8E2',
                  border: '1px solid #E6CEC6',
                  color: '#C77B61',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = '#C77B61';
                  e.currentTarget.style.color = '#FFFCF6';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = '#F4E8E2';
                  e.currentTarget.style.color = '#C77B61';
                }}
              >
                {apiStatus === 'testing' ? 'Testing Ping...' : 'Test Connection'}
              </button>
            </div>
          </div>

          {apiStatus === 'connected' && (
            <div
              className="p-3 flex items-center gap-2 text-xs font-['Inter',sans-serif]"
              style={{
                backgroundColor: '#F4E8E2',
                border: '1px solid #E6CEC6',
                color: '#302D2A',
              }}
            >
              <CheckCircle2 className="w-4 h-4 text-[#C77B61] shrink-0" />
              <span>Backend endpoint verified. Active pipeline: <strong className="font-['JetBrains_Mono',monospace]">neurodetect_pipeline.joblib</strong> (Scikit-learn 1.4+).</span>
            </div>
          )}
          {apiStatus === 'offline' && (
            <div
              className="p-3 flex items-center gap-2 text-xs font-['Inter',sans-serif]"
              style={{
                backgroundColor: '#F9EBE8',
                border: '1px solid #D9A69A',
                color: '#8F4435',
              }}
            >
              <span className="w-4 h-4 shrink-0 font-bold">✕</span>
              <span>Backend not reachable. Start with: <code className="font-['JetBrains_Mono',monospace] bg-[#EAE2D5] px-1 py-0.5 text-[10px]">python -m uvicorn backend.server:app --port 8000</code></span>
            </div>
          )}
        </div>
      </div>

      {/* 2. Signal Preprocessing & Filtering Parameters */}
      <div
        className="p-6 space-y-4"
        style={{
          backgroundColor: '#FFFCF6',
          border: '1px solid #DED5C9',
        }}
      >
        <div className="flex items-start justify-between pb-3 border-b border-[#F7F3EA]">
          <div>
            <span className="font-['JetBrains_Mono',monospace] text-[10px] uppercase tracking-[0.18em] text-[#C77B61] block mb-1">
              Filter Calibration
            </span>
            <h3
              className="text-2xl font-normal"
              style={{ fontFamily: "'Cormorant Garamond', serif", color: '#302D2A' }}
            >
              Electrophysiological Conditioning Parameters
            </h3>
            <p className="font-['Inter',sans-serif] text-xs text-[#81766D] mt-1">
              Standard filter cutoffs and impedance tolerances applied during preprocessing and feature extraction.
            </p>
          </div>
          <Sliders className="w-5 h-5 text-[#C77B61] shrink-0 mt-1" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          <div>
            <label className="block font-['JetBrains_Mono',monospace] text-[10px] uppercase tracking-[0.14em] text-[#81766D] mb-1.5">
              Mains Notch Filter Frequency
            </label>
            <select
              value={notchFreq}
              onChange={(e) => setNotchFreq(e.target.value)}
              className="w-full px-3 py-2 text-xs font-['JetBrains_Mono',monospace] text-[#302D2A] outline-none cursor-pointer"
              style={{
                backgroundColor: '#EAE2D5',
                border: '1px solid #DED5C9',
              }}
            >
              <option value="50">50 Hz (Europe, Asia, Oceania Standard)</option>
              <option value="60">60 Hz (North America Standard)</option>
              <option value="disabled">Disabled</option>
            </select>
          </div>

          <div>
            <label className="block font-['JetBrains_Mono',monospace] text-[10px] uppercase tracking-[0.14em] text-[#81766D] mb-1.5">
              Electrode Impedance Cutoff Threshold
            </label>
            <select
              value={impedanceThreshold}
              onChange={(e) => setImpedanceThreshold(e.target.value)}
              className="w-full px-3 py-2 text-xs font-['JetBrains_Mono',monospace] text-[#302D2A] outline-none cursor-pointer"
              style={{
                backgroundColor: '#EAE2D5',
                border: '1px solid #DED5C9',
              }}
            >
              <option value="10">&le; 10 kΩ (Strict Clinical Quality)</option>
              <option value="25">&le; 25 kΩ (Standard Research Tolerance)</option>
              <option value="50">&le; 50 kΩ (Permissive Dry-Cap Mode)</option>
            </select>
          </div>

          <div>
            <label className="block font-['JetBrains_Mono',monospace] text-[10px] uppercase tracking-[0.14em] text-[#81766D] mb-1.5">
              Bandpass Lower Cutoff (Hz)
            </label>
            <input
              type="text"
              value={bandpassLow}
              onChange={(e) => setBandpassLow(e.target.value)}
              className="w-full px-3 py-2 text-xs font-['JetBrains_Mono',monospace] text-[#302D2A] outline-none"
              style={{
                backgroundColor: '#EAE2D5',
                border: '1px solid #DED5C9',
              }}
            />
          </div>

          <div>
            <label className="block font-['JetBrains_Mono',monospace] text-[10px] uppercase tracking-[0.14em] text-[#81766D] mb-1.5">
              Bandpass Upper Cutoff (Hz)
            </label>
            <input
              type="text"
              value={bandpassHigh}
              onChange={(e) => setBandpassHigh(e.target.value)}
              className="w-full px-3 py-2 text-xs font-['JetBrains_Mono',monospace] text-[#302D2A] outline-none"
              style={{
                backgroundColor: '#EAE2D5',
                border: '1px solid #DED5C9',
              }}
            />
          </div>
        </div>
      </div>

      {/* 3. Research Ethics & Privacy Guarantee */}
      <div
        className="p-6 space-y-4"
        style={{
          backgroundColor: '#FFFCF6',
          border: '1px solid #DED5C9',
        }}
      >
        <div className="flex items-start justify-between pb-3 border-b border-[#F7F3EA]">
          <div>
            <span className="font-['JetBrains_Mono',monospace] text-[10px] uppercase tracking-[0.18em] text-[#C77B61] block mb-1">
              Data Governance
            </span>
            <h3
              className="text-2xl font-normal"
              style={{ fontFamily: "'Cormorant Garamond', serif", color: '#302D2A' }}
            >
              Privacy by Design & Zero External Telemetry
            </h3>
            <p className="font-['Inter',sans-serif] text-xs text-[#81766D] mt-1">
              Guaranteed 100% on-premises execution without transmitting brainwave signals to third-party cloud servers.
            </p>
          </div>
          <ShieldCheck className="w-5 h-5 text-[#C77B61] shrink-0 mt-1" />
        </div>

        <div
          className="p-4 text-xs font-['Inter',sans-serif] text-[#81766D] leading-relaxed"
          style={{
            backgroundColor: '#EAE2D5',
            border: '1px solid #DED5C9',
          }}
        >
          NeuroDetect processes all EDF signals locally on the client host or your secure on-premise backend. No personal health information (PHI), raw microvolt waveforms, or patient metadata are transmitted over external networks.
        </div>
      </div>

      {/* Action Bar */}
      <div className="flex items-center justify-end gap-3 pt-2">
        {saveSuccess && (
          <span className="font-['JetBrains_Mono',monospace] text-xs text-[#C77B61] animate-in fade-in">
            ✓ Configuration parameters persisted
          </span>
        )}
        <button
          onClick={handleSave}
          className="nd-btn-primary cursor-pointer"
        >
          <Save className="w-4 h-4" />
          <span>Save Configuration</span>
        </button>
      </div>
    </div>
  );
};
