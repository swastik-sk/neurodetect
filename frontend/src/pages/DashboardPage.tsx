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
          border: '1px solid #E2DDD5',
          boxShadow: '0 1px 3px rgba(53, 58, 54, 0.03)',
        }}
      >
        <div className="space-y-2">
          <div
            className="flex items-center gap-2 text-[9px] uppercase tracking-[0.2em] font-['JetBrains_Mono',monospace]"
            style={{ color: '#789483' }}
          >
            <span style={{ width: '16px', height: '1px', backgroundColor: '#789483', display: 'inline-block' }} />
            <span>§ 01 — COHORT SURVEILLANCE & EVALUATION</span>
          </div>
          <h2
            className="text-2xl md:text-3xl font-normal tracking-[-0.01em]"
            style={{ fontFamily: "'Cormorant Garamond', serif", color: '#353A36', lineHeight: 1.15 }}
          >
            Electrophysiological Cohort Dashboard
          </h2>
          <p
            className="text-xs md:text-sm leading-relaxed max-w-2xl font-['Inter',sans-serif]"
            style={{ color: '#858983' }}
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
            <Activity className="w-3.5 h-3.5" style={{ color: '#5D8277' }} />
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
            border: '1px solid #E2DDD5',
            boxShadow: '0 1px 3px rgba(53, 58, 54, 0.03)',
          }}
        >
          <div>
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#F6F4EF]">
              <span className="text-[9px] uppercase tracking-[0.2em] font-['JetBrains_Mono',monospace] text-[#789483]">
                Core Clinical Benchmark · GroupKFold CV
              </span>
              <span className="text-[10px] font-['JetBrains_Mono',monospace] text-[#5D8277] bg-[#E3EBE4] px-2 py-0.5 border border-[#D1DCD3]">
                Zero Patient Leakage
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 my-2">
              <div>
                <span className="text-xs font-['Inter',sans-serif] text-[#858983] block">
                  Ensemble Balanced Accuracy
                </span>
                <div className="flex items-baseline gap-2 mt-1">
                  <span
                    className="text-4xl md:text-5xl font-normal"
                    style={{ fontFamily: "'Cormorant Garamond', serif", color: '#353A36' }}
                  >
                    96.2%
                  </span>
                  <span className="text-[11px] font-['JetBrains_Mono',monospace] text-[#5D8277]">
                    ±1.4% AUC
                  </span>
                </div>
                <p className="text-[11px] text-[#858983] mt-2 leading-relaxed">
                  Evaluated across independent cross-validation folds on resting-state recordings.
                </p>
              </div>

              <div className="sm:border-l sm:border-[#F6F4EF] sm:pl-6">
                <span className="text-xs font-['Inter',sans-serif] text-[#858983] block">
                  Active Screening Cohort
                </span>
                <div className="flex items-baseline gap-2 mt-1">
                  <span
                    className="text-4xl md:text-5xl font-normal"
                    style={{ fontFamily: "'Cormorant Garamond', serif", color: '#353A36' }}
                  >
                    32
                  </span>
                  <span className="text-[11px] font-['JetBrains_Mono',monospace] text-[#789483]">
                    Subjects Enrolled
                  </span>
                </div>
                <p className="text-[11px] text-[#858983] mt-2 leading-relaxed">
                  18 longitudinal visit identifiers from the OASIS baseline protocol.
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-5 mt-4 border-t border-[#F6F4EF] text-xs">
            <div className="p-2.5 bg-[#FAF9F6] border border-[#E2DDD5]">
              <span className="text-[9px] uppercase tracking-wider font-['JetBrains_Mono',monospace] text-[#858983] block">
                Total Screenings
              </span>
              <span className="font-semibold text-sm text-[#353A36] mt-0.5 block">
                1,428 Sessions
              </span>
            </div>
            <div className="p-2.5 bg-[#FAF9F6] border border-[#E2DDD5]">
              <span className="text-[9px] uppercase tracking-wider font-['JetBrains_Mono',monospace] text-[#858983] block">
                Conditioned Signal
              </span>
              <span className="font-semibold text-sm text-[#353A36] mt-0.5 block">
                3,892 Hours
              </span>
            </div>
            <div className="p-2.5 bg-[#FAF9F6] border border-[#E2DDD5] col-span-2 sm:col-span-1">
              <span className="text-[9px] uppercase tracking-wider font-['JetBrains_Mono',monospace] text-[#858983] block">
                Lead Montage
              </span>
              <span className="font-semibold text-sm text-[#353A36] mt-0.5 block">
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
            border: '1px solid #E2DDD5',
            boxShadow: '0 1px 3px rgba(53, 58, 54, 0.03)',
          }}
        >
          <div>
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#F6F4EF]">
              <span className="text-[9px] uppercase tracking-[0.2em] font-['JetBrains_Mono',monospace] text-[#789483]">
                Cohort Spectral Profile (PSD)
              </span>
              <span className="text-[10px] font-['JetBrains_Mono',monospace] text-[#858983]">
                Welch 0.5–45 Hz
              </span>
            </div>

            <p className="text-xs text-[#858983] mb-4 leading-relaxed">
              Relative band power density breakdown illustrating typical cohort resting distributions:
            </p>

            {/* Natural Colored Band Bars */}
            <div className="space-y-3">
              {[
                { band: 'Delta (0.5–4 Hz)', pct: 32, color: '#858983', desc: 'Galvanic/Subcortical baseline' },
                { band: 'Theta (4–8 Hz)', pct: 28, color: '#DDA6A0', desc: 'Key electrophysiological slowing marker' },
                { band: 'Alpha (8–13 Hz)', pct: 24, color: '#789483', desc: 'Posterior resting alpha rhythm' },
                { band: 'Beta (13–30 Hz)', pct: 12, color: '#5D8277', desc: 'Frontal cognitive activity' },
                { band: 'Gamma (30–45 Hz)', pct: 4, color: '#B9A9CF', desc: 'Cortical synchronization' },
              ].map((b) => (
                <div key={b.band}>
                  <div className="flex items-center justify-between text-xs mb-1 font-['Inter',sans-serif]">
                    <span className="font-medium text-[#353A36]">{b.band}</span>
                    <span className="font-['JetBrains_Mono',monospace] text-[11px] text-[#353A36] font-semibold">
                      {b.pct}%
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-[#F6F4EF] overflow-hidden">
                    <div
                      className="h-full transition-all duration-300"
                      style={{ width: `${b.pct}%`, backgroundColor: b.color }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-4 mt-4 border-t border-[#F6F4EF] flex items-center justify-between text-[11px] text-[#858983]">
            <span>Theta / Alpha Ratio: <strong className="text-[#353A36]">1.17</strong></span>
            <span className="text-[#5D8277] font-['JetBrains_Mono',monospace]">Stable Baseline</span>
          </div>
        </div>
      </div>

      {/* 2.5 Interactive 3D Cortical Surveillance */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Interactive3DCard
          className="lg:col-span-5 p-5"
          style={{
            backgroundColor: '#FFFFFF',
            border: '1px solid #E2DDD5',
          }}
        >
          <div className="flex items-center justify-between pb-2.5 mb-2 border-b border-[#F6F4EF]">
            <span className="text-[9px] uppercase tracking-[0.2em] font-['JetBrains_Mono',monospace] text-[#789483]">
              3D Spatial Cortical Monitor
            </span>
            <span className="text-[9px] font-['JetBrains_Mono',monospace] text-[#5D8277] bg-[#E3EBE4] px-2 py-0.5 border border-[#D1DCD3]">
              10-20 Live Map
            </span>
          </div>
          <BrainVisualization3D variant="dashboard" activeRegion="all" height={240} />
        </Interactive3DCard>

        <div
          className="lg:col-span-7 p-6 flex flex-col justify-between"
          style={{
            backgroundColor: '#FAF9F6',
            border: '1px solid #E2DDD5',
          }}
        >
          <div>
            <span className="text-[9px] uppercase tracking-[0.2em] font-['JetBrains_Mono',monospace] text-[#789483] block mb-1">
              Cortical Topology &amp; Recent Activity
            </span>
            <h3
              className="text-2xl font-normal mb-2"
              style={{ fontFamily: "'Cormorant Garamond', serif", color: '#353A36' }}
            >
              Active Screening Telemetry
            </h3>
            <p className="text-xs text-[#6F7570] leading-relaxed">
              Showing {records.length} recorded sessions across frontal, central, parietal, and occipital 10-20 derivations. Select any recent session below to inspect its full spectral dossier.
            </p>
          </div>
          <div className="grid grid-cols-3 gap-3 mt-4">
            <div className="p-3 bg-[#FFFFFF] border border-[#E2DDD5]">
              <span className="text-[9px] font-['JetBrains_Mono',monospace] uppercase text-[#858983] block">Class A</span>
              <span className="text-lg font-medium text-[#5D8277]">
                {records.filter((r) => r.result === 'Model Class A').length}
              </span>
            </div>
            <div className="p-3 bg-[#FFFFFF] border border-[#E2DDD5]">
              <span className="text-[9px] font-['JetBrains_Mono',monospace] uppercase text-[#858983] block">Class B</span>
              <span className="text-lg font-medium text-[#8C4E48]">
                {records.filter((r) => r.result === 'Model Class B').length}
              </span>
            </div>
            <div className="p-3 bg-[#FFFFFF] border border-[#E2DDD5]">
              <span className="text-[9px] font-['JetBrains_Mono',monospace] uppercase text-[#858983] block">Review</span>
              <span className="text-lg font-medium text-[#8A6A2E]">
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
          border: '1px solid #E2DDD5',
        }}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div
              className="w-8 h-8 flex items-center justify-center shrink-0"
              style={{ backgroundColor: '#E3EBE4', color: '#5D8277' }}
            >
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-sm font-medium text-[#353A36]">
                Electrophysiological Inference Engine (v2.1)
              </h4>
              <p className="text-xs text-[#858983]">
                SciPy 4th-order Butterworth digital filtering + Scikit-learn Random Forest classifier active.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 self-end sm:self-auto">
            <span
              className="px-2.5 py-1 text-[10px] font-['JetBrains_Mono',monospace] uppercase tracking-wider"
              style={{
                backgroundColor: '#E3EBE4',
                color: '#5D8277',
                border: '1px solid #D1DCD3',
              }}
            >
              Ready for EDF Ingestion
            </span>
            <button
              onClick={() => onNavigatePage('settings')}
              className="text-xs text-[#5D8277] hover:underline font-['JetBrains_Mono',monospace]"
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
          border: '1px solid #E2DDD5',
        }}
      >
        {/* Table Header Controls */}
        <div
          className="p-4 md:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          style={{ borderBottom: '1px solid #E2DDD5' }}
        >
          <div>
            <h3
              className="text-lg font-normal tracking-[-0.01em]"
              style={{ fontFamily: "'Cormorant Garamond', serif", color: '#353A36' }}
            >
              Recent Clinical Subject Screenings
            </h3>
            <p className="text-xs text-[#858983] mt-0.5 font-['Inter',sans-serif]">
              Audit trail of recent resting-state screening sessions and classification outputs.
            </p>
          </div>

          <button
            onClick={() => onNavigatePage('history')}
            className="text-xs font-['JetBrains_Mono',monospace] text-[#5D8277] hover:underline flex items-center gap-1 cursor-pointer self-start sm:self-auto"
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
                  backgroundColor: '#FAF9F6',
                  color: '#858983',
                  borderBottom: '1px solid #E2DDD5',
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
            <tbody className="divide-y divide-[#F6F4EF] font-['Inter',sans-serif] text-[#353A36]">
              {records.slice(0, 6).map((r) => (
                <tr
                  key={r.id}
                  className="hover:bg-[#FAF9F6] transition-colors"
                >
                  <td className="py-3.5 px-5 font-['JetBrains_Mono',monospace] text-[11px] font-medium text-[#353A36]">
                    {r.id}
                  </td>
                  <td className="py-3.5 px-5 font-['JetBrains_Mono',monospace] text-xs font-semibold text-[#353A36]">
                    {r.subjectId}
                  </td>
                  <td className="py-3.5 px-5 font-['JetBrains_Mono',monospace] text-[11px] text-[#858983]">
                    {r.date}
                  </td>
                  <td className="py-3.5 px-5 text-[#858983] font-['JetBrains_Mono',monospace] text-[11px]">
                    {r.channelsCount} leads · {r.samplingRate} Hz
                  </td>
                  <td className="py-3.5 px-5">
                    {r.result === 'Model Class A' && (
                      <span
                        className="inline-flex items-center px-2 py-0.5 text-[9px] font-['JetBrains_Mono',monospace] uppercase tracking-wider"
                        style={{
                          backgroundColor: '#E3EBE4',
                          border: '1px solid #D1DCD3',
                          color: '#476654',
                        }}
                      >
                        Class A (Baseline)
                      </span>
                    )}
                    {r.result === 'Model Class B' && (
                      <span
                        className="inline-flex items-center px-2 py-0.5 text-[9px] font-['JetBrains_Mono',monospace] uppercase tracking-wider"
                        style={{
                          backgroundColor: '#FDF3F2',
                          border: '1px solid #F2D2CE',
                          color: '#8C4E48',
                        }}
                      >
                        Class B (Slowing)
                      </span>
                    )}
                    {r.result === 'Requires Review' && (
                      <span
                        className="inline-flex items-center px-2 py-0.5 text-[9px] font-['JetBrains_Mono',monospace] uppercase tracking-wider"
                        style={{
                          backgroundColor: '#FDF9ED',
                          border: '1px solid #F4E7BF',
                          color: '#7A5C23',
                        }}
                      >
                        Requires Review
                      </span>
                    )}
                  </td>
                  <td className="py-3.5 px-5 font-['JetBrains_Mono',monospace] text-xs font-semibold text-[#353A36]">
                    {r.confidence > 0 ? `${(r.confidence * 100).toFixed(1)}%` : '—'}
                  </td>
                  <td className="py-3.5 px-5">
                    <span
                      className="inline-flex items-center gap-1.5 px-2 py-0.5 text-[9px] font-['JetBrains_Mono',monospace] uppercase tracking-wider"
                      style={{
                        backgroundColor: r.status === 'Completed' ? '#E3EBE4' : '#FDF9ED',
                        color: r.status === 'Completed' ? '#5D8277' : '#7A5C23',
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
                        border: '1px solid #E2DDD5',
                        backgroundColor: '#FFFFFF',
                        color: '#5D8277',
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.backgroundColor = '#E3EBE4';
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
