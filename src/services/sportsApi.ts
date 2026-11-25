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
  newsUrl?: string;
}

const ESPN_ENDPOINTS: EndpointConfig[] = [
  // Football / Soccer
  {
    sport: 'football',
    leagueName: 'UEFA Champions League',
    url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/uefa.champions/scoreboard',
    newsUrl: 'https://site.api.espn.com/apis/site/v2/sports/soccer/uefa.champions/news',
  },
  {
    sport: 'football',
    leagueName: 'UEFA Europa League',
    url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/uefa.europa/scoreboard',
    newsUrl: 'https://site.api.espn.com/apis/site/v2/sports/soccer/uefa.europa/news',
  },
  {
    sport: 'football',
    leagueName: 'Premier League',
    url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/eng.1/scoreboard',
    newsUrl: 'https://site.api.espn.com/apis/site/v2/sports/soccer/eng.1/news',
  },
  {
    sport: 'football',
    leagueName: 'LaLiga',
    url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/esp.1/scoreboard',
    newsUrl: 'https://site.api.espn.com/apis/site/v2/sports/soccer/esp.1/news',
  },
  {
    sport: 'football',
    leagueName: 'Serie A',
    url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/ita.1/scoreboard',
    newsUrl: 'https://site.api.espn.com/apis/site/v2/sports/soccer/ita.1/news',
  },
  {
    sport: 'football',
    leagueName: 'Bundesliga',
    url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/ger.1/scoreboard',
    newsUrl: 'https://site.api.espn.com/apis/site/v2/sports/soccer/ger.1/news',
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
    newsUrl: 'https://site.api.espn.com/apis/site/v2/sports/basketball/nba/news',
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
    newsUrl: 'https://site.api.espn.com/apis/site/v2/sports/racing/f1/news',
  },
  // Combat
  {
    sport: 'combat',
    leagueName: 'UFC / MMA',
    url: 'https://site.api.espn.com/apis/site/v2/sports/mma/ufc/scoreboard',
    newsUrl: 'https://site.api.espn.com/apis/site/v2/sports/mma/ufc/news',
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
  homeTeamId?: string,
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
    const state = statusObj?.type?.state; // 'pre' | 'in' | 'post'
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
 * Resolves exact playable HD .mp4 and .m3u8 URLs for an ESPN video clip ID
 */
export async function resolveEspnClipVideoById(
  clipId: string | number
): Promise<{ mp4Url?: string; hlsUrl?: string; duration?: number } | null> {
  try {
    const res = await fetch(`https://api-app.espn.com/v1/video/clips/${clipId}`);
    if (!res.ok) return null;
    const data = await res.json();
    const vid = data.videos?.[0];
    if (!vid) return null;
    const mp4Url =
      vid.links?.source?.HD?.href ||
      vid.links?.source?.full?.href ||
      vid.links?.source?.href ||
      vid.links?.mobile?.source?.href;
    const hlsUrl =
      vid.links?.source?.HLS?.HD?.href || vid.links?.source?.HLS?.href;
    return {
      mp4Url,
      hlsUrl,
      duration: vid.duration,
    };
  } catch {
    return null;
  }
}

/**
 * Searches ESPN's video clip database for a specific match or team (e.g. "Liverpool Club Brugge" or "Barcelona")
 * and returns playable HD MP4/HLS video highlights and goal clips.
 */
export async function fetchMatchSpecificHighlights(
  match: LiveMatch
): Promise<VideoHighlight[]> {
  const queries = [
    `${match.homeTeam.name} ${match.awayTeam.name}`,
    match.homeTeam.name,
    match.awayTeam.name,
  ];

  const rawClips: any[] = [];
  const seenClipIds = new Set<string>();

  for (const q of queries) {
    try {
      const res = await fetch(
        `https://site.web.api.espn.com/apis/search/v2?query=${encodeURIComponent(
          q
        )}&limit=8`
      );
      if (!res.ok) continue;
      const data = await res.json();
      const clipGroup = (data.results || []).find(
        (r: any) => r.type === 'clips'
      );
      for (const c of clipGroup?.contents || []) {
        const cid = String(c.id || c.guid || '');
        if (cid && !seenClipIds.has(cid)) {
          seenClipIds.add(cid);
          rawClips.push(c);
        }
      }
      if (rawClips.length >= 6) break;
    } catch {
      // ignore individual search failure
    }
  }

  // Resolve exact MP4/HLS streams in parallel for top 6 clips
  const topClips = rawClips.slice(0, 6);
  const resolved = await Promise.all(
    topClips.map(async (c): Promise<VideoHighlight | null> => {
      const cid = String(c.id || c.guid);
      const thumb: string = c.image?.default || '';
      const streamInfo = await resolveEspnClipVideoById(cid);

      // Fallback to direct CDN pattern if clip API doesn't return source
      const fallbackMp4 =
        thumb.includes('/espn/media/common/') && !thumb.includes('/wsc/')
          ? thumb.replace('/media/common/', '/media/16x9/').replace('.jpg', '.mp4')
          : '';

      const videoUrl = streamInfo?.mp4Url || fallbackMp4;
      if (!videoUrl) return null;

      return {
        id: `clip-${cid}`,
        title: c.displayName || 'Match Highlight',
        description: c.subtitle || `${match.homeTeam.name} vs ${match.awayTeam.name}`,
        thumbnail: thumb,
        videoUrl,
        hlsUrl: streamInfo?.hlsUrl,
        displayDuration: c.displayDuration || '1:15',
        publishedAt: c.date,
        sport: match.sport,
        league: match.league,
        matchTitle: `${match.homeTeam.name} vs ${match.awayTeam.name}`,
      };
    })
  );

  return resolved.filter((v): v is VideoHighlight => v !== null);
}

/**
 * Fetches latest real video highlights across all major leagues (Champions League, Premier League, LaLiga, Serie A, Bundesliga, NBA, UFC, F1)
 */
export async function fetchAllVideoHighlights(): Promise<VideoHighlight[]> {
  const newsEndpoints = ESPN_ENDPOINTS.filter((e) => Boolean(e.newsUrl));

  const results = await Promise.allSettled(
    newsEndpoints.map(async (ep) => {
      const res = await fetch(ep.newsUrl!);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const articles: any[] = data.articles || [];
      const items: VideoHighlight[] = [];

      for (const art of articles) {
        const mediaImg = (art.images || []).find(
          (img: any) =>
            typeof img.url === 'string' &&
            img.url.includes('/espn/media/common/') &&
            img.url.endsWith('.jpg')
        );

        if (!mediaImg) continue;

        const thumbUrl: string = mediaImg.url;
        let mp4Url = '';
        let hlsUrl: string | undefined;

        // If it's a direct Media article or WSC highlight clip, resolve exact clip URL if possible
        if (art.type === 'Media' || thumbUrl.includes('/wsc/')) {
          const clipData = await resolveEspnClipVideoById(art.id);
          if (clipData?.mp4Url) {
            mp4Url = clipData.mp4Url;
            hlsUrl = clipData.hlsUrl;
          }
        }

        if (!mp4Url && !thumbUrl.includes('/wsc/')) {
          mp4Url = thumbUrl
            .replace('/media/common/', '/media/16x9/')
            .replace('.jpg', '.mp4');
        }

        if (!mp4Url) continue;

        items.push({
          id: `hl-${ep.sport}-${art.id || Math.random().toString(36).slice(2, 7)}`,
          title: art.headline || mediaImg.name || 'Match Highlight',
          description: art.description || mediaImg.caption || ep.leagueName,
          thumbnail: thumbUrl,
          videoUrl: mp4Url,
          hlsUrl,
          publishedAt: art.published,
          sport: ep.sport,
          league: ep.leagueName,
        });
      }

      return items;
    })
  );

  const allHighlights: VideoHighlight[] = [];
  const seenUrls = new Set<string>();

  for (const r of results) {
    if (r.status === 'fulfilled') {
      for (const h of r.value) {
        if (!seenUrls.has(h.videoUrl)) {
          seenUrls.add(h.videoUrl);
          allHighlights.push(h);
        }
      }
    }
  }

  return allHighlights;
}
