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
  linescores?: string[];
  stats?: TeamStat[];
}

export interface MatchKeyEvent {
  id: string;
  clock: string;
  type: 'goal' | 'penalty' | 'card' | 'red-card' | 'substitution' | 'foul' | 'other';
  typeText: string;
  playerName: string;
  assistName?: string;
  playerOutName?: string;
  detailText?: string;
  teamId?: string;
  teamSide: 'home' | 'away';
  isScoring: boolean;
  isRedCard?: boolean;
}

export interface MatchRosterPlayer {
  id: string;
  name: string;
  jersey: string;
  position: string;
  starter: boolean;
  subbedIn: boolean;
  subbedOut: boolean;
  subClock?: string;
  goals: number;
  assists?: number;
  fouls?: number;
  yellowCards: number;
  redCards: number;
  minutes?: string;
  statLine?: string;
  didNotPlay?: boolean;
}

export interface MatchTeamRoster {
  teamId?: string;
  teamName: string;
  teamShort: string;
  formation?: string;
  isProbableSquad?: boolean;
  starters: MatchRosterPlayer[];
  subs: MatchRosterPlayer[];
}

export interface TeamFormMatch {
  result: 'W' | 'D' | 'L';
  score: string;
  opponent: string;
}

export interface MatchLeaderItem {
  category: string;
  playerName: string;
  displayValue: string;
  teamSide: 'home' | 'away';
  teamShort: string;
}

export interface MatchH2HEvent {
  id: string;
  date: string;
  homeTeam: string;
  awayTeam: string;
  homeScore: string;
  awayScore: string;
}

export interface MatchH2H {
  summary: string;
  seriesScore?: string;
  events: MatchH2HEvent[];
}

export interface MatchInjuryItem {
  playerName: string;
  position?: string;
  status: string;
  detail?: string;
  teamSide: 'home' | 'away';
  teamName: string;
}

export interface MatchPrediction {
  homeWinPct: number;
  drawPct?: number;
  awayWinPct: number;
  favoriteSide: 'home' | 'away' | 'even';
  favoriteName: string;
  source: 'ESPN Odds' | 'Live Win Probability' | 'Form & H2H Model';
  details?: string;
  overUnder?: string;
}

export interface MatchCommentaryItem {
  id: string;
  clock: string;
  typeText: string;
  text: string;
  category: 'goal' | 'card' | 'foul' | 'sub' | 'shot' | 'other';
}

export interface MatchSummaryDetails {
  eventId: string;
  keyEvents: MatchKeyEvent[];
  commentary: MatchCommentaryItem[];
  homeStats: TeamStat[];
  awayStats: TeamStat[];
  homeRoster?: MatchTeamRoster;
  awayRoster?: MatchTeamRoster;
  homeForm: TeamFormMatch[];
  awayForm: TeamFormMatch[];
  leaders?: MatchLeaderItem[];
  h2h?: MatchH2H;
  prediction?: MatchPrediction;
  injuries?: MatchInjuryItem[];
  officials?: string[];
  isPreMatchStats?: boolean;
  homeLinescores?: string[];
  awayLinescores?: string[];
  attendance?: number;
  venueDetail?: string;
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
  summaryUrl?: string;
  sport: Exclude<SportCategory, 'all'>;
  leagueId?: string;
  league: string;
  leagueLogo?: string;
  homeTeam: TeamInfo;
  awayTeam: TeamInfo;
  status: 'LIVE' | 'UPCOMING' | 'FT';
  statusDetail: string;
  startTime: string;
  venue?: string;
  roundName?: string;
  officialBroadcasters?: string[];
  keyEvents?: MatchKeyEvent[];
  yellowCardCount?: number;
  redCardCount?: number;
  homeFouls?: string;
  awayFouls?: string;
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
