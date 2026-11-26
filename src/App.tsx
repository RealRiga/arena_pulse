import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Calendar,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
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
  Star,
  Sun,
  Trophy,
  Tv,
  Video,
  X,
  Zap,
} from 'lucide-react';
import {
  FreePlatformEntry,
  IPTVChannel,
  LiveMatch,
  MatchSummaryDetails,
  SportCategory,
  StreamSource,
  VideoHighlight,
} from './types';
import {
  HIGHLIGHT_LEAGUES,
  LeagueCatalogItem,
  SPORT_LEAGUES,
  fetchAllLiveMatches,
  fetchAllVideoHighlights,
  fetchLeagueYouTubeHighlights,
  fetchLiveMatchYouTubeStreams,
  fetchMatchSpecificHighlights,
  fetchMatchSummary,
  fetchMatchesForLeague,
  fetchMatchesForLocalDate,
  toInputDateValue,
} from './services/sportsApi';
import {
  fetchIptvOrgSportsPlaylist,
  getInitialChannels,
  loadSavedCustomChannels,
  saveCustomChannels,
} from './services/iptvService';
import { ArenaLoader } from './components/ArenaLoader';
import { ActiveStreamSlot, UniversalPlayer } from './components/UniversalPlayer';
import { LivePitchTracker } from './components/LivePitchTracker';
import { MatchLiveChat } from './components/MatchLiveChat';
import {
  MatchDetailPanel,
  PredictAndH2HSection,
  ScoreDetailTab,
  StandardMatchTimeline,
} from './components/MatchDetailPanel';
import { PlaylistModal } from './components/PlaylistModal';
import { WhereToWatchDirectory } from './components/WhereToWatchDirectory';

const SPORT_TABS: { id: SportCategory; label: string }[] = [
  { id: 'football', label: '⚽ Football' },
  { id: 'basketball', label: '🏀 Basketball' },
  { id: 'tennis', label: '🎾 Tennis' },
  { id: 'motorsport', label: '🏎️ Motorsport' },
  { id: 'combat', label: '🥊 MMA / UFC' },
  { id: 'esports', label: '🎮 Esports' },
  { id: 'all', label: '🌐 All Sports' },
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

  const [selectedSport, setSelectedSport] = useState<SportCategory>('football');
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
    'events' | 'lineups' | 'stats' | 'predict' | 'chat' | 'clips' | 'servers'
  >('events');
  const [scoreDetailTab, setScoreDetailTab] = useState<ScoreDetailTab>('events');
  const [timelineFilter, setTimelineFilter] = useState<
    'all' | 'goals' | 'subs' | 'cards' | 'fouls'
  >('all');
  const [matchSummary, setMatchSummary] = useState<MatchSummaryDetails | null>(null);
  const [isLoadingSummary, setIsLoadingSummary] = useState(false);

  const [matches, setMatches] = useState<LiveMatch[]>([]);
  const [selectedMatch, setSelectedMatch] = useState<LiveMatch | null>(null);
  const [isLoadingMatches, setIsLoadingMatches] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<string>('');
  const hasInitializedStreamRef = useRef(false);
  const matchesRef = useRef<LiveMatch[]>([]);
  const finishedMatchIdsRef = useRef<Set<string>>(new Set());

  // Live Scores view selectors (date, section, league, favorites)
  const todayDateStr = toInputDateValue(new Date());
  const [selectedScoreDate, setSelectedScoreDate] = useState<string>(todayDateStr);
  const [scoreDateMatches, setScoreDateMatches] = useState<LiveMatch[]>([]);
  const [isLoadingScoreDate, setIsLoadingScoreDate] = useState<boolean>(false);
  const [scoreSection, setScoreSection] = useState<
    'ALL' | 'LIVE' | 'FT' | 'UPCOMING' | 'FAVORITES'
  >('ALL');
  const [selectedScoreLeague, setSelectedScoreLeague] = useState<string>('all');
  const [selectedArenaLeague, setSelectedArenaLeague] = useState<string>('all');
  const [isLeaguePickerOpen, setIsLeaguePickerOpen] = useState(false);
  const [leagueSearchQuery, setLeagueSearchQuery] = useState('');
  const [isMobileScoreDetailOpen, setIsMobileScoreDetailOpen] = useState(false);
  const [leagueFixtureMatches, setLeagueFixtureMatches] = useState<LiveMatch[]>([]);
  const [isLoadingLeagueFixtures, setIsLoadingLeagueFixtures] = useState(false);
  const leagueMatchesCacheRef = useRef<Record<string, LiveMatch[]>>({});

  const [favoriteMatchIds, setFavoriteMatchIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('arenapulse_favorite_matches');
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore storage errors
    }
    return [];
  });
  const dateMatchesCacheRef = useRef<Record<string, LiveMatch[]>>({});

  const toggleFavoriteMatch = (matchId: string) => {
    setFavoriteMatchIds((prev) => {
      const next = prev.includes(matchId)
        ? prev.filter((id) => id !== matchId)
        : [...prev, matchId];
      try {
        localStorage.setItem('arenapulse_favorite_matches', JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const handleSelectScoreDate = (nextDateStr: string) => {
    setSelectedScoreDate(nextDateStr);
    setSelectedScoreLeague('all');
    if (nextDateStr < todayDateStr) {
      setScoreSection('ALL');
    } else if (nextDateStr > todayDateStr) {
      setScoreSection('UPCOMING');
    } else if (scoreSection === 'FT' || scoreSection === 'UPCOMING') {
      setScoreSection('ALL');
    }
  };

  const stepScoreDate = (deltaDays: number) => {
    const [y, m, d] = selectedScoreDate.split('-').map(Number);
    const next = new Date(y, m - 1, d + deltaDays);
    handleSelectScoreDate(toInputDateValue(next));
  };

  useEffect(() => {
    if (selectedScoreDate === todayDateStr) {
      setIsLoadingScoreDate(false);
      return;
    }

    const cached = dateMatchesCacheRef.current[selectedScoreDate];
    if (cached) {
      setScoreDateMatches(cached);
      setIsLoadingScoreDate(false);
      return;
    }

    let cancelled = false;
    setIsLoadingScoreDate(true);
    fetchMatchesForLocalDate(selectedScoreDate)
      .then(({ matches: fetched }) => {
        if (cancelled) return;
        dateMatchesCacheRef.current[selectedScoreDate] = fetched;
        setScoreDateMatches(fetched);
      })
      .catch(() => {
        if (!cancelled) setScoreDateMatches([]);
      })
      .finally(() => {
        if (!cancelled) setIsLoadingScoreDate(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedScoreDate, todayDateStr]);

  // Real Match Highlights & Goal Clips state
  const [allHighlights, setAllHighlights] = useState<VideoHighlight[]>([]);
  const [isLoadingHighlights, setIsLoadingHighlights] = useState(true);
  const [highlightsUpdatedAt, setHighlightsUpdatedAt] = useState<string>('');
  const [selectedHighlightLeague, setSelectedHighlightLeague] = useState<string>('all');
  const [leagueHighlightsMap, setLeagueHighlightsMap] = useState<
    Record<string, VideoHighlight[]>
  >({});
  const [isLoadingLeagueHighlights, setIsLoadingLeagueHighlights] = useState(false);
  const leagueHighlightsCacheRef = useRef<Record<string, VideoHighlight[]>>({});
  const [activeHighlightSlot, setActiveHighlightSlot] = useState<ActiveStreamSlot | null>(null);
  const [activeIptvSlot, setActiveIptvSlot] = useState<ActiveStreamSlot | null>(null);
  const [activePlatformSlot, setActivePlatformSlot] = useState<ActiveStreamSlot | null>(null);
  const [matchClips, setMatchClips] = useState<VideoHighlight[]>([]);
  const [isLoadingMatchClips, setIsLoadingMatchClips] = useState(false);
  const [liveMatchStreams, setLiveMatchStreams] = useState<VideoHighlight[]>([]);
  const [isLoadingLiveStreams, setIsLoadingLiveStreams] = useState(false);



  // IPTV Channels state
  const [channels, setChannels] = useState<IPTVChannel[]>(() => getInitialChannels());

  // Free-to-air channels (iptv-org + built-ins) whose name matches the match's official broadcasters
  const broadcastChannels = useMemo(() => {
    if (!selectedMatch?.officialBroadcasters?.length) return [] as IPTVChannel[];
    const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '');
    const wanted = selectedMatch.officialBroadcasters.map(norm).filter((w) => w.length > 2);
    return channels
      .filter((ch) => {
        const n = norm(ch.name);
        return wanted.some((w) => n.includes(w) || (n.length > 3 && w.includes(n)));
      })
      .slice(0, 3);
  }, [selectedMatch?.id, selectedMatch?.officialBroadcasters, channels]);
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
          return updated || prev;
        }
        const firstFootballLive = fetched.find(
          (m) => m.sport === 'football' && m.status === 'LIVE'
        );
        const firstFootball = fetched.find((m) => m.sport === 'football');
        const firstLive = fetched.find((m) => m.status === 'LIVE');
        return firstFootballLive || firstFootball || firstLive || fetched[0] || null;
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
            return updated || prev;
          }
          const firstFootballLive = fetched.find(
            (m) => m.sport === 'football' && m.status === 'LIVE'
          );
          const firstFootball = fetched.find((m) => m.sport === 'football');
          const firstLive = fetched.find((m) => m.status === 'LIVE');
          return firstFootballLive || firstFootball || firstLive || fetched[0] || null;
        });

        if (!hasInitializedStreamRef.current && fetched.length > 0) {
          hasInitializedStreamRef.current = true;
          const firstFootballLive = fetched.find(
            (m) => m.sport === 'football' && m.status === 'LIVE'
          );
          if (!firstFootballLive) {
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

  // Lock body scroll when mobile Live Scores detail sheet is open so background doesn't fight scrolling
  useEffect(() => {
    if (!isMobileScoreDetailOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isMobileScoreDetailOpen]);

  // Fetch match-specific video highlights, auto-discovered live streams, and rich match summary
  useEffect(() => {
    if (!selectedMatch) {
      setMatchClips([]);
      setLiveMatchStreams([]);
      setMatchSummary(null);
      return;
    }

    let cancelled = false;
    setMatchSummary(null);
    setLiveMatchStreams([]);
    setTimelineFilter('all');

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

    const loadLiveStreamsForMatch = async () => {
      if (selectedMatch.status !== 'LIVE') {
        setLiveMatchStreams([]);
        setIsLoadingLiveStreams(false);
        return;
      }
      setIsLoadingLiveStreams(true);
      try {
        const streams = await fetchLiveMatchYouTubeStreams(selectedMatch);
        if (!cancelled) {
          setLiveMatchStreams(streams);
        }
      } catch {
        if (!cancelled) setLiveMatchStreams([]);
      } finally {
        if (!cancelled) setIsLoadingLiveStreams(false);
      }
    };

    const loadSummaryForMatch = async (silent = false) => {
      if (!silent) setIsLoadingSummary(true);
      try {
        const summary = await fetchMatchSummary(selectedMatch);
        if (!cancelled) {
          setMatchSummary(summary);
        }
      } catch {
        if (!cancelled && !silent) setMatchSummary(null);
      } finally {
        if (!cancelled && !silent) setIsLoadingSummary(false);
      }
    };

    loadClipsForMatch();
    loadLiveStreamsForMatch();
    loadSummaryForMatch(false);

    const summaryInterval =
      selectedMatch.status === 'LIVE'
        ? setInterval(() => loadSummaryForMatch(true), 30000)
        : null;

    return () => {
      cancelled = true;
      if (summaryInterval) clearInterval(summaryInterval);
    };
  }, [selectedMatch?.id, selectedMatch?.status]);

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
    if (addToMultiView && activeView !== 'dashboard') {
      setIptvSyncBanner(`Added "${clip.title}" to Live Arena Multi-View.`);
    }
  };

  const handleInspectScoreMatch = (match: LiveMatch) => {
    setSelectedMatch(match);
    setScoreDetailTab(match.status === 'UPCOMING' ? 'predict' : 'events');
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setIsMobileScoreDetailOpen(true);
    }
  };

  const handleSelectMatch = async (
    match: LiveMatch,
    addToMultiView = false,
    preferredTab?:
      | 'events'
      | 'lineups'
      | 'stats'
      | 'predict'
      | 'chat'
      | 'clips'
      | 'servers'
  ) => {
    setSelectedMatch(match);

    const smartTab =
      preferredTab ??
      (match.status === 'FT'
        ? 'stats'
        : match.status === 'UPCOMING'
        ? 'predict'
        : 'events');
    setMatchDetailTab(smartTab);
    window.scrollTo({ top: 0, behavior: 'smooth' });

    // Auto-discover public live broadcasts for LIVE matches (Score808-style instant play)
    if (match.status === 'LIVE') {
      if (!addToMultiView) {
        setTheaterMode('pitch');
      }
      setIsLoadingLiveStreams(true);
      try {
        const streams = await fetchLiveMatchYouTubeStreams(match);
        setLiveMatchStreams(streams);
        if (streams.length > 0) {
          const primary = streams[0];
          launchStreamInPlayer(
            {
              title: `${match.homeTeam.name} vs ${match.awayTeam.name} — Live Stream`,
              subtitle: `${match.league} • Live Public Broadcast`,
              url: primary.videoUrl,
              type: 'youtube',
              externalUrl: primary.videoUrl,
              fallbackUrls: streams.slice(1).map((s) => s.videoUrl),
            },
            addToMultiView
          );
          setIsLoadingLiveStreams(false);
          return;
        }
      } catch {
        // stay on 2D Pitch Tracker fallback
      } finally {
        setIsLoadingLiveStreams(false);
      }
      return;
    }

    // Upcoming matches stay on 2D Pitch Tracker until kickoff
    if (match.status === 'UPCOMING') {
      if (!addToMultiView) {
        setTheaterMode('pitch');
      }
      return;
    }

    setIsLoadingMatchClips(true);
    try {
      const clips = await fetchMatchSpecificHighlights(match);
      setMatchClips(clips);

      if (clips.length > 0) {
        const topClip = clips[0];
        const isYouTube =
          topClip.videoUrl.includes('youtube.com') ||
          topClip.videoUrl.includes('youtu.be');
        launchStreamInPlayer(
          {
            title: `${match.homeTeam.name} vs ${match.awayTeam.name} — ${topClip.title}`,
            subtitle: `${match.league} • Official YouTube Match Highlight`,
            url: topClip.videoUrl,
            type: isYouTube ? 'youtube' : 'video',
            externalUrl: topClip.videoUrl,
            fallbackUrls: clips.slice(1).map((c) => c.videoUrl),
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
    const slotData: Omit<ActiveStreamSlot, 'id'> = {
      title: ch.name,
      subtitle: `${ch.group}${ch.country ? ` • ${ch.country}` : ''}`,
      url: ch.url,
    };

    if (!addToMultiView && activeView === 'iptv') {
      setActiveIptvSlot({
        ...slotData,
        id: `iptv-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    launchStreamInPlayer(slotData, addToMultiView);
    if (addToMultiView && activeView !== 'dashboard') {
      setIptvSyncBanner(`Added "${ch.name}" to Live Arena Multi-View.`);
    }
  };

  const handlePlayPlatformStream = (platform: FreePlatformEntry) => {
    if (!platform.streamUrl) {
      window.open(platform.url, '_blank', 'noopener');
      return;
    }
    const slotData: Omit<ActiveStreamSlot, 'id'> = {
      title: platform.name,
      subtitle: platform.badge,
      url: platform.streamUrl,
      type: platform.streamType,
      externalUrl: platform.url,
    };

    if (activeView === 'platforms') {
      setActivePlatformSlot({
        ...slotData,
        id: `plat-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    launchStreamInPlayer(slotData);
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

  const activeScorePool = useMemo(
    () => (selectedScoreDate === todayDateStr ? matches : scoreDateMatches),
    [selectedScoreDate, todayDateStr, matches, scoreDateMatches]
  );

  const availableLeaguesForSport = useMemo(() => {
    const map = new Map<string, LeagueCatalogItem>();
    for (const lg of SPORT_LEAGUES) {
      if (selectedSport === 'all' || lg.sport === selectedSport) {
        map.set(lg.id, lg);
      }
    }
    const pool = activeView === 'scores' ? activeScorePool : matches;
    const activeIds = new Set<string>();
    for (const m of pool) {
      if (selectedSport !== 'all' && m.sport !== selectedSport) continue;
      const id = m.leagueId || m.league;
      activeIds.add(id);
      if (!map.has(id)) {
        map.set(id, {
          id,
          sport: m.sport,
          name: m.league,
          shortName: m.league.length > 22 ? `${m.league.slice(0, 20)}…` : m.league,
        });
      }
    }

    const list = Array.from(map.values());
    list.sort((a, b) => {
      const aActive = activeIds.has(a.id) ? 0 : 1;
      const bActive = activeIds.has(b.id) ? 0 : 1;
      if (aActive !== bActive) return aActive - bActive;
      return 0;
    });
    return list;
  }, [selectedSport, activeView, activeScorePool, matches]);

  const availableHighlightLeagues = useMemo(() => {
    const seen = new Set<string>();
    const combined: (LeagueCatalogItem & { query?: string; channelMatch?: string })[] = [];

    for (const hl of HIGHLIGHT_LEAGUES) {
      if (selectedSport !== 'all' && hl.sport !== selectedSport) continue;
      seen.add(hl.id);
      combined.push({
        id: hl.id,
        sport: hl.sport,
        name: hl.name,
        shortName: hl.name.replace(' (EPL)', ''),
        query: hl.query,
        channelMatch: hl.channelMatch,
      });
    }

    for (const lg of availableLeaguesForSport) {
      if (seen.has(lg.id)) continue;
      seen.add(lg.id);
      combined.push(lg);
    }

    return combined;
  }, [selectedSport, availableLeaguesForSport]);

  useEffect(() => {
    setSelectedHighlightLeague('all');
    setSelectedScoreLeague('all');
    setSelectedArenaLeague('all');
    setIsMobileScoreDetailOpen(false);
    setIsLeaguePickerOpen(false);
    setLeagueSearchQuery('');
  }, [selectedSport]);

  useEffect(() => {
    setIsMobileScoreDetailOpen(false);
    setIsLeaguePickerOpen(false);
    setLeagueSearchQuery('');
  }, [selectedScoreDate, activeView]);

  // Fetch +/- 3d + current matchweek fixtures on demand when user selects ANY of the 115+ leagues
  const activeLeagueFilterName =
    activeView === 'scores' ? selectedScoreLeague : selectedArenaLeague;

  useEffect(() => {
    if (activeLeagueFilterName === 'all') {
      setLeagueFixtureMatches([]);
      setIsLoadingLeagueFixtures(false);
      return;
    }

    const cached = leagueMatchesCacheRef.current[activeLeagueFilterName];
    if (cached) {
      setLeagueFixtureMatches(cached);
      setIsLoadingLeagueFixtures(false);
      return;
    }

    let cancelled = false;
    setIsLoadingLeagueFixtures(true);
    fetchMatchesForLeague(activeLeagueFilterName)
      .then((fetched) => {
        if (cancelled) return;
        leagueMatchesCacheRef.current[activeLeagueFilterName] = fetched;
        setLeagueFixtureMatches(fetched);
      })
      .catch(() => {
        if (!cancelled) setLeagueFixtureMatches([]);
      })
      .finally(() => {
        if (!cancelled) setIsLoadingLeagueFixtures(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeLeagueFilterName]);

  // Fetch league-specific YouTube highlights on demand for ANY selected league
  useEffect(() => {
    if (selectedHighlightLeague === 'all') {
      setIsLoadingLeagueHighlights(false);
      return;
    }

    const item = availableHighlightLeagues.find(
      (h) => h.id === selectedHighlightLeague
    );
    if (!item) return;

    if (leagueHighlightsCacheRef.current[item.id]) {
      setLeagueHighlightsMap((prev) => ({
        ...prev,
        [item.id]: leagueHighlightsCacheRef.current[item.id],
      }));
      setIsLoadingLeagueHighlights(false);
      return;
    }

    let cancelled = false;
    setIsLoadingLeagueHighlights(true);
    fetchLeagueYouTubeHighlights(item.name, item.sport, item.query)
      .then((clips) => {
        if (cancelled) return;
        leagueHighlightsCacheRef.current[item.id] = clips;
        setLeagueHighlightsMap((prev) => ({
          ...prev,
          [item.id]: clips,
        }));
      })
      .catch(() => {
        // fallback to existing allHighlights match
      })
      .finally(() => {
        if (!cancelled) setIsLoadingLeagueHighlights(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedHighlightLeague, availableHighlightLeagues]);

  const filteredMatches = useMemo(() => {
    const base = matches.filter((m) => {
      if (selectedSport !== 'all' && m.sport !== selectedSport) return false;
      if (
        selectedArenaLeague !== 'all' &&
        m.leagueId !== selectedArenaLeague &&
        m.league !== selectedArenaLeague
      ) {
        return false;
      }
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

    if (selectedArenaLeague !== 'all' && base.length === 0 && leagueFixtureMatches.length > 0) {
      return leagueFixtureMatches.filter((m) => {
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const text = `${m.homeTeam.name} ${m.awayTeam.name} ${m.league}`.toLowerCase();
          if (!text.includes(q)) return false;
        }
        return true;
      });
    }

    return base;
  }, [
    matches,
    selectedSport,
    selectedArenaLeague,
    statusFilter,
    searchQuery,
    leagueFixtureMatches,
  ]);

  const filteredHighlights = useMemo(() => {
    const base = allHighlights.filter((h) => {
      if (selectedSport !== 'all' && h.sport !== selectedSport) return false;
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

    if (selectedHighlightLeague === 'all') return base;

    const leagueCfg = availableHighlightLeagues.find(
      (l) => l.id === selectedHighlightLeague
    );
    const channelMatchLower = leagueCfg?.channelMatch?.toLowerCase();
    const leagueNameLower = leagueCfg?.name.toLowerCase() || '';

    const matchedFromFeed = base.filter((h) => {
      const hay = `${h.league || ''} ${h.title} ${h.description}`.toLowerCase();
      if (channelMatchLower && hay.includes(channelMatchLower)) return true;
      return leagueNameLower ? hay.includes(leagueNameLower.replace(' (epl)', '')) : false;
    });

    const fetchedForLeague = (leagueHighlightsMap[selectedHighlightLeague] || []).filter(
      (h) => {
        if (!searchQuery.trim()) return true;
        return `${h.title} ${h.description}`
          .toLowerCase()
          .includes(searchQuery.toLowerCase());
      }
    );

    const seen = new Set<string>();
    const merged: VideoHighlight[] = [];
    for (const clip of [...fetchedForLeague, ...matchedFromFeed]) {
      if (seen.has(clip.videoUrl)) continue;
      seen.add(clip.videoUrl);
      merged.push(clip);
    }
    return merged;
  }, [
    allHighlights,
    selectedSport,
    selectedHighlightLeague,
    availableHighlightLeagues,
    leagueHighlightsMap,
    searchQuery,
  ]);

  const sportScopedScoreMatches = useMemo(() => {
    return activeScorePool.filter((m) => {
      if (selectedSport !== 'all' && m.sport !== selectedSport) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const text = `${m.homeTeam.name} ${m.awayTeam.name} ${m.league} ${m.sport}`.toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    });
  }, [activeScorePool, selectedSport, searchQuery]);

  const scoreAllCount = sportScopedScoreMatches.length;
  const scoreLiveCount = useMemo(
    () => sportScopedScoreMatches.filter((m) => m.status === 'LIVE').length,
    [sportScopedScoreMatches]
  );
  const scoreFtCount = useMemo(
    () => sportScopedScoreMatches.filter((m) => m.status === 'FT').length,
    [sportScopedScoreMatches]
  );
  const scoreUpcomingCount = useMemo(
    () => sportScopedScoreMatches.filter((m) => m.status === 'UPCOMING').length,
    [sportScopedScoreMatches]
  );
  const scoreFavCount = useMemo(
    () => sportScopedScoreMatches.filter((m) => favoriteMatchIds.includes(m.id)).length,
    [sportScopedScoreMatches, favoriteMatchIds]
  );

  const sectionFilteredScoreMatches = useMemo(() => {
    return sportScopedScoreMatches.filter((m) => {
      if (scoreSection === 'LIVE') return m.status === 'LIVE';
      if (scoreSection === 'FT') return m.status === 'FT';
      if (scoreSection === 'UPCOMING') return m.status === 'UPCOMING';
      if (scoreSection === 'FAVORITES') return favoriteMatchIds.includes(m.id);
      return true;
    });
  }, [sportScopedScoreMatches, scoreSection, favoriteMatchIds]);

  const scoreLeaguesForDay = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const m of sectionFilteredScoreMatches) {
      const key = m.leagueId || m.league;
      counts[key] = (counts[key] || 0) + 1;
    }
    return counts;
  }, [sectionFilteredScoreMatches]);

  const selectedLeagueDisplayName = useMemo(() => {
    if (selectedScoreLeague === 'all') return '';
    return (
      availableLeaguesForSport.find((l) => l.id === selectedScoreLeague)?.name ||
      selectedScoreLeague
    );
  }, [selectedScoreLeague, availableLeaguesForSport]);

  const scoreMatchesByLeague = useMemo(() => {
    const grouped: Record<string, LiveMatch[]> = {};
    for (const m of sectionFilteredScoreMatches) {
      if (
        selectedScoreLeague !== 'all' &&
        m.leagueId !== selectedScoreLeague &&
        m.league !== selectedScoreLeague
      ) {
        continue;
      }
      if (!grouped[m.league]) {
        grouped[m.league] = [];
      }
      grouped[m.league].push(m);
    }

    // If user explicitly picked a league (e.g. EPL, LaLiga, NBA) that has no fixtures on this exact day, show its +/- 3d fixtures
    if (
      selectedScoreLeague !== 'all' &&
      Object.keys(grouped).length === 0 &&
      leagueFixtureMatches.length > 0
    ) {
      const fallback = leagueFixtureMatches.filter((m) => {
        if (scoreSection === 'FAVORITES') return favoriteMatchIds.includes(m.id);
        if (scoreSection === 'LIVE') return m.status === 'LIVE';
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          return `${m.homeTeam.name} ${m.awayTeam.name} ${m.league}`
            .toLowerCase()
            .includes(q);
        }
        return true;
      });
      if (fallback.length > 0) {
        grouped[`${selectedLeagueDisplayName} • Matchweek Schedule & Results`] = fallback;
      }
    }

    return grouped;
  }, [
    sectionFilteredScoreMatches,
    selectedScoreLeague,
    selectedLeagueDisplayName,
    leagueFixtureMatches,
    scoreSection,
    favoriteMatchIds,
    searchQuery,
  ]);

  const visibleScoreMatches = useMemo(
    () => Object.values(scoreMatchesByLeague).flat(),
    [scoreMatchesByLeague]
  );

  const scoreQuickDays = useMemo(() => {
    const [ty, tm, td] = todayDateStr.split('-').map(Number);
    const offsets = [
      { delta: -2, label: '2 Days Ago' },
      { delta: -1, label: 'Yesterday' },
      { delta: 0, label: 'Today' },
      { delta: 1, label: 'Tomorrow' },
      { delta: 2, label: '+2 Days' },
    ];
    return offsets.map(({ delta, label }) => {
      const dt = new Date(ty, tm - 1, td + delta);
      return {
        dateStr: toInputDateValue(dt),
        label,
        sublabel: dt.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric' }),
      };
    });
  }, [todayDateStr]);

  const selectedScoreDateLabel = useMemo(() => {
    const [y, m, d] = selectedScoreDate.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    const formatted = dt.toLocaleDateString(undefined, {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
    const matchQuick = scoreQuickDays.find((q) => q.dateStr === selectedScoreDate);
    return matchQuick ? `${matchQuick.label} • ${formatted}` : formatted;
  }, [selectedScoreDate, scoreQuickDays]);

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

  const activeKeyEvents = useMemo(() => {
    if (matchSummary?.keyEvents && matchSummary.keyEvents.length > 0) {
      return matchSummary.keyEvents;
    }
    return selectedMatch?.keyEvents || [];
  }, [matchSummary, selectedMatch]);

  const activeHomeStats = useMemo(() => {
    if (matchSummary?.homeStats && matchSummary.homeStats.length > 0) {
      return matchSummary.homeStats;
    }
    return selectedMatch?.homeTeam.stats || [];
  }, [matchSummary, selectedMatch]);

  const activeAwayStats = useMemo(() => {
    if (matchSummary?.awayStats && matchSummary.awayStats.length > 0) {
      return matchSummary.awayStats;
    }
    return selectedMatch?.awayTeam.stats || [];
  }, [matchSummary, selectedMatch]);

  const activeHomeLinescores = useMemo(() => {
    if (selectedMatch?.homeTeam.linescores && selectedMatch.homeTeam.linescores.length > 0) {
      return selectedMatch.homeTeam.linescores;
    }
    return matchSummary?.homeLinescores || [];
  }, [selectedMatch, matchSummary]);

  const activeAwayLinescores = useMemo(() => {
    if (selectedMatch?.awayTeam.linescores && selectedMatch.awayTeam.linescores.length > 0) {
      return selectedMatch.awayTeam.linescores;
    }
    return matchSummary?.awayLinescores || [];
  }, [selectedMatch, matchSummary]);

  const rosterPlayerCount = useMemo(() => {
    const h =
      (matchSummary?.homeRoster?.starters.length || 0) +
      (matchSummary?.homeRoster?.subs.length || 0);
    const a =
      (matchSummary?.awayRoster?.starters.length || 0) +
      (matchSummary?.awayRoster?.subs.length || 0);
    return h + a;
  }, [matchSummary]);

  const quickStatPills = useMemo(() => {
    const findPair = (statNames: string[], label: string, targetTab: 'stats' | 'lineups' = 'stats') => {
      const h = activeHomeStats.find((s) => statNames.includes(s.name));
      const a = activeAwayStats.find((s) => statNames.includes(s.name));
      if (!h && !a) return null;
      return {
        label,
        value: `${h?.value ?? '-'} — ${a?.value ?? '-'}`,
        targetTab,
      };
    };

    const items: { label: string; value: string; targetTab: 'stats' | 'lineups' }[] = [];
    if (selectedMatch?.sport === 'football') {
      const poss = findPair(['possessionPct'], 'Possession');
      const shots = findPair(['totalShots'], 'Shots');
      const sot = findPair(['shotsOnTarget'], 'On Target');
      const fouls = findPair(['foulsCommitted'], 'Fouls');
      const corners = findPair(['wonCorners'], 'Corners');
      const cards = findPair(['yellowCards'], 'Yellow Cards');
      for (const x of [poss, shots, sot, fouls, corners, cards]) {
        if (x) items.push(x);
      }
      if (matchSummary?.homeRoster?.formation || matchSummary?.awayRoster?.formation) {
        items.push({
          label: 'Formations',
          value: `${matchSummary.homeRoster?.formation || '?'} vs ${matchSummary.awayRoster?.formation || '?'}`,
          targetTab: 'lineups',
        });
      }
    } else if (selectedMatch?.sport === 'basketball') {
      const fg = findPair(['fieldGoalPct'], 'FG %');
      const tp = findPair(['threePointFieldGoalPct'], '3PT %');
      const reb = findPair(['totalRebounds', 'rebounds'], 'Rebounds');
      const ast = findPair(['assists'], 'Assists');
      const fouls = findPair(['fouls'], 'Fouls');
      for (const x of [fg, tp, reb, ast, fouls]) {
        if (x) items.push(x);
      }
    } else {
      for (const st of activeHomeStats.slice(0, 4)) {
        const a = activeAwayStats.find((x) => x.name === st.name);
        items.push({
          label: st.label,
          value: `${st.value} — ${a?.value ?? '-'}`,
          targetTab: 'stats',
        });
      }
    }
    return items;
  }, [activeHomeStats, activeAwayStats, selectedMatch?.sport, matchSummary]);

  // Keep Live Scores right-hand detail panel synced with visible sport/date/league matches
  useEffect(() => {
    if (activeView !== 'scores') return;
    if (visibleScoreMatches.length === 0) return;
    const stillVisible =
      selectedMatch &&
      visibleScoreMatches.some((m) => m.id === selectedMatch.id);
    if (!stillVisible) {
      const nextMatch = visibleScoreMatches[0];
      setSelectedMatch(nextMatch);
      setScoreDetailTab(nextMatch.status === 'UPCOMING' ? 'predict' : 'events');
    }
  }, [activeView, selectedMatch, visibleScoreMatches]);

  const renderLeagueSelector = (
    items: LeagueCatalogItem[],
    selectedId: string,
    onSelect: (id: string) => void,
    counts?: Record<string, number>,
    allLabel = 'All Leagues',
    compact = false
  ) => {
    const filteredItems = leagueSearchQuery.trim()
      ? items.filter((lg) =>
          `${lg.name} ${lg.shortName} ${lg.region || ''} ${lg.id}`
            .toLowerCase()
            .includes(leagueSearchQuery.trim().toLowerCase())
        )
      : items;

    const activeSelected =
      selectedId !== 'all' ? items.find((i) => i.id === selectedId) : null;

    return (
      <div className="space-y-2.5 w-full">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar w-full">
          <button
            onClick={() => onSelect('all')}
            className={`${compact ? 'px-2.5 py-1 text-[10px]' : 'px-3 py-1.5 text-[11px]'} rounded-full font-bold transition cursor-pointer shrink-0 ${
              selectedId === 'all'
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-950/70 text-slate-300 hover:bg-slate-800'
            }`}
          >
            {allLabel}
          </button>

          {items.length > 8 && (
            <button
              onClick={() => setIsLeaguePickerOpen((v) => !v)}
              className={`${compact ? 'px-2.5 py-1 text-[10px]' : 'px-3 py-1.5 text-[11px]'} rounded-full font-bold transition cursor-pointer shrink-0 inline-flex items-center gap-1 ${
                isLeaguePickerOpen
                  ? 'bg-emerald-500/20 text-emerald-400'
                  : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
              }`}
              title="Search & browse all leagues worldwide"
            >
              <Search className="w-3 h-3" />
              <span>Browse {items.length} Leagues</span>
              <ChevronDown
                className={`w-3 h-3 transition-transform ${isLeaguePickerOpen ? 'rotate-180' : ''}`}
              />
            </button>
          )}

          {activeSelected && !items.slice(0, 18).some((i) => i.id === activeSelected.id) && (
            <button
              onClick={() => onSelect(activeSelected.id)}
              className={`${compact ? 'px-2.5 py-1 text-[10px]' : 'px-3 py-1.5 text-[11px]'} rounded-full font-bold bg-emerald-600 text-white shrink-0`}
            >
              {activeSelected.shortName}
            </button>
          )}

          {items.slice(0, 18).map((lg) => {
            const cnt = counts?.[lg.id] ?? 0;
            return (
              <button
                key={lg.id}
                onClick={() => onSelect(lg.id)}
                className={`${compact ? 'px-2.5 py-1 text-[10px]' : 'px-3 py-1.5 text-[11px]'} rounded-full font-bold transition cursor-pointer shrink-0 ${
                  selectedId === lg.id
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-950/70 text-slate-300 hover:bg-slate-800'
                }`}
              >
                {lg.shortName}
                {cnt > 0 ? ` (${cnt})` : ''}
              </button>
            );
          })}
        </div>

        {isLeaguePickerOpen && (
          <div className="p-3 rounded-xl bg-slate-950/80 space-y-2.5">
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={leagueSearchQuery}
                  onChange={(e) => setLeagueSearchQuery(e.target.value)}
                  placeholder={`Search all ${items.length} leagues & cups (e.g. Championship, Saudi, Eredivisie, Brasileirão)...`}
                  className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-slate-900/90 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none"
                />
              </div>
              <button
                onClick={() => setIsLeaguePickerOpen(false)}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer shrink-0"
                title="Close league browser"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="max-h-48 overflow-y-auto flex flex-wrap gap-1.5 pr-1">
              {filteredItems.length > 0 ? (
                filteredItems.map((lg) => {
                  const cnt = counts?.[lg.id] ?? 0;
                  return (
                    <button
                      key={`pick-${lg.id}`}
                      onClick={() => {
                        onSelect(lg.id);
                        setIsLeaguePickerOpen(false);
                      }}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer inline-flex items-center gap-1.5 ${
                        selectedId === lg.id
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-900/80 text-slate-200 hover:bg-slate-800'
                      }`}
                    >
                      <span>{lg.name}</span>
                      {lg.region && (
                        <span className="text-[9px] opacity-65 font-normal">
                          {lg.region}
                        </span>
                      )}
                      {cnt > 0 && (
                        <span className="px-1.5 py-0.2 rounded-full bg-emerald-500/20 text-emerald-400 text-[9px] font-extrabold">
                          {cnt}
                        </span>
                      )}
                    </button>
                  );
                })
              ) : (
                <p className="text-xs text-slate-400 py-2">
                  No league matches &ldquo;{leagueSearchQuery}&rdquo;.
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    );
  };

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
                if (activeView === 'scores' && selectedScoreDate !== todayDateStr) {
                  delete dateMatchesCacheRef.current[selectedScoreDate];
                  setIsLoadingScoreDate(true);
                  fetchMatchesForLocalDate(selectedScoreDate)
                    .then(({ matches: dayFetched }) => {
                      dateMatchesCacheRef.current[selectedScoreDate] = dayFetched;
                      setScoreDateMatches(dayFetched);
                    })
                    .finally(() => setIsLoadingScoreDate(false));
                }
              }}
              disabled={isLoadingMatches || isLoadingScoreDate}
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
                      Official YouTube Sports Highlights
                      {selectedHighlightLeague !== 'all' ? ` — ${selectedHighlightLeague}` : ''} (
                      {filteredHighlights.length})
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
                  {isLoadingHighlights ? (
                    <ArenaLoader inline label="Refreshing..." />
                  ) : (
                    <>
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Refresh YouTube Feeds</span>
                    </>
                  )}
                </button>
              </div>

              {/* League / Competition Filter (All 115+ Global Leagues) */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Filter by League
                  </span>
                  {isLoadingLeagueHighlights && (
                    <ArenaLoader inline label="Loading league highlights..." />
                  )}
                </div>
                {renderLeagueSelector(
                  availableHighlightLeagues,
                  selectedHighlightLeague,
                  setSelectedHighlightLeague,
                  undefined,
                  `All Leagues (${availableHighlightLeagues.length})`
                )}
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

            {(isLoadingHighlights || isLoadingLeagueHighlights) &&
            filteredHighlights.length === 0 ? (
              <div className="p-12 rounded-2xl bg-slate-900/90 flex justify-center">
                <ArenaLoader size="md" label="Loading official HD match highlights..." />
              </div>
            ) : filteredHighlights.length === 0 ? (
              <div className="p-12 rounded-2xl bg-slate-900/90 text-center space-y-3">
                <p className="text-sm font-semibold text-slate-200">
                  No video highlights found for this league or sport filter.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  {selectedHighlightLeague !== 'all' && (
                    <button
                      onClick={() => setSelectedHighlightLeague('all')}
                      className="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 text-white cursor-pointer"
                    >
                      Show All Leagues
                    </button>
                  )}
                  <button
                    onClick={() => setSelectedSport('all')}
                    className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-800 text-slate-200 cursor-pointer"
                  >
                    Show All Sports
                  </button>
                </div>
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
            <div className="p-5 rounded-2xl bg-slate-900/90 space-y-4">
              {/* Header Title & Date Subtitle */}
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <Activity className="w-5 h-5 text-emerald-400" />
                    <h2 className="text-lg font-extrabold text-white">
                      ArenaPulse Live Scoreboard & Match Center
                    </h2>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">
                    Showing <span className="font-bold text-emerald-400">{selectedScoreDateLabel}</span> • Real-time scores, yesterday results, upcoming schedules, goal scorers & fouls.
                  </p>
                </div>

                {/* Single-Row Horizontally Scrollable Day / Date Selector Bar */}
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar w-full pb-0.5">
                  <button
                    onClick={() => stepScoreDate(-1)}
                    className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 transition cursor-pointer shrink-0"
                    title="Previous Day"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>

                  {scoreQuickDays.map((qd) => (
                    <button
                      key={qd.dateStr}
                      onClick={() => handleSelectScoreDate(qd.dateStr)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer flex flex-col items-center leading-tight shrink-0 ${
                        selectedScoreDate === qd.dateStr
                          ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      <span>{qd.label}</span>
                      <span className="text-[10px] opacity-80 font-medium">
                        {qd.sublabel}
                      </span>
                    </button>
                  ))}

                  <button
                    onClick={() => stepScoreDate(1)}
                    className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 transition cursor-pointer shrink-0"
                    title="Next Day"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>

                  <label
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-950 text-xs font-bold text-slate-200 cursor-pointer shrink-0"
                    title="Pick any date"
                  >
                    <Calendar className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <input
                      type="date"
                      value={selectedScoreDate}
                      onChange={(e) => {
                        if (e.target.value) handleSelectScoreDate(e.target.value);
                      }}
                      className="bg-transparent text-xs font-bold text-slate-200 focus:outline-none cursor-pointer"
                    />
                  </label>
                </div>
              </div>

              {/* Horizontally Scrollable Section Selector Pills */}
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar w-full pt-1">
                {(
                  [
                    { id: 'ALL', label: `All Matches (${scoreAllCount})`, show: true },
                    {
                      id: 'LIVE',
                      label: `● Live Now (${scoreLiveCount})`,
                      show: selectedScoreDate === todayDateStr,
                    },
                    { id: 'FT', label: `Finished / Results (${scoreFtCount})`, show: true },
                    {
                      id: 'UPCOMING',
                      label: `Upcoming / Schedule (${scoreUpcomingCount})`,
                      show: selectedScoreDate >= todayDateStr,
                    },
                    { id: 'FAVORITES', label: `⭐ Favorites (${scoreFavCount})`, show: true },
                  ] as const
                )
                  .filter((tab) => tab.show)
                  .map((tab) => (
                    <button
                      key={tab.id}
                      onClick={() => {
                        setScoreSection(tab.id);
                        setSelectedScoreLeague('all');
                      }}
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer shrink-0 whitespace-nowrap ${
                        scoreSection === tab.id
                          ? tab.id === 'LIVE'
                            ? 'bg-rose-600 text-white shadow-md shadow-rose-600/20'
                            : 'bg-emerald-600 text-white'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
              </div>

              {/* League / Competition Filter Strip (115+ Global Leagues + Searchable Picker) */}
              <div className="pt-1">
                {renderLeagueSelector(
                  availableLeaguesForSport,
                  selectedScoreLeague,
                  setSelectedScoreLeague,
                  scoreLeaguesForDay,
                  `All Leagues (${sectionFilteredScoreMatches.length})`
                )}
              </div>
            </div>

            {(isLoadingScoreDate ||
              (isLoadingLeagueFixtures && Object.keys(scoreMatchesByLeague).length === 0)) ? (
              <div className="p-12 rounded-2xl bg-slate-900/90 flex justify-center">
                <ArenaLoader
                  size="md"
                  label={
                    selectedScoreLeague !== 'all'
                      ? `Loading ${selectedLeagueDisplayName} fixtures...`
                      : `Loading matches for ${selectedScoreDateLabel}...`
                  }
                />
              </div>
            ) : Object.keys(scoreMatchesByLeague).length === 0 ? (
              <div className="p-12 rounded-2xl bg-slate-900/90 text-center space-y-3">
                <p className="text-sm font-semibold text-slate-200">
                  No matches found in <span className="text-emerald-400">{scoreSection}</span> for{' '}
                  {selectedScoreDateLabel}.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                  {scoreSection !== 'ALL' && (
                    <button
                      onClick={() => setScoreSection('ALL')}
                      className="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer"
                    >
                      Show All Matches on This Day ({scoreAllCount})
                    </button>
                  )}
                  {selectedScoreDate !== todayDateStr ? (
                    <button
                      onClick={() => handleSelectScoreDate(todayDateStr)}
                      className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                    >
                      Jump to Today
                    </button>
                  ) : (
                    <button
                      onClick={() => stepScoreDate(-1)}
                      className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                    >
                      View Yesterday’s Results
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                {/* Left Column: League-Grouped Scoreboard List */}
                <div className="lg:col-span-7 space-y-5">
                  {Object.entries(scoreMatchesByLeague).map(([leagueName, leagueMatches]) => (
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
                        {leagueMatches.map((m) => {
                          const isFav = favoriteMatchIds.includes(m.id);
                          const isInspected = selectedMatch?.id === m.id;
                          const kickoffTime = new Date(m.startTime).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                            hour12: false,
                          });
                          const badgeText =
                            m.status === 'LIVE'
                              ? m.statusDetail
                              : m.status === 'FT'
                              ? `${m.statusDetail} • ${kickoffTime}`
                              : kickoffTime;

                          return (
                            <div
                              key={m.id}
                              onClick={() => handleInspectScoreMatch(m)}
                              className={`p-3.5 rounded-xl transition space-y-2 cursor-pointer ${
                                isInspected
                                  ? 'bg-emerald-500/15 ring-2 ring-emerald-500/60'
                                  : 'bg-slate-950/70 hover:bg-slate-950'
                              }`}
                            >
                              <div className="flex flex-wrap items-center justify-between gap-3">
                                <div className="flex items-center gap-2 w-32 shrink-0">
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      toggleFavoriteMatch(m.id);
                                    }}
                                    className={`p-1.5 rounded-lg transition cursor-pointer shrink-0 ${
                                      isFav
                                        ? 'bg-amber-500/20 text-amber-400'
                                        : 'bg-slate-900/80 text-slate-500 hover:text-amber-400'
                                    }`}
                                    title={isFav ? 'Remove from Favorites' : 'Save to Favorites'}
                                  >
                                    <Star
                                      className={`w-3.5 h-3.5 ${isFav ? 'fill-amber-400 text-amber-400' : ''}`}
                                    />
                                  </button>
                                  <div className="min-w-0">
                                    <span
                                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-bold ${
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
                                      {badgeText}
                                    </span>
                                    {m.venue && (
                                      <p className="text-[10px] text-slate-500 truncate mt-1 flex items-center gap-1">
                                        <MapPin className="w-3 h-3 shrink-0" />
                                        {m.venue}
                                      </p>
                                    )}
                                  </div>
                                </div>

                                <div className="flex-1 min-w-50 grid grid-cols-1 sm:grid-cols-2 gap-2">
                                  <div className="flex items-center justify-between bg-slate-900/90 px-3 py-2 rounded-xl">
                                    <div className="flex items-center gap-2 truncate">
                                      {m.homeTeam.logo ? (
                                        <img
                                          src={m.homeTeam.logo}
                                          alt={m.homeTeam.shortName}
                                          className="w-4 h-4 object-contain"
                                        />
                                      ) : (
                                        <span className="w-4 h-4 rounded-full bg-slate-800 text-[9px] flex items-center justify-center font-bold">
                                          {m.homeTeam.shortName.slice(0, 2)}
                                        </span>
                                      )}
                                      <span className="text-xs font-bold text-white truncate">
                                        {m.homeTeam.name}
                                      </span>
                                    </div>
                                    <div className="flex items-center gap-1.5 shrink-0 pl-2">
                                      {m.homeTeam.linescores && m.homeTeam.linescores.length > 0 && (
                                        <div className="hidden xl:flex items-center gap-0.5 text-[10px] font-mono text-slate-400">
                                          {m.homeTeam.linescores.map((s, idx) => (
                                            <span
                                              key={idx}
                                              className="px-1 py-0.5 rounded bg-slate-950/80"
                                            >
                                              {s}
                                            </span>
                                          ))}
                                        </div>
                                      )}
                                      <span
                                        className={`font-mono text-sm font-extrabold ${
                                          m.status === 'LIVE'
                                            ? 'text-rose-400'
                                            : 'text-emerald-400'
                                        }`}
                                      >
                                        {m.homeTeam.score}
                                      </span>
                                    </div>
                                  </div>

                                  <div className="flex items-center justify-between bg-slate-900/90 px-3 py-2 rounded-xl">
                                    <div className="flex items-center gap-2 truncate">
                                      {m.awayTeam.logo ? (
                                        <img
                                          src={m.awayTeam.logo}
                                          alt={m.awayTeam.shortName}
                                          className="w-4 h-4 object-contain"
                                        />
                                      ) : (
                                        <span className="w-4 h-4 rounded-full bg-slate-800 text-[9px] flex items-center justify-center font-bold">
                                          {m.awayTeam.shortName.slice(0, 2)}
                                        </span>
                                      )}
                                      <span className="text-xs font-bold text-white truncate">
                                        {m.awayTeam.name}
                                      </span>
                                    </div>
                                    <div className="flex items-center gap-1.5 shrink-0 pl-2">
                                      {m.awayTeam.linescores && m.awayTeam.linescores.length > 0 && (
                                        <div className="hidden xl:flex items-center gap-0.5 text-[10px] font-mono text-slate-400">
                                          {m.awayTeam.linescores.map((s, idx) => (
                                            <span
                                              key={idx}
                                              className="px-1 py-0.5 rounded bg-slate-950/80"
                                            >
                                              {s}
                                            </span>
                                          ))}
                                        </div>
                                      )}
                                      <span
                                        className={`font-mono text-sm font-extrabold ${
                                          m.status === 'LIVE'
                                            ? 'text-rose-400'
                                            : 'text-emerald-400'
                                        }`}
                                      >
                                        {m.awayTeam.score}
                                      </span>
                                    </div>
                                  </div>
                                </div>

                                <div className="flex items-center gap-1.5 shrink-0">
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleInspectScoreMatch(m);
                                    }}
                                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-[11px] font-bold bg-emerald-600 hover:bg-emerald-500 text-white transition cursor-pointer"
                                    title="Inspect Timeline, Stats, Lineups & Prediction"
                                  >
                                    {m.status === 'LIVE'
                                      ? 'Details'
                                      : m.status === 'FT'
                                      ? 'Stats & Recap'
                                      : 'Preview'}
                                  </button>
                                </div>
                              </div>

                              {((m.keyEvents && m.keyEvents.length > 0) ||
                                (m.yellowCardCount ?? 0) > 0 ||
                                (m.redCardCount ?? 0) > 0 ||
                                m.homeFouls !== undefined) && (
                                <div className="flex flex-wrap items-center gap-1.5 pl-0 sm:pl-34 text-[10px]">
                                  {(m.keyEvents || [])
                                    .filter(
                                      (ev) =>
                                        ev.isScoring ||
                                        ev.type === 'card' ||
                                        ev.type === 'red-card' ||
                                        ev.type === 'substitution'
                                    )
                                    .slice(0, 6)
                                    .map((ev) => (
                                      <span
                                        key={ev.id}
                                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg ${
                                          ev.isScoring
                                            ? 'bg-emerald-500/15 text-emerald-400 font-bold'
                                            : ev.isRedCard || ev.type === 'red-card'
                                            ? 'bg-rose-500/20 text-rose-400 font-bold'
                                            : ev.type === 'substitution'
                                            ? 'bg-sky-500/15 text-sky-400 font-semibold'
                                            : 'bg-amber-500/15 text-amber-300'
                                        }`}
                                      >
                                        <span>
                                          {ev.isScoring
                                            ? '⚽'
                                            : ev.isRedCard || ev.type === 'red-card'
                                            ? '🟥'
                                            : ev.type === 'substitution'
                                            ? '🔄'
                                            : '🟨'}{' '}
                                          {ev.clock}
                                        </span>
                                        <span>
                                          {ev.type === 'substitution'
                                            ? `▲ ${ev.playerName}${ev.playerOutName ? ` / ▼ ${ev.playerOutName}` : ''}`
                                            : ev.playerName || ev.typeText}
                                        </span>
                                      </span>
                                    ))}
                                  {(m.yellowCardCount ?? 0) > 0 && (
                                    <span className="px-2 py-0.5 rounded-lg bg-amber-500/15 text-amber-300 font-bold">
                                      🟨 {m.yellowCardCount}
                                    </span>
                                  )}
                                  {(m.redCardCount ?? 0) > 0 && (
                                    <span className="px-2 py-0.5 rounded-lg bg-rose-500/20 text-rose-400 font-bold">
                                      🟥 {m.redCardCount}
                                    </span>
                                  )}
                                  {m.homeFouls !== undefined && m.awayFouls !== undefined && (
                                    <span className="px-2 py-0.5 rounded-lg bg-slate-800 text-slate-300 font-semibold">
                                      ⚠️ {m.homeFouls}-{m.awayFouls} Fouls
                                    </span>
                                  )}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Right Column: Sticky Desktop Match Details (Inline inside Live Scores) */}
                <div className="hidden lg:block lg:col-span-5 lg:sticky lg:top-28">
                  {selectedMatch ? (
                    <MatchDetailPanel
                      match={selectedMatch}
                      summary={matchSummary}
                      isLoadingSummary={isLoadingSummary}
                      clips={matchClips}
                      activeTab={scoreDetailTab}
                      onTabChange={setScoreDetailTab}
                    />
                  ) : (
                    <div className="p-8 rounded-2xl bg-slate-900/90 text-center text-xs text-slate-400">
                      Click any match on the left to inspect its full timeline, substitutions, Prediction vs H2H, stats, and lineups.
                    </div>
                  )}
                </div>

                {/* Mobile Modal Sheet for Selected Match inside Live Scores */}
                {isMobileScoreDetailOpen && selectedMatch && (
                  <div className="lg:hidden fixed inset-0 z-50 bg-slate-950/95 backdrop-blur-md overflow-y-auto p-3 sm:p-5">
                    <MatchDetailPanel
                      match={selectedMatch}
                      summary={matchSummary}
                      isLoadingSummary={isLoadingSummary}
                      clips={matchClips}
                      activeTab={scoreDetailTab}
                      onTabChange={setScoreDetailTab}
                      onClose={() => setIsMobileScoreDetailOpen(false)}
                    />
                  </div>
                )}
              </div>
            )}
          </section>
        )}

        {/* VIEW 3: DEDICATED FREE PLATFORMS DIRECTORY */}
        {activeView === 'platforms' && (
          <section className="space-y-5">
            {activePlatformSlot && (
              <div className="w-full">
                <UniversalPlayer
                  slot={activePlatformSlot}
                  onClose={() => setActivePlatformSlot(null)}
                />
              </div>
            )}
            <WhereToWatchDirectory
              selectedSport={selectedSport}
              onPlayPlatformStream={handlePlayPlatformStream}
              onSyncPublicIptv={handleSyncPublicIptv}
              isSyncingIptv={isSyncingIptv}
            />
          </section>
        )}

        {/* VIEW 4: DEDICATED 24/7 SPORTS TV (IPTV) SECTION */}
        {activeView === 'iptv' && (
          <section className="space-y-5">
            {activeIptvSlot && (
              <div className="w-full">
                <UniversalPlayer
                  slot={activeIptvSlot}
                  onClose={() => setActiveIptvSlot(null)}
                />
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-4 p-5 rounded-2xl bg-slate-900/90">
              <div>
                <h2 className="text-lg font-extrabold text-white flex items-center gap-2">
                  <Tv className="w-5 h-5 text-emerald-400" />
                  24/7 Free-to-Air Sports IPTV Channels ({filteredChannels.length})
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Click any channel to play inline above in the built-in HLS player or add to Multi-View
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
                  {isSyncingIptv ? <ArenaLoader inline label="Syncing..." /> : '+ Sync 150+ Sports Channels'}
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
                      onClick={() => handlePlayIptvChannel(ch, false)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white transition cursor-pointer"
                    >
                      <Play className="w-3 h-3 fill-current" />
                      Watch Channel
                    </button>
                    <button
                      onClick={() => handlePlayIptvChannel(ch, true)}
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

                    {selectedMatch.status === 'LIVE' ? (
                      <>
                        {isLoadingLiveStreams ? (
                          <span className="px-3 py-1.5 rounded-xl bg-rose-500/10 shrink-0 inline-flex items-center">
                            <ArenaLoader inline label="Finding live streams..." />
                          </span>
                        ) : liveMatchStreams.length === 0 && broadcastChannels.length === 0 ? (
                          <span className="px-3 py-1.5 rounded-xl text-[11px] font-semibold bg-slate-800/80 text-slate-300 shrink-0">
                            No embeddable stream for this match — follow it live below
                            {selectedMatch.officialBroadcasters?.length
                              ? ` • Watch on ${selectedMatch.officialBroadcasters.join(', ')}`
                              : ''}
                          </span>
                        ) : liveMatchStreams.length > 0 ? (
                          liveMatchStreams.slice(0, 3).map((stream, idx) => (
                            <button
                              key={stream.id}
                              onClick={() =>
                                launchStreamInPlayer(
                                  {
                                    title: `${selectedMatch.homeTeam.name} vs ${selectedMatch.awayTeam.name} — Live Stream ${idx + 1}`,
                                    subtitle: `${selectedMatch.league} • Live Public Broadcast`,
                                    url: stream.videoUrl,
                                    type: 'youtube',
                                    externalUrl: stream.videoUrl,
                                    fallbackUrls: liveMatchStreams
                                      .filter((s) => s.id !== stream.id)
                                      .map((s) => s.videoUrl),
                                  },
                                  false
                                )
                              }
                              className="px-3 py-1.5 rounded-xl text-xs font-bold bg-rose-500/15 text-rose-400 hover:bg-rose-500/25 transition cursor-pointer shrink-0 inline-flex items-center gap-1.5"
                            >
                              <Radio className="w-3.5 h-3.5" />
                              ● Live Stream {idx + 1}
                            </button>
                          ))
                        ) : null}

                        {broadcastChannels.map((ch) => (
                          <button
                            key={ch.id}
                            onClick={() => handlePlayIptvChannel(ch, false)}
                            className="px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-600/15 text-emerald-500 hover:bg-emerald-600/25 transition cursor-pointer shrink-0 inline-flex items-center gap-1.5"
                          >
                            <Tv className="w-3.5 h-3.5" />
                            {ch.name}
                          </button>
                        ))}

                        <a
                          href={`https://www.youtube.com/results?search_query=${encodeURIComponent(
                            `${selectedMatch.homeTeam.name} vs ${selectedMatch.awayTeam.name} live`
                          )}&sp=EgJAAQ%253D%253D`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-200 transition cursor-pointer shrink-0 inline-flex items-center gap-1.5"
                        >
                          <ExternalLink className="w-3.5 h-3.5 text-rose-400" />
                          YouTube Live ↗
                        </a>
                      </>
                    ) : selectedMatch.status === 'FT' ? (
                      matchClips.slice(0, 2).map((clip, idx) => (
                        <button
                          key={clip.id}
                          onClick={() => handlePlayVideoHighlight(clip, false)}
                          className="px-3 py-1.5 rounded-xl text-xs font-bold bg-rose-500/15 text-rose-400 hover:bg-rose-500/25 transition cursor-pointer shrink-0 inline-flex items-center gap-1.5"
                        >
                          <Video className="w-3.5 h-3.5" />
                          Highlight {idx + 1} (HD)
                        </button>
                      ))
                    ) : (
                      <span className="px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-800/80 text-slate-300 shrink-0 inline-flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-emerald-400" />
                        Kickoff {selectedMatch.startTime}
                      </span>
                    )}

                    {selectedMatch.officialBroadcasters &&
                      selectedMatch.officialBroadcasters.length > 0 && (
                        <span className="px-2.5 py-1 rounded-xl text-[11px] font-bold bg-slate-950/70 text-slate-300 shrink-0">
                          Official TV: {selectedMatch.officialBroadcasters.join(', ')}
                        </span>
                      )}

                    {selectedMatch.streams
                      .filter((s) => s.type !== 'external')
                      .slice(0, 2)
                      .map((srv) => (
                        <button
                          key={srv.id}
                          onClick={() =>
                            handleSelectMatchStreamSource(selectedMatch, srv, false)
                          }
                          className="px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-300 transition cursor-pointer shrink-0 inline-flex items-center gap-1.5"
                        >
                          <Play className="w-3 h-3 text-emerald-400 fill-current" />
                          {srv.label}
                        </button>
                      ))}
                  </div>

                  {(theaterMode === 'stream' ||
                    (streamSlots.length > 0 && streamSlots[0]?.id !== 'slot-initial')) && (
                    <button
                      onClick={() =>
                        setTheaterMode((m) => (m === 'pitch' ? 'stream' : 'pitch'))
                      }
                      className="text-xs font-bold text-emerald-400 hover:underline px-2 cursor-pointer shrink-0"
                    >
                      {theaterMode === 'pitch'
                        ? 'Switch to Video Stream →'
                        : 'Open 2D Pitch →'}
                    </button>
                  )}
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
                        {selectedMatch.roundName && (
                          <span className="px-2 py-0.5 rounded-lg bg-emerald-500/15 text-emerald-300 text-[10px] font-bold">
                            {selectedMatch.roundName}
                          </span>
                        )}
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
                        {(matchSummary?.venueDetail || selectedMatch.venue) && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-slate-800 text-slate-300 text-[10px]">
                            <MapPin className="w-3 h-3 text-emerald-400" />
                            {matchSummary?.venueDetail || selectedMatch.venue}
                            {matchSummary?.attendance
                              ? ` • ${matchSummary.attendance.toLocaleString()} fans`
                              : ''}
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

                      {selectedMatch.headline && (
                        <p className="text-xs text-slate-400 mt-1.5">
                          {selectedMatch.headline}
                        </p>
                      )}
                    </div>

                    {/* Exclusive Match Detail Sub-Tabs (Only active tab shows below!) */}
                    <div className="flex items-center gap-1.5 bg-slate-950 p-1.5 rounded-xl overflow-x-auto no-scrollbar">
                      <button
                        onClick={() => setMatchDetailTab('events')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer shrink-0 ${
                          matchDetailTab === 'events'
                            ? 'bg-emerald-600 text-white'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {selectedMatch.sport === 'basketball'
                          ? `🏀 Plays & Fouls (${activeKeyEvents.length})`
                          : `⚽ Timeline & Fouls (${activeKeyEvents.length})`}
                      </button>
                      <button
                        onClick={() => setMatchDetailTab('lineups')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer shrink-0 ${
                          matchDetailTab === 'lineups'
                            ? 'bg-emerald-600 text-white'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        📋 Lineups & Form
                        {rosterPlayerCount > 0 ? ` (${rosterPlayerCount})` : ''}
                      </button>
                      <button
                        onClick={() => setMatchDetailTab('stats')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer shrink-0 ${
                          matchDetailTab === 'stats'
                            ? 'bg-emerald-600 text-white'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        📊 {selectedMatch.status === 'UPCOMING' ? 'Pre-Match Stats' : 'Match Stats'}
                        {activeHomeStats.length > 0 ? ` (${activeHomeStats.length})` : ''}
                      </button>
                      <button
                        onClick={() => setMatchDetailTab('predict')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer shrink-0 ${
                          matchDetailTab === 'predict'
                            ? 'bg-emerald-600 text-white'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        🔮 Predict & H2H
                      </button>
                      <button
                        onClick={() => setMatchDetailTab('chat')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer shrink-0 ${
                          matchDetailTab === 'chat'
                            ? 'bg-emerald-600 text-white'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        💬 Live Chat
                      </button>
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

                  {/* Period / Set Linescores + Instant Quick Match Stat Strip */}
                  {(activeHomeLinescores.length > 0 || quickStatPills.length > 0) && (
                    <div className="space-y-2.5">
                      {activeHomeLinescores.length > 0 && activeAwayLinescores.length > 0 && (
                        <div className="p-3 rounded-xl bg-slate-950/60 overflow-x-auto no-scrollbar">
                          <div className="grid grid-cols-[minmax(120px,1fr)_auto] items-center gap-y-1.5 gap-x-4 text-xs">
                            <span className="font-bold text-slate-200 truncate">
                              {selectedMatch.homeTeam.shortName}
                            </span>
                            <div className="flex items-center gap-1.5 font-mono">
                              {activeHomeLinescores.map((val, i) => (
                                <span
                                  key={`hl-${i}`}
                                  className="px-2 py-0.5 rounded bg-slate-900/90 text-slate-200 font-bold"
                                >
                                  <span className="text-[9px] text-slate-400 mr-1">
                                    {selectedMatch.sport === 'tennis' ? `S${i + 1}` : `Q${i + 1}`}
                                  </span>
                                  {val}
                                </span>
                              ))}
                              <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400 font-extrabold">
                                T {selectedMatch.homeTeam.score ?? '-'}
                              </span>
                            </div>

                            <span className="font-bold text-slate-200 truncate">
                              {selectedMatch.awayTeam.shortName}
                            </span>
                            <div className="flex items-center gap-1.5 font-mono">
                              {activeAwayLinescores.map((val, i) => (
                                <span
                                  key={`al-${i}`}
                                  className="px-2 py-0.5 rounded bg-slate-900/90 text-slate-200 font-bold"
                                >
                                  <span className="text-[9px] text-slate-400 mr-1">
                                    {selectedMatch.sport === 'tennis' ? `S${i + 1}` : `Q${i + 1}`}
                                  </span>
                                  {val}
                                </span>
                              ))}
                              <span className="px-2 py-0.5 rounded bg-sky-500/15 text-sky-400 font-extrabold">
                                T {selectedMatch.awayTeam.score ?? '-'}
                              </span>
                            </div>
                          </div>
                        </div>
                      )}

                      {quickStatPills.length > 0 && (
                        <div className="flex flex-wrap items-center gap-2">
                          {quickStatPills.map((chip) => (
                            <button
                              key={chip.label}
                              onClick={() => setMatchDetailTab(chip.targetTab)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-950/70 hover:bg-slate-950 text-[11px] transition cursor-pointer"
                            >
                              <span className="text-slate-400 font-semibold">
                                {chip.label}:
                              </span>
                              <span className="font-mono font-extrabold text-emerald-400">
                                {chip.value}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* SUB-TAB 1: STANDARD TIMELINE (GOALS + ASSISTS, 19' SUBS IN/OUT, CARDS) & FOULS */}
                  {matchDetailTab === 'events' && (
                    <StandardMatchTimeline
                      match={selectedMatch}
                      summary={matchSummary}
                      keyEvents={activeKeyEvents}
                      isLoadingSummary={isLoadingSummary}
                      timelineFilter={timelineFilter}
                      onFilterChange={setTimelineFilter}
                      onJumpToTab={(t) => setMatchDetailTab(t)}
                    />
                  )}

                  {/* SUB-TAB: WIN PREDICTION VS HEAD-TO-HEAD */}
                  {matchDetailTab === 'predict' && (
                    <PredictAndH2HSection
                      match={selectedMatch}
                      summary={matchSummary}
                      isLoadingSummary={isLoadingSummary}
                    />
                  )}

                  {/* SUB-TAB 2: LINEUPS, BOXSCORES, H2H, LEADERS & FORM */}
                  {matchDetailTab === 'lineups' && (
                    <div className="space-y-4">
                      {isLoadingSummary && !matchSummary ? (
                        <div className="p-6 rounded-xl bg-slate-950/70 flex justify-center">
                          <ArenaLoader size="sm" label="Loading lineups, squads, H2H & form..." />
                        </div>
                      ) : (
                        <>
                          {/* Head-to-Head History */}
                          {matchSummary?.h2h && (
                            <div className="p-4 rounded-xl bg-slate-950/70 space-y-2.5">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <p className="text-xs font-extrabold text-slate-100">
                                  Head-to-Head Meetings
                                </p>
                                <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 text-[11px] font-bold">
                                  {matchSummary.h2h.summary}
                                </span>
                              </div>
                              <div className="space-y-1.5">
                                {matchSummary.h2h.events.map((ev) => (
                                  <div
                                    key={ev.id}
                                    className="flex items-center justify-between gap-2 text-xs py-2 px-3 rounded-lg bg-slate-900/70"
                                  >
                                    <span className="text-[11px] text-slate-400 font-mono shrink-0">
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
                            </div>
                          )}

                          {/* Last 5 Match Form */}
                          {((matchSummary?.homeForm && matchSummary.homeForm.length > 0) ||
                            (matchSummary?.awayForm && matchSummary.awayForm.length > 0)) && (
                            <div className="p-4 rounded-xl bg-slate-950/70 grid grid-cols-1 md:grid-cols-2 gap-4">
                              {[
                                {
                                  team: selectedMatch.homeTeam,
                                  form: matchSummary?.homeForm || [],
                                },
                                {
                                  team: selectedMatch.awayTeam,
                                  form: matchSummary?.awayForm || [],
                                },
                              ].map(({ team, form }) => (
                                <div key={team.name} className="space-y-2">
                                  <p className="text-xs font-extrabold text-slate-100">
                                    {team.name} — Last 5 Games
                                  </p>
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    {form.map((f, idx) => (
                                      <span
                                        key={`${team.shortName}-form-${idx}`}
                                        className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold ${
                                          f.result === 'W'
                                            ? 'bg-emerald-500/20 text-emerald-400'
                                            : f.result === 'L'
                                            ? 'bg-rose-500/20 text-rose-400'
                                            : 'bg-amber-500/20 text-amber-300'
                                        }`}
                                        title={`vs ${f.opponent}: ${f.score}`}
                                      >
                                        <span>{f.result}</span>
                                        <span className="font-mono opacity-90">{f.score}</span>
                                        {f.opponent && (
                                          <span className="opacity-75">{f.opponent}</span>
                                        )}
                                      </span>
                                    ))}
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}

                          {/* Key Players / Stat Leaders */}
                          {matchSummary?.leaders && matchSummary.leaders.length > 0 && (
                            <div className="p-4 rounded-xl bg-slate-950/70 space-y-2.5">
                              <p className="text-xs font-extrabold text-slate-100">
                                {selectedMatch.status === 'UPCOMING'
                                  ? 'Key Players to Watch (Season Leaders)'
                                  : 'Top Performers'}
                              </p>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                {matchSummary.leaders.map((ld, idx) => (
                                  <div
                                    key={`${ld.teamShort}-${ld.category}-${idx}`}
                                    className="flex items-center justify-between gap-2 text-xs py-2 px-3 rounded-lg bg-slate-900/70"
                                  >
                                    <div className="min-w-0">
                                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-400 mr-1.5">
                                        {ld.teamShort} • {ld.category}
                                      </span>
                                      <p className="font-bold text-slate-100 truncate">
                                        {ld.playerName}
                                      </p>
                                    </div>
                                    <span className="font-mono text-[11px] font-bold text-sky-400 shrink-0">
                                      {ld.displayValue}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Formations, Starting Lineups / Starting 5 / Active Squads & Player Stats */}
                          {matchSummary?.homeRoster || matchSummary?.awayRoster ? (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              {[matchSummary.homeRoster, matchSummary.awayRoster].map(
                                (roster, rIdx) =>
                                  roster && (
                                    <div
                                      key={roster.teamId || rIdx}
                                      className="p-4 rounded-xl bg-slate-950/70 space-y-3"
                                    >
                                      <div className="flex flex-wrap items-center justify-between gap-2">
                                        <span className="text-xs font-extrabold text-slate-100">
                                          {roster.teamName}
                                        </span>
                                        {roster.formation ? (
                                          <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 font-mono text-[11px] font-bold">
                                            {roster.formation}
                                          </span>
                                        ) : roster.isProbableSquad ? (
                                          <span className="px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-300 text-[10px] font-bold">
                                            Expected Squad • XI ~60m Pre-Match
                                          </span>
                                        ) : null}
                                      </div>

                                      <div className="space-y-1 max-h-105 overflow-y-auto pr-1">
                                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                          {roster.isProbableSquad
                                            ? `Active Squad (${roster.starters.length})`
                                            : selectedMatch.sport === 'basketball'
                                            ? `Starting 5 (${roster.starters.length})`
                                            : `Starting XI (${roster.starters.length})`}
                                        </p>
                                        {roster.starters.map((p) => (
                                          <div
                                            key={p.id}
                                            className="flex items-center justify-between gap-2 text-xs py-1.5 px-2.5 rounded-lg bg-slate-900/70"
                                          >
                                            <div className="flex items-center gap-2 min-w-0">
                                              <span className="font-mono text-[11px] font-bold text-emerald-400 w-6 shrink-0">
                                                #{p.jersey || '-'}
                                              </span>
                                              <span className="font-semibold text-slate-100 truncate">
                                                {p.name}
                                              </span>
                                            </div>
                                            <div className="flex items-center gap-1.5 shrink-0">
                                              {p.statLine && (
                                                <span className="px-1.5 py-0.5 rounded bg-emerald-500/10 font-mono text-[10px] font-bold text-emerald-400">
                                                  {p.statLine}
                                                </span>
                                              )}
                                              {p.goals > 0 && (
                                                <span className="text-[11px]">
                                                  {'⚽'.repeat(p.goals)}
                                                </span>
                                              )}
                                              {p.yellowCards > 0 && (
                                                <span className="text-[11px]">🟨</span>
                                              )}
                                              {p.redCards > 0 && (
                                                <span className="text-[11px]">🟥</span>
                                              )}
                                              {p.subbedOut && (
                                                <span className="text-[10px] font-bold text-rose-400">
                                                  ▼ {p.subClock || 'Sub'}
                                                </span>
                                              )}
                                              {p.position && (
                                                <span className="px-1.5 py-0.5 rounded bg-slate-800 text-[10px] font-mono text-slate-400">
                                                  {p.position}
                                                </span>
                                              )}
                                            </div>
                                          </div>
                                        ))}
                                      </div>

                                      {roster.subs.length > 0 && (
                                        <div className="space-y-1 pt-2 max-h-85 overflow-y-auto pr-1">
                                          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                            {selectedMatch.sport === 'basketball'
                                              ? `Bench & Boxscore (${roster.subs.length})`
                                              : `Substitutes Bench (${roster.subs.length})`}
                                          </p>
                                          {roster.subs.map((p) => (
                                            <div
                                              key={p.id}
                                              className="flex items-center justify-between gap-2 text-xs py-1.5 px-2.5 rounded-lg bg-slate-900/40"
                                            >
                                              <div className="flex items-center gap-2 min-w-0">
                                                <span className="font-mono text-[11px] font-bold text-slate-400 w-6 shrink-0">
                                                  #{p.jersey || '-'}
                                                </span>
                                                <span className="font-medium text-slate-200 truncate">
                                                  {p.name}
                                                </span>
                                              </div>
                                              <div className="flex items-center gap-1.5 shrink-0">
                                                {p.statLine && (
                                                  <span className="px-1.5 py-0.5 rounded bg-slate-800 font-mono text-[10px] font-bold text-slate-300">
                                                    {p.statLine}
                                                  </span>
                                                )}
                                                {p.goals > 0 && (
                                                  <span className="text-[11px]">
                                                    {'⚽'.repeat(p.goals)}
                                                  </span>
                                                )}
                                                {p.yellowCards > 0 && (
                                                  <span className="text-[11px]">🟨</span>
                                                )}
                                                {p.redCards > 0 && (
                                                  <span className="text-[11px]">🟥</span>
                                                )}
                                                {p.subbedIn && selectedMatch.sport === 'football' && (
                                                  <span className="text-[10px] font-bold text-emerald-400">
                                                    ▲ {p.subClock || 'In'}
                                                  </span>
                                                )}
                                                {p.position && (
                                                  <span className="px-1.5 py-0.5 rounded bg-slate-800 text-[10px] font-mono text-slate-400">
                                                    {p.position}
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
                            </div>
                          ) : selectedMatch.sport === 'tennis' ? (
                            <div className="p-5 rounded-xl bg-slate-950/70 space-y-2 text-xs">
                              <p className="font-extrabold text-slate-100">
                                {selectedMatch.league}
                                {selectedMatch.roundName ? ` • ${selectedMatch.roundName}` : ''}
                              </p>
                              <p className="text-slate-300">
                                {selectedMatch.homeTeam.name} vs {selectedMatch.awayTeam.name}
                              </p>
                              {selectedMatch.venue && (
                                <p className="text-slate-400">Court: {selectedMatch.venue}</p>
                              )}
                              {selectedMatch.headline && (
                                <p className="text-emerald-400 font-semibold">
                                  {selectedMatch.headline}
                                </p>
                              )}
                            </div>
                          ) : (
                            <p className="p-5 rounded-xl bg-slate-950/70 text-xs text-slate-400 text-center">
                              Starting lineups and formations are unavailable for this fixture right now.
                            </p>
                          )}

                          {/* Injury Report */}
                          {matchSummary?.injuries && matchSummary.injuries.length > 0 && (
                            <div className="p-4 rounded-xl bg-slate-950/70 space-y-2.5">
                              <p className="text-xs font-extrabold text-rose-400">
                                Injuries & Availability Report ({matchSummary.injuries.length})
                              </p>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                {matchSummary.injuries.map((inj, idx) => (
                                  <div
                                    key={`${inj.playerName}-${idx}`}
                                    className="flex items-center justify-between gap-2 text-xs py-2 px-3 rounded-lg bg-slate-900/70"
                                  >
                                    <div className="min-w-0">
                                      <p className="font-bold text-slate-100 truncate">
                                        {inj.playerName}{' '}
                                        {inj.position ? `(${inj.position})` : ''}
                                      </p>
                                      <p className="text-[11px] text-slate-400 truncate">
                                        {inj.teamName}
                                        {inj.detail ? ` • ${inj.detail}` : ''}
                                      </p>
                                    </div>
                                    <span className="px-2 py-0.5 rounded bg-rose-500/15 text-rose-400 text-[10px] font-bold shrink-0">
                                      {inj.status}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  )}

                  {/* SUB-TAB 3: REAL-TIME TEAM STATS & PRE-MATCH COMPARISON */}
                  {matchDetailTab === 'stats' && (
                    <div className="p-4 rounded-xl bg-slate-950/70 space-y-3">
                      {isLoadingSummary && activeHomeStats.length === 0 ? (
                        <div className="py-4 flex justify-center">
                          <ArenaLoader size="sm" label="Loading live match statistics..." />
                        </div>
                      ) : activeHomeStats.length > 0 ? (
                        <>
                          <div className="flex items-center justify-between pb-2 text-xs font-extrabold">
                            <span className="text-emerald-400">
                              {selectedMatch.homeTeam.name}
                            </span>
                            <span className="text-[11px] uppercase tracking-wider text-slate-400">
                              {matchSummary?.isPreMatchStats
                                ? 'Pre-Match Season Comparison'
                                : 'Full Team Statistics'}
                            </span>
                            <span className="text-sky-400 text-right">
                              {selectedMatch.awayTeam.name}
                            </span>
                          </div>

                          {activeHomeStats.map((st) => {
                            const awayStat = activeAwayStats.find(
                              (a) => a.name === st.name
                            );
                            const parseBarNum = (val?: string): number => {
                              if (!val) return 0;
                              const n = parseFloat(val);
                              return Number.isNaN(n) ? 0 : Math.max(0, n);
                            };
                            const homeNum = parseBarNum(st.value);
                            const awayNum = parseBarNum(awayStat?.value);
                            const total = homeNum + awayNum;
                            const homePct =
                              total > 0 ? Math.round((homeNum / total) * 100) : 50;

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
                          })}

                          {matchSummary?.officials && matchSummary.officials.length > 0 && (
                            <p className="pt-2 text-[11px] text-slate-400">
                              Officials: {matchSummary.officials.join(' • ')}
                            </p>
                          )}
                        </>
                      ) : (
                        <p className="text-xs text-slate-400 text-center py-4">
                          Team statistics are not available for this fixture yet.
                        </p>
                      )}
                    </div>
                  )}

                  {/* SUB-TAB 4: INTERACTIVE LIVE MATCH CHAT & FAN POLL */}
                  {matchDetailTab === 'chat' && (
                    <MatchLiveChat
                      match={selectedMatch}
                      keyEvents={activeKeyEvents}
                    />
                  )}

                  {/* SUB-TAB 5: MATCH VIDEO HIGHLIGHTS & GOAL CLIPS */}
                  {matchDetailTab === 'clips' && (
                    <div className="space-y-3">
                      {isLoadingMatchClips ? (
                        <div className="p-6 rounded-xl bg-slate-950/70 flex justify-center">
                          <ArenaLoader size="sm" label="Finding match highlights..." />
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

                  {/* SUB-TAB 4: STREAM LINES & CUSTOM URL INPUT */}
                  {matchDetailTab === 'servers' && (
                    <div className="space-y-4">
                      <p className="text-xs text-slate-400 bg-slate-950/60 p-3 rounded-xl leading-relaxed">
                        Official live stadium broadcasts are carried by{' '}
                        <span className="font-bold text-slate-200">
                          {selectedMatch.officialBroadcasters?.length
                            ? selectedMatch.officialBroadcasters.join(', ')
                            : 'licensed regional broadcasters'}
                        </span>
                        . Search for free official YouTube Live streams below or paste your own `.m3u8`, YouTube Live, or Twitch link to watch directly in the player. (General 24/7 sports networks live under the{' '}
                        <span className="font-bold text-emerald-400">24/7 Sports TV</span> tab.)
                      </p>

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
                          className="flex-1 min-w-55 px-3.5 py-2.5 rounded-xl bg-slate-950 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none"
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
              <div className="rounded-2xl bg-slate-900/90 overflow-hidden flex flex-col max-h-190">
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

                {/* Horizontally Scrollable + Searchable 115+ League Selector inside Live Arena */}
                <div className="px-4 pb-3">
                  {renderLeagueSelector(
                    availableLeaguesForSport,
                    selectedArenaLeague,
                    setSelectedArenaLeague,
                    undefined,
                    'All Leagues',
                    true
                  )}
                </div>

                <div className="overflow-y-auto px-3 pb-3 space-y-2">
                  {(isLoadingMatches && matches.length === 0) ||
                  (isLoadingLeagueFixtures && filteredMatches.length === 0) ? (
                    <div className="p-8 flex justify-center">
                      <ArenaLoader
                        size="md"
                        label={
                          selectedArenaLeague !== 'all'
                            ? `Loading ${availableLeaguesForSport.find((l) => l.id === selectedArenaLeague)?.name || selectedArenaLeague} fixtures...`
                            : 'Loading live matches...'
                        }
                      />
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
                            <span className="font-bold truncate max-w-47.5">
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

                          {((match.keyEvents &&
                            match.keyEvents.some(
                              (e) =>
                                e.isScoring ||
                                e.type === 'card' ||
                                e.type === 'red-card' ||
                                e.type === 'substitution'
                            )) ||
                            (match.yellowCardCount ?? 0) > 0 ||
                            (match.redCardCount ?? 0) > 0 ||
                            match.homeFouls !== undefined) && (
                            <div className="mb-2.5 flex flex-wrap gap-1 text-[10px] font-semibold">
                              {(match.keyEvents || [])
                                .filter((e) => e.isScoring)
                                .map((e) => (
                                  <span
                                    key={e.id}
                                    className="px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-400"
                                  >
                                    ⚽ {e.clock} {e.playerName}
                                  </span>
                                ))}
                              {(match.yellowCardCount ?? 0) > 0 && (
                                <span className="px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-300 font-bold">
                                  🟨 {match.yellowCardCount}
                                </span>
                              )}
                              {(match.redCardCount ?? 0) > 0 && (
                                <span className="px-2 py-0.5 rounded-md bg-rose-500/20 text-rose-400 font-bold">
                                  🟥 {match.redCardCount}
                                </span>
                              )}
                              {match.homeFouls !== undefined && match.awayFouls !== undefined && (
                                <span className="px-2 py-0.5 rounded-md bg-slate-800 text-slate-300">
                                  ⚠️ {match.homeFouls}-{match.awayFouls} Fouls
                                </span>
                              )}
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
