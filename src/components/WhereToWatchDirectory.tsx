import React from 'react';
import { ExternalLink, Globe, Play, ShieldCheck, Sparkles, Tv } from 'lucide-react';
import { FreePlatformEntry, SportCategory } from '../types';
import { FREE_SPORTS_PLATFORMS } from '../data/platformsData';
import { ArenaLoader } from './ArenaLoader';

interface WhereToWatchDirectoryProps {
  selectedSport: SportCategory;
  onPlayPlatformStream: (platform: FreePlatformEntry) => void;
  onSyncPublicIptv: () => void;
  isSyncingIptv: boolean;
}

export const WhereToWatchDirectory: React.FC<WhereToWatchDirectoryProps> = ({
  selectedSport,
  onPlayPlatformStream,
  onSyncPublicIptv,
  isSyncingIptv,
}) => {
  const filtered = FREE_SPORTS_PLATFORMS.filter(
    (p) => selectedSport === 'all' || p.sportCategories.includes(selectedSport)
  );

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-400" />
            <h2 className="text-lg font-bold text-slate-100">
              Free Official & Broadcast Platforms Directory
            </h2>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            All legitimate free-to-air networks, FAST sports channels, YouTube/Twitch official broadcasts, and open IPTV streams
          </p>
        </div>

        <button
          onClick={onSyncPublicIptv}
          disabled={isSyncingIptv}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 transition cursor-pointer disabled:opacity-50"
        >
          {isSyncingIptv ? (
            <ArenaLoader inline label="Syncing..." />
          ) : (
            <>
              <Tv className="w-4 h-4" />
              <span>Sync Global Free Sports IPTV (iptv-org)</span>
            </>
          )}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {filtered.map((platform) => (
          <div
            key={platform.id}
            className="flex flex-col justify-between p-5 rounded-2xl bg-slate-900/90 hover:-translate-y-0.5 transition group"
          >
            <div>
              <div className="flex items-start justify-between gap-2 mb-3">
                <div>
                  <span
                    className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider text-white bg-gradient-to-r ${platform.color} mb-1.5`}
                  >
                    {platform.badge}
                  </span>
                  <h3 className="text-base font-bold text-slate-100 group-hover:text-emerald-400 transition">
                    {platform.name}
                  </h3>
                </div>
                <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-800/90 text-[11px] text-slate-300 shrink-0">
                  <Globe className="w-3 h-3 text-slate-400" />
                  {platform.region}
                </span>
              </div>

              <p className="text-xs text-slate-400 leading-relaxed mb-4">
                {platform.description}
              </p>

              <div className="flex flex-wrap gap-1.5 mb-5">
                {platform.features.map((feat) => (
                  <span
                    key={feat}
                    className="px-2 py-0.5 rounded-md bg-slate-950/90 border border-slate-800 text-[11px] text-slate-300"
                  >
                    {feat}
                  </span>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2 pt-3 border-t border-slate-800/80">
              {platform.streamUrl && (
                <button
                  onClick={() => onPlayPlatformStream(platform)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white transition cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  Watch In-App
                </button>
              )}
              {platform.id === 'iptv-org-sports' && (
                <button
                  onClick={onSyncPublicIptv}
                  disabled={isSyncingIptv}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white transition cursor-pointer"
                >
                  {isSyncingIptv ? (
                    <ArenaLoader inline label="Syncing..." />
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Load Channels In-App</span>
                    </>
                  )}
                </button>
              )}
              <a
                href={platform.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 transition"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Open Platform
              </a>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};
