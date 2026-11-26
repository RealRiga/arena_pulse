import React from 'react';

interface ArenaLoaderProps {
  size?: 'sm' | 'md' | 'lg';
  label?: string;
  sublabel?: string;
  inline?: boolean;
}

const SIZE_MAP = {
  sm: {
    ring: 'w-11 h-11',
    logo: 'w-7 h-7',
  },
  md: {
    ring: 'w-16 h-16',
    logo: 'w-10 h-10',
  },
  lg: {
    ring: 'w-20 h-20',
    logo: 'w-12 h-12',
  },
};

export const ArenaLoader: React.FC<ArenaLoaderProps> = ({
  size = 'md',
  label,
  sublabel,
  inline = false,
}) => {
  if (inline) {
    return (
      <span className="inline-flex items-center gap-2">
        <span className="relative inline-flex items-center justify-center w-4 h-4 shrink-0">
          <span className="absolute inset-0 rounded-full border-2 border-emerald-400/30 border-t-emerald-400 border-r-cyan-400 animate-spin" />
          <img
            src="/arena-pulse-logo.svg"
            alt="ArenaPulse"
            className="w-2.5 h-2.5 rounded-sm animate-pulse"
          />
        </span>
        {label && <span>{label}</span>}
      </span>
    );
  }

  const dims = SIZE_MAP[size];

  return (
    <div className="flex flex-col items-center justify-center gap-3 py-4 text-center">
      <div className={`relative flex items-center justify-center ${dims.ring}`}>
        {/* Outer rotating gradient arc */}
        <div
          className="absolute inset-0 rounded-full animate-spin"
          style={{
            background:
              'conic-gradient(from 0deg, rgba(16,185,129,0.95), rgba(6,182,212,0.85), rgba(16,185,129,0.08) 70%, transparent 100%)',
            WebkitMask:
              'radial-gradient(farthest-side, transparent calc(100% - 3px), #000 calc(100% - 2px))',
            mask: 'radial-gradient(farthest-side, transparent calc(100% - 3px), #000 calc(100% - 2px))',
          }}
        />
        {/* Ambient pulse glow */}
        <div className="absolute inset-2 rounded-full bg-emerald-500/15 blur-md animate-pulse pointer-events-none" />
        {/* Custom ArenaPulse emblem */}
        <img
          src="/arena-pulse-logo.svg"
          alt="ArenaPulse"
          className={`${dims.logo} rounded-xl shadow-lg shadow-emerald-500/20 animate-pulse relative z-10`}
        />
      </div>
      {label && (
        <p className="text-xs font-bold text-slate-200 tracking-wide">{label}</p>
      )}
      {sublabel && (
        <p className="text-[11px] text-slate-400 max-w-xs">{sublabel}</p>
      )}
    </div>
  );
};
