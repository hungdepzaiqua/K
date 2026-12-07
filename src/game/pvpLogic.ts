import { type BiomeTheme, getAnimalDef } from './data.ts';
import type {
  PvPCombatActor,
  PvPCombatEvent,
  PvPDuelState,
  PvPOpponentProfile,
  PvPParticipant,
  PvPRankTier,
  PvPSquadUnitSpec,
} from './pvpTypes.ts';
import {
  type OwnedAnimalState,
  type PlayerProgress,
  calculateDamage,
  computeAnimalStats,
  computeSquadSynergies,
} from './rules.ts';

export const PVP_ARENA_W = 960;
export const PVP_ARENA_H = 520;
export const PVP_DUEL_TIME_LIMIT_SEC = 90;

export const PVP_RANK_TIERS: PvPRankTier[] = [
  {
    id: 'bronze',
    name: 'Đồng Đấu Sĩ',
    minPoints: 0,
    color: '#fdba74',
    bgColor: 'rgba(124, 45, 18, 0.45)',
    borderColor: '#ea580c',
  },
  {
    id: 'silver',
    name: 'Bạc Tinh Anh',
    minPoints: 1100,
    color: '#e2e8f0',
    bgColor: 'rgba(51, 65, 85, 0.5)',
    borderColor: '#94a3b8',
  },
  {
    id: 'gold',
    name: 'Vàng Vinh Quang',
    minPoints: 1300,
    color: '#fde047',
    bgColor: 'rgba(113, 63, 18, 0.5)',
    borderColor: '#eab308',
  },
  {
    id: 'platinum',
    name: 'Bạch Kim Hộ Vệ',
    minPoints: 1550,
    color: '#5eead4',
    bgColor: 'rgba(19, 78, 74, 0.5)',
    borderColor: '#14b8a6',
  },
  {
    id: 'diamond',
    name: 'Kim Cương Huyền Thoại',
    minPoints: 1850,
    color: '#7dd3fc',
    bgColor: 'rgba(12, 74, 110, 0.5)',
    borderColor: '#38bdf8',
  },
  {
    id: 'master',
    name: 'Cao Thủ Tối Thượng',
    minPoints: 2150,
    color: '#f472b6',
    bgColor: 'rgba(112, 26, 117, 0.5)',
    borderColor: '#e879f9',
  },
];

export function getRankTier(points: number): PvPRankTier {
  const safe = Math.max(0, Math.floor(points));
  let matched = PVP_RANK_TIERS[0];
  for (const tier of PVP_RANK_TIERS) {
    if (safe >= tier.minPoints) {
      matched = tier;
    }
  }
  return matched;
}

export function extractSquadSpecs(progress: PlayerProgress): PvPSquadUnitSpec[] {
  return progress.squad
    .map((id) => {
      const owned: OwnedAnimalState | undefined = progress.owned[id];
      return {
        id,
        level: owned?.level ?? 1,
        awakening: owned?.awakening ?? 0,
      };
    })
    .slice(0, 5);
}

export const DOJO_OPPONENTS: PvPOpponentProfile[] = [
  {
    playerId: 'dojo-rookie',
    playerName: 'Sư Huynh Shiba Tập Sự',
    avatarId: 'shiba',
    rankPoints: 960,
    pvpWins: 4,
    pvpLosses: 5,
    squadPower: 380,
    biscuitLevel: 0,
    isBot: true,
    title: 'Đấu Sĩ Tân Binh',
    squad: [
      { id: 'shiba', level: 2, awakening: 0 },
      { id: 'bunny', level: 2, awakening: 0 },
      { id: 'duck', level: 1, awakening: 0 },
    ],
  },
  {
    playerId: 'dojo-forest',
    playerName: 'Nữ Xạ Thủ Rừng Xanh',
    avatarId: 'bunny',
    rankPoints: 1080,
    pvpWins: 11,
    pvpLosses: 7,
    squadPower: 640,
    biscuitLevel: 1,
    isBot: true,
    title: 'Thợ Săn Thảo Nguyên',
    squad: [
      { id: 'turtle', level: 3, awakening: 0 },
      { id: 'bunny', level: 3, awakening: 1 },
      { id: 'froggy', level: 3, awakening: 0 },
      { id: 'redpanda', level: 2, awakening: 0 },
    ],
  },
  {
    playerId: 'dojo-ocean',
    playerName: 'Đô Đốc Hải Tộc',
    avatarId: 'king_crab',
    rankPoints: 1260,
    pvpWins: 19,
    pvpLosses: 10,
    squadPower: 980,
    biscuitLevel: 2,
    isBot: true,
    title: 'Chúa Tể San Hô',
    squad: [
      { id: 'king_crab', level: 4, awakening: 1 },
      { id: 'puffer', level: 4, awakening: 0 },
      { id: 'koi', level: 4, awakening: 1 },
      { id: 'penguin', level: 4, awakening: 0 },
      { id: 'octopus', level: 3, awakening: 0 },
    ],
  },
  {
    playerId: 'dojo-arcane',
    playerName: 'Hồ Ly Cửu Vĩ',
    avatarId: 'kitsune',
    rankPoints: 1520,
    pvpWins: 34,
    pvpLosses: 13,
    squadPower: 1450,
    biscuitLevel: 3,
    isBot: true,
    title: 'Pháp Sư Tinh Tú',
    squad: [
      { id: 'panda_kungfu', level: 5, awakening: 2 },
      { id: 'fox', level: 5, awakening: 1 },
      { id: 'kitsune', level: 5, awakening: 2 },
      { id: 'capybara', level: 5, awakening: 1 },
      { id: 'maneki', level: 4, awakening: 1 },
    ],
  },
  {
    playerId: 'dojo-chiikawa',
    playerName: 'Hội Trưởng Chiikawa',
    avatarId: 'chiikawa',
    rankPoints: 1820,
    pvpWins: 56,
    pvpLosses: 18,
    squadPower: 1980,
    biscuitLevel: 4,
    isBot: true,
    title: 'Bậc Thầy Ngôi Sao',
    squad: [
      { id: 'hachiware', level: 6, awakening: 2 },
      { id: 'chiikawa', level: 6, awakening: 2 },
      { id: 'usagi', level: 6, awakening: 2 },
      { id: 'capybara', level: 5, awakening: 2 },
      { id: 'fox', level: 5, awakening: 1 },
    ],
  },
  {
    playerId: 'dojo-dragon',
    playerName: 'Vô Địch Thần Long',
    avatarId: 'celestial_dragon',
    rankPoints: 2200,
    pvpWins: 92,
    pvpLosses: 21,
    squadPower: 2650,
    biscuitLevel: 5,
    isBot: true,
    title: 'Quán Quân Đấu Trường',
    squad: [
      { id: 'panda_kungfu', level: 7, awakening: 3 },
      { id: 'hachiware', level: 7, awakening: 3 },
      { id: 'celestial_dragon', level: 7, awakening: 3 },
      { id: 'kitsune', level: 6, awakening: 2 },
      { id: 'chiikawa', level: 6, awakening: 2 },
    ],
  },
];

export function buildPvPActorsFromSpecs(params: {
  squad: PvPSquadUnitSpec[];
  biscuitLevel: number;
  side: 'left' | 'right';
  fairMode?: boolean;
  arenaW?: number;
  arenaH?: number;
}): PvPCombatActor[] {
  const w = params.arenaW ?? PVP_ARENA_W;
  const h = params.arenaH ?? PVP_ARENA_H;
  const specs = params.squad.slice(0, 5);
  const syn = computeSquadSynergies(specs.map((s) => s.id));
  const arenaTop = Math.round(h * 0.44);
  const usableH = h - arenaTop - 80;
  const safeCount = Math.max(1, specs.length);

  return specs.map((spec, idx) => {
    const def = getAnimalDef(spec.id);
    const effLv = params.fairMode ? 5 : Math.max(1, spec.level);
    const effAwk = params.fairMode ? 1 : Math.max(0, spec.awakening ?? 0);
    const effBiscuit = params.fairMode ? 2 : Math.max(0, params.biscuitLevel);

    const stats = computeAnimalStats(def, effLv, effBiscuit, effAwk);
    // Boost HP 2.4x for tactical, dramatic PvP duels instead of 2-second burst
    const maxHp = Math.round(stats.maxHp * 2.4 * (1 + syn.hpPct));
    const atk = Math.round(stats.atk * (1 + syn.atkPct));
    const isFrontline = def.role === 'tank' || def.range <= 120;

    const baseX =
      params.side === 'left'
        ? isFrontline
          ? w * 0.25
          : w * 0.14
        : isFrontline
          ? w * 0.75
          : w * 0.86;
    const laneStep = usableH / safeCount;
    const baseY = arenaTop + 32 + idx * laneStep + (laneStep - 24) * 0.35;

    return {
      uid: `${params.side}-${idx}-${def.id}`,
      side: params.side,
      slotIdx: idx,
      id: def.id,
      name: def.name,
      role: def.role,
      skillName: def.skillName,
      accentColor: def.accentColor,
      x: Math.round(baseX),
      y: Math.round(Math.min(h - 70, Math.max(arenaTop + 26, baseY))),
      hp: maxHp,
      maxHp,
      shield: 0,
      atk,
      defStat: stats.def + syn.defFlat,
      attackSpeed: stats.attackSpeed * (1 + syn.spdPct),
      range: stats.range,
      moveSpeed: stats.moveSpeed,
      critChance: stats.critChance + syn.critPct,
      cooldownRemaining: 1.5,
      cooldownMax: Math.max(3, Number((stats.skillCooldown * (1 - syn.cdrPct)).toFixed(1))),
      attackTimer: 0.35 + idx * 0.12,
      lungeTimer: 0,
      flashTimer: 0,
      atkBuffTimer: 0,
      atkBuffPct: 0,
      slowTimer: 0,
      slowPct: 0,
      stunTimer: 0,
      alive: true,
      awakening: effAwk,
    };
  });
}

export function initializePvPDuelState(
  leftPlayer: PvPParticipant,
  rightPlayer: PvPParticipant,
  fairMode: boolean,
  biome: BiomeTheme = 'citadel'
): PvPDuelState {
  const leftActors = buildPvPActorsFromSpecs({
    squad: leftPlayer.squad,
    biscuitLevel: leftPlayer.biscuitLevel,
    side: 'left',
    fairMode,
  });
  const rightActors = buildPvPActorsFromSpecs({
    squad: rightPlayer.squad,
    biscuitLevel: rightPlayer.biscuitLevel,
    side: 'right',
    fairMode,
  });

  return {
    timeElapsed: 0,
    timeLimit: PVP_DUEL_TIME_LIMIT_SEC,
    biome,
    actors: [...leftActors, ...rightActors],
    projectiles: [],
    events: [
      {
        id: `start-${Date.now()}`,
        kind: 'skill',
        side: 'left',
        x: PVP_ARENA_W / 2,
        y: PVP_ARENA_H * 0.45,
        text: `${leftPlayer.name} VS ${rightPlayer.name} — SOLO 1V1!`,
        color: '#fde047',
        timestamp: Date.now(),
      },
    ],
    leftSpellRallyCd: 0,
    leftSpellMeteorCd: 0,
    rightSpellRallyCd: 0,
    rightSpellMeteorCd: 0,
    winnerSide: null,
  };
}

function pushDuelEvent(
  state: PvPDuelState,
  event: Omit<PvPCombatEvent, 'id' | 'timestamp'>
) {
  state.events.push({
    ...event,
    id: `ev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: Date.now(),
  });
  if (state.events.length > 18) {
    state.events.splice(0, state.events.length - 18);
  }
}

function applyPvPDamage(
  state: PvPDuelState,
  target: PvPCombatActor,
  rawDamage: number,
  isCrit: boolean
) {
  if (!target.alive) return;
  let rem = Math.max(1, Math.round(rawDamage));
  if (target.shield > 0) {
    const abs = Math.min(target.shield, rem);
    target.shield -= abs;
    rem -= abs;
  }
  if (rem > 0) {
    target.hp = Math.max(0, target.hp - rem);
    target.flashTimer = 0.12;
  }
  pushDuelEvent(state, {
    kind: 'hit',
    side: target.side,
    x: target.x,
    y: target.y - 24,
    text: rem > 0 ? `-${rem}${isCrit ? '!' : ''}` : 'CHẮN!',
    color: rem > 0 ? (isCrit ? '#fde047' : '#f87171') : '#7dd3fc',
  });
  if (target.hp <= 0) {
    target.hp = 0;
    target.alive = false;
    pushDuelEvent(state, {
      kind: 'ko',
      side: target.side,
      x: target.x,
      y: target.y - 36,
      text: `${target.name} GỤC!`,
      color: '#fb7185',
    });
  }
}

export function castPvPDuelSkill(
  state: PvPDuelState,
  side: 'left' | 'right',
  slotIdx: number
): boolean {
  if (state.winnerSide) return false;
  const caster = state.actors.find(
    (a) => a.side === side && a.slotIdx === slotIdx && a.alive
  );
  if (!caster || caster.cooldownRemaining > 0 || caster.stunTimer > 0) return false;

  caster.cooldownRemaining = caster.cooldownMax;
  caster.lungeTimer = 0.2;

  const allies = state.actors.filter((a) => a.side === side && a.alive);
  const enemies = state.actors.filter((a) => a.side !== side && a.alive);
  if (enemies.length === 0) return true;

  enemies.sort((a, b) => Math.hypot(a.x - caster.x, a.y - caster.y) - Math.hypot(b.x - caster.x, b.y - caster.y));
  const primary = enemies[0];
  const powerAtk = caster.atk * (1 + caster.atkBuffPct);

  pushDuelEvent(state, {
    kind: 'skill',
    side,
    x: caster.x,
    y: caster.y - 38,
    text: `${caster.skillName}!`,
    color: caster.accentColor,
  });

  if (caster.role === 'healer') {
    const healAmt = Math.round(caster.maxHp * 0.24 + powerAtk * 1.45);
    for (const al of allies) {
      al.hp = Math.min(al.maxHp, al.hp + healAmt);
      al.atkBuffTimer = Math.max(al.atkBuffTimer, 5);
      al.atkBuffPct = Math.max(al.atkBuffPct, 0.18);
    }
    pushDuelEvent(state, {
      kind: 'heal',
      side,
      x: caster.x,
      y: caster.y - 20,
      text: `+${healAmt} HP Đội!`,
      color: '#4ade80',
    });
  } else if (caster.role === 'tank') {
    const shAmt = Math.round(caster.maxHp * 0.26);
    for (const al of allies) {
      al.shield += shAmt;
    }
    const { damage, isCrit } = calculateDamage({
      rawAtk: powerAtk * 1.8,
      targetDef: primary.defStat,
      critChance: caster.critChance,
      isCritRoll: Math.random(),
    });
    primary.stunTimer = Math.max(primary.stunTimer, 1.3);
    applyPvPDamage(state, primary, damage, isCrit);
  } else if (caster.role === 'support') {
    for (const al of allies) {
      al.atkBuffTimer = Math.max(al.atkBuffTimer, 5.5);
      al.atkBuffPct = Math.max(al.atkBuffPct, 0.26);
      al.shield += Math.round(caster.maxHp * 0.12);
    }
    enemies.slice(0, 2).forEach((en) => {
      en.slowTimer = Math.max(en.slowTimer, 2.5);
      en.slowPct = Math.max(en.slowPct, 0.25);
      const { damage, isCrit } = calculateDamage({
        rawAtk: powerAtk * 1.65,
        targetDef: en.defStat,
        critChance: caster.critChance,
        isCritRoll: Math.random(),
      });
      applyPvPDamage(state, en, damage, isCrit);
    });
  } else {
    // DPS burst (up to 3 enemies)
    enemies.slice(0, 3).forEach((en, idx) => {
      const { damage, isCrit } = calculateDamage({
        rawAtk: powerAtk * (idx === 0 ? 2.45 : 1.55),
        targetDef: en.defStat,
        critChance: caster.critChance + 0.15,
        isCritRoll: Math.random(),
      });
      applyPvPDamage(state, en, damage, isCrit);
    });
  }

  return true;
}

export function castPvPDuelSpell(
  state: PvPDuelState,
  side: 'left' | 'right',
  spell: 'rally' | 'meteor'
): boolean {
  if (state.winnerSide) return false;
  if (spell === 'rally') {
    const cd = side === 'left' ? state.leftSpellRallyCd : state.rightSpellRallyCd;
    if (cd > 0) return false;
    if (side === 'left') state.leftSpellRallyCd = 16;
    else state.rightSpellRallyCd = 16;

    const allies = state.actors.filter((a) => a.side === side && a.alive);
    for (const al of allies) {
      al.hp = Math.min(al.maxHp, al.hp + Math.round(al.maxHp * 0.18));
      al.shield += Math.round(al.maxHp * 0.12);
      al.atkBuffTimer = Math.max(al.atkBuffTimer, 6);
      al.atkBuffPct = Math.max(al.atkBuffPct, 0.25);
    }
    pushDuelEvent(state, {
      kind: 'heal',
      side,
      x: side === 'left' ? PVP_ARENA_W * 0.25 : PVP_ARENA_W * 0.75,
      y: PVP_ARENA_H * 0.55,
      text: 'CỔ VŨ! +HP & +25% Công!',
      color: '#34d399',
    });
    return true;
  }

  const cd = side === 'left' ? state.leftSpellMeteorCd : state.rightSpellMeteorCd;
  if (cd > 0) return false;
  if (side === 'left') state.leftSpellMeteorCd = 20;
  else state.rightSpellMeteorCd = 20;

  const enemies = state.actors.filter((a) => a.side !== side && a.alive);
  for (const en of enemies) {
    applyPvPDamage(state, en, Math.round(en.maxHp * 0.18 + 90), true);
  }
  pushDuelEvent(state, {
    kind: 'skill',
    side,
    x: side === 'left' ? PVP_ARENA_W * 0.72 : PVP_ARENA_W * 0.28,
    y: PVP_ARENA_H * 0.55,
    text: 'SAO BĂNG CHI VIỆN!',
    color: '#fb923c',
  });
  return true;
}

export function stepPvPDuelSimulation(
  state: PvPDuelState,
  dt: number,
  rng: () => number = Math.random
): void {
  if (state.winnerSide) return;

  state.timeElapsed = Number((state.timeElapsed + dt).toFixed(2));
  state.leftSpellRallyCd = Math.max(0, Number((state.leftSpellRallyCd - dt).toFixed(2)));
  state.leftSpellMeteorCd = Math.max(0, Number((state.leftSpellMeteorCd - dt).toFixed(2)));
  state.rightSpellRallyCd = Math.max(0, Number((state.rightSpellRallyCd - dt).toFixed(2)));
  state.rightSpellMeteorCd = Math.max(0, Number((state.rightSpellMeteorCd - dt).toFixed(2)));

  const arenaTop = Math.round(PVP_ARENA_H * 0.44) + 18;
  const arenaBot = PVP_ARENA_H - 64;

  for (const a of state.actors) {
    if (!a.alive) continue;
    a.cooldownRemaining = Math.max(0, Number((a.cooldownRemaining - dt).toFixed(2)));
    a.lungeTimer = Math.max(0, a.lungeTimer - dt);
    a.flashTimer = Math.max(0, a.flashTimer - dt);
    a.atkBuffTimer = Math.max(0, a.atkBuffTimer - dt);
    if (a.atkBuffTimer === 0) a.atkBuffPct = 0;
    a.slowTimer = Math.max(0, a.slowTimer - dt);
    if (a.slowTimer === 0) a.slowPct = 0;
    a.stunTimer = Math.max(0, a.stunTimer - dt);
    if (a.stunTimer > 0) continue;

    const foes = state.actors.filter((f) => f.side !== a.side && f.alive);
    if (foes.length === 0) continue;

    let target = foes[0];
    let minDist = Math.hypot(target.x - a.x, target.y - a.y);
    for (let i = 1; i < foes.length; i++) {
      const d = Math.hypot(foes[i].x - a.x, foes[i].y - a.y);
      if (d < minDist) {
        minDist = d;
        target = foes[i];
      }
    }

    const slowScale = 1 - a.slowPct;
    if (minDist > a.range) {
      const nx = (target.x - a.x) / minDist;
      const ny = (target.y - a.y) / minDist;
      a.x = Math.max(48, Math.min(PVP_ARENA_W - 48, a.x + nx * a.moveSpeed * slowScale * dt));
      a.y = Math.max(arenaTop, Math.min(arenaBot, a.y + ny * a.moveSpeed * slowScale * dt));
    } else {
      a.attackTimer -= dt * slowScale;
      if (a.attackTimer <= 0) {
        a.attackTimer = 1 / Math.max(0.3, a.attackSpeed);
        a.lungeTimer = 0.16;
        const { damage, isCrit } = calculateDamage({
          rawAtk: a.atk * (1 + a.atkBuffPct),
          targetDef: target.defStat,
          critChance: a.critChance,
          isCritRoll: rng(),
        });

        if (a.range > 120) {
          const ang = Math.atan2(target.y - a.y, target.x - a.x);
          state.projectiles.push({
            id: `p-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            side: a.side,
            kind: a.id === 'bunny' || a.id === 'duck' ? 'arrow' : 'orb',
            x: a.x,
            y: a.y - 8,
            vx: Math.cos(ang) * 440,
            vy: Math.sin(ang) * 440,
            color: a.accentColor,
            damage,
            isCrit,
            life: 1.5,
          });
        } else {
          applyPvPDamage(state, target, damage, isCrit);
        }
      }
    }
  }

  // Update projectiles
  for (const p of state.projectiles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
    if (p.life <= 0) continue;

    const hit = state.actors.find(
      (f) => f.side !== p.side && f.alive && Math.hypot(f.x - p.x, f.y - p.y) < 30
    );
    if (hit) {
      p.life = 0;
      applyPvPDamage(state, hit, p.damage, p.isCrit);
    }
  }
  state.projectiles = state.projectiles.filter((p) => p.life > 0);

  // Check victory conditions
  const leftAlive = state.actors.filter((a) => a.side === 'left' && a.alive);
  const rightAlive = state.actors.filter((a) => a.side === 'right' && a.alive);

  if (leftAlive.length === 0 && rightAlive.length === 0) {
    state.winnerSide = 'draw';
  } else if (rightAlive.length === 0) {
    state.winnerSide = 'left';
  } else if (leftAlive.length === 0) {
    state.winnerSide = 'right';
  } else if (state.timeElapsed >= state.timeLimit) {
    const leftHp = leftAlive.reduce((s, a) => s + a.hp, 0);
    const rightHp = rightAlive.reduce((s, a) => s + a.hp, 0);
    state.winnerSide = leftHp > rightHp ? 'left' : rightHp > leftHp ? 'right' : 'draw';
  }
}
