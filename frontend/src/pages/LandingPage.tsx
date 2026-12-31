import React, { useState, useEffect } from 'react';
import { ArrowRight, ArrowDown, Activity, Brain, Layers, FileText, History, BarChart3, Menu, X } from 'lucide-react';
import { NeuroLogo } from '../components/NeuroLogo';
import { NeuralNetwork3D } from '../components/three/NeuralNetwork3D';
import { BrainVisualization3D } from '../components/three/BrainVisualization3D';
import { Interactive3DCard } from '../components/three/MotionPrimitives';
import type { PageView } from '../types';

interface LandingPageProps {
  onExplorePlatform: (targetPage?: PageView) => void;
  onSignIn?: () => void;
  isAuthenticated?: boolean;
}

const PIPELINE_STEPS = [
  {
    id: 'acquisition',
    num: '01',
    title: 'EEG Signal Acquisition',
    desc: 'Multi-channel 10-20 resting-state electrophysiological capture (EDF / CSV) with electrode impedance auditing.',
    region: 'frontal',
    metric: '16-Ch · 256 Hz',
  },
  {
    id: 'preprocessing',
    num: '02',
    title: 'Signal Preprocessing',
    desc: '50 Hz notch line-noise suppression and zero-phase 4th-order Butterworth bandpass filtering (0.5–45 Hz).',
    region: 'central',
    metric: 'Zero-Phase IIR',
  },
  {
    id: 'extraction',
    num: '03',
    title: 'Feature Extraction',
    desc: 'Welch Power Spectral Density across Delta, Theta, Alpha, Beta, and Gamma bands plus Theta/Beta ratios.',
    region: 'parietal',
    metric: '5 Spectral Bands',
  },
  {
    id: 'analysis',
    num: '04',
    title: 'ML Analysis',
    desc: 'Participant-grouped Random Forest inference (GroupKFold CV) integrating cognitive and volumetric biomarkers.',
    region: 'occipital',
    metric: '96.2% Balanced Acc',
  },
  {
    id: 'visualization',
    num: '05',
    title: 'Interactive Visualization',
    desc: 'Synchronized multi-lead waveform station and 3D cortical spatial mapping for rapid clinical inspection.',
    region: 'all',
    metric: 'Real-Time Canvas',
  },
  {
    id: 'insight',
    num: '06',
    title: 'Insight Generation',
    desc: 'Explainable classification dossier with cohort percentile context and structured JSON audit export.',
    region: 'all',
    metric: 'XAI Audit Ready',
  },
];

export const LandingPage: React.FC<LandingPageProps> = ({
  onExplorePlatform,
  onSignIn,
  isAuthenticated = false,
}) => {
  const [scrollProgress, setScrollProgress] = useState(0);
  const [isEntering, setIsEntering] = useState(false);
  const [activePipelineIdx, setActivePipelineIdx] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const docHeight = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      setScrollProgress(Math.min(1, Math.max(0, window.scrollY / docHeight)));
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setActivePipelineIdx((prev) => (prev + 1) % PIPELINE_STEPS.length);
    }, 3600);
    return () => clearInterval(timer);
  }, []);

  const triggerExplore = (target: PageView = 'dashboard') => {
    if (isEntering) return;
    setIsEntering(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setTimeout(() => {
      onExplorePlatform(target);
      setIsEntering(false);
    }, 680);
  };

  const scrollToSection = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  const activeStep = PIPELINE_STEPS[activePipelineIdx];

  return (
    <div
      className="min-h-screen relative overflow-x-hidden"
      style={{
        backgroundColor: '#F7F3EA',
        color: '#302D2A',
        fontFamily: "'Inter', sans-serif",
      }}
    >
      {/* 1. Minimal Sticky Editorial Navigation */}
      <header
        className="sticky top-0 z-40 backdrop-blur-md transition-colors"
        style={{
          backgroundColor: 'rgba(247, 243, 234, 0.9)',
          borderBottom: '1px solid #DED5C9',
        }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 h-16 flex items-center justify-between">
          <button
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="cursor-pointer hover:opacity-85 transition-opacity"
          >
            <NeuroLogo size="sm" theme="light" />
          </button>

          <nav className="hidden md:flex items-center gap-7 text-xs font-medium tracking-wide" style={{ color: '#81766D' }}>
            <button onClick={() => scrollToSection('about')} className="hover:text-[#302D2A] transition-colors cursor-pointer">
              About
            </button>
            <button onClick={() => scrollToSection('technology')} className="hover:text-[#302D2A] transition-colors cursor-pointer">
              Technology
            </button>
            <button onClick={() => scrollToSection('features')} className="hover:text-[#302D2A] transition-colors cursor-pointer">
              Features
            </button>
            <button onClick={() => scrollToSection('research')} className="hover:text-[#302D2A] transition-colors cursor-pointer">
              Research
            </button>
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            {!isAuthenticated && onSignIn && (
              <button onClick={onSignIn} className="nd-btn-outline hidden sm:inline-flex">
                Sign In
              </button>
            )}
            <button onClick={() => triggerExplore('dashboard')} className="nd-btn-primary text-xs sm:text-[13px] px-3 sm:px-4 py-2">
              <span className="hidden xs:inline">Explore Platform</span>
              <span className="xs:hidden">Explore</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-1.5 text-[#302D2A] hover:bg-[#F4E8E2] transition-colors rounded-[2px] cursor-pointer"
              aria-label="Toggle mobile menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Dropdown */}
        {mobileMenuOpen && (
          <div
            className="md:hidden border-b border-[#DED5C9] px-5 py-4 space-y-3 bg-[#EAE2D5] animate-in slide-in-from-top-2 duration-150"
          >
            <div className="flex flex-col space-y-2.5 text-xs font-medium" style={{ color: '#81766D' }}>
              <button
                onClick={() => {
                  scrollToSection('about');
                  setMobileMenuOpen(false);
                }}
                className="text-left py-1 hover:text-[#302D2A] transition-colors cursor-pointer"
              >
                About
              </button>
              <button
                onClick={() => {
                  scrollToSection('technology');
                  setMobileMenuOpen(false);
                }}
                className="text-left py-1 hover:text-[#302D2A] transition-colors cursor-pointer"
              >
                Technology
              </button>
              <button
                onClick={() => {
                  scrollToSection('features');
                  setMobileMenuOpen(false);
                }}
                className="text-left py-1 hover:text-[#302D2A] transition-colors cursor-pointer"
              >
                Features
              </button>
              <button
                onClick={() => {
                  scrollToSection('research');
                  setMobileMenuOpen(false);
                }}
                className="text-left py-1 hover:text-[#302D2A] transition-colors cursor-pointer"
              >
                Research
              </button>
            </div>
            {!isAuthenticated && onSignIn && (
              <div className="pt-2 border-t border-[#DED5C9] flex gap-2">
                <button
                  onClick={() => {
                    onSignIn();
                    setMobileMenuOpen(false);
                  }}
                  className="nd-btn-outline w-full justify-center py-2 text-xs"
                >
                  Sign In to Station
                </button>
              </div>
            )}
          </div>
        )}
      </header>

      {/* 2. Full-Screen Cinematic 3D Hero Section */}
      <section className="relative min-h-[calc(100vh-4rem)] flex items-center border-b border-[#DED5C9]">
        <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-10 py-8 sm:py-10 lg:py-14 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left Editorial Copy */}
          <div className="lg:col-span-5 space-y-4 sm:space-y-6 z-10">
            <div className="inline-flex items-center gap-2 font-['JetBrains_Mono',monospace] text-[9px] sm:text-[10px] uppercase tracking-[0.2em] sm:tracking-[0.22em] text-[#C77B61]">
              <span className="w-4 sm:w-5 h-[1px] bg-[#C77B61]" />
              <span>Neurotechnology &amp; Electrophysiology</span>
            </div>

            <h1
              className="text-3xl sm:text-5xl lg:text-6xl font-normal tracking-[-0.015em]"
              style={{
                fontFamily: "'Cormorant Garamond', serif",
                color: '#302D2A',
                lineHeight: 1.08,
              }}
            >
              Understand the Signals.{' '}
              <span style={{ color: '#C77B61', fontStyle: 'italic' }}>
                Discover the Patterns.
              </span>
            </h1>

            <div className="w-10 sm:w-12 h-[1px] bg-[#DED5C9]" />

            <p className="text-xs sm:text-sm md:text-[15px] leading-relaxed text-[#81766D] max-w-md">
              NeuroDetect transforms EEG signals into meaningful insights through intelligent
              signal analysis, interactive visualization, and advanced neurological data processing.
            </p>

            <div className="flex flex-wrap items-center gap-3 sm:gap-4 pt-1 sm:pt-2">
              <button
                onClick={() => triggerExplore('dashboard')}
                className="px-5 sm:px-6 py-2.5 sm:py-3 text-xs font-medium tracking-wide flex items-center gap-2.5 transition-all cursor-pointer"
                style={{
                  backgroundColor: '#C77B61',
                  color: '#FFFCF6',
                  border: '1px solid #C77B61',
                  borderRadius: '2px',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#B26850')}
                onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#C77B61')}
              >
                <span>Explore Platform</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                onClick={() => scrollToSection('technology')}
                className="px-4 sm:px-5 py-2.5 sm:py-3 text-xs font-['JetBrains_Mono',monospace] uppercase tracking-[0.12em] flex items-center gap-2 transition-colors cursor-pointer"
                style={{
                  backgroundColor: '#FFFCF6',
                  color: '#302D2A',
                  border: '1px solid #DED5C9',
                  borderRadius: '2px',
                }}
              >
                <span>Learn More</span>
                <ArrowDown className="w-3.5 h-3.5 text-[#C77B61]" />
              </button>
            </div>

            <div className="pt-2 flex flex-wrap items-center gap-3 sm:gap-6 text-[9px] sm:text-[10px] font-['JetBrains_Mono',monospace] uppercase tracking-[0.14em] text-[#81766D]">
              <span>1,550 Cortical Nodes</span>
              <span>·</span>
              <span>GroupKFold Validated</span>
              <span>·</span>
              <span>10-20 Montage</span>
            </div>
          </div>

          {/* Right Central 3D Cortical Connectome */}
          <div className="lg:col-span-7 relative h-[320px] sm:h-[460px] lg:h-[600px]">
            <div
              className="absolute inset-0 rounded-[2px] overflow-hidden"
              style={{
                background: 'radial-gradient(circle at 50% 48%, #FFFCF6 0%, #F7F3EA 72%)',
                border: '1px solid #DED5C9',
                boxShadow: '0 8px 30px rgba(48, 45, 42, 0.04)',
                touchAction: 'none',
              }}
            >
              <NeuralNetwork3D
                scrollProgress={scrollProgress}
                isEnteringPlatform={isEntering}
              />

              <div className="absolute top-4 left-4 right-4 flex items-center justify-between pointer-events-none">
                <span className="font-['JetBrains_Mono',monospace] text-[9px] uppercase tracking-[0.18em] px-2.5 py-1 bg-[#EAE2D5]/90 border border-[#DED5C9] text-[#C77B61]">
                  Interactive 3D Connectome · Drag to Orbit
                </span>
                <span className="hidden sm:inline-block font-['JetBrains_Mono',monospace] text-[9px] uppercase tracking-[0.16em] px-2.5 py-1 bg-[#F4E8E2]/90 border border-[#E6CEC6] text-[#C77B61]">
                  ● Synaptic Signals Active
                </span>
              </div>

              <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between pointer-events-none text-[9px] font-['JetBrains_Mono',monospace] uppercase tracking-[0.14em] text-[#81766D]">
                <span>Bilateral Cerebral Hemispheres</span>
                <span>Scroll to Shift Perspective</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Technology Section */}
      <section id="technology" className="py-12 sm:py-20 lg:py-24 border-b border-[#DED5C9]" style={{ backgroundColor: '#EAE2D5' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
          <div className="max-w-2xl mb-8 sm:mb-12">
            <div className="font-['JetBrains_Mono',monospace] text-[9px] sm:text-[10px] uppercase tracking-[0.22em] text-[#C77B61] mb-1.5 sm:mb-2">
              § 01 — Technology Architecture
            </div>
            <h2
              className="text-2xl sm:text-3xl lg:text-4xl font-normal tracking-[-0.01em]"
              style={{ fontFamily: "'Cormorant Garamond', serif", color: '#302D2A' }}
            >
              How EEG Signals Move Through the NeuroDetect Pipeline
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-2.5">
              {PIPELINE_STEPS.map((step, idx) => {
                const isActive = idx === activePipelineIdx;
                return (
                  <button
                    key={step.id}
                    onClick={() => setActivePipelineIdx(idx)}
                    className="w-full text-left p-4 transition-all cursor-pointer flex items-start justify-between gap-4"
                    style={{
                      backgroundColor: isActive ? '#FFFCF6' : 'transparent',
                      border: `1px solid ${isActive ? '#C77B61' : '#DED5C9'}`,
                      borderLeft: `3px solid ${isActive ? '#C77B61' : '#DED5C9'}`,
                    }}
                  >
                    <div className="flex items-start gap-4">
                      <span
                        className="font-['JetBrains_Mono',monospace] text-xs pt-0.5"
                        style={{ color: isActive ? '#C77B61' : '#81766D' }}
                      >
                        {step.num}
                      </span>
                      <div>
                        <h3
                          className="text-lg font-normal"
                          style={{ fontFamily: "'Cormorant Garamond', serif", color: '#302D2A' }}
                        >
                          {step.title}
                        </h3>
                        <p className="text-xs text-[#81766D] mt-1 leading-relaxed">{step.desc}</p>
                      </div>
                    </div>
                    <span
                      className="shrink-0 font-['JetBrains_Mono',monospace] text-[9px] uppercase tracking-wider px-2 py-0.5"
                      style={{
                        backgroundColor: isActive ? '#F4E8E2' : '#F7F3EA',
                        color: isActive ? '#C77B61' : '#81766D',
                        border: '1px solid #DED5C9',
                      }}
                    >
                      {step.metric}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="lg:col-span-5">
              <div className="p-5" style={{ backgroundColor: '#FFFCF6', border: '1px solid #DED5C9' }}>
                <div className="flex items-center justify-between pb-3 mb-2 border-b border-[#F7F3EA]">
                  <span className="font-['JetBrains_Mono',monospace] text-[9px] uppercase tracking-[0.18em] text-[#C77B61]">
                    Stage {activeStep.num} · Spatial Focus
                  </span>
                  <span className="font-['JetBrains_Mono',monospace] text-[10px] text-[#C77B61]">
                    {activeStep.title}
                  </span>
                </div>
                <BrainVisualization3D
                  variant="analysis"
                  activeRegion={activeStep.region}
                  isProcessing={activePipelineIdx === 1 || activePipelineIdx === 2}
                  height={340}
                />
                <p className="text-[11px] text-[#81766D] mt-3 leading-relaxed">
                  Cortical 10-20 derivation markers highlight active regional processing during{' '}
                  <strong className="text-[#302D2A]">{activeStep.title}</strong>.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Features Section */}
      <section id="features" className="py-12 sm:py-20 lg:py-24 border-b border-[#DED5C9]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 space-y-8 sm:space-y-12">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <div className="font-['JetBrains_Mono',monospace] text-[9px] sm:text-[10px] uppercase tracking-[0.22em] text-[#C77B61] mb-1.5 sm:mb-2">
                § 02 — Platform Capabilities
              </div>
              <h2
                className="text-2xl sm:text-3xl lg:text-4xl font-normal tracking-[-0.01em]"
                style={{ fontFamily: "'Cormorant Garamond', serif", color: '#302D2A' }}
              >
                Built for Clinical Clarity &amp; Reproducible Research
              </h2>
            </div>
            <button onClick={() => triggerExplore('dashboard')} className="nd-btn-outline self-start">
              Open Full Workspace →
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <Interactive3DCard
              className="lg:col-span-7 p-7 flex flex-col justify-between"
              style={{ backgroundColor: '#FFFCF6', border: '1px solid #DED5C9' }}
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="font-['JetBrains_Mono',monospace] text-[9px] uppercase tracking-[0.18em] text-[#C77B61] bg-[#F4E8E2] px-2 py-0.5 border border-[#E6CEC6]">
                    01 · EEG Signal Visualization
                  </span>
                  <Activity className="w-4 h-4 text-[#C77B61]" />
                </div>
                <h3 className="text-2xl mb-2" style={{ fontFamily: "'Cormorant Garamond', serif" }}>
                  10-20 Electrophysiological Waveform Station
                </h3>
                <p className="text-xs text-[#81766D] leading-relaxed max-w-xl">
                  Inspect raw microvolt recordings against zero-phase filtered traces across Fp1, Fp2, C3, C4, P3, P4, O1, and O2 derivations with adjustable gain and time-scale zoom.
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-[#F7F3EA] flex items-center justify-between">
                <span className="font-['JetBrains_Mono',monospace] text-[10px] text-[#81766D]">
                  Single-Lead &amp; Multi-Lead Stack
                </span>
                <button
                  onClick={() => triggerExplore('visualization')}
                  className="text-xs font-medium text-[#C77B61] hover:underline cursor-pointer"
                >
                  Launch Waveform Station →
                </button>
              </div>
            </Interactive3DCard>

            <Interactive3DCard
              className="lg:col-span-5 p-7 flex flex-col justify-between"
              style={{ backgroundColor: '#F4E8E2', border: '1px solid #E6CEC6' }}
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="font-['JetBrains_Mono',monospace] text-[9px] uppercase tracking-[0.18em] text-[#C77B61] bg-[#FFFCF6] px-2 py-0.5 border border-[#E6CEC6]">
                    02 · Signal Analysis
                  </span>
                  <Brain className="w-4 h-4 text-[#C77B61]" />
                </div>
                <h3 className="text-2xl mb-2" style={{ fontFamily: "'Cormorant Garamond', serif" }}>
                  Conditioning &amp; ML Inference
                </h3>
                <p className="text-xs text-[#302D2A]/80 leading-relaxed">
                  Execute participant-grouped Random Forest classification over OASIS cognitive, demographic, and volumetric biomarkers with live backend persistence.
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-[#E6CEC6] flex justify-end">
                <button
                  onClick={() => triggerExplore('analysis')}
                  className="text-xs font-medium text-[#302D2A] hover:underline cursor-pointer"
                >
                  Run Analysis Pipeline →
                </button>
              </div>
            </Interactive3DCard>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-6 bg-[#EAE2D5] border border-[#DED5C9] flex flex-col justify-between">
              <div>
                <Layers className="w-4 h-4 text-[#C77B61] mb-3" />
                <h3 className="text-xl mb-1.5" style={{ fontFamily: "'Cormorant Garamond', serif" }}>
                  Interactive Waveforms &amp; Band Power
                </h3>
                <p className="text-xs text-[#81766D] leading-relaxed">
                  Compare Control Baseline vs. Impairment slowing traces and inspect Delta, Theta, Alpha, Beta, and Gamma power distributions.
                </p>
              </div>
              <button
                onClick={() => triggerExplore('visualization')}
                className="mt-5 text-left text-[11px] font-['JetBrains_Mono',monospace] uppercase tracking-wider text-[#C77B61] cursor-pointer"
              >
                Inspect Signals →
              </button>
            </div>

            <div className="p-6 bg-[#FFFCF6] border border-[#DED5C9] border-t-2 border-t-[#D9A69A] flex flex-col justify-between">
              <div>
                <BarChart3 className="w-4 h-4 text-[#D9A69A] mb-3" />
                <h3 className="text-xl mb-1.5" style={{ fontFamily: "'Cormorant Garamond', serif" }}>
                  Brain Activity Insights &amp; Reports
                </h3>
                <p className="text-xs text-[#81766D] leading-relaxed">
                  Review class probabilities, spectral entropy, Theta/Beta ratios, and download structured JSON audit dossiers for every screening.
                </p>
              </div>
              <button
                onClick={() => triggerExplore('results')}
                className="mt-5 text-left text-[11px] font-['JetBrains_Mono',monospace] uppercase tracking-wider text-[#C77B61] cursor-pointer"
              >
                View Results &amp; Reports →
              </button>
            </div>

            <div className="p-6 bg-[#FFFCF6] border border-[#DED5C9] border-t-2 border-t-[#D9A69A] flex flex-col justify-between">
              <div>
                <History className="w-4 h-4 text-[#C77B61] mb-3" />
                <h3 className="text-xl mb-1.5" style={{ fontFamily: "'Cormorant Garamond', serif" }}>
                  Longitudinal History &amp; Registry
                </h3>
                <p className="text-xs text-[#81766D] leading-relaxed">
                  Search, filter, and audit historical screening sessions across participant visits with zero-leakage cohort tracking.
                </p>
              </div>
              <button
                onClick={() => triggerExplore('history')}
                className="mt-5 text-left text-[11px] font-['JetBrains_Mono',monospace] uppercase tracking-wider text-[#C77B61] cursor-pointer"
              >
                Open Archive →
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Research & About Section */}
      <section id="research" className="py-20 lg:py-24" style={{ backgroundColor: '#EAE2D5' }}>
        <div id="about" className="max-w-7xl mx-auto px-6 lg:px-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-4">
            <div className="font-['JetBrains_Mono',monospace] text-[10px] uppercase tracking-[0.22em] text-[#C77B61]">
              § 03 — Scientific Rigor &amp; Ethics
            </div>
            <h2
              className="text-3xl sm:text-4xl font-normal tracking-[-0.01em]"
              style={{ fontFamily: "'Cormorant Garamond', serif", color: '#302D2A' }}
            >
              Grounded in OASIS Longitudinal Research
            </h2>
            <p className="text-sm text-[#81766D] leading-relaxed max-w-2xl">
              NeuroDetect enforces strict participant-grouped cross-validation (GroupShuffleSplit &amp; GroupKFold) and excludes post-diagnostic CDR scores to prevent outcome leakage. All inference executes locally for complete research privacy.
            </p>
            <div
              className="p-4 text-xs text-[#81766D] leading-relaxed"
              style={{
                backgroundColor: '#FFFCF6',
                border: '1px solid #DED5C9',
                borderLeft: '3px solid #C77B61',
              }}
            >
              <strong className="font-['JetBrains_Mono',monospace] text-[10px] uppercase tracking-wider text-[#302D2A] block mb-1">
                Non-Diagnostic Research Notice
              </strong>
              NeuroDetect is an academic and educational research prototype. Outputs represent statistical pattern associations and are not a substitute for clinical neurological diagnosis.
            </div>
          </div>

          <div className="lg:col-span-5 flex flex-col items-start lg:items-end justify-center gap-4">
            <div className="p-7 w-full bg-[#FFFCF6] border border-[#DED5C9] space-y-4">
              <FileText className="w-5 h-5 text-[#C77B61]" />
              <h3 className="text-2xl font-normal" style={{ fontFamily: "'Cormorant Garamond', serif" }}>
                Ready to Enter the Platform?
              </h3>
              <p className="text-xs text-[#81766D] leading-relaxed">
                Transition directly into the NeuroDetect clinical workspace, 10-20 waveform station, and ML screening pipeline.
              </p>
              <button
                onClick={() => triggerExplore('dashboard')}
                className="nd-btn-primary w-full justify-center py-2.5"
              >
                <span>Explore Platform</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
