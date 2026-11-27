import React, { useState } from 'react';

/**
 * Smooth route entrance wrapper for internal pages.
 */
export const PageTransition: React.FC<{
  routeKey: string;
  children: React.ReactNode;
}> = ({ routeKey, children }) => {
  return (
    <div key={routeKey} className="nd-page-enter">
      {children}
    </div>
  );
};

/**
 * Portal overlay shown briefly when transitioning from the 3D Landing Page into the Platform.
 */
export const NeuralPortalTransition: React.FC<{ active: boolean }> = ({ active }) => {
  if (!active) return null;
  return (
    <div
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center pointer-events-none nd-portal-overlay"
      style={{
        background: 'radial-gradient(circle at center, rgba(227, 235, 228, 0.88) 0%, rgba(246, 244, 239, 0.98) 70%)',
      }}
    >
      <div className="flex flex-col items-center gap-3">
        <div className="nd-portal-ring" />
        <span
          className="font-['JetBrains_Mono',monospace] text-[10px] uppercase tracking-[0.28em]"
          style={{ color: '#5D8277' }}
        >
          Initializing Neuroscience Workspace
        </span>
      </div>
    </div>
  );
};

/**
 * Subtle mouse-responsive 3D perspective card for editorial surfaces.
 */
export const Interactive3DCard: React.FC<{
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}> = ({ children, className = '', style }) => {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  return (
    <div
      onPointerMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const nx = (e.clientX - rect.left) / rect.width - 0.5;
        const ny = (e.clientY - rect.top) / rect.height - 0.5;
        setTilt({ rx: -ny * 3.5, ry: nx * 3.5 });
      }}
      onPointerLeave={() => setTilt({ rx: 0, ry: 0 })}
      className={`transition-transform duration-200 ease-out ${className}`}
      style={{
        transform: `perspective(900px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
        ...style,
      }}
    >
      {children}
    </div>
  );
};

/**
 * Precision botanical neural-pulse loading indicator.
 */
export const NeuralLoadingAnimation: React.FC<{ label?: string }> = ({
  label = 'Conditioning EEG Signal & Running Inference...',
}) => (
  <div className="flex items-center gap-3 py-2">
    <span className="relative flex h-3 w-3">
      <span
        className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75"
        style={{ backgroundColor: '#5D8277' }}
      />
      <span
        className="relative inline-flex rounded-full h-3 w-3"
        style={{ backgroundColor: '#5D8277' }}
      />
    </span>
    <span
      className="font-['JetBrains_Mono',monospace] text-[11px] uppercase tracking-[0.14em]"
      style={{ color: '#5D8277' }}
    >
      {label}
    </span>
  </div>
);
