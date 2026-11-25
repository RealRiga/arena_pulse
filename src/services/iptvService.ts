import { IPTVChannel, SportCategory } from '../types';
import { BUILTIN_FREE_IPTV_CHANNELS } from '../data/platformsData';

const CUSTOM_CHANNELS_STORAGE_KEY = 'arenapulse_custom_iptv_channels_v1';

export function inferSportFromTitle(title: string, group: string): SportCategory {
  const combined = `${title} ${group}`.toLowerCase();
  if (
    combined.includes('football') ||
    combined.includes('soccer') ||
    combined.includes('fifa') ||
    combined.includes('madrid') ||
    combined.includes('barca') ||
    combined.includes('golazo')
  ) {
    return 'football';
  }
  if (combined.includes('nba') || combined.includes('basket') || combined.includes('fiba')) {
    return 'basketball';
  }
  if (
    combined.includes('esport') ||
    combined.includes('gaming') ||
    combined.includes('twitch')
  ) {
    return 'esports';
  }
  if (
    combined.includes('motor') ||
    combined.includes('racing') ||
    combined.includes('f1') ||
    combined.includes('rally') ||
    combined.includes('red bull')
  ) {
    return 'motorsport';
  }
  if (combined.includes('tennis') || combined.includes('padel')) {
    return 'tennis';
  }
  if (
    combined.includes('fight') ||
    combined.includes('mma') ||
    combined.includes('ufc') ||
    combined.includes('boxing') ||
    combined.includes('wrestling')
  ) {
    return 'combat';
  }
  return 'all';
}

export function parseM3UPlaylist(m3uContent: string, isCustom = false): IPTVChannel[] {
  const lines = m3uContent.split(/\r?\n/);
  const channels: IPTVChannel[] = [];

  let currentName = '';
  let currentGroup = 'Sports TV';
  let currentLogo: string | undefined;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    if (line.startsWith('#EXTINF:')) {
      const nameParts = line.split(',');
      currentName = nameParts[nameParts.length - 1]?.trim() || 'Sports Channel';

      const groupMatch = line.match(/group-title="([^"]+)"/i);
      currentGroup = groupMatch?.[1] || 'Live Sports';

      const logoMatch = line.match(/tvg-logo="([^"]+)"/i);
      currentLogo = logoMatch?.[1] || undefined;
    } else if (!line.startsWith('#') && (line.startsWith('http://') || line.startsWith('https://'))) {
      const name = currentName || `Channel ${channels.length + 1}`;
      channels.push({
        id: `m3u-${channels.length}-${btoa(encodeURIComponent(line)).slice(0, 10)}`,
        name,
        group: currentGroup,
        logo: currentLogo,
        url: line,
        sport: inferSportFromTitle(name, currentGroup),
        isCustom,
      });
      currentName = '';
      currentGroup = 'Sports TV';
      currentLogo = undefined;
    }
  }

  return channels;
}

export async function fetchIptvOrgSportsPlaylist(): Promise<IPTVChannel[]> {
  const response = await fetch('https://iptv-org.github.io/iptv/categories/sports.m3u');
  if (!response.ok) {
    throw new Error(`Failed to fetch public sports M3U (${response.status})`);
  }
  const text = await response.text();
  // Filter to HTTPS streams so modern browsers play them without mixed-content blocking
  const parsed = parseM3UPlaylist(text, false).filter((ch) =>
    ch.url.startsWith('https://')
  );
  return parsed.slice(0, 180);
}

export function loadSavedCustomChannels(): IPTVChannel[] {
  try {
    const raw = localStorage.getItem(CUSTOM_CHANNELS_STORAGE_KEY);
    if (!raw) return [];
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

export function saveCustomChannels(channels: IPTVChannel[]): void {
  try {
    localStorage.setItem(CUSTOM_CHANNELS_STORAGE_KEY, JSON.stringify(channels));
  } catch {
    // ignore storage errors
  }
}

export function getInitialChannels(): IPTVChannel[] {
  return [...loadSavedCustomChannels(), ...BUILTIN_FREE_IPTV_CHANNELS];
}
