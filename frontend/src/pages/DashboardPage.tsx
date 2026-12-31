import React from 'react';
import {
  Activity,
  Brain,
  CheckCircle2,
  Clock,
  Eye,
  Plus,
  ShieldCheck,
  TrendingUp,
  FileText,
  Users,
  Layers,
  ArrowRight,
} from 'lucide-react';
import type { AnalysisRecord, PageView } from '../types';
import { BrainVisualization3D } from '../components/three/BrainVisualization3D';
import { Interactive3DCard } from '../components/three/MotionPrimitives';

interface DashboardPageProps {
  records: AnalysisRecord[];
  onNavigatePage: (page: PageView) => void;
  onSelectRecord: (record: AnalysisRecord) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  records,
  onNavigatePage,
  onSelectRecord,
}) => {
  return (
    <div className="space-y-8 max-w-7xl mx-auto animate-in fade-in duration-150 text-left">
      {/* 1. Editorial Welcome Banner */}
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
            <span>§ 01 — COHORT SURVEILLANCE & EVALUATION</span>
          </div>
          <h2
            className="text-2xl md:text-3xl font-normal tracking-[-0.01em]"
            style={{ fontFamily: "'Cormorant Garamond', serif", color: '#18181B', lineHeight: 1.15 }}
          >
            Electrophysiological Cohort Dashboard
          </h2>
          <p
            className="text-xs md:text-sm leading-relaxed max-w-2xl font-['Inter',sans-serif]"
            style={{ color: '#4B5563' }}
          >
            Real-time monitoring of EEG spectral signatures, multi-lead montage records,
            and machine-learning screening outcomes across longitudinal participant studies.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            onClick={() => onNavigatePage('visualization')}
            className="nd-btn-outline cursor-pointer"
          >
            <Activity className="w-3.5 h-3.5" style={{ color: '#7C3AED' }} />
            <span>Waveform Station</span>
          </button>
          <button
            onClick={() => onNavigatePage('analysis')}
            className="nd-btn-primary cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New EEG Analysis</span>
          </button>
        </div>
      </div>

      {/* 2. Asymmetric Metrics & Scientific Pulse (Natural Depth & Variety) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Column: Key Benchmark & Volumetric Pulse (7 cols) */}
        <div
          className="lg:col-span-7 p-6 flex flex-col justify-between"
          style={{
            backgroundColor: '#FFFFFF',
            border: '1px solid #DDD6FE',
            boxShadow: '0 1px 3px rgba(24, 24, 27, 0.03)',
          }}
        >
          <div>
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#F8F7FC]">
              <span className="text-[9px] uppercase tracking-[0.2em] font-['JetBrains_Mono',monospace] text-[#7C3AED]">
                Core Clinical Benchmark · GroupKFold CV
              </span>
              <span className="text-[10px] font-['JetBrains_Mono',monospace] text-[#7C3AED] bg-[#F3E8FF] px-2 py-0.5 border border-[#DDD6FE]">
                Zero Patient Leakage
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 my-2">
              <div>
                <span className="text-xs font-['Inter',sans-serif] text-[#4B5563] block">
                  Ensemble Balanced Accuracy
                </span>
                <div className="flex items-baseline gap-2 mt-1">
                  <span
                    className="text-4xl md:text-5xl font-normal"
                    style={{ fontFamily: "'Cormorant Garamond', serif", color: '#18181B' }}
                  >
                    96.2%
                  </span>
                  <span className="text-[11px] font-['JetBrains_Mono',monospace] text-[#7C3AED]">
                    ±1.4% AUC
                  </span>
                </div>
                <p className="text-[11px] text-[#4B5563] mt-2 leading-relaxed">
                  Evaluated across independent cross-validation folds on resting-state recordings.
                </p>
              </div>

              <div className="sm:border-l sm:border-[#F8F7FC] sm:pl-6">
                <span className="text-xs font-['Inter',sans-serif] text-[#4B5563] block">
                  Active Screening Cohort
                </span>
                <div className="flex items-baseline gap-2 mt-1">
                  <span
                    className="text-4xl md:text-5xl font-normal"
                    style={{ fontFamily: "'Cormorant Garamond', serif", color: '#18181B' }}
                  >
                    32
                  </span>
                  <span className="text-[11px] font-['JetBrains_Mono',monospace] text-[#7C3AED]">
                    Subjects Enrolled
                  </span>
                </div>
                <p className="text-[11px] text-[#4B5563] mt-2 leading-relaxed">
                  18 longitudinal visit identifiers from the OASIS baseline protocol.
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-5 mt-4 border-t border-[#F8F7FC] text-xs">
            <div className="p-2.5 bg-[#DDD6FE] border border-[#DDD6FE]">
              <span className="text-[9px] uppercase tracking-wider font-['JetBrains_Mono',monospace] text-[#4B5563] block">
                Total Screenings
              </span>
              <span className="font-semibold text-sm text-[#18181B] mt-0.5 block">
                1,428 Sessions
              </span>
            </div>
            <div className="p-2.5 bg-[#DDD6FE] border border-[#DDD6FE]">
              <span className="text-[9px] uppercase tracking-wider font-['JetBrains_Mono',monospace] text-[#4B5563] block">
                Conditioned Signal
              </span>
              <span className="font-semibold text-sm text-[#18181B] mt-0.5 block">
                3,892 Hours
              </span>
            </div>
            <div className="p-2.5 bg-[#DDD6FE] border border-[#DDD6FE] col-span-2 sm:col-span-1">
              <span className="text-[9px] uppercase tracking-wider font-['JetBrains_Mono',monospace] text-[#4B5563] block">
                Lead Montage
              </span>
              <span className="font-semibold text-sm text-[#18181B] mt-0.5 block">
                10-20 Standard (16-ch)
              </span>
            </div>
          </div>
        </div>

        {/* Right Column: Spectral Power Distribution (5 cols) */}
        <div
          className="lg:col-span-5 p-6 flex flex-col justify-between"
          style={{
            backgroundColor: '#FFFFFF',
            border: '1px solid #DDD6FE',
            boxShadow: '0 1px 3px rgba(24, 24, 27, 0.03)',
          }}
        >
          <div>
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#F8F7FC]">
              <span className="text-[9px] uppercase tracking-[0.2em] font-['JetBrains_Mono',monospace] text-[#7C3AED]">
                Cohort Spectral Profile (PSD)
              </span>
              <span className="text-[10px] font-['JetBrains_Mono',monospace] text-[#4B5563]">
                Welch 0.5–45 Hz
              </span>
            </div>

            <p className="text-xs text-[#4B5563] mb-4 leading-relaxed">
              Relative band power density breakdown illustrating typical cohort resting distributions:
            </p>

            {/* Natural Colored Band Bars */}
            <div className="space-y-3">
              {[
                { band: 'Delta (0.5–4 Hz)', pct: 32, color: '#4B5563', desc: 'Galvanic/Subcortical baseline' },
                { band: 'Theta (4–8 Hz)', pct: 28, color: '#06B6D4', desc: 'Key electrophysiological slowing marker' },
                { band: 'Alpha (8–13 Hz)', pct: 24, color: '#7C3AED', desc: 'Posterior resting alpha rhythm' },
                { band: 'Beta (13–30 Hz)', pct: 12, color: '#7C3AED', desc: 'Frontal cognitive activity' },
                { band: 'Gamma (30–45 Hz)', pct: 4, color: '#06B6D4', desc: 'Cortical synchronization' },
              ].map((b) => (
                <div key={b.band}>
                  <div className="flex items-center justify-between text-xs mb-1 font-['Inter',sans-serif]">
                    <span className="font-medium text-[#18181B]">{b.band}</span>
                    <span className="font-['JetBrains_Mono',monospace] text-[11px] text-[#18181B] font-semibold">
                      {b.pct}%
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-[#F8F7FC] overflow-hidden">
                    <div
                      className="h-full transition-all duration-300"
                      style={{ width: `${b.pct}%`, backgroundColor: b.color }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-4 mt-4 border-t border-[#F8F7FC] flex items-center justify-between text-[11px] text-[#4B5563]">
            <span>Theta / Alpha Ratio: <strong className="text-[#18181B]">1.17</strong></span>
            <span className="text-[#7C3AED] font-['JetBrains_Mono',monospace]">Stable Baseline</span>
          </div>
        </div>
      </div>

      {/* 2.5 Interactive 3D Cortical Surveillance */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Interactive3DCard
          className="lg:col-span-5 p-5"
          style={{
            backgroundColor: '#FFFFFF',
            border: '1px solid #DDD6FE',
          }}
        >
          <div className="flex items-center justify-between pb-2.5 mb-2 border-b border-[#F8F7FC]">
            <span className="text-[9px] uppercase tracking-[0.2em] font-['JetBrains_Mono',monospace] text-[#7C3AED]">
              3D Spatial Cortical Monitor
            </span>
            <span className="text-[9px] font-['JetBrains_Mono',monospace] text-[#7C3AED] bg-[#F3E8FF] px-2 py-0.5 border border-[#DDD6FE]">
              10-20 Live Map
            </span>
          </div>
          <BrainVisualization3D variant="dashboard" activeRegion="all" height={240} />
        </Interactive3DCard>

        <div
          className="lg:col-span-7 p-6 flex flex-col justify-between"
          style={{
            backgroundColor: '#DDD6FE',
            border: '1px solid #DDD6FE',
          }}
        >
          <div>
            <span className="text-[9px] uppercase tracking-[0.2em] font-['JetBrains_Mono',monospace] text-[#7C3AED] block mb-1">
              Cortical Topology &amp; Recent Activity
            </span>
            <h3
              className="text-2xl font-normal mb-2"
              style={{ fontFamily: "'Cormorant Garamond', serif", color: '#18181B' }}
            >
              Active Screening Telemetry
            </h3>
            <p className="text-xs text-[#4B5563] leading-relaxed">
              Showing {records.length} recorded sessions across frontal, central, parietal, and occipital 10-20 derivations. Select any recent session below to inspect its full spectral dossier.
            </p>
          </div>
          <div className="grid grid-cols-3 gap-3 mt-4">
            <div className="p-3 bg-[#FFFFFF] border border-[#DDD6FE]">
              <span className="text-[9px] font-['JetBrains_Mono',monospace] uppercase text-[#4B5563] block">Class A</span>
              <span className="text-lg font-medium text-[#7C3AED]">
                {records.filter((r) => r.result === 'Model Class A').length}
              </span>
            </div>
            <div className="p-3 bg-[#FFFFFF] border border-[#DDD6FE]">
              <span className="text-[9px] font-['JetBrains_Mono',monospace] uppercase text-[#4B5563] block">Class B</span>
              <span className="text-lg font-medium text-[#6D28D9]">
                {records.filter((r) => r.result === 'Model Class B').length}
              </span>
            </div>
            <div className="p-3 bg-[#FFFFFF] border border-[#DDD6FE]">
              <span className="text-[9px] font-['JetBrains_Mono',monospace] uppercase text-[#4B5563] block">Review</span>
              <span className="text-lg font-medium text-[#6B7280]">
                {records.filter((r) => r.result === 'Requires Review').length}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Real-Time Pipeline Readiness */}
      <div
        className="p-5"
        style={{
          backgroundColor: '#FFFFFF',
          border: '1px solid #DDD6FE',
        }}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div
              className="w-8 h-8 flex items-center justify-center shrink-0"
              style={{ backgroundColor: '#F3E8FF', color: '#7C3AED' }}
            >
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-sm font-medium text-[#18181B]">
                Electrophysiological Inference Engine (v2.1)
              </h4>
              <p className="text-xs text-[#4B5563]">
                SciPy 4th-order Butterworth digital filtering + Scikit-learn Random Forest classifier active.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 self-end sm:self-auto">
            <span
              className="px-2.5 py-1 text-[10px] font-['JetBrains_Mono',monospace] uppercase tracking-wider"
              style={{
                backgroundColor: '#F3E8FF',
                color: '#7C3AED',
                border: '1px solid #DDD6FE',
              }}
            >
              Ready for EDF Ingestion
            </span>
            <button
              onClick={() => onNavigatePage('settings')}
              className="text-xs text-[#7C3AED] hover:underline font-['JetBrains_Mono',monospace]"
            >
              View Filter Specs →
            </button>
          </div>
        </div>
      </div>

      {/* 4. Precision Registry: Recent Subject Analyses */}
      <div
        style={{
          backgroundColor: '#FFFFFF',
          border: '1px solid #DDD6FE',
        }}
      >
        {/* Table Header Controls */}
        <div
          className="p-4 md:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          style={{ borderBottom: '1px solid #DDD6FE' }}
        >
          <div>
            <h3
              className="text-lg font-normal tracking-[-0.01em]"
              style={{ fontFamily: "'Cormorant Garamond', serif", color: '#18181B' }}
            >
              Recent Clinical Subject Screenings
            </h3>
            <p className="text-xs text-[#4B5563] mt-0.5 font-['Inter',sans-serif]">
              Audit trail of recent resting-state screening sessions and classification outputs.
            </p>
          </div>

          <button
            onClick={() => onNavigatePage('history')}
            className="text-xs font-['JetBrains_Mono',monospace] text-[#7C3AED] hover:underline flex items-center gap-1 cursor-pointer self-start sm:self-auto"
          >
            <span>View Full Archive ({records.length})</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>

        {/* The Records Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr
                className="font-['JetBrains_Mono',monospace] text-[9px] uppercase tracking-[0.16em]"
                style={{
                  backgroundColor: '#DDD6FE',
                  color: '#4B5563',
                  borderBottom: '1px solid #DDD6FE',
                }}
              >
                <th className="py-3 px-5">Record ID</th>
                <th className="py-3 px-5">Subject ID</th>
                <th className="py-3 px-5">Timestamp</th>
                <th className="py-3 px-5">Montage</th>
                <th className="py-3 px-5">Classifier Output</th>
                <th className="py-3 px-5">Confidence</th>
                <th className="py-3 px-5">Status</th>
                <th className="py-3 px-5 text-right">Inspect</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F8F7FC] font-['Inter',sans-serif] text-[#18181B]">
              {records.slice(0, 6).map((r) => (
                <tr
                  key={r.id}
                  className="hover:bg-[#DDD6FE] transition-colors"
                >
                  <td className="py-3.5 px-5 font-['JetBrains_Mono',monospace] text-[11px] font-medium text-[#18181B]">
                    {r.id}
                  </td>
                  <td className="py-3.5 px-5 font-['JetBrains_Mono',monospace] text-xs font-semibold text-[#18181B]">
                    {r.subjectId}
                  </td>
                  <td className="py-3.5 px-5 font-['JetBrains_Mono',monospace] text-[11px] text-[#4B5563]">
                    {r.date}
                  </td>
                  <td className="py-3.5 px-5 text-[#4B5563] font-['JetBrains_Mono',monospace] text-[11px]">
                    {r.channelsCount} leads · {r.samplingRate} Hz
                  </td>
                  <td className="py-3.5 px-5">
                    {r.result === 'Model Class A' && (
                      <span
                        className="inline-flex items-center px-2 py-0.5 text-[9px] font-['JetBrains_Mono',monospace] uppercase tracking-wider"
                        style={{
                          backgroundColor: '#F3E8FF',
                          border: '1px solid #DDD6FE',
                          color: '#18181B',
                        }}
                      >
                        Class A (Baseline)
                      </span>
                    )}
                    {r.result === 'Model Class B' && (
                      <span
                        className="inline-flex items-center px-2 py-0.5 text-[9px] font-['JetBrains_Mono',monospace] uppercase tracking-wider"
                        style={{
                          backgroundColor: '#FCE7F3',
                          border: '1px solid #DDD6FE',
                          color: '#6D28D9',
                        }}
                      >
                        Class B (Slowing)
                      </span>
                    )}
                    {r.result === 'Requires Review' && (
                      <span
                        className="inline-flex items-center px-2 py-0.5 text-[9px] font-['JetBrains_Mono',monospace] uppercase tracking-wider"
                        style={{
                          backgroundColor: '#ECE1FF',
                          border: '1px solid #ECE1FF',
                          color: '#18181B',
                        }}
                      >
                        Requires Review
                      </span>
                    )}
                  </td>
                  <td className="py-3.5 px-5 font-['JetBrains_Mono',monospace] text-xs font-semibold text-[#18181B]">
                    {r.confidence > 0 ? `${(r.confidence * 100).toFixed(1)}%` : '—'}
                  </td>
                  <td className="py-3.5 px-5">
                    <span
                      className="inline-flex items-center gap-1.5 px-2 py-0.5 text-[9px] font-['JetBrains_Mono',monospace] uppercase tracking-wider"
                      style={{
                        backgroundColor: r.status === 'Completed' ? '#F3E8FF' : '#ECE1FF',
                        color: r.status === 'Completed' ? '#7C3AED' : '#18181B',
                      }}
                    >
                      {r.status}
                    </span>
                  </td>
                  <td className="py-3.5 px-5 text-right">
                    <button
                      onClick={() => onSelectRecord(r)}
                      title="Inspect analysis outcome"
                      className="p-1.5 transition-colors cursor-pointer"
                      style={{
                        border: '1px solid #DDD6FE',
                        backgroundColor: '#FFFFFF',
                        color: '#7C3AED',
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.backgroundColor = '#F3E8FF';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.backgroundColor = '#FFFFFF';
                      }}
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
