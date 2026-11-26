import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Flame, MessageSquare, Send, ThumbsUp, User } from 'lucide-react';
import { LiveMatch, MatchKeyEvent } from '../types';

interface MatchLiveChatProps {
  match: LiveMatch;
  keyEvents: MatchKeyEvent[];
}

interface ChatMessage {
  id: string;
  author: string;
  text: string;
  timestamp: string;
  isSystem?: boolean;
  isSelf?: boolean;
}

interface PollState {
  home: number;
  draw: number;
  away: number;
  userVote?: 'home' | 'draw' | 'away';
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function getInitialPoll(matchId: string): PollState {
  try {
    const saved = localStorage.getItem(`arenapulse_poll_${matchId}`);
    if (saved) return JSON.parse(saved);
  } catch {
    // ignore storage errors
  }
  const seed = hashSeed(matchId);
  return {
    home: 42 + (seed % 58),
    draw: 18 + ((seed >> 3) % 27),
    away: 35 + ((seed >> 6) % 52),
  };
}

function getInitialUserHandle(): string {
  try {
    const saved = localStorage.getItem('arenapulse_chat_user');
    if (saved) return saved;
    const generated = `Fan_${Math.floor(1000 + Math.random() * 9000)}`;
    localStorage.setItem('arenapulse_chat_user', generated);
    return generated;
  } catch {
    return 'ArenaFan';
  }
}

function getInitialMessages(match: LiveMatch): ChatMessage[] {
  try {
    const saved = localStorage.getItem(`arenapulse_chat_${match.id}`);
    if (saved) return JSON.parse(saved);
  } catch {
    // ignore storage errors
  }

  return [
    {
      id: `welcome-${match.id}`,
      author: 'ArenaPulse Live',
      text: `Match room open for ${match.homeTeam.name} vs ${match.awayTeam.name}. Share live reactions & predictions!`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isSystem: true,
    },
  ];
}

const QUICK_REACTIONS = [
  '⚽ GOAL!',
  '🔥 What a play!',
  '🟨 Foul!',
  '🟥 Red card?!',
  '👏 Big save!',
  '🔄 Good sub!',
];

export const MatchLiveChat: React.FC<MatchLiveChatProps> = ({
  match,
  keyEvents,
}) => {
  const [poll, setPoll] = useState<PollState>(() => getInitialPoll(match.id));
  const [userHandle, setUserHandle] = useState<string>(() => getInitialUserHandle());
  const [isEditingName, setIsEditingName] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>(() => getInitialMessages(match));
  const [inputText, setInputText] = useState('');
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setPoll(getInitialPoll(match.id));
    setMessages(getInitialMessages(match));
  }, [match.id]);

  useEffect(() => {
    try {
      localStorage.setItem(`arenapulse_poll_${match.id}`, JSON.stringify(poll));
    } catch {
      // ignore
    }
  }, [poll, match.id]);

  useEffect(() => {
    try {
      localStorage.setItem(`arenapulse_chat_${match.id}`, JSON.stringify(messages));
    } catch {
      // ignore
    }
  }, [messages, match.id]);

  const handleVote = (choice: 'home' | 'draw' | 'away') => {
    setPoll((prev) => {
      if (prev.userVote === choice) return prev;
      const next = { ...prev };
      if (prev.userVote) {
        next[prev.userVote] = Math.max(0, next[prev.userVote] - 1);
      }
      next[choice] += 1;
      next.userVote = choice;
      return next;
    });
  };

  const handleSend = (textToSend?: string) => {
    const clean = (textToSend ?? inputText).trim();
    if (!clean) return;
    const msg: ChatMessage = {
      id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      author: userHandle.trim() || 'ArenaFan',
      text: clean,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isSelf: true,
    };
    setMessages((prev) => [...prev.slice(-79), msg]);
    if (!textToSend) setInputText('');
    setTimeout(() => {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 50);
  };

  const handleSaveName = (nextName: string) => {
    const clean = nextName.trim() || 'ArenaFan';
    setUserHandle(clean);
    setIsEditingName(false);
    try {
      localStorage.setItem('arenapulse_chat_user', clean);
    } catch {
      // ignore
    }
  };

  const showDraw = match.sport === 'football';
  const totalVotes = poll.home + poll.away + (showDraw ? poll.draw : 0) || 1;
  const homePct = Math.round((poll.home / totalVotes) * 100);
  const drawPct = showDraw ? Math.round((poll.draw / totalVotes) * 100) : 0;
  const awayPct = Math.max(0, 100 - homePct - drawPct);

  // Merge real live match event callouts into the chat feed
  const eventCallouts: ChatMessage[] = useMemo(() => {
    return keyEvents
      .filter(
        (ev) =>
          ev.isScoring ||
          ev.type === 'card' ||
          ev.type === 'red-card' ||
          ev.type === 'substitution'
      )
      .slice(-6)
      .map((ev) => {
        const teamLabel =
          ev.teamSide === 'home' ? match.homeTeam.shortName : match.awayTeam.shortName;
        let desc = '';
        if (ev.isScoring) {
          desc = `⚽ GOAL (${teamLabel}) — ${ev.playerName || ev.typeText}${
            ev.assistName ? ` • Assist: ${ev.assistName}` : ''
          }`;
        } else if (ev.type === 'substitution') {
          desc = `🔄 SUB (${teamLabel}) — IN: ${ev.playerName || 'Sub'}${
            ev.playerOutName ? ` | OUT: ${ev.playerOutName}` : ''
          }`;
        } else if (ev.isRedCard || ev.type === 'red-card') {
          desc = `🟥 RED CARD (${teamLabel}) — ${ev.playerName || ev.typeText}`;
        } else {
          desc = `🟨 YELLOW CARD (${teamLabel}) — ${ev.playerName || ev.typeText}`;
        }
        return {
          id: `callout-${ev.id}`,
          author: `LIVE ${ev.clock || ''}`.trim(),
          text: desc,
          timestamp: ev.clock || 'LIVE',
          isSystem: true,
        };
      });
  }, [keyEvents, match.homeTeam.shortName, match.awayTeam.shortName]);

  const combinedFeed = useMemo(() => {
    return [...eventCallouts, ...messages];
  }, [eventCallouts, messages]);

  return (
    <div className="space-y-4">
      {/* Live Fan Prediction Poll */}
      <div className="p-4 rounded-xl bg-slate-950/70 space-y-3">
        <div className="flex items-center justify-between text-xs">
          <span className="font-extrabold text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
            <ThumbsUp className="w-3.5 h-3.5" />
            Who Will Win? Live Fan Poll
          </span>
          <span className="text-[11px] text-slate-400 font-semibold">
            {totalVotes} votes
          </span>
        </div>

        <div
          className={`grid gap-2 ${
            showDraw ? 'grid-cols-3' : 'grid-cols-2'
          }`}
        >
          <button
            onClick={() => handleVote('home')}
            className={`px-3 py-2 rounded-xl text-xs font-bold transition cursor-pointer flex items-center justify-between ${
              poll.userVote === 'home'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'bg-slate-900/90 text-slate-200 hover:bg-slate-800'
            }`}
          >
            <span className="truncate">{match.homeTeam.shortName}</span>
            <span className="font-mono">{homePct}%</span>
          </button>

          {showDraw && (
            <button
              onClick={() => handleVote('draw')}
              className={`px-3 py-2 rounded-xl text-xs font-bold transition cursor-pointer flex items-center justify-between ${
                poll.userVote === 'draw'
                  ? 'bg-amber-600 text-white shadow-sm'
                  : 'bg-slate-900/90 text-slate-200 hover:bg-slate-800'
              }`}
            >
              <span>Draw</span>
              <span className="font-mono">{drawPct}%</span>
            </button>
          )}

          <button
            onClick={() => handleVote('away')}
            className={`px-3 py-2 rounded-xl text-xs font-bold transition cursor-pointer flex items-center justify-between ${
              poll.userVote === 'away'
                ? 'bg-sky-600 text-white shadow-sm'
                : 'bg-slate-900/90 text-slate-200 hover:bg-slate-800'
            }`}
          >
            <span className="truncate">{match.awayTeam.shortName}</span>
            <span className="font-mono">{awayPct}%</span>
          </button>
        </div>

        <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden flex">
          <div
            className="bg-emerald-500 h-full transition-all"
            style={{ width: `${homePct}%` }}
          />
          {showDraw && (
            <div
              className="bg-amber-500 h-full transition-all"
              style={{ width: `${drawPct}%` }}
            />
          )}
          <div
            className="bg-sky-500 h-full transition-all"
            style={{ width: `${awayPct}%` }}
          />
        </div>
      </div>

      {/* Interactive Live Match Chat Room */}
      <div className="p-4 rounded-xl bg-slate-950/70 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-extrabold text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
            <MessageSquare className="w-3.5 h-3.5" />
            Live Match Chat
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] bg-rose-500/20 text-rose-400">
              <Flame className="w-3 h-3" /> Active
            </span>
          </span>

          {isEditingName ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSaveName(userHandle);
              }}
              className="flex items-center gap-1.5"
            >
              <input
                type="text"
                value={userHandle}
                onChange={(e) => setUserHandle(e.target.value)}
                maxLength={20}
                autoFocus
                className="px-2.5 py-1 rounded-lg bg-slate-900 text-xs text-slate-100 focus:outline-none w-32"
              />
              <button
                type="submit"
                className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-emerald-600 text-white cursor-pointer"
              >
                Save
              </button>
            </form>
          ) : (
            <button
              onClick={() => setIsEditingName(true)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-900/90 hover:bg-slate-800 text-[11px] font-semibold text-slate-300 cursor-pointer"
              title="Click to change your chat name"
            >
              <User className="w-3 h-3 text-emerald-400" />
              {userHandle}
            </button>
          )}
        </div>

        {/* Live Feed Messages + Match Event Banners */}
        <div className="max-h-64 overflow-y-auto space-y-2 pr-1">
          {combinedFeed.map((m) => (
            <div
              key={m.id}
              className={`px-3 py-2 rounded-xl text-xs ${
                m.isSystem
                  ? 'bg-emerald-500/10 text-emerald-400 font-semibold'
                  : m.isSelf
                  ? 'bg-slate-900/90 text-slate-100'
                  : 'bg-slate-900/60 text-slate-200'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-0.5">
                <span
                  className={`text-[11px] font-extrabold ${
                    m.isSystem
                      ? 'text-emerald-400'
                      : m.isSelf
                      ? 'text-sky-400'
                      : 'text-amber-300'
                  }`}
                >
                  {m.author}
                </span>
                <span className="text-[10px] text-slate-500">{m.timestamp}</span>
              </div>
              <p className="leading-relaxed">{m.text}</p>
            </div>
          ))}
          <div ref={chatEndRef} />
        </div>

        {/* One-Click Quick Fan Reactions */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-1">
          {QUICK_REACTIONS.map((reaction) => (
            <button
              key={reaction}
              type="button"
              onClick={() => handleSend(reaction)}
              className="px-2.5 py-1 rounded-full bg-slate-900/90 hover:bg-emerald-600 hover:text-white text-[11px] font-bold text-slate-300 transition cursor-pointer shrink-0"
            >
              {reaction}
            </button>
          ))}
        </div>

        {/* Message Composer */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="flex items-center gap-2"
        >
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder={`Chat about ${match.homeTeam.shortName} vs ${match.awayTeam.shortName}...`}
            className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-900/90 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white transition cursor-pointer shrink-0"
          >
            <Send className="w-3.5 h-3.5" />
            Send
          </button>
        </form>
      </div>
    </div>
  );
};
