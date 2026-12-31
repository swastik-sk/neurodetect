import React from 'react';
import {
  Download,
  Activity,
  FileCheck,
  BarChart3,
  Brain,
  ShieldCheck,
  ArrowRight,
} from 'lucide-react';
import type { AnalysisResultDetails, PageView } from '../types';
import { BrainVisualization3D } from '../components/three/BrainVisualization3D';

interface ResultsPageProps {
  result: AnalysisResultDetails;
  onNavigatePage: (page: PageView) => void;
}

export const ResultsPage: React.FC<ResultsPageProps> = ({
  result,
  onNavigatePage,
}) => {
  const isClassB = result.predictedClass === 'Model Class B';
  const isReview = result.predictedClass === 'Requires Review';

  const downloadReport = () => {
    const reportData = {
      header: {
        application: 'NeuroDetect AI',
        version: '2.1.0',
        reportType: 'Electrophysiological Screening Support Summary',
        generatedAt: new Date().toISOString(),
      },
      patientData: {
        subjectId: result.subjectId,
        recordId: result.recordId,
        age: result.age,
        gender: result.gender,
      },
      classification: {
        modelUsed: result.modelUsed,
        predictedClass: result.predictedClass,
        description: result.classDescription,
        confidence: result.confidenceScore,
        probabilities: result.classProbabilities,
      },
      spectralBiomarkers: result.features,
      bandPowerDistribution: result.bandPowers,
      interpretation: result.interpretation,
      disclaimer:
        'NeuroDetect is an academic research prototype. Predictions represent computational statistical associations and are not intended to replace formal medical diagnosis by a certified neurologist.',
    };

    const blob = new Blob([JSON.stringify(reportData, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `NeuroDetect_Report_${result.subjectId}_${result.recordId}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const getBandColor = (band: string): string => {
    if (band.startsWith('Delta')) return '#2563EB';
    if (band.startsWith('Theta')) return '#EC4899';
    if (band.startsWith('Alpha')) return '#06B6D4';
    if (band.startsWith('Beta')) return '#7C3AED';
    return '#D946EF';
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto animate-in fade-in duration-150 text-left">
      {/* 1. Header Banner */}
      <div
        className="p-6 md:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6"
        style={{
          backgroundColor: '#FFFFFF',
          border: '1px solid #DDD6FE',
          boxShadow: '0 1px 3px rgba(24, 24, 27, 0.03)',
        }}
      >
        <div className="space-y-2">
          <div
            className="flex items-center gap-2 text-[9px] uppercase tracking-[0.2em] font-['JetBrains_Mono',monospace]"
            style={{ color: '#7C3AED' }}
          >
            <span style={{ width: '16px', height: '1px', backgroundColor: '#7C3AED', display: 'inline-block' }} />
            <span>§ 04 — SCREENING ASSESSMENT ARCHIVE</span>
          </div>
          <h2
            className="text-2xl md:text-3xl font-normal tracking-[-0.01em]"
            style={{ fontFamily: "'Cormorant Garamond', serif", color: '#18181B', lineHeight: 1.15 }}
          >
            Electrophysiological Screening Summary
          </h2>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-['JetBrains_Mono',monospace]" style={{ color: '#4B5563' }}>
            <span>Record: <strong style={{ color: '#18181B' }}>{result.recordId}</strong></span>
            <span>·</span>
            <span>Subject: <strong style={{ color: '#18181B' }}>{result.subjectId}</strong></span>
            <span>·</span>
            <span>Age: {result.age} yrs</span>
            <span>·</span>
            <span>Sex: {result.gender}</span>
            <span>·</span>
            <span>Model: {result.modelUsed}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            onClick={() => onNavigatePage('visualization')}
            className="nd-btn-outline cursor-pointer"
          >
            <Activity className="w-3.5 h-3.5" style={{ color: '#7C3AED' }} />
            <span>Examine Raw Traces</span>
          </button>
          <button
            onClick={downloadReport}
            className="nd-btn-primary cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download Audit Dossier</span>
          </button>
        </div>
      </div>

      {/* 2. Primary Classification Outcome Banner (Refined Natural Accent) */}
      <div
        className="p-6 md:p-8"
        style={{
          backgroundColor: isClassB ? '#FCE7F3' : isReview ? '#ECE1FF' : '#F3E8FF',
          border: `1px solid ${isClassB ? '#06B6D4' : isReview ? '#2563EB' : '#7C3AED'}`,
        }}
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <span
                className="px-2.5 py-1 text-[10px] font-['JetBrains_Mono',monospace] uppercase tracking-wider font-semibold"
                style={{
                  backgroundColor: isClassB ? '#06B6D4' : isReview ? '#2563EB' : '#7C3AED',
                  color: isClassB ? '#18181B' : isReview ? '#18181B' : '#FFFFFF',
                }}
              >
                {result.predictedClass}
              </span>
              <span className="text-xs font-['JetBrains_Mono',monospace] text-[#4B5563]">
                {isClassB
                  ? 'Significant Electrophysiological Slowing'
                  : isReview
                  ? 'Borderline Spectral Profile'
                  : 'Preserved Resting Oscillations'}
              </span>
            </div>

            <h3
              className="text-2xl md:text-3xl font-normal tracking-[-0.01em]"
              style={{ fontFamily: "'Cormorant Garamond', serif", color: '#18181B', lineHeight: 1.2 }}
            >
              {isClassB
                ? 'Candidate Cognitive Impairment Biomarker Profile Detected'
                : isReview
                ? 'Indeterminate Classification — Additional Multi-Modal Follow-Up Suggested'
                : 'Baseline Electrophysiological Dynamics Consistent with Normal Control Profile'}
            </h3>

            <p className="text-xs md:text-sm text-[#18181B] max-w-3xl leading-relaxed font-['Inter',sans-serif]">
              {result.classDescription}
            </p>
          </div>

          {/* Model Confidence Metric + 3D Cortical Activity */}
          <div className="flex flex-col sm:flex-row lg:flex-col gap-3 shrink-0 lg:w-64">
            <div
              className="p-4 bg-[#FFFFFF] border border-[#DDD6FE]"
            >
              <BrainVisualization3D
                variant="results"
                activeRegion={isClassB ? 'parietal' : 'all'}
                isElevatedSlowing={isClassB}
                height={150}
              />
            </div>
            <div
              className="p-5 flex flex-col justify-between"
              style={{
                backgroundColor: '#FFFFFF',
                border: '1px solid #DDD6FE',
              }}
            >
            <div>
              <span className="text-[9px] font-['JetBrains_Mono',monospace] uppercase tracking-[0.16em] text-[#4B5563] block mb-1">
                Ensemble Confidence
              </span>
              <div className="flex items-baseline gap-1.5">
                <span
                  className="text-3xl font-normal"
                  style={{ fontFamily: "'Cormorant Garamond', serif", color: '#18181B' }}
                >
                  {(result.confidenceScore * 100).toFixed(1)}%
                </span>
                <span className="text-[10px] font-['JetBrains_Mono',monospace] text-[#4B5563]">
                  Posterior
                </span>
              </div>
            </div>

            <div className="w-full h-1.5 bg-[#F8F7FC] mt-3 overflow-hidden">
              <div
                className="h-full"
                style={{
                  width: `${(result.confidenceScore * 100).toFixed(0)}%`,
                  backgroundColor: isClassB ? '#06B6D4' : '#7C3AED',
                }}
              />
            </div>
          </div>
          </div>
        </div>
      </div>

      {/* 3. Biomarkers & Comparative Spectral Density */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: 4 Key Spectral Biomarkers (7 cols) */}
        <div
          className="lg:col-span-7 p-6 space-y-4"
          style={{
            backgroundColor: '#FFFFFF',
            border: '1px solid #DDD6FE',
          }}
        >
          <div className="flex items-center justify-between pb-3 border-b border-[#F8F7FC]">
            <div>
              <span className="text-[9px] uppercase tracking-[0.2em] font-['JetBrains_Mono',monospace] text-[#7C3AED] block mb-0.5">
                Quantitative Indices
              </span>
              <h4
                className="text-lg font-normal tracking-[-0.01em]"
                style={{ fontFamily: "'Cormorant Garamond', serif", color: '#18181B' }}
              >
                Calculated Electrophysiological Biomarkers
              </h4>
            </div>
            <span className="text-[10px] font-['JetBrains_Mono',monospace] text-[#4B5563]">
              Welch PSD Periodogram
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {[
              {
                name: 'Theta / Beta Ratio',
                val: result.features.thetaBetaRatio.toFixed(2),
                unit: 'ratio',
                status: result.features.thetaBetaRatio > 2.0 ? 'warning' : 'normal',
                sig: result.features.thetaBetaRatio > 2.0 ? 'Elevated Slowing Index' : 'Within Normal Bounds',
              },
              {
                name: 'Dominant Peak Alpha',
                val: `${result.features.peakAlphaFrequency.toFixed(1)}`,
                unit: 'Hz',
                status: result.features.peakAlphaFrequency < 8.5 ? 'warning' : 'normal',
                sig: result.features.peakAlphaFrequency < 8.5 ? 'Peak Deceleration (<8.5 Hz)' : 'Preserved Alpha Rhythm',
              },
              {
                name: 'Spectral Entropy',
                val: result.features.spectralEntropy.toFixed(2),
                unit: 'bits',
                status: result.features.spectralEntropy < 0.75 ? 'warning' : 'normal',
                sig: result.features.spectralEntropy < 0.75 ? 'Reduced Microvolt Complexity' : 'Normal Dynamic Complexity',
              },
              {
                name: 'Relative Alpha Power',
                val: `${(result.features.relativeAlphaPower * 100).toFixed(1)}%`,
                unit: 'density',
                status: result.features.relativeAlphaPower < 0.2 ? 'warning' : 'normal',
                sig: result.features.relativeAlphaPower < 0.2 ? 'Attenuated Posterior Alpha' : 'Prominent Resting Oscillation',
              },
            ].map((b, idx) => {
              const isWarning = b.status === 'warning';
              return (
                <div
                  key={idx}
                  className="p-3.5 flex flex-col justify-between"
                  style={{
                    backgroundColor: isWarning ? '#FCE7F3' : '#DDD6FE',
                    border: `1px solid ${isWarning ? '#06B6D4' : '#DDD6FE'}`,
                  }}
                >
                  <div>
                    <span className="text-[9px] uppercase tracking-wider font-['JetBrains_Mono',monospace] text-[#4B5563] block">
                      {b.name}
                    </span>
                    <div className="flex items-baseline gap-1.5 mt-1">
                      <span className="font-['JetBrains_Mono',monospace] font-bold text-lg text-[#18181B]">
                        {b.val}
                      </span>
                      <span className="text-[10px] text-[#4B5563] font-['JetBrains_Mono',monospace]">
                        {b.unit}
                      </span>
                    </div>
                  </div>
                  <div className="mt-3 pt-2 border-t border-[#DDD6FE]/60">
                    <span
                      className="text-[9px] font-['JetBrains_Mono',monospace] block truncate"
                      style={{ color: isWarning ? '#6D28D9' : '#7C3AED' }}
                    >
                      {b.sig}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Band Power Distribution (5 cols) */}
        <div
          className="lg:col-span-5 p-6 flex flex-col justify-between"
          style={{
            backgroundColor: '#FFFFFF',
            border: '1px solid #DDD6FE',
          }}
        >
          <div>
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#F8F7FC]">
              <div>
                <span className="text-[9px] uppercase tracking-[0.2em] font-['JetBrains_Mono',monospace] text-[#7C3AED] block mb-0.5">
                  Frequency Bands
                </span>
                <h4
                  className="text-lg font-normal tracking-[-0.01em]"
                  style={{ fontFamily: "'Cormorant Garamond', serif", color: '#18181B' }}
                >
                  Relative Band Power Density
                </h4>
              </div>
              <span className="text-[10px] font-['JetBrains_Mono',monospace] text-[#4B5563]">
                0.5–45 Hz
              </span>
            </div>

            <div className="space-y-3 pt-1">
              {result.bandPowers.map((bp) => (
                <div key={bp.band}>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="text-[#18181B] font-medium">{bp.band}</span>
                    <span className="font-['JetBrains_Mono',monospace] font-semibold text-[#18181B]">
                      {(bp.patientPower * 100).toFixed(1)}%
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-[#F8F7FC] overflow-hidden">
                    <div
                      className="h-full"
                      style={{
                        width: `${Math.min(100, Math.round(bp.patientPower * 100))}%`,
                        backgroundColor: getBandColor(bp.band),
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-4 mt-4 border-t border-[#F8F7FC] text-[11px] text-[#4B5563]">
            {isClassB
              ? 'Noticeable shift toward lower frequencies (elevated theta/delta ratios).'
              : 'Preserved peak in posterior dominant alpha band (8–13 Hz).'}
          </div>
        </div>
      </div>

      {/* 4. Qualitative Electrophysiological Interpretation */}
      <div
        className="p-6 md:p-8 space-y-4"
        style={{
          backgroundColor: '#FFFFFF',
          border: '1px solid #DDD6FE',
        }}
      >
        <div className="flex items-center justify-between pb-3 border-b border-[#F8F7FC]">
          <span className="text-[9px] uppercase tracking-[0.2em] font-['JetBrains_Mono',monospace] text-[#7C3AED]">
            Clinical Interpretation Narrative
          </span>
          <span className="text-[10px] font-['JetBrains_Mono',monospace] text-[#4B5563]">
            Automated Research Synthesis
          </span>
        </div>

        <p className="text-xs md:text-sm text-[#18181B] leading-relaxed font-['Inter',sans-serif]">
          {result.interpretation}
        </p>

        <div
          className="p-4 flex items-start gap-3 text-xs"
          style={{
            backgroundColor: '#DDD6FE',
            border: '1px solid #DDD6FE',
            color: '#4B5563',
          }}
        >
          <ShieldCheck className="w-4 h-4 text-[#7C3AED] shrink-0 mt-0.5" />
          <div className="leading-relaxed">
            <strong className="text-[#18181B]">Academic Research Disclaimer:</strong> NeuroDetect is a computational neuroscience research platform designed for statistical exploration of electrophysiological markers. Outputs do not constitute formal neurological diagnoses.
          </div>
        </div>
      </div>
    </div>
  );
};
