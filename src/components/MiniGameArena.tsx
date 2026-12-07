import { useCallback, useEffect, useRef, useState } from 'react';
import { Gamepad2, Play, RefreshCw, RotateCcw, Trophy, Users } from 'lucide-react';
import {
  MINIGAME_ARENA_H,
  MINIGAME_ARENA_W,
  MiniGameRoomState,
  PublicMiniGameRoomSummary,
  computeMiniGamePlacementReward,
} from '../game/miniGameTypes';
import { PlayerProgress } from '../game/rules';
import { getHdSpriteCanvas } from '../game/pixelSprites';
import { audioEngine } from '../game/audioEngine';

interface MiniGameArenaProps {
  progress: PlayerProgress;
  onClaimMiniGameReward: (gold: number, tickets: number) => void;
  onShowToast: (msg: string) => void;
}

export function MiniGameArena({
  progress,
  onClaimMiniGameReward,
  onShowToast,
}: MiniGameArenaProps) {
  const [roomInput, setRoomInput] = useState('SAOROI');
  const [roomState, setRoomState] = useState<MiniGameRoomState | null>(null);
  const clientPlayerIdRef = useRef<string>(
    `mg-${Math.random().toString(36).slice(2, 9)}`
  );
  const [myId, setMyId] = useState<string>(clientPlayerIdRef.current);
  const [openRooms, setOpenRooms] = useState<PublicMiniGameRoomSummary[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [rewardClaimed, setRewardClaimed] = useState(false);

  const wsRef = useRef<WebSocket | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const roomStateRef = useRef<MiniGameRoomState | null>(null);
  const myIdRef = useRef<string>('');
  const keysHeldRef = useRef<Set<string>>(new Set());
  const localPosRef = useRef<{ x: number; y: number }>({
    x: MINIGAME_ARENA_W / 2,
    y: MINIGAME_ARENA_H - 42,
  });
  const lastMoveSentRef = useRef<number>(0);

  roomStateRef.current = roomState;
  myIdRef.current = myId;

  const refreshOpenRooms = useCallback(async () => {
    try {
      const res = await fetch('/api/minigame/rooms');
      if (!res.ok) return;
      const data = (await res.json()) as { rooms?: PublicMiniGameRoomSummary[] };
      setOpenRooms(data.rooms ?? []);
    } catch {
      // Ignore network hiccups
    }
  }, []);

  useEffect(() => {
    void refreshOpenRooms();
    const timer = window.setInterval(() => {
      void refreshOpenRooms();
    }, 5000);
    return () => window.clearInterval(timer);
  }, [refreshOpenRooms]);

  const sendMove = useCallback((x: number, y: number, force = false) => {
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) return;
    const now = performance.now();
    if (!force && now - lastMoveSentRef.current < 45) return;
    lastMoveSentRef.current = now;
    localPosRef.current = { x, y };
    ws.send(JSON.stringify({ type: 'mg:move', x, y }));
  }, []);

  const connectRoom = useCallback(
    (codeToJoin: string) => {
      const cleanCode = codeToJoin.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12) || 'SAOROI';
      setRoomInput(cleanCode);
      setErrorMsg(null);
      setRewardClaimed(false);

      if (wsRef.current) {
        try {
          wsRef.current.close();
        } catch {
          // ignore
        }
        wsRef.current = null;
      }

      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${protocol}//${window.location.host}/ws/minigame`);
      wsRef.current = ws;

      ws.onopen = () => {
        setMyId(clientPlayerIdRef.current);
        ws.send(
          JSON.stringify({
            type: 'mg:join',
            code: cleanCode,
            playerId: clientPlayerIdRef.current,
            playerName: progress.playerName,
            avatarId: progress.squad[0] ?? 'shiba',
          })
        );
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(String(event.data));
          const incomingRoom: MiniGameRoomState | undefined = data.state ?? data.room;
          if (data.type === 'mg:joined' && incomingRoom) {
            if (data.playerId) setMyId(data.playerId);
            setRoomState(incomingRoom);
            setRewardClaimed(false);
          } else if (data.type === 'mg:state' && incomingRoom) {
            setRoomState((prev) => {
              if (prev && prev.status !== 'playing' && incomingRoom.status === 'playing') {
                setRewardClaimed(false);
              }
              return incomingRoom;
            });
          } else if (data.type === 'mg:error') {
            setErrorMsg(data.error ?? data.message ?? 'Không thể kết nối phòng Mini-Game.');
          }
        } catch {
          // ignore parse error
        }
      };

      ws.onerror = () => {
        setErrorMsg('Kết nối Mini-Game gặp gián đoạn, hãy thử vào lại phòng.');
      };
    },
    [progress.playerName, progress.squad]
  );

  // Auto-join default room on mount so players are immediately ready to play
  useEffect(() => {
    connectRoom('SAOROI');
    return () => {
      if (wsRef.current) {
        try {
          wsRef.current.send(JSON.stringify({ type: 'mg:leave' }));
          wsRef.current.close();
        } catch {
          // ignore
        }
        wsRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keyboard movement listener (WASD / Arrow keys)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
        if (roomStateRef.current?.status === 'playing') {
          e.preventDefault();
        }
      }
      keysHeldRef.current.add(e.key.toLowerCase());
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysHeldRef.current.delete(e.key.toLowerCase());
    };
    const clearKeys = () => keysHeldRef.current.clear();

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearKeys);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearKeys);
    };
  }, []);

  // Canvas Render Loop + Keyboard Motion
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let time = 0;
    let lastTs = performance.now();

    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      time += dt;

      const state = roomStateRef.current;
      const myPlayer = state?.players.find((p) => p.id === myIdRef.current);

      if (state?.status === 'playing' && myPlayer) {
        const keys = keysHeldRef.current;
        let dx = 0;
        let dy = 0;
        if (keys.has('arrowleft') || keys.has('a')) dx -= 1;
        if (keys.has('arrowright') || keys.has('d')) dx += 1;
        if (keys.has('arrowup') || keys.has('w')) dy -= 1;
        if (keys.has('arrowdown') || keys.has('s')) dy += 1;
        if (dx !== 0 || dy !== 0) {
          const speed = 360;
          const nextX = Math.max(30, Math.min(MINIGAME_ARENA_W - 30, myPlayer.x + dx * speed * dt));
          const nextY = Math.max(240, Math.min(MINIGAME_ARENA_H - 28, myPlayer.y + dy * speed * dt));
          sendMove(nextX, nextY);
        }
      }

      const w = canvas.width;
      const h = canvas.height;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';

      // Smooth 128-bit Starlight Sky & Meadow Floor
      const skyGrad = ctx.createLinearGradient(0, 0, 0, h * 0.72);
      skyGrad.addColorStop(0, '#0b0e17');
      skyGrad.addColorStop(0.5, '#1e1b4b');
      skyGrad.addColorStop(1, '#1e3a5f');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, w, Math.round(h * 0.72));

      // Twinkling background stars
      for (let i = 0; i < 24; i++) {
        const sx = (i * 97 + 31) % (w - 20);
        const sy = (i * 53 + 17) % 210;
        ctx.fillStyle = Math.sin(time * 2.5 + i) > 0 ? '#fde047' : '#94a3b8';
        ctx.beginPath();
        ctx.arc(sx, sy, 2, 0, Math.PI * 2);
        ctx.fill();
      }

      const floorGrad = ctx.createLinearGradient(0, 240, 0, h);
      floorGrad.addColorStop(0, '#14532d');
      floorGrad.addColorStop(1, '#0b2e1b');
      ctx.fillStyle = floorGrad;
      ctx.fillRect(0, 240, w, h - 240);

      // Draw Falling 128-bit Glowing Items
      if (state) {
        for (const item of state.items) {
          const ix = Math.round(item.x);
          const iy = Math.round(item.y);
          if (item.kind === 'star') {
            const sg = ctx.createRadialGradient(ix, iy, 2, ix, iy, 14);
            sg.addColorStop(0, '#ffffff');
            sg.addColorStop(0.45, '#fde047');
            sg.addColorStop(1, 'rgba(253,224,71,0)');
            ctx.fillStyle = sg;
            ctx.beginPath();
            ctx.arc(ix, iy, 14, 0, Math.PI * 2);
            ctx.fill();
          } else if (item.kind === 'gem') {
            const gg = ctx.createRadialGradient(ix, iy, 2, ix, iy, 15);
            gg.addColorStop(0, '#f0abfc');
            gg.addColorStop(0.5, '#38bdf8');
            gg.addColorStop(1, 'rgba(56,189,248,0)');
            ctx.fillStyle = gg;
            ctx.beginPath();
            ctx.arc(ix, iy, 15, 0, Math.PI * 2);
            ctx.fill();
          } else {
            // Bomb
            ctx.fillStyle = '#0f172a';
            ctx.beginPath();
            ctx.arc(ix, iy, 11, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#ef4444';
            ctx.beginPath();
            ctx.arc(ix, iy, 5, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#fde047';
            ctx.beginPath();
            ctx.arc(ix, iy - 13, 3, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // Draw Players (1-4) at 128-bit HD resolution
        const frame = Math.floor(time * 4) % 2;
        for (const p of state.players) {
          const px = Math.round(p.x);
          const py = Math.round(p.y);
          const isMe = p.id === myIdRef.current;

          const psg = ctx.createRadialGradient(px, py + 20, 2, px, py + 20, 22);
          psg.addColorStop(0, 'rgba(2,6,23,0.55)');
          psg.addColorStop(1, 'rgba(2,6,23,0)');
          ctx.fillStyle = psg;
          ctx.beginPath();
          ctx.ellipse(px, py + 20, 22, 7, 0, 0, Math.PI * 2);
          ctx.fill();

          if (isMe) {
            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.ellipse(px, py + 20, 24, 9, 0, 0, Math.PI * 2);
            ctx.stroke();
          }

          const hdSprite = getHdSpriteCanvas(p.avatarId, frame, p.stunTimer > 0 && Math.floor(time * 10) % 2 === 0);
          if (hdSprite) {
            const pSz = 54;
            ctx.drawImage(hdSprite, px - pSz / 2, py - pSz / 2, pSz, pSz);
          }

          ctx.font = '700 12px "Bricolage Grotesque", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = isMe ? '#fde047' : '#e2e8f0';
          ctx.fillText(`${p.name} (${p.score})`, px, py - 32);
          if (p.stunTimer > 0) {
            ctx.fillStyle = '#fb7185';
            ctx.fillText('CHOÁNG!', px, py + 34);
          }
        }
      }

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [sendMove]);

  const handleCanvasPointer = (clientX: number, clientY: number) => {
    if (roomState?.status !== 'playing') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * MINIGAME_ARENA_W;
    const y = ((clientY - rect.top) / rect.height) * MINIGAME_ARENA_H;
    sendMove(
      Math.max(30, Math.min(MINIGAME_ARENA_W - 30, x)),
      Math.max(240, Math.min(MINIGAME_ARENA_H - 28, y))
    );
  };

  const handleStartMatch = () => {
    audioEngine.unlock();
    audioEngine.playSfx('click');
    setRewardClaimed(false);
    wsRef.current?.send(JSON.stringify({ type: 'mg:start' }));
  };

  const handleResetMatch = () => {
    audioEngine.unlock();
    audioEngine.playSfx('click');
    setRewardClaimed(false);
    wsRef.current?.send(JSON.stringify({ type: 'mg:reset' }));
  };

  const sortedPlayers = [...(roomState?.players ?? [])].sort((a, b) => b.score - a.score);
  const myRankIdx = sortedPlayers.findIndex((p) => p.id === myId);
  const myScore = sortedPlayers[myRankIdx]?.score ?? 0;
  const placementReward = computeMiniGamePlacementReward(Math.max(0, myRankIdx), myScore);

  const handleClaimReward = () => {
    if (rewardClaimed) return;
    setRewardClaimed(true);
    audioEngine.playSfx('quest_claim');
    onClaimMiniGameReward(placementReward.gold, placementReward.tickets);
    onShowToast(
      `Hạng #${myRankIdx + 1} Mini-Game! Nhận +${placementReward.gold} Vàng và +${placementReward.tickets} Vé Sự Kiện!`
    );
  };

  const isHost = roomState?.hostId === myId;

  return (
    <section className="space-y-5">
      {/* Header & Room Join */}
      <div className="pixel-panel rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-amber-300 flex items-center gap-2">
            <Gamepad2 className="w-6 h-6" />
            Mini-Game 1–4 Người · Đại Chiến Hứng Sao
          </h1>
          <p className="text-sm text-slate-300 mt-0.5">
            Di chuyển bằng chuột/chạm hoặc WASD / Phím mũi tên để hứng Sao Vàng (+10), Đá Quý (+25) và né Bom (-15)! Có Bot tự lấp đủ 4 người.
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            connectRoom(roomInput);
          }}
          className="flex items-center gap-2"
        >
          <input
            type="text"
            value={roomInput}
            onChange={(e) => setRoomInput(e.target.value.toUpperCase())}
            placeholder="Mã phòng"
            aria-label="Mã phòng Mini-Game"
            className="w-28 px-3 py-2 rounded-lg bg-slate-900 border border-slate-600 text-sm font-mono-num text-white"
          />
          <button
            type="submit"
            data-testid="minigame-join-btn"
            className="pixel-btn px-4 py-2 rounded-lg bg-sky-500 text-slate-950 font-display font-bold text-xs cursor-pointer whitespace-nowrap"
          >
            Vào Phòng
          </button>
        </form>
      </div>

      {errorMsg && (
        <div className="px-4 py-2.5 rounded-lg bg-rose-950/70 border border-rose-500/60 text-xs text-rose-200">
          {errorMsg}
        </div>
      )}

      {/* Main Arena + Live Leaderboard */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
        <div className="lg:col-span-2 pixel-panel rounded-xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono-num">
            <div className="text-slate-200">
              Phòng <strong className="text-amber-300">{roomState?.code ?? roomInput}</strong> ·{' '}
              <span>{roomState?.players.length ?? 0}/4 người</span>
            </div>
            <div className="text-base font-bold text-emerald-300" data-testid="minigame-timer">
              {roomState?.status === 'playing'
                ? `Còn ${Math.ceil(roomState.timeRemaining)}s`
                : roomState?.status === 'finished'
                  ? 'Hết giờ!'
                  : 'Đang chờ bắt đầu'}
            </div>
          </div>

          <div className="relative rounded-xl overflow-hidden border-2 border-slate-700 bg-slate-950">
            <canvas
              ref={canvasRef}
              width={MINIGAME_ARENA_W}
              height={MINIGAME_ARENA_H}
              data-testid="minigame-canvas"
              onMouseMove={(e) => handleCanvasPointer(e.clientX, e.clientY)}
              onClick={(e) => handleCanvasPointer(e.clientX, e.clientY)}
              onTouchMove={(e) => {
                const t = e.touches[0];
                if (t) handleCanvasPointer(t.clientX, t.clientY);
              }}
              className="w-full h-auto block cursor-crosshair touch-none"
            />

            {roomState?.status === 'lobby' && (
              <div className="absolute inset-0 bg-slate-950/65 flex flex-col items-center justify-center gap-3 p-4 text-center">
                <div className="font-display text-xl font-bold text-white">
                  Sẵn Sàng Thi Đấu 1–4 Người!
                </div>
                <p className="text-xs text-slate-300 max-w-md">
                  Mời bạn bè nhập mã phòng <strong>{roomState.code}</strong> hoặc bấm Bắt Đầu ngay — Bot thú cưng sẽ tự động tham gia đủ 4 chỗ!
                </p>
                {isHost ? (
                  <button
                    type="button"
                    data-testid="minigame-start-btn"
                    onClick={handleStartMatch}
                    className="pixel-btn inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-emerald-500 text-slate-950 font-display font-bold text-sm border-2 border-emerald-200 cursor-pointer"
                  >
                    <Play className="w-4 h-4 fill-slate-950" />
                    Bắt Đầu Trận (25s)
                  </button>
                ) : (
                  <div className="text-xs text-amber-300 font-semibold">
                    Đang chờ chủ phòng bấm Bắt Đầu...
                  </div>
                )}
              </div>
            )}

            {roomState?.status === 'finished' && (
              <div className="absolute inset-0 bg-slate-950/80 flex flex-col items-center justify-center gap-3 p-5 text-center">
                <Trophy className="w-10 h-10 text-amber-400" />
                <div className="font-display text-2xl font-bold text-amber-300">
                  Bạn Đạt Hạng #{myRankIdx + 1} · {myScore} Điểm!
                </div>
                <div className="text-sm font-mono-num text-emerald-300">
                  Phần thưởng: +{placementReward.gold} Vàng · +{placementReward.tickets} Vé Sự Kiện
                </div>
                <div className="flex flex-wrap items-center justify-center gap-3">
                  {!rewardClaimed ? (
                    <button
                      type="button"
                      data-testid="minigame-claim-btn"
                      onClick={handleClaimReward}
                      className="pixel-btn px-5 py-2.5 rounded-xl bg-amber-500 text-slate-950 font-display font-bold text-sm border-2 border-amber-200 cursor-pointer"
                    >
                      Nhận Thưởng Ngay
                    </button>
                  ) : (
                    <span className="text-xs font-bold text-emerald-300">Đã nhận thưởng trận này!</span>
                  )}

                  {isHost && (
                    <button
                      type="button"
                      data-testid="minigame-reset-btn"
                      onClick={handleResetMatch}
                      className="pixel-btn inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-sky-500 text-slate-950 font-display font-bold text-sm cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4" />
                      Chơi Lại
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Side: Live Scoreboard + Open Rooms */}
        <div className="space-y-4">
          <div className="pixel-panel rounded-xl p-4 space-y-3">
            <h2 className="font-display text-base font-bold text-white flex items-center gap-2">
              <Users className="w-4 h-4 text-sky-400" />
              Bảng Điểm Trực Tiếp
            </h2>

            <div className="space-y-2">
              {sortedPlayers.map((p, idx) => (
                <div
                  key={p.id}
                  className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg border text-xs font-mono-num ${
                    p.id === myId
                      ? 'bg-amber-500/15 border-amber-400 text-white'
                      : 'bg-slate-900 border-slate-700 text-slate-200'
                  }`}
                >
                  <span className="truncate font-semibold">
                    #{idx + 1} {p.name} {p.isBot ? '(Bot)' : ''}
                  </span>
                  <span className="font-bold text-amber-300 shrink-0">{p.score}đ</span>
                </div>
              ))}
            </div>
          </div>

          <div className="pixel-panel rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-bold text-slate-200">Phòng Đang Mở</h2>
              <button
                type="button"
                onClick={() => void refreshOpenRooms()}
                aria-label="Làm mới danh sách phòng"
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>

            {openRooms.length === 0 ? (
              <div className="text-xs text-slate-400">Chưa có phòng nào khác đang mở.</div>
            ) : (
              <div className="space-y-2">
                {openRooms.map((r) => (
                  <button
                    key={r.code}
                    type="button"
                    onClick={() => connectRoom(r.code)}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 hover:border-sky-400 text-xs font-mono-num cursor-pointer"
                  >
                    <span className="font-bold text-sky-300">{r.code}</span>
                    <span className="text-slate-300">
                      {r.playerCount}/{r.maxPlayers} · {r.status}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
