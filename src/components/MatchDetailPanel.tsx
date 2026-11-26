import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, MapPin, Play, Sparkles, TrendingUp, Zap } from 'lucide-react';
import {
  LiveMatch,
  MatchKeyEvent,
  MatchSummaryDetails,
  VideoHighlight,
} from '../types';
import { ArenaLoader } from './ArenaLoader';
import { LivePitchTracker } from './LivePitchTracker';
import { MatchLiveChat } from './MatchLiveChat';
import { ActiveStreamSlot, UniversalPlayer } from './UniversalPlayer';

export type ScoreDetailTab =
  | 'events'
  | 'stats'
  | 'lineups'
  | 'predict'
  | 'clips'
  | 'chat';

interface StandardMatchTimelineProps {
  match: LiveMatch;
  summary: MatchSummaryDetails | null;
  keyEvents: MatchKeyEvent[];
  isLoadingSummary: boolean;
  timelineFilter: 'all' | 'goals' | 'subs' | 'cards' | 'fouls';
  onFilterChange: (f: 'all' | 'goals' | 'subs' | 'cards' | 'fouls') => void;
  onJumpToTab?: (tab: 'lineups' | 'stats' | 'predict') => void;
}

function renderEventBadgeContent(
  ev: MatchKeyEvent,
  sport: LiveMatch['sport'],
  alignRight: boolean
) {
  const icon = ev.isScoring
    ? sport === 'basketball'
      ? '🏀'
      : '⚽'
    : ev.type === 'substitution'
    ? '🔄'
    : ev.isRedCard || ev.type === 'red-card'
    ? '🟥'
    : ev.type === 'card'
    ? '🟨'
    : ev.type === 'foul'
    ? '⚠️'
    : '•';

  if (ev.type === 'substitution') {
    return (
      <div
        className={`flex flex-col gap-0.5 ${
          alignRight ? 'items-end text-right' : 'items-start text-left'
        }`}
      >
        <div
          className={`flex items-center gap-1 text-[11px] font-bold text-emerald-400 ${
            alignRight ? 'flex-row-reverse' : 'flex-row'
          }`}
        >
          <span>{icon}</span>
          <span>▲ {ev.playerName || 'Sub In'}</span>
        </div>
        {ev.playerOutName && (
          <span className="text-[10px] font-semibold text-rose-400">
            ▼ {ev.playerOutName}
          </span>
        )}
      </div>
    );
  }

  return (
    <div
      className={`flex flex-col gap-0.5 ${
        alignRight ? 'items-end text-right' : 'items-start text-left'
      }`}
    >
      <div
        className={`flex items-center gap-1.5 text-xs font-bold text-slate-100 ${
          alignRight ? 'flex-row-reverse' : 'flex-row'
        }`}
      >
        <span className="shrink-0">{icon}</span>
        <span className="wrap-break-words">{ev.playerName || ev.typeText}</span>
      </div>
      {ev.isScoring && ev.assistName && (
        <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-400 font-bold text-[10px]">
          Assist: {ev.assistName}
        </span>
      )}
      {!ev.isScoring && ev.playerName && ev.typeText && (
        <span className="text-[10px] text-slate-400">{ev.typeText}</span>
      )}
    </div>
  );
}

/**
 * Standard Flashscore / Sofascore two-sided match timeline (Home | Minute' | Away)
 * with clear IN/OUT substitutions, goals + assists, cards, fouls, and play-by-play commentary.
 */
export function StandardMatchTimeline({
  match,
  summary,
  keyEvents,
  isLoadingSummary,
  timelineFilter,
  onFilterChange,
  onJumpToTab,
}: StandardMatchTimelineProps) {
  const filteredEvents = useMemo(() => {
    if (timelineFilter === 'all') return keyEvents;
    if (timelineFilter === 'goals') return keyEvents.filter((e) => e.isScoring);
    if (timelineFilter === 'subs') {
      return keyEvents.filter((e) => e.type === 'substitution');
    }
    if (timelineFilter === 'cards') {
      return keyEvents.filter(
        (e) => e.type === 'card' || e.type === 'red-card' || e.isRedCard
      );
    }
    if (timelineFilter === 'fouls') {
      return keyEvents.filter((e) => e.type === 'foul');
    }
    return keyEvents;
  }, [keyEvents, timelineFilter]);

  const filterOptions =
    match.sport === 'basketball'
      ? ([
          { id: 'all', label: 'All Plays' },
          { id: 'goals', label: '🏀 Scoring' },
          { id: 'cards', label: '🟨 Tech / Flagrant' },
          { id: 'fouls', label: '⚠️ Fouls & Play-by-Play' },
        ] as const)
      : ([
          { id: 'all', label: 'All Events' },
          { id: 'goals', label: '⚽ Goals & Assists' },
          { id: 'subs', label: '🔄 Subs' },
          { id: 'cards', label: '🟨🟥 Cards' },
          { id: 'fouls', label: '⚠️ Fouls & Live Play' },
        ] as const);

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
        {filterOptions.map((f) => (
          <button
            key={f.id}
            onClick={() => onFilterChange(f.id)}
            className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition cursor-pointer shrink-0 ${
              timelineFilter === f.id
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-950/70 text-slate-400 hover:text-slate-200'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {isLoadingSummary && keyEvents.length === 0 ? (
        <div className="p-6 rounded-xl bg-slate-950/70 flex justify-center">
          <ArenaLoader size="sm" label="Loading goals, subs, cards & fouls..." />
        </div>
      ) : (
        <>
          {(timelineFilter !== 'fouls' || filteredEvents.length > 0) && (
            <div className="p-3 rounded-xl bg-slate-950/70 space-y-2">
              {filteredEvents.length > 0 ? (
                <>
                  <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 px-2 pb-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                    <span className="text-right truncate">{match.homeTeam.shortName}</span>
                    <span className="px-2">Time</span>
                    <span className="text-left truncate">{match.awayTeam.shortName}</span>
                  </div>

                  {filteredEvents.map((ev) => {
                    const isHome = ev.teamSide === 'home';
                    return (
                      <div
                        key={ev.id}
                        className="grid grid-cols-[1fr_auto_1fr] items-center gap-2.5 py-2 px-2.5 rounded-xl bg-slate-900/80"
                      >
                        <div className="min-w-0">
                          {isHome && renderEventBadgeContent(ev, match.sport, true)}
                        </div>

                        <span className="px-2 py-0.5 rounded-full bg-slate-800 font-mono text-[11px] font-extrabold text-emerald-400 shrink-0 text-center min-w-10.5
                        ">
                          {ev.clock || '•'}
                        </span>

                        <div className="min-w-0">
                          {!isHome && renderEventBadgeContent(ev, match.sport, false)}
                        </div>
                      </div>
                    );
                  })}
                </>
              ) : match.status === 'UPCOMING' ? (
                <div className="text-center py-4 space-y-2.5">
                  <p className="text-xs text-slate-400">
                    Match kicks off at {match.statusDetail}. Explore Win Prediction vs H2H, Lineups, and Pre-Match Stats below.
                  </p>
                  {onJumpToTab && (
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      <button
                        onClick={() => onJumpToTab('predict')}
                        className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                      >
                        🔮 Prediction & H2H
                      </button>
                      <button
                        onClick={() => onJumpToTab('lineups')}
                        className="px-3 py-1.5 rounded-xl bg-slate-800 text-slate-200 text-xs font-bold cursor-pointer"
                      >
                        📋 Squads & Form
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-xs text-slate-400 text-center py-4">
                  No events recorded for this filter.
                </p>
              )}
            </div>
          )}

          {(timelineFilter === 'all' || timelineFilter === 'fouls') &&
            summary?.commentary &&
            summary.commentary.length > 0 && (
              <div className="p-3 rounded-xl bg-slate-950/70 space-y-2">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-amber-300">
                  ⚠️ Fouls & Minute-by-Minute Play-by-Play
                </p>
                <div className="max-h-56 overflow-y-auto overscroll-contain space-y-1.5 pr-1">
                  {(timelineFilter === 'fouls'
                    ? summary.commentary.filter((c) => c.category === 'foul')
                    : summary.commentary.slice(0, 45)
                  ).map((c) => (
                    <div
                      key={c.id}
                      className="flex items-start gap-2 text-xs py-2 px-2.5 rounded-lg bg-slate-900/80"
                    >
                      <span className="font-mono font-bold text-emerald-400 min-w-10 shrink-0">
                        {c.clock || '•'}
                      </span>
                      {c.category === 'foul' && (
                        <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-extrabold text-[10px] shrink-0">
                          ⚠️ FOUL
                        </span>
                      )}
                      {c.category === 'goal' && (
                        <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 font-extrabold text-[10px] shrink-0">
                          {match.sport === 'basketball' ? '🏀 SCORE' : '⚽ GOAL'}
                        </span>
                      )}
                      {c.category === 'card' && (
                        <span className="px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-400 font-extrabold text-[10px] shrink-0">
                          CARD
                        </span>
                      )}
                      <p className="text-slate-200 leading-relaxed flex-1">
                        {c.text}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
        </>
      )}
    </div>
  );
}

interface PredictAndH2HSectionProps {
  match: LiveMatch;
  summary: MatchSummaryDetails | null;
  isLoadingSummary: boolean;
}

/**
 * Displays ESPN / Model Win Probability alongside Interactive User Pick,
 * Head-to-Head (H2H) record & past results, and Last 5 Form comparison.
 */
export function PredictAndH2HSection({
  match,
  summary,
  isLoadingSummary,
}: PredictAndH2HSectionProps) {
  const storageKey = `arenapulse_pick_${match.id}`;
  const [userPick, setUserPick] = useState<'home' | 'draw' | 'away' | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved === 'home' || saved === 'draw' || saved === 'away') {
        setUserPick(saved);
      } else {
        setUserPick(null);
      }
    } catch {
      setUserPick(null);
    }
  }, [storageKey]);

  const handleVote = (pick: 'home' | 'draw' | 'away') => {
    setUserPick(pick);
    try {
      localStorage.setItem(storageKey, pick);
    } catch {
      // ignore storage errors
    }
  };

  const pred = summary?.prediction;
  const h2h = summary?.h2h;

  const h2hCounts = useMemo(() => {
    if (!h2h || h2h.events.length === 0) return null;
    let homeWins = 0;
    let draws = 0;
    let awayWins = 0;

    for (const ev of h2h.events) {
      const hs = Number(ev.homeScore);
      const as = Number(ev.awayScore);
      if (Number.isNaN(hs) || Number.isNaN(as)) continue;
      if (hs === as) {
        draws++;
      } else {
        const homeSideMatchesCurrentHome =
          ev.homeTeam.toLowerCase().includes(match.homeTeam.shortName.toLowerCase()) ||
          match.homeTeam.name.toLowerCase().includes(ev.homeTeam.toLowerCase());
        const currentHomeWon = homeSideMatchesCurrentHome ? hs > as : as > hs;
        if (currentHomeWon) homeWins++;
        else awayWins++;
      }
    }
    return { homeWins, draws, awayWins };
  }, [h2h, match.homeTeam.name, match.homeTeam.shortName]);

  if (isLoadingSummary && !summary) {
    return (
      <div className="p-6 rounded-xl bg-slate-950/70 flex justify-center">
        <ArenaLoader size="sm" label="Calculating Win Prediction & Head-to-Head..." />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* 1. Data-Backed Win Prediction Card */}
      <div className="p-4 rounded-xl bg-slate-950/70 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <TrendingUp className="w-4 h-4 text-emerald-400" />
            <span className="text-xs font-extrabold text-slate-100">
              Match Win Prediction
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            {pred?.overUnder && (
              <span className="px-2 py-0.5 rounded-full bg-slate-800 text-[10px] font-bold text-slate-300">
                {pred.overUnder}
              </span>
            )}
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 text-[10px] font-extrabold">
              {pred ? pred.source : 'Match Model'}
            </span>
          </div>
        </div>

        {pred ? (
          <>
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="text-emerald-400">
                {match.homeTeam.shortName} {pred.homeWinPct}%
              </span>
              {pred.drawPct !== undefined && (
                <span className="text-amber-300">Draw {pred.drawPct}%</span>
              )}
              <span className="text-sky-400">
                {match.awayTeam.shortName} {pred.awayWinPct}%
              </span>
            </div>

            <div className="w-full h-2.5 rounded-full bg-slate-800 overflow-hidden flex">
              <div
                className="bg-emerald-500 h-full transition-all"
                style={{ width: `${pred.homeWinPct}%` }}
              />
              {pred.drawPct !== undefined && pred.drawPct > 0 && (
                <div
                  className="bg-amber-400 h-full transition-all"
                  style={{ width: `${pred.drawPct}%` }}
                />
              )}
              <div
                className="bg-sky-500 h-full transition-all"
                style={{ width: `${pred.awayWinPct}%` }}
              />
            </div>

            <p className="text-[11px] text-slate-300">
              Projected Edge:{' '}
              <span className="font-extrabold text-emerald-400">
                {pred.favoriteName}
              </span>
              {pred.details ? ` • Line: ${pred.details}` : ''}
            </p>
          </>
        ) : (
          <p className="text-xs text-slate-400">
            Odds and form-model probability are unavailable for this matchup right now. Cast your prediction below!
          </p>
        )}

        {/* Interactive User Prediction Pick */}
        <div className="pt-2 space-y-2">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-bold text-slate-300 flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
              Your Prediction vs Data Model
            </span>
            {userPick && (
              <span className="font-bold text-emerald-400">
                Picked:{' '}
                {userPick === 'home'
                  ? match.homeTeam.shortName
                  : userPick === 'away'
                  ? match.awayTeam.shortName
                  : 'Draw'}
              </span>
            )}
          </div>
          <div
            className={`grid gap-2 ${
              match.sport === 'football' ? 'grid-cols-3' : 'grid-cols-2'
            }`}
          >
            <button
              onClick={() => handleVote('home')}
              className={`py-2 px-2.5 rounded-xl text-xs font-bold transition cursor-pointer truncate ${
                userPick === 'home'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'bg-slate-900/90 text-slate-200 hover:bg-slate-800'
              }`}
            >
              {match.homeTeam.shortName} Win
            </button>
            {match.sport === 'football' && (
              <button
                onClick={() => handleVote('draw')}
                className={`py-2 px-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                  userPick === 'draw'
                    ? 'bg-amber-500 text-slate-950 shadow-sm'
                    : 'bg-slate-900/90 text-slate-200 hover:bg-slate-800'
                }`}
              >
                Draw
              </button>
            )}
            <button
              onClick={() => handleVote('away')}
              className={`py-2 px-2.5 rounded-xl text-xs font-bold transition cursor-pointer truncate ${
                userPick === 'away'
                  ? 'bg-sky-600 text-white shadow-sm'
                  : 'bg-slate-900/90 text-slate-200 hover:bg-slate-800'
              }`}
            >
              {match.awayTeam.shortName} Win
            </button>
          </div>
        </div>
      </div>

      {/* 2. Head-to-Head (H2H) Record & Past Meetings */}
      <div className="p-4 rounded-xl bg-slate-950/70 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-extrabold text-slate-100">
            Head-to-Head (H2H)
          </span>
          {h2h && (
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 text-[11px] font-bold">
              {h2h.summary}
            </span>
          )}
        </div>

        {h2h && h2h.events.length > 0 ? (
          <>
            {h2hCounts && (
              <div
                className={`grid gap-2 text-center ${
                  match.sport === 'football' ? 'grid-cols-3' : 'grid-cols-2'
                }`}
              >
                <div className="p-2 rounded-xl bg-slate-900/80">
                  <p className="text-base font-black font-mono text-emerald-400">
                    {h2hCounts.homeWins}
                  </p>
                  <p className="text-[10px] font-bold text-slate-400 truncate">
                    {match.homeTeam.shortName} Wins
                  </p>
                </div>
                {match.sport === 'football' && (
                  <div className="p-2 rounded-xl bg-slate-900/80">
                    <p className="text-base font-black font-mono text-amber-300">
                      {h2hCounts.draws}
                    </p>
                    <p className="text-[10px] font-bold text-slate-400">Draws</p>
                  </div>
                )}
                <div className="p-2 rounded-xl bg-slate-900/80">
                  <p className="text-base font-black font-mono text-sky-400">
                    {h2hCounts.awayWins}
                  </p>
                  <p className="text-[10px] font-bold text-slate-400 truncate">
                    {match.awayTeam.shortName} Wins
                  </p>
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              {h2h.events.map((ev) => (
                <div
                  key={ev.id}
                  className="flex items-center justify-between gap-2 text-xs py-2 px-3 rounded-lg bg-slate-900/70"
                >
                  <span className="text-[10px] text-slate-400 font-mono shrink-0">
                    {ev.date}
                  </span>
                  <span className="font-semibold text-slate-200 truncate text-right flex-1">
                    {ev.homeTeam}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-slate-800 font-mono font-extrabold text-emerald-400 shrink-0">
                    {ev.homeScore} - {ev.awayScore}
                  </span>
                  <span className="font-semibold text-slate-200 truncate flex-1">
                    {ev.awayTeam}
                  </span>
                </div>
              ))}
            </div>
          </>
        ) : (
          <p className="text-xs text-slate-400">
            No recent Head-to-Head meetings recorded between {match.homeTeam.shortName} and {match.awayTeam.shortName}.
          </p>
        )}
      </div>

      {/* 3. Recent Form Comparison */}
      {((summary?.homeForm && summary.homeForm.length > 0) ||
        (summary?.awayForm && summary.awayForm.length > 0)) && (
        <div className="p-4 rounded-xl bg-slate-950/70 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {[
            { team: match.homeTeam, form: summary?.homeForm || [] },
            { team: match.awayTeam, form: summary?.awayForm || [] },
          ].map(({ team, form }) => (
            <div key={team.name} className="space-y-1.5">
              <p className="text-xs font-extrabold text-slate-100 truncate">
                {team.name} (Last 5)
              </p>
              <div className="flex flex-wrap items-center gap-1">
                {form.map((f, idx) => (
                  <span
                    key={`${team.shortName}-ph2h-${idx}`}
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-bold ${
                      f.result === 'W'
                        ? 'bg-emerald-500/20 text-emerald-400'
                        : f.result === 'L'
                        ? 'bg-rose-500/20 text-rose-400'
                        : 'bg-amber-500/20 text-amber-300'
                    }`}
                    title={`vs ${f.opponent}: ${f.score}`}
                  >
                    <span>{f.result}</span>
                    <span className="font-mono">{f.score}</span>
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

interface MatchDetailPanelProps {
  match: LiveMatch;
  summary: MatchSummaryDetails | null;
  isLoadingSummary: boolean;
  clips?: VideoHighlight[];
  activeTab: ScoreDetailTab;
  onTabChange: (tab: ScoreDetailTab) => void;
  onClose?: () => void;
}

/**
 * Sticky Right-Side Match Detail Card for Live Scores (Flashscore / Sofascore style):
 * Shows clicked match's standard timeline (19' sub IN/OUT, goals, cards, fouls),
 * Win Prediction vs H2H, Team Stats, Lineups/Boxscore, Highlights, 2D Pitch & Live Chat
 * strictly inline without navigating away from Live Scores.
 */
export function MatchDetailPanel({
  match,
  summary,
  isLoadingSummary,
  clips = [],
  activeTab,
  onTabChange,
  onClose,
}: MatchDetailPanelProps) {
  const [timelineFilter, setTimelineFilter] = useState<
    'all' | 'goals' | 'subs' | 'cards' | 'fouls'
  >('all');
  const [showInlinePitch, setShowInlinePitch] = useState(false);
  const [activeClip, setActiveClip] = useState<VideoHighlight | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const scrollBodyRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setTimelineFilter('all');
    setShowInlinePitch(false);
    setActiveClip(null);
  }, [match.id]);

  useEffect(() => {
    if (scrollBodyRef.current) {
      scrollBodyRef.current.scrollTop = 0;
    }
  }, [match.id, activeTab]);

  // Isolate wheel scrolling inside the desktop sticky card so scrolling on it never shifts the left list
  useEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;

    const handleWheel = (e: WheelEvent) => {
      if (window.innerWidth < 1024) return;
      if (e.deltaY === 0 && e.deltaX === 0) return;

      const body = scrollBodyRef.current;
      let node = e.target as HTMLElement | null;
      let canScrollInDeltaDir = false;

      while (node && node !== panel.parentElement) {
        if (node.scrollHeight > node.clientHeight + 1) {
          const overflowY = window.getComputedStyle(node).overflowY;
          if (overflowY === 'auto' || overflowY === 'scroll') {
            const atTop = node.scrollTop <= 0;
            const atBottom = node.scrollTop + node.clientHeight >= node.scrollHeight - 1;
            if ((e.deltaY < 0 && !atTop) || (e.deltaY > 0 && !atBottom)) {
              canScrollInDeltaDir = true;
              break;
            }
          }
        }
        node = node.parentElement;
      }

      if (!canScrollInDeltaDir) {
        e.preventDefault();
        if (body && body.scrollHeight > body.clientHeight + 1 && !(body.contains(e.target as Node))) {
          body.scrollTop += e.deltaY;
        }
      }
    };

    panel.addEventListener('wheel', handleWheel, { passive: false });
    return () => panel.removeEventListener('wheel', handleWheel);
  }, []);

  const activeKeyEvents = useMemo(() => {
    if (summary?.keyEvents && summary.keyEvents.length > 0) {
      return summary.keyEvents;
    }
    return match.keyEvents || [];
  }, [summary, match.keyEvents]);

  const homeStats = useMemo(() => {
    if (summary?.homeStats && summary.homeStats.length > 0) {
      return summary.homeStats;
    }
    return match.homeTeam.stats || [];
  }, [summary, match.homeTeam.stats]);

  const awayStats = useMemo(() => {
    if (summary?.awayStats && summary.awayStats.length > 0) {
      return summary.awayStats;
    }
    return match.awayTeam.stats || [];
  }, [summary, match.awayTeam.stats]);

  const homeLines = match.homeTeam.linescores || summary?.homeLinescores || [];
  const awayLines = match.awayTeam.linescores || summary?.awayLinescores || [];

  return (
    <div
      ref={panelRef}
      className="rounded-2xl bg-slate-900/90 p-5 flex flex-col gap-4 lg:max-h-[calc(100vh-8rem)] overflow-hidden overscroll-contain"
    >
      {/* Header Banner */}
      <div className="space-y-3 shrink-0">
        {onClose && (
          <button
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-200 transition cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Matches
          </button>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold min-w-0">
            <span className="text-emerald-400 truncate">{match.league}</span>
            {match.roundName && (
              <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 text-[10px]">
                {match.roundName}
              </span>
            )}
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                match.status === 'LIVE'
                  ? 'bg-rose-500/20 text-rose-400'
                  : 'bg-slate-800 text-slate-300'
              }`}
            >
              {match.status === 'LIVE' ? `● ${match.statusDetail}` : match.statusDetail}
            </span>
          </div>

          <button
            onClick={() => setShowInlinePitch((v) => !v)}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-bold transition cursor-pointer shrink-0 ${
              showInlinePitch
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
            }`}
          >
            <Zap className="w-3 h-3" />
            {showInlinePitch ? 'Hide 2D Pitch' : '2D Pitch'}
          </button>
        </div>

        {showInlinePitch && <LivePitchTracker match={match} />}

        {/* Scoreboard Row */}
        <div className="p-3.5 rounded-xl bg-slate-950/70 grid grid-cols-[1fr_auto_1fr] items-center gap-3">
          <div className="flex flex-col items-center text-center gap-1.5 min-w-0">
            {match.homeTeam.logo ? (
              <img
                src={match.homeTeam.logo}
                alt={match.homeTeam.shortName}
                className="w-8 h-8 object-contain"
              />
            ) : (
              <span className="w-8 h-8 rounded-full bg-slate-800 text-xs flex items-center justify-center font-bold">
                {match.homeTeam.shortName.slice(0, 2)}
              </span>
            )}
            <span className="text-xs font-extrabold text-white line-clamp-2">
              {match.homeTeam.name}
            </span>
          </div>

          <div className="px-3.5 py-1.5 rounded-xl bg-slate-900 font-mono text-xl font-black text-emerald-400">
            {match.homeTeam.score ?? '-'} : {match.awayTeam.score ?? '-'}
          </div>

          <div className="flex flex-col items-center text-center gap-1.5 min-w-0">
            {match.awayTeam.logo ? (
              <img
                src={match.awayTeam.logo}
                alt={match.awayTeam.shortName}
                className="w-8 h-8 object-contain"
              />
            ) : (
              <span className="w-8 h-8 rounded-full bg-slate-800 text-xs flex items-center justify-center font-bold">
                {match.awayTeam.shortName.slice(0, 2)}
              </span>
            )}
            <span className="text-xs font-extrabold text-white line-clamp-2">
              {match.awayTeam.name}
            </span>
          </div>
        </div>

        {(summary?.venueDetail || match.venue) && (
          <p className="text-[11px] text-slate-400 flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span className="truncate">
              {summary?.venueDetail || match.venue}
              {summary?.attendance ? ` • ${summary.attendance.toLocaleString()} fans` : ''}
            </span>
          </p>
        )}

        {homeLines.length > 0 && awayLines.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono">
            {homeLines.map((hVal, i) => (
              <span
                key={`sc-ls-${i}`}
                className="px-2 py-0.5 rounded bg-slate-950/70 text-slate-300"
              >
                <span className="text-[9px] text-slate-400 mr-1">
                  {match.sport === 'tennis' ? `S${i + 1}` : `Q${i + 1}`}
                </span>
                {hVal}-{awayLines[i] ?? '-'}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* 5 Exclusive Sub-Tabs */}
      <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-xl overflow-x-auto no-scrollbar shrink-0">
        {(
          [
            {
              id: 'events',
              label:
                match.sport === 'basketball'
                  ? `🏀 Plays (${activeKeyEvents.length})`
                  : `⚽ Events (${activeKeyEvents.length})`,
            },
            { id: 'predict', label: '🔮 Predict & H2H' },
            {
              id: 'stats',
              label: `📊 Stats (${homeStats.length})`,
            },
            { id: 'lineups', label: '📋 Lineups' },
            { id: 'clips', label: `🎬 Clips (${clips.length})` },
            { id: 'chat', label: '💬 Chat' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            onClick={() => onTabChange(tab.id)}
            className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition cursor-pointer shrink-0 ${
              activeTab === tab.id
                ? 'bg-emerald-600 text-white'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Sub-Tab Content */}
      <div
        ref={scrollBodyRef}
        className="flex-1 min-h-0 overflow-y-auto overscroll-contain pr-0.5 space-y-4"
      >
        {activeTab === 'events' && (
          <StandardMatchTimeline
            match={match}
            summary={summary}
            keyEvents={activeKeyEvents}
            isLoadingSummary={isLoadingSummary}
            timelineFilter={timelineFilter}
            onFilterChange={setTimelineFilter}
            onJumpToTab={(t) => onTabChange(t)}
          />
        )}

        {activeTab === 'predict' && (
          <PredictAndH2HSection
            match={match}
            summary={summary}
            isLoadingSummary={isLoadingSummary}
          />
        )}

        {activeTab === 'stats' && (
          <div className="p-4 rounded-xl bg-slate-950/70 space-y-3">
            {isLoadingSummary && homeStats.length === 0 ? (
              <div className="py-4 flex justify-center">
                <ArenaLoader size="sm" label="Loading match statistics..." />
              </div>
            ) : homeStats.length > 0 ? (
              <>
                <div className="flex items-center justify-between text-[11px] font-extrabold pb-1">
                  <span className="text-emerald-400">{match.homeTeam.shortName}</span>
                  <span className="text-slate-400 uppercase tracking-wider">
                    {summary?.isPreMatchStats ? 'Pre-Match Stats' : 'Team Stats'}
                  </span>
                  <span className="text-sky-400">{match.awayTeam.shortName}</span>
                </div>
                {homeStats.map((st) => {
                  const awaySt = awayStats.find((a) => a.name === st.name);
                  const parseBarNum = (v?: string) => {
                    if (!v) return 0;
                    const n = parseFloat(v);
                    return Number.isNaN(n) ? 0 : Math.max(0, n);
                  };
                  const hNum = parseBarNum(st.value);
                  const aNum = parseBarNum(awaySt?.value);
                  const total = hNum + aNum;
                  const hPct = total > 0 ? Math.round((hNum / total) * 100) : 50;
                  return (
                    <div key={st.name} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-mono font-extrabold text-emerald-400">
                          {st.value}
                        </span>
                        <span className="text-[11px] font-bold text-slate-400">
                          {st.label}
                        </span>
                        <span className="font-mono font-extrabold text-sky-400">
                          {awaySt?.value ?? '-'}
                        </span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden flex">
                        <div
                          className="bg-emerald-500 h-full transition-all"
                          style={{ width: `${hPct}%` }}
                        />
                        <div
                          className="bg-sky-500 h-full transition-all"
                          style={{ width: `${100 - hPct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
                {summary?.officials && summary.officials.length > 0 && (
                  <p className="pt-2 text-[11px] text-slate-400">
                    Officials: {summary.officials.join(' • ')}
                  </p>
                )}
              </>
            ) : (
              <p className="text-xs text-slate-400 text-center py-4">
                Team statistics are unavailable for this fixture yet.
              </p>
            )}
          </div>
        )}

        {activeTab === 'lineups' && (
          <div className="space-y-3">
            {isLoadingSummary && !summary ? (
              <div className="p-6 rounded-xl bg-slate-950/70 flex justify-center">
                <ArenaLoader size="sm" label="Loading lineups & squads..." />
              </div>
            ) : summary?.homeRoster || summary?.awayRoster ? (
              <div className="space-y-3">
                {[summary.homeRoster, summary.awayRoster].map(
                  (roster, rIdx) =>
                    roster && (
                      <div
                        key={roster.teamId || rIdx}
                        className="p-3.5 rounded-xl bg-slate-950/70 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-extrabold text-slate-100">
                            {roster.teamName}
                          </span>
                          {roster.formation ? (
                            <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 font-mono text-[10px] font-bold">
                              {roster.formation}
                            </span>
                          ) : roster.isProbableSquad ? (
                            <span className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 text-[10px] font-bold">
                              Expected Squad
                            </span>
                          ) : null}
                        </div>

                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          {roster.isProbableSquad
                            ? `Active Squad (${roster.starters.length})`
                            : match.sport === 'basketball'
                            ? `Starting 5 (${roster.starters.length})`
                            : `Starting XI (${roster.starters.length})`}
                        </p>
                        <div className="space-y-1">
                          {roster.starters.map((p) => (
                            <div
                              key={p.id}
                              className="flex items-center justify-between gap-1.5 text-xs py-1 px-2 rounded-lg bg-slate-900/70"
                            >
                              <div className="flex items-center gap-1.5 min-w-0">
                                <span className="font-mono text-[10px] font-bold text-emerald-400 w-5 shrink-0">
                                  #{p.jersey || '-'}
                                </span>
                                <span className="font-semibold text-slate-100 truncate">
                                  {p.name}
                                </span>
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                {p.statLine && (
                                  <span className="px-1.5 py-0.5 rounded bg-emerald-500/10 font-mono text-[9px] font-bold text-emerald-400">
                                    {p.statLine}
                                  </span>
                                )}
                                {p.goals > 0 && (
                                  <span className="text-[10px]">
                                    {'⚽'.repeat(p.goals)}
                                  </span>
                                )}
                                {p.yellowCards > 0 && <span className="text-[10px]">🟨</span>}
                                {p.redCards > 0 && <span className="text-[10px]">🟥</span>}
                                {p.subbedOut && (
                                  <span className="text-[10px] font-bold text-rose-400">
                                    ▼ {p.subClock || 'Out'}
                                  </span>
                                )}
                                {p.position && (
                                  <span className="px-1 py-0.5 rounded bg-slate-800 text-[9px] font-mono text-slate-400">
                                    {p.position}
                                  </span>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>

                        {roster.subs.length > 0 && (
                          <div className="space-y-1 pt-1.5">
                            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                              {match.sport === 'basketball'
                                ? `Bench & Boxscore (${roster.subs.length})`
                                : `Substitutes (${roster.subs.length})`}
                            </p>
                            {roster.subs.map((p) => (
                              <div
                                key={p.id}
                                className="flex items-center justify-between gap-1.5 text-xs py-1 px-2 rounded-lg bg-slate-900/40"
                              >
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <span className="font-mono text-[10px] font-bold text-slate-400 w-5 shrink-0">
                                    #{p.jersey || '-'}
                                  </span>
                                  <span className="font-medium text-slate-200 truncate">
                                    {p.name}
                                  </span>
                                </div>
                                <div className="flex items-center gap-1 shrink-0">
                                  {p.statLine && (
                                    <span className="px-1.5 py-0.5 rounded bg-slate-800 font-mono text-[9px] font-bold text-slate-300">
                                      {p.statLine}
                                    </span>
                                  )}
                                  {p.goals > 0 && (
                                    <span className="text-[10px]">
                                      {'⚽'.repeat(p.goals)}
                                    </span>
                                  )}
                                  {p.yellowCards > 0 && <span className="text-[10px]">🟨</span>}
                                  {p.redCards > 0 && <span className="text-[10px]">🟥</span>}
                                  {p.subbedIn && match.sport === 'football' && (
                                    <span className="text-[10px] font-bold text-emerald-400">
                                      ▲ {p.subClock || 'In'}
                                    </span>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )
                )}

                {summary?.injuries && summary.injuries.length > 0 && (
                  <div className="p-3.5 rounded-xl bg-slate-950/70 space-y-2">
                    <p className="text-[11px] font-extrabold text-rose-400">
                      Injuries & Absences ({summary.injuries.length})
                    </p>
                    {summary.injuries.slice(0, 6).map((inj, i) => (
                      <div
                        key={`${inj.playerName}-${i}`}
                        className="flex items-center justify-between gap-2 text-xs py-1.5 px-2.5 rounded-lg bg-slate-900/70"
                      >
                        <span className="font-semibold text-slate-200 truncate">
                          {inj.playerName} ({inj.teamName})
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-400 text-[10px] font-bold shrink-0">
                          {inj.status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : match.sport === 'tennis' ? (
              <div className="p-4 rounded-xl bg-slate-950/70 space-y-1.5 text-xs">
                <p className="font-extrabold text-slate-100">
                  {match.league}
                  {match.roundName ? ` • ${match.roundName}` : ''}
                </p>
                {match.headline && (
                  <p className="text-emerald-400 font-semibold">{match.headline}</p>
                )}
              </div>
            ) : (
              <p className="p-5 rounded-xl bg-slate-950/70 text-xs text-slate-400 text-center">
                Starting lineups are unavailable for this fixture right now.
              </p>
            )}
          </div>
        )}

        {activeTab === 'clips' && (
          <div className="space-y-3">
            {activeClip && (
              <UniversalPlayer
                slot={
                  {
                    id: `inline-clip-${activeClip.id}`,
                    title: activeClip.title,
                    subtitle: `${match.league} • Official Highlight`,
                    url: activeClip.videoUrl,
                    type:
                      activeClip.videoUrl.includes('youtube.com') ||
                      activeClip.videoUrl.includes('youtu.be')
                        ? 'youtube'
                        : 'video',
                  } satisfies ActiveStreamSlot
                }
                onClose={() => setActiveClip(null)}
              />
            )}

            {clips.length > 0 ? (
              <div className="space-y-2">
                {clips.map((clip) => (
                  <button
                    key={clip.id}
                    onClick={() => setActiveClip(clip)}
                    className={`w-full flex items-center gap-3 p-2 rounded-xl text-left transition cursor-pointer ${
                      activeClip?.id === clip.id
                        ? 'bg-emerald-500/20 ring-1 ring-emerald-500/60'
                        : 'bg-slate-950/70 hover:bg-slate-950'
                    }`}
                  >
                    <div className="relative w-24 aspect-video rounded-lg overflow-hidden bg-slate-900 shrink-0">
                      <img
                        src={clip.thumbnail}
                        alt={clip.title}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
                        <Play className="w-4 h-4 text-white fill-current" />
                      </div>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-slate-100 line-clamp-2">
                        {clip.title}
                      </p>
                      <span className="text-[10px] text-emerald-400 font-bold">
                        ▶ {clip.displayDuration || 'HD'}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <p className="p-5 rounded-xl bg-slate-950/70 text-xs text-slate-400 text-center">
                No YouTube highlight clip uploaded yet for this match.
              </p>
            )}
          </div>
        )}

        {activeTab === 'chat' && (
          <MatchLiveChat match={match} keyEvents={activeKeyEvents} />
        )}
      </div>
    </div>
  );
}
