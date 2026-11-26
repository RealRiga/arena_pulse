import { FreePlatformEntry, IPTVChannel, StreamSource } from '../types';

export const FREE_SPORTS_PLATFORMS: FreePlatformEntry[] = [
  {
    id: 'fifaplus',
    name: 'FIFA+ Live',
    sportCategories: ['all', 'football'],
    region: 'Global (No Sign-up)',
    description: 'Official FIFA platform broadcasting 40,000+ free live football matches annually from domestic leagues, qualifiers, youth tournaments, and full World Cup archives.',
    url: 'https://www.plus.fifa.com/en/content/live',
    badge: '100% Free Official',
    color: 'from-blue-600 to-cyan-500',
    features: ['Live Domestic Leagues', 'Full Match Replays', 'FAST Linear Channel'],
  },
  {
    id: 'cbs-golazo',
    name: 'CBS Sports Golazo Network',
    sportCategories: ['all', 'football'],
    region: 'US / Global FAST',
    description: '24/7 free streaming football network covering UEFA Champions League studio shows, Serie A, NWSL, EFL, and live selected matches via Pluto TV & CBS Sports.',
    url: 'https://www.cbssports.com/watch/cbs-sports-golazo-network',
    badge: '24/7 Free Network',
    color: 'from-emerald-600 to-teal-500',
    features: ['Live Match Coverage', 'Morning Footy & Scoreboard', 'No Subscription Needed'],
  },
  {
    id: 'cazetv-youtube',
    name: 'CazéTV / Official YouTube Sports',
    sportCategories: ['all', 'football', 'basketball', 'motorsport'],
    region: 'Global / YouTube Live',
    description: 'Official free YouTube broadcasts including UEFA, Bundesliga, Ligue 1, FIBA Basketball World Cup, Women’s Champions League, and CazeTV live streams.',
    url: 'https://www.youtube.com/results?search_query=live+football+match+official&sp=EgJAAQ%253D%253D',
    badge: 'YouTube Live',
    color: 'from-red-600 to-rose-500',
    features: ['1080p60 Streams', 'Multi-angle & Live Chat', 'Zero Delay Embed'],
  },
  {
    id: 'fiba-youtube',
    name: 'FIBA & NBA Official YouTube Live',
    sportCategories: ['all', 'basketball'],
    region: 'Global',
    description: 'Free live international basketball games, G-League, 3x3 World Tour, EuroLeague highlights, and NBA live watch parties and warmups.',
    url: 'https://www.youtube.com/@FIBA/streams',
    badge: 'Basketball Live',
    color: 'from-orange-600 to-amber-500',
    features: ['FIBA Continental Cups', '3x3 World Tour Live', 'NBA G-League Streams'],
  },
  {
    id: 'twitch-sports',
    name: 'Twitch Sports & Esports Arena',
    sportCategories: ['all', 'esports', 'football', 'basketball', 'combat'],
    region: 'Global',
    description: 'Live broadcasts of Kings League, Baller League, LCK/Worlds (LoL), CS2 Majors, Valorant VCT, Rocket League RLCS, and official NBA/NFL co-streams.',
    url: 'https://www.twitch.tv/directory/category/sports',
    streamUrl: 'https://player.twitch.tv/?channel=kingsleague&parent=localhost',
    streamType: 'twitch',
    badge: 'Interactive Live',
    color: 'from-purple-600 to-indigo-500',
    features: ['Kings & Baller League', 'Tier-1 Esports Majors', 'Co-Streams & Watch Parties'],
  },
  {
    id: 'redbull-tv',
    name: 'Red Bull TV Live Sports',
    sportCategories: ['all', 'motorsport', 'combat'],
    region: 'Global (Free HLS)',
    description: 'Free live broadcasts of WRC Rally, Drift Masters, Hard Enduro, Premier Padel, cliff diving, mountain biking, and extreme motorsports.',
    url: 'https://www.redbull.com/int-en/live-events',
    streamUrl: 'https://rbmn-live.akamaized.net/hls/live/590964/BoRB-AT/master.m3u8',
    streamType: 'hls',
    badge: 'Direct HLS Stream',
    color: 'from-rose-600 to-amber-500',
    features: ['Direct In-App HLS Player', '1080p Adaptive Bitrate', '24/7 Linear & Live Events'],
  },
  {
    id: 'pluto-sports',
    name: 'Pluto TV Free Sports Channels',
    sportCategories: ['all', 'football', 'basketball', 'combat', 'motorsport', 'tennis'],
    region: 'US / EU / UK / LATAM',
    description: 'Free ad-supported live TV channels including beIN SPORTS XTRA, FOX Sports, PFL MMA, Glory Kickboxing, Real Madrid TV, and PGA Tour.',
    url: 'https://pluto.tv/us/live-tv',
    badge: 'Free FAST TV',
    color: 'from-yellow-500 to-orange-600',
    features: ['beIN SPORTS XTRA Free', 'Fight & MMA 24/7', 'No Account Required'],
  },
  {
    id: 'bein-xtra',
    name: 'beIN SPORTS XTRA (Free-to-Air)',
    sportCategories: ['all', 'football', 'tennis', 'combat'],
    region: 'North America / Global FAST',
    description: 'Free live matches from Ligue 1, Süper Lig, Copa Libertadores, Africa Cup of Nations, and international football & combat sports.',
    url: 'https://www.beinsportsxtra.com/',
    streamUrl: 'https://dc1644a9jazgj.cloudfront.net/beIN_Sports_Xtra_Espanol.m3u8',
    streamType: 'hls',
    badge: 'Free Live Matches',
    color: 'from-violet-600 to-fuchsia-600',
    features: ['Live European & South American Football', '24/7 Free Broadcast', 'Direct In-App HLS'],
  },
  {
    id: 'uefa-tv',
    name: 'UEFA.tv Official',
    sportCategories: ['all', 'football'],
    region: 'Global',
    description: 'Official free UEFA streaming service showing live UEFA Youth League, Futsal Champions League, Women’s qualifiers, and classic Champions League matches.',
    url: 'https://www.uefa.tv/',
    badge: 'Official UEFA',
    color: 'from-sky-600 to-blue-700',
    features: ['Youth Champions League Live', 'Extended UCL Highlights', 'Live Draw Broadcasts'],
  },
  {
    id: 'iptv-org-sports',
    name: 'Open Free-to-Air IPTV Sports (iptv-org)',
    sportCategories: ['all', 'football', 'basketball', 'motorsport', 'tennis', 'combat'],
    region: 'Global Public Broadcasts',
    description: 'Hundreds of publicly accessible free-to-air sports TV channels worldwide in .m3u8 format, playable directly inside ArenaPulse’s built-in HLS player.',
    url: 'https://iptv-org.github.io/iptv/categories/sports.m3u',
    badge: 'Built-in M3U8 Player',
    color: 'from-emerald-500 to-lime-600',
    features: ['Direct .m3u8 Playback', '300+ Global Sports Channels', 'One-Click Sync'],
  },
];

export const BUILTIN_FREE_IPTV_CHANNELS: IPTVChannel[] = [
  {
    id: 'bein-xtra-es-hls',
    name: 'beIN SPORTS XTRA (1080p Football FTA)',
    group: 'Football & International',
    country: 'Global',
    sport: 'football',
    language: 'ES',
    url: 'https://dc1644a9jazgj.cloudfront.net/beIN_Sports_Xtra_Espanol.m3u8',
  },
  {
    id: 'africa24-sport-hls',
    name: 'Africa 24 Sport HD (Football & CAF)',
    group: 'Football & Sports News',
    country: 'Global / FR',
    sport: 'football',
    language: 'FR',
    url: 'https://africa24.vedge.infomaniak.com/livecast/ik:africa24sport/manifest.m3u8',
  },
  {
    id: 'rb-tv-hls',
    name: 'Red Bull TV Sports HD',
    group: 'Motorsport & Extreme',
    country: 'Global',
    sport: 'motorsport',
    language: 'EN',
    url: 'https://rbmn-live.akamaized.net/hls/live/590964/BoRB-AT/master.m3u8',
  },
  {
    id: 'accdn-sports-hls',
    name: 'ACC Digital Network Sports HD',
    group: 'Basketball & College Sports',
    country: 'US / Global',
    sport: 'basketball',
    language: 'EN',
    url: 'https://raycom-accdn-firetv.amagi.tv/playlist.m3u8',
  },
  {
    id: 'redbull-motorsport-2',
    name: 'Red Bull Live Event Feed',
    group: 'Motorsport & Action',
    country: 'Global',
    sport: 'motorsport',
    language: 'EN',
    url: 'https://rbmn-live.akamaized.net/hls/live/590964/BoRB-AT/master_3360.m3u8',
  },
  {
    id: 'kings-league-twitch',
    name: 'Kings League Official (Twitch)',
    group: '7v7 Football Live',
    country: 'Global',
    sport: 'football',
    language: 'ES/EN',
    url: 'https://www.twitch.tv/kingsleague',
  },
  {
    id: 'baller-league-twitch',
    name: 'Baller League Live (Twitch)',
    group: 'Indoor Football Live',
    country: 'UK / Germany',
    sport: 'football',
    language: 'EN/DE',
    url: 'https://www.twitch.tv/ballerleague',
  },
  {
    id: 'lolesports-twitch',
    name: 'Riot Games LoL Esports (Twitch)',
    group: 'Esports Live',
    country: 'Global',
    sport: 'esports',
    language: 'EN',
    url: 'https://www.twitch.tv/riotgames',
  },
  {
    id: 'eslcs-twitch',
    name: 'ESL Counter-Strike 2 (Twitch)',
    group: 'Esports Live',
    country: 'Global',
    sport: 'esports',
    language: 'EN',
    url: 'https://www.twitch.tv/eslcs',
  },
  {
    id: 'valorant-twitch',
    name: 'VALORANT Champions Tour (Twitch)',
    group: 'Esports Live',
    country: 'Global',
    sport: 'esports',
    language: 'EN',
    url: 'https://www.twitch.tv/valorant',
  },
];

export function buildMatchStreams(
  homeName: string,
  awayName: string,
  league: string,
  sport: string
): StreamSource[] {
  const matchTitle = `${homeName} vs ${awayName}`;
  const liveQuery = encodeURIComponent(`${homeName} vs ${awayName} ${league} live`);
  const streams: StreamSource[] = [];

  if (sport === 'esports') {
    streams.push(
      {
        id: 'twitch-esports-main',
        label: 'Official Tournament Stream (Twitch)',
        platform: 'Twitch Embed',
        type: 'twitch',
        url: homeName.toLowerCase().includes('cs') || league.toLowerCase().includes('cs')
          ? 'eslcs'
          : league.toLowerCase().includes('valorant')
          ? 'valorant'
          : 'riotgames',
        quality: '1080p60',
        language: 'EN',
        isFreeOfficial: true,
        badge: 'Live Embed',
      },
      {
        id: 'yt-esports-live',
        label: `Find "${matchTitle}" Live on YouTube`,
        platform: 'YouTube Live',
        type: 'external',
        url: `https://www.youtube.com/results?search_query=${liveQuery}&sp=EgJAAQ%253D%253D`,
        externalUrl: `https://www.youtube.com/results?search_query=${liveQuery}&sp=EgJAAQ%253D%253D`,
        quality: '1440p60',
        language: 'EN',
        isFreeOfficial: true,
        badge: 'YouTube Live',
      }
    );
    return streams;
  }

  streams.push({
    id: 'yt-search-live',
    label: `Search "${matchTitle}" Live on YouTube`,
    platform: 'YouTube Live',
    type: 'external',
    url: `https://www.youtube.com/results?search_query=${liveQuery}&sp=EgJAAQ%253D%253D`,
    externalUrl: `https://www.youtube.com/results?search_query=${liveQuery}&sp=EgJAAQ%253D%253D`,
    quality: '1080p HD',
    language: 'Multi',
    isFreeOfficial: true,
    badge: 'Live Search',
  });

  if (sport === 'football') {
    streams.push({
      id: 'fifaplus-ext',
      label: 'FIFA+ Official Free Live Match Hub',
      platform: 'FIFA+',
      type: 'external',
      url: 'https://www.plus.fifa.com/en/content/live',
      externalUrl: 'https://www.plus.fifa.com/en/content/live',
      quality: '1080p',
      language: 'Multi',
      isFreeOfficial: true,
      badge: 'FIFA+ Free',
    });
  }

  return streams;
}
