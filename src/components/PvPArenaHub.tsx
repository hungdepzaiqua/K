import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Crown,
  Dumbbell,
  Flame,
  LogOut,
  Play,
  RefreshCw,
  Send,
  Shield,
  Sparkles,
  Swords,
  Trophy,
  Users,
  Zap,
} from 'lucide-react';
import { BiomeTheme, getAnimalDef, RARITY_CONFIG } from '../game/data';
import { audioEngine } from '../game/audioEngine';
import {
  DOJO_OPPONENTS,
  PVP_ARENA_H,
  PVP_ARENA_W,
  getRankTier,
} from '../game/pvpLogic';
import type {
  PublicPvPRoomSummary,
  PvPMode,
  PvPOpponentProfile,
  PvPRoomState,
  TrainingPresetId,
} from '../game/pvpTypes';
import { PlayerProgress, computeSquadPower } from '../game/rules';
import { PixelSpriteImg } from './PixelSpriteImg';
import {
  CanvasTextRender,
  CanvasUnitRender,
  CanvasVfxRender,
  SkillCutInBanner,
  renderRich128BitArena,
} from './battleCanvasRenderer';

interface PvPArenaHubProps {
  progress: PlayerProgress;
  playerId: string;
  initialRoomCode?: string;
  onStartPvPBattle: (opts: {
    mode: 'pvp_ranked' | 'pvp_casual' | 'training';
    opponent?: PvPOpponentProfile;
    trainingPreset?: TrainingPresetId;
  }) => void;
  onRecordPvPOutcome: (params: {
    mode: PvPMode;
    won: boolean;
    opponentRankPoints?: number;
  }) => {
    rankDelta: number;
    rewardGold: number;
    newRankPoints: number;
    adminExcluded?: boolean;
  };
  onShowToast: (msg: string) => void;
  onUpdatePlayerName: (name: string) => void;
}

type ArenaSubTab = 'ranked' | 'casual' | 'training' | 'friend';

interface TrainingPresetCard {
  id: TrainingPresetId;
  name: string;
  subtitle: string;
  desc: string;
  spriteId: string;
  accent: string;
  tag: string;
}

const TRAINING_PRESETS: TrainingPresetCard[] = [
  {
    id: 'steel_dummy',
    name: 'Bia Sắt Khổng Lồ',
    subtitle: '1 Mục Tiêu · Siêu Giáp',
    desc: 'Kiểm tra sát thương đơn mục tiêu, tỷ lệ chí mạng và nhịp tung chiêu của đội hình.',
    spriteId: 'king_crab',
    accent: '#38bdf8',
    tag: 'Test Đơn Mục Tiêu',
  },
  {
    id: 'forest_pack',
    name: 'Bầy Quái Thảo Nguyên',
    subtitle: '4 Mục Tiêu · Hồi Sinh Nhanh',
    desc: 'Bầy 4 mục tiêu đứng dàn hàng để thử sức mạnh kỹ năng diện rộng (AoE) và khống chế.',
    spriteId: 'froggy',
    accent: '#34d399',
    tag: 'Test Chiêu AoE',
  },
  {
    id: 'mirror_squad',
    name: 'Bản Sao Đội Hình',
    subtitle: 'Đấu Tập 5v5 Cân Sức',
    desc: 'Đối đầu trực tiếp với bản sao đội hình hiện tại của bạn để tối ưu vị trí và Phe.',
    spriteId: 'shiba',
    accent: '#fbbf24',
    tag: 'Đối Kháng 5v5',
  },
  {
    id: 'boss_dummy',
    name: 'Boss Tháp Thử Nghiệm',
    subtitle: 'Boss Hạng Nặng · Có Hồi HP',
    desc: 'Thử độ bền tuyến đầu và lượng sát thương DPS duy trì trước đòn Boss cực mạnh.',
    spriteId: 'abyss_dragon',
    accent: '#fb7185',
    tag: 'Luyện Săn Boss',
  },
];

function roleBadgeColor(role: string): string {
  if (role === 'tank') return '#f59e0b';
  if (role === 'healer') return '#34d399';
  if (role === 'support') return '#38bdf8';
  return '#fb7185';
}

function generateDuelCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 4; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `DUEL${suffix}`;
}

export function PvPArenaHub({
  progress,
  playerId,
  initialRoomCode,
  onStartPvPBattle,
  onRecordPvPOutcome,
  onShowToast,
  onUpdatePlayerName,
}: PvPArenaHubProps) {
  const [subTab, setSubTab] = useState<ArenaSubTab>(() => (initialRoomCode ? 'friend' : 'ranked'));
  const [opponents, setOpponents] = useState<PvPOpponentProfile[]>(DOJO_OPPONENTS);
  const [leaderboard, setLeaderboard] = useState<PvPOpponentProfile[]>([]);
  const [loadingOpponents, setLoadingOpponents] = useState(false);

  // Friend Solo Room state
  const [nameInput, setNameInput] = useState(progress.playerName);
  const [joinCodeInput, setJoinCodeInput] = useState(() =>
    (initialRoomCode ?? '').trim().toUpperCase()
  );
  const [createFairMode, setCreateFairMode] = useState(false);
  const [publicRooms, setPublicRooms] = useState<PublicPvPRoomSummary[]>([]);
  const [roomState, setRoomState] = useState<PvPRoomState | null>(null);
  const [connectingWs, setConnectingWs] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [duelSettlement, setDuelSettlement] = useState<{
    won: boolean;
    draw: boolean;
    rewardGold: number;
  } | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const bgCacheRef = useRef<{ key: string; canvas: HTMLCanvasElement } | null>(null);
  const roomStateRef = useRef<PvPRoomState | null>(null);
  roomStateRef.current = roomState;
  const settledMatchRef = useRef<string | null>(null);
  const lastCutInEventIdRef = useRef<string | null>(null);
  const skillCutInRef = useRef<SkillCutInBanner | null>(null);
  const autoJoinedInitialRef = useRef(false);

  const ambientWeather = useMemo(
    () =>
      Array.from({ length: 24 }, (_, idx) => ({
        x: (idx * 73) % PVP_ARENA_W,
        y: (idx * 59) % PVP_ARENA_H,
        speed: 18 + (idx % 5) * 9,
        phase: idx * 0.7,
      })),
    []
  );

  const myRankPoints = progress.rankPoints ?? 1000;
  const myTier = getRankTier(myRankPoints);
  const myPower = computeSquadPower(progress);

  const fetchArenaData = useCallback(async () => {
    setLoadingOpponents(true);
    try {
      const [oppRes, lbRes, roomRes] = await Promise.all([
        fetch(`/api/pvp/opponents?playerId=${encodeURIComponent(playerId)}`),
        fetch('/api/pvp/leaderboard'),
        fetch('/api/pvp/rooms'),
      ]);
      if (oppRes.ok) {
        const data = (await oppRes.json()) as { opponents?: PvPOpponentProfile[] };
        if (Array.isArray(data.opponents) && data.opponents.length > 0) {
          setOpponents(data.opponents);
        }
      }
      if (lbRes.ok) {
        const data = (await lbRes.json()) as { entries?: PvPOpponentProfile[] };
        if (Array.isArray(data.entries)) {
          setLeaderboard(data.entries);
        }
      }
      if (roomRes.ok) {
        const data = (await roomRes.json()) as { rooms?: PublicPvPRoomSummary[] };
        if (Array.isArray(data.rooms)) {
          setPublicRooms(data.rooms);
        }
      }
    } catch {
      // Fall back safely to DOJO_OPPONENTS
    } finally {
      setLoadingOpponents(false);
    }
  }, [playerId]);

  useEffect(() => {
    void fetchArenaData();
  }, [fetchArenaData]);

  const sendWs = useCallback((payload: Record<string, unknown>) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
    }
  }, []);

  const disconnectRoom = useCallback(() => {
    const ws = wsRef.current;
    if (ws) {
      try {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: 'pvp:leave' }));
        }
        ws.close();
      } catch {
        // Ignore socket close errors
      }
      wsRef.current = null;
    }
    setRoomState(null);
    setDuelSettlement(null);
    settledMatchRef.current = null;
  }, []);

  useEffect(() => {
    return () => {
      const ws = wsRef.current;
      if (ws) {
        try {
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ type: 'pvp:leave' }));
          }
          ws.close();
        } catch {
          // Ignore unmount close errors
        }
      }
    };
  }, []);

  const connectAndJoinRoom = useCallback(
    (codeRaw: string, fairModePref = false) => {
      const cleanCode =
        codeRaw
          .trim()
          .toUpperCase()
          .replace(/[^A-Z0-9]/g, '')
          .slice(0, 10) || generateDuelCode();

      disconnectRoom();
      setConnectingWs(true);

      const cleanName = nameInput.trim().slice(0, 24) || progress.playerName || 'Chỉ Huy';
      if (cleanName !== progress.playerName) {
        onUpdatePlayerName(cleanName);
      }

      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${protocol}//${window.location.host}/ws/pvp`);
      wsRef.current = ws;

      ws.onopen = () => {
        setConnectingWs(false);
        const squadPayload = progress.squad.slice(0, 5).map((id) => ({
          id,
          level: progress.owned[id]?.level ?? 1,
          awakening: progress.owned[id]?.awakening ?? 0,
        }));
        ws.send(
          JSON.stringify({
            type: 'pvp:join',
            code: cleanCode,
            playerId,
            playerName: cleanName,
            avatarId: progress.squad[0] ?? 'shiba',
            rankPoints: progress.rankPoints ?? 1000,
            squadPower: computeSquadPower(progress),
            biscuitLevel: progress.petBiscuitLevel ?? 0,
            squad: squadPayload,
            fairMode: fairModePref,
          })
        );
      };

      ws.onmessage = (ev) => {
        try {
          const msg = JSON.parse(String(ev.data)) as {
            type?: string;
            state?: PvPRoomState;
            error?: string;
          };
          if (msg.type === 'pvp:error' && msg.error) {
            onShowToast(msg.error);
          } else if (msg.type === 'pvp:state' && msg.state) {
            setRoomState(msg.state);
            if (msg.state.status === 'lobby') {
              setDuelSettlement(null);
            }
          }
        } catch {
          // Ignore malformed WS message
        }
      };

      ws.onerror = () => {
        setConnectingWs(false);
        onShowToast('Không thể kết nối phòng Solo 1v1 lúc này.');
      };

      ws.onclose = () => {
        setConnectingWs(false);
      };
    },
    [
      disconnectRoom,
      nameInput,
      onShowToast,
      onUpdatePlayerName,
      playerId,
      progress,
    ]
  );

  // Auto-join if opened with ?pvp=CODE invite link
  useEffect(() => {
    if (initialRoomCode && !autoJoinedInitialRef.current) {
      autoJoinedInitialRef.current = true;
      setSubTab('friend');
      connectAndJoinRoom(initialRoomCode, false);
    }
  }, [connectAndJoinRoom, initialRoomCode]);

  const myParticipant = useMemo(
    () => roomState?.players.find((p) => p.playerId === playerId) ?? null,
    [playerId, roomState]
  );
  const mySide: 'left' | 'right' = myParticipant?.side ?? 'left';

  // Trigger Cut-in Banner & Settle Reward once when Friend Duel finishes
  useEffect(() => {
    const rs = roomState;
    if (!rs?.duel) return;

    const latestSkill = [...rs.duel.events]
      .reverse()
      .find((e) => e.kind === 'skill' && e.side === mySide);
    if (latestSkill && latestSkill.id !== lastCutInEventIdRef.current) {
      lastCutInEventIdRef.current = latestSkill.id;
      const caster = rs.duel.actors.find(
        (a) => a.side === mySide && latestSkill.text.includes(a.skillName)
      );
      if (caster) {
        skillCutInRef.current = {
          spriteId: caster.id,
          petName: caster.name,
          skillName: caster.skillName,
          accentColor: caster.accentColor,
          timer: 1.5,
          maxTimer: 1.5,
        };
      }
    }

    if (rs.status === 'finished' && rs.duel.winnerSide) {
      const settlementKey = `${rs.code}-${rs.duel.timeElapsed}-${rs.duel.winnerSide}`;
      if (settledMatchRef.current !== settlementKey) {
        settledMatchRef.current = settlementKey;
        const won = rs.duel.winnerSide === mySide;
        const draw = rs.duel.winnerSide === 'draw';
        const res = onRecordPvPOutcome({ mode: 'friend', won });
        setDuelSettlement({ won, draw, rewardGold: res.rewardGold });
        audioEngine.playSfx(won ? 'victory' : 'defeat');
      }
    }
  }, [mySide, onRecordPvPOutcome, roomState]);

  // Keyboard shortcuts [1]-[5] & [Q]/[E] during live Friend Duel
  useEffect(() => {
    if (subTab !== 'friend' || roomState?.status !== 'fighting') return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      if (e.key >= '1' && e.key <= '5') {
        const idx = Number(e.key) - 1;
        sendWs({ type: 'pvp:cast_skill', slotIdx: idx });
        audioEngine.playSfx('skill');
      } else if (e.key === 'q' || e.key === 'Q') {
        sendWs({ type: 'pvp:cast_spell', kind: 'rally' });
        audioEngine.playSfx('heal');
      } else if (e.key === 'e' || e.key === 'E') {
        sendWs({ type: 'pvp:cast_spell', kind: 'meteor' });
        audioEngine.playSfx('skill');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [roomState?.status, sendWs, subTab]);

  // Render 60fps 128-bit Live Duel Canvas
  useEffect(() => {
    if (
      subTab !== 'friend' ||
      !roomState ||
      (roomState.status !== 'fighting' && roomState.status !== 'finished') ||
      !roomState.duel
    ) {
      return;
    }

    let rafId = 0;
    let lastTs = performance.now();

    const loop = (nowTs: number) => {
      const dt = Math.min(0.05, (nowTs - lastTs) / 1000);
      lastTs = nowTs;

      if (skillCutInRef.current) {
        skillCutInRef.current.timer = Math.max(0, skillCutInRef.current.timer - dt);
        if (skillCutInRef.current.timer <= 0) {
          skillCutInRef.current = null;
        }
      }

      const rs = roomStateRef.current;
      const duel = rs?.duel;
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (duel && ctx) {
        const nowMs = Date.now();
        const units: CanvasUnitRender[] = duel.actors.map((a) => ({
          uid: a.uid,
          spriteId: a.id,
          x: a.x,
          y: a.y,
          hp: a.hp,
          maxHp: a.maxHp,
          shield: a.shield,
          alive: a.alive,
          koRatio: a.alive ? 1 : 0,
          isLeftTeam: a.side === 'left',
          sizeScale: a.awakening >= 3 ? 1.12 : 1,
          awakening: a.awakening,
          accentColor: a.accentColor,
          roleColor: roleBadgeColor(a.role),
          lungeTimer: a.lungeTimer,
          flashTimer: a.flashTimer,
          atkBuffTimer: a.atkBuffTimer,
          stunTimer: a.stunTimer,
          slowTimer: a.slowTimer,
        }));

        const recentEvents = duel.events.filter((ev) => nowMs - ev.timestamp < 1400);
        const texts: CanvasTextRender[] = recentEvents.map((ev) => {
          const age = Math.min(1, Math.max(0, (nowMs - ev.timestamp) / 1400));
          return {
            x: ev.x,
            y: ev.y - age * 28,
            text: ev.text,
            color: ev.color,
            scale: ev.kind === 'skill' ? 1.12 : 0.95,
            alpha: 1 - age,
          };
        });

        const vfx: CanvasVfxRender[] = recentEvents
          .filter((ev) => ev.kind === 'skill' || ev.kind === 'heal' || ev.kind === 'ko')
          .map((ev) => {
            const age = Math.min(1, Math.max(0, (nowMs - ev.timestamp) / 900));
            return {
              kind: ev.kind === 'heal' ? 'petal' : ev.kind === 'ko' ? 'nova' : 'ring',
              x: ev.x,
              y: ev.y,
              radius: ev.kind === 'skill' ? 76 : 56,
              color: ev.color,
              progress: age,
            };
          });

        renderRich128BitArena(ctx, {
          biome: (duel.biome as BiomeTheme) || 'citadel',
          w: PVP_ARENA_W,
          h: PVP_ARENA_H,
          realTime: nowTs / 1000,
          simTime: duel.timeElapsed,
          trauma: 0,
          horizonImg: null,
          bgCacheRef,
          ambientWeather,
          units,
          projectiles: duel.projectiles.map((p) => ({
            kind: p.kind,
            x: p.x,
            y: p.y,
            vx: p.vx,
            vy: p.vy,
            color: p.color,
            size: p.isCrit ? 10 : 8,
          })),
          vfx,
          particles: [],
          texts,
          skillCutIn: skillCutInRef.current,
          isPvP: true,
        });
      }

      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(rafId);
  }, [ambientWeather, roomState, subTab]);

  const handleInstantRankedMatch = () => {
    const sorted = [...opponents].sort(
      (a, b) =>
        Math.abs(a.rankPoints - myRankPoints) - Math.abs(b.rankPoints - myRankPoints)
    );
    const chosen = sorted[0] ?? DOJO_OPPONENTS[0];
    audioEngine.playSfx('click');
    onStartPvPBattle({ mode: 'pvp_ranked', opponent: chosen });
  };

  const handleInstantCasualMatch = () => {
    const idx = Math.floor(Math.random() * opponents.length);
    const chosen = opponents[idx] ?? DOJO_OPPONENTS[0];
    audioEngine.playSfx('click');
    onStartPvPBattle({ mode: 'pvp_casual', opponent: chosen });
  };

  const handleCopyInviteLink = async (code: string) => {
    const url = `${window.location.origin}${window.location.pathname}?pvp=${code}`;
    try {
      await navigator.clipboard.writeText(url);
      onShowToast(`Đã sao chép link mời Solo (${code})! Gửi cho bạn bè cùng đấu nhé.`);
    } catch {
      onShowToast(`Mã phòng Solo của bạn: ${code}`);
    }
  };

  const duel = roomState?.duel ?? null;
  const leftTeamActors = duel?.actors.filter((a) => a.side === 'left') ?? [];
  const rightTeamActors = duel?.actors.filter((a) => a.side === 'right') ?? [];
  const leftHpSum = leftTeamActors.reduce((s, a) => s + a.hp, 0);
  const leftHpMax = Math.max(1, leftTeamActors.reduce((s, a) => s + a.maxHp, 0));
  const rightHpSum = rightTeamActors.reduce((s, a) => s + a.hp, 0);
  const rightHpMax = Math.max(1, rightTeamActors.reduce((s, a) => s + a.maxHp, 0));
  const myActors = duel?.actors.filter((a) => a.side === mySide) ?? [];
  const myRallyCd = duel ? (mySide === 'left' ? duel.leftSpellRallyCd : duel.rightSpellRallyCd) : 0;
  const myMeteorCd = duel ? (mySide === 'left' ? duel.leftSpellMeteorCd : duel.rightSpellMeteorCd) : 0;
  const isHost = roomState?.hostId === playerId;
  const leftPlayer = roomState?.players.find((p) => p.side === 'left');
  const rightPlayer = roomState?.players.find((p) => p.side === 'right');

  return (
    <section className="space-y-6" data-testid="pvp-arena-hub">
      {/* Top Arena Rank Status Header */}
      <div className="pixel-panel rounded-2xl p-5 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 border border-amber-400/25">
        <div className="flex items-center gap-4">
          <div
            className="w-16 h-16 rounded-2xl flex items-center justify-center shrink-0 border-2 shadow-lg"
            style={{ backgroundColor: myTier.bgColor, borderColor: myTier.borderColor }}
          >
            <PixelSpriteImg spriteId={progress.squad[0] ?? 'shiba'} alt={myTier.name} size={50} />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="font-display text-2xl font-extrabold text-amber-200">
                Đấu Trường Thú Cưng 128-Bit
              </h1>
              <span
                className="text-xs font-display font-bold px-2.5 py-0.5 rounded-lg border"
                style={{
                  color: myTier.color,
                  backgroundColor: myTier.bgColor,
                  borderColor: myTier.borderColor,
                }}
                data-testid="pvp-player-tier"
              >
                {myTier.name} · {myRankPoints} ĐR
              </span>
            </div>
            <p className="text-sm text-slate-300 mt-1">
              Chiến đấu thời gian thực theo 4 thể thức: Đấu Rank leo hạng, Đấu Thường kiếm vàng, Huấn Luyện thử DPS, và Solo 1v1 trực tiếp với bạn bè.
            </p>
            {progress.adminMode && (
              <div className="mt-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-rose-950/60 border border-rose-500/40 text-xs text-rose-200">
                <Shield className="w-3.5 h-3.5 text-rose-300" />
                Đang bật Admin Mode — trận Đấu Rank sẽ không thay đổi Điểm Rank hay Bảng Xếp Hạng.
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs font-mono-num bg-slate-950/75 px-4 py-3 rounded-xl border border-slate-800 shrink-0">
          <div>
            <div className="text-slate-400">Lực Chiến</div>
            <div className="text-base font-bold text-amber-300">{myPower.toLocaleString()}</div>
          </div>
          <div className="h-7 w-px bg-slate-800" />
          <div>
            <div className="text-slate-400">Thắng / Thua PvP</div>
            <div className="text-base font-bold text-emerald-300">
              {progress.pvpWins ?? 0}W - {progress.pvpLosses ?? 0}L
            </div>
          </div>
          <button
            type="button"
            onClick={() => void fetchArenaData()}
            className="pixel-btn p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 cursor-pointer"
            title="Làm mới danh sách đối thủ"
          >
            <RefreshCw className={`w-4 h-4 ${loadingOpponents ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* 4 Arena Mode Sub-Tabs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          {
            id: 'ranked' as const,
            label: 'Đấu Rank',
            sub: 'Cộng / trừ ĐR & Leo BXH',
            icon: Trophy,
            accent: 'border-amber-400/70 bg-amber-500/15 text-amber-200',
          },
          {
            id: 'casual' as const,
            label: 'Đấu Thường',
            sub: 'Kiếm Vàng · 0 mất ĐR',
            icon: Swords,
            accent: 'border-sky-400/70 bg-sky-500/15 text-sky-200',
          },
          {
            id: 'training' as const,
            label: 'Đấu Huấn Luyện',
            sub: 'Đo DPS & Reset Chiêu',
            icon: Dumbbell,
            accent: 'border-emerald-400/70 bg-emerald-500/15 text-emerald-200',
          },
          {
            id: 'friend' as const,
            label: 'Solo Bạn Bè 1v1',
            sub: 'Phòng Live WebSocket',
            icon: Users,
            accent: 'border-rose-400/70 bg-rose-500/15 text-rose-200',
          },
        ].map((item) => {
          const Icon = item.icon;
          const active = subTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              data-testid={`arena-subtab-${item.id}`}
              onClick={() => {
                audioEngine.playSfx('click');
                setSubTab(item.id);
              }}
              className={`pixel-btn p-3.5 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-3 ${
                active
                  ? `${item.accent} shadow-md`
                  : 'bg-slate-900/80 border-slate-700/80 text-slate-300 hover:bg-slate-800/80'
              }`}
            >
              <div className="w-10 h-10 rounded-lg bg-slate-950/80 border border-white/10 flex items-center justify-center shrink-0">
                <Icon className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="font-display font-bold text-sm truncate">{item.label}</div>
                <div className="text-[11px] opacity-80 truncate">{item.sub}</div>
              </div>
            </button>
          );
        })}
      </div>

      {/* MODE 1: RANKED PVP */}
      {subTab === 'ranked' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            <div className="pixel-panel rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4 border border-amber-400/30">
              <div>
                <h2 className="font-display text-lg font-bold text-amber-200">
                  Ghép Trận Đấu Rank Tự Động
                </h2>
                <p className="text-xs text-slate-300 mt-0.5">
                  Hệ thống tự tìm đối thủ có Điểm Rank ngang tầm nhất (+80V &amp; cộng ĐR khi thắng).
                </p>
              </div>
              <button
                type="button"
                data-testid="rank-find-match-btn"
                onClick={handleInstantRankedMatch}
                className="pixel-btn inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-b from-amber-300 to-amber-500 text-slate-950 font-display font-extrabold text-sm cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                Tìm Trận Rank Ngay
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {opponents.map((opp) => {
                const oppTier = getRankTier(opp.rankPoints);
                return (
                  <div
                    key={opp.playerId}
                    className="pixel-panel rounded-xl p-4 flex flex-col justify-between gap-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className="w-12 h-12 rounded-xl border flex items-center justify-center shrink-0"
                          style={{
                            backgroundColor: oppTier.bgColor,
                            borderColor: oppTier.borderColor,
                          }}
                        >
                          <PixelSpriteImg spriteId={opp.avatarId} alt={opp.playerName} size={40} />
                        </div>
                        <div className="min-w-0">
                          <div className="font-display font-bold text-sm text-white truncate">
                            {opp.playerName}
                          </div>
                          <div className="text-xs font-mono-num" style={{ color: oppTier.color }}>
                            {oppTier.name} · {opp.rankPoints} ĐR
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {opp.isBot ? opp.title ?? 'Đấu Sĩ Võ Quán' : 'Người Chơi Thực'}
                          </div>
                        </div>
                      </div>
                      <div className="text-right text-xs font-mono-num shrink-0">
                        <div className="text-amber-300 font-bold">LC {opp.squadPower}</div>
                        <div className="text-slate-400">
                          {opp.pvpWins}W/{opp.pvpLosses}L
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-800">
                      <div className="flex items-center gap-1.5">
                        {opp.squad.slice(0, 5).map((u, i) => (
                          <div
                            key={`${opp.playerId}-${u.id}-${i}`}
                            className="w-8 h-8 rounded-lg bg-slate-900 border border-slate-700/80 flex items-center justify-center"
                            title={`${getAnimalDef(u.id).name} Lv.${u.level}`}
                          >
                            <PixelSpriteImg spriteId={u.id} alt={u.id} size={26} />
                          </div>
                        ))}
                      </div>
                      <button
                        type="button"
                        data-testid={`rank-challenge-${opp.playerId}`}
                        onClick={() => {
                          audioEngine.playSfx('click');
                          onStartPvPBattle({ mode: 'pvp_ranked', opponent: opp });
                        }}
                        className="pixel-btn px-3 py-1.5 rounded-lg bg-amber-500 text-slate-950 font-display font-bold text-xs cursor-pointer shrink-0"
                      >
                        Thách Đấu
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Ranked Leaderboard */}
          <div className="pixel-panel rounded-2xl p-4 space-y-3 h-fit">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-base text-amber-200 flex items-center gap-2">
                <Crown className="w-4 h-4 text-amber-400" />
                BXH Đấu Rank
              </h3>
              <span className="text-[11px] font-mono-num text-slate-400">Top 50</span>
            </div>
            {leaderboard.length === 0 ? (
              <div className="text-xs text-slate-400 py-6 text-center">
                Chưa có tuyển thủ nào ghi danh trên BXH Rank. Hãy đấu Rank trận đầu tiên!
              </div>
            ) : (
              <div className="space-y-2 max-h-[440px] overflow-y-auto pr-1">
                {leaderboard.slice(0, 15).map((entry, idx) => {
                  const tier = getRankTier(entry.rankPoints);
                  const isMe = entry.playerId === playerId;
                  return (
                    <div
                      key={entry.playerId}
                      className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-xs ${
                        isMe
                          ? 'bg-amber-500/15 border-amber-400/50'
                          : 'bg-slate-900/80 border-slate-800'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="font-mono-num font-bold text-amber-300 w-5">
                          #{idx + 1}
                        </span>
                        <PixelSpriteImg
                          spriteId={entry.avatarId}
                          alt={entry.playerName}
                          size={26}
                        />
                        <div className="min-w-0">
                          <div className="font-semibold text-white truncate">
                            {entry.playerName}
                          </div>
                          <div className="text-[10px]" style={{ color: tier.color }}>
                            {tier.name}
                          </div>
                        </div>
                      </div>
                      <div className="text-right font-mono-num shrink-0">
                        <div className="font-bold text-amber-200">{entry.rankPoints} ĐR</div>
                        <div className="text-[10px] text-slate-400">
                          {entry.pvpWins}W/{entry.pvpLosses}L
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODE 2: CASUAL PVP */}
      {subTab === 'casual' && (
        <div className="space-y-4">
          <div className="pixel-panel rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4 border border-sky-400/30">
            <div>
              <h2 className="font-display text-lg font-bold text-sky-200">
                Đấu Thường Tự Do (Không Mất Điểm Rank)
              </h2>
              <p className="text-xs text-slate-300 mt-0.5">
                Thử nghiệm đội hình mới thỏa thích: nhận +45 Vàng khi thắng, +15 Vàng khi thua, hoàn toàn không ảnh hưởng ĐR.
              </p>
            </div>
            <button
              type="button"
              data-testid="casual-start-btn"
              onClick={handleInstantCasualMatch}
              className="pixel-btn inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-b from-sky-300 to-sky-500 text-slate-950 font-display font-extrabold text-sm cursor-pointer"
            >
              <Swords className="w-4 h-4" />
              Đấu Thường Ngẫu Nhiên
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {opponents.map((opp) => (
              <div
                key={`casual-${opp.playerId}`}
                className="pixel-panel rounded-xl p-4 flex flex-col justify-between gap-3"
              >
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-slate-900 border border-sky-400/40 flex items-center justify-center shrink-0">
                    <PixelSpriteImg spriteId={opp.avatarId} alt={opp.playerName} size={40} />
                  </div>
                  <div className="min-w-0">
                    <div className="font-display font-bold text-sm text-white truncate">
                      {opp.playerName}
                    </div>
                    <div className="text-xs font-mono-num text-sky-300">
                      LC {opp.squadPower} · {opp.squad.length} thú
                    </div>
                  </div>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-slate-800">
                  <div className="flex items-center gap-1">
                    {opp.squad.slice(0, 5).map((u, idx) => (
                      <PixelSpriteImg
                        key={`cas-${opp.playerId}-${idx}`}
                        spriteId={u.id}
                        alt={u.id}
                        size={26}
                      />
                    ))}
                  </div>
                  <button
                    type="button"
                    data-testid={`casual-challenge-${opp.playerId}`}
                    onClick={() => {
                      audioEngine.playSfx('click');
                      onStartPvPBattle({ mode: 'pvp_casual', opponent: opp });
                    }}
                    className="pixel-btn px-3 py-1.5 rounded-lg bg-sky-400 text-slate-950 font-display font-bold text-xs cursor-pointer"
                  >
                    Giao Đấu
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* MODE 3: TRAINING ARENA */}
      {subTab === 'training' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {TRAINING_PRESETS.map((preset) => (
            <div
              key={preset.id}
              className="pixel-panel rounded-2xl p-5 flex flex-col justify-between gap-4 border border-emerald-400/25"
            >
              <div className="flex items-start gap-4">
                <div
                  className="w-16 h-16 rounded-2xl bg-slate-950/90 border-2 flex items-center justify-center shrink-0"
                  style={{ borderColor: preset.accent }}
                >
                  <PixelSpriteImg spriteId={preset.spriteId} alt={preset.name} size={50} />
                </div>
                <div className="space-y-1 min-w-0">
                  <div className="text-[11px] font-mono-num font-bold" style={{ color: preset.accent }}>
                    {preset.tag} · {preset.subtitle}
                  </div>
                  <h3 className="font-display font-bold text-lg text-white">{preset.name}</h3>
                  <p className="text-xs text-slate-300 leading-relaxed">{preset.desc}</p>
                </div>
              </div>
              <div className="flex items-center justify-between pt-3 border-t border-slate-800/80">
                <span className="text-xs text-emerald-300 font-mono-num">
                  Có đo Tổng Sát Thương, DPS &amp; nút Reset Chiêu
                </span>
                <button
                  type="button"
                  data-testid={`training-preset-${preset.id}`}
                  onClick={() => {
                    audioEngine.playSfx('click');
                    onStartPvPBattle({ mode: 'training', trainingPreset: preset.id });
                  }}
                  className="pixel-btn inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-400 text-slate-950 font-display font-bold text-xs cursor-pointer"
                >
                  <Dumbbell className="w-4 h-4" />
                  Vào Tập Ngay
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* MODE 4: REAL-TIME 1V1 SOLO FRIEND ROOM */}
      {subTab === 'friend' && (
        <div className="space-y-5">
          {!roomState ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Create or Join Box */}
              <div className="pixel-panel rounded-2xl p-5 space-y-4 border border-rose-400/30">
                <div>
                  <h2 className="font-display text-lg font-bold text-rose-200 flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-rose-300" />
                    Tạo Phòng Solo 1v1 Với Bạn Bè
                  </h2>
                  <p className="text-xs text-slate-300 mt-1">
                    Điều khiển trực tiếp tuyệt chiêu [1]-[5] &amp; phép [Q]/[E] đối kháng thời gian thực qua WebSocket.
                  </p>
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-slate-300">
                    Tên hiển thị của bạn
                  </label>
                  <input
                    type="text"
                    value={nameInput}
                    maxLength={24}
                    onChange={(e) => setNameInput(e.target.value)}
                    placeholder="Nhập tên Chỉ Huy..."
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-950/90 border border-slate-700 text-sm text-white focus:outline-none focus:border-rose-400"
                  />
                </div>

                <label className="flex items-center gap-2.5 text-xs text-slate-200 cursor-pointer select-none bg-slate-900/80 px-3.5 py-2.5 rounded-xl border border-slate-800">
                  <input
                    type="checkbox"
                    checked={createFairMode}
                    onChange={(e) => setCreateFairMode(e.target.checked)}
                    className="accent-rose-400 w-4 h-4"
                  />
                  <span>
                    Bật <b>Chế Độ Cân Bằng</b> (Mọi thú đồng đều Lv.5, ★1 — đấu kỹ năng thuần túy)
                  </span>
                </label>

                <button
                  type="button"
                  disabled={connectingWs}
                  data-testid="pvp-create-room-btn"
                  onClick={() => {
                    audioEngine.playSfx('click');
                    const code = generateDuelCode();
                    setJoinCodeInput(code);
                    connectAndJoinRoom(code, createFairMode);
                  }}
                  className="pixel-btn w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-b from-rose-400 to-rose-600 text-white font-display font-extrabold text-sm cursor-pointer"
                >
                  <Zap className="w-4 h-4" />
                  {connectingWs ? 'Đang tạo phòng...' : 'Tạo Phòng Solo Mới'}
                </button>

                <div className="pt-3 border-t border-slate-800 space-y-2">
                  <label className="block text-xs font-semibold text-slate-300">
                    Hoặc nhập Mã Phòng của bạn bè
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      data-testid="pvp-join-code-input"
                      value={joinCodeInput}
                      maxLength={10}
                      onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                      placeholder="VD: DUEL88..."
                      className="flex-1 px-3.5 py-2 rounded-xl bg-slate-950/90 border border-slate-700 text-sm font-mono-num uppercase text-amber-200 focus:outline-none focus:border-amber-400"
                    />
                    <button
                      type="button"
                      disabled={connectingWs || !joinCodeInput.trim()}
                      data-testid="pvp-join-room-btn"
                      onClick={() => {
                        audioEngine.playSfx('click');
                        connectAndJoinRoom(joinCodeInput, false);
                      }}
                      className="pixel-btn px-4 py-2 rounded-xl bg-amber-400 text-slate-950 font-display font-bold text-xs cursor-pointer shrink-0"
                    >
                      Vào Phòng
                    </button>
                  </div>
                </div>
              </div>

              {/* Public Waiting Rooms */}
              <div className="pixel-panel rounded-2xl p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-display font-bold text-base text-slate-100">
                    Phòng Solo Đang Mở ({publicRooms.length})
                  </h3>
                  <button
                    type="button"
                    onClick={() => void fetchArenaData()}
                    className="pixel-btn px-2.5 py-1 rounded-lg bg-slate-800 text-xs text-slate-200 border border-slate-700 cursor-pointer"
                  >
                    Làm mới
                  </button>
                </div>

                {publicRooms.length === 0 ? (
                  <div className="py-12 text-center text-xs text-slate-400 border border-dashed border-slate-800 rounded-xl">
                    Hiện chưa có phòng Solo nào đang mở. Hãy bấm &ldquo;Tạo Phòng Solo Mới&rdquo; và gửi link mời cho bạn bè!
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {publicRooms.map((r) => (
                      <div
                        key={r.code}
                        className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-900/85 border border-slate-800"
                      >
                        <div>
                          <div className="font-display font-bold text-sm text-amber-200">
                            Phòng #{r.code} · {r.hostName}
                          </div>
                          <div className="text-[11px] text-slate-400 font-mono-num">
                            {r.playerCount}/2 người · {r.fairMode ? 'Cân Bằng' : 'Chỉ Số Thật'} ·{' '}
                            {r.status === 'lobby' ? 'Đang chờ' : 'Đang đấu'}
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={r.playerCount >= 2}
                          onClick={() => connectAndJoinRoom(r.code, false)}
                          className="pixel-btn px-3.5 py-1.5 rounded-lg bg-emerald-400 disabled:opacity-45 text-slate-950 font-display font-bold text-xs cursor-pointer"
                        >
                          {r.playerCount >= 2 ? 'Đã Đầy' : 'Vào Đấu'}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : roomState.status === 'lobby' ? (
            /* ROOM LOBBY */
            <div className="space-y-5">
              <div className="pixel-panel rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 border border-rose-400/35">
                <div className="flex flex-wrap items-center gap-3">
                  <span
                    data-testid="pvp-room-code-badge"
                    className="px-3.5 py-1.5 rounded-xl bg-slate-950 border border-amber-400/60 font-mono-num font-bold text-base text-amber-300"
                  >
                    MÃ PHÒNG: {roomState.code}
                  </span>
                  <button
                    type="button"
                    data-testid="pvp-copy-invite-btn"
                    onClick={() => void handleCopyInviteLink(roomState.code)}
                    className="pixel-btn inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-100 border border-slate-700 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5 text-amber-300" />
                    Sao Chép Link Mời
                  </button>
                  {isHost && (
                    <button
                      type="button"
                      onClick={() => sendWs({ type: 'pvp:toggle_fair' })}
                      className={`pixel-btn px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                        roomState.fairMode
                          ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                          : 'bg-slate-800 border-slate-700 text-slate-300'
                      }`}
                    >
                      Cân Bằng: {roomState.fairMode ? 'BẬT' : 'TẮT'}
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => sendWs({ type: 'pvp:ready' })}
                    className={`pixel-btn inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-display font-bold cursor-pointer ${
                      myParticipant?.ready
                        ? 'bg-emerald-500 text-slate-950'
                        : 'bg-slate-800 text-slate-100 border border-slate-600'
                    }`}
                  >
                    <Check className="w-4 h-4" />
                    {myParticipant?.ready ? 'Đã Sẵn Sàng' : 'Sẵn Sàng'}
                  </button>

                  {isHost && (
                    <button
                      type="button"
                      disabled={roomState.players.length < 2}
                      data-testid="pvp-start-duel-btn"
                      onClick={() => sendWs({ type: 'pvp:start' })}
                      className="pixel-btn inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-b from-amber-300 to-amber-500 disabled:opacity-45 text-slate-950 text-xs font-display font-extrabold cursor-pointer"
                    >
                      <Swords className="w-4 h-4" />
                      Bắt Đầu Solo 1v1
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={disconnectRoom}
                    className="pixel-btn inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-rose-950/70 border border-rose-500/40 text-rose-200 text-xs cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Rời
                  </button>
                </div>
              </div>

              {/* Left vs Right Squad Showcase */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[
                  { label: 'PHE TRÁI (CHỦ NHÀ)', p: leftPlayer, accent: 'border-emerald-400/50' },
                  { label: 'PHE PHẢI (ĐỐI THỦ)', p: rightPlayer, accent: 'border-rose-400/50' },
                ].map((slot) => (
                  <div
                    key={slot.label}
                    className={`pixel-panel rounded-2xl p-5 border ${slot.accent} min-h-[175px] flex flex-col justify-between`}
                  >
                    {slot.p ? (
                      <>
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <PixelSpriteImg
                              spriteId={slot.p.avatarId}
                              alt={slot.p.name}
                              size={46}
                            />
                            <div>
                              <div className="text-[11px] font-mono-num text-slate-400">
                                {slot.label}
                              </div>
                              <div className="font-display font-bold text-base text-white flex items-center gap-1.5">
                                {slot.p.name}
                                {slot.p.playerId === roomState.hostId && (
                                  <Crown className="w-4 h-4 text-amber-400" />
                                )}
                              </div>
                              <div className="text-xs font-mono-num text-amber-300">
                                {getRankTier(slot.p.rankPoints).name} · LC {slot.p.squadPower}
                              </div>
                            </div>
                          </div>
                          <span
                            className={`text-xs font-display font-bold px-2.5 py-1 rounded-lg ${
                              slot.p.ready
                                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/50'
                                : 'bg-slate-800 text-slate-300'
                            }`}
                          >
                            {slot.p.ready ? 'Sẵn Sàng' : 'Đang Chờ'}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 pt-3 border-t border-slate-800">
                          {slot.p.squad.map((u, idx) => {
                            const rc = RARITY_CONFIG[getAnimalDef(u.id).rarity];
                            return (
                              <div
                                key={`${slot.p?.playerId}-${u.id}-${idx}`}
                                className="flex flex-col items-center px-2 py-1.5 rounded-xl bg-slate-900 border border-slate-700/80"
                              >
                                <PixelSpriteImg spriteId={u.id} alt={u.id} size={32} />
                                <span
                                  className="text-[10px] font-mono-num mt-0.5"
                                  style={{ color: rc.color }}
                                >
                                  Lv.{roomState.fairMode ? 5 : u.level}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </>
                    ) : (
                      <div className="m-auto text-center space-y-2 py-4">
                        <div className="text-xs font-mono-num text-slate-400">{slot.label}</div>
                        <div className="text-sm text-slate-300">
                          Đang chờ bạn bè vào mã phòng{' '}
                          <span className="font-mono-num font-bold text-amber-300">
                            {roomState.code}
                          </span>
                          ...
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* Room Chat */}
              <div className="pixel-panel rounded-2xl p-4 space-y-3">
                <div className="text-xs font-display font-bold text-slate-200">
                  Trò Chuyện Phòng Solo
                </div>
                <div className="h-32 overflow-y-auto space-y-1.5 bg-slate-950/80 rounded-xl p-3 border border-slate-800 text-xs">
                  {roomState.chat.map((c) => (
                    <div key={c.id} className={c.isSystem ? 'text-amber-300/90' : 'text-slate-200'}>
                      <span className="font-bold">{c.senderName}: </span>
                      <span>{c.text}</span>
                    </div>
                  ))}
                </div>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!chatInput.trim()) return;
                    sendWs({ type: 'pvp:chat', text: chatInput.trim() });
                    setChatInput('');
                  }}
                  className="flex gap-2"
                >
                  <input
                    type="text"
                    value={chatInput}
                    maxLength={120}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder="Nhắn tin thách đấu..."
                    className="flex-1 px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-amber-400"
                  />
                  <button
                    type="submit"
                    className="pixel-btn px-3.5 py-2 rounded-xl bg-amber-400 text-slate-950 font-display font-bold text-xs cursor-pointer inline-flex items-center gap-1"
                  >
                    <Send className="w-3.5 h-3.5" />
                    Gửi
                  </button>
                </form>
              </div>
            </div>
          ) : (
            /* LIVE 1V1 FIGHTING / FINISHED CANVAS */
            <div className="pixel-panel rounded-2xl p-4 space-y-4 border border-amber-400/35 relative">
              {/* Top VS HP Tug-of-War HUD */}
              <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 bg-slate-950/90 px-4 py-3 rounded-xl border border-slate-800">
                <div>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-display font-bold text-emerald-300 truncate">
                      {leftPlayer?.name ?? 'Phe Trái'} {mySide === 'left' ? '(Bạn)' : ''}
                    </span>
                    <span className="font-mono-num text-emerald-200">
                      {leftHpSum}/{leftHpMax}
                    </span>
                  </div>
                  <div className="h-3 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-emerald-500 to-teal-300 transition-all"
                      style={{ width: `${Math.round((leftHpSum / leftHpMax) * 100)}%` }}
                    />
                  </div>
                </div>

                <div className="text-center px-2">
                  <div className="text-[10px] font-mono-num text-amber-300 uppercase">VS LIVE</div>
                  <div className="text-lg font-mono-num font-extrabold text-white">
                    {duel ? Math.max(0, Math.ceil(duel.timeLimit - duel.timeElapsed)) : 0}s
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-mono-num text-rose-200">
                      {rightHpSum}/{rightHpMax}
                    </span>
                    <span className="font-display font-bold text-rose-300 truncate">
                      {rightPlayer?.name ?? 'Phe Phải'} {mySide === 'right' ? '(Bạn)' : ''}
                    </span>
                  </div>
                  <div className="h-3 rounded-full bg-slate-800 overflow-hidden flex justify-end">
                    <div
                      className="h-full bg-gradient-to-l from-rose-500 to-pink-400 transition-all"
                      style={{ width: `${Math.round((rightHpSum / rightHpMax) * 100)}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* 128-Bit Arena Canvas */}
              <div className="relative">
                <canvas
                  ref={canvasRef}
                  width={PVP_ARENA_W}
                  height={PVP_ARENA_H}
                  className="w-full aspect-[960/520] rounded-2xl border border-slate-700/90 bg-slate-950 block"
                />

                {roomState.status === 'finished' && duel?.winnerSide && (
                  <div className="absolute inset-0 bg-slate-950/75 backdrop-blur-sm rounded-2xl flex items-center justify-center p-4">
                    <div className="pixel-panel rounded-2xl p-6 max-w-md w-full text-center space-y-4 border border-amber-400/50">
                      <div className="text-3xl font-display font-extrabold text-amber-300">
                        {duelSettlement?.draw
                          ? 'HÒA CÂN SỨC!'
                          : duelSettlement?.won
                            ? 'CHIẾN THẮNG SOLO!'
                            : 'THẤT BẠI ĐẦY TIẾC NUỐI'}
                      </div>
                      <p className="text-sm text-slate-200">
                        {duelSettlement
                          ? `Thưởng giao hữu bạn bè: +${duelSettlement.rewardGold} Vàng`
                          : 'Trận đấu đã khép lại!'}
                      </p>
                      <div className="flex items-center justify-center gap-3">
                        <button
                          type="button"
                          onClick={() => sendWs({ type: 'pvp:rematch' })}
                          className="pixel-btn px-5 py-2.5 rounded-xl bg-amber-400 text-slate-950 font-display font-bold text-sm cursor-pointer"
                        >
                          Tái Đấu
                        </button>
                        <button
                          type="button"
                          onClick={disconnectRoom}
                          className="pixel-btn px-4 py-2.5 rounded-xl bg-slate-800 text-slate-200 border border-slate-600 font-display font-bold text-sm cursor-pointer"
                        >
                          Rời Phòng
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Tactical Skill & Spell Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  {myActors.map((actor) => {
                    const ready = actor.alive && actor.cooldownRemaining <= 0 && actor.stunTimer <= 0;
                    return (
                      <button
                        key={actor.uid}
                        type="button"
                        disabled={!ready || roomState.status !== 'fighting'}
                        onClick={() => {
                          sendWs({ type: 'pvp:cast_skill', slotIdx: actor.slotIdx });
                          audioEngine.playSfx('skill');
                        }}
                        className={`pixel-btn px-3 py-2 rounded-xl border text-left flex items-center gap-2 cursor-pointer transition-all ${
                          ready
                            ? 'bg-slate-900 border-amber-400/70 hover:bg-slate-800 text-white'
                            : 'bg-slate-950/80 border-slate-800 text-slate-500 opacity-70'
                        }`}
                      >
                        <PixelSpriteImg spriteId={actor.id} alt={actor.name} size={30} />
                        <div className="leading-tight">
                          <div className="text-[11px] font-display font-bold">
                            [{actor.slotIdx + 1}] {actor.name}
                          </div>
                          <div className="text-[10px] font-mono-num text-amber-300">
                            {!actor.alive
                              ? 'Đã gục'
                              : actor.cooldownRemaining > 0
                                ? `${actor.cooldownRemaining.toFixed(1)}s`
                                : actor.skillName}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={myRallyCd > 0 || roomState.status !== 'fighting'}
                    onClick={() => {
                      sendWs({ type: 'pvp:cast_spell', kind: 'rally' });
                      audioEngine.playSfx('heal');
                    }}
                    className="pixel-btn px-3.5 py-2 rounded-xl bg-emerald-500/20 border border-emerald-400/60 disabled:opacity-50 text-emerald-200 text-xs font-display font-bold cursor-pointer"
                  >
                    [Q] Cổ Vũ {myRallyCd > 0 ? `(${Math.ceil(myRallyCd)}s)` : ''}
                  </button>
                  <button
                    type="button"
                    disabled={myMeteorCd > 0 || roomState.status !== 'fighting'}
                    onClick={() => {
                      sendWs({ type: 'pvp:cast_spell', kind: 'meteor' });
                      audioEngine.playSfx('skill');
                    }}
                    className="pixel-btn inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-orange-500/20 border border-orange-400/60 disabled:opacity-50 text-orange-200 text-xs font-display font-bold cursor-pointer"
                  >
                    <Flame className="w-3.5 h-3.5" />
                    [E] Sao Băng {myMeteorCd > 0 ? `(${Math.ceil(myMeteorCd)}s)` : ''}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
