import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';
import { attachPokeWebSockets } from './src/poke/coopServer.ts';
import {
  RAID_BOSSES,
  type ClubRoomState,
  type ClubMember,
  type LeaderboardEntry,
  type PublicClubSummary,
  type WorldChatMessage,
} from './src/game/clubTypes.ts';
import {
  BOSS_ATTACK_INTERVAL_SEC,
  BOSS_ENRAGE_HP_RATIO,
  BOSS_FIRST_ATTACK_DELAY_SEC,
  applyDamageWithShield,
  computeBossAttackDamage,
  computeClubBossMaxHp,
  computeClubMemberMaxHp,
  computeEffectiveBossDamage,
  pruneDisconnectedClubMembers,
} from './src/game/clubRaidLogic.ts';
import { computePetRaidSkillOutcome } from './src/game/rules.ts';
import {
  MINIGAME_ARENA_H,
  MINIGAME_ARENA_W,
  MINIGAME_DURATION_SEC,
  type MiniGameItem,
  type MiniGamePlayer,
  type MiniGameRoomState,
  type PublicMiniGameRoomSummary,
} from './src/game/miniGameTypes.ts';
import {
  type PublicPvPRoomSummary,
  type PvPOpponentProfile,
  type PvPParticipant,
  type PvPRoomState,
  type PvPSquadUnitSpec,
} from './src/game/pvpTypes.ts';
import {
  DOJO_OPPONENTS,
  PVP_ARENA_H,
  PVP_ARENA_W,
  castPvPDuelSkill,
  castPvPDuelSpell,
  initializePvPDuelState,
  stepPvPDuelSimulation,
} from './src/game/pvpLogic.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, 'data');
const STATE_FILE = path.join(DATA_DIR, 'server_state.json');

interface PersistedClubSnapshot {
  code: string;
  name: string;
  bossTier: 1 | 2 | 3 | 4;
  chat: ClubRoomState['chat'];
}

interface PersistedServerState {
  clubs: PersistedClubSnapshot[];
  worldChat: WorldChatMessage[];
  leaderboard: LeaderboardEntry[];
  pvpProfiles: PvPOpponentProfile[];
}

interface InternalRoom {
  state: ClubRoomState;
  sockets: Map<string, WebSocket>;
  lastTickAt: number;
  bossAttackAcc: number;
  bossAttackCount: number;
  comboDecayTimer: number;
}

const rooms = new Map<string, InternalRoom>();
const worldChat: WorldChatMessage[] = [];
const leaderboardMap = new Map<string, LeaderboardEntry>();
const pvpProfilesMap = new Map<string, PvPOpponentProfile>();
const worldSockets = new Set<WebSocket>();

function getBossDef(tier: 1 | 2 | 3 | 4) {
  return RAID_BOSSES.find((b) => b.tier === tier) ?? RAID_BOSSES[0];
}

function createClubRoom(
  code: string,
  name: string,
  bossTier: 1 | 2 | 3 | 4 = 1,
  initialChat?: ClubRoomState['chat']
): InternalRoom {
  const boss = getBossDef(bossTier);
  const room: InternalRoom = {
    state: {
      code,
      name,
      bossTier,
      status: 'lobby',
      bossHp: boss.maxHp,
      bossMaxHp: boss.maxHp,
      bossChargePct: 0,
      isBossEnraged: false,
      timeRemaining: boss.durationSec,
      comboCount: 0,
      teamAtkBuffPct: 0,
      bossArmorBreakPct: 0,
      members: [],
      chat:
        initialChat && initialChat.length > 0
          ? initialChat.slice(-30)
          : [
              {
                id: `sys-${Date.now()}`,
                senderName: 'Hệ Thống Club',
                avatarId: 'capybara',
                text: `Chào mừng đến với Club "${name}" (Mã: ${code})! Mời bạn bè vào cùng săn Boss nhé.`,
                isSystem: true,
                timestamp: Date.now(),
              },
            ],
      recentEvents: [],
    },
    sockets: new Map(),
    lastTickAt: Date.now(),
    bossAttackAcc: 0,
    bossAttackCount: 0,
    comboDecayTimer: 0,
  };
  rooms.set(code, room);
  return room;
}

function persistStateNow() {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const allClubs = Array.from(rooms.values());
    const thucung = allClubs.find((r) => r.state.code === 'THUCUNG');
    const others = allClubs.filter((r) => r.state.code !== 'THUCUNG').slice(-99);
    const orderedClubs = thucung ? [thucung, ...others] : others;
    const snapshot: PersistedServerState = {
      clubs: orderedClubs.map((r) => ({
        code: r.state.code,
        name: r.state.name,
        bossTier: r.state.bossTier,
        chat: r.state.chat.slice(-25),
      })),
      worldChat: worldChat.slice(-50),
      leaderboard: Array.from(leaderboardMap.values())
        .sort((a, b) => b.bestEndlessFloor - a.bestEndlessFloor || b.squadPower - a.squadPower)
        .slice(0, 100),
      pvpProfiles: Array.from(pvpProfilesMap.values())
        .sort((a, b) => b.rankPoints - a.rankPoints || b.squadPower - a.squadPower)
        .slice(0, 100),
    };
    fs.writeFileSync(STATE_FILE, JSON.stringify(snapshot, null, 2), 'utf8');
  } catch (err) {
    console.error('Failed to persist server state:', err);
  }
}

let persistTimer: NodeJS.Timeout | null = null;
function schedulePersist() {
  if (persistTimer) return;
  persistTimer = setTimeout(() => {
    persistTimer = null;
    persistStateNow();
  }, 250);
}

function loadPersistedState() {
  try {
    if (fs.existsSync(STATE_FILE)) {
      const raw = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8')) as Partial<PersistedServerState>;
      for (const c of raw.clubs ?? []) {
        if (!c?.code || !c?.name) continue;
        const tier: 1 | 2 | 3 | 4 =
          c.bossTier === 2 || c.bossTier === 3 || c.bossTier === 4 ? c.bossTier : 1;
        createClubRoom(c.code, c.name, tier, c.chat);
      }
      for (const msg of raw.worldChat ?? []) {
        if (msg?.id && msg?.text) worldChat.push(msg);
      }
      for (const entry of raw.leaderboard ?? []) {
        if (entry?.playerId && entry?.playerName) {
          leaderboardMap.set(entry.playerId, entry);
        }
      }
      for (const prof of raw.pvpProfiles ?? []) {
        if (prof?.playerId && prof?.playerName && Array.isArray(prof.squad) && prof.squad.length > 0) {
          pvpProfilesMap.set(prof.playerId, prof);
        }
      }
    }
  } catch (err) {
    console.error('Failed to load persisted state:', err);
  }

  if (!rooms.has('THUCUNG')) {
    createClubRoom('THUCUNG', 'Biệt Đội Thú Cưng Vui Vẻ');
  }
  if (worldChat.length === 0) {
    worldChat.push({
      id: `world-welcome-${Date.now()}`,
      senderName: 'Hệ Thống Thế Giới',
      avatarId: 'koi',
      text: 'Chào mừng các Chỉ Huy đến với Kênh Chat Thế Giới! Giao lưu, tìm đồng đội Club và khoe chiến tích Leo Tháp nhé.',
      isSystem: true,
      timestamp: Date.now(),
    });
  }
}

loadPersistedState();

function broadcastRoom(room: InternalRoom) {
  const payload = JSON.stringify({ type: 'room:state', state: room.state });
  for (const ws of room.sockets.values()) {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(payload);
    }
  }
}

function broadcastWorldMessage(message: WorldChatMessage) {
  const payload = JSON.stringify({ type: 'world:message', message });
  for (const ws of worldSockets) {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(payload);
    }
  }
}

function pushEvent(
  room: InternalRoom,
  event: Omit<ClubRoomState['recentEvents'][number], 'id' | 'timestamp'>
) {
  room.state.recentEvents.push({
    ...event,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: Date.now(),
  });
  if (room.state.recentEvents.length > 14) {
    room.state.recentEvents.splice(0, room.state.recentEvents.length - 14);
  }
}

function pushChat(
  room: InternalRoom,
  senderName: string,
  avatarId: string,
  text: string,
  isSystem = false
) {
  room.state.chat.push({
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    senderName,
    avatarId,
    text: text.slice(0, 140),
    isSystem,
    timestamp: Date.now(),
  });
  if (room.state.chat.length > 30) {
    room.state.chat.splice(0, room.state.chat.length - 30);
  }
  schedulePersist();
}

// Authoritative server-side Co-op Raid simulation loop (500ms tick)
setInterval(() => {
  const now = Date.now();
  for (const room of rooms.values()) {
    const beforeCount = room.state.members.length;
    if (beforeCount > 0) {
      const pruned = pruneDisconnectedClubMembers(room.state.members, now);
      if (pruned.length !== beforeCount) {
        room.state.members = pruned;
        if (room.state.members.length === 0) {
          room.state.status = 'lobby';
        }
        broadcastRoom(room);
      }
    }

    if (room.state.status !== 'raiding') continue;
    // Pause raid simulation while all sockets are temporarily reconnecting (tab switch / reload / mobile hiccup)
    if (room.sockets.size === 0) {
      room.lastTickAt = now;
      continue;
    }
    const dt = Math.min(1, (now - room.lastTickAt) / 1000);
    room.lastTickAt = now;

    room.state.timeRemaining = Math.max(0, Number((room.state.timeRemaining - dt).toFixed(1)));
    if (room.comboDecayTimer > 0) {
      room.comboDecayTimer = Math.max(0, room.comboDecayTimer - dt);
      if (room.comboDecayTimer === 0) {
        room.state.comboCount = 0;
        room.state.teamAtkBuffPct = 0;
        room.state.bossArmorBreakPct = 0;
      }
    }

    const aliveMembers = room.state.members.filter((m) => m.hp > 0);
    if (aliveMembers.length === 0 || room.state.timeRemaining <= 0) {
      room.state.status = 'defeat';
      pushChat(room, 'Hệ Thống Club', 'dragon_boss', 'Hết giờ hoặc toàn đội đã gục ngã! Hãy hồi sức và thử lại.', true);
      broadcastRoom(room);
      continue;
    }

    const boss = getBossDef(room.state.bossTier);
    const comboMult = 1 + Math.min(0.8, room.state.comboCount * 0.04);
    const buffMult = 1 + room.state.teamAtkBuffPct;
    const breakMult = 1 + room.state.bossArmorBreakPct;

    let totalTickDmg = 0;
    for (const m of aliveMembers) {
      const memberDps = Math.max(20, Math.round(m.power * 0.14));
      const rawDmg = memberDps * dt * comboMult * buffMult * breakMult;
      const dmg = computeEffectiveBossDamage(rawDmg, room.state.bossArmorBreakPct);
      m.damageDealt += dmg;
      totalTickDmg += dmg;
    }

    room.state.bossHp = Math.max(0, room.state.bossHp - totalTickDmg);

    const enraged =
      room.state.bossHp > 0 && room.state.bossHp <= room.state.bossMaxHp * BOSS_ENRAGE_HP_RATIO;
    if (!room.state.isBossEnraged && enraged) {
      pushEvent(room, {
        kind: 'boss_hit',
        actorName: boss.name,
        label: `${boss.name} CUỒNG NỘ! +40% Sát Thương & Quét Liên Hoàn!`,
        isBossSkill: true,
        color: '#ef4444',
      });
      pushChat(
        room,
        'Hệ Thống Club',
        boss.spriteId,
        `CẢNH BÁO! ${boss.name} đã vào trạng thái CUỒNG NỘ (<45% HP)!`,
        true
      );
    }
    room.state.isBossEnraged = enraged;

    room.bossAttackAcc += dt;
    room.state.bossChargePct = Math.min(
      100,
      Math.round((room.bossAttackAcc / BOSS_ATTACK_INTERVAL_SEC) * 100)
    );

    if (room.bossAttackAcc >= BOSS_ATTACK_INTERVAL_SEC && room.state.bossHp > 0) {
      room.bossAttackAcc = 0;
      room.bossAttackCount += 1;
      room.state.bossChargePct = 0;

      const isAoeSkill = enraged ? room.bossAttackCount % 2 === 0 : room.bossAttackCount % 3 === 0;
      if (isAoeSkill) {
        let maxShown = 0;
        for (const m of aliveMembers) {
          const dmgRaw = computeBossAttackDamage(boss, m.maxHp, true, Math.random(), enraged);
          const res = applyDamageWithShield(m.hp, m.shield, dmgRaw);
          m.hp = res.hp;
          m.shield = res.shield;
          if (dmgRaw > maxShown) maxShown = dmgRaw;
        }
        pushEvent(room, {
          kind: 'boss_hit',
          actorName: boss.name,
          label: `${boss.name} ${enraged ? 'CUỒNG NỘ ' : ''}tung Tuyệt Chiêu toàn Club -${maxShown} HP!`,
          value: maxShown,
          targetPlayerId: 'ALL',
          isBossSkill: true,
          color: '#fb7185',
        });
      } else {
        const target = aliveMembers[room.bossAttackCount % aliveMembers.length];
        const dmgRaw = computeBossAttackDamage(boss, target.maxHp, false, Math.random(), enraged);
        const res = applyDamageWithShield(target.hp, target.shield, dmgRaw);
        target.hp = res.hp;
        target.shield = res.shield;
        pushEvent(room, {
          kind: 'boss_hit',
          actorName: boss.name,
          label: `${boss.name} đánh ${target.name} -${dmgRaw} HP!`,
          value: dmgRaw,
          targetPlayerId: target.playerId,
          isBossSkill: false,
          color: '#f43f5e',
        });
      }
    }

    const stillAlive = room.state.members.some((m) => m.hp > 0);
    if (room.state.bossHp <= 0) {
      room.state.status = 'victory';
      room.state.bossChargePct = 0;
      room.state.isBossEnraged = false;
      pushChat(
        room,
        'Hệ Thống Club',
        boss.spriteId,
        `Chiến thắng! Cả Club đã hạ gục ${boss.name} (+${boss.rewardGold} Vàng)!`,
        true
      );
    } else if (!stillAlive) {
      room.state.status = 'defeat';
      room.state.bossChargePct = 0;
      pushChat(
        room,
        'Hệ Thống Club',
        boss.spriteId,
        'Toàn đội đã gục ngã trước đòn phản công của Boss! Hãy hồi sức và thử lại.',
        true
      );
    }

    broadcastRoom(room);
  }
}, 500);

async function startServer() {
  const app = express();
  const server = http.createServer(app);

  app.use(express.json());

  // Allow external PWA/APK packagers (e.g. PWABuilder) to fetch manifest, icons, and SW cleanly
  app.use((req, res, next) => {
    if (
      req.path === '/manifest.webmanifest' ||
      req.path === '/sw.js' ||
      req.path.startsWith('/workbox-') ||
      req.path.endsWith('.png') ||
      req.path.endsWith('.svg')
    ) {
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
      if (req.method === 'OPTIONS') {
        res.status(204).end();
        return;
      }
    }
    next();
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'biet-doi-thu-cung-pixel' });
  });

  app.get('/api/clubs', (_req, res) => {
    const list: PublicClubSummary[] = Array.from(rooms.values()).map((r) => ({
      code: r.state.code,
      name: r.state.name,
      memberCount: r.state.members.length,
      bossTier: r.state.bossTier,
      status: r.state.status,
    }));
    res.json({ clubs: list });
  });

  app.get('/api/world-chat', (_req, res) => {
    res.json({ messages: worldChat.slice(-50) });
  });

  app.get('/api/leaderboard', (_req, res) => {
    const entries = Array.from(leaderboardMap.values()).sort(
      (a, b) =>
        b.bestEndlessFloor - a.bestEndlessFloor ||
        b.squadPower - a.squadPower ||
        b.clubBossKills - a.clubBossKills
    );
    res.json({ entries });
  });

  app.delete('/api/leaderboard/:playerId', (req, res) => {
    const playerId = String(req.params.playerId ?? '')
      .trim()
      .replace(/[^a-zA-Z0-9_-]/g, '')
      .slice(0, 64);
    if (playerId && leaderboardMap.has(playerId)) {
      leaderboardMap.delete(playerId);
      schedulePersist();
    }
    res.json({ success: true, removed: true });
  });

  app.post('/api/leaderboard', (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const playerId = String(body.playerId ?? '')
      .trim()
      .replace(/[^a-zA-Z0-9_-]/g, '')
      .slice(0, 64);
    const playerName = String(body.playerName ?? '').trim().slice(0, 40);
    if (!playerId || !playerName) {
      res.status(400).json({ error: 'Thiếu thông tin người chơi' });
      return;
    }

    // Protection: NEVER put admin or sandbox testing scores on the public leaderboard
    if (body.adminMode === true || body.isAdmin === true) {
      if (leaderboardMap.has(playerId)) {
        leaderboardMap.delete(playerId);
        schedulePersist();
      }
      res.json({ success: true, excluded: true, message: 'Admin / Sandbox excluded from leaderboard' });
      return;
    }

    const avatarId = String(body.avatarId ?? 'shiba').slice(0, 24);
    const bestEndlessFloor = Math.max(0, Math.min(999, Math.floor(Number(body.bestEndlessFloor ?? 0))));
    const squadPower = Math.max(0, Math.min(999999, Math.floor(Number(body.squadPower ?? 0))));
    const clubBossKills = Math.max(0, Math.min(999999, Math.floor(Number(body.clubBossKills ?? 0))));
    const totalKills = Math.max(0, Math.min(99999999, Math.floor(Number(body.totalKills ?? 0))));

    const prev = leaderboardMap.get(playerId);
    const next: LeaderboardEntry = {
      playerId,
      playerName,
      avatarId,
      bestEndlessFloor: Math.max(prev?.bestEndlessFloor ?? 0, bestEndlessFloor),
      squadPower: Math.max(prev?.squadPower ?? 0, squadPower),
      clubBossKills: Math.max(prev?.clubBossKills ?? 0, clubBossKills),
      totalKills: Math.max(prev?.totalKills ?? 0, totalKills),
      updatedAt: Date.now(),
    };
    leaderboardMap.set(playerId, next);
    schedulePersist();

    const entries = Array.from(leaderboardMap.values()).sort(
      (a, b) =>
        b.bestEndlessFloor - a.bestEndlessFloor ||
        b.squadPower - a.squadPower ||
        b.clubBossKills - a.clubBossKills
    );
    res.json({ entry: next, entries });
  });

  // 1-4 Player Mini-Game Rooms & WebSocket State
  interface InternalMiniGameRoom {
    state: MiniGameRoomState;
    sockets: Map<string, WebSocket>;
    lastTickAt: number;
    spawnAcc: number;
  }

  const mgRooms = new Map<string, InternalMiniGameRoom>();
  const MG_COLORS = ['#fbbf24', '#38bdf8', '#f472b6', '#4ade80'];
  const MG_BOTS = [
    { name: 'Bot Shiba', avatarId: 'shiba' },
    { name: 'Bot Chiikawa', avatarId: 'chiikawa' },
    { name: 'Bot Hachiware', avatarId: 'hachiware' },
    { name: 'Bot Usagi', avatarId: 'usagi' },
  ];

  function broadcastMiniGame(mgRoom: InternalMiniGameRoom) {
    const payload = JSON.stringify({ type: 'mg:state', state: mgRoom.state });
    for (const ws of mgRoom.sockets.values()) {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(payload);
      }
    }
  }

  function createMiniGameRoom(code: string, hostId: string): InternalMiniGameRoom {
    const room: InternalMiniGameRoom = {
      state: {
        code,
        status: 'lobby',
        timeRemaining: MINIGAME_DURATION_SEC,
        players: [],
        items: [],
        hostId,
      },
      sockets: new Map(),
      lastTickAt: Date.now(),
      spawnAcc: 0,
    };
    mgRooms.set(code, room);
    return room;
  }

  // Default public mini-game lobby
  createMiniGameRoom('SAOROI', 'system');

  setInterval(() => {
    const now = Date.now();
    for (const mgRoom of mgRooms.values()) {
      if (mgRoom.state.status !== 'playing') continue;
      const dt = Math.min(0.25, Math.max(0.02, (now - mgRoom.lastTickAt) / 1000));
      mgRoom.lastTickAt = now;

      mgRoom.state.timeRemaining = Math.max(0, Number((mgRoom.state.timeRemaining - dt).toFixed(1)));

      // Spawn falling stars / gems / bombs
      mgRoom.spawnAcc += dt;
      if (mgRoom.spawnAcc >= 0.42 && mgRoom.state.items.length < 22) {
        mgRoom.spawnAcc = 0;
        const r = Math.random();
        const kind: MiniGameItem['kind'] = r < 0.2 ? 'bomb' : r < 0.36 ? 'gem' : 'star';
        mgRoom.state.items.push({
          id: `it-${now}-${Math.random().toString(36).slice(2, 6)}`,
          kind,
          x: 40 + Math.random() * (MINIGAME_ARENA_W - 80),
          y: -18,
          vy: kind === 'gem' ? 165 : kind === 'bomb' ? 145 : 125 + Math.random() * 45,
          radius: kind === 'bomb' ? 16 : 15,
        });
      }

      // Move items downward
      for (const it of mgRoom.state.items) {
        it.y += it.vy * dt;
      }

      // Move players & bots
      for (const p of mgRoom.state.players) {
        if (p.stunTimer > 0) {
          p.stunTimer = Math.max(0, p.stunTimer - dt);
          continue;
        }
        if (p.isBot) {
          // Pick nearest valuable item on screen while avoiding nearby bombs
          let bestItem: MiniGameItem | null = null;
          let bestScore = -99999;
          for (const it of mgRoom.state.items) {
            if (it.kind === 'bomb' || it.y < 10 || it.y > MINIGAME_ARENA_H - 12) continue;
            const dist = Math.hypot(it.x - p.x, it.y - p.y);
            const val = (it.kind === 'gem' ? 240 : 120) - dist * 0.45;
            if (val > bestScore) {
              bestScore = val;
              bestItem = it;
            }
          }
          if (bestItem) {
            p.targetX = bestItem.x;
            p.targetY = Math.max(60, Math.min(MINIGAME_ARENA_H - 36, bestItem.y));
          } else {
            p.targetX = MINIGAME_ARENA_W / 2 + Math.sin(now / 700 + p.x) * 180;
            p.targetY = MINIGAME_ARENA_H - 80;
          }
        }
        const dx = p.targetX - p.x;
        const dy = p.targetY - p.y;
        const dist = Math.hypot(dx, dy);
        const speed = p.isBot ? 235 : 310;
        if (dist > 4) {
          const step = Math.min(dist, speed * dt);
          p.x = Math.max(24, Math.min(MINIGAME_ARENA_W - 24, p.x + (dx / dist) * step));
          p.y = Math.max(36, Math.min(MINIGAME_ARENA_H - 26, p.y + (dy / dist) * step));
        }
      }

      // Check item pickups
      const consumedIds = new Set<string>();
      for (const it of mgRoom.state.items) {
        for (const p of mgRoom.state.players) {
          if (p.stunTimer > 0) continue;
          const dist = Math.hypot(it.x - p.x, it.y - p.y);
          if (dist <= it.radius + 20) {
            consumedIds.add(it.id);
            if (it.kind === 'star') p.score += 10;
            else if (it.kind === 'gem') p.score += 25;
            else {
              p.score = Math.max(0, p.score - 15);
              p.stunTimer = 1.0;
            }
            break;
          }
        }
      }
      mgRoom.state.items = mgRoom.state.items.filter(
        (it) => !consumedIds.has(it.id) && it.y <= MINIGAME_ARENA_H + 24
      );

      if (mgRoom.state.timeRemaining <= 0) {
        mgRoom.state.status = 'finished';
        mgRoom.state.players.sort((a, b) => b.score - a.score);
      }
      broadcastMiniGame(mgRoom);
    }
  }, 100);

  app.get('/api/minigame/rooms', (_req, res) => {
    const list: PublicMiniGameRoomSummary[] = Array.from(mgRooms.values())
      .filter((r) => r.sockets.size > 0 || r.state.code === 'SAOROI')
      .map((r) => ({
        code: r.state.code,
        playerCount: r.state.players.filter((p) => !p.isBot).length,
        maxPlayers: 4,
        status: r.state.status,
      }));
    res.json({ rooms: list });
  });

  // PvP Arena Profiles, Matchmaking Opponents, Ranked Leaderboard & Real-Time Solo Duel Rooms
  interface InternalPvPRoom {
    state: PvPRoomState;
    sockets: Map<string, WebSocket>;
    lastTickAt: number;
  }

  const pvpRooms = new Map<string, InternalPvPRoom>();

  function broadcastPvPRoom(pvpRoom: InternalPvPRoom) {
    const payload = JSON.stringify({ type: 'pvp:state', state: pvpRoom.state });
    for (const ws of pvpRoom.sockets.values()) {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(payload);
      }
    }
  }

  function pushPvPChat(
    pvpRoom: InternalPvPRoom,
    senderName: string,
    avatarId: string,
    text: string,
    isSystem = false
  ) {
    pvpRoom.state.chat.push({
      id: `pchat-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      senderName,
      avatarId,
      text: text.slice(0, 140),
      isSystem,
      timestamp: Date.now(),
    });
    if (pvpRoom.state.chat.length > 30) {
      pvpRoom.state.chat.splice(0, pvpRoom.state.chat.length - 30);
    }
  }

  function sanitizePvPSquadSpecs(rawSquad: unknown): PvPSquadUnitSpec[] {
    if (!Array.isArray(rawSquad)) {
      return [{ id: 'shiba', level: 1, awakening: 0 }];
    }
    const clean = rawSquad
      .slice(0, 5)
      .map((item) => {
        const obj = (item ?? {}) as Record<string, unknown>;
        return {
          id: String(obj.id ?? 'shiba').slice(0, 28) || 'shiba',
          level: Math.max(1, Math.min(50, Math.floor(Number(obj.level ?? 1)))),
          awakening: Math.max(0, Math.min(5, Math.floor(Number(obj.awakening ?? 0)))),
        };
      })
      .filter((s) => Boolean(s.id));
    return clean.length > 0 ? clean : [{ id: 'shiba', level: 1, awakening: 0 }];
  }

  app.post('/api/pvp/profile', (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const playerId = String(body.playerId ?? '')
      .trim()
      .replace(/[^a-zA-Z0-9_-]/g, '')
      .slice(0, 64);
    const playerName = String(body.playerName ?? '').trim().slice(0, 40);
    if (!playerId || !playerName) {
      res.status(400).json({ error: 'Thiếu thông tin đấu trường' });
      return;
    }

    if (body.adminMode === true || body.isAdmin === true) {
      if (pvpProfilesMap.has(playerId)) {
        pvpProfilesMap.delete(playerId);
        schedulePersist();
      }
      res.json({ success: true, excluded: true });
      return;
    }

    const profile: PvPOpponentProfile = {
      playerId,
      playerName,
      avatarId: String(body.avatarId ?? 'shiba').slice(0, 24),
      squadPower: Math.max(100, Math.min(999999, Math.floor(Number(body.squadPower ?? 250)))),
      rankPoints: Math.max(0, Math.min(99999, Math.floor(Number(body.rankPoints ?? 1000)))),
      pvpWins: Math.max(0, Math.min(999999, Math.floor(Number(body.pvpWins ?? body.wins ?? 0)))),
      pvpLosses: Math.max(0, Math.min(999999, Math.floor(Number(body.pvpLosses ?? body.losses ?? 0)))),
      biscuitLevel: Math.max(0, Math.min(20, Math.floor(Number(body.biscuitLevel ?? 0)))),
      squad: sanitizePvPSquadSpecs(body.squad),
      isBot: false,
      title: 'Chỉ Huy Đấu Trường',
    };
    pvpProfilesMap.set(playerId, profile);
    schedulePersist();
    res.json({ profile });
  });

  app.get('/api/pvp/opponents', (req, res) => {
    const selfId = String(req.query.playerId ?? '').trim();
    const realPlayers = Array.from(pvpProfilesMap.values()).filter((p) => p.playerId !== selfId);
    const opponents: PvPOpponentProfile[] = [...realPlayers.slice(0, 30), ...DOJO_OPPONENTS];
    res.json({ opponents });
  });

  app.get('/api/pvp/leaderboard', (_req, res) => {
    const entries = Array.from(pvpProfilesMap.values())
      .sort((a, b) => b.rankPoints - a.rankPoints || b.pvpWins - a.pvpWins || b.squadPower - a.squadPower)
      .slice(0, 50);
    res.json({ entries });
  });

  app.get('/api/pvp/rooms', (_req, res) => {
    const list: PublicPvPRoomSummary[] = Array.from(pvpRooms.values())
      .filter((r) => r.sockets.size > 0)
      .map((r) => ({
        code: r.state.code,
        hostName:
          r.state.players.find((p) => p.playerId === r.state.hostId)?.name ??
          r.state.players[0]?.name ??
          'Chủ phòng',
        playerCount: r.state.players.length,
        status: r.state.status,
        fairMode: r.state.fairMode,
      }));
    res.json({ rooms: list });
  });

  // Authoritative 100ms 1v1 Friend Duel simulation loop
  setInterval(() => {
    const now = Date.now();
    for (const pvpRoom of pvpRooms.values()) {
      if (pvpRoom.state.status !== 'fighting' || !pvpRoom.state.duel) continue;
      if (pvpRoom.sockets.size === 0) {
        pvpRoom.lastTickAt = now;
        continue;
      }
      const dt = Math.min(0.25, Math.max(0.02, (now - pvpRoom.lastTickAt) / 1000));
      pvpRoom.lastTickAt = now;

      const prevWinner = pvpRoom.state.duel.winnerSide;
      stepPvPDuelSimulation(pvpRoom.state.duel, dt);
      if (!prevWinner && pvpRoom.state.duel.winnerSide) {
        pvpRoom.state.status = 'finished';
        const winSide = pvpRoom.state.duel.winnerSide;
        const winPlayer = pvpRoom.state.players.find((p) => p.side === winSide);
        pushPvPChat(
          pvpRoom,
          'Trọng Tài Đấu Trường',
          winPlayer?.avatarId ?? 'shiba',
          winSide === 'draw'
            ? 'Hết giờ! Hai bên hòa nhau đầy kịch tính!'
            : `Trận đấu kết thúc! ${winPlayer?.name ?? winSide} đã giành chiến thắng!`,
          true
        );
      }
      broadcastPvPRoom(pvpRoom);
    }
  }, 100);

  // WebSocket servers for Club Co-op Raid, World Chat, Mini-Game & 1v1 Friend PvP
  const clubWss = new WebSocketServer({ noServer: true });
  const worldWss = new WebSocketServer({ noServer: true });
  const mgWss = new WebSocketServer({ noServer: true });
  const pvpWss = new WebSocketServer({ noServer: true });
  const pokeWs = attachPokeWebSockets(server);

  server.on('upgrade', (request, socket, head) => {
    const reqUrl = request.url ?? '';
    if (pokeWs.handleUpgrade(reqUrl, request, socket, head)) {
      return;
    }
    if (reqUrl.startsWith('/ws/club')) {
      clubWss.handleUpgrade(request, socket, head, (ws) => {
        clubWss.emit('connection', ws, request);
      });
    } else if (reqUrl.startsWith('/ws/world')) {
      worldWss.handleUpgrade(request, socket, head, (ws) => {
        worldWss.emit('connection', ws, request);
      });
    } else if (reqUrl.startsWith('/ws/minigame')) {
      mgWss.handleUpgrade(request, socket, head, (ws) => {
        mgWss.emit('connection', ws, request);
      });
    } else if (reqUrl.startsWith('/ws/pvp')) {
      pvpWss.handleUpgrade(request, socket, head, (ws) => {
        pvpWss.emit('connection', ws, request);
      });
    }
  });

  pvpWss.on('connection', (ws) => {
    let joinedCode: string | null = null;
    let joinedPlayerId: string | null = null;

    const cleanupPvPPlayer = () => {
      if (!joinedCode || !joinedPlayerId) return;
      const pvpRoom = pvpRooms.get(joinedCode);
      if (pvpRoom) {
        if (pvpRoom.sockets.get(joinedPlayerId) === ws) {
          pvpRoom.sockets.delete(joinedPlayerId);
        }
        const leaving = pvpRoom.state.players.find((p) => p.playerId === joinedPlayerId);
        pvpRoom.state.players = pvpRoom.state.players.filter(
          (p) => p.playerId !== joinedPlayerId
        );
        if (leaving) {
          pushPvPChat(
            pvpRoom,
            'Hệ Thống Phòng',
            leaving.avatarId,
            `${leaving.name} đã rời phòng Solo.`,
            true
          );
        }
        if (pvpRoom.state.players.length === 0) {
          pvpRooms.delete(joinedCode);
        } else {
          if (!pvpRoom.state.players.some((p) => p.playerId === pvpRoom.state.hostId)) {
            pvpRoom.state.hostId = pvpRoom.state.players[0].playerId;
          }
          if (pvpRoom.state.status === 'fighting') {
            pvpRoom.state.status = 'lobby';
            pvpRoom.state.duel = null;
          }
          broadcastPvPRoom(pvpRoom);
        }
      }
      joinedCode = null;
      joinedPlayerId = null;
    };

    ws.on('message', (raw) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(raw.toString()) as Record<string, unknown>;
      } catch {
        return;
      }
      const type = String(msg.type ?? '');

      if (type === 'pvp:join') {
        cleanupPvPPlayer();
        const code =
          String(msg.code ?? '')
            .toUpperCase()
            .replace(/[^A-Z0-9]/g, '')
            .slice(0, 10) || `DUEL${Math.floor(10 + Math.random() * 89)}`;
        const playerId = String(msg.playerId ?? `pvp-${Math.random().toString(36).slice(2, 8)}`);
        const playerName = String(msg.playerName ?? 'Chỉ Huy').trim().slice(0, 24) || 'Chỉ Huy';
        const avatarId = String(msg.avatarId ?? 'shiba').slice(0, 24);
        const rankPoints = Math.max(0, Math.floor(Number(msg.rankPoints ?? 1000)));
        const squadPower = Math.max(100, Math.floor(Number(msg.squadPower ?? 300)));
        const biscuitLevel = Math.max(0, Math.min(20, Math.floor(Number(msg.biscuitLevel ?? 0))));
        const squad = sanitizePvPSquadSpecs(msg.squad);

        let pvpRoom = pvpRooms.get(code);
        if (!pvpRoom) {
          pvpRoom = {
            state: {
              code,
              status: 'lobby',
              hostId: playerId,
              fairMode: Boolean(msg.fairMode),
              players: [],
              duel: null,
              chat: [
                {
                  id: `psys-${Date.now()}`,
                  senderName: 'Đấu Trường Solo',
                  avatarId: 'shiba',
                  text: `Phòng Solo ${code} đã mở! Chia sẻ mã phòng cho bạn bè cùng đấu 1v1.`,
                  isSystem: true,
                  timestamp: Date.now(),
                },
              ],
            },
            sockets: new Map(),
            lastTickAt: Date.now(),
          };
          pvpRooms.set(code, pvpRoom);
        }

        const existingIdx = pvpRoom.state.players.findIndex((p) => p.playerId === playerId);
        if (existingIdx < 0 && pvpRoom.state.players.length >= 2) {
          ws.send(JSON.stringify({ type: 'pvp:error', error: 'Phòng Solo đã đủ 2 người chơi!' }));
          return;
        }

        const takenLeft = pvpRoom.state.players.some(
          (p) => p.playerId !== playerId && p.side === 'left'
        );
        const side: 'left' | 'right' =
          existingIdx >= 0
            ? pvpRoom.state.players[existingIdx].side
            : takenLeft
              ? 'right'
              : 'left';

        const participant: PvPParticipant = {
          playerId,
          name: playerName,
          avatarId,
          rankPoints,
          squadPower,
          biscuitLevel,
          squad,
          ready: false,
          online: true,
          side,
        };

        if (existingIdx >= 0) {
          pvpRoom.state.players[existingIdx] = {
            ...pvpRoom.state.players[existingIdx],
            ...participant,
          };
        } else {
          pvpRoom.state.players.push(participant);
          pushPvPChat(
            pvpRoom,
            'Hệ Thống Phòng',
            avatarId,
            `${playerName} đã vào phòng (Phe ${side === 'left' ? 'Trái' : 'Phải'})!`,
            true
          );
        }

        pvpRoom.sockets.set(playerId, ws);
        joinedCode = code;
        joinedPlayerId = playerId;
        broadcastPvPRoom(pvpRoom);
        return;
      }

      if (!joinedCode || !joinedPlayerId) return;
      const pvpRoom = pvpRooms.get(joinedCode);
      if (!pvpRoom) return;
      const me = pvpRoom.state.players.find((p) => p.playerId === joinedPlayerId);
      if (!me) return;

      if (type === 'pvp:leave') {
        cleanupPvPPlayer();
        return;
      }

      if (type === 'pvp:ready' && pvpRoom.state.status === 'lobby') {
        me.ready = typeof msg.ready === 'boolean' ? msg.ready : !me.ready;
        broadcastPvPRoom(pvpRoom);
        return;
      }

      if (
        type === 'pvp:toggle_fair' &&
        pvpRoom.state.status === 'lobby' &&
        pvpRoom.state.hostId === joinedPlayerId
      ) {
        pvpRoom.state.fairMode = !pvpRoom.state.fairMode;
        pushPvPChat(
          pvpRoom,
          'Hệ Thống Phòng',
          me.avatarId,
          pvpRoom.state.fairMode
            ? 'Đã bật Chế Độ Cân Bằng (mọi thú Lv.5, ★1).'
            : 'Đã tắt Chế Độ Cân Bằng (dùng chỉ số đội hình thật).',
          true
        );
        broadcastPvPRoom(pvpRoom);
        return;
      }

      if (type === 'pvp:chat') {
        const text = String(msg.text ?? '').trim();
        if (text) {
          pushPvPChat(pvpRoom, me.name, me.avatarId, text, false);
          broadcastPvPRoom(pvpRoom);
        }
        return;
      }

      if (type === 'pvp:start' && pvpRoom.state.hostId === joinedPlayerId) {
        const leftPlayer = pvpRoom.state.players.find((p) => p.side === 'left');
        const rightPlayer = pvpRoom.state.players.find((p) => p.side === 'right');
        if (!leftPlayer || !rightPlayer) {
          ws.send(JSON.stringify({ type: 'pvp:error', error: 'Cần đủ 2 người chơi trong phòng để bắt đầu!' }));
          return;
        }
        const biomeList = ['citadel', 'meadow', 'forest', 'volcano', 'sky'] as const;
        const chosenBiome = biomeList[Math.floor(Math.random() * biomeList.length)];
        pvpRoom.state.duel = initializePvPDuelState(
          leftPlayer,
          rightPlayer,
          pvpRoom.state.fairMode,
          chosenBiome
        );
        pvpRoom.state.status = 'fighting';
        pvpRoom.lastTickAt = Date.now();
        pushPvPChat(
          pvpRoom,
          'Trọng Tài Đấu Trường',
          'shiba',
          'Trận Solo 1v1 Bắt Đầu! Bấm [1]-[5] tung Tuyệt Chiêu & [Q]/[E] hỗ trợ!',
          true
        );
        broadcastPvPRoom(pvpRoom);
        return;
      }

      if (type === 'pvp:rematch' && pvpRoom.state.status === 'finished') {
        pvpRoom.state.status = 'lobby';
        pvpRoom.state.duel = null;
        for (const p of pvpRoom.state.players) {
          p.ready = false;
        }
        broadcastPvPRoom(pvpRoom);
        return;
      }

      if (type === 'pvp:cast_skill' && pvpRoom.state.status === 'fighting' && pvpRoom.state.duel) {
        const slotIdx = Math.max(0, Math.min(4, Math.floor(Number(msg.slotIdx ?? 0))));
        castPvPDuelSkill(pvpRoom.state.duel, me.side, slotIdx);
        broadcastPvPRoom(pvpRoom);
        return;
      }

      if (type === 'pvp:cast_spell' && pvpRoom.state.status === 'fighting' && pvpRoom.state.duel) {
        const kind = msg.kind === 'meteor' ? 'meteor' : 'rally';
        castPvPDuelSpell(pvpRoom.state.duel, me.side, kind);
        broadcastPvPRoom(pvpRoom);
        return;
      }
    });

    ws.on('close', cleanupPvPPlayer);
  });

  mgWss.on('connection', (ws) => {
    let joinedCode: string | null = null;
    let joinedPlayerId: string | null = null;

    const cleanupMgPlayer = () => {
      if (!joinedCode || !joinedPlayerId) return;
      const mgRoom = mgRooms.get(joinedCode);
      if (mgRoom) {
        if (mgRoom.sockets.get(joinedPlayerId) === ws) {
          mgRoom.sockets.delete(joinedPlayerId);
        }
        mgRoom.state.players = mgRoom.state.players.filter((p) => p.id !== joinedPlayerId);
        if (mgRoom.state.hostId === joinedPlayerId) {
          const nextHuman = mgRoom.state.players.find((p) => !p.isBot);
          mgRoom.state.hostId = nextHuman ? nextHuman.id : 'system';
        }
        if (mgRoom.sockets.size === 0) {
          mgRoom.state.status = 'lobby';
          mgRoom.state.items = [];
          mgRoom.state.players = [];
          if (mgRoom.state.code !== 'SAOROI') {
            mgRooms.delete(joinedCode);
          }
        } else {
          broadcastMiniGame(mgRoom);
        }
      }
      joinedCode = null;
      joinedPlayerId = null;
    };

    ws.on('message', (raw) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(raw.toString()) as Record<string, unknown>;
      } catch {
        return;
      }
      const type = String(msg.type ?? '');

      if (type === 'mg:join') {
        cleanupMgPlayer();
        const code =
          String(msg.code ?? 'SAOROI')
            .toUpperCase()
            .replace(/[^A-Z0-9]/g, '')
            .slice(0, 10) || 'SAOROI';
        const playerId = String(msg.playerId ?? `mg-${Math.random().toString(36).slice(2, 8)}`);
        const playerName = String(msg.playerName ?? 'Chỉ Huy').trim().slice(0, 22) || 'Chỉ Huy';
        const avatarId = String(msg.avatarId ?? 'shiba').slice(0, 24);

        let mgRoom = mgRooms.get(code);
        if (!mgRoom) {
          mgRoom = createMiniGameRoom(code, playerId);
        }
        if (mgRoom.state.status === 'finished') {
          mgRoom.state.status = 'lobby';
          mgRoom.state.items = [];
          mgRoom.state.players = mgRoom.state.players.filter((p) => !p.isBot);
        }

        const humans = mgRoom.state.players.filter((p) => !p.isBot && p.id !== playerId);
        if (humans.length >= 4) {
          ws.send(JSON.stringify({ type: 'mg:error', error: 'Phòng Mini-Game đã đủ 4 người chơi!' }));
          return;
        }

        // Remove any bots if joining lobby
        mgRoom.state.players = mgRoom.state.players.filter((p) => !p.isBot && p.id !== playerId);
        const slotIdx = mgRoom.state.players.length;
        const startX = 140 + slotIdx * 150;
        const player: MiniGamePlayer = {
          id: playerId,
          name: playerName,
          avatarId,
          x: startX,
          y: MINIGAME_ARENA_H - 70,
          targetX: startX,
          targetY: MINIGAME_ARENA_H - 70,
          score: 0,
          stunTimer: 0,
          isBot: false,
          color: MG_COLORS[slotIdx % MG_COLORS.length],
        };
        mgRoom.state.players.push(player);
        if (mgRoom.state.hostId === 'system' || !mgRoom.state.players.some((p) => p.id === mgRoom.state.hostId)) {
          mgRoom.state.hostId = playerId;
        }
        mgRoom.sockets.set(playerId, ws);
        joinedCode = code;
        joinedPlayerId = playerId;
        ws.send(JSON.stringify({ type: 'mg:joined', playerId, state: mgRoom.state }));
        broadcastMiniGame(mgRoom);
        return;
      }

      if (!joinedCode || !joinedPlayerId) return;
      const mgRoom = mgRooms.get(joinedCode);
      if (!mgRoom) return;

      if (type === 'mg:leave') {
        cleanupMgPlayer();
        return;
      }

      if (type === 'mg:move' && mgRoom.state.status === 'playing') {
        const player = mgRoom.state.players.find((p) => p.id === joinedPlayerId);
        if (player) {
          const x = Number(msg.x ?? player.x);
          const y = Number(msg.y ?? player.y);
          if (Number.isFinite(x) && Number.isFinite(y)) {
            player.targetX = Math.max(24, Math.min(MINIGAME_ARENA_W - 24, x));
            player.targetY = Math.max(36, Math.min(MINIGAME_ARENA_H - 26, y));
          }
        }
        return;
      }

      if (type === 'mg:start' || type === 'mg:reset') {
        if (type === 'mg:reset') {
          mgRoom.state.status = 'lobby';
          mgRoom.state.items = [];
          mgRoom.state.players = mgRoom.state.players
            .filter((p) => !p.isBot)
            .map((p, idx) => ({
              ...p,
              score: 0,
              stunTimer: 0,
              x: 140 + idx * 150,
              y: MINIGAME_ARENA_H - 70,
              targetX: 140 + idx * 150,
              targetY: MINIGAME_ARENA_H - 70,
            }));
          broadcastMiniGame(mgRoom);
          return;
        }

        // Reset scores and fill up to 4 participants with AI Bots
        mgRoom.state.players = mgRoom.state.players
          .filter((p) => !p.isBot)
          .map((p, idx) => ({
            ...p,
            score: 0,
            stunTimer: 0,
            x: 140 + idx * 150,
            y: MINIGAME_ARENA_H - 70,
            targetX: 140 + idx * 150,
            targetY: MINIGAME_ARENA_H - 70,
          }));
        let botIdx = 0;
        while (mgRoom.state.players.length < 4) {
          const botDef = MG_BOTS[botIdx % MG_BOTS.length];
          const slot = mgRoom.state.players.length;
          mgRoom.state.players.push({
            id: `bot-${botIdx}-${Date.now()}`,
            name: botDef.name,
            avatarId: botDef.avatarId,
            x: 140 + slot * 150,
            y: MINIGAME_ARENA_H - 70,
            targetX: 140 + slot * 150,
            targetY: MINIGAME_ARENA_H - 70,
            score: 0,
            stunTimer: 0,
            isBot: true,
            color: MG_COLORS[slot % MG_COLORS.length],
          });
          botIdx += 1;
        }
        mgRoom.state.items = [];
        mgRoom.state.timeRemaining = MINIGAME_DURATION_SEC;
        mgRoom.state.status = 'playing';
        mgRoom.lastTickAt = Date.now();
        mgRoom.spawnAcc = 0.35;
        broadcastMiniGame(mgRoom);
      }
    });

    ws.on('close', cleanupMgPlayer);
  });

  worldWss.on('connection', (ws) => {
    worldSockets.add(ws);
    ws.send(JSON.stringify({ type: 'world:history', messages: worldChat.slice(-50) }));

    ws.on('message', (raw) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(raw.toString()) as Record<string, unknown>;
      } catch {
        return;
      }
      if (msg.type === 'world:chat') {
        const text = String(msg.text ?? '').trim().slice(0, 180);
        if (!text) return;
        const senderName = String(msg.senderName ?? 'Chỉ Huy').trim().slice(0, 32) || 'Chỉ Huy';
        const avatarId = String(msg.avatarId ?? 'shiba').slice(0, 24);
        const clubCode = msg.clubCode ? String(msg.clubCode).toUpperCase().slice(0, 10) : undefined;
        const entry: WorldChatMessage = {
          id: `w-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          senderName,
          avatarId,
          clubCode,
          text,
          timestamp: Date.now(),
        };
        worldChat.push(entry);
        if (worldChat.length > 50) {
          worldChat.splice(0, worldChat.length - 50);
        }
        schedulePersist();
        broadcastWorldMessage(entry);
      }
    });

    ws.on('close', () => {
      worldSockets.delete(ws);
    });
  });

  // WebSocket heartbeat keeps Club & World connections alive through proxies
  const wsPingInterval = setInterval(() => {
    for (const client of clubWss.clients) {
      if (client.readyState === WebSocket.OPEN) {
        client.ping();
      }
    }
    for (const client of worldWss.clients) {
      if (client.readyState === WebSocket.OPEN) {
        client.ping();
      }
    }
    for (const client of mgWss.clients) {
      if (client.readyState === WebSocket.OPEN) {
        client.ping();
      }
    }
    for (const client of pvpWss.clients) {
      if (client.readyState === WebSocket.OPEN) {
        client.ping();
      }
    }
    pokeWs.pingAll();
  }, 25000);
  server.on('close', () => clearInterval(wsPingInterval));

  clubWss.on('connection', (ws) => {
    let joinedCode: string | null = null;
    let joinedPlayerId: string | null = null;

    const cleanupPlayer = (forceLeave = false) => {
      if (!joinedCode || !joinedPlayerId) return;
      const room = rooms.get(joinedCode);
      if (!room) {
        joinedCode = null;
        joinedPlayerId = null;
        return;
      }

      // Guard against stale socket closing AFTER a faster reconnect already took over
      const currentSocket = room.sockets.get(joinedPlayerId);
      if (!forceLeave && currentSocket && currentSocket !== ws) {
        joinedCode = null;
        joinedPlayerId = null;
        return;
      }

      const leaving = room.state.members.find((m) => m.playerId === joinedPlayerId);
      if (currentSocket === ws) {
        room.sockets.delete(joinedPlayerId);
      }

      if (forceLeave) {
        room.state.members = room.state.members.filter((m) => m.playerId !== joinedPlayerId);
        if (leaving) {
          pushChat(room, 'Hệ Thống Club', leaving.avatarId, `${leaving.name} đã rời khỏi phòng.`, true);
        }
        if (room.state.members.length > 0 && !room.state.members.some((m) => m.isHost)) {
          room.state.members[0].isHost = true;
        }
        if (room.state.members.length === 0) {
          room.state.status = 'lobby';
        }
      } else if (leaving) {
        // Keep member in the Club during temporary disconnect / tab switch / page reload
        leaving.online = false;
        leaving.disconnectedAt = Date.now();
      }

      broadcastRoom(room);
      joinedCode = null;
      joinedPlayerId = null;
    };

    ws.on('message', (raw) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(raw.toString()) as Record<string, unknown>;
      } catch {
        return;
      }

      const type = String(msg.type ?? '');

      if (type === 'club:ping') {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: 'club:pong', ts: Date.now() }));
        }
        return;
      }

      if (type === 'club:join' || type === 'club:create') {
        const rawCode = String(msg.code ?? 'THUCUNG')
          .toUpperCase()
          .replace(/[^A-Z0-9]/g, '')
          .slice(0, 10);
        const code = rawCode || 'THUCUNG';
        const playerId = String(msg.playerId ?? `p-${Math.random().toString(36).slice(2, 8)}`);

        if (joinedCode && (joinedCode !== code || joinedPlayerId !== playerId)) {
          cleanupPlayer(false);
        } else {
          joinedCode = null;
          joinedPlayerId = null;
        }

        const clubName = String(msg.clubName ?? `Club ${code}`).trim().slice(0, 32) || `Club ${code}`;
        const playerName = String(msg.playerName ?? 'Người Chơi').slice(0, 24);
        const avatarId = String(msg.avatarId ?? 'shiba');
        const squadIds = Array.isArray(msg.squadIds) ? msg.squadIds.map(String).slice(0, 5) : ['shiba', 'bunny'];
        const power = Math.max(100, Math.min(50000, Number(msg.power ?? 250)));
        const tierHintRaw = Number(msg.bossTier);
        const tierHint: 1 | 2 | 3 | 4 =
          tierHintRaw === 2 || tierHintRaw === 3 || tierHintRaw === 4 ? tierHintRaw : 1;

        let room = rooms.get(code);
        if (!room) {
          room = createClubRoom(code, clubName, tierHint);
          persistStateNow();
        }

        const maxHp = computeClubMemberMaxHp(power);
        const existingIdx = room.state.members.findIndex((m) => m.playerId === playerId);
        const existingMember = existingIdx >= 0 ? room.state.members[existingIdx] : null;
        const keepCombatStats =
          Boolean(existingMember) && room.state.status !== 'lobby';
        const member: ClubMember = {
          playerId,
          name: playerName,
          avatarId,
          squadIds,
          power,
          damageDealt: keepCombatStats && existingMember ? existingMember.damageDealt : 0,
          hp: keepCombatStats && existingMember ? Math.min(maxHp, existingMember.hp) : maxHp,
          maxHp,
          shield: keepCombatStats && existingMember ? existingMember.shield : 0,
          isHost: existingMember ? existingMember.isHost : room.state.members.length === 0,
          online: true,
          disconnectedAt: undefined,
        };

        if (existingIdx >= 0) {
          room.state.members[existingIdx] = member;
        } else {
          room.state.members.push(member);
          const joinNotice = `${playerName} đã tham gia Club!`;
          const alreadyNoticed = room.state.chat
            .slice(-4)
            .some((c) => c.isSystem && c.text === joinNotice);
          if (!alreadyNoticed) {
            pushChat(room, 'Hệ Thống Club', avatarId, joinNotice, true);
          }
        }

        room.sockets.set(playerId, ws);
        room.lastTickAt = Date.now();
        joinedCode = code;
        joinedPlayerId = playerId;
        broadcastRoom(room);
        return;
      }

      if (!joinedCode || !joinedPlayerId) return;
      const room = rooms.get(joinedCode);
      if (!room) return;
      const member = room.state.members.find((m) => m.playerId === joinedPlayerId);
      if (!member) return;

      if (type === 'club:leave') {
        cleanupPlayer(true);
        return;
      }

      if (type === 'club:chat') {
        const text = String(msg.text ?? '').trim();
        if (text) {
          pushChat(room, member.name, member.avatarId, text, false);
          broadcastRoom(room);
        }
        return;
      }

      if (type === 'club:emote') {
        const emote = String(msg.emote ?? '🔥').slice(0, 8);
        pushEvent(room, {
          kind: 'emote',
          actorName: member.name,
          label: `${member.name}: ${emote}`,
          color: '#fde047',
        });
        broadcastRoom(room);
        return;
      }

      if (type === 'raid:select_boss') {
        if (room.state.status === 'raiding') return;
        const tier = Number(msg.tier);
        if (tier === 1 || tier === 2 || tier === 3 || tier === 4) {
          const boss = getBossDef(tier);
          room.state.bossTier = tier;
          room.state.bossHp = boss.maxHp;
          room.state.bossMaxHp = boss.maxHp;
          room.state.isBossEnraged = false;
          room.state.timeRemaining = boss.durationSec;
          room.state.status = 'lobby';
          schedulePersist();
          broadcastRoom(room);
        }
        return;
      }

      if (type === 'raid:start' || type === 'raid:reset') {
        const boss = getBossDef(room.state.bossTier);
        const scaledBossHp =
          type === 'raid:start'
            ? computeClubBossMaxHp(
                boss,
                room.state.members.map((m) => m.power)
              )
            : boss.maxHp;
        room.state.bossHp = scaledBossHp;
        room.state.bossMaxHp = scaledBossHp;
        room.state.isBossEnraged = false;
        room.state.timeRemaining = boss.durationSec;
        room.state.comboCount = 0;
        room.state.teamAtkBuffPct = 0;
        room.state.bossArmorBreakPct = 0;
        room.state.recentEvents = [];
        room.bossAttackCount = 0;
        room.bossAttackAcc =
          type === 'raid:start'
            ? Math.max(0, BOSS_ATTACK_INTERVAL_SEC - BOSS_FIRST_ATTACK_DELAY_SEC)
            : 0;
        room.state.bossChargePct =
          type === 'raid:start'
            ? Math.round((room.bossAttackAcc / BOSS_ATTACK_INTERVAL_SEC) * 100)
            : 0;
        room.lastTickAt = Date.now();
        for (const m of room.state.members) {
          m.damageDealt = 0;
          m.hp = m.maxHp;
          m.shield = 0;
        }
        room.state.status = type === 'raid:start' ? 'raiding' : 'lobby';
        if (type === 'raid:start') {
          pushChat(
            room,
            'Hệ Thống Club',
            boss.spriteId,
            `Bắt đầu săn Boss ${boss.name} (Giáp 30%)! Bấm [1]-[5] phá giáp, khiên & hồi máu!`,
            true
          );
        }
        broadcastRoom(room);
        return;
      }

      if (type === 'raid:cast_skill' && room.state.status === 'raiding') {
        if (member.hp <= 0) {
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(
              JSON.stringify({
                type: 'club:toast',
                text: 'Bạn đã gục trong trận này, hãy chờ đồng đội hạ Boss hoặc chơi lại ván mới!',
              })
            );
          }
          return;
        }
        const animalId = String(msg.animalId ?? '').slice(0, 32);
        const skillName = String(msg.skillName ?? 'Tuyệt Chiêu').slice(0, 32);
        const role = String(msg.role ?? 'dps');

        const outcome = computePetRaidSkillOutcome({
          animalId,
          role,
          skillName,
          actorName: member.name,
          actorPower: member.power,
          currentCombo: room.state.comboCount,
          bossArmorBreakPct: room.state.bossArmorBreakPct,
        });

        room.state.comboCount += outcome.comboGain;
        room.comboDecayTimer = 5;

        if (outcome.healAllies > 0) {
          for (const m of room.state.members) {
            if (m.hp > 0) m.hp = Math.min(m.maxHp, m.hp + outcome.healAllies);
          }
        }
        if (outcome.shieldAllies > 0) {
          for (const m of room.state.members) {
            if (m.hp > 0) m.shield += outcome.shieldAllies;
          }
        }
        if (outcome.teamAtkBuffDelta > 0) {
          room.state.teamAtkBuffPct = Math.min(
            0.65,
            Number((room.state.teamAtkBuffPct + outcome.teamAtkBuffDelta).toFixed(2))
          );
        }
        if (outcome.armorBreakDelta > 0) {
          room.state.bossArmorBreakPct = Math.min(
            0.55,
            Number((room.state.bossArmorBreakPct + outcome.armorBreakDelta).toFixed(2))
          );
        }
        if (outcome.bossStaggerSec > 0) {
          room.bossAttackAcc = Math.max(0, room.bossAttackAcc - outcome.bossStaggerSec);
          room.state.bossChargePct = Math.min(
            100,
            Math.round((room.bossAttackAcc / BOSS_ATTACK_INTERVAL_SEC) * 100)
          );
        }
        if (outcome.damage > 0) {
          member.damageDealt += outcome.damage;
          room.state.bossHp = Math.max(0, room.state.bossHp - outcome.damage);
        }

        const displayValue =
          outcome.damage > 0
            ? outcome.damage
            : outcome.healAllies > 0
              ? outcome.healAllies
              : outcome.shieldAllies > 0
                ? outcome.shieldAllies
                : undefined;

        pushEvent(room, {
          kind: outcome.eventKind,
          actorName: member.name,
          label: outcome.label,
          value: displayValue,
          color: outcome.color,
        });

        if (room.state.bossHp <= 0) {
          const boss = getBossDef(room.state.bossTier);
          room.state.status = 'victory';
          room.state.bossChargePct = 0;
          room.state.isBossEnraged = false;
          pushChat(
            room,
            'Hệ Thống Club',
            boss.spriteId,
            `Tuyệt vời! Cả Club đã đánh bại ${boss.name} (+${boss.rewardGold} Vàng)!`,
            true
          );
        }

        broadcastRoom(room);
      }
    });

    ws.on('close', () => cleanupPlayer(false));
  });

  const distDir = path.resolve(__dirname, 'dist');
  const hasBuiltDist = fs.existsSync(path.join(distDir, 'index.html'));
  const isDevCommand =
    process.env.NODE_ENV === 'development' || process.env.npm_lifecycle_event === 'dev';
  const isProd =
    process.env.NODE_ENV === 'production' ||
    (!isDevCommand && hasBuiltDist) ||
    (process.env.npm_lifecycle_event === 'start' && hasBuiltDist);

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        allowedHosts: true,
        ws: {
          server,
          path: '/__vite_ws',
        },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  server.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
