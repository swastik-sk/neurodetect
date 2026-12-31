import React from 'react';

export const BrainVisual: React.FC = () => {
  return (
    <div className="relative w-full max-w-lg aspect-square flex items-center justify-center">
      {/* Subtle neon background glow */}
      <div className="absolute inset-0 bg-gradient-to-tr from-[#7C3AED]/20 via-[#06B6D4]/20 to-[#ECE1FF]/35 rounded-full blur-3xl pulse-glow" />

      {/* SVG Brain & EEG waves graphic */}
      <svg
        viewBox="0 0 500 500"
        className="relative z-10 w-full h-full drop-shadow-xl"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="brainStroke" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#7C3AED" />
            <stop offset="50%" stopColor="#06B6D4" />
            <stop offset="100%" stopColor="#2563EB" />
          </linearGradient>

          <linearGradient id="waveGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#7C3AED" stopOpacity="0.2" />
            <stop offset="50%" stopColor="#7C3AED" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#2563EB" stopOpacity="0.2" />
          </linearGradient>
        </defs>

        {/* Outer Circular Reference Coordinates */}
        <circle cx="250" cy="250" r="220" stroke="#DDD6FE" strokeWidth="1" strokeDasharray="4 6" />
        <circle cx="250" cy="250" r="170" stroke="#DDD6FE" strokeWidth="1" strokeDasharray="2 4" />
        
        {/* Minimal 10-20 Electrode Coordinates */}
        {[
          { cx: 250, cy: 60, label: 'Fpz' },
          { cx: 180, cy: 110, label: 'Fp1' },
          { cx: 320, cy: 110, label: 'Fp2' },
          { cx: 130, cy: 190, label: 'F7' },
          { cx: 200, cy: 180, label: 'F3' },
          { cx: 250, cy: 170, label: 'Fz' },
          { cx: 300, cy: 180, label: 'F4' },
          { cx: 370, cy: 190, label: 'F8' },
          { cx: 110, cy: 260, label: 'T3' },
          { cx: 190, cy: 260, label: 'C3' },
          { cx: 250, cy: 250, label: 'Cz' },
          { cx: 310, cy: 260, label: 'C4' },
          { cx: 390, cy: 260, label: 'T4' },
          { cx: 140, cy: 330, label: 'T5' },
          { cx: 200, cy: 330, label: 'P3' },
          { cx: 250, cy: 330, label: 'Pz' },
          { cx: 300, cy: 330, label: 'P4' },
          { cx: 360, cy: 330, label: 'T6' },
          { cx: 210, cy: 400, label: 'O1' },
          { cx: 250, cy: 410, label: 'Oz' },
          { cx: 290, cy: 400, label: 'O2' },
        ].map((pt, idx) => (
          <g key={idx}>
            <circle cx={pt.cx} cy={pt.cy} r="4" fill="#7C3AED" className="animate-pulse" />
            <circle cx={pt.cx} cy={pt.cy} r="9" stroke="#06B6D4" strokeWidth="1" opacity="0.45" />
            <text x={pt.cx} y={pt.cy - 10} fill="#4B5563" fontSize="9" fontWeight="600" textAnchor="middle">
              {pt.label}
            </text>
          </g>
        ))}

        {/* Neural Network Interconnecting Synapses */}
        <path
          d="M180 110 L200 180 M250 60 L250 170 M320 110 L300 180 M200 180 L250 170 M250 170 L300 180 M200 180 L190 260 M250 170 L250 250 M300 180 L310 260 M190 260 L250 250 M250 250 L310 260 M190 260 L200 330 M250 250 L250 330 M310 260 L300 330 M200 330 L250 330 M250 330 L300 330 M200 330 L210 400 M250 330 L250 410 M300 330 L290 400 M210 400 L250 410 M250 410 L290 400"
          stroke="#4B5563"
          strokeWidth="1.2"
          strokeDasharray="2 3"
          opacity="0.6"
        />

        {/* Left Cerebral Hemisphere Contour */}
        <path
          d="M246 90 C200 90, 140 120, 130 180 C120 230, 110 270, 120 320 C130 360, 170 410, 246 420"
          stroke="url(#brainStroke)"
          strokeWidth="2.5"
          strokeLinecap="round"
        />

        {/* Right Cerebral Hemisphere Contour */}
        <path
          d="M254 90 C300 90, 360 120, 370 180 C380 230, 390 270, 380 320 C370 360, 330 410, 254 420"
          stroke="url(#brainStroke)"
          strokeWidth="2.5"
          strokeLinecap="round"
        />

        {/* Longitudinal Fissure (Center Line) */}
        <path
          d="M250 85 C248 150, 252 230, 250 300 C248 350, 252 390, 250 425"
          stroke="url(#brainStroke)"
          strokeWidth="1.8"
          strokeDasharray="4 2"
        />

        {/* Dynamic EEG Waveform Strands Across Brain */}
        <path
          d="M50 220 Q 90 200, 130 220 T 210 220 T 290 215 T 370 225 T 450 220"
          stroke="url(#waveGrad)"
          strokeWidth="2"
        />
        <path
          d="M60 270 Q 110 290, 160 270 T 260 275 T 360 265 T 440 270"
          stroke="url(#waveGrad)"
          strokeWidth="1.8"
          opacity="0.8"
        />
        <path
          d="M80 320 Q 130 310, 180 320 T 270 325 T 350 315 T 420 320"
          stroke="url(#waveGrad)"
          strokeWidth="1.5"
          opacity="0.6"
        />
      </svg>
    </div>
  );
};
