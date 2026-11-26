import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  ExternalLink,
  Film,
  Flame,
  LayoutGrid,
  ListPlus,
  MapPin,
  Moon,
  Play,
  Plus,
  Radio,
  RefreshCw,
  Search,
  Sparkles,
  Sun,
  Trophy,
  Tv,
  Video,
  Zap,
} from 'lucide-react';
import {
  FreePlatformEntry,
  IPTVChannel,
  LiveMatch,
  SportCategory,
  StreamSource,
  VideoHighlight,
} from './types';
import {
  OFFICIAL_YOUTUBE_SPORTS_CHANNELS,
  fetchAllLiveMatches,
  fetchAllVideoHighlights,
  fetchMatchSpecificHighlights,
} from './services/sportsApi';
import {
  fetchIptvOrgSportsPlaylist,
  getInitialChannels,
  loadSavedCustomChannels,
  saveCustomChannels,
} from './services/iptvService';
import { ActiveStreamSlot, UniversalPlayer } from './components/UniversalPlayer';
import { LivePitchTracker } from './components/LivePitchTracker';
import { PlaylistModal } from './components/PlaylistModal';
import { WhereToWatchDirectory } from './components/WhereToWatchDirectory';

const SPORT_TABS: { id: SportCategory; label: string }[] = [
  { id: 'all', label: 'All Sports' },
  { id: 'football', label: '⚽ Football' },
  { id: 'basketball', label: '🏀 Basketball' },
  { id: 'tennis', label: '🎾 Tennis' },
  { id: 'motorsport', label: '🏎️ Motorsport' },
  { id: 'combat', label: '🥊 MMA / UFC' },
  { id: 'esports', label: '🎮 Esports' },
];

export default function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('arenapulse_theme');
      if (saved === 'dark' || saved === 'light') return saved;
    }
    return 'light';
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('arenapulse_theme', theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const [selectedSport, setSelectedSport] = useState<SportCategory>('all');
  const [statusFilter, setStatusFilter] = useState<'LIVE' | 'UPCOMING' | 'FT' | 'ALL'>('LIVE');
  const [searchQuery, setSearchQuery] = useState('');

  // Exclusive Main Section View — only the clicked section's content is rendered!
  const [activeView, setActiveView] = useState<
    'dashboard' | 'scores' | 'highlights' | 'platforms' | 'iptv'
  >('dashboard');

  // Player Mode: default to 'pitch' (2D Live Pitch Tracker) so user never lands on a broken stream
  const [theaterMode, setTheaterMode] = useState<'stream' | 'pitch'>('pitch');

  // Exclusive Match Center sub-tab under the player so contents don't stack
  const [matchDetailTab, setMatchDetailTab] = useState<
    'clips' | 'events' | 'stats' | 'servers'
  >('clips');

  const [matches, setMatches] = useState<LiveMatch[]>([]);
  const [selectedMatch, setSelectedMatch] = useState<LiveMatch | null>(null);
  const [isLoadingMatches, setIsLoadingMatches] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<string>('');
  const hasInitializedStreamRef = useRef(false);
  const matchesRef = useRef<LiveMatch[]>([]);
  const finishedMatchIdsRef = useRef<Set<string>>(new Set());

  // Real Match Highlights & Goal Clips state
  const [allHighlights, setAllHighlights] = useState<VideoHighlight[]>([]);
  const [isLoadingHighlights, setIsLoadingHighlights] = useState(true);
  const [highlightsUpdatedAt, setHighlightsUpdatedAt] = useState<string>('');
  const [selectedYtChannel, setSelectedYtChannel] = useState<string>('all');
  const [activeHighlightSlot, setActiveHighlightSlot] = useState<ActiveStreamSlot | null>(null);
  const [matchClips, setMatchClips] = useState<VideoHighlight[]>([]);
  const [isLoadingMatchClips, setIsLoadingMatchClips] = useState(false);

  // IPTV Channels state
  const [channels, setChannels] = useState<IPTVChannel[]>(() => getInitialChannels());
  const [customChannels, setCustomChannels] = useState<IPTVChannel[]>(() =>
    loadSavedCustomChannels()
  );
  const [isSyncingIptv, setIsSyncingIptv] = useState(false);
  const [iptvSyncBanner, setIptvSyncBanner] = useState<string | null>(null);
  const [channelSearch, setChannelSearch] = useState('');

  // Multi-view player slots (1 to 4 simultaneous streams)
  const [streamSlots, setStreamSlots] = useState<ActiveStreamSlot[]>(() => {
    const initialCh = getInitialChannels()[0];
    return [
      {
        id: 'slot-initial',
        title: initialCh.name,
        subtitle: `${initialCh.group} • 24/7 Free Live Sports TV`,
        url: initialCh.url,
        type: 'hls',
      },
    ];
  });
  const [isMultiViewMode, setIsMultiViewMode] = useState(false);

  // Custom stream / M3U modal
  const [isPlaylistModalOpen, setIsPlaylistModalOpen] = useState(false);
  const [quickCustomUrl, setQuickCustomUrl] = useState('');

  const launchStreamInPlayer = (
    slot: Omit<ActiveStreamSlot, 'id'>,
    appendMultiView = false
  ) => {
    setTheaterMode('stream');
    const newSlot: ActiveStreamSlot = {
      ...slot,
      id: `slot-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    };

    if (appendMultiView || isMultiViewMode) {
      setIsMultiViewMode(true);
      setStreamSlots((prev) => {
        if (prev.length >= 4) {
          return [...prev.slice(1), newSlot];
        }
        return [...prev, newSlot];
      });
    } else {
      setStreamSlots([newSlot]);
    }
  };

  const loadGlobalHighlights = async (currentMatches?: LiveMatch[]) => {
    setIsLoadingHighlights(true);
    try {
      const clips = await fetchAllVideoHighlights(currentMatches ?? matchesRef.current);
      setAllHighlights(clips);
      setHighlightsUpdatedAt(
        new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        })
      );
    } catch {
      // ignore error
    } finally {
      setIsLoadingHighlights(false);
    }
  };

  const refreshLiveMatches = async (): Promise<LiveMatch[]> => {
    setIsLoadingMatches(true);
    try {
      const {
        matches: fetched,
        lastUpdated: updatedTime,
      } = await fetchAllLiveMatches();
      setMatches(fetched);
      matchesRef.current = fetched;
      setLastUpdated(updatedTime);

      setSelectedMatch((prev) => {
        if (prev) {
          const updated = fetched.find((m) => m.id === prev.id);
          if (updated) return updated;
        }
        const firstLive = fetched.find((m) => m.status === 'LIVE');
        return firstLive || fetched[0] || null;
      });

      if (!hasInitializedStreamRef.current && fetched.length > 0) {
        hasInitializedStreamRef.current = true;
        const firstLive = fetched.find((m) => m.status === 'LIVE');
        if (!firstLive) {
          setStatusFilter('ALL');
        }
      }

      // Detect newly finished matches (FT) after initial load and refresh highlights automatically
      const currentFtIds = fetched.filter((m) => m.status === 'FT').map((m) => m.id);
      const hasNewFinished =
        finishedMatchIdsRef.current.size > 0 &&
        currentFtIds.some((id) => !finishedMatchIdsRef.current.has(id));
      for (const id of currentFtIds) {
        finishedMatchIdsRef.current.add(id);
      }
      if (hasNewFinished) {
        loadGlobalHighlights(fetched);
      }

      return fetched;
    } catch {
      return matchesRef.current;
    } finally {
      setIsLoadingMatches(false);
    }
  };

  useEffect(() => {
    const init = async () => {
      setIsLoadingMatches(true);
      try {
        const {
          matches: fetched,
          lastUpdated: updatedTime,
        } = await fetchAllLiveMatches();
        setMatches(fetched);
        matchesRef.current = fetched;
        finishedMatchIdsRef.current = new Set(
          fetched.filter((m) => m.status === 'FT').map((m) => m.id)
        );
        setLastUpdated(updatedTime);

        setSelectedMatch((prev) => {
          if (prev) {
            const updated = fetched.find((m) => m.id === prev.id);
            if (updated) return updated;
          }
          const firstLive = fetched.find((m) => m.status === 'LIVE');
          return firstLive || fetched[0] || null;
        });

        if (!hasInitializedStreamRef.current && fetched.length > 0) {
          hasInitializedStreamRef.current = true;
          const firstLive = fetched.find((m) => m.status === 'LIVE');
          if (!firstLive) {
            setStatusFilter('ALL');
          }
        }

        // Load YouTube highlights with today's latest LIVE & FT matches prioritized at the very top
        loadGlobalHighlights(fetched);
      } catch {
        loadGlobalHighlights([]);
      } finally {
        setIsLoadingMatches(false);
      }
    };

    init();
    const scoreInterval = setInterval(refreshLiveMatches, 30000);
    const highlightsInterval = setInterval(
      () => loadGlobalHighlights(matchesRef.current),
      180000
    );
    return () => {
      clearInterval(scoreInterval);
      clearInterval(highlightsInterval);
    };
  }, []);

  // Fetch match-specific video highlights whenever selectedMatch changes
  useEffect(() => {
    if (!selectedMatch) {
      setMatchClips([]);
      return;
    }

    let cancelled = false;
    const loadClipsForMatch = async () => {
      setIsLoadingMatchClips(true);
      try {
        const clips = await fetchMatchSpecificHighlights(selectedMatch);
        if (!cancelled) {
          setMatchClips(clips);
        }
      } catch {
        if (!cancelled) setMatchClips([]);
      } finally {
        if (!cancelled) setIsLoadingMatchClips(false);
      }
    };

    loadClipsForMatch();
    return () => {
      cancelled = true;
    };
  }, [selectedMatch?.id]);

  const handlePlayVideoHighlight = (
    clip: VideoHighlight,
    addToMultiView = false
  ) => {
    const isYouTube = clip.videoUrl.includes('youtube.com') || clip.videoUrl.includes('youtu.be');
    const slotData: Omit<ActiveStreamSlot, 'id'> = {
      title: clip.title,
      subtitle: `${clip.league || clip.sport.toUpperCase()}${
        clip.matchTitle ? ` • ${clip.matchTitle}` : ''
      }`,
      url: clip.videoUrl,
      type: isYouTube ? 'youtube' : 'video',
    };

    if (!addToMultiView && activeView === 'highlights') {
      setActiveHighlightSlot({
        ...slotData,
        id: `hl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    launchStreamInPlayer(slotData, addToMultiView);
    setActiveView('dashboard');
  };

  const handleSelectMatch = async (match: LiveMatch, addToMultiView = false) => {
    setSelectedMatch(match);
    setActiveView('dashboard');

    setIsLoadingMatchClips(true);
    try {
      const clips = await fetchMatchSpecificHighlights(match);
      setMatchClips(clips);

      if (clips.length > 0) {
        const topClip = clips[0];
        const isYouTube =
          topClip.videoUrl.includes('youtube.com') ||
          topClip.videoUrl.includes('youtu.be');
        setMatchDetailTab('clips');
        launchStreamInPlayer(
          {
            title: `${match.homeTeam.name} vs ${match.awayTeam.name} — ${topClip.title}`,
            subtitle: `${match.league} • Official YouTube Match Highlight`,
            url: topClip.videoUrl,
            type: isYouTube ? 'youtube' : 'video',
          },
          addToMultiView
        );
        setIsLoadingMatchClips(false);
        return;
      }
    } catch {
      // fallback below
    } finally {
      setIsLoadingMatchClips(false);
    }

    // If no direct clip yet and it's a live football match, default to Score808 Pro 2D Live Pitch Tracker or Server Line 1
    if (match.status === 'LIVE' && match.sport === 'football' && !addToMultiView) {
      setTheaterMode('pitch');
      setMatchDetailTab('events');
      return;
    }

    const primaryStream =
      match.streams.find((s) => s.type !== 'external') || match.streams[0];

    if (!primaryStream) return;

    if (primaryStream.type === 'external') {
      window.open(primaryStream.externalUrl || primaryStream.url, '_blank', 'noopener');
      return;
    }

    launchStreamInPlayer(
      {
        title: primaryStream.isLinearChannel
          ? `${primaryStream.label}`
          : `${match.homeTeam.name} vs ${match.awayTeam.name}`,
        subtitle: primaryStream.isLinearChannel
          ? `24/7 Free Live Sports TV • Selected Match: ${match.homeTeam.name} vs ${match.awayTeam.name}`
          : `${match.league} • ${primaryStream.label}`,
        url: primaryStream.url,
        type: primaryStream.type,
        externalUrl: primaryStream.externalUrl,
      },
      addToMultiView
    );
  };

  const handleSelectMatchStreamSource = (
    match: LiveMatch,
    source: StreamSource,
    addToMultiView = false
  ) => {
    if (source.type === 'external') {
      window.open(source.externalUrl || source.url, '_blank', 'noopener');
      return;
    }

    launchStreamInPlayer(
      {
        title: source.isLinearChannel
          ? source.label
          : `${match.homeTeam.name} vs ${match.awayTeam.name}`,
        subtitle: source.isLinearChannel
          ? `24/7 Free Live TV Network • Following ${match.homeTeam.name} vs ${match.awayTeam.name}`
          : source.label,
        url: source.url,
        type: source.type,
        externalUrl: source.externalUrl,
      },
      addToMultiView
    );
  };

  const handlePlayIptvChannel = (ch: IPTVChannel, addToMultiView = false) => {
    launchStreamInPlayer(
      {
        title: ch.name,
        subtitle: `${ch.group}${ch.country ? ` • ${ch.country}` : ''}`,
        url: ch.url,
      },
      addToMultiView
    );
  };

  const handlePlayPlatformStream = (platform: FreePlatformEntry) => {
    if (!platform.streamUrl) {
      window.open(platform.url, '_blank', 'noopener');
      return;
    }
    launchStreamInPlayer({
      title: platform.name,
      subtitle: platform.badge,
      url: platform.streamUrl,
      type: platform.streamType,
      externalUrl: platform.url,
    });
    setActiveView('dashboard');
  };

  const handleSyncPublicIptv = async () => {
    setIsSyncingIptv(true);
    setIptvSyncBanner(null);
    try {
      const publicChannels = await fetchIptvOrgSportsPlaylist();
      setChannels((prev) => {
        const existingUrls = new Set(prev.map((c) => c.url));
        const uniqueNew = publicChannels.filter((c) => !existingUrls.has(c.url));
        return [...prev, ...uniqueNew];
      });
      setIptvSyncBanner(
        `Synced ${publicChannels.length} public free-to-air sports IPTV channels from iptv-org!`
      );
    } catch (err: any) {
      setIptvSyncBanner(
        `Could not reach iptv-org (${err?.message || 'Network error'}). Built-in channels are active.`
      );
    } finally {
      setIsSyncingIptv(false);
    }
  };

  const handleImportCustomChannels = (imported: IPTVChannel[]) => {
    const updatedCustom = [...imported, ...customChannels];
    setCustomChannels(updatedCustom);
    saveCustomChannels(updatedCustom);
    setChannels((prev) => [...imported, ...prev]);
  };

  const handleClearCustomChannels = () => {
    setCustomChannels([]);
    saveCustomChannels([]);
    setChannels(getInitialChannels());
  };

  const handleQuickUrlSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickCustomUrl.trim()) return;
    const matchLabel = selectedMatch
      ? `${selectedMatch.homeTeam.name} vs ${selectedMatch.awayTeam.name} (Custom Feed)`
      : 'Custom Live Sports Stream';
    launchStreamInPlayer(
      {
        title: matchLabel,
        subtitle: 'User Stream URL',
        url: quickCustomUrl.trim(),
      },
      isMultiViewMode
    );
    setQuickCustomUrl('');
  };

  const liveMatches = useMemo(() => {
    return matches.filter((m) => {
      if (m.status !== 'LIVE') return false;
      if (selectedSport !== 'all' && m.sport !== selectedSport) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const text = `${m.homeTeam.name} ${m.awayTeam.name} ${m.league} ${m.sport}`.toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    });
  }, [matches, selectedSport, searchQuery]);

  const upcomingMatchesCount = useMemo(
    () =>
      matches.filter(
        (m) =>
          m.status === 'UPCOMING' &&
          (selectedSport === 'all' || m.sport === selectedSport)
      ).length,
    [matches, selectedSport]
  );

  const finishedMatchesCount = useMemo(
    () =>
      matches.filter(
        (m) =>
          m.status === 'FT' &&
          (selectedSport === 'all' || m.sport === selectedSport)
      ).length,
    [matches, selectedSport]
  );

  const filteredMatches = useMemo(() => {
    return matches.filter((m) => {
      if (selectedSport !== 'all' && m.sport !== selectedSport) return false;
      if (statusFilter === 'LIVE' && m.status !== 'LIVE') return false;
      if (statusFilter === 'UPCOMING' && m.status !== 'UPCOMING') return false;
      if (statusFilter === 'FT' && m.status !== 'FT') return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const text = `${m.homeTeam.name} ${m.awayTeam.name} ${m.league} ${m.sport}`.toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    });
  }, [matches, selectedSport, statusFilter, searchQuery]);

  const availableYtChannelsForSport = useMemo(() => {
    return OFFICIAL_YOUTUBE_SPORTS_CHANNELS.filter(
      (ch) => selectedSport === 'all' || ch.sport === selectedSport
    );
  }, [selectedSport]);

  useEffect(() => {
    setSelectedYtChannel('all');
  }, [selectedSport]);

  const filteredHighlights = useMemo(() => {
    return allHighlights.filter((h) => {
      if (selectedSport !== 'all' && h.sport !== selectedSport) return false;
      if (
        selectedYtChannel !== 'all' &&
        h.league !== selectedYtChannel
      ) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        if (
          !`${h.title} ${h.description} ${h.league || ''}`
            .toLowerCase()
            .includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [allHighlights, selectedSport, selectedYtChannel, searchQuery]);

  const matchesByLeague = useMemo(() => {
    const grouped: Record<string, LiveMatch[]> = {};
    for (const m of filteredMatches) {
      if (!grouped[m.league]) {
        grouped[m.league] = [];
      }
      grouped[m.league].push(m);
    }
    return grouped;
  }, [filteredMatches]);

  const filteredChannels = useMemo(() => {
    return channels.filter((ch) => {
      if (
        selectedSport !== 'all' &&
        ch.sport !== 'all' &&
        ch.sport !== selectedSport
      ) {
        return false;
      }
      if (channelSearch.trim()) {
        const q = channelSearch.toLowerCase();
        if (!`${ch.name} ${ch.group} ${ch.country || ''}`.toLowerCase().includes(q)) {
          return false;
        }
      }
      return true;
    });
  }, [channels, selectedSport, channelSearch]);

  const liveNowTotalCount = useMemo(
    () => matches.filter((m) => m.status === 'LIVE').length,
    [matches]
  );

  return (
    <div className="min-h-screen sporty-bg text-slate-100 flex flex-col">
      {/* Top Floating Sporty Header */}
      <header className="sticky top-0 z-40 bg-slate-950/90 backdrop-blur-md shadow-sm">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-4">
          {/* Brand */}
          <div
            onClick={() => setActiveView('dashboard')}
            className="flex items-center gap-3 cursor-pointer group"
          >
            <img
              src="/arena-pulse-logo.svg"
              alt="ArenaPulse Logo"
              className="w-10 h-10 rounded-2xl shadow-lg shadow-emerald-500/25 group-hover:scale-105 transition duration-200"
            />
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-black tracking-tight text-white">
                  Arena<span className="text-emerald-400">Pulse</span>
                </h1>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-rose-500/15 text-rose-400">
                  ● {liveNowTotalCount} LIVE
                </span>
              </div>
              <p className="text-[11px] text-slate-400 hidden sm:block">
                Live Match Streams • 2D Pitch Tracker • Real Video Highlights & Free Sports TV
              </p>
            </div>
          </div>

          {/* Exclusive Main Section Navigation Tabs (Clicking one shows ONLY that section) */}
          <nav className="flex items-center gap-1.5 bg-slate-900/90 p-1.5 rounded-2xl overflow-x-auto no-scrollbar">
            <button
              onClick={() => setActiveView('dashboard')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer shrink-0 inline-flex items-center gap-1.5 ${
                activeView === 'dashboard'
                  ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/25'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              Live Arena
            </button>
            <button
              onClick={() => setActiveView('scores')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer shrink-0 inline-flex items-center gap-1.5 ${
                activeView === 'scores'
                  ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/25'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Activity className="w-3.5 h-3.5" />
              Live Scores ({liveNowTotalCount})
            </button>
            <button
              onClick={() => setActiveView('highlights')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer shrink-0 inline-flex items-center gap-1.5 ${
                activeView === 'highlights'
                  ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/25'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Film className="w-3.5 h-3.5" />
              Match Highlights ({allHighlights.length})
            </button>
            <button
              onClick={() => setActiveView('iptv')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer shrink-0 inline-flex items-center gap-1.5 ${
                activeView === 'iptv'
                  ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/25'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Tv className="w-3.5 h-3.5" />
              24/7 Sports TV ({channels.length})
            </button>
            <button
              onClick={() => setActiveView('platforms')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer shrink-0 inline-flex items-center gap-1.5 ${
                activeView === 'platforms'
                  ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/25'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Trophy className="w-3.5 h-3.5" />
              Platforms
            </button>
          </nav>

          {/* Search & Utility Controls */}
          <div className="flex items-center gap-2">
            <div className="relative w-44 sm:w-56">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search team or league..."
                className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-900 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none"
              />
            </div>

            <button
              onClick={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-slate-900 text-slate-300 hover:bg-slate-800 transition cursor-pointer"
              title={
                theme === 'light'
                  ? 'Switch to Dark Mode'
                  : 'Switch to White (Light) Mode'
              }
            >
              {theme === 'light' ? (
                <>
                  <Moon className="w-3.5 h-3.5 text-slate-700" />
                  <span className="hidden sm:inline">Dark</span>
                </>
              ) : (
                <>
                  <Sun className="w-3.5 h-3.5 text-amber-400" />
                  <span className="hidden sm:inline">Light</span>
                </>
              )}
            </button>

            <button
              onClick={() => setIsMultiViewMode((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                isMultiViewMode
                  ? 'bg-amber-500/20 text-amber-300'
                  : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
              }`}
              title="Watch up to 4 live matches simultaneously"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">
                Multi ({streamSlots.length}/4)
              </span>
            </button>

            <button
              onClick={() => setIsPlaylistModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white shadow-md shadow-emerald-600/20 transition cursor-pointer"
            >
              <ListPlus className="w-4 h-4" />
              <span className="hidden sm:inline">+ M3U8</span>
            </button>
          </div>
        </div>

        {/* Clean Borderless Sport Category Filter Bar (Constrained to container, no extended side borders) */}
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 pb-3 flex items-center justify-between gap-4 overflow-x-auto no-scrollbar">
          <div className="flex items-center gap-1.5 shrink-0">
            {SPORT_TABS.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setSelectedSport(tab.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition cursor-pointer shrink-0 ${
                  selectedSport === tab.id
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'bg-slate-800 text-slate-300 hover:text-slate-100 hover:bg-slate-700'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2.5 shrink-0 text-xs text-slate-400">
            {lastUpdated && (
              <span className="text-[11px] text-slate-500">
                Synced {lastUpdated}
              </span>
            )}
            <button
              onClick={async () => {
                const fresh = await refreshLiveMatches();
                loadGlobalHighlights(fresh);
              }}
              disabled={isLoadingMatches}
              className="p-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 transition cursor-pointer"
              title="Refresh Real-Time Scores & Highlights"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isLoadingMatches ? 'animate-spin text-emerald-400' : ''}`}
              />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Container — Renders ONLY the active section! */}
      <main className="flex-1 max-w-[1600px] w-full mx-auto px-4 sm:px-6 py-5">
        {iptvSyncBanner && (
          <div className="mb-5 flex items-center justify-between px-4 py-3 rounded-2xl bg-emerald-500/15 text-xs text-emerald-300">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 shrink-0" />
              <span>{iptvSyncBanner}</span>
            </div>
            <button
              onClick={() => setIptvSyncBanner(null)}
              className="text-emerald-400 hover:underline ml-4 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* VIEW 1: DEDICATED MATCH HIGHLIGHTS SECTION (Official YouTube Sports Channels) */}
        {activeView === 'highlights' && (
          <section className="space-y-5">
            <div className="p-5 rounded-2xl bg-slate-900/90 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <Film className="w-5 h-5 text-emerald-400" />
                    <h2 className="text-lg font-extrabold text-white">
                      Official YouTube Sports Highlights ({filteredHighlights.length})
                    </h2>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">
                    Real match highlights streamed directly from verified official YouTube channels (CBS Sports Golazo, Sky Sports Premier League, LALIGA, Serie A, Bundesliga, NBA, FIBA, ATP Tour, Formula 1, UFC, and Esports).
                    <span className="ml-2 font-semibold text-emerald-400">
                      Auto-updates every 3m{highlightsUpdatedAt ? ` • Updated ${highlightsUpdatedAt}` : ''}
                    </span>
                  </p>
                </div>
                <button
                  onClick={() => loadGlobalHighlights(matches)}
                  disabled={isLoadingHighlights}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white transition cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${isLoadingHighlights ? 'animate-spin' : ''}`}
                  />
                  Refresh YouTube Feeds
                </button>
              </div>

              {/* Official YouTube Channel Pills Filtered by Selected Sport */}
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-1">
                <button
                  onClick={() => setSelectedYtChannel('all')}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold transition cursor-pointer shrink-0 ${
                    selectedYtChannel === 'all'
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  All Official Channels ({availableYtChannelsForSport.length})
                </button>
                {availableYtChannelsForSport.map((ch) => (
                  <button
                    key={ch.id}
                    onClick={() => setSelectedYtChannel(ch.name)}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold transition cursor-pointer shrink-0 ${
                      selectedYtChannel === ch.name
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    ▶ {ch.name}
                  </button>
                ))}
              </div>
            </div>

            {activeHighlightSlot && (
              <div className="w-full">
                <UniversalPlayer
                  slot={activeHighlightSlot}
                  onClose={() => setActiveHighlightSlot(null)}
                />
              </div>
            )}

            {isLoadingHighlights && filteredHighlights.length === 0 ? (
              <div className="p-12 text-center text-xs text-slate-400">
                Loading official HD match highlights...
              </div>
            ) : filteredHighlights.length === 0 ? (
              <div className="p-12 rounded-2xl bg-slate-900/90 text-center space-y-3">
                <p className="text-sm font-semibold text-slate-200">
                  No video highlights found for this sport filter.
                </p>
                <button
                  onClick={() => setSelectedSport('all')}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 text-white cursor-pointer"
                >
                  Show All Sports Highlights
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                {filteredHighlights.map((clip) => (
                  <div
                    key={clip.id}
                    className="rounded-2xl bg-slate-900/90 overflow-hidden flex flex-col justify-between transition hover:-translate-y-0.5 group"
                  >
                    <div>
                      <div
                        onClick={() => handlePlayVideoHighlight(clip, false)}
                        className="relative aspect-video bg-slate-950 overflow-hidden cursor-pointer"
                      >
                        <img
                          src={clip.thumbnail}
                          alt={clip.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                        />
                        <div className="absolute inset-0 bg-black/30 group-hover:bg-black/15 transition flex items-center justify-center">
                          <div className="w-11 h-11 rounded-full bg-emerald-600 text-white flex items-center justify-center shadow-lg">
                            <Play className="w-5 h-5 fill-current ml-0.5" />
                          </div>
                        </div>
                        {clip.matchTitle ? (
                          <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-rose-600 text-white shadow-md">
                            ⚡ {clip.matchTitle}
                          </span>
                        ) : (
                          clip.league && (
                            <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-slate-950/85 text-emerald-400">
                              {clip.league}
                            </span>
                          )
                        )}
                        {clip.displayDuration && (
                          <span
                            className={`absolute bottom-2 right-2 px-2 py-0.5 rounded-md text-[10px] font-mono font-bold ${
                              clip.displayDuration.includes('LIVE')
                                ? 'bg-rose-600 text-white'
                                : 'bg-black/80 text-white'
                            }`}
                          >
                            {clip.displayDuration}
                          </span>
                        )}
                      </div>

                      <div className="p-4">
                        <h3 className="text-sm font-bold text-slate-100 line-clamp-2 group-hover:text-emerald-400 transition">
                          {clip.title}
                        </h3>
                        <p className="text-xs text-slate-400 line-clamp-2 mt-1">
                          {clip.description}
                        </p>
                      </div>
                    </div>

                    <div className="px-4 pb-4 pt-1 flex items-center gap-2">
                      <button
                        onClick={() => handlePlayVideoHighlight(clip, false)}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white transition cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        Watch Highlight
                      </button>
                      <button
                        onClick={() => handlePlayVideoHighlight(clip, true)}
                        className="py-2 px-3 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-200 transition cursor-pointer"
                        title="Add Highlight to Multi-View"
                      >
                        +Grid
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* VIEW 2: DEDICATED LIVE SCORES & MATCH CENTER SECTION */}
        {activeView === 'scores' && (
          <section className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 p-5 rounded-2xl bg-slate-900/90">
              <div>
                <div className="flex items-center gap-2">
                  <Activity className="w-5 h-5 text-emerald-400" />
                  <h2 className="text-lg font-extrabold text-white">
                    ArenaPulse Live Scoreboard & Match Center
                  </h2>
                </div>
                <p className="text-xs text-slate-400 mt-1">
                  Real-time in-play scores, goal scorers, yellow/red cards, and one-click match streams.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {(
                  [
                    { id: 'LIVE', label: `● LIVE NOW (${liveMatches.length})` },
                    { id: 'UPCOMING', label: `Upcoming (${upcomingMatchesCount})` },
                    { id: 'FT', label: `Finished (${finishedMatchesCount})` },
                    { id: 'ALL', label: `All Matches (${matches.length})` },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setStatusFilter(tab.id)}
                    className={`px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                      statusFilter === tab.id
                        ? tab.id === 'LIVE'
                          ? 'bg-rose-600 text-white shadow-md shadow-rose-600/20'
                          : 'bg-emerald-600 text-white'
                        : 'bg-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {Object.keys(matchesByLeague).length === 0 ? (
              <div className="p-12 rounded-2xl bg-slate-900/90 text-center space-y-3">
                <p className="text-sm font-semibold text-slate-200">
                  No matches found for filter: {statusFilter}
                </p>
                <div className="flex items-center justify-center gap-2 pt-2">
                  <button
                    onClick={() => setStatusFilter('ALL')}
                    className="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer"
                  >
                    Show All Today’s Matches ({matches.length})
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-5">
                {Object.entries(matchesByLeague).map(([leagueName, leagueMatches]) => (
                  <div
                    key={leagueName}
                    className="rounded-2xl bg-slate-900/90 overflow-hidden p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between px-2">
                      <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-400">
                        {leagueName}
                      </span>
                      <span className="text-[11px] font-semibold text-slate-400">
                        {leagueMatches.length}{' '}
                        {leagueMatches.length === 1 ? 'Match' : 'Matches'}
                      </span>
                    </div>

                    <div className="space-y-2.5">
                      {leagueMatches.map((m) => (
                        <div
                          key={m.id}
                          className="p-4 rounded-xl bg-slate-950/70 hover:bg-slate-950 transition space-y-2.5"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-4">
                            <div className="w-32 shrink-0">
                              <span
                                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold ${
                                  m.status === 'LIVE'
                                    ? 'bg-rose-500/20 text-rose-400'
                                    : m.status === 'FT'
                                    ? 'bg-slate-800 text-slate-400'
                                    : 'bg-amber-500/15 text-amber-300'
                                }`}
                              >
                                {m.status === 'LIVE' && (
                                  <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-ping" />
                                )}
                                {m.statusDetail}
                              </span>
                              {m.venue && (
                                <p className="text-[10px] text-slate-500 truncate mt-1 flex items-center gap-1">
                                  <MapPin className="w-3 h-3 shrink-0" />
                                  {m.venue}
                                </p>
                              )}
                            </div>

                            <div className="flex-1 min-w-[240px] grid grid-cols-1 sm:grid-cols-2 gap-3">
                              <div className="flex items-center justify-between bg-slate-900/90 px-4 py-2.5 rounded-xl">
                                <div className="flex items-center gap-2.5 truncate">
                                  {m.homeTeam.logo ? (
                                    <img
                                      src={m.homeTeam.logo}
                                      alt={m.homeTeam.shortName}
                                      className="w-5 h-5 object-contain"
                                    />
                                  ) : (
                                    <span className="w-5 h-5 rounded-full bg-slate-800 text-[10px] flex items-center justify-center font-bold">
                                      {m.homeTeam.shortName.slice(0, 2)}
                                    </span>
                                  )}
                                  <span className="text-sm font-bold text-white truncate">
                                    {m.homeTeam.name}
                                  </span>
                                </div>
                                <span
                                  className={`font-mono text-base font-extrabold pl-2 ${
                                    m.status === 'LIVE'
                                      ? 'text-rose-400'
                                      : 'text-emerald-400'
                                  }`}
                                >
                                  {m.homeTeam.score}
                                </span>
                              </div>

                              <div className="flex items-center justify-between bg-slate-900/90 px-4 py-2.5 rounded-xl">
                                <div className="flex items-center gap-2.5 truncate">
                                  {m.awayTeam.logo ? (
                                    <img
                                      src={m.awayTeam.logo}
                                      alt={m.awayTeam.shortName}
                                      className="w-5 h-5 object-contain"
                                    />
                                  ) : (
                                    <span className="w-5 h-5 rounded-full bg-slate-800 text-[10px] flex items-center justify-center font-bold">
                                      {m.awayTeam.shortName.slice(0, 2)}
                                    </span>
                                  )}
                                  <span className="text-sm font-bold text-white truncate">
                                    {m.awayTeam.name}
                                  </span>
                                </div>
                                <span
                                  className={`font-mono text-base font-extrabold pl-2 ${
                                    m.status === 'LIVE'
                                      ? 'text-rose-400'
                                      : 'text-emerald-400'
                                  }`}
                                >
                                  {m.awayTeam.score}
                                </span>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                onClick={() => handleSelectMatch(m, false)}
                                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white transition cursor-pointer"
                              >
                                <Play className="w-3.5 h-3.5 fill-current" />
                                Watch Live
                              </button>
                            </div>
                          </div>

                          {m.keyEvents && m.keyEvents.length > 0 && (
                            <div className="flex flex-wrap items-center gap-2 pl-0 sm:pl-36 text-[11px]">
                              {m.keyEvents
                                .filter((ev) => ev.isScoring || ev.type === 'card')
                                .map((ev) => (
                                  <span
                                    key={ev.id}
                                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg ${
                                      ev.isScoring
                                        ? 'bg-emerald-500/15 text-emerald-400 font-bold'
                                        : 'bg-amber-500/15 text-amber-300'
                                    }`}
                                  >
                                    <span>
                                      {ev.isScoring ? '⚽' : '🟨'} {ev.clock}
                                    </span>
                                    <span>{ev.playerName || ev.typeText}</span>
                                  </span>
                                ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* VIEW 3: DEDICATED FREE PLATFORMS DIRECTORY */}
        {activeView === 'platforms' && (
          <WhereToWatchDirectory
            selectedSport={selectedSport}
            onPlayPlatformStream={handlePlayPlatformStream}
            onSyncPublicIptv={handleSyncPublicIptv}
            isSyncingIptv={isSyncingIptv}
          />
        )}

        {/* VIEW 4: DEDICATED 24/7 SPORTS TV (IPTV) SECTION */}
        {activeView === 'iptv' && (
          <section className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4 p-5 rounded-2xl bg-slate-900/90">
              <div>
                <h2 className="text-lg font-extrabold text-white flex items-center gap-2">
                  <Tv className="w-5 h-5 text-emerald-400" />
                  24/7 Free-to-Air Sports IPTV Channels ({filteredChannels.length})
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Click any channel to play immediately in the built-in HLS player or add to Multi-View
                </p>
              </div>
              <div className="flex items-center gap-2.5">
                <input
                  type="text"
                  value={channelSearch}
                  onChange={(e) => setChannelSearch(e.target.value)}
                  placeholder="Filter channels by name or country..."
                  className="px-3.5 py-2 rounded-xl bg-slate-950 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none"
                />
                <button
                  onClick={handleSyncPublicIptv}
                  disabled={isSyncingIptv}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white transition cursor-pointer disabled:opacity-50"
                >
                  {isSyncingIptv ? 'Syncing iptv-org...' : '+ Sync 150+ Sports Channels'}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {filteredChannels.map((ch) => (
                <div
                  key={ch.id}
                  className="p-4 rounded-2xl bg-slate-900/90 transition flex flex-col justify-between gap-3 hover:-translate-y-0.5"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-slate-800 text-emerald-400">
                        {ch.group}
                      </span>
                      {ch.country && (
                        <span className="text-[11px] text-slate-400">{ch.country}</span>
                      )}
                    </div>
                    <h4 className="text-sm font-bold text-slate-100 truncate mt-1">
                      {ch.name}
                    </h4>
                  </div>

                  <div className="flex items-center gap-2 pt-2">
                    <button
                      onClick={() => {
                        handlePlayIptvChannel(ch, false);
                        setActiveView('dashboard');
                      }}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white transition cursor-pointer"
                    >
                      <Play className="w-3 h-3 fill-current" />
                      Watch Channel
                    </button>
                    <button
                      onClick={() => {
                        handlePlayIptvChannel(ch, true);
                        setActiveView('dashboard');
                      }}
                      className="px-3 py-2 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-200 transition cursor-pointer"
                      title="Add to Multi-View Grid"
                    >
                      +Grid
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* VIEW 5: SCORE808 PRO LIVE ARENA DASHBOARD (Clean, Focused 2-Column Theater + Match List) */}
        {activeView === 'dashboard' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left / Center Column: Score808 Server Bar, Video / 2D Pitch Theater & Exclusive Sub-Tab Panel (8 cols) */}
            <div className="lg:col-span-8 space-y-4">
              {/* Score808-Style Server Line & Mode Switcher Bar Above Player */}
              {selectedMatch && (
                <div className="p-3 rounded-2xl bg-slate-900/90 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                    <button
                      onClick={() => setTheaterMode('pitch')}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer shrink-0 inline-flex items-center gap-1.5 ${
                        theaterMode === 'pitch'
                          ? 'bg-emerald-600 text-white shadow-sm'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      <Zap className="w-3.5 h-3.5" />
                      2D Live Pitch Tracker
                    </button>

                    {matchClips.slice(0, 2).map((clip, idx) => (
                      <button
                        key={clip.id}
                        onClick={() => handlePlayVideoHighlight(clip, false)}
                        className="px-3 py-1.5 rounded-xl text-xs font-bold bg-rose-500/15 text-rose-400 hover:bg-rose-500/25 transition cursor-pointer shrink-0 inline-flex items-center gap-1.5"
                      >
                        <Video className="w-3.5 h-3.5" />
                        Match Clip {idx + 1} (HD)
                      </button>
                    ))}

                    {selectedMatch.streams
                      .filter((s) => s.type !== 'external')
                      .slice(0, 3)
                      .map((srv, idx) => (
                        <button
                          key={srv.id}
                          onClick={() =>
                            handleSelectMatchStreamSource(selectedMatch, srv, false)
                          }
                          className="px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-300 transition cursor-pointer shrink-0 inline-flex items-center gap-1.5"
                        >
                          <Play className="w-3 h-3 text-emerald-400 fill-current" />
                          TV Line {idx + 1}
                        </button>
                      ))}
                  </div>

                  <button
                    onClick={() => setTheaterMode((m) => (m === 'pitch' ? 'stream' : 'pitch'))}
                    className="text-xs font-bold text-emerald-400 hover:underline px-2 cursor-pointer shrink-0"
                  >
                    {theaterMode === 'pitch' ? 'Switch to Video Stream →' : 'Open 2D Pitch →'}
                  </button>
                </div>
              )}

              {/* Theater Surface: 2D Animated Pitch Tracker OR Universal Stream Player */}
              {theaterMode === 'pitch' && selectedMatch ? (
                <LivePitchTracker match={selectedMatch} />
              ) : (
                <div
                  className={
                    streamSlots.length > 1
                      ? 'grid grid-cols-1 md:grid-cols-2 gap-4'
                      : 'block'
                  }
                >
                  {streamSlots.map((slot) => (
                    <UniversalPlayer
                      key={slot.id}
                      slot={slot}
                      isMultiView={streamSlots.length > 1}
                      onClose={
                        streamSlots.length > 1
                          ? () =>
                              setStreamSlots((prev) =>
                                prev.filter((s) => s.id !== slot.id)
                              )
                          : undefined
                      }
                    />
                  ))}
                </div>
              )}

              {/* Selected Match Scoreboard & Exclusive Sub-Tab Content Box */}
              {selectedMatch && (
                <div className="p-5 rounded-2xl bg-slate-900/90 space-y-5">
                  {/* Match Score Banner */}
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-emerald-400 font-bold">
                        <span>{selectedMatch.league}</span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold ${
                            selectedMatch.status === 'LIVE'
                              ? 'bg-rose-500/20 text-rose-400'
                              : 'bg-slate-800 text-slate-300'
                          }`}
                        >
                          {selectedMatch.status === 'LIVE'
                            ? `● LIVE • ${selectedMatch.statusDetail}`
                            : selectedMatch.statusDetail}
                        </span>
                        {selectedMatch.officialBroadcasters &&
                          selectedMatch.officialBroadcasters.length > 0 && (
                            <span className="px-2 py-0.5 rounded-lg bg-slate-800 text-slate-300 text-[10px]">
                              TV: {selectedMatch.officialBroadcasters.join(', ')}
                            </span>
                          )}
                      </div>

                      <div className="flex flex-wrap items-center gap-3 mt-2.5">
                        <div className="flex items-center gap-2">
                          {selectedMatch.homeTeam.logo && (
                            <img
                              src={selectedMatch.homeTeam.logo}
                              alt={selectedMatch.homeTeam.shortName}
                              className="w-7 h-7 object-contain"
                            />
                          )}
                          <span className="text-lg sm:text-xl font-extrabold text-white">
                            {selectedMatch.homeTeam.name}
                          </span>
                        </div>

                        <span className="text-emerald-400 font-mono text-lg sm:text-xl font-black px-3.5 py-1 rounded-xl bg-slate-950">
                          {selectedMatch.homeTeam.score ?? '-'} :{' '}
                          {selectedMatch.awayTeam.score ?? '-'}
                        </span>

                        <div className="flex items-center gap-2">
                          {selectedMatch.awayTeam.logo && (
                            <img
                              src={selectedMatch.awayTeam.logo}
                              alt={selectedMatch.awayTeam.shortName}
                              className="w-7 h-7 object-contain"
                            />
                          )}
                          <span className="text-lg sm:text-xl font-extrabold text-white">
                            {selectedMatch.awayTeam.name}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Exclusive Match Detail Sub-Tabs (Only active tab shows below!) */}
                    <div className="flex items-center gap-1.5 bg-slate-950 p-1.5 rounded-xl overflow-x-auto no-scrollbar">
                      <button
                        onClick={() => setMatchDetailTab('clips')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer shrink-0 ${
                          matchDetailTab === 'clips'
                            ? 'bg-emerald-600 text-white'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        🎬 Highlights ({matchClips.length})
                      </button>
                      <button
                        onClick={() => setMatchDetailTab('events')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer shrink-0 ${
                          matchDetailTab === 'events'
                            ? 'bg-emerald-600 text-white'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        ⚽ Scorers & Timeline ({selectedMatch.keyEvents?.length || 0})
                      </button>
                      <button
                        onClick={() => setMatchDetailTab('stats')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer shrink-0 ${
                          matchDetailTab === 'stats'
                            ? 'bg-emerald-600 text-white'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        📊 Live Stats
                      </button>
                      <button
                        onClick={() => setMatchDetailTab('servers')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer shrink-0 ${
                          matchDetailTab === 'servers'
                            ? 'bg-emerald-600 text-white'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        📡 Stream Lines
                      </button>
                    </div>
                  </div>

                  {/* SUB-TAB 1: MATCH VIDEO HIGHLIGHTS & GOAL CLIPS */}
                  {matchDetailTab === 'clips' && (
                    <div className="space-y-3">
                      {isLoadingMatchClips ? (
                        <div className="p-6 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
                          <RefreshCw className="w-4 h-4 animate-spin text-emerald-400" />
                          Finding official HD match clips for {selectedMatch.homeTeam.name} vs{' '}
                          {selectedMatch.awayTeam.name}...
                        </div>
                      ) : matchClips.length > 0 ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                          {matchClips.map((clip) => (
                            <button
                              key={clip.id}
                              onClick={() => handlePlayVideoHighlight(clip, false)}
                              className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-950/80 hover:bg-emerald-500/15 text-left transition cursor-pointer group"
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
                                <p className="text-xs font-bold text-slate-100 line-clamp-2 group-hover:text-emerald-400">
                                  {clip.title}
                                </p>
                                <span className="text-[10px] text-emerald-400 font-bold mt-0.5 inline-block">
                                  ▶ Play Clip ({clip.displayDuration || 'HD'})
                                </span>
                              </div>
                            </button>
                          ))}
                        </div>
                      ) : (
                        <div className="p-5 rounded-xl bg-slate-950/60 text-xs text-slate-400 flex flex-wrap items-center justify-between gap-3">
                          <span>
                            No direct clip uploaded yet for this match. Switch to 2D Live Pitch Tracker or open all highlights.
                          </span>
                          <button
                            onClick={() => setActiveView('highlights')}
                            className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-bold cursor-pointer"
                          >
                            Browse All {allHighlights.length} Match Highlights
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {/* SUB-TAB 2: LIVE MATCH EVENTS & GOAL SCORERS */}
                  {matchDetailTab === 'events' && (
                    <div className="p-4 rounded-xl bg-slate-950/70 space-y-2">
                      {selectedMatch.keyEvents && selectedMatch.keyEvents.length > 0 ? (
                        selectedMatch.keyEvents.map((ev) => (
                          <div
                            key={ev.id}
                            className="flex items-center justify-between text-xs py-2 px-3 rounded-lg bg-slate-900/80"
                          >
                            <div className="flex items-center gap-2.5">
                              <span className="font-mono font-extrabold text-emerald-400 w-10">
                                {ev.clock}
                              </span>
                              <span>
                                {ev.isScoring ? '⚽' : ev.type === 'card' ? '🟨' : '•'}
                              </span>
                              <span className="font-bold text-slate-100">
                                {ev.playerName || ev.typeText}
                              </span>
                            </div>
                            <span className="text-[11px] font-semibold text-slate-400">
                              {ev.typeText} (
                              {ev.teamSide === 'home'
                                ? selectedMatch.homeTeam.shortName
                                : selectedMatch.awayTeam.shortName}
                              )
                            </span>
                          </div>
                        ))
                      ) : (
                        <p className="text-xs text-slate-400 text-center py-4">
                          No goals or card events recorded yet for this match.
                        </p>
                      )}
                    </div>
                  )}

                  {/* SUB-TAB 3: REAL-TIME TEAM STATS */}
                  {matchDetailTab === 'stats' && (
                    <div className="p-4 rounded-xl bg-slate-950/70 space-y-3">
                      {selectedMatch.homeTeam.stats &&
                      selectedMatch.homeTeam.stats.length > 0 ? (
                        selectedMatch.homeTeam.stats.map((st) => {
                          const awayStat = selectedMatch.awayTeam.stats?.find(
                            (a) => a.name === st.name
                          );
                          const homeNum = parseFloat(st.value) || 0;
                          const awayNum = parseFloat(awayStat?.value || '0') || 0;
                          const total = homeNum + awayNum || 1;
                          const homePct = Math.round((homeNum / total) * 100);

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
                                  {awayStat?.value ?? '-'}
                                </span>
                              </div>
                              <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden flex">
                                <div
                                  className="bg-emerald-500 h-full transition-all"
                                  style={{ width: `${homePct}%` }}
                                />
                                <div
                                  className="bg-sky-500 h-full transition-all"
                                  style={{ width: `${100 - homePct}%` }}
                                />
                              </div>
                            </div>
                          );
                        })
                      ) : (
                        <p className="text-xs text-slate-400 text-center py-4">
                          Team statistics will appear once the match is underway.
                        </p>
                      )}
                    </div>
                  )}

                  {/* SUB-TAB 4: STREAM LINES & CUSTOM URL INPUT */}
                  {matchDetailTab === 'servers' && (
                    <div className="space-y-4">
                      <div className="flex flex-wrap gap-2">
                        {selectedMatch.streams.map((source) => (
                          <button
                            key={source.id}
                            onClick={() =>
                              handleSelectMatchStreamSource(selectedMatch, source, false)
                            }
                            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-950 hover:bg-emerald-500/15 text-slate-200 hover:text-emerald-300 transition cursor-pointer"
                          >
                            {source.type === 'external' ? (
                              <ExternalLink className="w-3.5 h-3.5 text-sky-400" />
                            ) : (
                              <Play className="w-3.5 h-3.5 text-emerald-400 fill-current" />
                            )}
                            <span>{source.label}</span>
                            {source.badge && (
                              <span className="px-2 py-0.5 rounded-md text-[10px] bg-slate-800 text-slate-300">
                                {source.badge}
                              </span>
                            )}
                          </button>
                        ))}
                      </div>

                      <form
                        onSubmit={handleQuickUrlSubmit}
                        className="flex flex-wrap sm:flex-nowrap items-center gap-2"
                      >
                        <input
                          type="text"
                          value={quickCustomUrl}
                          onChange={(e) => setQuickCustomUrl(e.target.value)}
                          placeholder="Paste custom .m3u8, YouTube Live, Twitch, or Embed link..."
                          className="flex-1 min-w-[220px] px-3.5 py-2.5 rounded-xl bg-slate-950 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none"
                        />
                        <button
                          type="submit"
                          className="px-4 py-2.5 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white transition cursor-pointer shrink-0"
                        >
                          Play Stream URL
                        </button>
                      </form>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Right Column: Score808 Live Match List Sidebar (4 cols) */}
            <div className="lg:col-span-4">
              <div className="rounded-2xl bg-slate-900/90 overflow-hidden flex flex-col max-h-[760px]">
                <div className="p-4 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Flame className="w-4 h-4 text-rose-500" />
                    <h3 className="text-sm font-extrabold text-white">
                      {statusFilter === 'LIVE'
                        ? `Live Matches (${filteredMatches.length})`
                        : statusFilter === 'UPCOMING'
                        ? `Upcoming (${filteredMatches.length})`
                        : statusFilter === 'FT'
                        ? `Finished (${filteredMatches.length})`
                        : `All Matches (${filteredMatches.length})`}
                    </h3>
                  </div>

                  <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-xl text-[11px]">
                    {(['LIVE', 'UPCOMING', 'FT', 'ALL'] as const).map((st) => (
                      <button
                        key={st}
                        onClick={() => setStatusFilter(st)}
                        className={`px-2.5 py-1 rounded-lg font-bold transition cursor-pointer ${
                          statusFilter === st
                            ? st === 'LIVE'
                              ? 'bg-rose-600 text-white'
                              : 'bg-emerald-600 text-white'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="overflow-y-auto px-3 pb-3 space-y-2">
                  {isLoadingMatches && matches.length === 0 ? (
                    <div className="p-8 text-center text-xs text-slate-400">
                      Loading real-time matches...
                    </div>
                  ) : filteredMatches.length === 0 ? (
                    <div className="p-8 text-center space-y-3">
                      <p className="text-xs text-slate-400">
                        {statusFilter === 'LIVE'
                          ? 'No matches are live right now for this sport.'
                          : 'No matches found matching your filter.'}
                      </p>
                      {statusFilter === 'LIVE' && (
                        <div className="flex flex-wrap items-center justify-center gap-2">
                          <button
                            onClick={() => setStatusFilter('UPCOMING')}
                            className="px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                          >
                            Upcoming ({upcomingMatchesCount})
                          </button>
                          <button
                            onClick={() => setStatusFilter('ALL')}
                            className="px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-600 text-white cursor-pointer"
                          >
                            Show All Today
                          </button>
                        </div>
                      )}
                    </div>
                  ) : (
                    filteredMatches.map((match) => {
                      const isSelected = selectedMatch?.id === match.id;
                      return (
                        <div
                          key={match.id}
                          onClick={() => handleSelectMatch(match, false)}
                          className={`p-3.5 rounded-2xl transition cursor-pointer ${
                            isSelected
                              ? 'bg-emerald-500/15 ring-2 ring-emerald-500/50'
                              : 'bg-slate-950/70 hover:bg-slate-950'
                          }`}
                        >
                          <div className="flex items-center justify-between text-[11px] text-slate-400 mb-2">
                            <span className="font-bold truncate max-w-[190px]">
                              {match.league}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-full font-extrabold text-[10px] ${
                                match.status === 'LIVE'
                                  ? 'bg-rose-500/20 text-rose-400'
                                  : match.status === 'FT'
                                  ? 'bg-slate-800 text-slate-400'
                                  : 'bg-amber-500/15 text-amber-300'
                              }`}
                            >
                              {match.status === 'LIVE'
                                ? `● ${match.statusDetail}`
                                : match.statusDetail}
                            </span>
                          </div>

                          <div className="space-y-1.5 mb-2.5">
                            <div className="flex items-center justify-between text-xs font-bold text-slate-100">
                              <div className="flex items-center gap-2 truncate">
                                {match.homeTeam.logo ? (
                                  <img
                                    src={match.homeTeam.logo}
                                    alt={match.homeTeam.shortName}
                                    className="w-4 h-4 object-contain"
                                  />
                                ) : (
                                  <span className="w-4 h-4 rounded-full bg-slate-800 text-[9px] flex items-center justify-center">
                                    {match.homeTeam.shortName.slice(0, 2)}
                                  </span>
                                )}
                                <span className="truncate">{match.homeTeam.name}</span>
                              </div>
                              <span
                                className={`font-mono text-sm font-extrabold ${
                                  match.status === 'LIVE'
                                    ? 'text-rose-400'
                                    : 'text-emerald-400'
                                }`}
                              >
                                {match.homeTeam.score ?? '-'}
                              </span>
                            </div>

                            <div className="flex items-center justify-between text-xs font-bold text-slate-100">
                              <div className="flex items-center gap-2 truncate">
                                {match.awayTeam.logo ? (
                                  <img
                                    src={match.awayTeam.logo}
                                    alt={match.awayTeam.shortName}
                                    className="w-4 h-4 object-contain"
                                  />
                                ) : (
                                  <span className="w-4 h-4 rounded-full bg-slate-800 text-[9px] flex items-center justify-center">
                                    {match.awayTeam.shortName.slice(0, 2)}
                                  </span>
                                )}
                                <span className="truncate">{match.awayTeam.name}</span>
                              </div>
                              <span
                                className={`font-mono text-sm font-extrabold ${
                                  match.status === 'LIVE'
                                    ? 'text-rose-400'
                                    : 'text-emerald-400'
                                }`}
                              >
                                {match.awayTeam.score ?? '-'}
                              </span>
                            </div>
                          </div>

                          {match.keyEvents &&
                            match.keyEvents.some((e) => e.isScoring) && (
                              <div className="mb-2.5 flex flex-wrap gap-1 text-[10px] text-emerald-400 font-semibold">
                                {match.keyEvents
                                  .filter((e) => e.isScoring)
                                  .map((e) => (
                                    <span
                                      key={e.id}
                                      className="px-2 py-0.5 rounded-md bg-emerald-500/10"
                                    >
                                      ⚽ {e.clock} {e.playerName}
                                    </span>
                                  ))}
                              </div>
                            )}

                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleSelectMatch(match, false);
                              }}
                              className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white transition cursor-pointer"
                            >
                              <Play className="w-3 h-3 fill-current" />
                              Watch Match
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedMatch(match);
                                setTheaterMode('pitch');
                              }}
                              className="py-1.5 px-2.5 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-emerald-400 transition cursor-pointer"
                              title="Open 2D Live Pitch Tracker"
                            >
                              2D Pitch
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Custom Stream URL & M3U Playlist Import Modal */}
      <PlaylistModal
        isOpen={isPlaylistModalOpen}
        onClose={() => setIsPlaylistModalOpen(false)}
        onPlayCustomUrl={(url, title) =>
          launchStreamInPlayer({ title, subtitle: 'Custom Stream', url }, isMultiViewMode)
        }
        onImportChannels={handleImportCustomChannels}
        customChannels={customChannels}
        onClearCustomChannels={handleClearCustomChannels}
      />
    </div>
  );
}
