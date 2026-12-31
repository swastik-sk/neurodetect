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
        background:
          'radial-gradient(circle at 12% 16%, rgba(6, 182, 212, 0.15) 0%, transparent 40%), radial-gradient(circle at 86% 20%, rgba(236, 72, 153, 0.14) 0%, transparent 42%), linear-gradient(135deg, #F8F7FC 0%, #DFECFF 38%, #ECE1FF 72%, #FCE4F3 100%)',
        color: '#18181B',
        fontFamily: "'Inter', sans-serif",
      }}
    >
      {/* 1. Minimal Sticky Editorial Navigation */}
      <header
        className="sticky top-0 z-40 backdrop-blur-md transition-colors"
        style={{
          backgroundColor: 'rgba(248, 247, 252, 0.9)',
          borderBottom: '1px solid #DDD6FE',
        }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 h-16 flex items-center justify-between">
          <button
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="cursor-pointer hover:opacity-85 transition-opacity"
          >
            <NeuroLogo size="sm" theme="light" />
          </button>

          <nav className="hidden md:flex items-center gap-7 text-xs font-medium tracking-wide" style={{ color: '#4B5563' }}>
            <button onClick={() => scrollToSection('about')} className="hover:text-[#18181B] transition-colors cursor-pointer">
              About
            </button>
            <button onClick={() => scrollToSection('technology')} className="hover:text-[#18181B] transition-colors cursor-pointer">
              Technology
            </button>
            <button onClick={() => scrollToSection('features')} className="hover:text-[#18181B] transition-colors cursor-pointer">
              Features
            </button>
            <button onClick={() => scrollToSection('research')} className="hover:text-[#18181B] transition-colors cursor-pointer">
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
              className="md:hidden p-1.5 text-[#18181B] hover:bg-[#F3E8FF] transition-colors rounded-[2px] cursor-pointer"
              aria-label="Toggle mobile menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Dropdown */}
        {mobileMenuOpen && (
          <div
            className="md:hidden border-b border-[#DDD6FE] px-5 py-4 space-y-3 bg-[#DDD6FE] animate-in slide-in-from-top-2 duration-150"
          >
            <div className="flex flex-col space-y-2.5 text-xs font-medium" style={{ color: '#4B5563' }}>
              <button
                onClick={() => {
                  scrollToSection('about');
                  setMobileMenuOpen(false);
                }}
                className="text-left py-1 hover:text-[#18181B] transition-colors cursor-pointer"
              >
                About
              </button>
              <button
                onClick={() => {
                  scrollToSection('technology');
                  setMobileMenuOpen(false);
                }}
                className="text-left py-1 hover:text-[#18181B] transition-colors cursor-pointer"
              >
                Technology
              </button>
              <button
                onClick={() => {
                  scrollToSection('features');
                  setMobileMenuOpen(false);
                }}
                className="text-left py-1 hover:text-[#18181B] transition-colors cursor-pointer"
              >
                Features
              </button>
              <button
                onClick={() => {
                  scrollToSection('research');
                  setMobileMenuOpen(false);
                }}
                className="text-left py-1 hover:text-[#18181B] transition-colors cursor-pointer"
              >
                Research
              </button>
            </div>
            {!isAuthenticated && onSignIn && (
              <div className="pt-2 border-t border-[#DDD6FE] flex gap-2">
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
      <section className="relative min-h-[calc(100vh-4rem)] flex items-center border-b border-[#DDD6FE]">
        <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-10 py-8 sm:py-10 lg:py-14 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left Editorial Copy */}
          <div className="lg:col-span-5 space-y-4 sm:space-y-6 z-10">
            <div className="inline-flex items-center gap-2 font-['JetBrains_Mono',monospace] text-[9px] sm:text-[10px] uppercase tracking-[0.2em] sm:tracking-[0.22em] text-[#7C3AED]">
              <span className="w-4 sm:w-5 h-[1px] bg-[#7C3AED]" />
              <span>Neurotechnology &amp; Electrophysiology</span>
            </div>

            <h1
              className="text-3xl sm:text-5xl lg:text-6xl font-normal tracking-[-0.015em]"
              style={{
                fontFamily: "'Cormorant Garamond', serif",
                color: '#18181B',
                lineHeight: 1.08,
              }}
            >
              Understand the Signals.{' '}
              <span style={{ color: '#7C3AED', fontStyle: 'italic' }}>
                Discover the Patterns.
              </span>
            </h1>

            <div className="w-10 sm:w-12 h-[1px] bg-[#DDD6FE]" />

            <p className="text-xs sm:text-sm md:text-[15px] leading-relaxed text-[#4B5563] max-w-md">
              NeuroDetect transforms EEG signals into meaningful insights through intelligent
              signal analysis, interactive visualization, and advanced neurological data processing.
            </p>

            <div className="flex flex-wrap items-center gap-3 sm:gap-4 pt-1 sm:pt-2">
              <button
                onClick={() => triggerExplore('dashboard')}
                className="px-5 sm:px-6 py-2.5 sm:py-3 text-xs font-medium tracking-wide flex items-center gap-2.5 transition-all cursor-pointer"
                style={{
                  background: 'linear-gradient(135deg, #2563EB 0%, #7C3AED 55%, #EC4899 100%)',
                  color: '#FFFFFF',
                  border: '1px solid #7C3AED',
                  borderRadius: '2px',
                  boxShadow: '0 4px 18px rgba(124, 58, 237, 0.34), 0 2px 10px rgba(236, 72, 153, 0.22)',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.background = 'linear-gradient(135deg, #1D4ED8 0%, #6D28D9 52%, #DB2777 100%)')}
                onMouseLeave={(e) => (e.currentTarget.style.background = 'linear-gradient(135deg, #2563EB 0%, #7C3AED 55%, #EC4899 100%)')}
              >
                <span>Explore Platform</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                onClick={() => scrollToSection('technology')}
                className="px-4 sm:px-5 py-2.5 sm:py-3 text-xs font-['JetBrains_Mono',monospace] uppercase tracking-[0.12em] flex items-center gap-2 transition-colors cursor-pointer"
                style={{
                  backgroundColor: '#FFFFFF',
                  color: '#18181B',
                  border: '1px solid #DDD6FE',
                  borderRadius: '2px',
                }}
              >
                <span>Learn More</span>
                <ArrowDown className="w-3.5 h-3.5 text-[#7C3AED]" />
              </button>
            </div>

            <div className="pt-2 flex flex-wrap items-center gap-3 sm:gap-6 text-[9px] sm:text-[10px] font-['JetBrains_Mono',monospace] uppercase tracking-[0.14em] text-[#4B5563]">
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
                background: 'radial-gradient(circle at 38% 36%, rgba(6, 182, 212, 0.16) 0%, rgba(139, 92, 246, 0.14) 38%, #DFECFF 68%, #ECE1FF 100%)',
                border: '1px solid rgba(124, 58, 237, 0.35)',
                boxShadow: '0 12px 36px rgba(37, 99, 235, 0.12), 0 0 28px rgba(236, 72, 153, 0.10)',
                touchAction: 'none',
              }}
            >
              <NeuralNetwork3D
                scrollProgress={scrollProgress}
                isEnteringPlatform={isEntering}
              />

              <div className="absolute top-4 left-4 right-4 flex items-center justify-between pointer-events-none">
                <span className="font-['JetBrains_Mono',monospace] text-[9px] uppercase tracking-[0.18em] px-2.5 py-1 bg-[#DDD6FE]/90 border border-[#DDD6FE] text-[#7C3AED]">
                  Interactive 3D Connectome · Drag to Orbit
                </span>
                <span className="hidden sm:inline-block font-['JetBrains_Mono',monospace] text-[9px] uppercase tracking-[0.16em] px-2.5 py-1 bg-[#F3E8FF]/90 border border-[#DDD6FE] text-[#7C3AED]">
                  ● Synaptic Signals Active
                </span>
              </div>

              <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between pointer-events-none text-[9px] font-['JetBrains_Mono',monospace] uppercase tracking-[0.14em] text-[#4B5563]">
                <span>Bilateral Cerebral Hemispheres</span>
                <span>Scroll to Shift Perspective</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Technology Section */}
      <section id="technology" className="py-12 sm:py-20 lg:py-24 border-b border-[#DDD6FE]" style={{ backgroundColor: '#DDD6FE' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
          <div className="max-w-2xl mb-8 sm:mb-12">
            <div className="font-['JetBrains_Mono',monospace] text-[9px] sm:text-[10px] uppercase tracking-[0.22em] text-[#7C3AED] mb-1.5 sm:mb-2">
              § 01 — Technology Architecture
            </div>
            <h2
              className="text-2xl sm:text-3xl lg:text-4xl font-normal tracking-[-0.01em]"
              style={{ fontFamily: "'Cormorant Garamond', serif", color: '#18181B' }}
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
                      backgroundColor: isActive ? '#FFFFFF' : 'transparent',
                      border: `1px solid ${isActive ? '#7C3AED' : '#DDD6FE'}`,
                      borderLeft: `3px solid ${isActive ? '#7C3AED' : '#DDD6FE'}`,
                    }}
                  >
                    <div className="flex items-start gap-4">
                      <span
                        className="font-['JetBrains_Mono',monospace] text-xs pt-0.5"
                        style={{ color: isActive ? '#7C3AED' : '#4B5563' }}
                      >
                        {step.num}
                      </span>
                      <div>
                        <h3
                          className="text-lg font-normal"
                          style={{ fontFamily: "'Cormorant Garamond', serif", color: '#18181B' }}
                        >
                          {step.title}
                        </h3>
                        <p className="text-xs text-[#4B5563] mt-1 leading-relaxed">{step.desc}</p>
                      </div>
                    </div>
                    <span
                      className="shrink-0 font-['JetBrains_Mono',monospace] text-[9px] uppercase tracking-wider px-2 py-0.5"
                      style={{
                        backgroundColor: isActive ? '#F3E8FF' : '#F8F7FC',
                        color: isActive ? '#7C3AED' : '#4B5563',
                        border: '1px solid #DDD6FE',
                      }}
                    >
                      {step.metric}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="lg:col-span-5">
              <div className="p-5" style={{ backgroundColor: '#FFFFFF', border: '1px solid #DDD6FE' }}>
                <div className="flex items-center justify-between pb-3 mb-2 border-b border-[#F8F7FC]">
                  <span className="font-['JetBrains_Mono',monospace] text-[9px] uppercase tracking-[0.18em] text-[#7C3AED]">
                    Stage {activeStep.num} · Spatial Focus
                  </span>
                  <span className="font-['JetBrains_Mono',monospace] text-[10px] text-[#7C3AED]">
                    {activeStep.title}
                  </span>
                </div>
                <BrainVisualization3D
                  variant="analysis"
                  activeRegion={activeStep.region}
                  isProcessing={activePipelineIdx === 1 || activePipelineIdx === 2}
                  height={340}
                />
                <p className="text-[11px] text-[#4B5563] mt-3 leading-relaxed">
                  Cortical 10-20 derivation markers highlight active regional processing during{' '}
                  <strong className="text-[#18181B]">{activeStep.title}</strong>.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Features Section */}
      <section id="features" className="py-12 sm:py-20 lg:py-24 border-b border-[#DDD6FE]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 space-y-8 sm:space-y-12">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <div className="font-['JetBrains_Mono',monospace] text-[9px] sm:text-[10px] uppercase tracking-[0.22em] text-[#7C3AED] mb-1.5 sm:mb-2">
                § 02 — Platform Capabilities
              </div>
              <h2
                className="text-2xl sm:text-3xl lg:text-4xl font-normal tracking-[-0.01em]"
                style={{ fontFamily: "'Cormorant Garamond', serif", color: '#18181B' }}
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
              style={{ backgroundColor: '#FFFFFF', border: '1px solid #DDD6FE' }}
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="font-['JetBrains_Mono',monospace] text-[9px] uppercase tracking-[0.18em] text-[#7C3AED] bg-[#F3E8FF] px-2 py-0.5 border border-[#DDD6FE]">
                    01 · EEG Signal Visualization
                  </span>
                  <Activity className="w-4 h-4 text-[#7C3AED]" />
                </div>
                <h3 className="text-2xl mb-2" style={{ fontFamily: "'Cormorant Garamond', serif" }}>
                  10-20 Electrophysiological Waveform Station
                </h3>
                <p className="text-xs text-[#4B5563] leading-relaxed max-w-xl">
                  Inspect raw microvolt recordings against zero-phase filtered traces across Fp1, Fp2, C3, C4, P3, P4, O1, and O2 derivations with adjustable gain and time-scale zoom.
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-[#F8F7FC] flex items-center justify-between">
                <span className="font-['JetBrains_Mono',monospace] text-[10px] text-[#4B5563]">
                  Single-Lead &amp; Multi-Lead Stack
                </span>
                <button
                  onClick={() => triggerExplore('visualization')}
                  className="text-xs font-medium text-[#7C3AED] hover:underline cursor-pointer"
                >
                  Launch Waveform Station →
                </button>
              </div>
            </Interactive3DCard>

            <Interactive3DCard
              className="lg:col-span-5 p-7 flex flex-col justify-between"
              style={{ backgroundColor: '#F3E8FF', border: '1px solid #DDD6FE' }}
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="font-['JetBrains_Mono',monospace] text-[9px] uppercase tracking-[0.18em] text-[#7C3AED] bg-[#FFFFFF] px-2 py-0.5 border border-[#DDD6FE]">
                    02 · Signal Analysis
                  </span>
                  <Brain className="w-4 h-4 text-[#7C3AED]" />
                </div>
                <h3 className="text-2xl mb-2" style={{ fontFamily: "'Cormorant Garamond', serif" }}>
                  Conditioning &amp; ML Inference
                </h3>
                <p className="text-xs text-[#18181B]/80 leading-relaxed">
                  Execute participant-grouped Random Forest classification over OASIS cognitive, demographic, and volumetric biomarkers with live backend persistence.
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-[#DDD6FE] flex justify-end">
                <button
                  onClick={() => triggerExplore('analysis')}
                  className="text-xs font-medium text-[#18181B] hover:underline cursor-pointer"
                >
                  Run Analysis Pipeline →
                </button>
              </div>
            </Interactive3DCard>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-6 bg-[#DDD6FE] border border-[#DDD6FE] flex flex-col justify-between">
              <div>
                <Layers className="w-4 h-4 text-[#7C3AED] mb-3" />
                <h3 className="text-xl mb-1.5" style={{ fontFamily: "'Cormorant Garamond', serif" }}>
                  Interactive Waveforms &amp; Band Power
                </h3>
                <p className="text-xs text-[#4B5563] leading-relaxed">
                  Compare Control Baseline vs. Impairment slowing traces and inspect Delta, Theta, Alpha, Beta, and Gamma power distributions.
                </p>
              </div>
              <button
                onClick={() => triggerExplore('visualization')}
                className="mt-5 text-left text-[11px] font-['JetBrains_Mono',monospace] uppercase tracking-wider text-[#7C3AED] cursor-pointer"
              >
                Inspect Signals →
              </button>
            </div>

            <div className="p-6 bg-[#FFFFFF] border border-[#DDD6FE] border-t-2 border-t-[#06B6D4] flex flex-col justify-between">
              <div>
                <BarChart3 className="w-4 h-4 text-[#06B6D4] mb-3" />
                <h3 className="text-xl mb-1.5" style={{ fontFamily: "'Cormorant Garamond', serif" }}>
                  Brain Activity Insights &amp; Reports
                </h3>
                <p className="text-xs text-[#4B5563] leading-relaxed">
                  Review class probabilities, spectral entropy, Theta/Beta ratios, and download structured JSON audit dossiers for every screening.
                </p>
              </div>
              <button
                onClick={() => triggerExplore('results')}
                className="mt-5 text-left text-[11px] font-['JetBrains_Mono',monospace] uppercase tracking-wider text-[#7C3AED] cursor-pointer"
              >
                View Results &amp; Reports →
              </button>
            </div>

            <div className="p-6 bg-[#FFFFFF] border border-[#DDD6FE] border-t-2 border-t-[#06B6D4] flex flex-col justify-between">
              <div>
                <History className="w-4 h-4 text-[#7C3AED] mb-3" />
                <h3 className="text-xl mb-1.5" style={{ fontFamily: "'Cormorant Garamond', serif" }}>
                  Longitudinal History &amp; Registry
                </h3>
                <p className="text-xs text-[#4B5563] leading-relaxed">
                  Search, filter, and audit historical screening sessions across participant visits with zero-leakage cohort tracking.
                </p>
              </div>
              <button
                onClick={() => triggerExplore('history')}
                className="mt-5 text-left text-[11px] font-['JetBrains_Mono',monospace] uppercase tracking-wider text-[#7C3AED] cursor-pointer"
              >
                Open Archive →
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Research & About Section */}
      <section id="research" className="py-20 lg:py-24" style={{ backgroundColor: '#DDD6FE' }}>
        <div id="about" className="max-w-7xl mx-auto px-6 lg:px-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-4">
            <div className="font-['JetBrains_Mono',monospace] text-[10px] uppercase tracking-[0.22em] text-[#7C3AED]">
              § 03 — Scientific Rigor &amp; Ethics
            </div>
            <h2
              className="text-3xl sm:text-4xl font-normal tracking-[-0.01em]"
              style={{ fontFamily: "'Cormorant Garamond', serif", color: '#18181B' }}
            >
              Grounded in OASIS Longitudinal Research
            </h2>
            <p className="text-sm text-[#4B5563] leading-relaxed max-w-2xl">
              NeuroDetect enforces strict participant-grouped cross-validation (GroupShuffleSplit &amp; GroupKFold) and excludes post-diagnostic CDR scores to prevent outcome leakage. All inference executes locally for complete research privacy.
            </p>
            <div
              className="p-4 text-xs text-[#4B5563] leading-relaxed"
              style={{
                backgroundColor: '#FFFFFF',
                border: '1px solid #DDD6FE',
                borderLeft: '3px solid #7C3AED',
              }}
            >
              <strong className="font-['JetBrains_Mono',monospace] text-[10px] uppercase tracking-wider text-[#18181B] block mb-1">
                Non-Diagnostic Research Notice
              </strong>
              NeuroDetect is an academic and educational research prototype. Outputs represent statistical pattern associations and are not a substitute for clinical neurological diagnosis.
            </div>
          </div>

          <div className="lg:col-span-5 flex flex-col items-start lg:items-end justify-center gap-4">
            <div className="p-7 w-full bg-[#FFFFFF] border border-[#DDD6FE] space-y-4">
              <FileText className="w-5 h-5 text-[#7C3AED]" />
              <h3 className="text-2xl font-normal" style={{ fontFamily: "'Cormorant Garamond', serif" }}>
                Ready to Enter the Platform?
              </h3>
              <p className="text-xs text-[#4B5563] leading-relaxed">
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
