export type SportCategory =
  | 'all'
  | 'football'
  | 'basketball'
  | 'esports'
  | 'motorsport'
  | 'tennis'
  | 'combat';

export type StreamPlatformType =
  | 'hls'
  | 'youtube'
  | 'twitch'
  | 'video'
  | 'iframe'
  | 'external';

export interface StreamSource {
  id: string;
  label: string;
  platform: string;
  type: StreamPlatformType;
  url: string;
  quality?: string;
  language?: string;
  isFreeOfficial: boolean;
  badge?: string;
  externalUrl?: string;
  isLinearChannel?: boolean;
}

export interface FreePlatformEntry {
  id: string;
  name: string;
  sportCategories: SportCategory[];
  region: string;
  description: string;
  url: string;
  streamUrl?: string;
  streamType?: StreamPlatformType;
  badge: string;
  color: string;
  features: string[];
}

export interface TeamStat {
  name: string;
  label: string;
  value: string;
}

export interface TeamInfo {
  id?: string;
  name: string;
  shortName: string;
  logo?: string;
  score?: string | number;
  stats?: TeamStat[];
}

export interface MatchKeyEvent {
  id: string;
  clock: string;
  type: 'goal' | 'card' | 'penalty' | 'substitution' | 'other';
  typeText: string;
  playerName: string;
  teamId?: string;
  teamSide: 'home' | 'away';
  isScoring: boolean;
}

export interface VideoHighlight {
  id: string;
  title: string;
  description: string;
  thumbnail: string;
  videoUrl: string;
  hlsUrl?: string;
  duration?: number;
  displayDuration?: string;
  publishedAt?: string;
  sport: SportCategory;
  league?: string;
  matchTitle?: string;
}

export interface LiveMatch {
  id: string;
  espnEventId?: string;
  sport: Exclude<SportCategory, 'all'>;
  league: string;
  leagueLogo?: string;
  homeTeam: TeamInfo;
  awayTeam: TeamInfo;
  status: 'LIVE' | 'UPCOMING' | 'FT';
  statusDetail: string;
  startTime: string;
  venue?: string;
  officialBroadcasters?: string[];
  keyEvents?: MatchKeyEvent[];
  headline?: string;
  isFeatured?: boolean;
  streams: StreamSource[];
  whereToWatch: FreePlatformEntry[];
}

export interface IPTVChannel {
  id: string;
  name: string;
  group: string;
  logo?: string;
  url: string;
  country?: string;
  sport: SportCategory;
  language?: string;
  isCustom?: boolean;
}
