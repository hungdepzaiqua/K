import { useEffect, useRef, useState } from 'react';
import { Globe, MessageSquare, Send, X } from 'lucide-react';
import { WorldChatMessage } from '../game/clubTypes';
import { PixelSpriteImg } from './PixelSpriteImg';
import { audioEngine } from '../game/audioEngine';

interface WorldChatPanelProps {
  playerName: string;
  avatarId: string;
  onJoinClubFromWorld?: (code: string) => void;
}

export function WorldChatPanel({
  playerName,
  avatarId,
  onJoinClubFromWorld,
}: WorldChatPanelProps) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<WorldChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [connected, setConnected] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    fetch('/api/world-chat')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { messages?: WorldChatMessage[] } | null) => {
        if (data?.messages) setMessages(data.messages);
      })
      .catch(() => {});

    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${proto}//${window.location.host}/ws/world`);
    wsRef.current = ws;

    ws.onopen = () => setConnected(true);
    ws.onclose = () => setConnected(false);
    ws.onmessage = (ev) => {
      try {
        const packet = JSON.parse(ev.data) as {
          type: string;
          messages?: WorldChatMessage[];
          message?: WorldChatMessage;
        };
        if (packet.type === 'world:history' && Array.isArray(packet.messages)) {
          setMessages(packet.messages);
        } else if (packet.type === 'world:message' && packet.message) {
          setMessages((prev) => [...prev.slice(-49), packet.message!]);
        }
      } catch {
        // Ignore malformed packets
      }
    };

    return () => {
      ws.close();
      wsRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (open && listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, open]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = input.trim();
    if (!clean || !wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
    audioEngine.playSfx('click');
    wsRef.current.send(
      JSON.stringify({
        type: 'world:chat',
        senderName: playerName,
        avatarId,
        text: clean,
      })
    );
    setInput('');
  };

  return (
    <div className="fixed bottom-4 right-4 z-40">
      {!open ? (
        <button
          type="button"
          onClick={() => {
            audioEngine.playSfx('click');
            setOpen(true);
          }}
          data-testid="world-chat-toggle"
          aria-label="Mở Chat Thế Giới"
          className="pixel-btn inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-sky-500 text-slate-950 font-display font-bold text-sm border-2 border-sky-200 shadow-xl cursor-pointer"
        >
          <Globe className="w-4 h-4" />
          Chat Thế Giới ({messages.length})
        </button>
      ) : (
        <div
          data-testid="world-chat-drawer"
          className="pixel-panel w-[340px] sm:w-[390px] rounded-2xl border-2 border-sky-400/70 shadow-2xl overflow-hidden flex flex-col"
        >
          <div className="px-4 py-3 bg-[#192236] border-b border-slate-700 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-sky-400" />
              <span className="font-display font-bold text-sm text-white">Chat Thế Giới</span>
              <span
                className={`text-[10px] font-mono-num px-1.5 py-0.5 rounded ${
                  connected ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-700 text-slate-400'
                }`}
              >
                {connected ? 'Trực tuyến' : 'Đang nối...'}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Đóng Chat Thế Giới"
              className="p-1 rounded-lg text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div
            ref={listRef}
            className="h-72 overflow-y-auto p-3 space-y-2.5 bg-[#0f1420]"
          >
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex items-start gap-2.5 p-2 rounded-lg border ${
                  m.isSystem
                    ? 'bg-amber-500/10 border-amber-500/30'
                    : 'bg-slate-900/90 border-slate-800'
                }`}
              >
                <PixelSpriteImg spriteId={m.avatarId || 'shiba'} alt={m.senderName} size={28} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-xs font-bold truncate ${
                        m.isSystem ? 'text-amber-300' : 'text-sky-300'
                      }`}
                    >
                      {m.senderName}
                    </span>
                    {m.clubCode && onJoinClubFromWorld && (
                      <button
                        type="button"
                        onClick={() => onJoinClubFromWorld(m.clubCode!)}
                        className="text-[10px] font-mono-num px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 cursor-pointer"
                      >
                        Club {m.clubCode}
                      </button>
                    )}
                  </div>
                  <p className="text-xs text-slate-200 leading-snug break-words mt-0.5">{m.text}</p>
                </div>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleSend}
            className="p-3 bg-[#192236] border-t border-slate-700 flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              maxLength={180}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Nhắn lên kênh Thế Giới..."
              data-testid="world-chat-input"
              className="flex-1 px-3 py-2 rounded-lg bg-slate-900 border border-slate-600 text-xs text-white"
            />
            <button
              type="submit"
              data-testid="world-chat-send"
              aria-label="Gửi tin nhắn thế giới"
              className="pixel-btn px-3.5 py-2 rounded-lg bg-sky-500 text-slate-950 font-display font-bold text-xs inline-flex items-center gap-1 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              Gửi
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
