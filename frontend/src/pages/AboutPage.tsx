import React from 'react';
import {
  Brain,
  Cpu,
  ShieldAlert,
  Target,
  Sparkles,
  Layers,
  Activity,
  CheckCircle2,
  FileText,
  ExternalLink,
} from 'lucide-react';
import type { PageView } from '../types';

interface AboutPageProps {
  onNavigatePage: (page: PageView) => void;
}

export const AboutPage: React.FC<AboutPageProps> = ({ onNavigatePage }) => {
  return (
    <div className="space-y-8 max-w-5xl mx-auto animate-in fade-in duration-150 text-left">
      {/* Editorial Header Banner */}
      <div
        className="p-6 lg:p-10 space-y-4"
        style={{
          backgroundColor: '#FFFFFF',
          border: '1px solid #E2DDD5',
          boxShadow: '0 1px 3px rgba(53, 58, 54, 0.03)',
        }}
      >
        <div className="flex items-center gap-2">
          <span className="font-['JetBrains_Mono',monospace] text-[10px] uppercase tracking-[0.22em] text-[#789483]">
            § 05 / Scientific Protocol & Foundations
          </span>
          <span className="text-[#E2DDD5]">·</span>
          <span className="font-['JetBrains_Mono',monospace] text-[10px] uppercase tracking-wider text-[#858983]">
            Peer-Reviewed Methodology
          </span>
        </div>

        <h1
          className="text-3xl lg:text-5xl font-normal tracking-tight leading-tight"
          style={{ fontFamily: "'Cormorant Garamond', serif", color: '#353A36' }}
        >
          Where Neuroscience Meets Computational Rigor
        </h1>

        <p className="font-['Inter',sans-serif] text-sm lg:text-base text-[#858983] leading-relaxed max-w-3xl">
          NeuroDetect is an academic research platform investigating whether non-invasive, resting-state electroencephalography (EEG) coupled with machine-learning feature extraction can reliably characterize subclinical cortical slowing in early Alzheimer’s disease.
        </p>
      </div>

      {/* Scientific Framework Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Module 1: The Clinical Objective */}
        <div
          className="p-6 lg:p-8 space-y-4"
          style={{
            backgroundColor: '#FFFFFF',
            border: '1px solid #E2DDD5',
          }}
        >
          <div className="flex items-center justify-between pb-3 border-b border-[#F6F4EF]">
            <span className="font-['JetBrains_Mono',monospace] text-[10px] uppercase tracking-[0.18em] text-[#5D8277]">
              Module 01 / Objective
            </span>
            <Target className="w-4 h-4 text-[#5D8277]" />
          </div>
          <h3
            className="text-2xl font-normal"
            style={{ fontFamily: "'Cormorant Garamond', serif", color: '#353A36' }}
          >
            Early Electrophysiological Stratification
          </h3>
          <p className="font-['Inter',sans-serif] text-xs text-[#858983] leading-relaxed">
            Dementia syndromes affect over 55 million individuals globally. While definitive pathological confirmation historically relied on post-mortem tau and amyloid immunohistochemistry, synaptic dysfunction begins decades prior to gross macroscopic atrophy.
          </p>
          <p className="font-['Inter',sans-serif] text-xs text-[#858983] leading-relaxed">
            By analyzing resting-state microvoltage oscillations across canonical 10-20 montage electrodes, NeuroDetect explores non-invasive markers of cholinergic denervation—specifically diffuse alpha power attenuation and concurrent theta rhythm hypersynchrony.
          </p>
        </div>

        {/* Module 2: Signal Conditioning Pipeline */}
        <div
          className="p-6 lg:p-8 space-y-4"
          style={{
            backgroundColor: '#FFFFFF',
            border: '1px solid #E2DDD5',
          }}
        >
          <div className="flex items-center justify-between pb-3 border-b border-[#F6F4EF]">
            <span className="font-['JetBrains_Mono',monospace] text-[10px] uppercase tracking-[0.18em] text-[#789483]">
              Module 02 / Conditioning
            </span>
            <Activity className="w-4 h-4 text-[#789483]" />
          </div>
          <h3
            className="text-2xl font-normal"
            style={{ fontFamily: "'Cormorant Garamond', serif", color: '#353A36' }}
          >
            Standardized Signal Preprocessing
          </h3>
          <p className="font-['Inter',sans-serif] text-xs text-[#858983] leading-relaxed">
            Raw scalp potentials are inherently contaminated by cranial muscle tremor, ocular saccades, and powerline harmonics. All inputs undergo:
          </p>
          <ul className="space-y-2 text-xs font-['Inter',sans-serif] text-[#353A36]">
            <li className="flex items-start gap-2.5">
              <span className="font-['JetBrains_Mono',monospace] text-[10px] text-[#789483] shrink-0 font-bold mt-0.5">01</span>
              <span><strong>Mains Notch Filter:</strong> Zero-phase IIR notch at 50 Hz / 60 Hz to eliminate electrical distribution interference.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="font-['JetBrains_Mono',monospace] text-[10px] text-[#789483] shrink-0 font-bold mt-0.5">02</span>
              <span><strong>Butterworth Bandpass:</strong> 4th-order zero-phase filter bounded between 0.5 Hz and 45.0 Hz to suppress galvanic DC drift.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="font-['JetBrains_Mono',monospace] text-[10px] text-[#789483] shrink-0 font-bold mt-0.5">03</span>
              <span><strong>Welch Spectral Estimation:</strong> 2.0-second Hanning-windowed periodograms with 50% overlap for robust PSD computation.</span>
            </li>
          </ul>
        </div>

        {/* Module 3: Machine Learning Rigor */}
        <div
          className="p-6 lg:p-8 space-y-4"
          style={{
            backgroundColor: '#FFFFFF',
            border: '1px solid #E2DDD5',
          }}
        >
          <div className="flex items-center justify-between pb-3 border-b border-[#F6F4EF]">
            <span className="font-['JetBrains_Mono',monospace] text-[10px] uppercase tracking-[0.18em] text-[#B9A9CF]">
              Module 03 / Methodology
            </span>
            <Cpu className="w-4 h-4 text-[#B9A9CF]" />
          </div>
          <h3
            className="text-2xl font-normal"
            style={{ fontFamily: "'Cormorant Garamond', serif", color: '#353A36' }}
          >
            Leakage Prevention & Cross-Validation
          </h3>
          <p className="font-['Inter',sans-serif] text-xs text-[#858983] leading-relaxed">
            To prevent optimistic artifact overestimation prevalent in literature, our Python machine learning pipeline adheres to strict validation standards:
          </p>
          <ul className="space-y-2 text-xs font-['Inter',sans-serif] text-[#353A36]">
            <li className="flex items-start gap-2.5">
              <span className="font-['JetBrains_Mono',monospace] text-[10px] text-[#789483] shrink-0 font-bold mt-0.5">01</span>
              <span><strong>Subject-Level Grouping:</strong> Cross-validation splits enforce <code className="font-['JetBrains_Mono',monospace] bg-[#FAF9F6] px-1 py-0.5 text-[10px] text-[#5D8277]">GroupShuffleSplit</code> ensuring no participant epochs cross train/test boundaries.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="font-['JetBrains_Mono',monospace] text-[10px] text-[#789483] shrink-0 font-bold mt-0.5">02</span>
              <span><strong>Leakage Exclusion:</strong> Clinical diagnostic scores (such as CDR or Post-hoc MMSE) are strictly barred from the classifier feature space.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="font-['JetBrains_Mono',monospace] text-[10px] text-[#789483] shrink-0 font-bold mt-0.5">03</span>
              <span><strong>Permutation Importance:</strong> Empirical feature rankings compute real loss metrics when spectral bands are independently shuffled.</span>
            </li>
          </ul>
        </div>

        {/* Module 4: Research Ethics & Boundary */}
        <div
          className="p-6 lg:p-8 space-y-4"
          style={{
            backgroundColor: '#FFFFFF',
            border: '1px solid #E2DDD5',
          }}
        >
          <div className="flex items-center justify-between pb-3 border-b border-[#F6F4EF]">
            <span className="font-['JetBrains_Mono',monospace] text-[10px] uppercase tracking-[0.18em] text-[#DDA6A0]">
              Module 04 / Boundaries
            </span>
            <ShieldAlert className="w-4 h-4 text-[#DDA6A0]" />
          </div>
          <h3
            className="text-2xl font-normal"
            style={{ fontFamily: "'Cormorant Garamond', serif", color: '#353A36' }}
          >
            Research Constraints & Ethics
          </h3>
          <p className="font-['Inter',sans-serif] text-xs text-[#858983] leading-relaxed">
            Electrophysiological slowing is a non-pathognomonic biomarker; similar spectral shifts can arise from vascular multi-infarcts, psychoactive pharmacotherapies, drowsiness, or metabolic disturbances.
          </p>
          <div
            className="p-4 text-xs font-['Inter',sans-serif] leading-relaxed"
            style={{
              backgroundColor: '#FDF3F2',
              border: '1px solid #F2D2CE',
              color: '#353A36',
            }}
          >
            <span className="font-['JetBrains_Mono',monospace] text-[10px] uppercase tracking-wider text-[#8C4E48] font-bold block mb-1">
              Investigational Use Only
            </span>
            NeuroDetect is an academic research software platform. It has not undergone regulatory clearance by the FDA, EMA, or CE marking. Classification results represent exploratory statistical probabilities and must never be utilized as standalone medical diagnoses.
          </div>
        </div>
      </div>

      {/* Dataset & Bibliography Citation Block */}
      <div
        className="p-6 lg:p-8 space-y-3"
        style={{
          backgroundColor: '#FFFFFF',
          border: '1px solid #E2DDD5',
        }}
      >
        <h4 className="font-['JetBrains_Mono',monospace] text-[10px] uppercase tracking-[0.2em] text-[#789483]">
          Reference Datasets & Citations
        </h4>
        <div className="space-y-2 text-xs font-['Inter',sans-serif] text-[#858983]">
          <p>
            1. <strong>OASIS-3: Longitudinal Multimodal Neuroimaging:</strong> LaMontagne PJ, Benzinger TLS, Morris JC, et al. OASIS-3: Longitudinal Multimodal Neuroimaging: Normal Aging & Alzheimer&apos;s Disease. <em>medRxiv</em>, 2019.
          </p>
          <p>
            2. <strong>MNE-Python for Electrophysiology:</strong> Gramfort A, Luessi M, Larson E, et al. MEG and EEG data analysis with MNE-Python. <em>Frontiers in Neuroscience</em>, 2013.
          </p>
          <p>
            3. <strong>EEG Biomarkers in Dementia:</strong> Jeong J. EEG dynamics in patients with Alzheimer&apos;s disease. <em>Clinical Neurophysiology</em>, 115(7):1490–1505, 2004.
          </p>
        </div>
      </div>
    </div>
  );
};
