import React from 'react';

interface NeuroLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  variant?: 'full' | 'icon-only';
  theme?: 'dark' | 'light' | 'stone';
  className?: string;
}

export const NeuroLogo: React.FC<NeuroLogoProps> = ({
  size = 'md',
  variant = 'full',
  theme = 'light',
  className = '',
}) => {
  const iconDimensions = {
    sm: 'w-6 h-6',
    md: 'w-8 h-8',
    lg: 'w-10 h-10',
    xl: 'w-12 h-12',
  };

  const textStyles = {
    sm: 'text-base',
    md: 'text-lg',
    lg: 'text-xl',
    xl: 'text-2xl',
  };

  // Color mappings based on refined natural color palette
  const strokeColor =
    theme === 'dark' ? '#F6F4EF' : '#353A36';
  const textColor =
    theme === 'dark' ? 'text-[#F6F4EF]' : 'text-[#353A36]';
  const subtextColor =
    theme === 'dark' ? 'text-[#B9A9CF]' : 'text-[#789483]';

  return (
    <div className={`flex items-center gap-2.5 select-none ${className}`}>
      {/* Editorial Scientific Emblem: Thin-line Cortical Arc & Waveform */}
      <div className={`relative ${iconDimensions[size]} shrink-0 flex items-center justify-center`}>
        <svg
          viewBox="0 0 44 44"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-full"
        >
          {/* Subtle Outer Reference Coordinate */}
          <circle
            cx="22"
            cy="22"
            r="20"
            stroke={strokeColor}
            strokeWidth="0.8"
            strokeDasharray="2 3"
            opacity="0.25"
          />

          {/* Left Hemisphere Arc (Thin Scientific Contour) */}
          <path
            d="M 21 9 C 14.5 9, 9.5 14, 9.5 21 C 9.5 25.5, 11.5 28.5, 13.5 31 C 12 34.5, 13.5 37.5, 19.5 37.5 C 20.8 37.5, 21.5 37, 21.5 36"
            stroke={strokeColor}
            strokeWidth="1.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Right Hemisphere Arc (Thin Scientific Contour) */}
          <path
            d="M 23 9 C 29.5 9, 34.5 14, 34.5 21 C 34.5 25.5, 32.5 28.5, 30.5 31 C 32 34.5, 30.5 37.5, 24.5 37.5 C 23.2 37.5, 22.5 37, 22.5 36"
            stroke={strokeColor}
            strokeWidth="1.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Central Transverse EEG Waveform (Botanical Teal Caliper Style) */}
          <path
            d="M 6 22 L 13 22 L 16 19 L 19 28 L 22 13 L 25 31 L 28 20 L 31 22 L 38 22"
            stroke="#5D8277"
            strokeWidth="1.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Minimal Landmark Reference Nodes */}
          <circle cx="22" cy="13" r="1.3" fill="#789483" />
          <circle cx="21" cy="9" r="1.1" fill={strokeColor} />
          <circle cx="23" cy="9" r="1.1" fill={strokeColor} />
        </svg>
      </div>

      {/* Understated Editorial Typography */}
      {variant === 'full' && (
        <div className="flex flex-col text-left">
          <div
            className={`font-['Plus_Jakarta_Sans'] font-semibold tracking-[-0.02em] leading-none ${
              textStyles[size]
            } ${textColor}`}
          >
            Neuro<span className="font-normal text-[#5D8277]">Detect</span>
          </div>
          <span
            className={`font-['JetBrains_Mono',monospace] text-[8px] uppercase tracking-[0.2em] font-normal mt-0.5 ${subtextColor}`}
          >
            ELECTROPHYSIOLOGY
          </span>
        </div>
      )}
    </div>
  );
};
