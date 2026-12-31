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
          border: '1px solid #DCE7F3',
          boxShadow: '0 1px 3px rgba(16, 38, 56, 0.03)',
        }}
      >
        <div className="space-y-2">
          <div
            className="flex items-center gap-2 text-[9px] uppercase tracking-[0.2em] font-['JetBrains_Mono',monospace]"
            style={{ color: '#E83E91' }}
          >
            <span style={{ width: '16px', height: '1px', backgroundColor: '#E83E91', display: 'inline-block' }} />
            <span>§ 01 — COHORT SURVEILLANCE & EVALUATION</span>
          </div>
          <h2
            className="text-2xl md:text-3xl font-normal tracking-[-0.01em]"
            style={{ fontFamily: "'Cormorant Garamond', serif", color: '#102638', lineHeight: 1.15 }}
          >
            Electrophysiological Cohort Dashboard
          </h2>
          <p
            className="text-xs md:text-sm leading-relaxed max-w-2xl font-['Inter',sans-serif]"
            style={{ color: '#64748B' }}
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
            <Activity className="w-3.5 h-3.5" style={{ color: '#E83E91' }} />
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
            border: '1px solid #DCE7F3',
            boxShadow: '0 1px 3px rgba(16, 38, 56, 0.03)',
          }}
        >
          <div>
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#F1F5F9]">
              <span className="text-[9px] uppercase tracking-[0.2em] font-['JetBrains_Mono',monospace] text-[#E83E91]">
                Core Clinical Benchmark · GroupKFold CV
              </span>
              <span className="text-[10px] font-['JetBrains_Mono',monospace] text-[#E83E91] bg-[#FDF2F8] px-2 py-0.5 border border-[#FBCFE8]">
                Zero Patient Leakage
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 my-2">
              <div>
                <span className="text-xs font-['Inter',sans-serif] text-[#64748B] block">
                  Ensemble Balanced Accuracy
                </span>
                <div className="flex items-baseline gap-2 mt-1">
                  <span
                    className="text-4xl md:text-5xl font-normal"
                    style={{ fontFamily: "'Cormorant Garamond', serif", color: '#102638' }}
                  >
                    96.2%
                  </span>
                  <span className="text-[11px] font-['JetBrains_Mono',monospace] text-[#E83E91]">
                    ±1.4% AUC
                  </span>
                </div>
                <p className="text-[11px] text-[#64748B] mt-2 leading-relaxed">
                  Evaluated across independent cross-validation folds on resting-state recordings.
                </p>
              </div>

              <div className="sm:border-l sm:border-[#F1F5F9] sm:pl-6">
                <span className="text-xs font-['Inter',sans-serif] text-[#64748B] block">
                  Active Screening Cohort
                </span>
                <div className="flex items-baseline gap-2 mt-1">
                  <span
                    className="text-4xl md:text-5xl font-normal"
                    style={{ fontFamily: "'Cormorant Garamond', serif", color: '#102638' }}
                  >
                    32
                  </span>
                  <span className="text-[11px] font-['JetBrains_Mono',monospace] text-[#E83E91]">
                    Subjects Enrolled
                  </span>
                </div>
                <p className="text-[11px] text-[#64748B] mt-2 leading-relaxed">
                  18 longitudinal visit identifiers from the OASIS baseline protocol.
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-5 mt-4 border-t border-[#F1F5F9] text-xs">
            <div className="p-2.5 bg-[#E5F0FF] border border-[#DCE7F3]">
              <span className="text-[9px] uppercase tracking-wider font-['JetBrains_Mono',monospace] text-[#64748B] block">
                Total Screenings
              </span>
              <span className="font-semibold text-sm text-[#102638] mt-0.5 block">
                1,428 Sessions
              </span>
            </div>
            <div className="p-2.5 bg-[#E5F0FF] border border-[#DCE7F3]">
              <span className="text-[9px] uppercase tracking-wider font-['JetBrains_Mono',monospace] text-[#64748B] block">
                Conditioned Signal
              </span>
              <span className="font-semibold text-sm text-[#102638] mt-0.5 block">
                3,892 Hours
              </span>
            </div>
            <div className="p-2.5 bg-[#E5F0FF] border border-[#DCE7F3] col-span-2 sm:col-span-1">
              <span className="text-[9px] uppercase tracking-wider font-['JetBrains_Mono',monospace] text-[#64748B] block">
                Lead Montage
              </span>
              <span className="font-semibold text-sm text-[#102638] mt-0.5 block">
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
            border: '1px solid #DCE7F3',
            boxShadow: '0 1px 3px rgba(16, 38, 56, 0.03)',
          }}
        >
          <div>
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#F1F5F9]">
              <span className="text-[9px] uppercase tracking-[0.2em] font-['JetBrains_Mono',monospace] text-[#E83E91]">
                Cohort Spectral Profile (PSD)
              </span>
              <span className="text-[10px] font-['JetBrains_Mono',monospace] text-[#64748B]">
                Welch 0.5–45 Hz
              </span>
            </div>

            <p className="text-xs text-[#64748B] mb-4 leading-relaxed">
              Relative band power density breakdown illustrating typical cohort resting distributions:
            </p>

            {/* Natural Colored Band Bars */}
            <div className="space-y-3">
              {[
                { band: 'Delta (0.5–4 Hz)', pct: 32, color: '#64748B', desc: 'Galvanic/Subcortical baseline' },
                { band: 'Theta (4–8 Hz)', pct: 28, color: '#56C6D8', desc: 'Key electrophysiological slowing marker' },
                { band: 'Alpha (8–13 Hz)', pct: 24, color: '#E83E91', desc: 'Posterior resting alpha rhythm' },
                { band: 'Beta (13–30 Hz)', pct: 12, color: '#E83E91', desc: 'Frontal cognitive activity' },
                { band: 'Gamma (30–45 Hz)', pct: 4, color: '#56C6D8', desc: 'Cortical synchronization' },
              ].map((b) => (
                <div key={b.band}>
                  <div className="flex items-center justify-between text-xs mb-1 font-['Inter',sans-serif]">
                    <span className="font-medium text-[#102638]">{b.band}</span>
                    <span className="font-['JetBrains_Mono',monospace] text-[11px] text-[#102638] font-semibold">
                      {b.pct}%
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-[#F1F5F9] overflow-hidden">
                    <div
                      className="h-full transition-all duration-300"
                      style={{ width: `${b.pct}%`, backgroundColor: b.color }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-4 mt-4 border-t border-[#F1F5F9] flex items-center justify-between text-[11px] text-[#64748B]">
            <span>Theta / Alpha Ratio: <strong className="text-[#102638]">1.17</strong></span>
            <span className="text-[#E83E91] font-['JetBrains_Mono',monospace]">Stable Baseline</span>
          </div>
        </div>
      </div>

      {/* 2.5 Interactive 3D Cortical Surveillance */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Interactive3DCard
          className="lg:col-span-5 p-5"
          style={{
            backgroundColor: '#FFFFFF',
            border: '1px solid #DCE7F3',
          }}
        >
          <div className="flex items-center justify-between pb-2.5 mb-2 border-b border-[#F1F5F9]">
            <span className="text-[9px] uppercase tracking-[0.2em] font-['JetBrains_Mono',monospace] text-[#E83E91]">
              3D Spatial Cortical Monitor
            </span>
            <span className="text-[9px] font-['JetBrains_Mono',monospace] text-[#E83E91] bg-[#FDF2F8] px-2 py-0.5 border border-[#FBCFE8]">
              10-20 Live Map
            </span>
          </div>
          <BrainVisualization3D variant="dashboard" activeRegion="all" height={240} />
        </Interactive3DCard>

        <div
          className="lg:col-span-7 p-6 flex flex-col justify-between"
          style={{
            backgroundColor: '#E5F0FF',
            border: '1px solid #DCE7F3',
          }}
        >
          <div>
            <span className="text-[9px] uppercase tracking-[0.2em] font-['JetBrains_Mono',monospace] text-[#E83E91] block mb-1">
              Cortical Topology &amp; Recent Activity
            </span>
            <h3
              className="text-2xl font-normal mb-2"
              style={{ fontFamily: "'Cormorant Garamond', serif", color: '#102638' }}
            >
              Active Screening Telemetry
            </h3>
            <p className="text-xs text-[#64748B] leading-relaxed">
              Showing {records.length} recorded sessions across frontal, central, parietal, and occipital 10-20 derivations. Select any recent session below to inspect its full spectral dossier.
            </p>
          </div>
          <div className="grid grid-cols-3 gap-3 mt-4">
            <div className="p-3 bg-[#FFFFFF] border border-[#DCE7F3]">
              <span className="text-[9px] font-['JetBrains_Mono',monospace] uppercase text-[#64748B] block">Class A</span>
              <span className="text-lg font-medium text-[#E83E91]">
                {records.filter((r) => r.result === 'Model Class A').length}
              </span>
            </div>
            <div className="p-3 bg-[#FFFFFF] border border-[#DCE7F3]">
              <span className="text-[9px] font-['JetBrains_Mono',monospace] uppercase text-[#64748B] block">Class B</span>
              <span className="text-lg font-medium text-[#C21872]">
                {records.filter((r) => r.result === 'Model Class B').length}
              </span>
            </div>
            <div className="p-3 bg-[#FFFFFF] border border-[#DCE7F3]">
              <span className="text-[9px] font-['JetBrains_Mono',monospace] uppercase text-[#64748B] block">Review</span>
              <span className="text-lg font-medium text-[#3B5268]">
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
          border: '1px solid #DCE7F3',
        }}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div
              className="w-8 h-8 flex items-center justify-center shrink-0"
              style={{ backgroundColor: '#FDF2F8', color: '#E83E91' }}
            >
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-sm font-medium text-[#102638]">
                Electrophysiological Inference Engine (v2.1)
              </h4>
              <p className="text-xs text-[#64748B]">
                SciPy 4th-order Butterworth digital filtering + Scikit-learn Random Forest classifier active.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 self-end sm:self-auto">
            <span
              className="px-2.5 py-1 text-[10px] font-['JetBrains_Mono',monospace] uppercase tracking-wider"
              style={{
                backgroundColor: '#FDF2F8',
                color: '#E83E91',
                border: '1px solid #FBCFE8',
              }}
            >
              Ready for EDF Ingestion
            </span>
            <button
              onClick={() => onNavigatePage('settings')}
              className="text-xs text-[#E83E91] hover:underline font-['JetBrains_Mono',monospace]"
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
          border: '1px solid #DCE7F3',
        }}
      >
        {/* Table Header Controls */}
        <div
          className="p-4 md:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          style={{ borderBottom: '1px solid #DCE7F3' }}
        >
          <div>
            <h3
              className="text-lg font-normal tracking-[-0.01em]"
              style={{ fontFamily: "'Cormorant Garamond', serif", color: '#102638' }}
            >
              Recent Clinical Subject Screenings
            </h3>
            <p className="text-xs text-[#64748B] mt-0.5 font-['Inter',sans-serif]">
              Audit trail of recent resting-state screening sessions and classification outputs.
            </p>
          </div>

          <button
            onClick={() => onNavigatePage('history')}
            className="text-xs font-['JetBrains_Mono',monospace] text-[#E83E91] hover:underline flex items-center gap-1 cursor-pointer self-start sm:self-auto"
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
                  backgroundColor: '#E5F0FF',
                  color: '#64748B',
                  borderBottom: '1px solid #DCE7F3',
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
            <tbody className="divide-y divide-[#F1F5F9] font-['Inter',sans-serif] text-[#102638]">
              {records.slice(0, 6).map((r) => (
                <tr
                  key={r.id}
                  className="hover:bg-[#E5F0FF] transition-colors"
                >
                  <td className="py-3.5 px-5 font-['JetBrains_Mono',monospace] text-[11px] font-medium text-[#102638]">
                    {r.id}
                  </td>
                  <td className="py-3.5 px-5 font-['JetBrains_Mono',monospace] text-xs font-semibold text-[#102638]">
                    {r.subjectId}
                  </td>
                  <td className="py-3.5 px-5 font-['JetBrains_Mono',monospace] text-[11px] text-[#64748B]">
                    {r.date}
                  </td>
                  <td className="py-3.5 px-5 text-[#64748B] font-['JetBrains_Mono',monospace] text-[11px]">
                    {r.channelsCount} leads · {r.samplingRate} Hz
                  </td>
                  <td className="py-3.5 px-5">
                    {r.result === 'Model Class A' && (
                      <span
                        className="inline-flex items-center px-2 py-0.5 text-[9px] font-['JetBrains_Mono',monospace] uppercase tracking-wider"
                        style={{
                          backgroundColor: '#FDF2F8',
                          border: '1px solid #FBCFE8',
                          color: '#102638',
                        }}
                      >
                        Class A (Baseline)
                      </span>
                    )}
                    {r.result === 'Model Class B' && (
                      <span
                        className="inline-flex items-center px-2 py-0.5 text-[9px] font-['JetBrains_Mono',monospace] uppercase tracking-wider"
                        style={{
                          backgroundColor: '#FFF1F6',
                          border: '1px solid #FBCFE8',
                          color: '#C21872',
                        }}
                      >
                        Class B (Slowing)
                      </span>
                    )}
                    {r.result === 'Requires Review' && (
                      <span
                        className="inline-flex items-center px-2 py-0.5 text-[9px] font-['JetBrains_Mono',monospace] uppercase tracking-wider"
                        style={{
                          backgroundColor: '#F0E1F4',
                          border: '1px solid #F0E1F4',
                          color: '#102638',
                        }}
                      >
                        Requires Review
                      </span>
                    )}
                  </td>
                  <td className="py-3.5 px-5 font-['JetBrains_Mono',monospace] text-xs font-semibold text-[#102638]">
                    {r.confidence > 0 ? `${(r.confidence * 100).toFixed(1)}%` : '—'}
                  </td>
                  <td className="py-3.5 px-5">
                    <span
                      className="inline-flex items-center gap-1.5 px-2 py-0.5 text-[9px] font-['JetBrains_Mono',monospace] uppercase tracking-wider"
                      style={{
                        backgroundColor: r.status === 'Completed' ? '#FDF2F8' : '#F0E1F4',
                        color: r.status === 'Completed' ? '#E83E91' : '#102638',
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
                        border: '1px solid #DCE7F3',
                        backgroundColor: '#FFFFFF',
                        color: '#E83E91',
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.backgroundColor = '#FDF2F8';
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
