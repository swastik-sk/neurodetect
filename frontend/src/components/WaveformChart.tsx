import React, { useState, useEffect, useRef } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  ZoomIn,
  ZoomOut,
  Sliders,
  Activity,
  Layers,
} from 'lucide-react';
import type { EEGChannelData } from '../types';

interface WaveformChartProps {
  channels: EEGChannelData[];
  selectedChannelName?: string;
  onSelectChannel?: (channelName: string) => void;
  isClassB?: boolean;
}

// Natural muted channel accent mapping
const CHANNEL_ACCENTS: Record<string, string> = {
  Fp1: '#06B6D4', // Bright Cyan
  Fp2: '#06B6D4',
  F3: '#2563EB',  // Electric Blue
  F4: '#2563EB',
  C3: '#7C3AED',  // Vivid Purple
  C4: '#7C3AED',
  P3: '#EC4899',  // Vibrant Pink
  P4: '#EC4899',
  O1: '#D946EF',  // Vibrant Magenta
  O2: '#D946EF',
};

export const WaveformChart: React.FC<WaveformChartProps> = ({
  channels,
  selectedChannelName,
  onSelectChannel,
}) => {
  const [activeChannel, setActiveChannel] = useState<string>(
    selectedChannelName || channels[0]?.name || 'Fp1'
  );
  const [viewMode, setViewMode] = useState<'both' | 'filtered' | 'raw'>('both');
  const [zoomLevel, setZoomLevel] = useState<number>(1);
  const [amplitudeScale, setAmplitudeScale] = useState<number>(50); // ±50 µV
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [cursorOffset, setCursorOffset] = useState<number>(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (selectedChannelName && selectedChannelName !== activeChannel) {
      setActiveChannel(selectedChannelName);
    }
  }, [selectedChannelName, activeChannel]);

  useEffect(() => {
    let animId: number;
    if (isPlaying) {
      const step = () => {
        setCursorOffset((prev) => (prev + 0.4) % 100);
        animId = requestAnimationFrame(step);
      };
      animId = requestAnimationFrame(step);
    }
    return () => cancelAnimationFrame(animId);
  }, [isPlaying]);

  const currentCh = channels.find((c) => c.name === activeChannel) || channels[0];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !currentCh) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;

    // Clear background to scientific warm paper
    ctx.fillStyle = '#DDD6FE';
    ctx.fillRect(0, 0, width, height);

    // Subtle paper grid lines
    ctx.strokeStyle = '#DDD6FE';
    ctx.lineWidth = 1;

    // Horizontal grid lines (every 25px)
    for (let y = 0; y < height; y += 25) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    // Vertical grid lines (every 50px representing 0.5s intervals)
    for (let x = 0; x < width; x += 50) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }

    // Zero-axis centerline
    const centerY = height / 2;
    ctx.strokeStyle = '#DDD6FE';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, centerY);
    ctx.lineTo(width, centerY);
    ctx.stroke();

    const rawData = currentCh.rawSignal;
    const filteredData = currentCh.filteredSignal;
    const pts = Math.min(rawData.length, 300);
    const stepX = (width / pts) * zoomLevel;
    const scaleFactor = (height / 2.5) / amplitudeScale;

    // Determine channel accent color
    const channelColor = CHANNEL_ACCENTS[currentCh.name] || '#7C3AED';

    // 1. Draw Raw Trace if enabled (Muted gray)
    if (viewMode === 'both' || viewMode === 'raw') {
      ctx.strokeStyle = '#4B5563';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (let i = 0; i < pts; i++) {
        const x = i * stepX;
        const val = rawData[i] || 0;
        const y = centerY - val * scaleFactor;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    // 2. Draw Filtered Trace if enabled (Distinct natural accent)
    if (viewMode === 'both' || viewMode === 'filtered') {
      ctx.strokeStyle = channelColor;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      for (let i = 0; i < pts; i++) {
        const x = i * stepX;
        const val = filteredData[i] || 0;
        const y = centerY - val * scaleFactor;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    // 3. Time Sweep Cursor (Subtle Sage line)
    const sweepX = (cursorOffset / 100) * width;
    ctx.strokeStyle = '#7C3AED';
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(sweepX, 0);
    ctx.lineTo(sweepX, height);
    ctx.stroke();
    ctx.setLineDash([]);

    // 4. Inset Caliper Overlay: Scale annotation
    ctx.fillStyle = '#18181B';
    ctx.font = "9px 'JetBrains Mono', monospace";
    ctx.fillText(`±${amplitudeScale} µV`, 10, 16);
    ctx.fillText('0.5s / div', width - 75, 16);
  }, [currentCh, viewMode, zoomLevel, amplitudeScale, cursorOffset]);

  const handleChannelClick = (name: string) => {
    setActiveChannel(name);
    onSelectChannel?.(name);
  };

  return (
    <div
      style={{
        backgroundColor: '#FFFFFF',
        border: '1px solid #DDD6FE',
      }}
    >
      {/* Waveform Controls Header */}
      <div
        className="p-4 flex flex-wrap items-center justify-between gap-3 text-xs"
        style={{ borderBottom: '1px solid #DDD6FE' }}
      >
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <span
              className="w-2.5 h-2.5 rounded-full"
              style={{ backgroundColor: CHANNEL_ACCENTS[activeChannel] || '#7C3AED' }}
            />
            <span className="font-['JetBrains_Mono',monospace] font-bold text-sm text-[#18181B]">
              {activeChannel}
            </span>
          </div>
          <span className="text-[#4B5563] text-[11px] font-['JetBrains_Mono',monospace]">
            {currentCh?.location || 'Cortical derivation'}
          </span>
          <span
            className="text-[10px] font-['JetBrains_Mono',monospace] uppercase px-2 py-0.5"
            style={{
              backgroundColor: '#F3E8FF',
              border: '1px solid #DDD6FE',
              color: '#7C3AED',
            }}
          >
            Impedance: {currentCh?.impedance || 4.2} kΩ
          </span>
        </div>

        {/* View Mode Switcher */}
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-['JetBrains_Mono',monospace] uppercase text-[#4B5563]">
            Trace:
          </span>
          <div className="flex" style={{ border: '1px solid #DDD6FE' }}>
            {(['both', 'filtered', 'raw'] as const).map((mode) => (
              <button
                key={mode}
                onClick={() => setViewMode(mode)}
                className="px-2.5 py-1 text-[10px] font-['JetBrains_Mono',monospace] uppercase tracking-wider transition-colors cursor-pointer"
                style={{
                  backgroundColor: viewMode === mode ? '#F3E8FF' : 'transparent',
                  color: viewMode === mode ? '#18181B' : '#4B5563',
                  fontWeight: viewMode === mode ? 600 : 400,
                }}
              >
                {mode === 'both' ? 'Both' : mode === 'filtered' ? 'Filtered (0.5–45Hz)' : 'Raw'}
              </button>
            ))}
          </div>
        </div>

        {/* Waveform Calibration Controls */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsPlaying(!isPlaying)}
            className="p-1.5 transition-colors cursor-pointer"
            style={{
              border: '1px solid #DDD6FE',
              backgroundColor: '#FFFFFF',
              color: '#18181B',
            }}
            title={isPlaying ? 'Pause Sweep' : 'Resume Sweep'}
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          </button>

          <button
            onClick={() => setZoomLevel((z) => Math.min(z + 0.25, 2.5))}
            className="p-1.5 transition-colors cursor-pointer"
            style={{
              border: '1px solid #DDD6FE',
              backgroundColor: '#FFFFFF',
              color: '#18181B',
            }}
            title="Zoom In"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setZoomLevel((z) => Math.max(z - 0.25, 0.75))}
            className="p-1.5 transition-colors cursor-pointer"
            style={{
              border: '1px solid #DDD6FE',
              backgroundColor: '#FFFFFF',
              color: '#18181B',
            }}
            title="Zoom Out"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>

          <select
            value={amplitudeScale}
            onChange={(e) => setAmplitudeScale(Number(e.target.value))}
            className="px-2 py-1 text-[10px] font-['JetBrains_Mono',monospace] text-[#18181B] outline-none cursor-pointer"
            style={{
              backgroundColor: '#FFFFFF',
              border: '1px solid #DDD6FE',
            }}
            title="Amplitude Scale Range"
          >
            <option value={25}>±25 µV (High Gain)</option>
            <option value={50}>±50 µV (Standard)</option>
            <option value={100}>±100 µV (Wide)</option>
          </select>
        </div>
      </div>

      {/* Main Signal Display Canvas */}
      <div className="p-4 bg-[#DDD6FE]">
        <canvas
          ref={canvasRef}
          width={800}
          height={240}
          className="w-full h-60 block cursor-crosshair"
          style={{
            border: '1px solid #DDD6FE',
            backgroundColor: '#DDD6FE',
          }}
        />
      </div>

      {/* Channel Selector Bar */}
      <div
        className="p-3 flex items-center gap-1.5 overflow-x-auto text-xs"
        style={{ borderTop: '1px solid #DDD6FE', backgroundColor: '#DDD6FE' }}
      >
        <span className="text-[10px] uppercase tracking-wider font-['JetBrains_Mono',monospace] text-[#4B5563] shrink-0 mr-2">
          Leads:
        </span>
        {channels.map((ch) => {
          const isActive = ch.name === activeChannel;
          const accentColor = CHANNEL_ACCENTS[ch.name] || '#7C3AED';
          return (
            <button
              key={ch.name}
              onClick={() => handleChannelClick(ch.name)}
              className="px-2.5 py-1 text-[10px] font-['JetBrains_Mono',monospace] uppercase tracking-wider transition-colors shrink-0 cursor-pointer flex items-center gap-1.5"
              style={{
                backgroundColor: isActive ? '#FFFFFF' : 'transparent',
                border: isActive ? `1px solid ${accentColor}` : '1px solid #DDD6FE',
                color: isActive ? '#18181B' : '#4B5563',
                fontWeight: isActive ? 600 : 400,
              }}
            >
              <span
                className="w-1.5 h-1.5 rounded-full"
                style={{ backgroundColor: accentColor }}
              />
              <span>{ch.name}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
