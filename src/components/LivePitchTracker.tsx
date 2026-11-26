import React, { useEffect, useState } from 'react';
import { Activity, Flame, Shield, Zap } from 'lucide-react';
import { LiveMatch } from '../types';

interface LivePitchTrackerProps {
  match: LiveMatch;
}

export const LivePitchTracker: React.FC<LivePitchTrackerProps> = ({ match }) => {
  const [ballPos, setBallPos] = useState<{ x: number; y: number }>({ x: 50, y: 50 });
  const [attackSide, setAttackSide] = useState<'home' | 'away' | 'mid'>('home');
  const [actionLabel, setActionLabel] = useState<string>('Possession in Midfield');

  useEffect(() => {
    if (match.status !== 'LIVE') {
      setBallPos({ x: 50, y: 50 });
      setAttackSide('mid');
      setActionLabel(
        match.status === 'FT' ? 'Match Finished (Full Time)' : 'Awaiting Kickoff'
      );
      return;
    }

    const actions = [
      { side: 'home' as const, x: 76, y: 38, label: `${match.homeTeam.shortName} Dangerous Attack` },
      { side: 'home' as const, x: 84, y: 52, label: `${match.homeTeam.shortName} Inside Penalty Box` },
      { side: 'mid' as const, x: 52, y: 64, label: 'Midfield Transition' },
      { side: 'away' as const, x: 26, y: 44, label: `${match.awayTeam.shortName} Counter Attack` },
      { side: 'away' as const, x: 16, y: 50, label: `${match.awayTeam.shortName} Dangerous Attack` },
      { side: 'home' as const, x: 68, y: 25, label: `${match.homeTeam.shortName} Wing Build-up` },
    ];

    let idx = 0;
    const timer = setInterval(() => {
      idx = (idx + 1) % actions.length;
      const act = actions[idx];
      setBallPos({
        x: act.x + (Math.random() * 6 - 3),
        y: act.y + (Math.random() * 8 - 4),
      });
      setAttackSide(act.side);
      setActionLabel(act.label);
    }, 2800);

    return () => clearInterval(timer);
  }, [match.id, match.status, match.homeTeam.shortName, match.awayTeam.shortName]);

  const homePoss =
    match.homeTeam.stats?.find((s) => s.name === 'possessionPct')?.value || '52';
  const awayPoss =
    match.awayTeam.stats?.find((s) => s.name === 'possessionPct')?.value || '48';

  return (
    <div className="pitch-dark-surface relative w-full min-h-[320px] sm:min-h-0 sm:aspect-video sm:max-h-[72vh] rounded-2xl overflow-hidden bg-gradient-to-b from-emerald-950 via-emerald-900 to-slate-950 text-white shadow-2xl flex flex-col justify-between p-3.5 sm:p-6 select-none">
      {/* Stadium Floodlight Glow */}
      <div className="absolute -top-24 left-1/4 w-96 h-96 bg-emerald-400/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -top-24 right-1/4 w-96 h-96 bg-cyan-400/15 rounded-full blur-3xl pointer-events-none" />

      {/* Top Scoreboard Overlay */}
      <div className="relative z-10 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 sm:gap-3 bg-slate-950/75 backdrop-blur-md px-3 sm:px-4 py-2.5 rounded-xl">
        <div className="flex items-center gap-2 min-w-0">
          {match.homeTeam.logo ? (
            <img
              src={match.homeTeam.logo}
              alt={match.homeTeam.shortName}
              className="w-6 h-6 sm:w-7 sm:h-7 object-contain shrink-0"
            />
          ) : (
            <Shield className="w-5 h-5 sm:w-6 sm:h-6 text-emerald-400 shrink-0" />
          )}
          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-extrabold text-white leading-tight truncate">
              {match.homeTeam.name}
            </p>
            <p className="text-[10px] text-emerald-300 font-semibold truncate">
              Poss {homePoss}%
            </p>
          </div>
        </div>

        <div className="flex flex-col items-center shrink-0">
          <div className="flex items-center gap-2 sm:gap-3 px-3 sm:px-4 py-1 rounded-xl bg-black/60 font-mono text-base sm:text-2xl font-black text-emerald-400">
            <span>{match.homeTeam.score ?? '0'}</span>
            <span className="text-slate-500">:</span>
            <span>{match.awayTeam.score ?? '0'}</span>
          </div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-rose-400 mt-1 flex items-center gap-1 whitespace-nowrap">
            {match.status === 'LIVE' && (
              <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-ping" />
            )}
            {match.statusDetail}
          </span>
        </div>

        <div className="flex items-center justify-end gap-2 text-right min-w-0">
          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-extrabold text-white leading-tight truncate">
              {match.awayTeam.name}
            </p>
            <p className="text-[10px] text-sky-300 font-semibold truncate">
              Poss {awayPoss}%
            </p>
          </div>
          {match.awayTeam.logo ? (
            <img
              src={match.awayTeam.logo}
              alt={match.awayTeam.shortName}
              className="w-6 h-6 sm:w-7 sm:h-7 object-contain shrink-0"
            />
          ) : (
            <Shield className="w-5 h-5 sm:w-6 sm:h-6 text-sky-400 shrink-0" />
          )}
        </div>
      </div>

      {/* Interactive 2D Football Pitch Canvas */}
      <div className="relative z-10 flex-1 my-3 rounded-xl overflow-hidden bg-emerald-800/80 shadow-inner flex items-center justify-center">
        {/* Turf Stripes */}
        <div
          className="absolute inset-0 opacity-25"
          style={{
            backgroundImage:
              'repeating-linear-gradient(90deg, rgba(16,185,129,0.22) 0px, rgba(16,185,129,0.22) 48px, transparent 48px, transparent 96px)',
          }}
        />

        {/* Attack Momentum Cone Overlay */}
        <div
          className={`absolute inset-y-0 transition-all duration-1000 pointer-events-none ${
            attackSide === 'home'
              ? 'left-0 right-1/4 bg-gradient-to-r from-emerald-500/5 via-emerald-400/20 to-rose-500/30'
              : attackSide === 'away'
              ? 'left-1/4 right-0 bg-gradient-to-l from-sky-500/5 via-sky-400/20 to-amber-500/30'
              : 'inset-x-1/3 bg-emerald-400/10'
          }`}
        />

        {/* Pitch Lines SVG */}
        <svg
          viewBox="0 0 800 450"
          className="w-full h-full object-cover opacity-80"
          preserveAspectRatio="none"
        >
          {/* Outer Boundary */}
          <rect
            x="25"
            y="25"
            width="750"
            height="400"
            fill="none"
            stroke="rgba(255,255,255,0.55)"
            strokeWidth="3"
          />
          {/* Halfway Line */}
          <line
            x1="400"
            y1="25"
            x2="400"
            y2="425"
            stroke="rgba(255,255,255,0.55)"
            strokeWidth="3"
          />
          {/* Center Circle */}
          <circle
            cx="400"
            cy="225"
            r="65"
            fill="none"
            stroke="rgba(255,255,255,0.55)"
            strokeWidth="3"
          />
          <circle cx="400" cy="225" r="5" fill="white" />

          {/* Left Penalty Area */}
          <rect
            x="25"
            y="115"
            width="115"
            height="220"
            fill="none"
            stroke="rgba(255,255,255,0.55)"
            strokeWidth="3"
          />
          <rect
            x="25"
            y="165"
            width="45"
            height="120"
            fill="none"
            stroke="rgba(255,255,255,0.55)"
            strokeWidth="3"
          />

          {/* Right Penalty Area */}
          <rect
            x="660"
            y="115"
            width="115"
            height="220"
            fill="none"
            stroke="rgba(255,255,255,0.55)"
            strokeWidth="3"
          />
          <rect
            x="730"
            y="165"
            width="45"
            height="120"
            fill="none"
            stroke="rgba(255,255,255,0.55)"
            strokeWidth="3"
          />
        </svg>

        {/* Animated Ball & Live Radar */}
        <div
          className="absolute transition-all duration-1000 ease-out flex flex-col items-center"
          style={{
            left: `${ballPos.x}%`,
            top: `${ballPos.y}%`,
            transform: 'translate(-50%, -50%)',
          }}
        >
          <div className="relative flex items-center justify-center">
            <span className="absolute w-10 h-10 rounded-full bg-amber-400/35 animate-ping" />
            <span className="w-4 h-4 rounded-full bg-white shadow-lg ring-2 ring-amber-400" />
          </div>
          <span className="mt-2 px-2.5 py-0.5 rounded-full bg-slate-950/90 text-[10px] font-extrabold text-amber-300 whitespace-nowrap shadow-lg">
            ⚡ {actionLabel}
          </span>
        </div>
      </div>

      {/* Bottom Live Match Ticker & Key Events */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 bg-slate-950/75 backdrop-blur-md px-3 sm:px-4 py-2 rounded-xl text-xs min-w-0 overflow-hidden">
        <div className="flex items-center gap-2 min-w-0 flex-1 overflow-hidden">
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 font-bold text-[10px] shrink-0 whitespace-nowrap">
            <Activity className="w-3 h-3 shrink-0" />
            <span className="sm:hidden">LIVE PITCH</span>
            <span className="hidden sm:inline">ARENAPULSE LIVE PITCH TRACKER</span>
          </span>
          <span className="text-slate-300 font-medium truncate min-w-0 flex-1">
            {match.league} {match.venue ? `• ${match.venue}` : ''}
          </span>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar max-w-full">
          {match.keyEvents && match.keyEvents.length > 0 ? (
            match.keyEvents.slice(-3).map((ev) => (
              <span
                key={ev.id}
                className="px-2 py-0.5 rounded bg-white/10 text-[11px] font-semibold text-white shrink-0"
              >
                {ev.isScoring ? '⚽' : '🟨'} {ev.clock} {ev.playerName || ev.typeText}
              </span>
            ))
          ) : (
            <span className="text-[11px] text-emerald-300 font-semibold flex items-center gap-1">
              <Zap className="w-3.5 h-3.5" /> Real-Time Match Telemetry Active
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
