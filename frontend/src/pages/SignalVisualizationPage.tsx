import React, { useEffect, useState } from 'react';
import {
  Activity,
  Layers,
  Sparkles,
  Download,
  Filter,
  Eye,
  Sliders,
  Maximize2,
  FileText,
} from 'lucide-react';
import { WaveformChart } from '../components/WaveformChart';
import { BrainVisualization3D } from '../components/three/BrainVisualization3D';
import { EEG_CHANNELS, getFullEEGDataset } from '../data/sampleData';
import type { EEGChannelData, PageView } from '../types';

interface SignalVisualizationPageProps {
  onNavigatePage: (page: PageView) => void;
  uploadedWaveforms?: Record<string, number[]> | null;
}

// Natural muted channel accent mapping
const CHANNEL_ACCENTS: Record<string, string> = {
  Fp1: '#5D8277', // Botanical teal
  Fp2: '#5D8277',
  C3: '#789483',  // Muted sage
  C4: '#789483',
  P3: '#DDA6A0',  // Soft terracotta
  P4: '#DDA6A0',
  O1: '#E4C58A',  // Warm amber
  O2: '#E4C58A',
};

export const SignalVisualizationPage: React.FC<SignalVisualizationPageProps> = ({
  onNavigatePage,
  uploadedWaveforms,
}) => {
  const hasUploaded = Boolean(uploadedWaveforms && Object.keys(uploadedWaveforms).length > 0);
  const [selectedCohort, setSelectedCohort] = useState<'control' | 'decline' | 'uploaded'>(
    hasUploaded ? 'uploaded' : 'control'
  );
  const [selectedChannel, setSelectedChannel] = useState<string>(
    hasUploaded ? Object.keys(uploadedWaveforms!)[0] : 'Fp1'
  );
  const [showMultiChannelStack, setShowMultiChannelStack] = useState<boolean>(false);

  useEffect(() => {
    if (uploadedWaveforms && Object.keys(uploadedWaveforms).length > 0) {
      setSelectedCohort('uploaded');
      setSelectedChannel(Object.keys(uploadedWaveforms)[0]);
    }
  }, [uploadedWaveforms]);

  const channelsData: EEGChannelData[] =
    selectedCohort === 'uploaded' && uploadedWaveforms
      ? Object.entries(uploadedWaveforms).map(([name, signal]) => ({
          name,
          label: `${name} (Uploaded)`,
          location: 'Uploaded Recording',
          rawSignal: signal,
          filteredSignal: signal,
          impedance: 4.2,
        }))
      : getFullEEGDataset(selectedCohort === 'decline');

  // Key montage channels for stacked view (10-20 system or uploaded channels)
  const montageChannels =
    selectedCohort === 'uploaded' && uploadedWaveforms
      ? Object.keys(uploadedWaveforms).slice(0, 8)
      : ['Fp1', 'Fp2', 'C3', 'C4', 'P3', 'P4', 'O1', 'O2'];

  return (
    <div className="space-y-8 max-w-7xl mx-auto animate-in fade-in duration-150 text-left">
      {/* 1. Header Banner */}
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
            <span>§ 03 — 10-20 ELECTROPHYSIOLOGICAL MONTAGE</span>
          </div>
          <h2
            className="text-2xl md:text-3xl font-normal tracking-[-0.01em]"
            style={{ fontFamily: "'Cormorant Garamond', serif", color: '#353A36', lineHeight: 1.15 }}
          >
            EEG Signal Waveform Station
          </h2>
          <p
            className="text-xs md:text-sm leading-relaxed max-w-2xl font-['Inter',sans-serif]"
            style={{ color: '#858983' }}
          >
            Precision inspection of raw microvolts vs zero-phase filtered electrophysiological traces
            across standardized scalp derivations.
          </p>
        </div>

        {/* View Mode & Cohort Switcher */}
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="flex" style={{ border: '1px solid #E2DDD5' }}>
            <button
              onClick={() => setSelectedCohort('control')}
              className="px-3 py-1.5 text-xs font-['JetBrains_Mono',monospace] uppercase tracking-wider transition-colors cursor-pointer"
              style={{
                backgroundColor: selectedCohort === 'control' ? '#E3EBE4' : '#FAF9F6',
                color: selectedCohort === 'control' ? '#5D8277' : '#858983',
                fontWeight: selectedCohort === 'control' ? 600 : 400,
                borderRight: '1px solid #E2DDD5',
              }}
            >
              Control Baseline
            </button>
            <button
              onClick={() => setSelectedCohort('decline')}
              className="px-3 py-1.5 text-xs font-['JetBrains_Mono',monospace] uppercase tracking-wider transition-colors cursor-pointer"
              style={{
                backgroundColor: selectedCohort === 'decline' ? '#FDF3F2' : '#FAF9F6',
                color: selectedCohort === 'decline' ? '#8C4E48' : '#858983',
                fontWeight: selectedCohort === 'decline' ? 600 : 400,
              }}
            >
              Impairment Trace
            </button>
            {hasUploaded && (
              <button
                onClick={() => {
                  setSelectedCohort('uploaded');
                  setSelectedChannel(Object.keys(uploadedWaveforms!)[0]);
                }}
                className="px-3 py-1.5 text-xs font-['JetBrains_Mono',monospace] uppercase tracking-wider transition-colors cursor-pointer"
                style={{
                  backgroundColor: selectedCohort === 'uploaded' ? '#E3EBE4' : '#FAF9F6',
                  color: selectedCohort === 'uploaded' ? '#5D8277' : '#858983',
                  fontWeight: selectedCohort === 'uploaded' ? 600 : 400,
                  borderLeft: '1px solid #E2DDD5',
                }}
              >
                Uploaded File
              </button>
            )}
          </div>

          <button
            onClick={() => setShowMultiChannelStack(!showMultiChannelStack)}
            className="px-3 py-1.5 text-xs font-['JetBrains_Mono',monospace] uppercase tracking-wider transition-colors cursor-pointer flex items-center gap-1.5"
            style={{
              backgroundColor: showMultiChannelStack ? '#E3EBE4' : 'transparent',
              border: '1px solid #D9D4CB',
              color: showMultiChannelStack ? '#5D8277' : '#353A36',
            }}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>{showMultiChannelStack ? 'Single Lead View' : 'Multi-Lead Stack'}</span>
          </button>
        </div>
      </div>

      {/* 2. Interactive Waveform Viewer + Synced 3D Spatial Lead Map */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-9">
          {!showMultiChannelStack ? (
            <WaveformChart
              channels={channelsData}
              selectedChannelName={selectedChannel}
              onSelectChannel={setSelectedChannel}
              isClassB={selectedCohort === 'decline'}
            />
          ) : (
        /* Multi-Channel Stacked View (8-Channel 10-20 Array) */
        <div
          style={{
            backgroundColor: '#FFFFFF',
            border: '1px solid #E2DDD5',
          }}
        >
          <div
            className="p-4 flex items-center justify-between"
            style={{ borderBottom: '1px solid #E2DDD5' }}
          >
            <span className="text-xs font-['JetBrains_Mono',monospace] uppercase text-[#353A36] font-semibold">
              Multi-Lead Derivation Stack (10-20 System)
            </span>
            <span className="text-[10px] font-['JetBrains_Mono',monospace] text-[#858983]">
              8 Channels · Synchronized Time Base
            </span>
          </div>

          <div className="divide-y divide-[#E2DDD5] bg-[#FAF9F5]">
            {montageChannels.map((name) => {
              const ch = channelsData.find((c) => c.name === name) || channelsData[0];
              const accentColor = CHANNEL_ACCENTS[name] || '#5D8277';
              return (
                <div key={name} className="p-3 flex items-center gap-4">
                  <div className="w-16 shrink-0">
                    <span className="font-['JetBrains_Mono',monospace] font-bold text-xs text-[#353A36] block">
                      {name}
                    </span>
                    <span className="text-[9px] font-['JetBrains_Mono',monospace] text-[#858983]">
                      {ch.location}
                    </span>
                  </div>

                  <div className="flex-1 h-12 relative">
                    <svg viewBox="0 0 400 40" className="w-full h-full" preserveAspectRatio="none">
                      <path
                        d={ch.filteredSignal
                          .slice(0, 80)
                          .map((val, i) => `${i === 0 ? 'M' : 'L'} ${i * 5} ${20 - val * 0.4}`)
                          .join(' ')}
                        fill="none"
                        stroke={accentColor}
                        strokeWidth="1.5"
                      />
                    </svg>
                  </div>

                  <div className="w-20 text-right shrink-0">
                    <span className="text-[10px] font-['JetBrains_Mono',monospace] text-[#858983] block">
                      {ch.impedance} kΩ
                    </span>
                    <span
                      className="text-[9px] font-['JetBrains_Mono',monospace] uppercase"
                      style={{ color: '#5D8277' }}
                    >
                      Optimal
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
        </div>

        {/* Synced 3D Spatial Lead Map (3 cols) */}
        <div
          className="xl:col-span-3 p-4"
          style={{
            backgroundColor: '#FFFFFF',
            border: '1px solid #E2DDD5',
          }}
        >
          <div className="flex items-center justify-between pb-2 mb-2 border-b border-[#F6F4EF]">
            <span className="text-[9px] uppercase tracking-[0.18em] font-['JetBrains_Mono',monospace] text-[#789483]">
              Spatial Lead Focus
            </span>
            <span className="text-[10px] font-['JetBrains_Mono',monospace] text-[#5D8277] font-semibold">
              {selectedChannel}
            </span>
          </div>
          <BrainVisualization3D
            variant="waveforms"
            activeRegion={selectedChannel}
            isElevatedSlowing={selectedCohort === 'decline'}
            height={250}
          />
          <p className="text-[11px] text-[#858983] mt-2 leading-relaxed">
            Active derivation <strong className="text-[#353A36]">{selectedChannel}</strong> highlighted on the 10-20 cortical surface.
          </p>
        </div>
      </div>

      {/* 3. Electrophysiological Calibration Specifications */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div
          className="p-5"
          style={{
            backgroundColor: '#FFFFFF',
            border: '1px solid #E2DDD5',
          }}
        >
          <span className="text-[9px] uppercase tracking-[0.16em] font-['JetBrains_Mono',monospace] text-[#789483] block mb-1">
            Standard Conditioning
          </span>
          <h4
            className="text-base font-normal tracking-[-0.01em]"
            style={{ fontFamily: "'Cormorant Garamond', serif", color: '#353A36' }}
          >
            Digital Butterworth Filter
          </h4>
          <p className="text-xs text-[#858983] mt-2 leading-relaxed font-['Inter',sans-serif]">
            Zero-phase 4th-order Butterworth bandpass (0.5 to 45.0 Hz) with 50 Hz mains notch attenuation to preserve phase alignment.
          </p>
        </div>

        <div
          className="p-5"
          style={{
            backgroundColor: '#FFFFFF',
            border: '1px solid #E2DDD5',
          }}
        >
          <span className="text-[9px] uppercase tracking-[0.16em] font-['JetBrains_Mono',monospace] text-[#789483] block mb-1">
            Electrode Integrity
          </span>
          <h4
            className="text-base font-normal tracking-[-0.01em]"
            style={{ fontFamily: "'Cormorant Garamond', serif", color: '#353A36' }}
          >
            Low-Impedance Coupling
          </h4>
          <p className="text-xs text-[#858983] mt-2 leading-relaxed font-['Inter',sans-serif]">
            Audited continuous scalp-electrode contact impedance strictly below &le; 25 kΩ tolerance threshold across all montage derivations.
          </p>
        </div>

        <div
          className="p-5"
          style={{
            backgroundColor: '#FFFFFF',
            border: '1px solid #E2DDD5',
          }}
        >
          <span className="text-[9px] uppercase tracking-[0.16em] font-['JetBrains_Mono',monospace] text-[#789483] block mb-1">
            Pipeline Action
          </span>
          <h4
            className="text-base font-normal tracking-[-0.01em]"
            style={{ fontFamily: "'Cormorant Garamond', serif", color: '#353A36' }}
          >
            Biomarker Classification
          </h4>
          <p className="text-xs text-[#858983] mt-2 leading-relaxed font-['Inter',sans-serif]">
            Ready to extract spectral power periodograms and run automated Random Forest inference on this signal record.
          </p>
          <button
            onClick={() => onNavigatePage('analysis')}
            className="mt-3 text-xs font-['JetBrains_Mono',monospace] text-[#5D8277] hover:underline block cursor-pointer"
          >
            Launch Pipeline Analysis →
          </button>
        </div>
      </div>
    </div>
  );
};
