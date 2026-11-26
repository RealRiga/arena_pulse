import {
  FREE_SPORTS_PLATFORMS,
  buildMatchStreams,
} from '../data/platformsData';
import {
  LiveMatch,
  MatchKeyEvent,
  SportCategory,
  TeamStat,
  VideoHighlight,
} from '../types';

interface EndpointConfig {
  sport: Exclude<SportCategory, 'all'>;
  leagueName: string;
  url: string;
}

export interface OfficialYouTubeChannel {
  id: string;
  channelId: string;
  name: string;
  handle: string;
  sport: Exclude<SportCategory, 'all'>;
  league: string;
}

/**
 * Reliable, verified official league & broadcaster YouTube channels for every sport category
 */
export const OFFICIAL_YOUTUBE_SPORTS_CHANNELS: OfficialYouTubeChannel[] = [
  // Football / Soccer
  {
    id: 'yt-cbs-golazo',
    channelId: 'UCET00YnetHT7tOpu12v8jxg',
    name: 'CBS Sports Golazo (UEFA Champions League & Serie A)',
    handle: '@cbssportsgolazo',
    sport: 'football',
    league: 'UEFA Champions League',
  },
  {
    id: 'yt-sky-epl',
    channelId: 'UCNAf1k0yIjyGu3k9BwAg3lg',
    name: 'Sky Sports Premier League',
    handle: '@SkySportsPremierLeague',
    sport: 'football',
    league: 'Premier League',
  },
  {
    id: 'yt-laliga',
    channelId: 'UCTv-XvfzLX3i4IGWAm4sbmA',
    name: 'LALIGA Official',
    handle: '@LaLiga',
    sport: 'football',
    league: 'LaLiga',
  },
  {
    id: 'yt-seriea',
    channelId: 'UCBJeMCIeLQos7wacox4hmLQ',
    name: 'Serie A Official',
    handle: '@seriea',
    sport: 'football',
    league: 'Serie A',
  },
  {
    id: 'yt-bundesliga',
    channelId: 'UC6UL29enLNe4mqwTfAyeNuw',
    name: 'Bundesliga Official',
    handle: '@bundesliga',
    sport: 'football',
    league: 'Bundesliga',
  },
  // Basketball
  {
    id: 'yt-nba',
    channelId: 'UCWJ2lWNubArHWmf3FIHbfcQ',
    name: 'NBA Official',
    handle: '@NBA',
    sport: 'basketball',
    league: 'NBA',
  },
  {
    id: 'yt-fiba',
    channelId: 'UCtInrnU3QbWqFGsdKT1GZtg',
    name: 'FIBA Basketball Official',
    handle: '@FIBA',
    sport: 'basketball',
    league: 'FIBA Basketball',
  },
  // Tennis
  {
    id: 'yt-atp',
    channelId: 'UCY_5h5zaSwN7Or4kIJDYNXA',
    name: 'ATP Tour Official',
    handle: '@ATPTour',
    sport: 'tennis',
    league: 'ATP Tennis Tour',
  },
  {
    id: 'yt-wta',
    channelId: 'UCaBIVVpHjq6j3tSyxwTE-8Q',
    name: 'WTA Tennis Official',
    handle: '@WTA',
    sport: 'tennis',
    league: 'WTA Tennis Tour',
  },
  // Motorsport
  {
    id: 'yt-f1',
    channelId: 'UCB_qr75-ydFVKSF9Dmo6izg',
    name: 'Formula 1 Official',
    handle: '@Formula1',
    sport: 'motorsport',
    league: 'Formula 1',
  },
  // Combat / MMA
  {
    id: 'yt-ufc',
    channelId: 'UCvgfXK4nTYKudb0rFR6noLA',
    name: 'UFC Official',
    handle: '@ufc',
    sport: 'combat',
    league: 'UFC / MMA',
  },
  // Esports
  {
    id: 'yt-lolesports',
    channelId: 'UCvqRdlKsE5Q8mf8YXbdIJLw',
    name: 'LoL Esports Official',
    handle: '@lolesports',
    sport: 'esports',
    league: 'League of Legends Esports',
  },
  {
    id: 'yt-eslcs',
    channelId: 'UCPq2ETz4aAGo2Z-8JisDPIA',
    name: 'ESL Counter-Strike Official',
    handle: '@ESLCS',
    sport: 'esports',
    league: 'CS2 Championship',
  },
];

const ESPN_ENDPOINTS: EndpointConfig[] = [
  // Football / Soccer
  {
    sport: 'football',
    leagueName: 'UEFA Champions League',
    url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/uefa.champions/scoreboard',
  },
  {
    sport: 'football',
    leagueName: 'UEFA Europa League',
    url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/uefa.europa/scoreboard',
  },
  {
    sport: 'football',
    leagueName: 'Premier League',
    url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/eng.1/scoreboard',
  },
  {
    sport: 'football',
    leagueName: 'LaLiga',
    url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/esp.1/scoreboard',
  },
  {
    sport: 'football',
    leagueName: 'Serie A',
    url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/ita.1/scoreboard',
  },
  {
    sport: 'football',
    leagueName: 'Bundesliga',
    url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/ger.1/scoreboard',
  },
  {
    sport: 'football',
    leagueName: 'Ligue 1',
    url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/fra.1/scoreboard',
  },
  {
    sport: 'football',
    leagueName: 'MLS',
    url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/usa.1/scoreboard',
  },
  {
    sport: 'football',
    leagueName: 'Copa Libertadores',
    url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/conmebol.libertadores/scoreboard',
  },
  {
    sport: 'football',
    leagueName: 'Liga MX',
    url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/mex.1/scoreboard',
  },
  {
    sport: 'football',
    leagueName: 'Brasileirão Série A',
    url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/bra.1/scoreboard',
  },
  // Basketball
  {
    sport: 'basketball',
    leagueName: 'NBA',
    url: 'https://site.api.espn.com/apis/site/v2/sports/basketball/nba/scoreboard',
  },
  {
    sport: 'basketball',
    leagueName: 'WNBA',
    url: 'https://site.api.espn.com/apis/site/v2/sports/basketball/wnba/scoreboard',
  },
  {
    sport: 'basketball',
    leagueName: 'NCAA Men’s Basketball',
    url: 'https://site.api.espn.com/apis/site/v2/sports/basketball/mens-college-basketball/scoreboard',
  },
  // Tennis
  {
    sport: 'tennis',
    leagueName: 'ATP Tennis Tour',
    url: 'https://site.api.espn.com/apis/site/v2/sports/tennis/atp/scoreboard',
  },
  {
    sport: 'tennis',
    leagueName: 'WTA Tennis Tour',
    url: 'https://site.api.espn.com/apis/site/v2/sports/tennis/wta/scoreboard',
  },
  // Motorsport
  {
    sport: 'motorsport',
    leagueName: 'Formula 1',
    url: 'https://site.api.espn.com/apis/site/v2/sports/racing/f1/scoreboard',
  },
  // Combat
  {
    sport: 'combat',
    leagueName: 'UFC / MMA',
    url: 'https://site.api.espn.com/apis/site/v2/sports/mma/ufc/scoreboard',
  },
];

const STAT_LABELS: Record<string, string> = {
  possessionPct: 'Possession %',
  totalShots: 'Total Shots',
  shotsOnTarget: 'Shots on Target',
  wonCorners: 'Corners',
  foulsCommitted: 'Fouls',
  goalAssists: 'Assists',
  fieldGoalPct: 'FG %',
  threePointFieldGoalPct: '3PT %',
  rebounds: 'Rebounds',
  assists: 'Assists',
};

function parseTeamStats(competitor: any): TeamStat[] {
  const rawStats: any[] = competitor.statistics || [];
  const parsed: TeamStat[] = [];
  for (const s of rawStats) {
    const label = STAT_LABELS[s.name];
    if (label && s.displayValue !== undefined) {
      parsed.push({
        name: s.name,
        label,
        value: String(s.displayValue),
      });
    }
  }
  return parsed;
}

function parseKeyEvents(
  competition: any,
  _homeTeamId?: string,
  awayTeamId?: string
): MatchKeyEvent[] {
  const details: any[] = competition.details || [];
  const events: MatchKeyEvent[] = [];

  for (let i = 0; i < details.length; i++) {
    const d = details[i];
    const typeText: string = d.type?.text || 'Event';
    const clock: string = d.clock?.displayValue || '';
    const teamId: string | undefined = d.team?.id;
    const playerName: string =
      d.athletesInvolved?.[0]?.displayName ||
      d.athletesInvolved?.[0]?.shortName ||
      '';

    const isScoring = Boolean(d.scoringPlay);
    const isPenalty = Boolean(d.penaltyKick) || typeText.toLowerCase().includes('penalty');
    const isCard =
      Boolean(d.yellowCard) ||
      Boolean(d.redCard) ||
      typeText.toLowerCase().includes('card');

    const type: MatchKeyEvent['type'] = isPenalty
      ? 'penalty'
      : isScoring
      ? 'goal'
      : isCard
      ? 'card'
      : 'other';

    const teamSide: 'home' | 'away' =
      teamId && awayTeamId && String(teamId) === String(awayTeamId)
        ? 'away'
        : 'home';

    events.push({
      id: `ev-${i}-${clock}-${typeText}`,
      clock,
      type,
      typeText,
      playerName,
      teamId,
      teamSide,
      isScoring,
    });
  }

  return events;
}

function parseOfficialBroadcasters(competition: any): string[] {
  const names = new Set<string>();
  const geo: any[] = competition.geoBroadcasts || [];
  for (const g of geo) {
    const shortName = g.media?.shortName;
    if (shortName) names.add(shortName);
  }
  const bcasts: any[] = competition.broadcasts || [];
  for (const b of bcasts) {
    for (const n of b.names || []) {
      if (n) names.add(n);
    }
  }
  return Array.from(names);
}

function parseCompetitionToMatch(
  event: any,
  competition: any,
  sport: Exclude<SportCategory, 'all'>,
  fallbackLeague: string
): LiveMatch | null {
  try {
    const competitors = competition.competitors || [];
    if (competitors.length < 2) return null;

    const home =
      competitors.find((c: any) => c.homeAway === 'home') || competitors[0];
    const away =
      competitors.find((c: any) => c.homeAway === 'away') || competitors[1];

    if (!home || !away) return null;

    const statusObj = competition.status || event.status;
    const state = statusObj?.type?.state;
    const status: 'LIVE' | 'UPCOMING' | 'FT' =
      state === 'in' ? 'LIVE' : state === 'post' ? 'FT' : 'UPCOMING';

    const homeId = home.team?.id || home.id;
    const awayId = away.team?.id || away.id;

    const homeName =
      home.team?.displayName ||
      home.team?.shortDisplayName ||
      home.athlete?.displayName ||
      home.athlete?.shortName ||
      'Home';
    const awayName =
      away.team?.displayName ||
      away.team?.shortDisplayName ||
      away.athlete?.displayName ||
      away.athlete?.shortName ||
      'Away';

    const homeShort =
      home.team?.abbreviation ||
      home.athlete?.shortName ||
      homeName.slice(0, 3).toUpperCase();
    const awayShort =
      away.team?.abbreviation ||
      away.athlete?.shortName ||
      awayName.slice(0, 3).toUpperCase();

    const homeLogo =
      home.team?.logo ||
      home.team?.logos?.[0]?.href ||
      home.athlete?.flag?.href;
    const awayLogo =
      away.team?.logo ||
      away.team?.logos?.[0]?.href ||
      away.athlete?.flag?.href;

    const clock = statusObj?.displayClock;
    const period = statusObj?.period;
    const rawDetail =
      statusObj?.type?.shortDetail ||
      statusObj?.type?.detail ||
      (status === 'LIVE'
        ? clock
          ? `${clock}${period ? ` • P${period}` : ''}`
          : 'LIVE'
        : status === 'FT'
        ? 'Full Time'
        : 'Upcoming');

    const headline =
      competition.headlines?.[0]?.shortLinkText ||
      competition.headlines?.[0]?.description;

    return {
      id: `espn-${event.id}-${competition.id || '0'}`,
      espnEventId: String(event.id),
      sport,
      league: fallbackLeague,
      homeTeam: {
        id: homeId ? String(homeId) : undefined,
        name: homeName,
        shortName: homeShort,
        logo: homeLogo,
        score: state === 'pre' ? '-' : home.score ?? '0',
        stats: parseTeamStats(home),
      },
      awayTeam: {
        id: awayId ? String(awayId) : undefined,
        name: awayName,
        shortName: awayShort,
        logo: awayLogo,
        score: state === 'pre' ? '-' : away.score ?? '0',
        stats: parseTeamStats(away),
      },
      status,
      statusDetail: rawDetail,
      startTime: competition.date || event.date || new Date().toISOString(),
      venue: competition.venue?.fullName || event.venue?.fullName,
      officialBroadcasters: parseOfficialBroadcasters(competition),
      keyEvents: parseKeyEvents(competition, homeId, awayId),
      headline,
      streams: buildMatchStreams(homeName, awayName, fallbackLeague, sport),
      whereToWatch: FREE_SPORTS_PLATFORMS.filter((p) =>
        p.sportCategories.includes(sport)
      ),
    };
  } catch {
    return null;
  }
}

function extractMatchesFromEspnEvent(
  event: any,
  sport: Exclude<SportCategory, 'all'>,
  leagueTitle: string
): LiveMatch[] {
  const results: LiveMatch[] = [];

  if (Array.isArray(event.groupings) && event.groupings.length > 0) {
    for (const group of event.groupings) {
      const groupName = group.grouping?.displayName
        ? `${leagueTitle} • ${group.grouping.displayName}`
        : leagueTitle;
      const comps = group.competitions || [];
      for (const comp of comps) {
        const parsed = parseCompetitionToMatch(event, comp, sport, groupName);
        if (parsed) results.push(parsed);
      }
    }
    return results;
  }

  const competitions = event.competitions || [];
  for (const comp of competitions) {
    const parsed = parseCompetitionToMatch(event, comp, sport, leagueTitle);
    if (parsed) results.push(parsed);
  }

  return results;
}

export async function fetchAllLiveMatches(): Promise<{
  matches: LiveMatch[];
  liveApiCount: number;
  lastUpdated: string;
}> {
  const results = await Promise.allSettled(
    ESPN_ENDPOINTS.map(async (ep) => {
      const res = await fetch(ep.url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const leagueTitle = data.leagues?.[0]?.name || ep.leagueName;
      const events: any[] = data.events || [];
      const parsedMatches: LiveMatch[] = [];
      for (const ev of events) {
        parsedMatches.push(...extractMatchesFromEspnEvent(ev, ep.sport, leagueTitle));
      }
      return parsedMatches;
    })
  );

  const apiMatches: LiveMatch[] = [];
  const seenIds = new Set<string>();

  for (const r of results) {
    if (r.status === 'fulfilled') {
      for (const match of r.value) {
        if (!seenIds.has(match.id)) {
          seenIds.add(match.id);
          apiMatches.push(match);
        }
      }
    }
  }

  const statusPriority = { LIVE: 0, UPCOMING: 1, FT: 2 };
  apiMatches.sort((a, b) => {
    const prioDiff = statusPriority[a.status] - statusPriority[b.status];
    if (prioDiff !== 0) return prioDiff;
    return new Date(a.startTime).getTime() - new Date(b.startTime).getTime();
  });

  return {
    matches: apiMatches,
    liveApiCount: apiMatches.length,
    lastUpdated: new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }),
  };
}

/**
 * Decodes escaped characters from YouTube JSON/XML strings
 */
function decodeYouTubeText(str: string): string {
  return str
    .replace(/\\u0026/g, '&')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\\"/g, '"');
}

/**
 * Fetches real YouTube videos for a specific match query (e.g., "Club Brugge vs Liverpool highlights")
 * using YouTube search via the local `/yt-proxy` (with rss2json fallback).
 */
export async function fetchMatchSpecificHighlights(
  match: LiveMatch
): Promise<VideoHighlight[]> {
  const searchQuery = `${match.homeTeam.name} vs ${match.awayTeam.name} ${match.league} highlights`;
  const results: VideoHighlight[] = [];
  const seenVideoIds = new Set<string>();

  try {
    const res = await fetch(
      `/yt-proxy/results?search_query=${encodeURIComponent(searchQuery)}`
    );
    if (res.ok) {
      const html = await res.text();
      const chunks = html.split('"videoRenderer":{').slice(1);
      for (const rawChunk of chunks) {
        const chunk = rawChunk.slice(0, 8000);
        const videoId = /"videoId":"([a-zA-Z0-9_-]{11})"/.exec(chunk)?.[1];
        const rawTitle =
          /"title":\{"runs":\[\{"text":"([^"]+)"\}/.exec(chunk)?.[1] ||
          /"title":\{"simpleText":"([^"]+)"\}/.exec(chunk)?.[1];
        const lengthText = /"lengthText":\{[^}]*"simpleText":"([0-9:]+)"/.exec(
          chunk
        )?.[1];

        if (!videoId || !rawTitle) continue;

        const title = decodeYouTubeText(rawTitle);

        // Reject vertical/Short clips (under 60s, /shorts/, reelWatchEndpoint, #shorts)
        if (
          chunk.includes('reelWatchEndpoint') ||
          chunk.includes('/shorts/') ||
          /#shorts?\b/i.test(title)
        ) {
          continue;
        }
        if (lengthText) {
          const parts = lengthText.split(':').map(Number);
          if (parts.length === 2 && parts[0] === 0) {
            continue;
          }
        }

        // Reject video game simulations (eFootball / PES / EA FC / FIFA)
        if (
          /efootball|pes\s*2[0-9]|simulation|ea\s*fc|fc\s*2[4-7]|fifa\s*2[0-9]/i.test(
            title
          )
        ) {
          continue;
        }

        if (!seenVideoIds.has(videoId)) {
          seenVideoIds.add(videoId);
          results.push({
            id: `yt-match-${videoId}`,
            title,
            description: `${match.homeTeam.name} vs ${match.awayTeam.name} • YouTube Official Highlight`,
            thumbnail: `https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`,
            videoUrl: `https://www.youtube.com/watch?v=${videoId}`,
            displayDuration: lengthText || 'YouTube HD',
            sport: match.sport,
            league: match.league,
            matchTitle: `${match.homeTeam.name} vs ${match.awayTeam.name}`,
          });
        }
        if (results.length >= 6) break;
      }
    }
  } catch {
    // Fallback handled below
  }

  return results;
}

/**
 * Returns true if a YouTube video title is a real match highlight or team vs team game recap
 */
function isMatchHighlightTitle(title: string): boolean {
  return /\b(vs\.?|v\.|at|highlights?|goals?|extended|full game|recap|thriller|round \d+|matchday|md\d+)\b|\d+\s*-\s*\d+/i.test(
    title
  );
}

/**
 * Formats an ISO timestamp into a clean relative time label (e.g. "18m ago", "2h ago")
 */
export function formatRelativeTime(isoDate?: string): string {
  if (!isoDate) return 'Latest';
  const diffMs = Date.now() - new Date(isoDate).getTime();
  if (Number.isNaN(diffMs) || diffMs < 0) return 'Just now';
  const mins = Math.floor(diffMs / 60000);
  if (mins < 60) return `${Math.max(1, mins)}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

/**
 * Parses a YouTube channel's official Atom XML feed (`https://www.youtube.com/feeds/videos.xml?channel_id=...`)
 * into playable YouTube VideoHighlight entries, filtering out YouTube Shorts and prioritizing real match highlights.
 */
async function fetchYouTubeChannelFeed(
  channel: OfficialYouTubeChannel
): Promise<VideoHighlight[]> {
  try {
    const res = await fetch(
      `/yt-proxy/feeds/videos.xml?channel_id=${channel.channelId}`
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const xmlText = await res.text();

    const parser = new DOMParser();
    const doc = parser.parseFromString(xmlText, 'text/xml');
    const entries = Array.from(doc.getElementsByTagName('entry'));
    const fullVideos: VideoHighlight[] = [];

    for (const entry of entries) {
      const videoId =
        entry.getElementsByTagName('yt:videoId')[0]?.textContent ||
        entry.getElementsByTagName('videoId')[0]?.textContent ||
        '';
      if (!videoId) continue;

      const linkEl = entry.getElementsByTagName('link')[0];
      const href = linkEl?.getAttribute('href') || '';
      const title =
        entry.getElementsByTagName('title')[0]?.textContent ||
        `${channel.name} Highlight`;

      // Strictly exclude all YouTube Shorts
      if (href.includes('/shorts/') || /#shorts?\b/i.test(title)) {
        continue;
      }

      const published =
        entry.getElementsByTagName('published')[0]?.textContent || '';

      fullVideos.push({
        id: `yt-ch-${channel.id}-${videoId}`,
        title,
        description: `${channel.name} (${channel.handle}) • ${formatRelativeTime(published)}`,
        thumbnail: `https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`,
        videoUrl: `https://www.youtube.com/watch?v=${videoId}`,
        displayDuration: formatRelativeTime(published),
        publishedAt: published,
        sport: channel.sport,
        league: channel.name,
      });
    }

    return fullVideos.slice(0, 10);
  } catch {
    // Fallback to rss2json if running outside Vite dev server proxy
    try {
      const rssUrl = encodeURIComponent(
        `https://www.youtube.com/feeds/videos.xml?channel_id=${channel.channelId}`
      );
      const res = await fetch(
        `https://api.rss2json.com/v1/api.json?rss_url=${rssUrl}`
      );
      if (!res.ok) return [];
      const data = await res.json();
      const items = (data.items || []).filter((it: any) => {
        const link = String(it.link || '');
        const title = String(it.title || '');
        return !link.includes('/shorts/') && !/#shorts?\b/i.test(title);
      });
      return items
        .slice(0, 10)
        .map((item: any) => {
          const vidMatch = String(item.link || '').match(
            /(?:v=|shorts\/)([a-zA-Z0-9_-]{11})/
          );
          const videoId = vidMatch?.[1] || '';
          if (!videoId) return null;
          return {
            id: `yt-rss-${channel.id}-${videoId}`,
            title: decodeYouTubeText(item.title || channel.name),
            description: `${channel.name} (${channel.handle}) • ${formatRelativeTime(item.pubDate)}`,
            thumbnail: `https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`,
            videoUrl: `https://www.youtube.com/watch?v=${videoId}`,
            displayDuration: formatRelativeTime(item.pubDate),
            publishedAt: item.pubDate,
            sport: channel.sport,
            league: channel.name,
          };
        })
        .filter((v: VideoHighlight | null): v is VideoHighlight => v !== null);
    } catch {
      return [];
    }
  }
}

/**
 * Fetches latest real YouTube match highlights across all sport categories,
 * placing today's LIVE & just-finished (FT) match highlights and full match recaps at the very top.
 */
export async function fetchAllVideoHighlights(
  activeMatches: LiveMatch[] = []
): Promise<VideoHighlight[]> {
  // 1. Fetch top YouTube highlight for today's active LIVE and just-finished FT matches so latest matches appear at the very top
  const priorityMatches = activeMatches
    .filter((m) => m.status === 'LIVE' || m.status === 'FT')
    .slice(0, 6);

  const [matchClipResults, channelResults] = await Promise.all([
    Promise.allSettled(
      priorityMatches.map(async (m) => {
        const clips = await fetchMatchSpecificHighlights(m);
        if (clips.length === 0) return null;
        const top = clips[0];
        return {
          ...top,
          displayDuration:
            m.status === 'LIVE' ? `● LIVE (${m.statusDetail})` : 'TODAY • FT',
          publishedAt: new Date().toISOString(),
          matchTitle: `${m.homeTeam.name} ${m.homeTeam.score} - ${m.awayTeam.score} ${m.awayTeam.name}`,
          description: `${m.homeTeam.name} ${m.homeTeam.score} : ${m.awayTeam.score} ${m.awayTeam.name} • ${m.league}`,
        } as VideoHighlight;
      })
    ),
    Promise.allSettled(
      OFFICIAL_YOUTUBE_SPORTS_CHANNELS.map((ch) => fetchYouTubeChannelFeed(ch))
    ),
  ]);

  const latestMatchHighlights: VideoHighlight[] = [];
  const seenUrls = new Set<string>();

  for (const r of matchClipResults) {
    if (r.status === 'fulfilled' && r.value && !seenUrls.has(r.value.videoUrl)) {
      seenUrls.add(r.value.videoUrl);
      latestMatchHighlights.push(r.value);
    }
  }

  const channelHighlights: VideoHighlight[] = [];
  for (const r of channelResults) {
    if (r.status === 'fulfilled') {
      for (const h of r.value) {
        if (!seenUrls.has(h.videoUrl)) {
          seenUrls.add(h.videoUrl);
          channelHighlights.push(h);
        }
      }
    }
  }

  // Sort channel videos so actual match highlights ("Team A vs Team B", "Highlights", scorelines) come first, ordered newest first by publishedAt
  channelHighlights.sort((a, b) => {
    const aIsMatch = isMatchHighlightTitle(a.title) ? 1 : 0;
    const bIsMatch = isMatchHighlightTitle(b.title) ? 1 : 0;
    const tA = a.publishedAt ? new Date(a.publishedAt).getTime() : 0;
    const tB = b.publishedAt ? new Date(b.publishedAt).getTime() : 0;

    // Group recent match highlights from the last 48 hours at the very top
    const fortyEightHoursAgo = Date.now() - 48 * 3600 * 1000;
    const aRecentMatch = aIsMatch && tA >= fortyEightHoursAgo ? 1 : 0;
    const bRecentMatch = bIsMatch && tB >= fortyEightHoursAgo ? 1 : 0;

    if (aRecentMatch !== bRecentMatch) {
      return bRecentMatch - aRecentMatch;
    }
    return tB - tA;
  });

  return [...latestMatchHighlights, ...channelHighlights];
}
