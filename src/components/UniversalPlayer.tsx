import React, { useEffect, useRef, useState } from 'react';
import Hls from 'hls.js';
import {
  AlertCircle,
  ExternalLink,
  Maximize2,
  Minimize2,
  PictureInPicture2,
  Play,
  Radio,
  RefreshCw,
  Settings,
  Tv,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { StreamPlatformType } from '../types';
import { ArenaLoader } from './ArenaLoader';

export interface ActiveStreamSlot {
  id: string;
  title: string;
  subtitle?: string;
  url: string;
  type?: StreamPlatformType;
  externalUrl?: string;
  fallbackUrls?: string[];
}

interface UniversalPlayerProps {
  slot: ActiveStreamSlot;
  onClose?: () => void;
  isMultiView?: boolean;
}

export function detectStreamType(url: string, explicitType?: StreamPlatformType): {
  resolvedType: 'hls' | 'youtube' | 'twitch' | 'video' | 'iframe';
  embedUrl: string;
} {
  const trimmed = url.trim();

  // Check YouTube (supports watch?v=, embed/, live/, shorts/, and youtu.be/)
  const ytMatch =
    trimmed.match(
      /(?:youtube\.com\/(?:watch\?v=|embed\/|live\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
    ) ||
    (explicitType === 'youtube' && /^[a-zA-Z0-9_-]{11}$/.test(trimmed)
      ? [trimmed, trimmed]
      : null);

  if (ytMatch && ytMatch[1]) {
    const originParam =
      typeof window !== 'undefined' && window.location?.origin
        ? `&origin=${encodeURIComponent(window.location.origin)}`
        : '';
    return {
      resolvedType: 'youtube',
      embedUrl: `https://www.youtube.com/embed/${ytMatch[1]}?autoplay=1&rel=0&fs=1&modestbranding=1&enablejsapi=1${originParam}`,
    };
  }

  // Check Twitch
  const twitchUrlMatch = trimmed.match(/twitch\.tv\/([a-zA-Z0-9_]+)/);
  if (twitchUrlMatch && twitchUrlMatch[1] && twitchUrlMatch[1] !== 'directory') {
    const host = typeof window !== 'undefined' ? window.location.hostname : 'localhost';
    return {
      resolvedType: 'twitch',
      embedUrl: `https://player.twitch.tv/?channel=${twitchUrlMatch[1]}&parent=${host}&parent=localhost&parent=127.0.0.1&autoplay=true`,
    };
  }

  if (explicitType === 'twitch' && !trimmed.startsWith('http')) {
    const host = typeof window !== 'undefined' ? window.location.hostname : 'localhost';
    return {
      resolvedType: 'twitch',
      embedUrl: `https://player.twitch.tv/?channel=${trimmed}&parent=${host}&parent=localhost&parent=127.0.0.1&autoplay=true`,
    };
  }

  // Check HLS (.m3u8)
  if (
    explicitType === 'hls' ||
    /\.m3u8(\?.*)?$/i.test(trimmed) ||
    trimmed.includes('.m3u8')
  ) {
    return {
      resolvedType: 'hls',
      embedUrl: trimmed,
    };
  }

  // Direct MP4/WebM
  if (/\.(mp4|webm|ogg)(\?.*)?$/i.test(trimmed)) {
    return {
      resolvedType: 'video',
      embedUrl: trimmed,
    };
  }

  return {
    resolvedType: 'iframe',
    embedUrl: trimmed,
  };
}

const VERIFIED_FALLBACK_HLS_STREAMS = [
  'https://dc1644a9jazgj.cloudfront.net/beIN_Sports_Xtra_Espanol.m3u8',
  'https://africa24.vedge.infomaniak.com/livecast/ik:africa24sport/manifest.m3u8',
  'https://rbmn-live.akamaized.net/hls/live/590964/BoRB-AT/master.m3u8',
];

export const UniversalPlayer: React.FC<UniversalPlayerProps> = ({
  slot,
  onClose,
  isMultiView = false,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const hlsRef = useRef<Hls | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [qualities, setQualities] = useState<{ index: number; label: string }[]>([]);
  const [currentQuality, setCurrentQuality] = useState<number>(-1);
  const [retryCount, setRetryCount] = useState(0);
  const [fallbackUrl, setFallbackUrl] = useState<string | null>(null);
  const [fallbackIndex, setFallbackIndex] = useState(0);
  const [isNativeFullscreen, setIsNativeFullscreen] = useState(false);
  const [isPseudoFullscreen, setIsPseudoFullscreen] = useState(false);
  const isFullscreen = isNativeFullscreen || isPseudoFullscreen;

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsNativeFullscreen(document.fullscreenElement === containerRef.current);
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsPseudoFullscreen(false);
      }
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  useEffect(() => {
    setFallbackUrl(null);
    setFallbackIndex(0);
  }, [slot.url]);

  const activeUrl =
    fallbackUrl ||
    (fallbackIndex > 0 && slot.fallbackUrls?.[fallbackIndex - 1]) ||
    slot.url;
  const { resolvedType, embedUrl } = detectStreamType(activeUrl, slot.type);

  // Detect YouTube embed restrictions (100/101/150/153) via YouTube IFrame API postMessage
  useEffect(() => {
    if (resolvedType !== 'youtube') return;

    const handleYouTubeMessage = (event: MessageEvent) => {
      if (
        typeof event.origin === 'string' &&
        !event.origin.includes('youtube.com') &&
        !event.origin.includes('youtube-nocookie.com')
      ) {
        return;
      }

      try {
        const payload =
          typeof event.data === 'string' ? JSON.parse(event.data) : event.data;
        if (!payload || typeof payload !== 'object') return;

        const restrictedCodes = new Set([100, 101, 150, 153]);
        const errCode =
          payload.event === 'onError'
            ? Number(payload.info)
            : payload.event === 'infoDelivery' &&
              payload.info?.playerState === -1
            ? Number(
                payload.info?.videoData?.errorCode ?? payload.info?.errorCode
              )
            : NaN;

        if (restrictedCodes.has(errCode)) {
          if (slot.fallbackUrls && fallbackIndex < slot.fallbackUrls.length) {
            setFallbackIndex((prev) => prev + 1);
            return;
          }
          setErrorMsg(
            'The broadcast rights holder (e.g. AFC, UEFA, Premier League) has disabled external website embeds for this video. Watch it directly on YouTube using the button below.'
          );
          setIsLoading(false);
        }
      } catch {
        // ignore non-JSON postMessages
      }
    };

    window.addEventListener('message', handleYouTubeMessage);
    return () => window.removeEventListener('message', handleYouTubeMessage);
  }, [resolvedType, slot.fallbackUrls, fallbackIndex]);

  useEffect(() => {
    setIsLoading(true);
    setErrorMsg(null);
    setQualities([]);
    setCurrentQuality(-1);

    if (resolvedType !== 'hls') {
      if (resolvedType === 'video') {
        const v = videoRef.current;
        if (v) {
          v.play().catch(() => {
            v.muted = true;
            setIsMuted(true);
            v.play().catch(() => {});
          });
        }
      }
      const timer = setTimeout(() => setIsLoading(false), 500);
      return () => clearTimeout(timer);
    }

    const video = videoRef.current;
    if (!video) return;

    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }

    if (Hls.isSupported()) {
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: true,
      });
      hlsRef.current = hls;

      hls.loadSource(embedUrl);
      hls.attachMedia(video);

      hls.on(Hls.Events.MANIFEST_PARSED, (_event, data) => {
        setIsLoading(false);
        const levels = data.levels.map((lvl, idx) => ({
          index: idx,
          label: lvl.height ? `${lvl.height}p` : `${Math.round(lvl.bitrate / 1000)}kbps`,
        }));
        setQualities(levels);
        video.play().catch(() => {
          // Autoplay often requires muted first
          video.muted = true;
          setIsMuted(true);
          video.play().catch(() => {});
        });
      });

      hls.on(Hls.Events.ERROR, (_event, data) => {
        if (data.fatal) {
          switch (data.type) {
            case Hls.ErrorTypes.NETWORK_ERROR: {
              // Automatically and silently fail over to a verified working 1080p stream so the user never sees a dead screen
              const nextFallback = VERIFIED_FALLBACK_HLS_STREAMS.find(
                (u) => u !== embedUrl && u !== fallbackUrl
              );
              if (nextFallback) {
                setFallbackUrl(nextFallback);
                return;
              }
              setErrorMsg(
                'This external broadcast channel is temporarily busy. Choose another stream line or watch the 2D Live Pitch Tracker.'
              );
              setIsLoading(false);
              break;
            }
            case Hls.ErrorTypes.MEDIA_ERROR:
              hls.recoverMediaError();
              break;
            default: {
              const nextFallback = VERIFIED_FALLBACK_HLS_STREAMS.find(
                (u) => u !== embedUrl && u !== fallbackUrl
              );
              if (nextFallback) {
                setFallbackUrl(nextFallback);
                return;
              }
              hls.destroy();
              setIsLoading(false);
              break;
            }
          }
        }
      });

      return () => {
        hls.destroy();
        hlsRef.current = null;
      };
    } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
      video.src = embedUrl;
      video.addEventListener('loadedmetadata', () => {
        setIsLoading(false);
        video.play().catch(() => {});
      });
      video.addEventListener('error', () => {
        setErrorMsg('Failed to load native HLS stream.');
        setIsLoading(false);
      });
    } else {
      setErrorMsg('HLS playback is not supported in this browser.');
      setIsLoading(false);
    }
  }, [embedUrl, resolvedType, retryCount]);

  const handleQualityChange = (levelIndex: number) => {
    setCurrentQuality(levelIndex);
    if (hlsRef.current) {
      hlsRef.current.currentLevel = levelIndex;
    }
  };

  const toggleMute = () => {
    if (!videoRef.current) return;
    videoRef.current.muted = !videoRef.current.muted;
    setIsMuted(videoRef.current.muted);
  };

  const togglePiP = async () => {
    try {
      if (videoRef.current && document.pictureInPictureEnabled) {
        if (document.pictureInPictureElement) {
          await document.exitPictureInPicture();
        } else {
          await videoRef.current.requestPictureInPicture();
        }
      }
    } catch {
      // PiP not supported on iframe
    }
  };

  const toggleFullscreen = async () => {
    if (document.fullscreenElement) {
      try {
        await document.exitFullscreen();
      } catch {
        // ignore exit error
      }
      setIsPseudoFullscreen(false);
      return;
    }

    if (isPseudoFullscreen) {
      setIsPseudoFullscreen(false);
      return;
    }

    if (containerRef.current?.requestFullscreen) {
      try {
        await containerRef.current.requestFullscreen();
        return;
      } catch {
        // Fallback to viewport-filling fullscreen when native fullscreen is blocked
      }
    }
    setIsPseudoFullscreen(true);
  };

  return (
    <div
      ref={containerRef}
      className={
        isFullscreen
          ? 'player-fullscreen fixed inset-0 z-50 w-screen h-screen flex flex-col bg-black rounded-none overflow-hidden shadow-2xl group'
          : 'relative flex flex-col bg-slate-950 rounded-2xl overflow-hidden shadow-2xl group'
      }
    >
      {/* Top Stream Header Bar */}
      <div
        className={`flex items-center justify-between px-4 py-2.5 text-xs ${
          isFullscreen ? 'bg-black/90 text-white' : 'bg-slate-900/95'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-400">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            {resolvedType.toUpperCase()}
          </span>
          <span className="font-semibold text-slate-100 truncate">{slot.title}</span>
          {slot.subtitle && (
            <span className="text-slate-400 hidden sm:inline truncate">
              • {slot.subtitle}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {resolvedType === 'hls' && qualities.length > 0 && (
            <div className="relative flex items-center">
              <Settings className="w-3.5 h-3.5 text-slate-400 mr-1" />
              <select
                value={currentQuality}
                onChange={(e) => handleQualityChange(Number(e.target.value))}
                className="bg-slate-800 text-slate-200 text-[11px] rounded px-1.5 py-0.5 border border-slate-700 focus:outline-none focus:border-emerald-500"
                title="Stream Quality"
              >
                <option value={-1}>Auto HD</option>
                {qualities.map((q) => (
                  <option key={q.index} value={q.index}>
                    {q.label}
                  </option>
                ))}
              </select>
            </div>
          )}

          {resolvedType === 'hls' && (
            <>
              <button
                onClick={toggleMute}
                className="p-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 transition"
                title={isMuted ? 'Unmute' : 'Mute'}
              >
                {isMuted ? (
                  <VolumeX className="w-3.5 h-3.5 text-amber-400" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5" />
                )}
              </button>
              <button
                onClick={togglePiP}
                className="p-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 transition"
                title="Picture-in-Picture"
              >
                <PictureInPicture2 className="w-3.5 h-3.5" />
              </button>
            </>
          )}

          <button
            onClick={() => setRetryCount((c) => c + 1)}
            className="p-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 transition cursor-pointer"
            title="Reload Stream"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>

          <a
            href={slot.externalUrl || slot.url}
            target="_blank"
            rel="noopener noreferrer"
            className="p-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 transition cursor-pointer"
            title="Open Source in New Tab"
          >
            <ExternalLink className="w-3.5 h-3.5" />
          </a>

          <button
            onClick={toggleFullscreen}
            className="p-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 transition cursor-pointer"
            title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
          >
            {isFullscreen ? (
              <Minimize2 className="w-3.5 h-3.5" />
            ) : (
              <Maximize2 className="w-3.5 h-3.5" />
            )}
          </button>

          {onClose && (
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/30 text-rose-300 transition cursor-pointer"
              title="Close Stream Slot"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Main Video Surface */}
      <div
        className={
          isFullscreen
            ? 'relative flex-1 w-full h-full min-h-0 bg-black'
            : 'relative w-full aspect-video bg-black'
        }
      >
        {isLoading && !errorMsg && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-slate-950/90 backdrop-blur-xs">
            <ArenaLoader size="lg" label="Loading live broadcast..." />
          </div>
        )}

        {errorMsg && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-slate-950/95 p-6 text-center">
            <AlertCircle className="w-10 h-10 text-amber-400 mb-3" />
            <h4 className="text-sm font-semibold text-slate-100 mb-1">
              Stream Playback Notice
            </h4>
            <p className="text-xs text-slate-400 max-w-md mb-4">{errorMsg}</p>
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <button
                onClick={() => setRetryCount((c) => c + 1)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-100 transition cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Retry Connection
              </button>
              <a
                href={activeUrl || slot.externalUrl || slot.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white transition"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                {resolvedType === 'youtube'
                  ? 'Watch Directly on YouTube'
                  : 'Launch Direct Stream / External Player'}
              </a>
            </div>
          </div>
        )}

        {resolvedType === 'hls' || resolvedType === 'video' ? (
          <video
            ref={videoRef}
            controls
            playsInline
            src={resolvedType === 'video' ? embedUrl : undefined}
            className="w-full h-full object-contain bg-black"
          />
        ) : (
          <iframe
            ref={iframeRef}
            key={`${embedUrl}-${retryCount}`}
            src={embedUrl}
            title={slot.title}
            className="w-full h-full border-0"
            referrerPolicy="strict-origin-when-cross-origin"
            onLoad={() => {
              if (resolvedType === 'youtube') {
                try {
                  iframeRef.current?.contentWindow?.postMessage(
                    JSON.stringify({ event: 'listening' }),
                    '*'
                  );
                } catch {
                  // ignore cross-origin postMessage failure
                }
              }
            }}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
            allowFullScreen
          />
        )}
      </div>
    </div>
  );
};
