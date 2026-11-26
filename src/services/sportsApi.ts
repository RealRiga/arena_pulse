import {
  FREE_SPORTS_PLATFORMS,
  buildMatchStreams,
} from '../data/platformsData';
import {
  LiveMatch,
  MatchCommentaryItem,
  MatchH2H,
  MatchH2HEvent,
  MatchInjuryItem,
  MatchKeyEvent,
  MatchLeaderItem,
  MatchPrediction,
  MatchRosterPlayer,
  MatchSummaryDetails,
  MatchTeamRoster,
  SportCategory,
  TeamFormMatch,
  TeamStat,
  VideoHighlight,
} from '../types';

interface EndpointConfig {
  id: string;
  sport: Exclude<SportCategory, 'all'>;
  leagueName: string;
  shortName: string;
  url: string;
}

export interface LeagueCatalogItem {
  id: string;
  sport: Exclude<SportCategory, 'all'>;
  name: string;
  shortName: string;
  region?: string;
}

export interface HighlightLeagueItem {
  id: string;
  sport: Exclude<SportCategory, 'all'>;
  name: string;
  query: string;
  channelMatch?: string;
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

const NON_SOCCER_ENDPOINTS: EndpointConfig[] = [
  // Basketball
  {
    id: 'nba',
    sport: 'basketball',
    leagueName: 'NBA',
    shortName: 'NBA',
    url: 'https://site.api.espn.com/apis/site/v2/sports/basketball/nba/scoreboard',
  },
  {
    id: 'wnba',
    sport: 'basketball',
    leagueName: 'WNBA',
    shortName: 'WNBA',
    url: 'https://site.api.espn.com/apis/site/v2/sports/basketball/wnba/scoreboard',
  },
  {
    id: 'mens-college-basketball',
    sport: 'basketball',
    leagueName: 'NCAA Men’s Basketball',
    shortName: 'NCAA M',
    url: 'https://site.api.espn.com/apis/site/v2/sports/basketball/mens-college-basketball/scoreboard',
  },
  {
    id: 'womens-college-basketball',
    sport: 'basketball',
    leagueName: 'NCAA Women’s Basketball',
    shortName: 'NCAA W',
    url: 'https://site.api.espn.com/apis/site/v2/sports/basketball/womens-college-basketball/scoreboard',
  },
  {
    id: 'nba-development',
    sport: 'basketball',
    leagueName: 'NBA G League',
    shortName: 'G League',
    url: 'https://site.api.espn.com/apis/site/v2/sports/basketball/nba-development/scoreboard',
  },
  {
    id: 'nbl',
    sport: 'basketball',
    leagueName: 'NBL Australia',
    shortName: 'NBL',
    url: 'https://site.api.espn.com/apis/site/v2/sports/basketball/nbl/scoreboard',
  },
  // Tennis
  {
    id: 'atp',
    sport: 'tennis',
    leagueName: 'ATP Tennis Tour',
    shortName: 'ATP',
    url: 'https://site.api.espn.com/apis/site/v2/sports/tennis/atp/scoreboard',
  },
  {
    id: 'wta',
    sport: 'tennis',
    leagueName: 'WTA Tennis Tour',
    shortName: 'WTA',
    url: 'https://site.api.espn.com/apis/site/v2/sports/tennis/wta/scoreboard',
  },
  // Motorsport
  {
    id: 'f1',
    sport: 'motorsport',
    leagueName: 'Formula 1',
    shortName: 'Formula 1',
    url: 'https://site.api.espn.com/apis/site/v2/sports/racing/f1/scoreboard',
  },
  {
    id: 'irl',
    sport: 'motorsport',
    leagueName: 'IndyCar Series',
    shortName: 'IndyCar',
    url: 'https://site.api.espn.com/apis/site/v2/sports/racing/irl/scoreboard',
  },
  {
    id: 'nascar-premier',
    sport: 'motorsport',
    leagueName: 'NASCAR Cup Series',
    shortName: 'NASCAR Cup',
    url: 'https://site.api.espn.com/apis/site/v2/sports/racing/nascar-premier/scoreboard',
  },
  {
    id: 'nascar-secondary',
    sport: 'motorsport',
    leagueName: 'NASCAR Xfinity Series',
    shortName: 'NASCAR Xfinity',
    url: 'https://site.api.espn.com/apis/site/v2/sports/racing/nascar-secondary/scoreboard',
  },
  {
    id: 'nascar-truck',
    sport: 'motorsport',
    leagueName: 'NASCAR Craftsman Truck',
    shortName: 'NASCAR Truck',
    url: 'https://site.api.espn.com/apis/site/v2/sports/racing/nascar-truck/scoreboard',
  },
  // Combat
  {
    id: 'ufc',
    sport: 'combat',
    leagueName: 'UFC / MMA',
    shortName: 'UFC',
    url: 'https://site.api.espn.com/apis/site/v2/sports/mma/ufc/scoreboard',
  },
  {
    id: 'pfl',
    sport: 'combat',
    leagueName: 'PFL MMA',
    shortName: 'PFL',
    url: 'https://site.api.espn.com/apis/site/v2/sports/mma/pfl/scoreboard',
  },
];

const SOCCER_LEAGUE_CATALOG: LeagueCatalogItem[] = [
  // Top European & UEFA Competitions
  { id: 'eng.1', sport: 'football', name: 'English Premier League', shortName: 'EPL', region: 'England' },
  { id: 'esp.1', sport: 'football', name: 'Spanish LALIGA', shortName: 'LaLiga', region: 'Spain' },
  { id: 'uefa.champions', sport: 'football', name: 'UEFA Champions League', shortName: 'UCL', region: 'Europe' },
  { id: 'uefa.europa', sport: 'football', name: 'UEFA Europa League', shortName: 'UEL', region: 'Europe' },
  { id: 'uefa.europa.conf', sport: 'football', name: 'UEFA Conference League', shortName: 'UECL', region: 'Europe' },
  { id: 'ita.1', sport: 'football', name: 'Italian Serie A', shortName: 'Serie A', region: 'Italy' },
  { id: 'ger.1', sport: 'football', name: 'German Bundesliga', shortName: 'Bundesliga', region: 'Germany' },
  { id: 'fra.1', sport: 'football', name: 'French Ligue 1', shortName: 'Ligue 1', region: 'France' },
  { id: 'ned.1', sport: 'football', name: 'Dutch Eredivisie', shortName: 'Eredivisie', region: 'Netherlands' },
  { id: 'por.1', sport: 'football', name: 'Portuguese Primeira Liga', shortName: 'Primeira Liga', region: 'Portugal' },
  { id: 'ksa.1', sport: 'football', name: 'Saudi Pro League', shortName: 'Saudi Pro', region: 'Saudi Arabia' },
  { id: 'usa.1', sport: 'football', name: 'MLS', shortName: 'MLS', region: 'USA' },
  { id: 'mex.1', sport: 'football', name: 'Mexican Liga BBVA MX', shortName: 'Liga MX', region: 'Mexico' },
  { id: 'bra.1', sport: 'football', name: 'Brazilian Serie A', shortName: 'Brasileirão', region: 'Brazil' },
  { id: 'arg.1', sport: 'football', name: 'Argentine Liga Profesional', shortName: 'Liga Arg', region: 'Argentina' },
  { id: 'conmebol.libertadores', sport: 'football', name: 'CONMEBOL Libertadores', shortName: 'Libertadores', region: 'South America' },
  { id: 'conmebol.sudamericana', sport: 'football', name: 'CONMEBOL Sudamericana', shortName: 'Sudamericana', region: 'South America' },

  // England Domestic & Cups
  { id: 'eng.2', sport: 'football', name: 'English League Championship', shortName: 'Championship', region: 'England' },
  { id: 'eng.3', sport: 'football', name: 'English League One', shortName: 'League One', region: 'England' },
  { id: 'eng.4', sport: 'football', name: 'English League Two', shortName: 'League Two', region: 'England' },
  { id: 'eng.5', sport: 'football', name: 'English National League', shortName: 'National Lge', region: 'England' },
  { id: 'eng.fa', sport: 'football', name: 'English FA Cup', shortName: 'FA Cup', region: 'England' },
  { id: 'eng.league_cup', sport: 'football', name: 'English Carabao Cup', shortName: 'Carabao Cup', region: 'England' },
  { id: 'eng.w.1', sport: 'football', name: 'English Women’s Super League', shortName: 'WSL', region: 'England' },

  // Spain, Italy, Germany, France Domestic & Cups
  { id: 'esp.2', sport: 'football', name: 'Spanish LALIGA 2', shortName: 'LaLiga 2', region: 'Spain' },
  { id: 'esp.copa_del_rey', sport: 'football', name: 'Spanish Copa del Rey', shortName: 'Copa del Rey', region: 'Spain' },
  { id: 'esp.w.1', sport: 'football', name: 'Spanish Liga F', shortName: 'Liga F', region: 'Spain' },
  { id: 'ita.2', sport: 'football', name: 'Italian Serie B', shortName: 'Serie B', region: 'Italy' },
  { id: 'ita.coppa_italia', sport: 'football', name: 'Italian Coppa Italia', shortName: 'Coppa Italia', region: 'Italy' },
  { id: 'ita.w.1', sport: 'football', name: 'Italian Serie A Women', shortName: 'Serie A W', region: 'Italy' },
  { id: 'ger.2', sport: 'football', name: 'German 2. Bundesliga', shortName: '2. Bundesliga', region: 'Germany' },
  { id: 'ger.dfb_pokal', sport: 'football', name: 'German DFB-Pokal', shortName: 'DFB-Pokal', region: 'Germany' },
  { id: 'ger.w.1', sport: 'football', name: 'German Frauen-Bundesliga', shortName: 'Frauen-BL', region: 'Germany' },
  { id: 'fra.2', sport: 'football', name: 'French Ligue 2', shortName: 'Ligue 2', region: 'France' },
  { id: 'fra.coupe_de_france', sport: 'football', name: 'Coupe de France', shortName: 'Coupe France', region: 'France' },
  { id: 'fra.w.1', sport: 'football', name: 'French Première Ligue', shortName: 'D1 Arkema', region: 'France' },

  // Rest of Europe
  { id: 'sco.1', sport: 'football', name: 'Scottish Premiership', shortName: 'Scottish Prem', region: 'Scotland' },
  { id: 'sco.2', sport: 'football', name: 'Scottish Championship', shortName: 'Scot Champ', region: 'Scotland' },
  { id: 'sco.tennents', sport: 'football', name: 'Scottish Cup', shortName: 'Scottish Cup', region: 'Scotland' },
  { id: 'tur.1', sport: 'football', name: 'Turkish Super Lig', shortName: 'Süper Lig', region: 'Turkey' },
  { id: 'bel.1', sport: 'football', name: 'Belgian Pro League', shortName: 'Pro League', region: 'Belgium' },
  { id: 'ned.2', sport: 'football', name: 'Dutch Keuken Kampioen Divisie', shortName: 'Eerste Div', region: 'Netherlands' },
  { id: 'ned.cup', sport: 'football', name: 'KNVB Cup', shortName: 'KNVB Beker', region: 'Netherlands' },
  { id: 'por.taca.portugal', sport: 'football', name: 'Taça de Portugal', shortName: 'Taça Portugal', region: 'Portugal' },
  { id: 'gre.1', sport: 'football', name: 'Greek Super League', shortName: 'Super League', region: 'Greece' },
  { id: 'aut.1', sport: 'football', name: 'Austrian Bundesliga', shortName: 'Austrian BL', region: 'Austria' },
  { id: 'sui.1', sport: 'football', name: 'Swiss Super League', shortName: 'Swiss SL', region: 'Switzerland' },
  { id: 'den.1', sport: 'football', name: 'Danish Superliga', shortName: 'Superliga', region: 'Denmark' },
  { id: 'nor.1', sport: 'football', name: 'Norwegian Eliteserien', shortName: 'Eliteserien', region: 'Norway' },
  { id: 'swe.1', sport: 'football', name: 'Swedish Allsvenskan', shortName: 'Allsvenskan', region: 'Sweden' },
  { id: 'rus.1', sport: 'football', name: 'Russian Premier League', shortName: 'RPL', region: 'Russia' },
  { id: 'pol.1', sport: 'football', name: 'Polish Ekstraklasa', shortName: 'Ekstraklasa', region: 'Poland' },
  { id: 'cze.1', sport: 'football', name: 'Czech First League', shortName: 'Czech Liga', region: 'Czechia' },
  { id: 'ukr.1', sport: 'football', name: 'Ukrainian Premier League', shortName: 'UPL', region: 'Ukraine' },
  { id: 'cro.1', sport: 'football', name: 'Croatian HNL', shortName: 'HNL', region: 'Croatia' },
  { id: 'rou.1', sport: 'football', name: 'Romanian Liga I', shortName: 'Liga I', region: 'Romania' },
  { id: 'irl.1', sport: 'football', name: 'League of Ireland Premier', shortName: 'LOI Prem', region: 'Ireland' },
  { id: 'nir.1', sport: 'football', name: 'Northern Ireland Premiership', shortName: 'NIFL Prem', region: 'N. Ireland' },
  { id: 'wal.1', sport: 'football', name: 'Welsh Cymru Premier', shortName: 'Cymru Prem', region: 'Wales' },
  { id: 'uefa.wchampions', sport: 'football', name: 'UEFA Women’s Champions League', shortName: 'UWCL', region: 'Europe' },
  { id: 'uefa.nations', sport: 'football', name: 'UEFA Nations League', shortName: 'Nations League', region: 'Europe' },
  { id: 'uefa.euro', sport: 'football', name: 'UEFA European Championship', shortName: 'UEFA Euro', region: 'Europe' },
  { id: 'uefa.euroq', sport: 'football', name: 'UEFA Euro Qualifying', shortName: 'Euro Qual', region: 'Europe' },

  // North, Central & South America
  { id: 'usa.nwsl', sport: 'football', name: 'NWSL', shortName: 'NWSL', region: 'USA' },
  { id: 'usa.usl.1', sport: 'football', name: 'USL Championship', shortName: 'USL Champ', region: 'USA' },
  { id: 'usa.w.usl.1', sport: 'football', name: 'USL Super League', shortName: 'USL Super', region: 'USA' },
  { id: 'usa.open', sport: 'football', name: 'US Open Cup', shortName: 'US Open Cup', region: 'USA' },
  { id: 'can.1', sport: 'football', name: 'Canadian Premier League', shortName: 'CPL', region: 'Canada' },
  { id: 'mex.2', sport: 'football', name: 'Mexican Liga de Expansión MX', shortName: 'Expansión MX', region: 'Mexico' },
  { id: 'bra.2', sport: 'football', name: 'Brazilian Serie B', shortName: 'Serie B BRA', region: 'Brazil' },
  { id: 'bra.copa_do_brasil', sport: 'football', name: 'Copa do Brasil', shortName: 'Copa Brasil', region: 'Brazil' },
  { id: 'arg.2', sport: 'football', name: 'Argentine Nacional B', shortName: 'Primera Nac', region: 'Argentina' },
  { id: 'arg.copa', sport: 'football', name: 'Copa Argentina', shortName: 'Copa Arg', region: 'Argentina' },
  { id: 'col.1', sport: 'football', name: 'Colombian Primera A', shortName: 'Liga BetPlay', region: 'Colombia' },
  { id: 'chi.1', sport: 'football', name: 'Chilean Primera División', shortName: 'Chile Primera', region: 'Chile' },
  { id: 'uru.1', sport: 'football', name: 'Uruguayan Primera División', shortName: 'Uruguay PD', region: 'Uruguay' },
  { id: 'per.1', sport: 'football', name: 'Peruvian Liga 1', shortName: 'Peru Liga 1', region: 'Peru' },
  { id: 'par.1', sport: 'football', name: 'Paraguayan Primera División', shortName: 'Paraguay PD', region: 'Paraguay' },
  { id: 'ecu.1', sport: 'football', name: 'LigaPro Ecuador', shortName: 'LigaPro ECU', region: 'Ecuador' },
  { id: 'ven.1', sport: 'football', name: 'Venezuelan Primera División', shortName: 'FUTVE', region: 'Venezuela' },
  { id: 'bol.1', sport: 'football', name: 'Bolivian Liga Profesional', shortName: 'Bolivia', region: 'Bolivia' },
  { id: 'crc.1', sport: 'football', name: 'Costa Rican Primera División', shortName: 'Costa Rica', region: 'Costa Rica' },
  { id: 'concacaf.champions', sport: 'football', name: 'Concacaf Champions Cup', shortName: 'CCC', region: 'CONCACAF' },
  { id: 'concacaf.nations.league', sport: 'football', name: 'Concacaf Nations League', shortName: 'CNL', region: 'CONCACAF' },
  { id: 'concacaf.gold', sport: 'football', name: 'Concacaf Gold Cup', shortName: 'Gold Cup', region: 'CONCACAF' },
  { id: 'concacaf.womens.championship', sport: 'football', name: 'Concacaf W Championship', shortName: 'Concacaf W', region: 'CONCACAF' },
  { id: 'conmebol.america', sport: 'football', name: 'CONMEBOL Copa América', shortName: 'Copa América', region: 'CONMEBOL' },

  // Africa, Asia, Middle East, Oceania & FIFA
  { id: 'caf.champions', sport: 'football', name: 'CAF Champions League', shortName: 'CAF CL', region: 'Africa' },
  { id: 'caf.confed', sport: 'football', name: 'CAF Confederation Cup', shortName: 'CAF Confed', region: 'Africa' },
  { id: 'caf.nations', sport: 'football', name: 'Africa Cup of Nations', shortName: 'AFCON', region: 'Africa' },
  { id: 'rsa.1', sport: 'football', name: 'South African Premiership', shortName: 'PSL RSA', region: 'South Africa' },
  { id: 'egy.1', sport: 'football', name: 'Egyptian Premier League', shortName: 'Egypt PL', region: 'Egypt' },
  { id: 'nga.1', sport: 'football', name: 'Nigerian NPFL', shortName: 'NPFL', region: 'Nigeria' },
  { id: 'afc.champions', sport: 'football', name: 'AFC Champions League Elite', shortName: 'AFC CL', region: 'Asia' },
  { id: 'afc.cup', sport: 'football', name: 'AFC Champions League Two', shortName: 'AFC CL2', region: 'Asia' },
  { id: 'jpn.1', sport: 'football', name: 'Japanese J1 League', shortName: 'J1 League', region: 'Japan' },
  { id: 'kor.1', sport: 'football', name: 'South Korean K League 1', shortName: 'K League 1', region: 'Korea' },
  { id: 'chn.1', sport: 'football', name: 'Chinese Super League', shortName: 'CSL', region: 'China' },
  { id: 'ind.1', sport: 'football', name: 'Indian Super League', shortName: 'ISL India', region: 'India' },
  { id: 'idn.1', sport: 'football', name: 'Indonesian Liga 1', shortName: 'Liga 1 IDN', region: 'Indonesia' },
  { id: 'tha.1', sport: 'football', name: 'Thai League 1', shortName: 'Thai Lge 1', region: 'Thailand' },
  { id: 'mys.1', sport: 'football', name: 'Malaysian Super League', shortName: 'Malaysia SL', region: 'Malaysia' },
  { id: 'sgp.1', sport: 'football', name: 'Singapore Premier League', shortName: 'SPL', region: 'Singapore' },
  { id: 'aus.1', sport: 'football', name: 'Australian A-League Men', shortName: 'A-League', region: 'Australia' },
  { id: 'aus.w.1', sport: 'football', name: 'Australian A-League Women', shortName: 'A-League W', region: 'Australia' },
  { id: 'fifa.world', sport: 'football', name: 'FIFA World Cup', shortName: 'World Cup', region: 'FIFA' },
  { id: 'fifa.wwc', sport: 'football', name: 'FIFA Women’s World Cup', shortName: 'Women’s WC', region: 'FIFA' },
  { id: 'fifa.world.u20', sport: 'football', name: 'FIFA U-20 World Cup', shortName: 'U-20 WC', region: 'FIFA' },
  { id: 'fifa.world.u17', sport: 'football', name: 'FIFA Under-17 World Cup', shortName: 'U-17 WC', region: 'FIFA' },
  { id: 'fifa.friendly', sport: 'football', name: 'International Friendly', shortName: 'Int’l Friendly', region: 'FIFA' },
  { id: 'fifa.friendly.w', sport: 'football', name: 'Women’s International Friendly', shortName: 'W Friendly', region: 'FIFA' },
  { id: 'club.friendly', sport: 'football', name: 'Club Friendly', shortName: 'Club Friendly', region: 'Global' },
];

export const SPORT_LEAGUES: LeagueCatalogItem[] = [
  ...SOCCER_LEAGUE_CATALOG,
  ...NON_SOCCER_ENDPOINTS.map((ep) => ({
    id: ep.id,
    sport: ep.sport,
    name: ep.leagueName,
    shortName: ep.shortName,
    region: ep.sport === 'basketball' || ep.sport === 'motorsport' ? 'Global / US' : 'Global',
  })),
];

export const HIGHLIGHT_LEAGUES: HighlightLeagueItem[] = [
  {
    id: 'eng.1',
    sport: 'football',
    name: 'Premier League (EPL)',
    query: 'Premier League official highlights',
    channelMatch: 'Premier League',
  },
  {
    id: 'esp.1',
    sport: 'football',
    name: 'LaLiga',
    query: 'LaLiga official match highlights',
    channelMatch: 'LALIGA',
  },
  {
    id: 'uefa.champions',
    sport: 'football',
    name: 'UEFA Champions League',
    query: 'UEFA Champions League highlights CBS Sports Golazo',
    channelMatch: 'Champions League',
  },
  {
    id: 'uefa.europa',
    sport: 'football',
    name: 'UEFA Europa League',
    query: 'UEFA Europa League official highlights',
  },
  {
    id: 'ita.1',
    sport: 'football',
    name: 'Serie A',
    query: 'Serie A official highlights',
    channelMatch: 'Serie A',
  },
  {
    id: 'ger.1',
    sport: 'football',
    name: 'Bundesliga',
    query: 'Bundesliga official highlights',
    channelMatch: 'Bundesliga',
  },
  {
    id: 'fra.1',
    sport: 'football',
    name: 'Ligue 1',
    query: 'Ligue 1 official highlights',
    channelMatch: 'Ligue 1',
  },
  {
    id: 'nba',
    sport: 'basketball',
    name: 'NBA',
    query: 'NBA official game highlights',
    channelMatch: 'NBA',
  },
  {
    id: 'fiba',
    sport: 'basketball',
    name: 'FIBA Basketball',
    query: 'FIBA basketball highlights',
    channelMatch: 'FIBA',
  },
  {
    id: 'atp',
    sport: 'tennis',
    name: 'ATP Tour',
    query: 'ATP Tour tennis highlights',
    channelMatch: 'ATP',
  },
  {
    id: 'wta',
    sport: 'tennis',
    name: 'WTA Tour',
    query: 'WTA tennis match highlights',
  },
  {
    id: 'f1',
    sport: 'motorsport',
    name: 'Formula 1',
    query: 'Formula 1 race highlights',
    channelMatch: 'Formula 1',
  },
  {
    id: 'ufc',
    sport: 'combat',
    name: 'UFC / MMA',
    query: 'UFC official fight highlights',
    channelMatch: 'UFC',
  },
  {
    id: 'lol',
    sport: 'esports',
    name: 'LoL Esports',
    query: 'LoL Esports match highlights',
    channelMatch: 'LoL Esports',
  },
  {
    id: 'cs2',
    sport: 'esports',
    name: 'CS2 Championship',
    query: 'ESL Counter-Strike CS2 highlights',
    channelMatch: 'ESL Counter-Strike',
  },
];

const STAT_LABELS: Record<string, string> = {
  // Football / Soccer
  possessionPct: 'Possession %',
  totalShots: 'Total Shots',
  shotsOnTarget: 'Shots on Target',
  foulsCommitted: 'Fouls',
  yellowCards: 'Yellow Cards',
  redCards: 'Red Cards',
  wonCorners: 'Corners',
  saves: 'Saves',
  offsides: 'Offsides',
  accuratePasses: 'Accurate Passes',
  totalPasses: 'Total Passes',
  passPct: 'Pass Accuracy %',
  shotPct: 'Shot Accuracy %',
  effectiveTackles: 'Effective Tackles',
  totalTackles: 'Total Tackles',
  tacklePct: 'Tackle Success %',
  interceptions: 'Interceptions',
  totalClearance: 'Clearances',
  blockedShots: 'Blocked Shots',
  accurateCrosses: 'Accurate Crosses',
  totalCrosses: 'Total Crosses',
  totalGoals: 'Total Goals (Season)',
  goalAssists: 'Assists (Season)',
  goalsConceded: 'Goals Conceded (Season)',
  goalDifference: 'Goal Difference',
  // Basketball (NBA / WNBA / NCAA)
  'fieldGoalsMade-fieldGoalsAttempted': 'Field Goals (M-A)',
  fieldGoalPct: 'FG %',
  'threePointFieldGoalsMade-threePointFieldGoalsAttempted': '3-Pointers (M-A)',
  threePointFieldGoalPct: '3PT %',
  'freeThrowsMade-freeThrowsAttempted': 'Free Throws (M-A)',
  freeThrowPct: 'FT %',
  rebounds: 'Rebounds',
  totalRebounds: 'Total Rebounds',
  offensiveRebounds: 'Offensive Rebounds',
  defensiveRebounds: 'Defensive Rebounds',
  assists: 'Assists',
  steals: 'Steals',
  blocks: 'Blocks',
  turnovers: 'Turnovers',
  fouls: 'Fouls',
  technicalFouls: 'Technical Fouls',
  flagrantFouls: 'Flagrant Fouls',
  pointsInPaint: 'Points in Paint',
  fastBreakPoints: 'Fast Break Points',
  turnoverPoints: 'Points Off Turnovers',
  largestLead: 'Largest Lead',
  leadChanges: 'Lead Changes',
};

const STAT_PRIORITY: string[] = [
  // Soccer priority order
  'possessionPct',
  'totalShots',
  'shotsOnTarget',
  'foulsCommitted',
  'yellowCards',
  'redCards',
  'wonCorners',
  'saves',
  'offsides',
  'accuratePasses',
  'totalPasses',
  'passPct',
  'effectiveTackles',
  'totalTackles',
  'interceptions',
  'totalClearance',
  'blockedShots',
  'totalGoals',
  'goalAssists',
  'goalsConceded',
  'goalDifference',
  // Basketball priority order
  'fieldGoalsMade-fieldGoalsAttempted',
  'fieldGoalPct',
  'threePointFieldGoalsMade-threePointFieldGoalsAttempted',
  'threePointFieldGoalPct',
  'freeThrowsMade-freeThrowsAttempted',
  'freeThrowPct',
  'totalRebounds',
  'offensiveRebounds',
  'defensiveRebounds',
  'assists',
  'steals',
  'blocks',
  'turnovers',
  'fouls',
  'pointsInPaint',
  'fastBreakPoints',
  'turnoverPoints',
  'technicalFouls',
  'flagrantFouls',
  'largestLead',
  'leadChanges',
];

const ZERO_ONE_PCT_KEYS = new Set([
  'passPct',
  'shotPct',
  'tacklePct',
  'crossPct',
  'longballPct',
]);

const HUNDRED_PCT_KEYS = new Set([
  'possessionPct',
  'fieldGoalPct',
  'threePointFieldGoalPct',
  'freeThrowPct',
  'leadPercentage',
]);

const REDUNDANT_STAT_KEYS = new Set([
  'teamTurnovers',
  'totalTurnovers',
  'totalTechnicalFouls',
  'effectiveClearance',
  'crossPct',
  'longballPct',
  'accurateLongBalls',
  'totalLongBalls',
]);

function formatStatValue(name: string, rawValue: unknown): string {
  const str = String(rawValue ?? '').trim();
  if (!str) return '-';
  if (ZERO_ONE_PCT_KEYS.has(name)) {
    const num = Number(str);
    if (!Number.isNaN(num)) {
      if (num > 0 && num <= 1) return `${Math.round(num * 100)}%`;
      return `${Math.round(num)}%`;
    }
  }
  if (HUNDRED_PCT_KEYS.has(name) && !str.endsWith('%')) {
    return `${str}%`;
  }
  return str;
}

function parseTeamStats(
  competitor: any,
  includeAllBoxscore = false
): TeamStat[] {
  const rawStats: any[] = competitor.statistics || [];
  const parsed: TeamStat[] = [];
  const seenNames = new Set<string>();

  for (const s of rawStats) {
    const name = String(s.name || '');
    if (!name || s.displayValue === undefined || s.displayValue === null) continue;
    if (seenNames.has(name)) continue;

    if (includeAllBoxscore) {
      if (REDUNDANT_STAT_KEYS.has(name)) continue;
      if (
        (name === 'penaltyKickGoals' || name === 'penaltyKickShots') &&
        String(s.displayValue) === '0'
      ) {
        continue;
      }
      const label =
        STAT_LABELS[name] || String(s.label || s.displayName || name);
      seenNames.add(name);
      parsed.push({
        name,
        label,
        value: formatStatValue(name, s.displayValue),
      });
    } else {
      const label = STAT_LABELS[name];
      if (label) {
        seenNames.add(name);
        parsed.push({
          name,
          label,
          value: formatStatValue(name, s.displayValue),
        });
      }
    }
  }

  if (includeAllBoxscore) {
    parsed.sort((a, b) => {
      const idxA = STAT_PRIORITY.indexOf(a.name);
      const idxB = STAT_PRIORITY.indexOf(b.name);
      const rankA = idxA === -1 ? 999 : idxA;
      const rankB = idxB === -1 ? 999 : idxB;
      return rankA - rankB;
    });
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
    const lowerType = typeText.toLowerCase();
    const clock: string = d.clock?.displayValue || '';
    const teamId: string | undefined = d.team?.id;
    const playerName: string =
      d.athletesInvolved?.[0]?.displayName ||
      d.athletesInvolved?.[0]?.shortName ||
      '';

    const isScoring = Boolean(d.scoringPlay);
    const isPenalty = Boolean(d.penaltyKick) || lowerType.includes('penalty');
    const isRedCard = Boolean(d.redCard) || lowerType.includes('red card');
    const isYellowCard = Boolean(d.yellowCard) || lowerType.includes('yellow card');
    const isSub = lowerType.includes('sub');

    const type: MatchKeyEvent['type'] = isPenalty
      ? 'penalty'
      : isScoring
      ? 'goal'
      : isRedCard
      ? 'red-card'
      : isYellowCard || lowerType.includes('card')
      ? 'card'
      : isSub
      ? 'substitution'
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
      isRedCard,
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

function isPlaceholderName(name: string): boolean {
  const trimmed = name.trim();
  if (!trimmed) return true;
  return /^(tbd|tba|to be determined|winner of|loser of|home|away)$/i.test(
    trimmed
  );
}

function parseCompetitionToMatch(
  event: any,
  competition: any,
  sport: Exclude<SportCategory, 'all'>,
  fallbackLeague: string,
  summaryBaseUrl?: string,
  leagueId?: string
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
    const shortStatusText = (statusObj?.type?.shortDetail || '').trim().toUpperCase();
    const detailStatusText = (statusObj?.type?.detail || '').trim().toUpperCase();
    if (shortStatusText === 'TBD' || detailStatusText === 'TBD') {
      return null;
    }

    const startTime = competition.date || event.date;
    if (!startTime || Number.isNaN(new Date(startTime).getTime())) {
      return null;
    }

    const homeName =
      home.team?.displayName ||
      home.team?.shortDisplayName ||
      home.athlete?.displayName ||
      home.athlete?.shortName ||
      home.roster?.displayName ||
      home.roster?.shortDisplayName ||
      '';
    const awayName =
      away.team?.displayName ||
      away.team?.shortDisplayName ||
      away.athlete?.displayName ||
      away.athlete?.shortName ||
      away.roster?.displayName ||
      away.roster?.shortDisplayName ||
      '';

    if (isPlaceholderName(homeName) || isPlaceholderName(awayName)) {
      return null;
    }

    const state = statusObj?.type?.state;
    const status: 'LIVE' | 'UPCOMING' | 'FT' =
      state === 'in' ? 'LIVE' : state === 'post' ? 'FT' : 'UPCOMING';

    const homeId = home.team?.id || home.id;
    const awayId = away.team?.id || away.id;

    const homeShort =
      home.team?.abbreviation ||
      home.athlete?.shortName ||
      home.roster?.shortDisplayName ||
      homeName.slice(0, 3).toUpperCase();
    const awayShort =
      away.team?.abbreviation ||
      away.athlete?.shortName ||
      away.roster?.shortDisplayName ||
      awayName.slice(0, 3).toUpperCase();

    const homeLogo =
      home.team?.logo ||
      home.team?.logos?.[0]?.href ||
      home.athlete?.flag?.href;
    const awayLogo =
      away.team?.logo ||
      away.team?.logos?.[0]?.href ||
      away.athlete?.flag?.href;

    let homeScore: string | number = state === 'pre' ? '-' : home.score ?? '0';
    let awayScore: string | number = state === 'pre' ? '-' : away.score ?? '0';
    let homeLinescores: string[] | undefined;
    let awayLinescores: string[] | undefined;

    if (
      sport === 'tennis' &&
      Array.isArray(home.linescores) &&
      Array.isArray(away.linescores) &&
      home.linescores.length > 0
    ) {
      homeLinescores = home.linescores.map((ls: any) =>
        String(Math.round(ls.value ?? 0))
      );
      awayLinescores = away.linescores.map((ls: any) =>
        String(Math.round(ls.value ?? 0))
      );
      homeScore =
        state === 'pre'
          ? '-'
          : String(home.linescores.filter((ls: any) => ls.winner).length);
      awayScore =
        state === 'pre'
          ? '-'
          : String(away.linescores.filter((ls: any) => ls.winner).length);
    } else if (
      sport === 'basketball' &&
      Array.isArray(home.linescores) &&
      Array.isArray(away.linescores) &&
      home.linescores.length > 0
    ) {
      homeLinescores = home.linescores.map((ls: any) =>
        String(ls.displayValue ?? Math.round(ls.value ?? 0))
      );
      awayLinescores = away.linescores.map((ls: any) =>
        String(ls.displayValue ?? Math.round(ls.value ?? 0))
      );
    }

    const clock = statusObj?.displayClock;
    const period = statusObj?.period;
    const localKickoff = new Date(startTime).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
    const rawDetail =
      status === 'UPCOMING'
        ? localKickoff
        : status === 'FT'
        ? statusObj?.type?.shortDetail || 'FT'
        : statusObj?.type?.shortDetail ||
          statusObj?.type?.detail ||
          (clock ? `${clock}${period ? ` • P${period}` : ''}` : 'LIVE');

    const roundName =
      sport === 'tennis' ? competition.round?.displayName : undefined;
    const noteHeadline =
      sport === 'tennis' ? competition.notes?.[0]?.text : undefined;
    const headline =
      competition.headlines?.[0]?.shortLinkText ||
      competition.headlines?.[0]?.description ||
      noteHeadline;

    const venueParts = [
      competition.venue?.fullName || event.venue?.fullName,
      competition.venue?.court,
    ].filter(Boolean);

    const details: any[] = competition.details || [];
    const yellowCardCount = details.filter((d) => Boolean(d.yellowCard)).length;
    const redCardCount = details.filter((d) => Boolean(d.redCard)).length;
    const homeFouls = (home.statistics || []).find(
      (s: any) => s.name === 'foulsCommitted' || s.name === 'fouls'
    )?.displayValue;
    const awayFouls = (away.statistics || []).find(
      (s: any) => s.name === 'foulsCommitted' || s.name === 'fouls'
    )?.displayValue;

    return {
      id: `espn-${event.id}-${competition.id || '0'}`,
      espnEventId: String(event.id),
      summaryUrl:
        summaryBaseUrl && sport !== 'tennis'
          ? `${summaryBaseUrl}?event=${event.id}`
          : undefined,
      sport,
      leagueId,
      league: fallbackLeague,
      homeTeam: {
        id: homeId ? String(homeId) : undefined,
        name: homeName,
        shortName: homeShort,
        logo: homeLogo,
        score: homeScore,
        linescores: homeLinescores,
        stats: parseTeamStats(home),
      },
      awayTeam: {
        id: awayId ? String(awayId) : undefined,
        name: awayName,
        shortName: awayShort,
        logo: awayLogo,
        score: awayScore,
        linescores: awayLinescores,
        stats: parseTeamStats(away),
      },
      status,
      statusDetail: rawDetail,
      startTime,
      venue: venueParts.length > 0 ? venueParts.join(' • ') : undefined,
      roundName,
      officialBroadcasters: parseOfficialBroadcasters(competition),
      keyEvents: parseKeyEvents(competition, homeId, awayId),
      yellowCardCount,
      redCardCount,
      homeFouls: homeFouls !== undefined ? String(homeFouls) : undefined,
      awayFouls: awayFouls !== undefined ? String(awayFouls) : undefined,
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
  leagueTitle: string,
  summaryBaseUrl?: string,
  leagueId?: string
): LiveMatch[] {
  const results: LiveMatch[] = [];

  if (Array.isArray(event.groupings) && event.groupings.length > 0) {
    for (const group of event.groupings) {
      const groupName = group.grouping?.displayName
        ? `${leagueTitle} • ${group.grouping.displayName}`
        : leagueTitle;
      const comps = group.competitions || [];
      for (const comp of comps) {
        const parsed = parseCompetitionToMatch(
          event,
          comp,
          sport,
          groupName,
          summaryBaseUrl,
          leagueId
        );
        if (parsed) results.push(parsed);
      }
    }
    return results;
  }

  const competitions = event.competitions || [];
  for (const comp of competitions) {
    const parsed = parseCompetitionToMatch(
      event,
      comp,
      sport,
      leagueTitle,
      summaryBaseUrl,
      leagueId
    );
    if (parsed) results.push(parsed);
  }

  return results;
}

export function formatEspnDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}${m}${d}`;
}

export function toInputDateValue(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

async function fetchRawEspnDate(espnDate: string): Promise<LiveMatch[]> {
  const soccerTask = (async (): Promise<LiveMatch[]> => {
    const res = await fetch(
      `https://site.api.espn.com/apis/site/v2/sports/soccer/scorepanel?dates=${espnDate}`
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const list: LiveMatch[] = [];
    for (const block of data.scores || []) {
      const lg = block.leagues?.[0];
      const slug: string = lg?.slug || 'all';
      const leagueTitle: string = lg?.name || 'Football';
      const summaryBaseUrl = `https://site.api.espn.com/apis/site/v2/sports/soccer/${slug}/summary`;
      for (const ev of block.events || []) {
        list.push(
          ...extractMatchesFromEspnEvent(
            ev,
            'football',
            leagueTitle,
            summaryBaseUrl,
            slug
          )
        );
      }
    }
    return list;
  })();

  const nonSoccerTasks = NON_SOCCER_ENDPOINTS.map(async (ep) => {
    const url = `${ep.url}?dates=${espnDate}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const leagueTitle = data.leagues?.[0]?.name || ep.leagueName;
    const summaryBaseUrl = ep.url.replace('/scoreboard', '/summary');
    const events: any[] = data.events || [];
    const parsedMatches: LiveMatch[] = [];
    for (const ev of events) {
      parsedMatches.push(
        ...extractMatchesFromEspnEvent(
          ev,
          ep.sport,
          leagueTitle,
          summaryBaseUrl,
          ep.id
        )
      );
    }
    return parsedMatches;
  });

  const results = await Promise.allSettled([soccerTask, ...nonSoccerTasks]);
  const list: LiveMatch[] = [];
  for (const r of results) {
    if (r.status === 'fulfilled') {
      list.push(...r.value);
    }
  }
  return list;
}

/**
 * Fetches matches strictly matching the user's local calendar day (`YYYY-MM-DD`),
 * querying adjacent US-Eastern ESPN dates to cover all 24 local hours without date spillover or TBD leaks.
 */
export async function fetchMatchesForLocalDate(targetDateStr: string): Promise<{
  matches: LiveMatch[];
  liveApiCount: number;
  lastUpdated: string;
}> {
  const [y, m, d] = targetDateStr.split('-').map(Number);
  const targetDate = new Date(y, m - 1, d);
  const tzOffsetMin = new Date().getTimezoneOffset();

  const espnDatesToFetch = [formatEspnDate(targetDate)];
  if (tzOffsetMin <= 300) {
    espnDatesToFetch.push(formatEspnDate(new Date(y, m - 1, d - 1)));
  } else {
    espnDatesToFetch.push(formatEspnDate(new Date(y, m - 1, d + 1)));
  }

  const batches = await Promise.all(espnDatesToFetch.map(fetchRawEspnDate));
  const seenIds = new Set<string>();
  const todayStr = toInputDateValue(new Date());
  const filteredMatches: LiveMatch[] = [];

  for (const batch of batches) {
    for (const match of batch) {
      if (seenIds.has(match.id)) continue;
      seenIds.add(match.id);

      const matchLocalDay = toInputDateValue(new Date(match.startTime));
      const isOnTargetDay = matchLocalDay === targetDateStr;
      const isLiveToday = targetDateStr === todayStr && match.status === 'LIVE';

      if (!isOnTargetDay && !isLiveToday) continue;

      // On past dates, exclude stale unplayed placeholder fixtures still marked UPCOMING
      if (targetDateStr < todayStr && match.status === 'UPCOMING') continue;

      filteredMatches.push(match);
    }
  }

  const statusPriority = { LIVE: 0, UPCOMING: 1, FT: 2 };
  filteredMatches.sort((a, b) => {
    if (targetDateStr === todayStr) {
      const prioDiff = statusPriority[a.status] - statusPriority[b.status];
      if (prioDiff !== 0) return prioDiff;
    } else {
      const aLive = a.status === 'LIVE' ? 0 : 1;
      const bLive = b.status === 'LIVE' ? 0 : 1;
      if (aLive !== bLive) return aLive - bLive;
    }
    return new Date(a.startTime).getTime() - new Date(b.startTime).getTime();
  });

  return {
    matches: filteredMatches,
    liveApiCount: filteredMatches.length,
    lastUpdated: new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }),
  };
}

export async function fetchAllLiveMatches(dateParam?: string): Promise<{
  matches: LiveMatch[];
  liveApiCount: number;
  lastUpdated: string;
}> {
  if (dateParam) {
    if (dateParam.includes('-')) {
      return fetchMatchesForLocalDate(dateParam);
    }
    if (dateParam.length === 8) {
      return fetchMatchesForLocalDate(
        `${dateParam.slice(0, 4)}-${dateParam.slice(4, 6)}-${dateParam.slice(6, 8)}`
      );
    }
  }
  return fetchMatchesForLocalDate(toInputDateValue(new Date()));
}

/**
 * Fetches recent results & upcoming fixtures for ANY league worldwide across a +/- 3-day window + default matchweek,
 * so selecting EPL, LaLiga, Saudi Pro League, Eredivisie, Brasileirão, NBA, IndyCar, etc. always shows its fixtures.
 */
export async function fetchMatchesForLeague(
  leagueIdOrName: string
): Promise<LiveMatch[]> {
  const raw = leagueIdOrName.trim();
  if (!raw || raw === 'all') return [];
  const lower = raw.toLowerCase();

  let epId = raw;
  let sport: Exclude<SportCategory, 'all'> = 'football';
  let fallbackLeagueName = raw;
  let baseScoreboardUrl = '';

  const nonSoccer = NON_SOCCER_ENDPOINTS.find(
    (item) =>
      item.id.toLowerCase() === lower ||
      item.leagueName.toLowerCase() === lower ||
      item.shortName.toLowerCase() === lower
  );

  if (nonSoccer) {
    epId = nonSoccer.id;
    sport = nonSoccer.sport;
    fallbackLeagueName = nonSoccer.leagueName;
    baseScoreboardUrl = nonSoccer.url;
  } else {
    const soccerCatalog = SOCCER_LEAGUE_CATALOG.find(
      (item) =>
        item.id.toLowerCase() === lower ||
        item.name.toLowerCase() === lower ||
        item.shortName.toLowerCase() === lower
    );
    epId = soccerCatalog ? soccerCatalog.id : raw;
    sport = 'football';
    fallbackLeagueName = soccerCatalog ? soccerCatalog.name : raw;
    baseScoreboardUrl = `https://site.api.espn.com/apis/site/v2/sports/soccer/${epId}/scoreboard`;
  }

  const now = new Date();
  const urls = [baseScoreboardUrl];
  for (let offset = -3; offset <= 3; offset++) {
    const dt = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
    urls.push(`${baseScoreboardUrl}?dates=${formatEspnDate(dt)}`);
  }

  const summaryBaseUrl = baseScoreboardUrl.replace('/scoreboard', '/summary');
  const responses = await Promise.allSettled(
    urls.map(async (url) => {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json();
    })
  );

  const seenIds = new Set<string>();
  const list: LiveMatch[] = [];

  for (const r of responses) {
    if (r.status !== 'fulfilled') continue;
    const data = r.value;
    const leagueTitle = data.leagues?.[0]?.name || fallbackLeagueName;
    for (const ev of data.events || []) {
      for (const parsed of extractMatchesFromEspnEvent(
        ev,
        sport,
        leagueTitle,
        summaryBaseUrl,
        epId
      )) {
        if (seenIds.has(parsed.id)) continue;
        seenIds.add(parsed.id);
        list.push(parsed);
      }
    }
  }

  const prio = { LIVE: 0, UPCOMING: 1, FT: 2 };
  list.sort((a, b) => {
    const pDiff = prio[a.status] - prio[b.status];
    if (pDiff !== 0) return pDiff;
    const ta = new Date(a.startTime).getTime();
    const tb = new Date(b.startTime).getTime();
    return a.status === 'FT' ? tb - ta : ta - tb;
  });

  return list;
}

function parseSummaryRoster(
  rosterEntry: any,
  fallbackName: string,
  fallbackShort: string
): MatchTeamRoster | undefined {
  if (
    !rosterEntry ||
    !Array.isArray(rosterEntry.roster) ||
    rosterEntry.roster.length === 0
  ) {
    return undefined;
  }
  const starters: MatchRosterPlayer[] = [];
  const subs: MatchRosterPlayer[] = [];

  for (let i = 0; i < rosterEntry.roster.length; i++) {
    const p = rosterEntry.roster[i];
    const plays: any[] = p.plays || [];
    const pStats: any[] = p.stats || [];
    const statNum = (key: string): number => {
      const found = pStats.find((s: any) => s.name === key);
      const n = Number(found?.displayValue ?? found?.value ?? 0);
      return Number.isNaN(n) ? 0 : n;
    };

    const goalsFromPlays = plays.filter((pl) => Boolean(pl.scoringPlay)).length;
    const yellowFromPlays = plays.filter((pl) => Boolean(pl.yellowCard)).length;
    const redFromPlays = plays.filter((pl) => Boolean(pl.redCard)).length;

    const goals = Math.max(goalsFromPlays, statNum('totalGoals'));
    const assists = statNum('goalAssists');
    const fouls = statNum('foulsCommitted');
    const yellowCards = Math.max(yellowFromPlays, statNum('yellowCards'));
    const redCards = Math.max(redFromPlays, statNum('redCards'));
    const shots = statNum('totalShots');
    const onTarget = statNum('shotsOnTarget');
    const subPlay = plays.find((pl) => Boolean(pl.substitution));

    const chips: string[] = [];
    if (assists > 0) chips.push(`${assists} AST`);
    if (onTarget > 0) chips.push(`${onTarget}/${shots || onTarget} SOT`);
    else if (shots > 0) chips.push(`${shots} SH`);
    if (fouls > 0) chips.push(`${fouls} PF`);

    const player: MatchRosterPlayer = {
      id: String(p.athlete?.id || `${fallbackShort}-${i}`),
      name: p.athlete?.displayName || p.athlete?.shortName || 'Player',
      jersey: String(p.jersey || ''),
      position: p.position?.abbreviation || '',
      starter: Boolean(p.starter),
      subbedIn: Boolean(p.subbedIn),
      subbedOut: Boolean(p.subbedOut),
      subClock: subPlay?.clock?.displayValue,
      goals,
      assists: assists > 0 ? assists : undefined,
      fouls: fouls > 0 ? fouls : undefined,
      yellowCards,
      redCards,
      statLine: chips.length > 0 ? chips.join(' • ') : undefined,
    };

    if (player.starter) {
      starters.push(player);
    } else {
      subs.push(player);
    }
  }

  return {
    teamId: rosterEntry.team?.id ? String(rosterEntry.team.id) : undefined,
    teamName: rosterEntry.team?.displayName || fallbackName,
    teamShort: rosterEntry.team?.abbreviation || fallbackShort,
    formation: rosterEntry.formation,
    starters,
    subs,
  };
}

function parseBoxscorePlayersRoster(
  boxPlayers: any[],
  teamInfo: LiveMatch['homeTeam'],
  fallbackIdx: number
): MatchTeamRoster | undefined {
  if (!Array.isArray(boxPlayers) || boxPlayers.length === 0) return undefined;
  const teamBlock =
    boxPlayers.find(
      (bp) =>
        (teamInfo.id && String(bp.team?.id) === String(teamInfo.id)) ||
        bp.team?.displayName?.toLowerCase() === teamInfo.name.toLowerCase()
    ) || boxPlayers[fallbackIdx];

  if (!teamBlock) return undefined;
  const statGroup = teamBlock.statistics?.[0];
  const labels: string[] = statGroup?.labels || [];
  const athletes: any[] = statGroup?.athletes || [];
  if (athletes.length === 0) return undefined;

  const starters: MatchRosterPlayer[] = [];
  const subs: MatchRosterPlayer[] = [];

  const getCol = (statsArr: string[], colName: string): string | undefined => {
    const idx = labels.indexOf(colName);
    if (idx === -1) return undefined;
    const v = statsArr[idx];
    return v !== undefined && v !== '' ? String(v) : undefined;
  };

  for (let i = 0; i < athletes.length; i++) {
    const a = athletes[i];
    const statsArr: string[] = a.stats || [];
    const didNotPlay = Boolean(a.didNotPlay) || statsArr.length === 0;
    const min = getCol(statsArr, 'MIN');
    const pts = getCol(statsArr, 'PTS');
    const reb = getCol(statsArr, 'REB');
    const ast = getCol(statsArr, 'AST');
    const pf = getCol(statsArr, 'PF');
    const stl = getCol(statsArr, 'STL');
    const blk = getCol(statsArr, 'BLK');

    const lineParts: string[] = [];
    if (didNotPlay) {
      lineParts.push('DNP');
    } else {
      if (pts !== undefined) lineParts.push(`${pts} PTS`);
      if (reb !== undefined) lineParts.push(`${reb} REB`);
      if (ast !== undefined) lineParts.push(`${ast} AST`);
      if (stl && stl !== '0') lineParts.push(`${stl} STL`);
      if (blk && blk !== '0') lineParts.push(`${blk} BLK`);
      if (pf && pf !== '0') lineParts.push(`${pf} PF`);
      if (min) lineParts.push(`${min}m`);
    }

    const foulsNum = pf ? parseInt(pf, 10) || 0 : 0;
    const assistsNum = ast ? parseInt(ast, 10) || 0 : 0;

    const player: MatchRosterPlayer = {
      id: String(a.athlete?.id || `${teamInfo.shortName}-bx-${i}`),
      name: a.athlete?.displayName || a.athlete?.shortName || 'Player',
      jersey: String(a.athlete?.jersey || ''),
      position: a.athlete?.position?.abbreviation || '',
      starter: Boolean(a.starter),
      subbedIn: !a.starter && !didNotPlay,
      subbedOut: false,
      goals: 0,
      assists: assistsNum > 0 ? assistsNum : undefined,
      fouls: foulsNum > 0 ? foulsNum : undefined,
      yellowCards: 0,
      redCards: 0,
      minutes: min,
      didNotPlay,
      statLine: lineParts.join(' • '),
    };

    if (player.starter) {
      starters.push(player);
    } else {
      subs.push(player);
    }
  }

  if (starters.length === 0 && subs.length === 0) return undefined;

  return {
    teamId: teamBlock.team?.id ? String(teamBlock.team.id) : teamInfo.id,
    teamName: teamBlock.team?.displayName || teamInfo.name,
    teamShort: teamBlock.team?.abbreviation || teamInfo.shortName,
    starters,
    subs,
  };
}

async function fetchTeamSquadFallback(
  summaryUrl: string,
  teamInfo: LiveMatch['homeTeam'],
  sport: LiveMatch['sport']
): Promise<MatchTeamRoster | undefined> {
  if (!teamInfo.id || (sport !== 'football' && sport !== 'basketball')) {
    return undefined;
  }
  try {
    const baseUrl = summaryUrl.split('/summary')[0];
    const res = await fetch(`${baseUrl}/teams/${teamInfo.id}/roster`);
    if (!res.ok) return undefined;
    const data = await res.json();

    const rawAthletes: any[] = [];
    for (const entry of data.athletes || []) {
      if (Array.isArray(entry.items)) {
        rawAthletes.push(...entry.items);
      } else {
        rawAthletes.push(entry);
      }
    }
    if (rawAthletes.length === 0) return undefined;

    const posRank = (pos: string): number => {
      const p = pos.toUpperCase();
      if (p === 'G' || p === 'GK' || p === 'PG') return 1;
      if (p === 'D' || p === 'SG') return 2;
      if (p === 'M' || p === 'SF') return 3;
      if (p === 'F' || p === 'PF') return 4;
      if (p === 'C') return 5;
      return 6;
    };

    const players: MatchRosterPlayer[] = rawAthletes
      .slice(0, 26)
      .map((a: any, idx: number) => ({
        id: String(a.id || `${teamInfo.shortName}-sq-${idx}`),
        name: a.displayName || a.fullName || a.shortName || 'Player',
        jersey: String(a.jersey || ''),
        position: String(a.position?.abbreviation || ''),
        starter: true,
        subbedIn: false,
        subbedOut: false,
        goals: 0,
        yellowCards: 0,
        redCards: 0,
      }))
      .sort((a, b) => posRank(a.position) - posRank(b.position));

    return {
      teamId: teamInfo.id,
      teamName: data.team?.displayName || teamInfo.name,
      teamShort: data.team?.abbreviation || teamInfo.shortName,
      isProbableSquad: true,
      starters: players,
      subs: [],
    };
  } catch {
    return undefined;
  }
}

function americanMoneylineToProb(ml: unknown): number | null {
  if (ml === undefined || ml === null || ml === '') return null;
  if (typeof ml === 'string' && /^ev(en)?$/i.test(ml.trim())) return 0.5;
  const n = Number(ml);
  if (!Number.isFinite(n) || n === 0) return null;
  return n < 0 ? (-n) / (-n + 100) : 100 / (n + 100);
}

function computeMatchPrediction(
  data: any,
  match: LiveMatch,
  homeForm: TeamFormMatch[],
  awayForm: TeamFormMatch[],
  h2h?: MatchH2H
): MatchPrediction | undefined {
  // 1. Live Win Probability (for live/completed NBA/NCAA games when available)
  const wpArr: any[] = Array.isArray(data.winprobability)
    ? data.winprobability
    : [];
  if (wpArr.length > 0 && match.status !== 'UPCOMING') {
    const latest = wpArr[wpArr.length - 1];
    const hVal = Number(latest?.homeWinPercentage);
    if (Number.isFinite(hVal) && hVal >= 0 && hVal <= 1) {
      const homeWinPct = Math.round(hVal * 100);
      const awayWinPct = Math.max(0, 100 - homeWinPct);
      const favoriteSide: MatchPrediction['favoriteSide'] =
        Math.abs(homeWinPct - awayWinPct) <= 3
          ? 'even'
          : homeWinPct > awayWinPct
          ? 'home'
          : 'away';
      return {
        homeWinPct,
        awayWinPct,
        favoriteSide,
        favoriteName:
          favoriteSide === 'home'
            ? match.homeTeam.name
            : favoriteSide === 'away'
            ? match.awayTeam.name
            : 'Even Matchup',
        source: 'Live Win Probability',
      };
    }
  }

  // 2. ESPN Odds / Pickcenter implied probabilities
  const oddsObj = data.pickcenter?.[0] || data.odds?.[0];
  if (oddsObj) {
    const hRaw = americanMoneylineToProb(oddsObj.homeTeamOdds?.moneyLine);
    const aRaw = americanMoneylineToProb(oddsObj.awayTeamOdds?.moneyLine);
    const dRaw =
      match.sport === 'football'
        ? americanMoneylineToProb(oddsObj.drawOdds?.moneyLine)
        : null;

    if (hRaw !== null && aRaw !== null) {
      const sum = hRaw + aRaw + (dRaw ?? 0);
      if (sum > 0) {
        let homeWinPct = Math.round((hRaw / sum) * 100);
        let awayWinPct = Math.round((aRaw / sum) * 100);
        let drawPct = dRaw !== null ? Math.round((dRaw / sum) * 100) : undefined;

        if (drawPct !== undefined) {
          const diff = 100 - (homeWinPct + drawPct + awayWinPct);
          if (homeWinPct >= awayWinPct) homeWinPct += diff;
          else awayWinPct += diff;
        } else {
          awayWinPct = Math.max(0, 100 - homeWinPct);
        }

        const favoriteSide: MatchPrediction['favoriteSide'] =
          Math.abs(homeWinPct - awayWinPct) <= 3
            ? 'even'
            : homeWinPct > awayWinPct
            ? 'home'
            : 'away';

        return {
          homeWinPct,
          drawPct,
          awayWinPct,
          favoriteSide,
          favoriteName:
            favoriteSide === 'home'
              ? match.homeTeam.name
              : favoriteSide === 'away'
              ? match.awayTeam.name
              : 'Tight Contest',
          source: 'ESPN Odds',
          details: oddsObj.details ? String(oddsObj.details) : undefined,
          overUnder: oddsObj.overUnder ? `O/U ${oddsObj.overUnder}` : undefined,
        };
      }
    }
  }

  // 3. Form & H2H Model fallback
  if (homeForm.length > 0 || awayForm.length > 0 || h2h) {
    const scoreForm = (form: TeamFormMatch[]) =>
      form.reduce((acc, f) => acc + (f.result === 'W' ? 3 : f.result === 'D' ? 1 : 0), 0);

    let homePower = scoreForm(homeForm) + 1.2; // slight home advantage
    let awayPower = scoreForm(awayForm) + 0.4;

    if (h2h && h2h.events.length > 0) {
      for (const ev of h2h.events) {
        const hs = Number(ev.homeScore);
        const as = Number(ev.awayScore);
        if (Number.isNaN(hs) || Number.isNaN(as)) continue;
        const hMatchesHomeTeam = ev.homeTeam
          .toLowerCase()
          .includes(match.homeTeam.shortName.toLowerCase()) ||
          match.homeTeam.name.toLowerCase().includes(ev.homeTeam.toLowerCase());
        if (hs > as) {
          if (hMatchesHomeTeam) homePower += 1.5;
          else awayPower += 1.5;
        } else if (as > hs) {
          if (hMatchesHomeTeam) awayPower += 1.5;
          else homePower += 1.5;
        } else {
          homePower += 0.5;
          awayPower += 0.5;
        }
      }
    }

    const total = Math.max(1, homePower + awayPower);
    if (match.sport === 'football') {
      const closeness = 1 - Math.abs(homePower - awayPower) / total;
      const drawPct = Math.round(18 + closeness * 12);
      const rem = 100 - drawPct;
      const homeWinPct = Math.round((homePower / total) * rem);
      const awayWinPct = Math.max(0, rem - homeWinPct);
      const favoriteSide: MatchPrediction['favoriteSide'] =
        Math.abs(homeWinPct - awayWinPct) <= 3
          ? 'even'
          : homeWinPct > awayWinPct
          ? 'home'
          : 'away';
      return {
        homeWinPct,
        drawPct,
        awayWinPct,
        favoriteSide,
        favoriteName:
          favoriteSide === 'home'
            ? match.homeTeam.name
            : favoriteSide === 'away'
            ? match.awayTeam.name
            : 'Even Matchup',
        source: 'Form & H2H Model',
      };
    }

    const homeWinPct = Math.round((homePower / total) * 100);
    const awayWinPct = Math.max(0, 100 - homeWinPct);
    const favoriteSide: MatchPrediction['favoriteSide'] =
      Math.abs(homeWinPct - awayWinPct) <= 3
        ? 'even'
        : homeWinPct > awayWinPct
        ? 'home'
        : 'away';
    return {
      homeWinPct,
      awayWinPct,
      favoriteSide,
      favoriteName:
        favoriteSide === 'home'
          ? match.homeTeam.name
          : favoriteSide === 'away'
          ? match.awayTeam.name
          : 'Even Matchup',
      source: 'Form & H2H Model',
    };
  }

  return undefined;
}

function parseSummaryForm(formBlock: any): TeamFormMatch[] {
  if (!formBlock || !Array.isArray(formBlock.events)) return [];
  return formBlock.events.slice(0, 5).map((ev: any) => {
    const resRaw = String(ev.gameResult || 'D').toUpperCase();
    const result: 'W' | 'D' | 'L' =
      resRaw === 'W' ? 'W' : resRaw === 'L' ? 'L' : 'D';
    return {
      result,
      score: String(ev.score || '-'),
      opponent: ev.opponent?.abbreviation || ev.opponent?.displayName || '',
    };
  });
}

/**
 * Fetches full match summary details from ESPN across all sports:
 * Goals + Assists, Substitutions, Cards, Fouls & Play-by-Play (including NBA/NCAA plays),
 * Full Boxscore Team & Player Stats, Starting Lineups / Expected Squads,
 * Last 5 Form, Head-to-Head, Key Leaders, Injuries, Officials, and Venue/Attendance.
 */
export async function fetchMatchSummary(
  match: LiveMatch
): Promise<MatchSummaryDetails | null> {
  if (!match.summaryUrl) return null;
  try {
    const res = await fetch(match.summaryUrl);
    if (!res.ok) return null;
    const data = await res.json();

    // 1. Parse Key Events (Soccer keyEvents: Goals + Assists, Subs, Yellow/Red Cards, Fouls, VAR)
    const rawKeyEvents: any[] = data.keyEvents || [];
    const keyEvents: MatchKeyEvent[] = [];

    for (let i = 0; i < rawKeyEvents.length; i++) {
      const e = rawKeyEvents[i];
      const typeText: string = e.type?.text || '';
      const lower = typeText.toLowerCase();
      const clock: string = e.clock?.displayValue || '';
      const detailText: string = e.text || e.shortText || '';

      const isScoring = Boolean(e.scoringPlay);
      const isSub = lower.includes('substitution');
      const isRed = lower.includes('red card');
      const isYellow = lower.includes('yellow card');
      const isPenalty = lower.includes('penalty');
      const isFoul = lower.includes('foul');

      if (
        !isScoring &&
        !isSub &&
        !isRed &&
        !isYellow &&
        !isFoul &&
        !lower.includes('var') &&
        !detailText &&
        !clock
      ) {
        continue;
      }

      if (
        !isScoring &&
        !isSub &&
        !isRed &&
        !isYellow &&
        !isFoul &&
        !lower.includes('var')
      ) {
        continue;
      }

      const participants: any[] = e.participants || [];
      const playerName = participants[0]?.athlete?.displayName || '';

      let assistName: string | undefined;
      if (isScoring) {
        assistName =
          participants[1]?.athlete?.displayName ||
          /Assisted by ([^.]+)/i.exec(detailText)?.[1]?.trim();
      }

      let playerOutName: string | undefined;
      if (isSub) {
        playerOutName =
          participants[1]?.athlete?.displayName ||
          /replaces ([^.]+)/i.exec(detailText)?.[1]?.trim();
      }

      const eventTeamId = e.team?.id ? String(e.team.id) : undefined;
      const isAway =
        (eventTeamId &&
          match.awayTeam.id &&
          eventTeamId === String(match.awayTeam.id)) ||
        (e.team?.displayName &&
          e.team.displayName.toLowerCase() === match.awayTeam.name.toLowerCase());

      const type: MatchKeyEvent['type'] = isSub
        ? 'substitution'
        : isRed
        ? 'red-card'
        : isYellow
        ? 'card'
        : isPenalty
        ? 'penalty'
        : isScoring
        ? 'goal'
        : isFoul
        ? 'foul'
        : 'other';

      keyEvents.push({
        id: String(e.id || `sum-ev-${i}-${clock}`),
        clock,
        type,
        typeText,
        playerName,
        assistName,
        playerOutName,
        detailText,
        teamId: eventTeamId,
        teamSide: isAway ? 'away' : 'home',
        isScoring,
        isRedCard: isRed,
      });
    }

    // 2. Parse Minute-by-Minute Commentary (Soccer commentary)
    const rawComm: any[] = data.commentary || [];
    const commentary: MatchCommentaryItem[] = [];
    for (let i = 0; i < rawComm.length; i++) {
      const c = rawComm[i];
      const text: string = c.text || '';
      if (!text) continue;
      const clock: string = c.time?.displayValue || '';
      const typeText: string = c.play?.type?.text || '';
      const combined = `${typeText} ${text}`.toLowerCase();

      const category: MatchCommentaryItem['category'] = combined.includes('goal')
        ? 'goal'
        : combined.includes('card')
        ? 'card'
        : combined.includes('foul') || combined.includes('free kick')
        ? 'foul'
        : combined.includes('substitution')
        ? 'sub'
        : combined.includes('shot') ||
          combined.includes('save') ||
          combined.includes('attempt') ||
          combined.includes('corner')
        ? 'shot'
        : 'other';

      commentary.push({
        id: String(c.id || `comm-${i}-${clock}`),
        clock,
        typeText,
        text,
        category,
      });
    }
    commentary.reverse();

    // 2b. Parse Basketball Play-by-Play (`data.plays`) when keyEvents/commentary are absent
    const rawPlays: any[] = Array.isArray(data.plays) ? data.plays : [];
    if (keyEvents.length === 0 && rawPlays.length > 0) {
      const highlightPlays: MatchKeyEvent[] = [];
      for (let i = 0; i < rawPlays.length; i++) {
        const pl = rawPlays[i];
        const typeText = String(pl.type?.text || '').replace(/\n/g, ' ');
        const lower = typeText.toLowerCase();
        const text = String(pl.text || '');
        const lowerText = text.toLowerCase();

        const isFoul =
          lower.includes('foul') || lowerText.includes('foul');
        const isTechOrFlagrant =
          lower.includes('technical') || lower.includes('flagrant');
        const isScoring = Boolean(pl.scoringPlay);
        const isHighlightShot =
          isScoring &&
          (Number(pl.scoreValue) === 3 ||
            lower.includes('dunk') ||
            lowerText.includes('three point'));

        if (!isFoul && !isTechOrFlagrant && !isHighlightShot) continue;

        const periodNum = pl.period?.number ? `Q${pl.period.number}` : '';
        const clock = [periodNum, pl.clock?.displayValue].filter(Boolean).join(' ');
        const eventTeamId = pl.team?.id ? String(pl.team.id) : undefined;
        const isAway =
          eventTeamId &&
          match.awayTeam.id &&
          eventTeamId === String(match.awayTeam.id);

        highlightPlays.push({
          id: String(pl.id || `play-ev-${i}`),
          clock,
          type: isTechOrFlagrant ? 'card' : isFoul ? 'foul' : 'goal',
          typeText: isScoring
            ? `${pl.shortDescription || `+${pl.scoreValue || 2} PTS`} (${pl.awayScore ?? 0}-${pl.homeScore ?? 0})`
            : typeText || 'Play',
          playerName: text,
          detailText: isScoring ? typeText : undefined,
          teamId: eventTeamId,
          teamSide: isAway ? 'away' : 'home',
          isScoring,
          isRedCard: isTechOrFlagrant,
        });
      }
      keyEvents.push(...highlightPlays.reverse().slice(0, 80));
    }

    if (commentary.length === 0 && rawPlays.length > 0) {
      const reversedPlays = [...rawPlays].reverse().slice(0, 140);
      for (let i = 0; i < reversedPlays.length; i++) {
        const pl = reversedPlays[i];
        const text = String(pl.text || '');
        if (!text) continue;
        const typeText = String(pl.type?.text || '').replace(/\n/g, ' ');
        const lower = `${typeText} ${text}`.toLowerCase();
        const periodNum = pl.period?.number ? `Q${pl.period.number}` : '';
        const clock = [periodNum, pl.clock?.displayValue].filter(Boolean).join(' ');

        const category: MatchCommentaryItem['category'] =
          lower.includes('technical') || lower.includes('flagrant')
            ? 'card'
            : lower.includes('foul')
            ? 'foul'
            : pl.scoringPlay
            ? 'goal'
            : lower.includes('shot') ||
              lower.includes('layup') ||
              lower.includes('dunk') ||
              lower.includes('block') ||
              lower.includes('rebound')
            ? 'shot'
            : 'other';

        commentary.push({
          id: String(pl.id || `bball-comm-${i}`),
          clock,
          typeText:
            pl.homeScore !== undefined && pl.awayScore !== undefined
              ? `${typeText} (${pl.awayScore}-${pl.homeScore})`
              : typeText,
          text,
          category,
        });
      }
    }

    // 3. Parse Boxscore Team Stats (All Sports, with percentage & duplicate handling)
    const boxTeams: any[] = data.boxscore?.teams || [];
    const findTeamBox = (
      side: 'home' | 'away',
      teamInfo: LiveMatch['homeTeam'],
      fallbackIdx: number
    ) =>
      boxTeams.find(
        (t) =>
          (teamInfo.id && String(t.team?.id) === String(teamInfo.id)) ||
          t.team?.displayName?.toLowerCase() === teamInfo.name.toLowerCase() ||
          t.homeAway === side
      ) || boxTeams[fallbackIdx];

    const homeBox = findTeamBox('home', match.homeTeam, 0);
    const awayBox = findTeamBox('away', match.awayTeam, 1);

    const homeStats = homeBox ? parseTeamStats(homeBox, true) : [];
    const awayStats = awayBox ? parseTeamStats(awayBox, true) : [];
    const isPreMatchStats =
      match.status === 'UPCOMING' &&
      (homeStats.length > 0 || awayStats.length > 0);

    // 4. Parse Rosters & Formations (Soccer `rosters`, Basketball `boxscore.players`, or Team Squad fallback for Upcoming)
    const rawRosters: any[] = data.rosters || [];
    const findRoster = (
      side: 'home' | 'away',
      teamInfo: LiveMatch['homeTeam'],
      fallbackIdx: number
    ) =>
      rawRosters.find(
        (r) =>
          r.homeAway === side ||
          (teamInfo.id && String(r.team?.id) === String(teamInfo.id)) ||
          r.team?.displayName?.toLowerCase() === teamInfo.name.toLowerCase()
      ) || rawRosters[fallbackIdx];

    let homeRoster = parseSummaryRoster(
      findRoster('home', match.homeTeam, 0),
      match.homeTeam.name,
      match.homeTeam.shortName
    );
    let awayRoster = parseSummaryRoster(
      findRoster('away', match.awayTeam, 1),
      match.awayTeam.name,
      match.awayTeam.shortName
    );

    const boxPlayers: any[] = data.boxscore?.players || [];
    if (!homeRoster && !awayRoster && boxPlayers.length > 0) {
      homeRoster = parseBoxscorePlayersRoster(boxPlayers, match.homeTeam, 1);
      awayRoster = parseBoxscorePlayersRoster(boxPlayers, match.awayTeam, 0);
    }

    if (!homeRoster && !awayRoster) {
      const [fallbackHome, fallbackAway] = await Promise.all([
        fetchTeamSquadFallback(match.summaryUrl, match.homeTeam, match.sport),
        fetchTeamSquadFallback(match.summaryUrl, match.awayTeam, match.sport),
      ]);
      homeRoster = fallbackHome;
      awayRoster = fallbackAway;
    }

    // 5. Parse Last 5 Form
    const lfg: any[] = data.lastFiveGames || [];
    const findForm = (teamInfo: LiveMatch['homeTeam'], fallbackIdx: number) =>
      lfg.find(
        (f) =>
          (teamInfo.id && String(f.team?.id) === String(teamInfo.id)) ||
          f.team?.displayName?.toLowerCase() === teamInfo.name.toLowerCase()
      ) || lfg[fallbackIdx];

    const homeForm = parseSummaryForm(findForm(match.homeTeam, 0));
    const awayForm = parseSummaryForm(findForm(match.awayTeam, 1));

    // 6. Parse Leaders (Top Players / Season Leaders)
    const leaders: MatchLeaderItem[] = [];
    for (const teamLeaderBlock of data.leaders || []) {
      const tId = teamLeaderBlock.team?.id ? String(teamLeaderBlock.team.id) : '';
      const tName = String(teamLeaderBlock.team?.displayName || '');
      const isAway =
        (tId && match.awayTeam.id && tId === String(match.awayTeam.id)) ||
        tName.toLowerCase() === match.awayTeam.name.toLowerCase();
      const teamSide: 'home' | 'away' = isAway ? 'away' : 'home';
      const teamShort =
        teamLeaderBlock.team?.abbreviation ||
        (isAway ? match.awayTeam.shortName : match.homeTeam.shortName);

      for (const cat of (teamLeaderBlock.leaders || []).slice(0, 4)) {
        const top = cat.leaders?.[0];
        const playerName = top?.athlete?.displayName || top?.athlete?.shortName;
        if (!playerName) continue;
        leaders.push({
          category: String(cat.displayName || cat.name || 'Stat'),
          playerName,
          displayValue: String(top.displayValue ?? ''),
          teamSide,
          teamShort,
        });
      }
    }

    // 7. Parse Head-to-Head (`seasonseries`)
    let h2h: MatchH2H | undefined;
    const rawSeries = Array.isArray(data.seasonseries) ? data.seasonseries[0] : null;
    if (rawSeries && Array.isArray(rawSeries.events) && rawSeries.events.length > 0) {
      const events: MatchH2HEvent[] = rawSeries.events.slice(0, 5).map((ev: any, idx: number) => {
        const comps: any[] = ev.competitors || [];
        const h = comps.find((c) => c.homeAway === 'home') || comps[0];
        const a = comps.find((c) => c.homeAway === 'away') || comps[1];
        return {
          id: String(ev.id || `h2h-${idx}`),
          date: ev.date
            ? new Date(ev.date).toLocaleDateString(undefined, {
                year: 'numeric',
                month: 'short',
                day: 'numeric',
              })
            : '',
          homeTeam: h?.team?.displayName || h?.team?.abbreviation || 'Home',
          awayTeam: a?.team?.displayName || a?.team?.abbreviation || 'Away',
          homeScore: String(h?.score ?? '-'),
          awayScore: String(a?.score ?? '-'),
        };
      });
      h2h = {
        summary: String(rawSeries.summary || rawSeries.title || 'Previous Meetings'),
        seriesScore: rawSeries.seriesScore ? String(rawSeries.seriesScore) : undefined,
        events,
      };
    }

    // 8. Parse Injuries
    const injuries: MatchInjuryItem[] = [];
    for (const injBlock of data.injuries || []) {
      const tId = injBlock.team?.id ? String(injBlock.team.id) : '';
      const tName = String(injBlock.team?.displayName || '');
      const isAway =
        (tId && match.awayTeam.id && tId === String(match.awayTeam.id)) ||
        tName.toLowerCase() === match.awayTeam.name.toLowerCase();
      for (const inj of (injBlock.injuries || []).slice(0, 8)) {
        const playerName = inj.athlete?.displayName || inj.athlete?.shortName;
        if (!playerName) continue;
        injuries.push({
          playerName,
          position: inj.athlete?.position?.abbreviation,
          status: String(inj.status || 'Questionable'),
          detail: inj.details?.type || inj.shortComment,
          teamSide: isAway ? 'away' : 'home',
          teamName: tName || (isAway ? match.awayTeam.name : match.homeTeam.name),
        });
      }
    }

    // 9. Parse Period Linescores from Header (if missing on scoreboard) & Officials / Venue
    const headerComps: any[] = data.header?.competitions?.[0]?.competitors || [];
    const headerHome = headerComps.find((c) => c.homeAway === 'home');
    const headerAway = headerComps.find((c) => c.homeAway === 'away');
    const homeLinescores = Array.isArray(headerHome?.linescores) && headerHome.linescores.length > 0
      ? headerHome.linescores.map((ls: any) => String(ls.displayValue ?? ls.value ?? 0))
      : undefined;
    const awayLinescores = Array.isArray(headerAway?.linescores) && headerAway.linescores.length > 0
      ? headerAway.linescores.map((ls: any) => String(ls.displayValue ?? ls.value ?? 0))
      : undefined;

    const officials: string[] = (data.gameInfo?.officials || [])
      .map((o: any) => o.displayName || o.fullName)
      .filter(Boolean);

    const v = data.gameInfo?.venue;
    const cityCountry = [v?.address?.city, v?.address?.country]
      .filter(Boolean)
      .join(', ');
    const venueDetail = [v?.fullName, cityCountry].filter(Boolean).join(' • ');

    const prediction = computeMatchPrediction(data, match, homeForm, awayForm, h2h);

    return {
      eventId: String(match.espnEventId || match.id),
      keyEvents,
      commentary,
      homeStats,
      awayStats,
      homeRoster,
      awayRoster,
      homeForm,
      awayForm,
      leaders: leaders.length > 0 ? leaders : undefined,
      h2h,
      prediction,
      injuries: injuries.length > 0 ? injuries : undefined,
      officials: officials.length > 0 ? officials : undefined,
      isPreMatchStats,
      homeLinescores,
      awayLinescores,
      attendance: data.gameInfo?.attendance,
      venueDetail: venueDetail || undefined,
    };
  } catch {
    return null;
  }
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
 * Shared YouTube search scraper via local `/yt-proxy`, strictly filtering out Shorts & video-game simulations.
 */
async function searchYouTubeVideos(
  searchQuery: string,
  sport: SportCategory,
  league: string,
  descriptionText: string,
  matchTitle?: string,
  limit = 8
): Promise<VideoHighlight[]> {
  const results: VideoHighlight[] = [];
  const seenVideoIds = new Set<string>();

  try {
    const res = await fetch(
      `/yt-proxy/results?search_query=${encodeURIComponent(searchQuery)}`
    );
    if (!res.ok) return results;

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
          id: `yt-search-${videoId}`,
          title,
          description: descriptionText,
          thumbnail: `https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`,
          videoUrl: `https://www.youtube.com/watch?v=${videoId}`,
          displayDuration: lengthText || 'YouTube HD',
          sport,
          league,
          matchTitle,
        });
      }
      if (results.length >= limit) break;
    }
  } catch {
    // ignore network failure
  }

  return results;
}

/**
 * Fetches real YouTube videos for a specific match query (e.g., "Club Brugge vs Liverpool highlights")
 */
export async function fetchMatchSpecificHighlights(
  match: LiveMatch
): Promise<VideoHighlight[]> {
  return searchYouTubeVideos(
    `${match.homeTeam.name} vs ${match.awayTeam.name} ${match.league} highlights`,
    match.sport,
    match.league,
    `${match.homeTeam.name} vs ${match.awayTeam.name} • YouTube Official Highlight`,
    `${match.homeTeam.name} vs ${match.awayTeam.name}`,
    6
  );
}

/**
 * Fetches league-specific YouTube match highlights on demand (EPL, LaLiga, UCL, NBA, etc.)
 */
export async function fetchLeagueYouTubeHighlights(
  leagueName: string,
  sport: Exclude<SportCategory, 'all'>,
  queryOverride?: string
): Promise<VideoHighlight[]> {
  return searchYouTubeVideos(
    queryOverride || `${leagueName} match highlights`,
    sport,
    leagueName,
    `${leagueName} • Official YouTube Highlights`,
    undefined,
    12
  );
}

/**
 * Returns true when a YouTube video can be embedded on third-party sites (oEmbed 200 vs 401/403).
 * Network failures resolve to false so unverified streams are never shown.
 */
async function isYouTubeEmbeddable(videoId: string): Promise<boolean> {
  try {
    const target = encodeURIComponent(`https://www.youtube.com/watch?v=${videoId}`);
    const res = await fetch(`/yt-proxy/oembed?url=${target}&format=json`);
    return res.ok;
  } catch {
    return false;
  }
}

/**
 * Discovers public live YouTube broadcasts for an active LIVE match (Score808-style instant stream lines)
 * using YouTube's Live filter (sp=EgJAAQ%3D%3D) and verifying the active LIVE badge + team relevance.
 */
export async function fetchLiveMatchYouTubeStreams(
  match: LiveMatch
): Promise<VideoHighlight[]> {
  const queries = [
    `${match.homeTeam.name} vs ${match.awayTeam.name} live`,
    `${match.homeTeam.name} ${match.awayTeam.name} live stream`,
  ];

  const homeKeywords = match.homeTeam.name
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 3 && !['club', 'real', 'city', 'united', 'sporting', 'athletic', 'atletico'].includes(w));
  const awayKeywords = match.awayTeam.name
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 3 && !['club', 'real', 'city', 'united', 'sporting', 'athletic', 'atletico'].includes(w));
  const allTeamKeywords = Array.from(new Set([...homeKeywords, ...awayKeywords]));

  const results: VideoHighlight[] = [];
  const seenIds = new Set<string>();

  for (const query of queries) {
    if (results.length >= 5) break;
    try {
      const encoded = encodeURIComponent(query);
      const url = `/yt-proxy/results?search_query=${encoded}&sp=EgJAAQ%253D%253D`;
      const res = await fetch(url);
      if (!res.ok) continue;
      const html = await res.text();
      if (!html.includes('videoRenderer')) continue;

      const chunks = html.split('{"videoRenderer":{"videoId":"');
      for (let i = 1; i < chunks.length; i++) {
        const chunk = chunks[i].slice(0, 6000);
        const videoIdMatch = chunk.match(/^([a-zA-Z0-9_-]{11})"/);
        if (!videoIdMatch) continue;
        const videoId = videoIdMatch[1];
        if (seenIds.has(videoId)) continue;

        const isLiveNow =
          chunk.includes('BADGE_STYLE_TYPE_LIVE_NOW') ||
          /"text"\s*:\s*"LIVE"/.test(chunk);
        if (!isLiveNow) continue;

        if (chunk.includes('reelWatchEndpoint') || chunk.includes('/shorts/')) {
          continue;
        }

        const titleMatch = chunk.match(/"title":\{"runs":\[\{"text":"([^"]+)"/);
        const rawTitle = titleMatch ? decodeYouTubeText(titleMatch[1]) : '';
        if (!rawTitle) continue;

        // Filter out video game simulations and clickbait non-live content
        if (
          /efootball|pes\s*2[0-9]|simulation|ea\s*fc|fc\s*2[4-7]|fifa\s*2[0-9]|dream\s*league|\bdls\b|#shorts?\b/i.test(
            rawTitle
          )
        ) {
          continue;
        }

        // Watch-alongs / reactions / commentary-only channels do not show the real match
        if (
          /watch\s*-?\s*along|reaction|reacts|commentary only|live commentary|play[\s-]*by[\s-]*play|stream\s*along|fan\s*cam|radio|podcast|preview|prediction/i.test(
            rawTitle
          )
        ) {
          continue;
        }

        const lowerTitle = rawTitle.toLowerCase();
        const hasHome = homeKeywords.length === 0 || homeKeywords.some((kw) => lowerTitle.includes(kw));
        const hasAway = awayKeywords.length === 0 || awayKeywords.some((kw) => lowerTitle.includes(kw));
        if (!(hasHome && hasAway) || allTeamKeywords.length === 0) continue;

        // Only keep streams the rights holder allows to be embedded (oEmbed returns 401 otherwise)
        seenIds.add(videoId);
        if (!(await isYouTubeEmbeddable(videoId))) continue;
        results.push({
          id: `yt-live-${videoId}`,
          title: rawTitle,
          description: `${match.homeTeam.name} vs ${match.awayTeam.name} • Live Public Stream`,
          thumbnail: `https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`,
          videoUrl: `https://www.youtube.com/watch?v=${videoId}`,
          displayDuration: '● LIVE',
          sport: match.sport,
          league: match.league,
          matchTitle: `${match.homeTeam.name} vs ${match.awayTeam.name}`,
        });

        if (results.length >= 5) break;
      }
    } catch {
      // ignore network failure
    }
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
