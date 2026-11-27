import React, { useState, useEffect, useRef } from 'react';
import { NeuroLogo } from '../components/NeuroLogo';
import { ArtisticBrainVisual } from '../components/ArtisticBrainVisual';
import type { PageView } from '../types';

interface LandingPageProps {
  onGetStarted: () => void;
  onNavigatePage: (page: PageView) => void;
  onSignIn?: () => void;
}

// ─── Animated EEG Waveform Row ────────────────────────────────────────────────
interface WaveRowProps {
  label: string;
  freq: string;
  range: string;
  phase: number;
  amplitude: number;
  color: string;
}

const EEGWaveRow: React.FC<WaveRowProps> = ({ label, freq, range, phase, amplitude, color }) => {
  const pathRef = useRef<SVGPathElement | null>(null);
  const frameRef = useRef<number>(0);
  const tRef = useRef<number>(phase);

  useEffect(() => {
    const animate = () => {
      tRef.current += 0.012;
      const t = tRef.current;
      const W = 420;
      const H = 48;
      const mid = H / 2;
      const pts: string[] = [];
      for (let x = 0; x <= W; x += 2) {
        const p = x / W;
        const y =
          mid -
          amplitude *
            (Math.sin(2 * Math.PI * p * 4 + t) * 0.6 +
              Math.sin(2 * Math.PI * p * 7 + t * 1.3) * 0.25 +
              Math.sin(2 * Math.PI * p * 2.5 + t * 0.7) * 0.15);
        pts.push(`${x === 0 ? 'M' : 'L'}${x},${y.toFixed(2)}`);
      }
      if (pathRef.current) {
        pathRef.current.setAttribute('d', pts.join(' '));
      }
      frameRef.current = requestAnimationFrame(animate);
    };
    frameRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frameRef.current);
  }, [amplitude, phase]);

  return (
    <div className="flex items-center gap-6 py-5 border-b border-[#1E3530]/40 group">
      {/* Left label column */}
      <div className="w-28 shrink-0">
        <div
          className="text-xs tracking-[0.2em] uppercase mb-0.5"
          style={{ fontFamily: "'JetBrains Mono', monospace", color: '#8A9E9A' }}
        >
          {freq}
        </div>
        <div
          className="text-sm font-light"
          style={{ fontFamily: "'Cormorant Garamond', serif", color: '#C8D6D3', letterSpacing: '0.03em' }}
        >
          {label}
        </div>
        <div
          className="text-[10px] mt-0.5"
          style={{ fontFamily: "'JetBrains Mono', monospace", color: '#4E6E6A' }}
        >
          {range}
        </div>
      </div>

      {/* Waveform */}
      <div className="flex-1 overflow-hidden" style={{ height: '48px' }}>
        <svg width="100%" height="48" viewBox="0 0 420 48" preserveAspectRatio="none">
          <path
            ref={pathRef}
            fill="none"
            stroke={color}
            strokeWidth="1.4"
            strokeLinecap="round"
            opacity="0.85"
          />
        </svg>
      </div>
    </div>
  );
};

// ─── Method Step ──────────────────────────────────────────────────────────────
interface MethodStepProps {
  num: string;
  title: string;
  desc: string;
  isLast?: boolean;
}

const MethodStep: React.FC<MethodStepProps> = ({ num, title, desc, isLast }) => (
  <div className={`flex gap-8 ${!isLast ? 'pb-10 border-b border-[#D8D3C8]' : ''}`}>
    <div
      className="text-6xl leading-none shrink-0 select-none w-20 text-right"
      style={{
        fontFamily: "'Cormorant Garamond', serif",
        fontWeight: 300,
        color: '#C0BAB0',
        letterSpacing: '-0.02em',
      }}
    >
      {num}
    </div>
    <div className="pt-2">
      <h3
        className="text-xl mb-2"
        style={{
          fontFamily: "'Cormorant Garamond', serif",
          fontWeight: 500,
          color: '#172321',
          letterSpacing: '0.01em',
        }}
      >
        {title}
      </h3>
      <p
        className="text-sm leading-relaxed"
        style={{ fontFamily: "'Inter', sans-serif", color: '#5A7470', fontWeight: 400 }}
      >
        {desc}
      </p>
    </div>
  </div>
);

// ─── Minimal Neural Diagram ───────────────────────────────────────────────────
const NeuralDiagram: React.FC = () => (
  <svg viewBox="0 0 400 300" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full max-w-sm opacity-70">
    {/* Thin connecting lines */}
    <line x1="80" y1="150" x2="160" y2="90" stroke="#768A79" strokeWidth="0.8" />
    <line x1="80" y1="150" x2="160" y2="150" stroke="#768A79" strokeWidth="0.8" />
    <line x1="80" y1="150" x2="160" y2="210" stroke="#768A79" strokeWidth="0.8" />
    <line x1="160" y1="90" x2="260" y2="60" stroke="#768A79" strokeWidth="0.8" />
    <line x1="160" y1="90" x2="260" y2="120" stroke="#768A79" strokeWidth="0.8" />
    <line x1="160" y1="150" x2="260" y2="120" stroke="#768A79" strokeWidth="0.8" />
    <line x1="160" y1="150" x2="260" y2="180" stroke="#768A79" strokeWidth="0.8" />
    <line x1="160" y1="210" x2="260" y2="180" stroke="#768A79" strokeWidth="0.8" />
    <line x1="160" y1="210" x2="260" y2="240" stroke="#768A79" strokeWidth="0.8" />
    <line x1="260" y1="60" x2="340" y2="100" stroke="#527C78" strokeWidth="0.8" />
    <line x1="260" y1="120" x2="340" y2="100" stroke="#527C78" strokeWidth="0.8" />
    <line x1="260" y1="120" x2="340" y2="150" stroke="#527C78" strokeWidth="0.8" />
    <line x1="260" y1="180" x2="340" y2="150" stroke="#527C78" strokeWidth="0.8" />
    <line x1="260" y1="180" x2="340" y2="200" stroke="#527C78" strokeWidth="0.8" />
    <line x1="260" y1="240" x2="340" y2="200" stroke="#527C78" strokeWidth="0.8" />
    {/* Input nodes */}
    <circle cx="80" cy="150" r="5" fill="none" stroke="#172321" strokeWidth="1.2" />
    {/* Hidden layer 1 */}
    <circle cx="160" cy="90" r="4" fill="none" stroke="#768A79" strokeWidth="1" />
    <circle cx="160" cy="150" r="4" fill="none" stroke="#768A79" strokeWidth="1" />
    <circle cx="160" cy="210" r="4" fill="none" stroke="#768A79" strokeWidth="1" />
    {/* Hidden layer 2 */}
    <circle cx="260" cy="60" r="4" fill="none" stroke="#527C78" strokeWidth="1" />
    <circle cx="260" cy="120" r="4" fill="none" stroke="#527C78" strokeWidth="1" />
    <circle cx="260" cy="180" r="4" fill="none" stroke="#527C78" strokeWidth="1" />
    <circle cx="260" cy="240" r="4" fill="none" stroke="#527C78" strokeWidth="1" />
    {/* Output nodes */}
    <circle cx="340" cy="100" r="5" fill="none" stroke="#172321" strokeWidth="1.2" />
    <circle cx="340" cy="150" r="5" fill="none" stroke="#172321" strokeWidth="1.2" />
    <circle cx="340" cy="200" r="5" fill="none" stroke="#172321" strokeWidth="1.2" />
    {/* Labels */}
    <text x="20" y="154" fill="#768A79" fontSize="9" fontFamily="'JetBrains Mono', monospace" letterSpacing="0.08em">INPUT</text>
    <text x="354" y="104" fill="#527C78" fontSize="9" fontFamily="'JetBrains Mono', monospace" letterSpacing="0.05em">MCI</text>
    <text x="354" y="154" fill="#527C78" fontSize="9" fontFamily="'JetBrains Mono', monospace" letterSpacing="0.05em">AD</text>
    <text x="354" y="204" fill="#527C78" fontSize="9" fontFamily="'JetBrains Mono', monospace" letterSpacing="0.05em">CTL</text>
    {/* Thin baseline */}
    <line x1="20" y1="270" x2="380" y2="270" stroke="#D8D3C8" strokeWidth="0.5" />
    <text x="20" y="284" fill="#B0A898" fontSize="8" fontFamily="'JetBrains Mono', monospace" letterSpacing="0.08em">FIG. 03 — CLASSIFICATION ARCHITECTURE</text>
  </svg>
);


// ─── Main Landing Page ────────────────────────────────────────────────────────
export const LandingPage: React.FC<LandingPageProps> = ({ onGetStarted, onNavigatePage, onSignIn }) => {
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 50);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const eegRows: WaveRowProps[] = [
    { label: 'Alpha', freq: '8–13 Hz', range: 'Relaxed awareness', phase: 0.0, amplitude: 14, color: '#768A79' },
    { label: 'Beta', freq: '13–30 Hz', range: 'Active cognition', phase: 1.2, amplitude: 10, color: '#527C78' },
    { label: 'Theta', freq: '4–8 Hz', range: 'Memory encoding', phase: 2.4, amplitude: 17, color: '#8A9E9A' },
    { label: 'Delta', freq: '0.5–4 Hz', range: 'Deep processes', phase: 3.6, amplitude: 20, color: '#4E6E6A' },
  ];

  return (
    <div
      className="min-h-screen overflow-x-hidden selection:bg-[#527C78] selection:text-white"
      style={{ background: '#F4F1EA', color: '#172321', fontFamily: "'Inter', sans-serif" }}
    >
      {/* ─── NAVIGATION ──────────────────────────────────────────────────────── */}
      <header
        className="fixed top-0 left-0 right-0 z-50 transition-all duration-500"
        style={{
          background: isScrolled ? 'rgba(244,241,234,0.92)' : 'transparent',
          borderBottom: isScrolled ? '1px solid rgba(23,35,33,0.08)' : '1px solid transparent',
          backdropFilter: isScrolled ? 'blur(12px)' : 'none',
        }}
      >
        <div className="max-w-7xl mx-auto px-6 sm:px-10 h-16 flex items-center justify-between">
          <div className="cursor-pointer" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
            <NeuroLogo size="sm" theme="light" />
          </div>

          {/* Nav links */}
          <nav className="hidden md:flex items-center gap-8">
            {(['Science', 'Platform', 'Method', 'About'] as const).map((item) => (
              <a
                key={item}
                href={`#${item.toLowerCase()}`}
                className="text-xs tracking-widest uppercase transition-colors duration-200"
                style={{
                  fontFamily: "'JetBrains Mono', monospace",
                  color: '#5A7470',
                  letterSpacing: '0.12em',
                }}
                onMouseEnter={(e) => ((e.target as HTMLElement).style.color = '#172321')}
                onMouseLeave={(e) => ((e.target as HTMLElement).style.color = '#5A7470')}
              >
                {item}
              </a>
            ))}
          </nav>

          {/* CTA buttons */}
          <div className="flex items-center gap-4">
            <button
              onClick={onSignIn ?? onGetStarted}
              className="hidden sm:block text-xs tracking-widest uppercase transition-colors duration-200"
              style={{
                fontFamily: "'JetBrains Mono', monospace",
                color: '#768A79',
                letterSpacing: '0.1em',
              }}
            >
              Sign In
            </button>
            <button
              onClick={onGetStarted}
              className="text-xs tracking-widest uppercase px-5 py-2 transition-all duration-200"
              style={{
                fontFamily: "'JetBrains Mono', monospace",
                color: '#172321',
                border: '1px solid rgba(23,35,33,0.35)',
                letterSpacing: '0.1em',
              }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLElement).style.background = '#172321';
                (e.currentTarget as HTMLElement).style.color = '#F4F1EA';
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLElement).style.background = 'transparent';
                (e.currentTarget as HTMLElement).style.color = '#172321';
              }}
            >
              Open Platform
            </button>
          </div>
        </div>
      </header>

      {/* ─── HERO SECTION ────────────────────────────────────────────────────── */}
      <section
        id="hero"
        className="min-h-screen flex items-center pt-16"
        style={{ background: '#F4F1EA' }}
      >
        <div className="max-w-7xl mx-auto px-6 sm:px-10 w-full">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center py-20">

            {/* Left: Editorial text */}
            <div className="flex flex-col gap-8">
              {/* Edition label */}
              <div
                className="inline-flex items-center gap-2"
                style={{ fontFamily: "'JetBrains Mono', monospace", color: '#768A79', fontSize: '10px', letterSpacing: '0.2em' }}
              >
                <span
                  style={{
                    display: 'inline-block',
                    width: '20px',
                    height: '1px',
                    background: '#768A79',
                  }}
                />
                RESEARCH PROTOTYPE — v2.1
              </div>

              {/* Large editorial heading */}
              <h1
                style={{
                  fontFamily: "'Cormorant Garamond', serif",
                  fontWeight: 400,
                  fontSize: 'clamp(3rem, 6vw, 5.5rem)',
                  lineHeight: 1.08,
                  letterSpacing: '-0.01em',
                  color: '#172321',
                }}
              >
                Reading the<br />
                language<br />
                <span style={{ color: '#527C78', fontStyle: 'italic' }}>of the brain.</span>
              </h1>

              {/* Thin divider */}
              <div style={{ width: '48px', height: '1px', background: '#C0BAB0' }} />

              {/* Body text */}
              <p
                style={{
                  fontFamily: "'Inter', sans-serif",
                  fontWeight: 400,
                  fontSize: '0.9rem',
                  lineHeight: 1.75,
                  color: '#5A7470',
                  maxWidth: '420px',
                }}
              >
                An exploration of EEG signal processing, computational neuroscience,
                and machine learning in Alzheimer's disease research. Designed for
                clinicians and researchers who need clarity, not noise.
              </p>

              {/* CTA buttons */}
              <div className="flex flex-wrap items-center gap-5 mt-2">
                <button
                  onClick={onGetStarted}
                  className="flex items-center gap-2 px-7 py-3 text-sm transition-all duration-200"
                  style={{
                    fontFamily: "'Inter', sans-serif",
                    fontWeight: 500,
                    color: '#F4F1EA',
                    background: '#172321',
                    letterSpacing: '0.02em',
                  }}
                  onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.background = '#2C4A46')}
                  onMouseLeave={(e) => ((e.currentTarget as HTMLElement).style.background = '#172321')}
                >
                  Explore the Platform
                  <span style={{ fontSize: '1rem' }}>→</span>
                </button>

                <button
                  onClick={() => document.getElementById('science')?.scrollIntoView({ behavior: 'smooth' })}
                  className="flex items-center gap-2 text-sm transition-colors duration-200"
                  style={{
                    fontFamily: "'Inter', sans-serif",
                    fontWeight: 400,
                    color: '#768A79',
                  }}
                  onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.color = '#172321')}
                  onMouseLeave={(e) => ((e.currentTarget as HTMLElement).style.color = '#768A79')}
                >
                  Discover the Science
                  <span style={{ fontSize: '0.9rem', opacity: 0.6 }}>↓</span>
                </button>
              </div>

              {/* Thin caption */}
              <div
                style={{
                  fontFamily: "'JetBrains Mono', monospace",
                  fontSize: '9px',
                  color: '#B0A898',
                  letterSpacing: '0.15em',
                  marginTop: '8px',
                }}
              >
                EEG SIGNAL PROCESSING · ALZHEIMER'S SCREENING RESEARCH
              </div>
            </div>

            {/* Right: Artistic brain visual */}
            <div className="flex justify-center lg:justify-end relative">
              <div
                style={{
                  width: 'clamp(320px, 45vw, 560px)',
                  height: 'clamp(320px, 45vw, 560px)',
                  position: 'relative',
                }}
              >
                <ArtisticBrainVisual />
                {/* Scientific caption */}
                <div
                  className="absolute bottom-0 left-0"
                  style={{
                    fontFamily: "'JetBrains Mono', monospace",
                    fontSize: '8px',
                    color: '#B0A898',
                    letterSpacing: '0.15em',
                  }}
                >
                  FIG. 01 — BILATERAL CORTICAL LATTICE
                </div>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* ─── SCROLL INDICATOR ────────────────────────────────────────────────── */}
      <div
        className="flex justify-center pb-8"
        style={{ marginTop: '-2rem' }}
      >
        <div
          className="flex flex-col items-center gap-1 opacity-40"
          style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: '8px', letterSpacing: '0.2em', color: '#768A79' }}
        >
          <span>SCROLL</span>
          <div
            style={{
              width: '1px',
              height: '24px',
              background: 'linear-gradient(to bottom, #768A79, transparent)',
            }}
          />
        </div>
      </div>

      {/* ─── SECTION: THE SIGNAL ─────────────────────────────────────────────── */}
      <section
        id="science"
        style={{ background: '#101B19', paddingTop: '100px', paddingBottom: '100px' }}
      >
        <div className="max-w-7xl mx-auto px-6 sm:px-10">

          {/* Section label */}
          <div
            className="mb-16 flex items-center gap-3"
            style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: '10px', color: '#4E7A74', letterSpacing: '0.2em' }}
          >
            <span>§ 01</span>
            <span style={{ width: '32px', height: '1px', background: '#2C4A44', display: 'inline-block' }} />
            <span>THE SIGNAL</span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-start">

            {/* Left: Heading */}
            <div>
              <h2
                style={{
                  fontFamily: "'Cormorant Garamond', serif",
                  fontWeight: 400,
                  fontSize: 'clamp(2rem, 4vw, 3.5rem)',
                  lineHeight: 1.2,
                  color: '#E8E2D6',
                  letterSpacing: '-0.01em',
                }}
              >
                Every thought.<br />
                Every memory.<br />
                <span style={{ color: '#768A79', fontStyle: 'italic' }}>Every signal.</span>
              </h2>

              <div style={{ width: '40px', height: '1px', background: '#2C4A44', margin: '28px 0' }} />

              <p
                style={{
                  fontFamily: "'Inter', sans-serif",
                  fontWeight: 400,
                  fontSize: '0.875rem',
                  lineHeight: 1.8,
                  color: '#6B8F8A',
                  maxWidth: '360px',
                }}
              >
                The human brain generates measurable electrical fields with every cognitive act.
                EEG captures these patterns as rhythmic waveforms — windows into the underlying
                neural architecture. Alzheimer's disrupts these rhythms in characteristic ways.
              </p>
            </div>

            {/* Right: Animated EEG waveforms */}
            <div>
              <div
                className="mb-4"
                style={{
                  fontFamily: "'JetBrains Mono', monospace",
                  fontSize: '8px',
                  color: '#3A5E58',
                  letterSpacing: '0.2em',
                }}
              >
                FIG. 02 — CEREBRAL OSCILLATION BANDS
              </div>
              {eegRows.map((row) => (
                <EEGWaveRow key={row.label} {...row} />
              ))}
            </div>

          </div>
        </div>
      </section>

      {/* ─── SECTION: THE METHOD ─────────────────────────────────────────────── */}
      <section
        id="method"
        style={{ background: '#F4F1EA', paddingTop: '100px', paddingBottom: '100px' }}
      >
        <div className="max-w-7xl mx-auto px-6 sm:px-10">

          {/* Section label */}
          <div
            className="mb-16 flex items-center gap-3"
            style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: '10px', color: '#8A9E9A', letterSpacing: '0.2em' }}
          >
            <span>§ 02</span>
            <span style={{ width: '32px', height: '1px', background: '#D8D3C8', display: 'inline-block' }} />
            <span>THE METHOD</span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-20 items-start">

            {/* Left: Heading */}
            <div className="sticky top-24">
              <h2
                style={{
                  fontFamily: "'Cormorant Garamond', serif",
                  fontWeight: 400,
                  fontSize: 'clamp(2rem, 3.5vw, 3rem)',
                  lineHeight: 1.2,
                  color: '#172321',
                  letterSpacing: '-0.01em',
                }}
              >
                A systematic<br />
                approach to<br />
                <span style={{ fontStyle: 'italic', color: '#527C78' }}>signal analysis.</span>
              </h2>

              <div style={{ width: '40px', height: '1px', background: '#C0BAB0', margin: '24px 0' }} />

              <p
                style={{
                  fontFamily: "'Inter', sans-serif",
                  fontSize: '0.85rem',
                  lineHeight: 1.8,
                  color: '#5A7470',
                }}
              >
                Each EEG recording passes through a carefully designed processing pipeline
                before reaching the classification stage.
              </p>
            </div>

            {/* Right: Numbered steps */}
            <div id="platform" className="flex flex-col gap-10">
              <MethodStep
                num="01"
                title="EEG Recording"
                desc="Multi-channel electroencephalography data is captured using standardized 10-20 placement protocol at clinical-grade sampling rates (256 Hz)."
              />
              <MethodStep
                num="02"
                title="Signal Conditioning"
                desc="Raw signals undergo bandpass filtering (0.5–45 Hz), artifact rejection, and Independent Component Analysis to remove eye-blink and muscle artefacts."
              />
              <MethodStep
                num="03"
                title="Feature Extraction"
                desc="Spectral power ratios, coherence measures, and time-frequency features are computed across delta, theta, alpha, and beta bands."
              />
              <MethodStep
                num="04"
                title="Machine Learning"
                desc="A trained ensemble classifier analyzes extracted features and generates probability scores for Alzheimer's-related signal deviations."
              />
              <MethodStep
                num="05"
                title="Research Output"
                desc="Results are presented as structured reports with confidence intervals and annotated signal visualizations, suitable for clinical review."
                isLast
              />
            </div>

          </div>
        </div>
      </section>

      {/* ─── SECTION: THE ARCHITECTURE ───────────────────────────────────────── */}
      <section
        id="science-arch"
        style={{ background: '#E9E6DF', paddingTop: '100px', paddingBottom: '100px' }}
      >
        <div className="max-w-7xl mx-auto px-6 sm:px-10">

          {/* Section label */}
          <div
            className="mb-16 flex items-center gap-3"
            style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: '10px', color: '#8A9E9A', letterSpacing: '0.2em' }}
          >
            <span>§ 03</span>
            <span style={{ width: '32px', height: '1px', background: '#C8C3BA', display: 'inline-block' }} />
            <span>THE ARCHITECTURE</span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">

            {/* Left: Neural diagram */}
            <div className="flex flex-col items-start gap-4">
              <NeuralDiagram />
            </div>

            {/* Right: Editorial text */}
            <div>
              <h2
                style={{
                  fontFamily: "'Cormorant Garamond', serif",
                  fontWeight: 400,
                  fontSize: 'clamp(2rem, 3vw, 2.75rem)',
                  lineHeight: 1.2,
                  color: '#172321',
                  letterSpacing: '-0.01em',
                  marginBottom: '24px',
                }}
              >
                Interpretable models for<br />
                <span style={{ fontStyle: 'italic', color: '#527C78' }}>clinical research contexts.</span>
              </h2>

              {/* Key points as plain text with thin rules */}
              {[
                ['Input Dimensionality', 'Multi-band spectral features extracted from 19-channel EEG recordings.'],
                ['Classification Target', 'Three-class output: Alzheimer\'s, Mild Cognitive Impairment, and healthy controls.'],
                ['Model Interpretability', 'SHAP-based feature importance maps allow researchers to trace predictions back to specific spectral signatures.'],
                ['Validation Protocol', 'Leave-one-subject-out cross-validation on independent dataset cohorts.'],
              ].map(([title, body]) => (
                <div
                  key={title}
                  style={{
                    borderTop: '1px solid #C8C3BA',
                    paddingTop: '16px',
                    paddingBottom: '16px',
                  }}
                >
                  <div
                    style={{
                      fontFamily: "'JetBrains Mono', monospace",
                      fontSize: '9px',
                      letterSpacing: '0.15em',
                      color: '#8A9E9A',
                      marginBottom: '6px',
                    }}
                  >
                    {title.toUpperCase()}
                  </div>
                  <div
                    style={{
                      fontFamily: "'Inter', sans-serif",
                      fontSize: '0.85rem',
                      lineHeight: 1.7,
                      color: '#4A6560',
                    }}
                  >
                    {body}
                  </div>
                </div>
              ))}
            </div>

          </div>
        </div>
      </section>

      {/* ─── SECTION: ABOUT THE RESEARCH ─────────────────────────────────────── */}
      <section
        id="about"
        style={{ background: '#101B19', paddingTop: '100px', paddingBottom: '100px' }}
      >
        <div className="max-w-5xl mx-auto px-6 sm:px-10">

          {/* Section label */}
          <div
            className="mb-16 flex items-center gap-3"
            style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: '10px', color: '#4E7A74', letterSpacing: '0.2em' }}
          >
            <span>§ 04</span>
            <span style={{ width: '32px', height: '1px', background: '#2C4A44', display: 'inline-block' }} />
            <span>ABOUT THE RESEARCH</span>
          </div>

          <h2
            style={{
              fontFamily: "'Cormorant Garamond', serif",
              fontWeight: 400,
              fontSize: 'clamp(2rem, 4vw, 3.5rem)',
              lineHeight: 1.2,
              color: '#E8E2D6',
              letterSpacing: '-0.01em',
              marginBottom: '48px',
            }}
          >
            Where neuroscience<br />
            <span style={{ fontStyle: 'italic', color: '#768A79' }}>meets computation.</span>
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
            <div>
              <p
                style={{
                  fontFamily: "'Inter', sans-serif",
                  fontSize: '0.9rem',
                  lineHeight: 1.85,
                  color: '#6B8F8A',
                  marginBottom: '20px',
                }}
              >
                NeuroDetect is a research prototype developed to explore the clinical
                utility of EEG-based biomarkers in Alzheimer's disease screening. The
                project integrates established signal processing methods with modern
                machine learning to produce a lightweight, interpretable diagnostic aid.
              </p>
              <p
                style={{
                  fontFamily: "'Inter', sans-serif",
                  fontSize: '0.9rem',
                  lineHeight: 1.85,
                  color: '#6B8F8A',
                }}
              >
                It is intended as a research exploration tool, not a certified medical
                device. The analysis outputs are designed to assist qualified researchers
                in hypothesis generation and study design.
              </p>
            </div>

            {/* Citation block */}
            <div>
              <div
                style={{
                  borderLeft: '2px solid #2C4A44',
                  paddingLeft: '20px',
                  marginBottom: '24px',
                }}
              >
                <p
                  style={{
                    fontFamily: "'Cormorant Garamond', serif",
                    fontStyle: 'italic',
                    fontSize: '1.1rem',
                    lineHeight: 1.7,
                    color: '#C8D6D3',
                    marginBottom: '10px',
                  }}
                >
                  "EEG-based biomarkers offer a non-invasive, cost-effective pathway
                  to early identification of neurological degeneration — a critical
                  window for future therapeutic intervention."
                </p>
                <div
                  style={{
                    fontFamily: "'JetBrains Mono', monospace",
                    fontSize: '8px',
                    color: '#4E7A74',
                    letterSpacing: '0.1em',
                  }}
                >
                  RESEARCH RATIONALE · NEURODETECT PROJECT
                </div>
              </div>

              {/* Stat lines */}
              {[
                ['~50M', 'people affected by Alzheimer\'s globally'],
                ['5–7 yr', 'typical pre-diagnostic window for intervention'],
                ['82%', 'mean classification accuracy in research validation'],
              ].map(([stat, label]) => (
                <div
                  key={stat}
                  className="flex items-baseline gap-4 py-3"
                  style={{ borderBottom: '1px solid #1E3530' }}
                >
                  <span
                    style={{
                      fontFamily: "'Cormorant Garamond', serif",
                      fontWeight: 500,
                      fontSize: '1.5rem',
                      color: '#C8D6D3',
                      minWidth: '64px',
                    }}
                  >
                    {stat}
                  </span>
                  <span
                    style={{
                      fontFamily: "'Inter', sans-serif",
                      fontSize: '0.8rem',
                      color: '#4E7A74',
                    }}
                  >
                    {label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ─── CLOSING CTA SECTION ─────────────────────────────────────────────── */}
      <section
        style={{ background: '#F4F1EA', paddingTop: '120px', paddingBottom: '120px' }}
      >
        <div className="max-w-5xl mx-auto px-6 sm:px-10 text-center">
          <div
            style={{
              fontFamily: "'JetBrains Mono', monospace",
              fontSize: '10px',
              color: '#8A9E9A',
              letterSpacing: '0.2em',
              marginBottom: '32px',
            }}
          >
            BEGIN YOUR ANALYSIS
          </div>

          <h2
            style={{
              fontFamily: "'Cormorant Garamond', serif",
              fontWeight: 400,
              fontSize: 'clamp(2.5rem, 6vw, 5rem)',
              lineHeight: 1.1,
              color: '#172321',
              letterSpacing: '-0.02em',
              marginBottom: '24px',
            }}
          >
            Every signal<br />
            <span style={{ fontStyle: 'italic', color: '#527C78' }}>tells a story.</span>
          </h2>

          <p
            style={{
              fontFamily: "'Inter', sans-serif",
              fontSize: '0.9rem',
              color: '#768A79',
              lineHeight: 1.7,
              marginBottom: '48px',
              maxWidth: '480px',
              marginLeft: 'auto',
              marginRight: 'auto',
            }}
          >
            Upload an EEG recording and receive a structured analysis report
            within seconds. No prior signal processing expertise required.
          </p>

          <button
            onClick={onGetStarted}
            className="inline-flex items-center gap-3 px-10 py-4 text-sm transition-all duration-300"
            style={{
              fontFamily: "'Inter', sans-serif",
              fontWeight: 500,
              color: '#F4F1EA',
              background: '#172321',
              letterSpacing: '0.03em',
            }}
            onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.background = '#2C4A46')}
            onMouseLeave={(e) => ((e.currentTarget as HTMLElement).style.background = '#172321')}
          >
            Open the Platform
            <span style={{ fontSize: '1.1rem' }}>→</span>
          </button>
        </div>
      </section>

      {/* ─── FOOTER ──────────────────────────────────────────────────────────── */}
      <footer style={{ background: '#E9E6DF', borderTop: '1px solid #D8D3C8', paddingTop: '64px', paddingBottom: '48px' }}>
        <div className="max-w-7xl mx-auto px-6 sm:px-10">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-10 mb-12">

            {/* Brand column */}
            <div className="md:col-span-1">
              <NeuroLogo size="sm" theme="stone" />
              <p
                style={{
                  fontFamily: "'Inter', sans-serif",
                  fontSize: '0.8rem',
                  lineHeight: 1.7,
                  color: '#768A79',
                  marginTop: '16px',
                }}
              >
                EEG-based Alzheimer's screening research platform. Research prototype.
              </p>
            </div>

            {/* Navigation */}
            <div>
              <div
                style={{
                  fontFamily: "'JetBrains Mono', monospace",
                  fontSize: '8px',
                  letterSpacing: '0.2em',
                  color: '#8A9E9A',
                  marginBottom: '14px',
                }}
              >
                NAVIGATION
              </div>
              {[
                { label: 'Dashboard', action: () => onNavigatePage('dashboard') },
                { label: 'EEG Analysis', action: () => onNavigatePage('analysis') },
                { label: 'Results', action: () => onNavigatePage('results') },
                { label: 'History', action: () => onNavigatePage('history') },
              ].map(({ label, action }) => (
                <button
                  key={label}
                  onClick={action}
                  className="block text-left w-full mb-2 transition-colors duration-200"
                  style={{
                    fontFamily: "'Inter', sans-serif",
                    fontSize: '0.825rem',
                    color: '#5A7470',
                    background: 'none',
                    border: 'none',
                    padding: 0,
                    cursor: 'pointer',
                  }}
                  onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.color = '#172321')}
                  onMouseLeave={(e) => ((e.currentTarget as HTMLElement).style.color = '#5A7470')}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Methodology */}
            <div>
              <div
                style={{
                  fontFamily: "'JetBrains Mono', monospace",
                  fontSize: '8px',
                  letterSpacing: '0.2em',
                  color: '#8A9E9A',
                  marginBottom: '14px',
                }}
              >
                METHODOLOGY
              </div>
              {['Signal Preprocessing', 'Feature Extraction', 'ML Classification', 'Report Generation'].map((item) => (
                <div
                  key={item}
                  style={{
                    fontFamily: "'Inter', sans-serif",
                    fontSize: '0.825rem',
                    color: '#8A9E9A',
                    marginBottom: '8px',
                  }}
                >
                  {item}
                </div>
              ))}
            </div>

            {/* Disclaimer */}
            <div>
              <div
                style={{
                  fontFamily: "'JetBrains Mono', monospace",
                  fontSize: '8px',
                  letterSpacing: '0.2em',
                  color: '#8A9E9A',
                  marginBottom: '14px',
                }}
              >
                DISCLAIMER
              </div>
              <p
                style={{
                  fontFamily: "'Inter', sans-serif",
                  fontSize: '0.75rem',
                  lineHeight: 1.7,
                  color: '#8A9E9A',
                }}
              >
                NeuroDetect is a research prototype and is <strong>not a certified medical device</strong>.
                It is not intended for clinical diagnosis, treatment, or medical decision-making.
                All outputs are for research purposes only.
              </p>
            </div>

          </div>

          {/* Footer base */}
          <div
            style={{
              borderTop: '1px solid #D0CBBf',
              paddingTop: '24px',
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <span
              style={{
                fontFamily: "'JetBrains Mono', monospace",
                fontSize: '8px',
                color: '#B0A898',
                letterSpacing: '0.15em',
              }}
            >
              NEURODETECT · RESEARCH PROTOTYPE · 2024
            </span>
            <span
              style={{
                fontFamily: "'JetBrains Mono', monospace",
                fontSize: '8px',
                color: '#B0A898',
                letterSpacing: '0.1em',
              }}
            >
              EEG SIGNAL PROCESSING · COMPUTATIONAL NEUROSCIENCE
            </span>
          </div>
        </div>
      </footer>

    </div>
  );
};
