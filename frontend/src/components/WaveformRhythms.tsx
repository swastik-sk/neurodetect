import React, { useState, useEffect } from 'react';
import { Play, Pause, Activity, Zap, CheckCircle2, Sliders } from 'lucide-react';

export const WaveformRhythms: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'alpha' | 'beta' | 'theta' | 'delta'>('alpha');

  const rhythms = {
    alpha: {
      name: 'Alpha Waves',
      freq: '8.0 – 13.0 Hz',
      state: 'Relaxed Alertness & Posterior Synchrony',
      clinicalNote:
        'Normal posterior dominant rhythm in healthy wakefulness. A drop below 8.5 Hz (peak frequency slowing) is a classic indicator of prodromal neurodegeneration.',
      color: '#C77B61',
      amp: '20 – 60 µV',
      path: 'M 0 30 Q 15 5, 30 30 T 60 30 T 90 30 T 120 30 T 150 30 T 180 30 T 210 30 T 240 30 T 270 30 T 300 30 T 330 30 T 360 30 T 390 30 T 420 30 T 450 30 T 480 30',
    },
    beta: {
      name: 'Beta Waves',
      freq: '13.0 – 30.0 Hz',
      state: 'Active Cognition & Analytical Focus',
      clinicalNote:
        'Associated with active task performance and executive processing. Prominently recorded over fronto-central regions.',
      color: '#D9A69A',
      amp: '10 – 30 µV',
      path: 'M 0 30 Q 8 10, 16 30 T 32 30 T 48 30 T 64 30 T 80 30 T 96 30 T 112 30 T 128 30 T 144 30 T 160 30 T 176 30 T 192 30 T 208 30 T 224 30 T 240 30 T 256 30 T 272 30 T 288 30 T 304 30 T 320 30 T 336 30 T 352 30 T 368 30 T 384 30 T 400 30 T 416 30 T 432 30 T 448 30 T 464 30 T 480 30',
    },
    theta: {
      name: 'Theta Waves',
      freq: '4.0 – 8.0 Hz',
      state: 'Drowsiness & Memory Encoding',
      clinicalNote:
        'Diffuse elevation of theta band power during awake resting state is one of the most reliable electrophysiological hallmarks of mild cognitive decline and Alzheimer’s disease.',
      color: '#D6B56D',
      amp: '20 – 100 µV',
      path: 'M 0 30 Q 30 0, 60 30 T 120 30 T 180 30 T 240 30 T 300 30 T 360 30 T 420 30 T 480 30',
    },
    delta: {
      name: 'Delta Waves',
      freq: '0.5 – 4.0 Hz',
      state: 'Deep Slow-Wave Sleep',
      clinicalNote:
        'High amplitude slow waves. Pathologically pronounced in awake states when widespread cortical deafferentation or severe neurodegenerative atrophy occurs.',
      color: '#81766D',
      amp: '20 – 200 µV',
      path: 'M 0 30 Q 60 -5, 120 30 T 240 30 T 360 30 T 480 30',
    },
  };

  const current = rhythms[activeTab];

  return (
    <div className="bg-[#FFFCF6] border border-[#DED5C9] rounded-3xl p-6 sm:p-10 shadow-2xl relative overflow-hidden">
      {/* Background Subtle Gradient */}
      <div className="absolute top-0 right-0 w-96 h-96 bg-[#D9A69A]/10 rounded-full blur-3xl pointer-events-none" />

      {/* Rhythms Navigation Tabs */}
      <div className="flex flex-wrap gap-2.5 pb-8 border-b border-[#DED5C9]">
        {(Object.keys(rhythms) as Array<keyof typeof rhythms>).map((key) => {
          const r = rhythms[key];
          const isActive = activeTab === key;
          return (
            <button
              key={key}
              onClick={() => setActiveTab(key)}
              className={`flex items-center gap-2.5 px-5 py-3 rounded-xl text-xs font-bold transition-all ${
                isActive
                  ? 'bg-[#EAE2D5] text-[#302D2A] shadow-lg border border-[#C77B61]/60 ring-1 ring-[#C77B61]/30'
                  : 'bg-[#F7F3EA] text-[#81766D] hover:text-[#302D2A] border border-[#DED5C9] hover:bg-[#EAE2D5]/60'
              }`}
            >
              <span
                className="w-2.5 h-2.5 rounded-full"
                style={{ backgroundColor: r.color }}
              />
              <span>{r.name}</span>
              <span className="text-[10px] text-[#81766D] font-mono">({r.freq})</span>
            </button>
          );
        })}
      </div>

      {/* Main Rhythmic Display Area */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center pt-8">
        {/* Left: Waveform Visualization */}
        <div className="lg:col-span-7 bg-[#F7F3EA] border border-[#DED5C9] rounded-2xl p-6 relative overflow-hidden">
          <div className="flex items-center justify-between text-xs text-[#81766D] mb-6 font-mono">
            <span className="text-[#302D2A] font-bold flex items-center gap-2">
              <Activity className="w-4 h-4" style={{ color: current.color }} />
              Lead Cz-Pz ({current.name})
            </span>
            <span>Typical Amplitude: {current.amp}</span>
          </div>

          {/* Animated SVG Waveform */}
          <div className="h-28 flex items-center relative overflow-hidden">
            <svg
              className="w-full h-full"
              viewBox="0 0 480 60"
              preserveAspectRatio="none"
              fill="none"
            >
              <line x1="0" y1="30" x2="480" y2="30" stroke="#DED5C9" strokeWidth="1" strokeDasharray="4 4" />
              <path
                d={current.path}
                stroke={current.color}
                strokeWidth="2.5"
                strokeLinecap="round"
                className="drop-shadow-[0_0_8px_rgba(199,123,97,0.35)]"
              />
            </svg>
          </div>

          <div className="flex justify-between text-[10px] font-mono text-[#81766D] pt-4 border-t border-[#DED5C9]">
            <span>0.00s</span>
            <span>0.25s</span>
            <span>0.50s</span>
            <span>0.75s</span>
            <span>1.00s (Epoch)</span>
          </div>
        </div>

        {/* Right: Scientific Context */}
        <div className="lg:col-span-5 space-y-4 text-left">
          <div className="inline-block px-3 py-1 rounded-full text-xs font-bold font-mono bg-slate-800 text-teal-400 border border-slate-700">
            Band: {current.freq}
          </div>

          <h3 className="text-2xl font-extrabold text-white font-['Plus_Jakarta_Sans']">
            {current.state}
          </h3>

          <p className="text-xs sm:text-sm text-slate-400 leading-relaxed font-normal">
            {current.clinicalNote}
          </p>

          <div className="pt-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-300">
              <CheckCircle2 className="w-4 h-4 text-teal-400" />
              <span>Extracted during Stage 4 Welch Periodogram estimation</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// Section 4: Full Multi-Channel Interactive Dark-Mode EEG Visualizer for Landing Page
export const DarkMultiChannelViewer: React.FC = () => {
  const [isPlaying, setIsPlaying] = useState(true);
  const [activeChannel, setActiveChannel] = useState('All Channels');

  const channels = ['Fp1', 'Fp2', 'C3', 'C4', 'P3', 'P4', 'O1', 'O2'];

  return (
    <div className="bg-[#FFFCF6] border border-[#DED5C9] rounded-3xl p-6 sm:p-8 shadow-2xl relative">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-[#DED5C9]">
        <div>
          <div className="text-xs font-bold text-[#C77B61] uppercase tracking-wider mb-1">
            Real-Time Electrophysiological Review
          </div>
          <h3 className="text-xl font-extrabold text-[#302D2A] font-['Plus_Jakarta_Sans']">
            Multi-Lead Montage Station (10-20 Standard)
          </h3>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsPlaying(!isPlaying)}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#EAE2D5] hover:bg-[#DED5C9] text-xs font-bold text-[#302D2A] border border-[#DED5C9] transition-colors"
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5 text-[#C77B61]" /> : <Play className="w-3.5 h-3.5 text-[#C77B61]" />}
            <span>{isPlaying ? 'Pause Sweep' : 'Resume Sweep'}</span>
          </button>
          <span className="text-xs font-mono text-[#81766D] hidden sm:inline">
            Rate: 256 Hz &bull; 16-bit ADC
          </span>
        </div>
      </div>

      {/* Channel Stack Waveforms */}
      <div className="py-6 space-y-3.5 font-mono text-xs">
        {channels.map((ch, idx) => (
          <div key={ch} className="flex items-center gap-4 bg-[#F7F3EA] p-3 rounded-xl border border-[#DED5C9] hover:border-[#C77B61]/50 transition-colors">
            <span className="w-10 text-[#C77B61] font-bold shrink-0">{ch}</span>
            <div className="flex-1 h-8 overflow-hidden relative">
              <svg className="w-full h-full" viewBox="0 0 500 32" preserveAspectRatio="none" fill="none">
                <path
                  d={`M 0 16 Q 15 ${idx % 2 === 0 ? 4 : 28}, 30 16 T 60 16 T 90 16 T 120 16 T 150 16 T 180 16 T 210 16 T 240 16 T 270 16 T 300 16 T 330 16 T 360 16 T 390 16 T 420 16 T 450 16 T 480 16 T 500 16`}
                  stroke={idx === 2 || idx === 3 ? '#D9A69A' : '#C77B61'}
                  strokeWidth="1.8"
                  opacity={idx === 2 || idx === 3 ? 0.95 : 0.75}
                />
              </svg>
            </div>
            <span className="text-[#81766D] text-[10px] shrink-0">±50 µV</span>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between text-xs text-[#81766D] pt-4 border-t border-[#DED5C9] font-mono">
        <span>Epoch: 4.0s Window</span>
        <span>Notch: 50 Hz Zero-Phase</span>
        <span>Bandpass: 0.5–45 Hz Butterworth</span>
      </div>
    </div>
  );
};
