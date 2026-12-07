import type http from 'http';
import { WebSocket, WebSocketServer } from 'ws';
import { BOSSES, getSpecies, STAGES } from './pokemonData.ts';
import { buildCoopRoster, computeSkillDamage } from './rules.ts';
import type {
  CoopBattleState,
  CoopBattleUnit,
  CoopMemberSummary,
  CoopRoomState,
  OwnedPokemon,
  PvpDuelState,
} from './types.ts';
import {
  PLAYER_SPAWN_X,
  PLAYER_SPAWN_Y,
  buildRareSpawnAlert,
  createInitialWildSpawns,
  generateRandomWildSpawn,
  generateTreasureChest,
  isRareBroadcastCandidate,
  pruneExpiredWildSpawns,
} from './worldMap.ts';

interface InternalCoopRoom {
  state: CoopRoomState;
  sockets: Map<string, WebSocket>;
}

interface InternalPokePvpRoom {
  state: PvpDuelState;
  sockets: Map<string, WebSocket>;
}

let chatSeq = 0;
function nextMsgId(prefix: string): string {
  chatSeq += 1;
  return `${prefix}-${Date.now()}-${chatSeq}`;
}

function toBattleUnit(
  poke: OwnedPokemon,
  ownerId: string,
  ownerName: string
): CoopBattleUnit {
  const sp = getSpecies(poke.speciesId);
  return {
    uid: poke.uid,
    ownerId,
    ownerName,
    speciesId: sp.id,
    name: sp.name,
    type: sp.type,
    level: poke.level,
    hp: poke.hp > 0 ? poke.hp : poke.maxHp,
    maxHp: poke.maxHp,
    atk: poke.atk,
    def: poke.def,
    spd: poke.spd,
    shield: 0,
    burnTurns: 0,
    stunTurns: 0,
    cooldowns: {},
  };
}

function createEnemyUnit(
  speciesId: string,
  level: number,
  idx: number,
  isBoss = false,
  bossOverride?: { maxHp: number; atk: number; def: number; name: string }
): CoopBattleUnit {
  const sp = getSpecies(speciesId);
  const lvlMult = 1 + (level - 1) * 0.16;
  const maxHp = bossOverride
    ? bossOverride.maxHp
    : Math.round(sp.baseHp * lvlMult * (isBoss ? 2.4 : 1.0));
  const atk = bossOverride
    ? bossOverride.atk
    : Math.round(sp.baseAtk * lvlMult * (isBoss ? 1.35 : 0.92));
  const def = bossOverride
    ? bossOverride.def
    : Math.round(sp.baseDef * lvlMult * (isBoss ? 1.2 : 0.9));
  return {
    uid: `enemy-${speciesId}-${idx}-${Date.now()}`,
    ownerId: 'wild',
    ownerName: isBoss ? 'BOSS' : 'Hoang Dã',
    speciesId: sp.id,
    name: bossOverride ? bossOverride.name : sp.name,
    type: sp.type,
    level,
    hp: maxHp,
    maxHp,
    atk,
    def,
    spd: Math.round(sp.baseSpd * (1 + (level - 1) * 0.04)),
    shield: 0,
    burnTurns: 0,
    stunTurns: 0,
    cooldowns: {},
  };
}

function advanceCoopTurn(battle: CoopBattleState) {
  // Find next alive ally
  const total = battle.allies.length;
  for (let offset = 1; offset <= total; offset++) {
    const nextIdx = (battle.activeAllyIndex + offset) % total;
    if (nextIdx <= battle.activeAllyIndex && offset < total) {
      // Wrapped around -> enemy turn!
      break;
    }
    if (nextIdx > battle.activeAllyIndex && battle.allies[nextIdx].hp > 0) {
      battle.activeAllyIndex = nextIdx;
      return;
    }
  }

  // Enemy Turn!
  for (const enemy of battle.enemies) {
    if (enemy.hp <= 0) continue;
    if (enemy.burnTurns > 0) {
      const burnDmg = Math.max(8, Math.round(enemy.maxHp * 0.07));
      enemy.hp = Math.max(0, enemy.hp - burnDmg);
      enemy.burnTurns -= 1;
      battle.logs.push(`${enemy.name} bị Bỏng -${burnDmg} HP!`);
      if (enemy.hp <= 0) continue;
    }
    if (enemy.stunTurns > 0) {
      enemy.stunTurns -= 1;
      battle.logs.push(`${enemy.name} đang bị Choáng, bỏ lượt!`);
      continue;
    }
    const aliveAllies = battle.allies.filter((a) => a.hp > 0);
    if (aliveAllies.length === 0) break;
    const target = aliveAllies[Math.floor(Math.random() * aliveAllies.length)];
    const sp = getSpecies(enemy.speciesId);
    const skill = sp.skills[Math.floor(Math.random() * Math.min(2, sp.skills.length))] ?? sp.skills[0];
    const dmgRes = computeSkillDamage({
      attackerAtk: enemy.atk,
      defenderDef: target.def,
      skill,
      attackerType: enemy.type,
      defenderType: target.type,
    });
    let remaining = dmgRes.damage;
    if (target.shield > 0) {
      const absorbed = Math.min(target.shield, remaining);
      target.shield -= absorbed;
      remaining -= absorbed;
    }
    target.hp = Math.max(0, target.hp - remaining);
    battle.logs.push(`${enemy.name} dùng ${skill.name} lên ${target.name} (-${dmgRes.damage} HP)!`);
  }

  // Tick down ally cooldowns & pick first alive ally
  for (const a of battle.allies) {
    for (const k of Object.keys(a.cooldowns)) {
      if (a.cooldowns[k] > 0) a.cooldowns[k] -= 1;
    }
  }

  if (battle.allies.every((a) => a.hp <= 0)) {
    battle.status = 'defeat';
    battle.logs.push('Toàn đội đã gục ngã! Hãy về Nhà Y Tá Joy hồi phục.');
    return;
  }

  const firstAlive = battle.allies.findIndex((a) => a.hp > 0);
  battle.activeAllyIndex = firstAlive >= 0 ? firstAlive : 0;
  if (battle.logs.length > 14) battle.logs.splice(0, battle.logs.length - 14);
}

export function attachPokeWebSockets(server: http.Server) {
  const coopRooms = new Map<string, InternalCoopRoom>();
  const pvpRooms = new Map<string, InternalPokePvpRoom>();

  const coopWss = new WebSocketServer({ noServer: true });
  const pvpWss = new WebSocketServer({ noServer: true });

  const broadcastCoop = (room: InternalCoopRoom) => {
    const payload = JSON.stringify({ type: 'coop:state', state: room.state });
    for (const ws of room.sockets.values()) {
      if (ws.readyState === WebSocket.OPEN) ws.send(payload);
    }
  };

  const broadcastPvp = (room: InternalPokePvpRoom) => {
    const payload = JSON.stringify({ type: 'pvp:state', state: room.state });
    for (const ws of room.sockets.values()) {
      if (ws.readyState === WebSocket.OPEN) ws.send(payload);
    }
  };

  let worldSeq = 100;
  const worldSpawnerTimer = setInterval(() => {
    const now = Date.now();
    for (const room of coopRooms.values()) {
      if (room.sockets.size === 0 || room.state.status !== 'explore') continue;
      const prevWild = room.state.wildSpawns ?? [];
      const prunedWild = pruneExpiredWildSpawns(prevWild, now);
      let changed = prunedWild.length !== prevWild.length;

      const prevChests = room.state.chests ?? [];
      const prunedChests = prevChests.filter((c) => c.expiresAt > now);
      if (prunedChests.length !== prevChests.length) changed = true;

      const activeAlertSet = new Set(prunedWild.map((w) => w.uid));
      const prevAlerts = room.state.rareAlerts ?? [];
      const prunedAlerts = prevAlerts.filter((a) => a.expiresAt > now && activeAlertSet.has(a.spawnUid));
      if (prunedAlerts.length !== prevAlerts.length) changed = true;

      const nextWild = [...prunedWild];
      const nextAlerts = [...prunedAlerts];
      if (nextWild.length < 18) {
        const rareCount = nextWild.filter((w) => isRareBroadcastCandidate(w)).length;
        const spawn = generateRandomWildSpawn(now, ++worldSeq, {
          forceRare: rareCount < 2 && Math.random() < 0.35,
        });
        nextWild.push(spawn);
        changed = true;
        if (isRareBroadcastCandidate(spawn)) {
          const alert = buildRareSpawnAlert(spawn, now);
          nextAlerts.push(alert);
          if (nextAlerts.length > 5) nextAlerts.splice(0, nextAlerts.length - 5);
          room.state.chat.push({
            id: nextMsgId('rare'),
            sender: 'Cảnh Báo Hiếm',
            text: `${alert.speciesName} xuất hiện tại ${alert.zoneName} (${alert.directionHint})!`,
            isSystem: true,
            ts: now,
          });
          if (room.state.chat.length > 24) room.state.chat.splice(0, room.state.chat.length - 24);
        }
      }

      const nextChests = [...prunedChests];
      if (nextChests.length < 4 && Math.random() < 0.5) {
        nextChests.push(generateTreasureChest(now, ++worldSeq));
        changed = true;
      }

      if (changed) {
        room.state.wildSpawns = nextWild;
        room.state.chests = nextChests;
        room.state.rareAlerts = nextAlerts;
        broadcastCoop(room);
      }
    }
  }, 6500);
  worldSpawnerTimer.unref?.();

  // --- CO-OP 1-4 PLAYERS OPEN WORLD & BATTLE ---
  coopWss.on('connection', (ws) => {
    let joinedCode: string | null = null;
    let joinedPid: string | null = null;

    const leaveRoom = () => {
      if (!joinedCode || !joinedPid) return;
      const room = coopRooms.get(joinedCode);
      if (room) {
        if (room.sockets.get(joinedPid) === ws) room.sockets.delete(joinedPid);
        const leaving = room.state.members.find((m) => m.playerId === joinedPid);
        room.state.members = room.state.members.filter((m) => m.playerId !== joinedPid);
        if (room.state.members.length === 0) {
          coopRooms.delete(joinedCode);
        } else {
          if (!room.state.members.some((m) => m.playerId === room.state.hostId)) {
            room.state.hostId = room.state.members[0].playerId;
            room.state.members[0].isHost = true;
          }
          if (leaving) {
            room.state.chat.push({
              id: nextMsgId('sys'),
              sender: 'Hệ Thống',
              text: `${leaving.name} đã rời phòng.`,
              isSystem: true,
              ts: Date.now(),
            });
          }
          broadcastCoop(room);
        }
      }
      joinedCode = null;
      joinedPid = null;
    };

    ws.on('message', (raw) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(raw.toString()) as Record<string, unknown>;
      } catch {
        return;
      }
      const type = String(msg.type ?? '');

      if (type === 'coop:join') {
        leaveRoom();
        const code =
          String(msg.code ?? '')
            .toUpperCase()
            .replace(/[^A-Z0-9]/g, '')
            .slice(0, 8) || `PKM${Math.floor(10 + Math.random() * 89)}`;
        const playerId = String(msg.playerId ?? `p-${Math.random().toString(36).slice(2, 7)}`);
        const name = String(msg.name ?? 'Trainer').trim().slice(0, 24) || 'Trainer';
        const avatarSpecies = String(msg.avatarSpecies ?? 'pikachu');
        const squad = Array.isArray(msg.squad) ? (msg.squad as OwnedPokemon[]).slice(0, 4) : [];

        let room = coopRooms.get(code);
        if (!room) {
          const now = Date.now();
          const initialSpawns = createInitialWildSpawns(now);
          const initialAlerts = initialSpawns
            .filter((s) => isRareBroadcastCandidate(s))
            .map((s) => buildRareSpawnAlert(s, now))
            .slice(0, 4);
          room = {
            state: {
              code,
              hostId: playerId,
              status: 'explore',
              members: [],
              battle: null,
              wildSpawns: initialSpawns,
              chests: [generateTreasureChest(now, ++worldSeq), generateTreasureChest(now, ++worldSeq)],
              rareAlerts: initialAlerts,
              chat: [
                {
                  id: nextMsgId('sys'),
                  sender: code === 'GLOBAL' ? 'Thế Giới Chung' : 'Phòng Co-op',
                  text:
                    code === 'GLOBAL'
                      ? 'Chào mừng đến Bản Đồ Thế Giới Mở Chung! Săn Pokémon hiếm & kho báu cùng mọi người.'
                      : `Phòng ${code} đã mở! Tối đa 4 người cùng khám phá & đánh Boss.`,
                  isSystem: true,
                  ts: now,
                },
              ],
            },
            sockets: new Map(),
          };
          coopRooms.set(code, room);
        }

        const existingIdx = room.state.members.findIndex((m) => m.playerId === playerId);
        const maxPlayers = code === 'GLOBAL' ? 24 : 4;
        if (existingIdx < 0 && room.state.members.length >= maxPlayers) {
          ws.send(JSON.stringify({ type: 'coop:error', error: `Phòng đã đủ ${maxPlayers} người!` }));
          return;
        }

        const isHost = room.state.hostId === playerId || room.state.members.length === 0;
        const member: CoopMemberSummary = {
          playerId,
          name,
          avatarSpecies,
          isHost,
          x: PLAYER_SPAWN_X + ((room.state.members.length % 5) - 2) * 28,
          y: PLAYER_SPAWN_Y,
          dir: 'down',
          ready: true,
          squad,
        };

        if (existingIdx >= 0) {
          room.state.members[existingIdx] = { ...room.state.members[existingIdx], ...member };
        } else {
          room.state.members.push(member);
          room.state.chat.push({
            id: nextMsgId('sys'),
            sender: code === 'GLOBAL' ? 'Thế Giới' : 'Phòng Co-op',
            text: `${name} đã bước vào bản đồ (${room.state.members.length} người)!`,
            isSystem: true,
            ts: Date.now(),
          });
        }

        room.sockets.set(playerId, ws);
        joinedCode = code;
        joinedPid = playerId;
        broadcastCoop(room);
        return;
      }

      if (!joinedCode || !joinedPid) return;
      const room = coopRooms.get(joinedCode);
      if (!room) return;
      const me = room.state.members.find((m) => m.playerId === joinedPid);
      if (!me) return;

      if (type === 'coop:leave') {
        leaveRoom();
        return;
      }

      if (type === 'coop:move') {
        me.x = Number(msg.x ?? me.x);
        me.y = Number(msg.y ?? me.y);
        const dir = String(msg.dir ?? me.dir);
        if (dir === 'up' || dir === 'down' || dir === 'left' || dir === 'right') me.dir = dir;
        broadcastCoop(room);
        return;
      }

      if (type === 'coop:update_squad' && Array.isArray(msg.squad)) {
        me.squad = (msg.squad as OwnedPokemon[]).slice(0, 4);
        if (typeof msg.avatarSpecies === 'string') me.avatarSpecies = msg.avatarSpecies;
        broadcastCoop(room);
        return;
      }

      if (type === 'coop:emote') {
        const text = String(msg.text ?? '').trim().slice(0, 8);
        if (text) {
          me.emote = { text, ts: Date.now() };
          broadcastCoop(room);
        }
        return;
      }

      if (type === 'coop:claim_spawn') {
        const spawnUid = String(msg.spawnUid ?? '');
        if (spawnUid && room.state.wildSpawns) {
          room.state.wildSpawns = room.state.wildSpawns.filter((s) => s.uid !== spawnUid);
          if (room.state.rareAlerts) {
            room.state.rareAlerts = room.state.rareAlerts.filter((a) => a.spawnUid !== spawnUid);
          }
          broadcastCoop(room);
        }
        return;
      }

      if (type === 'coop:claim_chest') {
        const chestUid = String(msg.chestUid ?? '');
        if (chestUid && room.state.chests) {
          const exists = room.state.chests.some((c) => c.uid === chestUid);
          if (exists) {
            room.state.chests = room.state.chests.filter((c) => c.uid !== chestUid);
            broadcastCoop(room);
          }
        }
        return;
      }

      if (type === 'coop:chat') {
        const text = String(msg.text ?? '').trim().slice(0, 120);
        if (text) {
          room.state.chat.push({
            id: nextMsgId('c'),
            sender: me.name,
            text,
            ts: Date.now(),
          });
          if (room.state.chat.length > 24) room.state.chat.splice(0, room.state.chat.length - 24);
          broadcastCoop(room);
        }
        return;
      }

      if (type === 'coop:start_battle' && room.state.hostId === joinedPid) {
        const roster = buildCoopRoster(room.state.members);
        const allies = roster.map((r) => toBattleUnit(r.pokemon, r.ownerId, r.ownerName));
        if (allies.length === 0) return;

        const mode = msg.mode === 'boss' ? 'boss' : 'stage';
        if (mode === 'boss') {
          const boss = BOSSES.find((b) => b.id === msg.bossId) ?? BOSSES[0];
          const enemy = createEnemyUnit(boss.speciesId, boss.level, 0, true, {
            maxHp: boss.maxHp,
            atk: boss.atk,
            def: boss.def,
            name: boss.name,
          });
          room.state.battle = {
            mode: 'boss',
            bossId: boss.id,
            waveIndex: 0,
            totalWaves: 1,
            allies,
            enemies: [enemy],
            activeTurn: 'allies',
            activeAllyIndex: 0,
            logs: [`Tổ đội ${room.state.members.length} người khiêu chiến ${boss.name}!`],
            status: 'fighting',
            rewardGold: boss.rewardGold,
            rewardTickets: boss.rewardTickets,
          };
        } else {
          const stage = STAGES.find((s) => s.id === Number(msg.stageId)) ?? STAGES[0];
          const wave0 = stage.waves[0] ?? [];
          const enemies = wave0.map((w, i) => createEnemyUnit(w.speciesId, w.level, i, w.isBoss));
          room.state.battle = {
            mode: 'stage',
            stageId: stage.id,
            waveIndex: 0,
            totalWaves: stage.waves.length,
            allies,
            enemies,
            activeTurn: 'allies',
            activeAllyIndex: 0,
            logs: [`Cả đội (${allies.length} Pokémon) bước vào ${stage.name}!`],
            status: 'fighting',
            rewardGold: stage.rewardGold,
            rewardTickets: stage.rewardTickets,
          };
        }
        room.state.status = 'battle';
        broadcastCoop(room);
        return;
      }

      if (type === 'coop:cast_skill' && room.state.status === 'battle' && room.state.battle) {
        const battle = room.state.battle;
        if (battle.status !== 'fighting') return;
        const actor = battle.allies[battle.activeAllyIndex];
        if (!actor || actor.ownerId !== joinedPid || actor.hp <= 0) return;

        const sp = getSpecies(actor.speciesId);
        const skill = sp.skills.find((s) => s.id === msg.skillId) ?? sp.skills[0];
        if ((actor.cooldowns[skill.id] ?? 0) > 0) return;

        const targetIdx = Math.max(0, Math.min(battle.enemies.length - 1, Number(msg.targetEnemyIdx ?? 0)));
        const target =
          battle.enemies[targetIdx]?.hp > 0
            ? battle.enemies[targetIdx]
            : battle.enemies.find((e) => e.hp > 0);
        if (!target) return;

        if (skill.cooldown > 0) actor.cooldowns[skill.id] = skill.cooldown;

        if (skill.effect === 'heal_team') {
          for (const a of battle.allies) {
            if (a.hp > 0) a.hp = Math.min(a.maxHp, a.hp + Math.round(a.maxHp * (skill.effectValue ?? 0.3)));
          }
          battle.logs.push(`${actor.name} (${actor.ownerName}) dùng ${skill.name} hồi máu toàn đội!`);
        } else if (skill.effect === 'heal_self') {
          const h = Math.round(actor.maxHp * (skill.effectValue ?? 0.45));
          actor.hp = Math.min(actor.maxHp, actor.hp + h);
          battle.logs.push(`${actor.name} tự hồi +${h} HP!`);
        }

        const dmg = computeSkillDamage({
          attackerAtk: actor.atk,
          defenderDef: target.def,
          skill,
          attackerType: actor.type,
          defenderType: target.type,
        });
        target.hp = Math.max(0, target.hp - dmg.damage);
        battle.logs.push(
          `${actor.name} tung ${skill.name} gây ${dmg.damage} ST${dmg.effectiveness === 'super' ? ' (Siêu Hiệu Quả!)' : ''}!`
        );

        if (skill.effect === 'shield') {
          actor.shield += Math.round(actor.maxHp * (skill.effectValue ?? 0.35));
        }
        if (skill.effect === 'lifesteal') {
          const steal = Math.round(dmg.damage * (skill.effectValue ?? 0.5));
          actor.hp = Math.min(actor.maxHp, actor.hp + steal);
        }
        if (skill.effect === 'burn' && Math.random() < (skill.effectChance ?? 0.7)) {
          target.burnTurns = 2;
        }
        if (skill.effect === 'stun' && Math.random() < (skill.effectChance ?? 0.45)) {
          target.stunTurns = 1;
          battle.logs.push(`${target.name} bị Choáng!`);
        }

        // Check wave / battle victory
        if (battle.enemies.every((e) => e.hp <= 0)) {
          if (battle.mode === 'stage' && battle.waveIndex + 1 < battle.totalWaves) {
            battle.waveIndex += 1;
            const stage = STAGES.find((s) => s.id === battle.stageId) ?? STAGES[0];
            const nextWave = stage.waves[battle.waveIndex] ?? [];
            battle.enemies = nextWave.map((w, i) => createEnemyUnit(w.speciesId, w.level, i, w.isBoss));
            battle.activeAllyIndex = Math.max(0, battle.allies.findIndex((a) => a.hp > 0));
            battle.logs.push(`Đợt ${battle.waveIndex + 1}/${battle.totalWaves} xuất hiện!`);
          } else {
            battle.status = 'victory';
            battle.logs.push(`CHIẾN THẮNG! Nhận +${battle.rewardGold} Vàng & +${battle.rewardTickets} Vé Gacha!`);
          }
          broadcastCoop(room);
          return;
        }

        advanceCoopTurn(battle);
        broadcastCoop(room);
        return;
      }

      if (type === 'coop:use_item' && room.state.status === 'battle' && room.state.battle) {
        const battle = room.state.battle;
        if (battle.status !== 'fighting') return;
        const actor = battle.allies[battle.activeAllyIndex];
        if (!actor || actor.ownerId !== joinedPid) return;
        const targetIdx = Math.max(0, Math.min(battle.allies.length - 1, Number(msg.targetAllyIdx ?? battle.activeAllyIndex)));
        const ally = battle.allies[targetIdx];
        if (!ally) return;

        const itemId = String(msg.itemId ?? '');
        if ((itemId === 'potion' || itemId === 'hyper_potion') && ally.hp > 0) {
          const amt = itemId === 'hyper_potion' ? ally.maxHp : Math.round(ally.maxHp * 0.5);
          ally.hp = Math.min(ally.maxHp, ally.hp + amt);
          battle.logs.push(`${me.name} dùng Thuốc hồi máu cho ${ally.name}!`);
          advanceCoopTurn(battle);
        } else if ((itemId === 'revive_stone' || itemId === 'max_revive') && ally.hp <= 0) {
          const ratio = itemId === 'max_revive' ? 1.0 : 0.6;
          ally.hp = Math.max(1, Math.round(ally.maxHp * ratio));
          battle.logs.push(`${me.name} dùng Đá Hồi Sinh cứu sống ${ally.name}!`);
          advanceCoopTurn(battle);
        }
        broadcastCoop(room);
        return;
      }

      if (type === 'coop:exit_battle') {
        room.state.status = 'explore';
        room.state.battle = null;
        broadcastCoop(room);
      }
    });

    ws.on('close', leaveRoom);
  });

  // --- FRIEND SOLO PVP ARENA (1v1 REAL-TIME TURN DUEL) ---
  pvpWss.on('connection', (ws) => {
    let joinedCode: string | null = null;
    let joinedPid: string | null = null;

    const leavePvp = () => {
      if (!joinedCode || !joinedPid) return;
      const room = pvpRooms.get(joinedCode);
      if (room) {
        if (room.sockets.get(joinedPid) === ws) room.sockets.delete(joinedPid);
        room.state.players = room.state.players.filter((p) => p.playerId !== joinedPid);
        if (room.state.players.length === 0) {
          pvpRooms.delete(joinedCode);
        } else {
          room.state.hostId = room.state.players[0].playerId;
          room.state.status = 'lobby';
          room.state.winnerSide = null;
          broadcastPvp(room);
        }
      }
      joinedCode = null;
      joinedPid = null;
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
        leavePvp();
        const code =
          String(msg.code ?? '')
            .toUpperCase()
            .replace(/[^A-Z0-9]/g, '')
            .slice(0, 8) || `DUEL${Math.floor(10 + Math.random() * 89)}`;
        const playerId = String(msg.playerId ?? `pv-${Math.random().toString(36).slice(2, 7)}`);
        const name = String(msg.name ?? 'Trainer').trim().slice(0, 24) || 'Trainer';
        const squad = Array.isArray(msg.squad) ? (msg.squad as OwnedPokemon[]).slice(0, 4) : [];

        let room = pvpRooms.get(code);
        if (!room) {
          room = {
            state: {
              code,
              hostId: playerId,
              status: 'lobby',
              players: [],
              turnSide: 'left',
              winnerSide: null,
              logs: [`Phòng Solo PvP ${code} sẵn sàng!`],
            },
            sockets: new Map(),
          };
          pvpRooms.set(code, room);
        }

        const existingIdx = room.state.players.findIndex((p) => p.playerId === playerId);
        if (existingIdx < 0 && room.state.players.length >= 2) {
          ws.send(JSON.stringify({ type: 'pvp:error', error: 'Phòng Solo đã đủ 2 người chơi!' }));
          return;
        }
        const side: 'left' | 'right' =
          existingIdx >= 0
            ? room.state.players[existingIdx].side
            : room.state.players.some((p) => p.side === 'left')
              ? 'right'
              : 'left';

        const playerEntry = {
          playerId,
          name,
          side,
          ready: true,
          team: squad.map((s) => toBattleUnit(s, playerId, name)),
          activeIdx: 0,
        };
        if (existingIdx >= 0) {
          room.state.players[existingIdx] = playerEntry;
        } else {
          room.state.players.push(playerEntry);
        }

        room.sockets.set(playerId, ws);
        joinedCode = code;
        joinedPid = playerId;
        broadcastPvp(room);
        return;
      }

      if (!joinedCode || !joinedPid) return;
      const room = pvpRooms.get(joinedCode);
      if (!room) return;
      const me = room.state.players.find((p) => p.playerId === joinedPid);
      if (!me) return;

      if (type === 'pvp:leave') {
        leavePvp();
        return;
      }

      if (type === 'pvp:start' && room.state.hostId === joinedPid && room.state.players.length === 2) {
        for (const p of room.state.players) {
          p.activeIdx = 0;
          for (const u of p.team) {
            u.hp = u.maxHp;
            u.shield = 0;
            u.burnTurns = 0;
            u.stunTurns = 0;
            u.cooldowns = {};
          }
        }
        room.state.status = 'fighting';
        room.state.turnSide = 'left';
        room.state.winnerSide = null;
        room.state.logs = ['Trận Solo Bạn Bè 1v1 bắt đầu!'];
        broadcastPvp(room);
        return;
      }

      if (type === 'pvp:cast_skill' && room.state.status === 'fighting' && room.state.turnSide === me.side) {
        const opp = room.state.players.find((p) => p.side !== me.side);
        if (!opp) return;
        const myUnit = me.team[me.activeIdx];
        const oppUnit = opp.team[opp.activeIdx];
        if (!myUnit || !oppUnit || myUnit.hp <= 0 || oppUnit.hp <= 0) return;

        const sp = getSpecies(myUnit.speciesId);
        const skill = sp.skills.find((s) => s.id === msg.skillId) ?? sp.skills[0];
        if ((myUnit.cooldowns[skill.id] ?? 0) > 0) return;
        if (skill.cooldown > 0) myUnit.cooldowns[skill.id] = skill.cooldown;

        const dmg = computeSkillDamage({
          attackerAtk: myUnit.atk,
          defenderDef: oppUnit.def,
          skill,
          attackerType: myUnit.type,
          defenderType: oppUnit.type,
        });
        let rem = dmg.damage;
        if (oppUnit.shield > 0) {
          const abs = Math.min(oppUnit.shield, rem);
          oppUnit.shield -= abs;
          rem -= abs;
        }
        oppUnit.hp = Math.max(0, oppUnit.hp - rem);
        if (skill.effect === 'heal_self' || skill.effect === 'heal_team') {
          myUnit.hp = Math.min(myUnit.maxHp, myUnit.hp + Math.round(myUnit.maxHp * (skill.effectValue ?? 0.35)));
        }
        if (skill.effect === 'shield') {
          myUnit.shield += Math.round(myUnit.maxHp * (skill.effectValue ?? 0.35));
        }

        room.state.logs.push(`${me.name} (${myUnit.name}) dùng ${skill.name} gây ${dmg.damage} ST!`);
        if (oppUnit.hp <= 0) {
          const nextOppIdx = opp.team.findIndex((u) => u.hp > 0);
          if (nextOppIdx >= 0) {
            opp.activeIdx = nextOppIdx;
            room.state.logs.push(`${opp.name} tung ${opp.team[nextOppIdx].name} ra sân!`);
          } else {
            room.state.status = 'finished';
            room.state.winnerSide = me.side;
            room.state.logs.push(`${me.name} ĐÃ CHIẾN THẮNG ĐẤU TRƯỜNG!`);
            broadcastPvp(room);
            return;
          }
        }

        for (const u of me.team) {
          for (const k of Object.keys(u.cooldowns)) {
            if (u.cooldowns[k] > 0) u.cooldowns[k] -= 1;
          }
        }
        room.state.turnSide = opp.side;
        broadcastPvp(room);
      }

      if (type === 'pvp:switch' && room.state.status === 'fighting' && room.state.turnSide === me.side) {
        const idx = Number(msg.idx ?? 0);
        if (me.team[idx] && me.team[idx].hp > 0) {
          me.activeIdx = idx;
          room.state.logs.push(`${me.name} đổi sang ${me.team[idx].name}!`);
          room.state.turnSide = me.side === 'left' ? 'right' : 'left';
          broadcastPvp(room);
        }
      }
    });

    ws.on('close', leavePvp);
  });

  return {
    handleUpgrade(reqUrl: string, request: http.IncomingMessage, socket: import('stream').Duplex, head: Buffer): boolean {
      if (reqUrl.startsWith('/ws/poke-coop')) {
        coopWss.handleUpgrade(request, socket, head, (ws) => {
          coopWss.emit('connection', ws, request);
        });
        return true;
      }
      if (reqUrl.startsWith('/ws/poke-pvp')) {
        pvpWss.handleUpgrade(request, socket, head, (ws) => {
          pvpWss.emit('connection', ws, request);
        });
        return true;
      }
      return false;
    },
    pingAll() {
      for (const c of coopWss.clients) if (c.readyState === WebSocket.OPEN) c.ping();
      for (const c of pvpWss.clients) if (c.readyState === WebSocket.OPEN) c.ping();
    },
  };
}
