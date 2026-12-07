import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Copy,
  Crown,
  Flame,
  LogOut,
  Play,
  RefreshCw,
  Send,
  Shield,
  Swords,
  Users,
  Coins,
} from 'lucide-react';
import { getAnimalDef } from '../game/data';
import {
  ClubRoomState,
  PublicClubSummary,
  RAID_BOSSES,
} from '../game/clubTypes';
import { PlayerProgress, computeAnimalStats, computeSquadPower } from '../game/rules';
import { getHdSpriteCanvas } from '../game/pixelSprites';
import { audioEngine } from '../game/audioEngine';
import { PixelSpriteImg } from './PixelSpriteImg';

interface ClubRaidHubProps {
  progress: PlayerProgress;
  initialClubCode?: string;
  onConsumeClubCode?: () => void;
  onUpdatePlayerName: (name: string) => void;
  onRaidVictoryReward: (gold: number) => void;
  onExitToLobby: () => void;
}

const CLIENT_ID_STORAGE_KEY = 'pixel_critter_client_id';
const ACTIVE_CLUB_STORAGE_KEY = 'pixel_critter_active_club';

interface SavedActiveClub {
  code: string;
  name?: string;
  bossTier?: 1 | 2 | 3 | 4;
}

function getOrCreateClientId(): string {
  if (typeof window === 'undefined') return 'player-ssr';
  let id = window.localStorage.getItem(CLIENT_ID_STORAGE_KEY);
  if (!id) {
    const legacySessionId = window.sessionStorage.getItem(CLIENT_ID_STORAGE_KEY);
    id = legacySessionId || `p-${Math.random().toString(36).slice(2, 9)}`;
    window.localStorage.setItem(CLIENT_ID_STORAGE_KEY, id);
  }
  return id;
}

function loadSavedActiveClub(): SavedActiveClub | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(ACTIVE_CLUB_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedActiveClub>;
    if (parsed?.code && typeof parsed.code === 'string') {
      const bt = parsed.bossTier;
      return {
        code: parsed.code.trim().toUpperCase(),
        name: typeof parsed.name === 'string' ? parsed.name : undefined,
        bossTier: bt === 1 || bt === 2 || bt === 3 || bt === 4 ? bt : undefined,
      };
    }
  } catch {
    // Ignore malformed storage
  }
  return null;
}

function saveActiveClub(code: string, name?: string, bossTier?: 1 | 2 | 3 | 4) {
  if (typeof window === 'undefined') return;
  try {
    const prev = loadSavedActiveClub();
    window.localStorage.setItem(
      ACTIVE_CLUB_STORAGE_KEY,
      JSON.stringify({
        code: code.trim().toUpperCase(),
        name: name ?? prev?.name,
        bossTier: bossTier ?? prev?.bossTier,
      })
    );
  } catch {
    // Ignore storage quota errors
  }
}

function clearSavedActiveClub() {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(ACTIVE_CLUB_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function ClubRaidHub({
  progress,
  initialClubCode,
  onConsumeClubCode,
  onUpdatePlayerName,
  onRaidVictoryReward,
  onExitToLobby,
}: ClubRaidHubProps) {
  const [playerId] = useState<string>(() => getOrCreateClientId());
  const [nameInput, setNameInput] = useState(progress.playerName);
  const [codeInput, setCodeInput] = useState(() => {
    if (initialClubCode) return initialClubCode;
    return loadSavedActiveClub()?.code || 'THUCUNG';
  });
  const [clubNameInput, setClubNameInput] = useState('Biệt Đội Thú Cưng Vui Vẻ');
  const [publicClubs, setPublicClubs] = useState<PublicClubSummary[]>([]);
  const [room, setRoom] = useState<ClubRoomState | null>(null);
  const [reconnectingClub, setReconnectingClub] = useState<SavedActiveClub | null>(() => {
    if (initialClubCode) return { code: initialClubCode.trim().toUpperCase() };
    return loadSavedActiveClub();
  });
  const [chatInput, setChatInput] = useState('');
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const [cooldowns, setCooldowns] = useState<Record<number, number>>({});

  const wsRef = useRef<WebSocket | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const roomRef = useRef<ClubRoomState | null>(null);
  roomRef.current = room;
  const cooldownsRef = useRef<Record<number, number>>(cooldowns);
  cooldownsRef.current = cooldowns;
  const rewardClaimedRef = useRef<string | null>(null);
  const shouldStayRef = useRef<boolean>(false);
  const activeTargetRef = useRef<SavedActiveClub | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);
  const pingIntervalRef = useRef<number | null>(null);
  const progressRef = useRef(progress);
  progressRef.current = progress;
  const nameInputRef = useRef(nameInput);
  nameInputRef.current = nameInput;
  const clubNameInputRef = useRef(clubNameInput);
  clubNameInputRef.current = clubNameInput;
  const onUpdatePlayerNameRef = useRef(onUpdatePlayerName);
  onUpdatePlayerNameRef.current = onUpdatePlayerName;
  const onRaidVictoryRewardRef = useRef(onRaidVictoryReward);
  onRaidVictoryRewardRef.current = onRaidVictoryReward;

  const squadPower = computeSquadPower(progress);

  const fetchPublicClubs = useCallback(async () => {
    try {
      const res = await fetch('/api/clubs');
      if (res.ok) {
        const data = (await res.json()) as { clubs: PublicClubSummary[] };
        setPublicClubs(data.clubs ?? []);
      }
    } catch {
      // Ignore network hiccup
    }
  }, []);

  useEffect(() => {
    fetchPublicClubs();
    const t = window.setInterval(fetchPublicClubs, 5000);
    return () => window.clearInterval(t);
  }, [fetchPublicClubs]);

  // Manage music theme during raid
  useEffect(() => {
    if (room?.status === 'raiding') {
      audioEngine.playTheme('raid');
    } else {
      audioEngine.playTheme('camp');
    }
  }, [room?.status]);

  // Award gold once per victory state
  useEffect(() => {
    if (!room) return;
    if (room.status === 'victory') {
      const sig = `${room.code}-${room.bossTier}-${room.bossMaxHp}`;
      if (rewardClaimedRef.current !== sig) {
        rewardClaimedRef.current = sig;
        const boss = RAID_BOSSES.find((b) => b.tier === room.bossTier) ?? RAID_BOSSES[0];
        audioEngine.playSfx('victory');
        onRaidVictoryRewardRef.current(boss.rewardGold);
      }
    } else if (room.status === 'raiding' || room.status === 'lobby') {
      rewardClaimedRef.current = null;
    }
  }, [room?.status, room?.code, room?.bossTier, room?.bossMaxHp]);

  // Tick local skill cooldowns at 10Hz
  useEffect(() => {
    if (room?.status !== 'raiding') {
      setCooldowns({});
      return;
    }
    const timer = window.setInterval(() => {
      setCooldowns((prev) => {
        const next: Record<number, number> = {};
        let changed = false;
        for (const [k, v] of Object.entries(prev)) {
          const val = Math.max(0, Number((v - 0.1).toFixed(1)));
          next[Number(k)] = val;
          if (val !== v) changed = true;
        }
        return changed ? next : prev;
      });
    }, 100);
    return () => window.clearInterval(timer);
  }, [room?.status]);

  const connectAndJoin = useCallback(
    (targetCode: string, customClubName?: string, silent = false, bossTierHint?: 1 | 2 | 3 | 4) => {
      if (!silent) {
        audioEngine.unlock();
        audioEngine.playSfx('click');
      }

      const normalizedCode = targetCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10) || 'THUCUNG';
      const savedPrev = loadSavedActiveClub();
      const chosenClubName =
        customClubName?.trim() ||
        (savedPrev?.code === normalizedCode ? savedPrev.name : undefined) ||
        clubNameInputRef.current.trim() ||
        `Club ${normalizedCode}`;
      const chosenBossTier =
        bossTierHint ?? (savedPrev?.code === normalizedCode ? savedPrev.bossTier : undefined);
      const curProgress = progressRef.current;
      const cleanName = nameInputRef.current.trim() || curProgress.playerName;
      if (cleanName !== curProgress.playerName) {
        onUpdatePlayerNameRef.current(cleanName);
      }

      if (reconnectTimerRef.current !== null) {
        window.clearTimeout(reconnectTimerRef.current);
        reconnectTimerRef.current = null;
      }
      if (pingIntervalRef.current !== null) {
        window.clearInterval(pingIntervalRef.current);
        pingIntervalRef.current = null;
      }

      shouldStayRef.current = true;
      const targetInfo: SavedActiveClub = { code: normalizedCode, name: chosenClubName, bossTier: chosenBossTier };
      activeTargetRef.current = targetInfo;
      setReconnectingClub(targetInfo);
      saveActiveClub(normalizedCode, chosenClubName, chosenBossTier);

      const prevWs = wsRef.current;
      if (prevWs) {
        wsRef.current = null;
        prevWs.close();
      }

      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${proto}//${window.location.host}/ws/club`);
      wsRef.current = ws;

      ws.onopen = () => {
        if (wsRef.current !== ws) return;
        ws.send(
          JSON.stringify({
            type: 'club:join',
            code: normalizedCode,
            clubName: chosenClubName,
            bossTier: chosenBossTier,
            playerId,
            playerName: cleanName,
            avatarId: curProgress.squad[0] ?? 'shiba',
            squadIds: curProgress.squad,
            power: computeSquadPower(curProgress),
          })
        );

        pingIntervalRef.current = window.setInterval(() => {
          if (wsRef.current === ws && ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ type: 'club:ping' }));
          }
        }, 15000);
      };

      ws.onmessage = (ev) => {
        if (wsRef.current !== ws) return;
        try {
          const msg = JSON.parse(ev.data) as { type: string; state?: ClubRoomState; text?: string };
          if (msg.type === 'room:state' && msg.state) {
            setRoom(msg.state);
            setReconnectingClub(null);
            saveActiveClub(msg.state.code, msg.state.name, msg.state.bossTier);
            activeTargetRef.current = {
              code: msg.state.code,
              name: msg.state.name,
              bossTier: msg.state.bossTier,
            };
            setStatusNote((prev) =>
              prev === 'Đang kết nối lại phòng Club...' ? null : prev
            );
          } else if (msg.type === 'club:toast' && msg.text) {
            setStatusNote(msg.text);
          }
        } catch {
          // Ignore malformed packets
        }
      };

      ws.onerror = () => {
        // Error will flow into onclose reconnect cleanly
      };

      ws.onclose = () => {
        if (pingIntervalRef.current !== null) {
          window.clearInterval(pingIntervalRef.current);
          pingIntervalRef.current = null;
        }
        if (wsRef.current !== ws) return;
        wsRef.current = null;
        if (shouldStayRef.current && activeTargetRef.current) {
          setStatusNote('Đang kết nối lại phòng Club...');
          const target = activeTargetRef.current;
          reconnectTimerRef.current = window.setTimeout(() => {
            reconnectTimerRef.current = null;
            if (shouldStayRef.current) {
              connectAndJoin(target.code, target.name, true, target.bossTier);
            }
          }, 1200);
        }
      };
    },
    [playerId]
  );

  // Auto-rejoin saved active Club on mount (or initialClubCode from URL / World Chat)
  const autoJoinedRef = useRef<string | null>(null);
  useEffect(() => {
    if (initialClubCode) {
      const normalized = initialClubCode.trim().toUpperCase();
      if (normalized && autoJoinedRef.current !== normalized) {
        autoJoinedRef.current = normalized;
        connectAndJoin(normalized, undefined, true);
        onConsumeClubCode?.();
        return;
      }
    }
    if (autoJoinedRef.current === null) {
      const saved = loadSavedActiveClub();
      if (saved) {
        autoJoinedRef.current = saved.code;
        connectAndJoin(saved.code, saved.name, true, saved.bossTier);
      }
    }
  }, [initialClubCode, connectAndJoin, onConsumeClubCode]);

  // Reconnect automatically when browser tab becomes visible again or network returns on mobile
  useEffect(() => {
    const checkAndReconnect = () => {
      if (document.visibilityState === 'hidden') return;
      if (!shouldStayRef.current || !activeTargetRef.current) return;
      const ws = wsRef.current;
      if (!ws || (ws.readyState !== WebSocket.OPEN && ws.readyState !== WebSocket.CONNECTING)) {
        const target = activeTargetRef.current;
        connectAndJoin(target.code, target.name, true, target.bossTier);
      }
    };
    document.addEventListener('visibilitychange', checkAndReconnect);
    window.addEventListener('online', checkAndReconnect);
    return () => {
      document.removeEventListener('visibilitychange', checkAndReconnect);
      window.removeEventListener('online', checkAndReconnect);
    };
  }, [connectAndJoin]);

  // Cleanup WebSocket on unmount without clearing saved active club so returning stays in room
  useEffect(() => {
    return () => {
      shouldStayRef.current = false;
      if (reconnectTimerRef.current !== null) {
        window.clearTimeout(reconnectTimerRef.current);
        reconnectTimerRef.current = null;
      }
      if (pingIntervalRef.current !== null) {
        window.clearInterval(pingIntervalRef.current);
        pingIntervalRef.current = null;
      }
      const ws = wsRef.current;
      wsRef.current = null;
      if (ws) {
        ws.close();
      }
    };
  }, []);

  const sendWs = useCallback((payload: Record<string, unknown>) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(payload));
    }
  }, []);

  const handleLeaveClub = () => {
    audioEngine.playSfx('click');
    shouldStayRef.current = false;
    activeTargetRef.current = null;
    setReconnectingClub(null);
    clearSavedActiveClub();
    if (reconnectTimerRef.current !== null) {
      window.clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = null;
    }
    if (pingIntervalRef.current !== null) {
      window.clearInterval(pingIntervalRef.current);
      pingIntervalRef.current = null;
    }
    sendWs({ type: 'club:leave' });
    const ws = wsRef.current;
    wsRef.current = null;
    if (ws) {
      ws.close();
    }
    setRoom(null);
    setStatusNote(null);
    fetchPublicClubs();
  };

  const handleCastRaidSkill = useCallback(
    (slotIdx: number) => {
      const currentRoom = roomRef.current;
      if (!currentRoom || currentRoom.status !== 'raiding') return;
      const selfMember = currentRoom.members.find((m) => m.playerId === playerId);
      if (selfMember && selfMember.hp <= 0) {
        setStatusNote('Bạn đã gục trong trận này, hãy chờ đồng đội hoặc chơi lại ván mới!');
        return;
      }
      const animalId = progress.squad[slotIdx];
      if (!animalId) return;
      if ((cooldownsRef.current[slotIdx] ?? 0) > 0) return;

      const def = getAnimalDef(animalId);
      const lv = progress.owned[animalId]?.level ?? 1;
      const awaken = progress.owned[animalId]?.awakening ?? 0;
      const stats = computeAnimalStats(def, lv, progress.petBiscuitLevel ?? 0, awaken);

      setCooldowns((prev) => ({ ...prev, [slotIdx]: stats.skillCooldown }));

      if (def.role === 'healer') audioEngine.playSfx('heal');
      else if (def.role === 'tank' || def.role === 'buffer') audioEngine.playSfx('buff');
      else if (def.role === 'debuffer') audioEngine.playSfx('debuff');
      else audioEngine.playSfx('skill');

      sendWs({
        type: 'raid:cast_skill',
        animalId: def.id,
        skillName: def.skillName,
        role: def.role,
      });
    },
    [playerId, progress.owned, progress.petBiscuitLevel, progress.squad, sendWs]
  );

  // Hotkeys 1-5 during active Co-op Raid
  useEffect(() => {
    if (room?.status !== 'raiding') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement) return;
      if (e.key >= '1' && e.key <= '5') {
        handleCastRaidSkill(Number(e.key) - 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleCastRaidSkill, room?.status]);

  // Render Co-op Boss Raid pixel battlefield canvas with Boss counter-attacks & member HP bars
  useEffect(() => {
    if (!room || room.status === 'lobby') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const startMs = performance.now();
    const seenEvents = new Set<string>();
    const bossProjectiles: Array<{
      x0: number;
      y0: number;
      x1: number;
      y1: number;
      startT: number;
      duration: number;
      color: string;
      size: number;
      isAoe: boolean;
    }> = [];
    const hitFlashes = new Map<string, number>();
    let bossLungeUntil = 0;
    let shakeUntil = 0;

    const getMemberCoords = (mIdx: number, w: number, h: number) => ({
      x: Math.round(w * (0.14 + (mIdx % 2) * 0.13)),
      y: Math.round(h * (0.55 + (Math.floor(mIdx / 2) % 3) * 0.16)),
    });

    const draw = (now: number) => {
      const cur = roomRef.current;
      if (!cur) return;
      const t = (now - startMs) / 1000;
      const w = canvas.width;
      const h = canvas.height;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';

      const bossDef = RAID_BOSSES.find((b) => b.tier === cur.bossTier) ?? RAID_BOSSES[0];
      const baseBossX = Math.round(w * 0.76);
      const baseBossY = Math.round(h * 0.62 + Math.sin(t * 3) * 4);

      // Process newly arrived combat events into visual FX
      for (const ev of cur.recentEvents) {
        if (seenEvents.has(ev.id)) continue;
        seenEvents.add(ev.id);
        if (ev.kind === 'boss_hit') {
          const isAoe = Boolean(ev.isBossSkill || ev.targetPlayerId === 'ALL');
          bossLungeUntil = t + 0.36;
          shakeUntil = t + (isAoe ? 0.35 : 0.18);
          cur.members.forEach((m, mIdx) => {
            if (m.hp <= 0 && !isAoe) return;
            if (isAoe || !ev.targetPlayerId || ev.targetPlayerId === m.playerId) {
              const mc = getMemberCoords(mIdx, w, h);
              bossProjectiles.push({
                x0: baseBossX - 42,
                y0: baseBossY - 12,
                x1: mc.x + 28,
                y1: mc.y,
                startT: t,
                duration: isAoe ? 0.34 : 0.28,
                color: isAoe ? '#fb7185' : '#f43f5e',
                size: isAoe ? 14 : 11,
                isAoe,
              });
              hitFlashes.set(m.playerId, t + 0.65);
            }
          });
        } else if (ev.kind === 'damage' || ev.kind === 'debuff') {
          hitFlashes.set('BOSS', t + 0.28);
        }
      }

      // Prune finished projectiles
      for (let i = bossProjectiles.length - 1; i >= 0; i--) {
        if (t - bossProjectiles[i].startT > bossProjectiles[i].duration + 0.22) {
          bossProjectiles.splice(i, 1);
        }
      }

      ctx.save();
      if (t < shakeUntil) {
        const mag = 4;
        ctx.translate(Math.round((Math.random() - 0.5) * mag * 2), Math.round((Math.random() - 0.5) * mag * 2));
      }

      // Sky & biome floor
      if (bossDef.biome === 'meadow') {
        ctx.fillStyle = '#24476e';
        ctx.fillRect(0, 0, w, h * 0.45);
        ctx.fillStyle = '#457b9d';
        ctx.fillRect(0, h * 0.25, w, h * 0.22);
        ctx.fillStyle = '#2e6f40';
        ctx.fillRect(0, h * 0.44, w, h * 0.14);
        ctx.fillStyle = '#40916c';
        ctx.fillRect(0, h * 0.56, w, h * 0.44);
      } else if (bossDef.biome === 'volcano') {
        ctx.fillStyle = '#240b14';
        ctx.fillRect(0, 0, w, h * 0.45);
        ctx.fillStyle = '#5c141d';
        ctx.fillRect(0, h * 0.28, w, h * 0.2);
        ctx.fillStyle = '#381918';
        ctx.fillRect(0, h * 0.46, w, h * 0.54);
        ctx.fillStyle = '#ea580c';
        ctx.fillRect(0, h * 0.86, w, h * 0.14);
      } else if (bossDef.biome === 'abyss') {
        ctx.fillStyle = '#060312';
        ctx.fillRect(0, 0, w, h * 0.45);
        ctx.fillStyle = '#180c36';
        ctx.fillRect(0, h * 0.22, w, h * 0.25);
        ctx.fillStyle = '#241340';
        ctx.fillRect(0, h * 0.46, w, h * 0.54);
        ctx.strokeStyle = 'rgba(232, 121, 249, 0.35)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(baseBossX, h * 0.28, 46 + Math.sin(t * 3) * 4, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.fillStyle = '#0e091c';
        ctx.fillRect(0, 0, w, h * 0.45);
        ctx.fillStyle = '#241442';
        ctx.fillRect(0, h * 0.24, w, h * 0.24);
        ctx.fillStyle = '#2d1c47';
        ctx.fillRect(0, h * 0.46, w, h * 0.54);
      }

      // Boss lunge & hit-flash
      const lungeOffset =
        t < bossLungeUntil
          ? -Math.round(Math.sin(((bossLungeUntil - t) / 0.36) * Math.PI) * 26)
          : 0;
      const bossX = baseBossX + lungeOffset;
      const bossY = baseBossY;
      const bossCharge = cur.bossChargePct ?? 0;

      if (cur.isBossEnraged) {
        ctx.strokeStyle = 'rgba(239, 68, 68, 0.85)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(bossX, bossY, 72 + Math.sin(t * 16) * 4, 0, Math.PI * 2);
        ctx.stroke();
      }

      if (bossCharge >= 70 || t < bossLungeUntil) {
        ctx.strokeStyle = t < bossLungeUntil ? '#fb7185' : 'rgba(251, 113, 133, 0.55)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(bossX, bossY, 64 + Math.sin(t * 14) * 3, 0, Math.PI * 2);
        ctx.stroke();
      }

      const bossSprite = getHdSpriteCanvas(bossDef.spriteId, Math.floor(t * 3) % 2, false);
      const bsg = ctx.createRadialGradient(bossX, bossY + 56, 6, bossX, bossY + 56, 64);
      bsg.addColorStop(0, 'rgba(2,6,23,0.6)');
      bsg.addColorStop(1, 'rgba(2,6,23,0)');
      ctx.fillStyle = bsg;
      ctx.beginPath();
      ctx.ellipse(bossX, bossY + 56, 64, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      if (bossSprite) {
        const bSz = 118;
        ctx.save();
        ctx.translate(bossX, bossY);
        ctx.scale(-1, 1);
        ctx.drawImage(bossSprite, -bSz / 2, -bSz / 2, bSz, bSz);
        ctx.restore();
      }

      if (t < (hitFlashes.get('BOSS') ?? 0)) {
        ctx.fillStyle = 'rgba(253, 224, 71, 0.35)';
        ctx.fillRect(bossX - 44, bossY - 44, 88, 88);
      }

      // Boss attack charge bar beneath the Boss
      const chargeBarW = 104;
      const chargeBarX = bossX - chargeBarW / 2;
      const chargeBarY = bossY + 72;
      ctx.fillStyle = '#090d16';
      ctx.fillRect(chargeBarX - 2, chargeBarY - 2, chargeBarW + 4, 10);
      ctx.fillStyle = bossCharge >= 75 ? '#f43f5e' : '#fb923c';
      ctx.fillRect(chargeBarX, chargeBarY, Math.round((chargeBarW * bossCharge) / 100), 6);

      // Draw all connected Club Members, their HP bars, & frontline animals on Left
      const frame = Math.floor(t * 4) % 2;
      cur.members.forEach((m, mIdx) => {
        const { x: baseX, y: baseY } = getMemberCoords(mIdx, w, h);
        const isAlive = m.hp > 0;
        const beingHit = t < (hitFlashes.get(m.playerId) ?? 0);

        // Member name tag
        ctx.font = '700 12px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#090d16';
        ctx.strokeText(m.name, baseX + 26, baseY - 44);
        ctx.fillStyle = !isAlive ? '#94a3b8' : m.playerId === playerId ? '#fde047' : '#e2e8f0';
        ctx.fillText(m.name, baseX + 26, baseY - 44);

        // Member HP & Shield bar on canvas
        const hpRatio = m.maxHp > 0 ? Math.max(0, Math.min(1, m.hp / m.maxHp)) : 0;
        const barW = 78;
        const barX = baseX - 13;
        const barY = baseY - 38;
        ctx.fillStyle = '#090d16';
        ctx.fillRect(barX - 1, barY - 1, barW + 2, 8);
        ctx.fillStyle = hpRatio > 0.5 ? '#22c55e' : hpRatio > 0.25 ? '#eab308' : '#ef4444';
        ctx.fillRect(barX, barY, Math.round(barW * hpRatio), 6);
        if (m.shield > 0) {
          const shieldW = Math.min(barW, Math.round((m.shield / m.maxHp) * barW));
          ctx.fillStyle = '#38bdf8';
          ctx.fillRect(barX, barY + 4, shieldW, 2);
        }

        // Draw up to 3 animals per member with elemental aura rings
        ctx.save();
        if (!isAlive) ctx.globalAlpha = 0.4;
        else if (m.online === false) ctx.globalAlpha = 0.72;
        m.squadIds.slice(0, 3).forEach((aid, aIdx) => {
          const petDef = getAnimalDef(aid);
          const ax = baseX + aIdx * 34;
          const ay = baseY + (aIdx % 2) * 14 + (isAlive ? Math.sin(t * 5 + aIdx + mIdx) * 3 : 4);
          if (isAlive) {
            ctx.strokeStyle = petDef.accentColor;
            ctx.globalAlpha = m.online === false ? 0.35 : 0.65;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.ellipse(ax, ay + 18, 16, 6, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.globalAlpha = m.online === false ? 0.72 : 1;
          }
          const spr = getHdSpriteCanvas(aid, isAlive ? frame : 0, false);
          if (spr) {
            const pSz = 52;
            const psg = ctx.createRadialGradient(ax, ay + 19, 2, ax, ay + 19, 18);
            psg.addColorStop(0, 'rgba(2,6,23,0.55)');
            psg.addColorStop(1, 'rgba(2,6,23,0)');
            ctx.fillStyle = psg;
            ctx.beginPath();
            ctx.ellipse(ax, ay + 19, 18, 6, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.drawImage(spr, ax - pSz / 2, ay - pSz / 2, pSz, pSz);
          }
        });
        ctx.restore();

        if (!isAlive) {
          ctx.font = '700 11px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#fb7185';
          ctx.fillText('ĐÃ GỤC', baseX + 26, baseY + 34);
        } else if (beingHit) {
          ctx.fillStyle = 'rgba(244, 63, 94, 0.35)';
          ctx.fillRect(baseX - 16, baseY - 22, 92, 46);
        }

        // Stylized pet projectile beam + impact sparks during raid
        if (cur.status === 'raiding' && isAlive) {
          const leadPet = getAnimalDef(m.squadIds[0] ?? 'shiba');
          const prog = (t * 1.65 + mIdx * 0.33) % 1;
          const px = baseX + 42 + (bossX - baseX - 82) * prog;
          const py = baseY + (bossY - baseY) * prog - Math.sin(prog * Math.PI) * 12;
          ctx.fillStyle = leadPet.accentColor;
          ctx.globalAlpha = 0.35;
          ctx.fillRect(Math.round(px - 14), Math.round(py) - 2, 16, 4);
          ctx.globalAlpha = 1;
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(Math.round(px) - 5, Math.round(py) - 5, 11, 11);
          ctx.fillStyle = leadPet.accentColor;
          ctx.fillRect(Math.round(px) - 3, Math.round(py) - 3, 7, 7);
          if (prog > 0.9) {
            ctx.strokeStyle = leadPet.accentColor;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(bossX - 24, bossY, (prog - 0.9) * 260, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
      });

      // Draw Boss counter-attack projectiles & impact shockwaves
      for (const proj of bossProjectiles) {
        const elapsed = t - proj.startT;
        if (elapsed < proj.duration) {
          const prog = Math.max(0, Math.min(1, elapsed / proj.duration));
          const px = Math.round(proj.x0 + (proj.x1 - proj.x0) * prog);
          const py = Math.round(proj.y0 + (proj.y1 - proj.y0) * prog - Math.sin(prog * Math.PI) * 26);
          ctx.fillStyle = '#fde047';
          ctx.fillRect(px - proj.size / 2 - 2, py - proj.size / 2 - 2, proj.size + 4, proj.size + 4);
          ctx.fillStyle = proj.color;
          ctx.fillRect(px - proj.size / 2, py - proj.size / 2, proj.size, proj.size);
        } else {
          const burstAge = (elapsed - proj.duration) / 0.22;
          const radius = Math.round(14 + burstAge * (proj.isAoe ? 38 : 24));
          ctx.strokeStyle = proj.color;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(proj.x1, proj.y1, radius, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      // Separate Boss hit alerts (Left-center) from Player skill alerts (Right side) so spam never hides Boss attacks
      const bossEvents = cur.recentEvents.filter((e) => e.kind === 'boss_hit').slice(-3);
      bossEvents.forEach((ev, i) => {
        const age = (Date.now() - ev.timestamp) / 1000;
        if (age > 2.6) return;
        const y = Math.round(h * 0.28 - i * 24 - age * 12);
        ctx.globalAlpha = Math.max(0, 1 - age / 2.6);
        ctx.font = '700 13px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.lineWidth = 4;
        ctx.strokeStyle = '#090d16';
        ctx.strokeText(ev.label, w * 0.36, y, w * 0.62);
        ctx.fillStyle = ev.color;
        ctx.fillText(ev.label, w * 0.36, y, w * 0.62);
      });

      const playerEvents = cur.recentEvents.filter((e) => e.kind !== 'boss_hit').slice(-4);
      playerEvents.forEach((ev, i) => {
        const age = (Date.now() - ev.timestamp) / 1000;
        if (age > 2.4) return;
        const y = Math.round(h * 0.30 - i * 22 - age * 14);
        ctx.globalAlpha = Math.max(0, 1 - age / 2.4);
        ctx.font = '700 13px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.lineWidth = 4;
        ctx.strokeStyle = '#090d16';
        ctx.strokeText(ev.label, w * 0.72, y);
        ctx.fillStyle = ev.color;
        ctx.fillText(ev.label, w * 0.72, y);
      });

      ctx.globalAlpha = 1;
      ctx.restore();

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [playerId, room?.status, room?.bossTier]);

  const copyClubLink = () => {
    if (!room) return;
    const url = `${window.location.origin}/?club=${room.code}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    setStatusNote(`Đã sao chép link mời Club: ${url}`);
    window.setTimeout(() => setStatusNote(null), 3000);
  };

  // VIEW 0: RECONNECTING OVERLAY (prevents empty directory flash on F5 / tab switch)
  if (!room && reconnectingClub) {
    return (
      <section className="pixel-panel rounded-xl p-8 text-center space-y-4 max-w-lg mx-auto my-8" data-testid="club-reconnecting">
        <RefreshCw className="w-8 h-8 text-amber-300 animate-spin mx-auto" />
        <h2 className="font-display text-xl font-bold text-white">
          Đang kết nối lại Club [{reconnectingClub.code}]...
        </h2>
        <p className="text-sm text-slate-300">
          {reconnectingClub.name ? `Phòng: ${reconnectingClub.name}. ` : ''}
          Hệ thống đang giữ chỗ cho bạn trong phòng Club.
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => connectAndJoin(reconnectingClub.code, reconnectingClub.name, true, reconnectingClub.bossTier)}
            className="pixel-btn px-4 py-2 rounded-lg bg-amber-500 text-slate-950 font-display font-bold text-xs cursor-pointer"
          >
            Thử Kết Nối Lại Ngay
          </button>
          <button
            type="button"
            onClick={handleLeaveClub}
            className="pixel-btn px-4 py-2 rounded-lg bg-slate-800 border border-slate-600 text-slate-200 font-display font-semibold text-xs cursor-pointer"
          >
            Rời Club & Về Danh Sách
          </button>
        </div>
      </section>
    );
  }

  // VIEW 1: CLUB DIRECTORY / JOIN OR CREATE
  if (!room) {
    return (
      <section className="space-y-5">
        <div className="pixel-panel rounded-xl p-6 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <h1 className="font-display text-2xl font-bold text-amber-300">
              Club Co-op Săn Boss Cùng Bạn Bè
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              Tạo hoặc tham gia cùng một mã Club để chiến đấu với Boss Khổng Lồ theo thời gian thực! Mọi Club bạn tạo đều được lưu giữ lại ngay cả khi rời phòng để vào lại bất cứ lúc nào.
            </p>
          </div>

          <div className="w-full lg:w-80 space-y-2">
            <label htmlFor="trainer-name" className="block text-xs font-semibold text-slate-300">
              Tên hiển thị của bạn trong Club
            </label>
            <input
              id="trainer-name"
              type="text"
              maxLength={20}
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg bg-slate-900 border border-slate-600 text-sm text-white"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Join / Create by Code */}
          <div className="pixel-panel rounded-xl p-5 space-y-4">
            <h2 className="font-display text-lg font-bold text-white">
              Vào hoặc Tạo Club Bằng Mã
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="club-code" className="block text-xs text-slate-300 mb-1">
                  Mã Club (ví dụ: THUCUNG)
                </label>
                <input
                  id="club-code"
                  type="text"
                  maxLength={10}
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-600 text-sm font-mono-num text-amber-300 uppercase"
                />
              </div>

              <div>
                <label htmlFor="club-name" className="block text-xs text-slate-300 mb-1">
                  Tên Club (nếu tạo mới)
                </label>
                <input
                  id="club-name"
                  type="text"
                  maxLength={32}
                  value={clubNameInput}
                  onChange={(e) => setClubNameInput(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-600 text-sm text-white"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={() => connectAndJoin(codeInput, clubNameInput)}
              data-testid="join-club-btn"
              className="pixel-btn w-full py-3 rounded-lg bg-amber-500 text-slate-950 font-display font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Users className="w-4 h-4" />
              Vào / Tạo Club Ngay
            </button>
          </div>

          {/* Public Clubs Live List */}
          <div className="pixel-panel rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-white">
                Danh Sách Club Đang Mở
              </h2>
              <button
                type="button"
                onClick={fetchPublicClubs}
                aria-label="Làm mới danh sách Club"
                className="p-2 rounded-lg bg-slate-800 border border-slate-600 text-slate-200 cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5 max-h-56 overflow-y-auto">
              {publicClubs.map((c) => (
                <div
                  key={c.code}
                  className="flex items-center justify-between gap-3 p-3 rounded-lg bg-slate-900 border border-slate-700"
                >
                  <div>
                    <div className="font-display font-bold text-sm text-white">{c.name}</div>
                    <div className="text-xs font-mono-num text-slate-400">
                      Mã: {c.code} · {c.memberCount} thành viên · Boss Bậc {c.bossTier}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => connectAndJoin(c.code, c.name)}
                    className="pixel-btn px-3.5 py-2 rounded-lg bg-emerald-500 text-slate-950 font-display font-bold text-xs whitespace-nowrap cursor-pointer"
                  >
                    Tham Gia
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    );
  }

  const activeBoss = RAID_BOSSES.find((b) => b.tier === room.bossTier) ?? RAID_BOSSES[0];

  // VIEW 2: ACTIVE CLUB LOBBY OR CO-OP BOSS RAID
  return (
    <section className="space-y-4">
      {/* Club Top Header Bar */}
      <div className="pixel-panel rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-xs font-mono-num text-amber-300">
            Mã Club: {room.code} · {room.members.length} thành viên đang trực tuyến
          </div>
          <h1 className="font-display text-xl font-bold text-white">{room.name}</h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={copyClubLink}
            className="pixel-btn inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-sky-500 text-slate-950 font-display font-bold text-xs cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" />
            Mời Bạn Bè
          </button>

          <button
            type="button"
            onClick={handleLeaveClub}
            className="pixel-btn inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-700 text-slate-100 font-display font-semibold text-xs cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Rời Club
          </button>

          <button
            type="button"
            onClick={onExitToLobby}
            className="pixel-btn inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-800 border border-slate-600 text-amber-300 font-display font-semibold text-xs cursor-pointer"
          >
            Thoát ra Sảnh
          </button>
        </div>
      </div>

      {statusNote && (
        <div className="px-4 py-2 rounded-lg bg-emerald-500/20 border border-emerald-500/50 text-xs text-emerald-200 font-medium">
          {statusNote}
        </div>
      )}

      {room.status === 'lobby' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Boss Selection & Start */}
          <div className="lg:col-span-2 pixel-panel rounded-xl p-5 space-y-4">
            <h2 className="font-display text-lg font-bold text-amber-300">
              Chọn Boss Săn Chung (Co-op)
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {RAID_BOSSES.map((b) => {
                const selected = room.bossTier === b.tier;
                return (
                  <button
                    key={b.tier}
                    type="button"
                    onClick={() => sendWs({ type: 'raid:select_boss', tier: b.tier })}
                    className={`rounded-xl p-3.5 text-left border-2 flex flex-col gap-2 cursor-pointer ${
                      selected
                        ? 'bg-amber-500/15 border-amber-400'
                        : 'bg-slate-900 border-slate-700 hover:border-slate-500'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs font-mono-num">
                      <span className="text-amber-300 font-bold">Bậc {b.tier}</span>
                      <span className="text-emerald-300 font-bold">+{b.rewardGold} Vàng</span>
                    </div>
                    <div className="flex justify-center py-1">
                      <PixelSpriteImg spriteId={b.spriteId} alt={b.name} size={64} />
                    </div>
                    <div className="font-display font-bold text-sm text-white">{b.name}</div>
                    <div className="text-xs font-mono-num text-rose-300">HP: {b.maxHp}</div>
                    <p className="text-[11px] text-slate-300 leading-snug">{b.description}</p>
                  </button>
                );
              })}
            </div>

            <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-slate-300">
                Lực chiến của bạn: <strong className="text-emerald-300 font-mono-num">{squadPower}</strong> · Càng đông thành viên Combo càng cao!
              </div>
              <button
                type="button"
                onClick={() => sendWs({ type: 'raid:start' })}
                data-testid="start-club-raid"
                className="pixel-btn inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-rose-500 text-white font-display font-bold text-sm border-2 border-rose-200 cursor-pointer"
              >
                <Swords className="w-4 h-4" />
                Bắt Đầu Săn Boss Ngay
              </button>
            </div>
          </div>

          {/* Members & Live Chat */}
          <div className="pixel-panel rounded-xl p-4 flex flex-col gap-3">
            <h2 className="font-display text-base font-bold text-white">
              Thành Viên Club ({room.members.length})
            </h2>
            <div className="space-y-2 max-h-40 overflow-y-auto">
              {room.members.map((m) => (
                <div
                  key={m.playerId}
                  className="flex items-center justify-between gap-2 p-2 rounded-lg bg-slate-900 border border-slate-700"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <PixelSpriteImg spriteId={m.avatarId} alt={m.name} size={32} />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-white flex items-center gap-1 flex-wrap">
                        <span className="truncate">{m.name}</span>
                        {m.isHost && <Crown className="w-3 h-3 text-amber-400 shrink-0" />}
                        {m.online === false && (
                          <span className="text-[10px] font-mono-num text-amber-300 bg-amber-950/80 border border-amber-500/40 px-1.5 py-0.5 rounded">
                            Đang kết nối lại
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] font-mono-num text-emerald-300">
                        Lực chiến {m.power}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="border-t border-slate-700 pt-2 flex-1 flex flex-col gap-2">
              <div className="text-xs font-bold text-slate-300">Trò chuyện trực tiếp</div>
              <div className="flex-1 min-h-28 max-h-36 overflow-y-auto space-y-1.5 bg-slate-950/70 rounded-lg p-2.5 border border-slate-800 text-xs">
                {room.chat.map((c) => (
                  <div key={c.id} className={c.isSystem ? 'text-amber-300' : 'text-slate-200'}>
                    <span className="font-bold">{c.senderName}: </span>
                    <span>{c.text}</span>
                  </div>
                ))}
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!chatInput.trim()) return;
                  sendWs({ type: 'club:chat', text: chatInput });
                  setChatInput('');
                }}
                className="flex gap-2"
              >
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Nhắn với đồng đội..."
                  className="flex-1 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-600 text-xs text-white"
                />
                <button
                  type="submit"
                  aria-label="Gửi tin nhắn"
                  className="pixel-btn px-3 py-1.5 rounded-lg bg-amber-500 text-slate-950 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>
            </div>
          </div>
        </div>
      ) : (
        /* CO-OP BOSS RAID ARENA */
        <div className="space-y-4">
          {/* Boss Health & Raid Combo Header */}
          <div className="pixel-panel rounded-xl p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <span className="font-display font-bold text-lg text-rose-300">
                  {activeBoss.name}
                </span>
                {room.isBossEnraged && (
                  <span className="text-xs font-mono-num font-bold text-orange-300">
                    CUỒNG NỘ (+40% DMG)!
                  </span>
                )}
                <span className="text-xs font-mono-num text-amber-300 font-bold">
                  Combo x{room.comboCount} · Công +{Math.round(room.teamAtkBuffPct * 100)}% · Phá giáp -{Math.round(room.bossArmorBreakPct * 100)}% (Giáp Boss 30%)
                </span>
              </div>
              <div className="flex items-center gap-4 font-mono-num text-sm font-bold text-white">
                <span className="text-xs text-rose-300" data-testid="boss-charge-pct">
                  Boss đánh: {room.bossChargePct ?? 0}%
                </span>
                <span>
                  Thời gian: <span className="text-amber-300">{room.timeRemaining.toFixed(1)}s</span>
                </span>
              </div>
            </div>

            <div className="h-5 w-full rounded-lg bg-slate-950 border-2 border-rose-800 overflow-hidden relative">
              <div
                className={`h-full transition-[width] duration-200 ${
                  room.isBossEnraged ? 'bg-orange-500' : 'bg-rose-500'
                }`}
                style={{ width: `${Math.max(0, (room.bossHp / room.bossMaxHp) * 100)}%` }}
              />
              <div
                data-testid="club-boss-hp"
                className="absolute inset-0 flex items-center justify-center text-xs font-mono-num font-bold text-white"
              >
                HP: {room.bossHp} / {room.bossMaxHp}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
            {/* Pixel Raid Canvas */}
            <div className="lg:col-span-3 space-y-3">
              <div className="relative rounded-xl overflow-hidden border-2 border-slate-700 bg-slate-950">
                <canvas
                  ref={canvasRef}
                  width={900}
                  height={380}
                  className="w-full h-72 md:h-88 block"
                />

                {/* Raid Result Overlay */}
                {(room.status === 'victory' || room.status === 'defeat') && (
                  <div className="absolute inset-0 bg-black/78 flex items-center justify-center p-4">
                    <div className="pixel-panel max-w-md w-full rounded-xl p-6 text-center space-y-4">
                      <h3 className="font-display text-2xl font-bold text-amber-300">
                        {room.status === 'victory' ? 'Hạ Gục Boss Thành Công!' : 'Hết Giờ Săn Boss!'}
                      </h3>
                      <p className="text-sm text-slate-200">
                        {room.status === 'victory'
                          ? `Cả Club đã phối hợp tuyệt vời và nhận +${activeBoss.rewardGold} Vàng thưởng!`
                          : 'Hãy rủ thêm bạn bè hoặc nâng cấp thú cưng rồi thử lại nhé.'}
                      </p>
                      <div className="flex flex-wrap justify-center gap-3 pt-1">
                        <button
                          type="button"
                          onClick={() => sendWs({ type: 'raid:reset' })}
                          className="pixel-btn inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-500 text-slate-950 font-display font-bold text-sm cursor-pointer"
                        >
                          <Play className="w-4 h-4 fill-slate-950" />
                          Chơi Tiếp Phòng Club
                        </button>
                        <button
                          type="button"
                          onClick={onExitToLobby}
                          className="pixel-btn px-4 py-2.5 rounded-lg bg-slate-700 text-white font-display font-semibold text-sm cursor-pointer"
                        >
                          Thoát ra Sảnh
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Active Raid Skills + Fun Emotes */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  {progress.squad.map((aid, idx) => {
                    const def = getAnimalDef(aid);
                    const cd = cooldowns[idx] ?? 0;
                    const ready = cd <= 0 && room.status === 'raiding';
                    return (
                      <button
                        key={aid}
                        type="button"
                        disabled={!ready}
                        onClick={() => handleCastRaidSkill(idx)}
                        title={`${def.skillName}: ${def.skillDesc} | Nội tại: ${def.passiveName} — ${def.passiveDesc}`}
                        className={`pixel-btn flex items-center gap-2 px-3 py-2 rounded-xl border-2 text-left cursor-pointer ${
                          ready
                            ? 'bg-slate-800 border-amber-400 text-white'
                            : 'bg-slate-900 border-slate-700 text-slate-400'
                        }`}
                      >
                        <PixelSpriteImg spriteId={aid} alt={def.name} size={32} />
                        <div>
                          <div className="text-xs font-display font-bold">
                            [{idx + 1}] {def.skillName}
                          </div>
                          <div className="text-[10px] text-sky-300/90 truncate max-w-36">
                            {def.passiveName}
                          </div>
                          <div className="text-[11px] font-mono-num text-amber-300">
                            {ready ? 'Sẵn sàng' : `Hồi ${cd}s`}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-1.5">
                  {['🔥', '💖', '⚡', '🍖', '👏'].map((em) => (
                    <button
                      key={em}
                      type="button"
                      onClick={() => {
                        audioEngine.playSfx('emote');
                        sendWs({ type: 'club:emote', emote: em });
                      }}
                      aria-label={`Thả biểu cảm ${em}`}
                      className="pixel-btn w-9 h-9 rounded-lg bg-slate-800 border border-slate-600 text-base cursor-pointer"
                    >
                      {em}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Live Club Damage & HP Roster */}
            <div className="pixel-panel rounded-xl p-4 space-y-3">
              <div className="flex items-center gap-2 font-display font-bold text-sm text-amber-300">
                <Flame className="w-4 h-4 text-orange-400" />
                Bảng Sát Thương Club
              </div>
              <div className="space-y-2.5 max-h-80 overflow-y-auto">
                {[...room.members]
                  .sort((a, b) => b.damageDealt - a.damageDealt)
                  .map((m, idx) => (
                    <div
                      key={m.playerId}
                      data-testid={m.playerId === playerId ? 'self-raid-member' : `raid-member-${idx}`}
                      className="p-2.5 rounded-lg bg-slate-900 border border-slate-700 space-y-1.5"
                    >
                      <div className="flex items-center justify-between text-xs gap-1">
                        <span className="font-bold text-white truncate flex items-center gap-1">
                          {m.name}
                          {m.online === false && (
                            <span className="text-[10px] text-amber-300 font-mono-num">(Chờ)</span>
                          )}
                        </span>
                        <span className="font-mono-num text-amber-300 font-bold shrink-0">
                          {m.damageDealt} DMG
                        </span>
                      </div>
                      <div className="h-2 w-full rounded bg-slate-950 overflow-hidden">
                        <div
                          className="h-full bg-emerald-400 transition-[width] duration-200"
                          style={{ width: `${Math.max(0, (m.hp / m.maxHp) * 100)}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-[11px] font-mono-num text-slate-400">
                        <span data-testid={m.playerId === playerId ? 'self-raid-hp' : undefined}>
                          HP: {m.hp}/{m.maxHp}
                        </span>
                        {m.shield > 0 && (
                          <span className="text-sky-300 inline-flex items-center gap-0.5">
                            <Shield className="w-3 h-3" /> {m.shield}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
              </div>
              <div className="text-[11px] text-slate-400 flex items-center gap-1 pt-1">
                <Coins className="w-3.5 h-3.5 text-amber-400" />
                Thưởng thắng: +{activeBoss.rewardGold} Vàng mỗi người!
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
