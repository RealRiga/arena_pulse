import React, { useState } from 'react';
import {
  CheckCircle2,
  FileUp,
  Link2,
  Plus,
  Radio,
  Sparkles,
  Trash2,
  Tv,
  X,
} from 'lucide-react';
import { IPTVChannel, SportCategory } from '../types';
import { inferSportFromTitle, parseM3UPlaylist } from '../services/iptvService';
import { ArenaLoader } from './ArenaLoader';

interface PlaylistModalProps {
  isOpen: boolean;
  onClose: () => void;
  onPlayCustomUrl: (url: string, title: string) => void;
  onImportChannels: (channels: IPTVChannel[]) => void;
  customChannels: IPTVChannel[];
  onClearCustomChannels: () => void;
}

export const PlaylistModal: React.FC<PlaylistModalProps> = ({
  isOpen,
  onClose,
  onPlayCustomUrl,
  onImportChannels,
  customChannels,
  onClearCustomChannels,
}) => {
  const [activeTab, setActiveTab] = useState<'single' | 'm3u'>('single');
  const [streamUrl, setStreamUrl] = useState('');
  const [streamTitle, setStreamTitle] = useState('');
  const [saveToLibrary, setSaveToLibrary] = useState(true);

  const [m3uUrl, setM3uUrl] = useState('');
  const [m3uRawText, setM3uRawText] = useState('');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [isLoadingM3u, setIsLoadingM3u] = useState(false);

  if (!isOpen) return null;

  const handlePlaySingle = (e: React.FormEvent) => {
    e.preventDefault();
    if (!streamUrl.trim()) return;
    const title = streamTitle.trim() || 'Custom Live Stream';

    if (saveToLibrary) {
      const newCh: IPTVChannel = {
        id: `custom-${Date.now()}`,
        name: title,
        group: 'My Custom Streams',
        url: streamUrl.trim(),
        sport: inferSportFromTitle(title, 'Custom'),
        isCustom: true,
      };
      onImportChannels([newCh]);
    }

    onPlayCustomUrl(streamUrl.trim(), title);
    setStreamUrl('');
    setStreamTitle('');
    onClose();
  };

  const handleFetchM3uUrl = async () => {
    if (!m3uUrl.trim()) return;
    setIsLoadingM3u(true);
    setStatusMessage(null);
    try {
      const res = await fetch(m3uUrl.trim());
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const text = await res.text();
      const parsed = parseM3UPlaylist(text, true);
      if (parsed.length === 0) {
        setStatusMessage('No valid stream URLs found in that playlist.');
      } else {
        onImportChannels(parsed);
        setStatusMessage(`Imported ${parsed.length} channels into your IPTV library!`);
        setM3uUrl('');
      }
    } catch (err: any) {
      setStatusMessage(
        `Could not fetch remote M3U (${err?.message || 'CORS error'}). Try pasting the M3U contents below.`
      );
    } finally {
      setIsLoadingM3u(false);
    }
  };

  const handleParseRawM3u = () => {
    if (!m3uRawText.trim()) return;
    const parsed = parseM3UPlaylist(m3uRawText, true);
    if (parsed.length === 0) {
      setStatusMessage('No valid http/https stream links found in the pasted text.');
    } else {
      onImportChannels(parsed);
      setStatusMessage(`Imported ${parsed.length} channels from pasted M3U text!`);
      setM3uRawText('');
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result || '');
      const parsed = parseM3UPlaylist(content, true);
      if (parsed.length > 0) {
        onImportChannels(parsed);
        setStatusMessage(`Imported ${parsed.length} channels from ${file.name}!`);
      } else {
        setStatusMessage(`No valid stream URLs found in ${file.name}.`);
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
      <div className="w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-slate-900 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <Tv className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-100">
                Bring Your Own Stream & M3U Playlist Hub
              </h3>
              <p className="text-xs text-slate-400">
                Play any HLS (.m3u8), YouTube Live, Twitch, MP4, Embed URL, or import full M3U IPTV playlists
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-slate-800 bg-slate-950/40 px-6 pt-3 gap-3">
          <button
            onClick={() => setActiveTab('single')}
            className={`pb-3 text-xs font-semibold border-b-2 transition cursor-pointer ${
              activeTab === 'single'
                ? 'border-emerald-500 text-emerald-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            Direct Stream URL (.m3u8 / YouTube / Twitch / Iframe)
          </button>
          <button
            onClick={() => setActiveTab('m3u')}
            className={`pb-3 text-xs font-semibold border-b-2 transition cursor-pointer ${
              activeTab === 'm3u'
                ? 'border-emerald-500 text-emerald-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            Import M3U / M3U8 Playlist ({customChannels.length} Saved)
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
          {statusMessage && (
            <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{statusMessage}</span>
            </div>
          )}

          {activeTab === 'single' ? (
            <form onSubmit={handlePlaySingle} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Stream or Embed URL *
                </label>
                <input
                  type="text"
                  required
                  value={streamUrl}
                  onChange={(e) => setStreamUrl(e.target.value)}
                  placeholder="https://example.com/live/master.m3u8 or https://youtube.com/watch?v=... or https://twitch.tv/..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Match / Channel Title (Optional)
                </label>
                <input
                  type="text"
                  value={streamTitle}
                  onChange={(e) => setStreamTitle(e.target.value)}
                  placeholder="e.g., Champions League Main Feed HD"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={saveToLibrary}
                  onChange={(e) => setSaveToLibrary(e.target.checked)}
                  className="rounded border-slate-700 text-emerald-500 focus:ring-emerald-500"
                />
                Save this stream to my local IPTV channel sidebar for quick access
              </label>

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-300 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-600/20 transition cursor-pointer"
                >
                  <Radio className="w-4 h-4" />
                  Launch in Live Player
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-5">
              {/* Remote M3U URL */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-300">
                  1. Load M3U Playlist from URL
                </label>
                <div className="flex gap-2">
                  <input
                    type="url"
                    value={m3uUrl}
                    onChange={(e) => setM3uUrl(e.target.value)}
                    placeholder="https://iptv-org.github.io/iptv/categories/sports.m3u"
                    className="flex-1 px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
                  />
                  <button
                    type="button"
                    disabled={isLoadingM3u}
                    onClick={handleFetchM3uUrl}
                    className="px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white transition cursor-pointer"
                  >
                    {isLoadingM3u ? <ArenaLoader inline label="Loading..." /> : 'Import URL'}
                  </button>
                </div>
              </div>

              {/* Upload local .m3u / .m3u8 file */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-300">
                  2. Upload Local .M3U / .M3U8 File
                </label>
                <label className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-dashed border-slate-700 hover:border-emerald-500/60 bg-slate-950/60 text-xs text-slate-300 cursor-pointer transition">
                  <FileUp className="w-4 h-4 text-emerald-400" />
                  <span>Choose an .m3u or .m3u8 file from your computer</span>
                  <input
                    type="file"
                    accept=".m3u,.m3u8,text/plain"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>
              </div>

              {/* Paste raw M3U text */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-300">
                  3. Or Paste Raw #EXTM3U Playlist Content
                </label>
                <textarea
                  rows={4}
                  value={m3uRawText}
                  onChange={(e) => setM3uRawText(e.target.value)}
                  placeholder={`#EXTM3U\n#EXTINF:-1 group-title="Football",Real Madrid TV\nhttps://rmtv.akamaized.net/hls/live/2043153/rmtv-es-web/master.m3u8`}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-emerald-500"
                />
                <div className="flex items-center justify-between">
                  {customChannels.length > 0 && (
                    <button
                      type="button"
                      onClick={onClearCustomChannels}
                      className="inline-flex items-center gap-1.5 text-xs text-rose-400 hover:text-rose-300 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Clear {customChannels.length} custom saved channels
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleParseRawM3u}
                    className="ml-auto px-4 py-2 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-100 transition cursor-pointer"
                  >
                    Parse & Add Pasted Channels
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
