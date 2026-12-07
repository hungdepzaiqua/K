import {
  ANIMALS,
  type AnimalDef,
  CARD_GACHA_MULTI_COST,
  CARD_GACHA_SINGLE_COST,
  CHIIKAWA_EVENT_FIFTY_COST,
  CHIIKAWA_EVENT_PET_IDS,
  CHIIKAWA_EVENT_RATE,
  CHIIKAWA_EVENT_SINGLE_COST,
  CHIIKAWA_EVENT_TEN_COST,
  CHIIKAWA_JUNK_ITEMS,
  type DifficultyId,
  FACTIONS,
  type FactionId,
  GACHA_MULTI_COST,
  GACHA_SINGLE_COST,
  JUNK_EVENT_ITEMS,
  type JunkEventItem,
  LIMITED_EVENT_FIFTY_COST,
  LIMITED_EVENT_PET_ID,
  LIMITED_EVENT_RATE,
  LIMITED_EVENT_SINGLE_COST,
  LIMITED_EVENT_TEN_COST,
  POWER_CARDS,
  type PowerCardDef,
  RARITY_CONFIG,
  type Rarity,
  STAGES,
  STARTER_CARD_IDS,
  getAnimalDef,
  getDifficultyDef,
  getFactionDef,
  getPowerCardDef,
} from './data.ts';

export interface OwnedAnimalState {
  id: string;
  level: number;
  shards: number;
  awakening?: number;
}

export interface PlayerProgress {
  playerName: string;
  gold: number;
  ruby: number;
  startingLuckyGold: number;
  pityCounter: number;
  highestUnlockedStage: number;
  clearedStages: number[];
  owned: Record<string, OwnedAnimalState>;
  squad: string[]; // up to 5 animal IDs
  totalKills: number;
  totalGachaRolls: number;
  freeWheelSpins: number;
  claimedQuests: string[];
  clubBossKills: number;
  bestEndlessFloor: number;
  lastDailyCheckIn: string;
  dailyStreak: number;
  difficulty: DifficultyId;
  unlockedCards: string[];
  eventRolls: number;
  eventTickets: number;
  junkScrap: number;
  petBiscuitLevel: number;
  rankPoints?: number;
  pvpWins?: number;
  pvpLosses?: number;
  adminMode?: boolean;
  adminGodMode?: boolean;
  adminOneHit?: boolean;
}

export const ADMIN_OWNER_EMAIL = 'duyquitdepzai@gmail.com';

export function isOwnerAdmin(
  user: { email?: string | null; emailVerified?: boolean } | null | undefined
): boolean {
  if (!user || !user.emailVerified || !user.email) return false;
  return user.email.trim().toLowerCase() === ADMIN_OWNER_EMAIL;
}

export function stripAdminFlagsIfUnauthorized(
  progress: PlayerProgress,
  isOwner: boolean
): PlayerProgress {
  if (isOwner) return progress;
  if (!progress.adminMode && !progress.adminGodMode && !progress.adminOneHit) {
    return progress;
  }
  return {
    ...progress,
    adminMode: false,
    adminGodMode: false,
    adminOneHit: false,
  };
}

export interface ComputedUnitStats {
  maxHp: number;
  atk: number;
  def: number;
  attackSpeed: number;
  range: number;
  moveSpeed: number;
  critChance: number;
  skillCooldown: number;
}

export interface CardModifiers {
  atkPct: number;
  hpPct: number;
  defFlat: number;
  spdPct: number;
  critPct: number;
  cdrPct: number;
  skillPowerPct: number;
  lifestealPct: number;
  waveHealPct: number;
  goldPct: number;
  shieldStartPct: number;
  thornsPct: number;
  poisonHit: number;
  slowHit: number;
  bossSlayerPct: number;
  luckyCritGold: number;
  reviveCharges: number;
  chainSparkPct: number;
}

export interface GachaPullItem {
  animal: AnimalDef;
  isNew: boolean;
  shardsGained: number;
}

export interface CardGachaPullItem {
  card: PowerCardDef;
  isNew: boolean;
  bonusGold: number;
  bonusScrap: number;
}

export interface LimitedEventPullItem {
  kind: 'pet' | 'junk';
  animal?: AnimalDef;
  isNewPet?: boolean;
  shardsGained?: number;
  junk?: JunkEventItem;
}

export function createInitialProgress(rng: () => number = Math.random): PlayerProgress {
  // Balanced lucky starting pocket gold between 100 and 150
  const startingLuckyGold = 100 + Math.floor(rng() * 6) * 10;
  return {
    playerName: `Chỉ Huy #${100 + Math.floor(rng() * 899)}`,
    gold: startingLuckyGold,
    ruby: 0,
    startingLuckyGold,
    pityCounter: 0,
    highestUnlockedStage: 1,
    clearedStages: [],
    owned: {
      shiba: { id: 'shiba', level: 1, shards: 0 },
      bunny: { id: 'bunny', level: 1, shards: 0 },
    },
    squad: ['shiba', 'bunny'],
    totalKills: 0,
    totalGachaRolls: 0,
    freeWheelSpins: 1,
    claimedQuests: [],
    clubBossKills: 0,
    bestEndlessFloor: 0,
    lastDailyCheckIn: '',
    dailyStreak: 0,
    difficulty: 'normal',
    unlockedCards: [...STARTER_CARD_IDS],
    eventRolls: 0,
    eventTickets: 2,
    junkScrap: 0,
    petBiscuitLevel: 0,
    rankPoints: 1000,
    pvpWins: 0,
    pvpLosses: 0,
  };
}

export function getLevelUpGoldCost(level: number): number {
  return 45 + (level - 1) * 35;
}

export function getLevelUpShardCost(level: number): number {
  return Math.max(0, Math.floor((level - 1) / 2));
}

export const MAX_AWAKENING = 5;

export function getAwakenCost(currentAwakening: number): { shardCost: number; goldCost: number } {
  const safeAwaken = Math.max(0, Math.min(MAX_AWAKENING - 1, Math.floor(currentAwakening)));
  const table = [
    { shardCost: 2, goldCost: 80 },
    { shardCost: 4, goldCost: 140 },
    { shardCost: 6, goldCost: 220 },
    { shardCost: 9, goldCost: 320 },
    { shardCost: 12, goldCost: 450 },
  ];
  return table[safeAwaken] ?? table[0];
}

export function getAwakeningBonusMultipliers(awakening: number): {
  statMult: number;
  critBonus: number;
  cdrPct: number;
} {
  const stars = Math.max(0, Math.min(MAX_AWAKENING, Math.floor(awakening)));
  const statTable = [1, 1.1, 1.2, 1.32, 1.45, 1.65];
  const critTable = [0, 0.02, 0.04, 0.06, 0.08, 0.12];
  const cdrTable = [0, 0, 0.04, 0.06, 0.09, 0.12];
  return {
    statMult: statTable[stars] ?? 1,
    critBonus: critTable[stars] ?? 0,
    cdrPct: cdrTable[stars] ?? 0,
  };
}

export function canAwakenAnimal(
  progress: PlayerProgress,
  animalId: string
): {
  ok: boolean;
  currentStars: number;
  shardCost: number;
  goldCost: number;
  reason?: string;
} {
  const owned = progress.owned[animalId];
  if (!owned) {
    return { ok: false, currentStars: 0, shardCost: 0, goldCost: 0, reason: 'Chưa sở hữu thú cưng này.' };
  }
  const currentStars = Math.max(0, Math.min(MAX_AWAKENING, owned.awakening ?? 0));
  if (currentStars >= MAX_AWAKENING) {
    return {
      ok: false,
      currentStars,
      shardCost: 0,
      goldCost: 0,
      reason: `Đã Thức Tỉnh tối đa (${MAX_AWAKENING}★).`,
    };
  }
  const { shardCost, goldCost } = getAwakenCost(currentStars);
  if (owned.shards < shardCost) {
    return { ok: false, currentStars, shardCost, goldCost, reason: `Cần ${shardCost} Mảnh linh hồn.` };
  }
  if (progress.gold < goldCost) {
    return { ok: false, currentStars, shardCost, goldCost, reason: `Cần ${goldCost} Vàng.` };
  }
  return { ok: true, currentStars, shardCost, goldCost };
}

export function applyAwakenAnimal(progress: PlayerProgress, animalId: string): PlayerProgress {
  const check = canAwakenAnimal(progress, animalId);
  if (!check.ok) return progress;
  const owned = progress.owned[animalId];
  return {
    ...progress,
    gold: progress.gold - check.goldCost,
    owned: {
      ...progress.owned,
      [animalId]: {
        ...owned,
        shards: owned.shards - check.shardCost,
        awakening: check.currentStars + 1,
      },
    },
  };
}

export interface FactionSynergyItem {
  id: string;
  name: string;
  count: number;
  tier: 1 | 2;
  accentColor: string;
  bonusText: string;
}

export interface SquadSynergySummary {
  activeSynergies: FactionSynergyItem[];
  atkPct: number;
  hpPct: number;
  defFlat: number;
  spdPct: number;
  critPct: number;
  cdrPct: number;
  skillPowerPct: number;
  waveHealPct: number;
  goldPct: number;
}

export function computeSquadSynergies(squadIds: string[]): SquadSynergySummary {
  const counts = new Map<FactionId, number>();
  for (const id of squadIds) {
    const fId = getAnimalDef(id).factionId;
    counts.set(fId, (counts.get(fId) ?? 0) + 1);
  }

  const summary: SquadSynergySummary = {
    activeSynergies: [],
    atkPct: 0,
    hpPct: 0,
    defFlat: 0,
    spdPct: 0,
    critPct: 0,
    cdrPct: 0,
    skillPowerPct: 0,
    waveHealPct: 0,
    goldPct: 0,
  };

  for (const faction of FACTIONS) {
    const cnt = counts.get(faction.id) ?? 0;
    if (faction.id === 'celestial') {
      if (cnt >= 2) {
        summary.atkPct += 0.22;
        summary.hpPct += 0.22;
        summary.skillPowerPct += 0.2;
        summary.activeSynergies.push({
          id: faction.id,
          name: faction.name,
          count: cnt,
          tier: 2,
          accentColor: faction.accentColor,
          bonusText: '+22% Công & HP · +20% Chiêu',
        });
      } else if (cnt === 1) {
        summary.atkPct += 0.08;
        summary.skillPowerPct += 0.08;
        summary.activeSynergies.push({
          id: faction.id,
          name: faction.name,
          count: cnt,
          tier: 1,
          accentColor: faction.accentColor,
          bonusText: '+8% Công · +8% Chiêu',
        });
      }
      continue;
    }

    if (cnt < 2) continue;
    const tier: 1 | 2 = cnt >= 3 ? 2 : 1;

    switch (faction.id) {
      case 'guardian':
        summary.hpPct += tier === 2 ? 0.24 : 0.12;
        summary.defFlat += tier === 2 ? 10 : 5;
        summary.activeSynergies.push({
          id: faction.id,
          name: faction.name,
          count: cnt,
          tier,
          accentColor: faction.accentColor,
          bonusText: tier === 2 ? '+24% HP · +10 Giáp' : '+12% HP · +5 Giáp',
        });
        break;
      case 'forest':
        summary.spdPct += tier === 2 ? 0.24 : 0.12;
        summary.waveHealPct += tier === 2 ? 0.16 : 0.08;
        summary.activeSynergies.push({
          id: faction.id,
          name: faction.name,
          count: cnt,
          tier,
          accentColor: faction.accentColor,
          bonusText: tier === 2 ? '+24% Tốc · +16% Hồi Đợt' : '+12% Tốc · +8% Hồi Đợt',
        });
        break;
      case 'ocean':
        summary.skillPowerPct += tier === 2 ? 0.25 : 0.12;
        summary.critPct += tier === 2 ? 0.18 : 0.1;
        summary.activeSynergies.push({
          id: faction.id,
          name: faction.name,
          count: cnt,
          tier,
          accentColor: faction.accentColor,
          bonusText: tier === 2 ? '+25% Chiêu · +18% Chí Mạng' : '+12% Chiêu · +10% Chí Mạng',
        });
        break;
      case 'shadow_arcane':
        summary.atkPct += tier === 2 ? 0.24 : 0.12;
        summary.cdrPct = Math.min(0.45, summary.cdrPct + (tier === 2 ? 0.18 : 0.1));
        summary.activeSynergies.push({
          id: faction.id,
          name: faction.name,
          count: cnt,
          tier,
          accentColor: faction.accentColor,
          bonusText: tier === 2 ? '+24% ATK · -18% Hồi Chiêu' : '+12% ATK · -10% Hồi Chiêu',
        });
        break;
      case 'chiikawa':
        summary.hpPct += tier === 2 ? 0.3 : 0.15;
        summary.atkPct += tier === 2 ? 0.3 : 0.15;
        summary.goldPct += tier === 2 ? 0.25 : 0.1;
        summary.activeSynergies.push({
          id: faction.id,
          name: faction.name,
          count: cnt,
          tier,
          accentColor: faction.accentColor,
          bonusText: tier === 2 ? '+30% HP/ATK · +25% Vàng' : '+15% HP/ATK · +10% Vàng',
        });
        break;
    }
  }

  // Diverse Alliance bonus when fielding pets from multiple factions!
  const distinctFactions = counts.size;
  if (distinctFactions >= 4) {
    summary.atkPct += 0.15;
    summary.hpPct += 0.15;
    summary.activeSynergies.push({
      id: 'diverse',
      name: 'Liên Minh Đa Hệ',
      count: distinctFactions,
      tier: 2,
      accentColor: '#34d399',
      bonusText: '+15% ATK & +15% HP',
    });
  } else if (distinctFactions >= 2) {
    summary.atkPct += 0.08;
    summary.hpPct += 0.08;
    summary.activeSynergies.push({
      id: 'diverse',
      name: 'Hòa Hợp Đa Hệ',
      count: distinctFactions,
      tier: 1,
      accentColor: '#34d399',
      bonusText: '+8% ATK & +8% HP',
    });
  }

  return summary;
}

export function computeAnimalStats(
  def: AnimalDef,
  level: number,
  biscuitLevel = 0,
  awakening = 0
): ComputedUnitStats {
  const lvScale = 1 + (level - 1) * 0.16;
  const defScale = 1 + (level - 1) * 0.14;
  const biscuitMult = 1 + Math.max(0, biscuitLevel) * 0.03;
  const awakenBonus = getAwakeningBonusMultipliers(awakening);
  return {
    maxHp: Math.round(def.baseHp * lvScale * biscuitMult * awakenBonus.statMult),
    atk: Math.round(def.baseAtk * lvScale * biscuitMult * awakenBonus.statMult),
    def: Math.round(def.baseDef * defScale * (1 + Math.max(0, awakening) * 0.06)),
    attackSpeed: Number((def.attackSpeed * (1 + (level - 1) * 0.025 + Math.max(0, awakening) * 0.02)).toFixed(2)),
    range: def.range,
    moveSpeed: def.moveSpeed,
    critChance: Math.min(0.85, def.critChance + (level - 1) * 0.01 + awakenBonus.critBonus),
    skillCooldown: Math.max(
      3.5,
      Number((def.skillCooldown * Math.pow(0.985, level - 1) * (1 - awakenBonus.cdrPct)).toFixed(1))
    ),
  };
}

export function computeSquadPower(progress: PlayerProgress): number {
  const biscuitLv = progress.petBiscuitLevel ?? 0;
  const syn = computeSquadSynergies(progress.squad);
  const rawPower = progress.squad.reduce((sum, id) => {
    const owned = progress.owned[id];
    if (!owned) return sum;
    const stats = computeAnimalStats(getAnimalDef(id), owned.level, biscuitLv, owned.awakening ?? 0);
    return sum + stats.maxHp * 0.25 + stats.atk * 3.1 + stats.def * 2.2;
  }, 0);
  const synergyFactor = 1 + syn.atkPct * 0.45 + syn.hpPct * 0.35 + syn.spdPct * 0.25;
  return Math.round(rawPower * synergyFactor);
}

export function canLevelUpAnimal(progress: PlayerProgress, animalId: string): {
  ok: boolean;
  goldCost: number;
  shardCost: number;
  reason?: string;
} {
  const owned = progress.owned[animalId];
  if (!owned) {
    return { ok: false, goldCost: 0, shardCost: 0, reason: 'Chưa sở hữu thú cưng này.' };
  }
  if (owned.level >= 20) {
    return { ok: false, goldCost: 0, shardCost: 0, reason: 'Đã đạt cấp tối đa (Lv.20).' };
  }
  const goldCost = getLevelUpGoldCost(owned.level);
  const shardCost = getLevelUpShardCost(owned.level);
  if (progress.gold < goldCost) {
    return { ok: false, goldCost, shardCost, reason: `Cần ${goldCost} Vàng.` };
  }
  if (owned.shards < shardCost) {
    return { ok: false, goldCost, shardCost, reason: `Cần ${shardCost} Mảnh linh hồn.` };
  }
  return { ok: true, goldCost, shardCost };
}

export function applyLevelUpAnimal(progress: PlayerProgress, animalId: string): PlayerProgress {
  const check = canLevelUpAnimal(progress, animalId);
  if (!check.ok) return progress;
  const owned = progress.owned[animalId];
  return {
    ...progress,
    gold: progress.gold - check.goldCost,
    owned: {
      ...progress.owned,
      [animalId]: {
        ...owned,
        level: owned.level + 1,
        shards: owned.shards - check.shardCost,
      },
    },
  };
}

export function rollRarity(pityCounter: number, rng: () => number = Math.random): Rarity {
  // Guaranteed Epic+ at 10 pity
  if (pityCounter >= 9) {
    return rng() < 0.28 ? 'legendary' : 'epic';
  }
  const totalWeight =
    RARITY_CONFIG.common.weight +
    RARITY_CONFIG.rare.weight +
    RARITY_CONFIG.epic.weight +
    RARITY_CONFIG.legendary.weight;
  let roll = rng() * totalWeight;
  const order: Rarity[] = ['legendary', 'epic', 'rare', 'common'];
  for (const r of order) {
    roll -= RARITY_CONFIG[r].weight;
    if (roll <= 0) return r;
  }
  return 'common';
}

export function performGachaPull(
  progress: PlayerProgress,
  count: 1 | 5,
  rng: () => number = Math.random
): { nextProgress: PlayerProgress; results: GachaPullItem[]; error?: string } {
  const cost = count === 5 ? GACHA_MULTI_COST : GACHA_SINGLE_COST;
  if (progress.gold < cost) {
    return { nextProgress: progress, results: [], error: `Không đủ Vàng (cần ${cost} Vàng).` };
  }

  let nextGold = progress.gold - cost;
  let nextPity = progress.pityCounter;
  const nextOwned: Record<string, OwnedAnimalState> = { ...progress.owned };
  const nextSquad = [...progress.squad];
  const results: GachaPullItem[] = [];
  const standardAnimals = ANIMALS.filter((a) => a.rarity !== 'limited');

  for (let i = 0; i < count; i++) {
    const rarity = rollRarity(nextPity, rng);
    if (rarity === 'epic' || rarity === 'legendary') {
      nextPity = 0;
    } else {
      nextPity += 1;
    }
    const pool = standardAnimals.filter((a) => a.rarity === rarity);
    const chosen = pool[Math.floor(rng() * pool.length)] ?? standardAnimals[0];

    const existing = nextOwned[chosen.id];
    if (!existing) {
      nextOwned[chosen.id] = { id: chosen.id, level: 1, shards: 0 };
      if (nextSquad.length < 5 && !nextSquad.includes(chosen.id)) {
        nextSquad.push(chosen.id);
      }
      results.push({ animal: chosen, isNew: true, shardsGained: 0 });
    } else {
      const bonusShards = RARITY_CONFIG[chosen.rarity].shardBonus;
      nextOwned[chosen.id] = {
        ...existing,
        shards: existing.shards + bonusShards,
      };
      results.push({ animal: chosen, isNew: false, shardsGained: bonusShards });
    }
  }

  return {
    nextProgress: {
      ...progress,
      gold: nextGold,
      pityCounter: nextPity,
      owned: nextOwned,
      squad: nextSquad,
      totalGachaRolls: progress.totalGachaRolls + count,
    },
    results,
  };
}

export function buyAnimalFromShop(
  progress: PlayerProgress,
  animalId: string
): { nextProgress: PlayerProgress; error?: string } {
  const def = getAnimalDef(animalId);
  if (def.rarity === 'limited' || def.shopPrice <= 0) {
    return { nextProgress: progress, error: `${def.name} chỉ có tại Sự Kiện Giới Hạn!` };
  }
  if (progress.gold < def.shopPrice) {
    return { nextProgress: progress, error: `Cần ${def.shopPrice} Vàng để chiêu mộ ${def.name}.` };
  }
  const existing = progress.owned[animalId];
  const nextOwned = { ...progress.owned };
  const nextSquad = [...progress.squad];

  if (!existing) {
    nextOwned[animalId] = { id: animalId, level: 1, shards: 0 };
    if (nextSquad.length < 5 && !nextSquad.includes(animalId)) {
      nextSquad.push(animalId);
    }
  } else {
    const bonus = RARITY_CONFIG[def.rarity].shardBonus + 1;
    nextOwned[animalId] = { ...existing, shards: existing.shards + bonus };
  }

  return {
    nextProgress: {
      ...progress,
      gold: progress.gold - def.shopPrice,
      owned: nextOwned,
      squad: nextSquad,
    },
  };
}

export function toggleSquadMember(progress: PlayerProgress, animalId: string): PlayerProgress {
  if (!progress.owned[animalId]) return progress;
  const exists = progress.squad.includes(animalId);
  if (exists) {
    if (progress.squad.length <= 1) return progress; // Always keep at least 1 unit
    return {
      ...progress,
      squad: progress.squad.filter((id) => id !== animalId),
    };
  }
  if (progress.squad.length >= 5) return progress;
  return {
    ...progress,
    squad: [...progress.squad, animalId],
  };
}

export function aggregateCardModifiers(cards: PowerCardDef[]): CardModifiers {
  const mods: CardModifiers = {
    atkPct: 0,
    hpPct: 0,
    defFlat: 0,
    spdPct: 0,
    critPct: 0,
    cdrPct: 0,
    skillPowerPct: 0,
    lifestealPct: 0,
    waveHealPct: 0,
    goldPct: 0,
    shieldStartPct: 0,
    thornsPct: 0,
    poisonHit: 0,
    slowHit: 0,
    bossSlayerPct: 0,
    luckyCritGold: 0,
    reviveCharges: 0,
    chainSparkPct: 0,
  };

  for (const c of cards) {
    switch (c.effectType) {
      case 'atk_pct':
        mods.atkPct += c.value;
        break;
      case 'hp_pct':
        mods.hpPct += c.value;
        break;
      case 'def_flat':
        mods.defFlat += c.value;
        break;
      case 'spd_pct':
        mods.spdPct += c.value;
        break;
      case 'crit_pct':
        mods.critPct += c.value;
        break;
      case 'cdr_pct':
        mods.cdrPct = Math.min(0.6, mods.cdrPct + c.value);
        break;
      case 'skill_power_pct':
        mods.skillPowerPct += c.value;
        break;
      case 'lifesteal_pct':
        mods.lifestealPct += c.value;
        break;
      case 'wave_heal_pct':
        mods.waveHealPct += c.value;
        break;
      case 'gold_pct':
        mods.goldPct += c.value;
        break;
      case 'shield_start':
        mods.shieldStartPct += c.value;
        break;
      case 'thorns_pct':
        mods.thornsPct += c.value;
        break;
      case 'poison_hit':
        mods.poisonHit += c.value;
        break;
      case 'slow_hit':
        mods.slowHit = Math.min(0.55, mods.slowHit + c.value);
        break;
      case 'boss_slayer':
        mods.bossSlayerPct += c.value;
        break;
      case 'lucky_crit_gold':
        mods.luckyCritGold += c.value;
        break;
      case 'revive_once':
        mods.reviveCharges += c.value;
        break;
      case 'chain_spark':
        mods.chainSparkPct += c.value;
        break;
    }
  }
  return mods;
}

export function drawRandomPowerCards(
  count = 3,
  unlockedCardIds?: string[],
  rng: () => number = Math.random
): PowerCardDef[] {
  const allowedSet =
    unlockedCardIds && unlockedCardIds.length > 0 ? new Set(unlockedCardIds) : null;
  let pool = allowedSet
    ? POWER_CARDS.filter((c) => allowedSet.has(c.id))
    : [...POWER_CARDS];
  if (pool.length === 0) {
    pool = POWER_CARDS.filter((c) => STARTER_CARD_IDS.includes(c.id));
  }
  const picks: PowerCardDef[] = [];
  while (picks.length < count && pool.length > 0) {
    const weights = pool.map((c) => Math.max(1, RARITY_CONFIG[c.rarity].weight));
    const total = weights.reduce((a, b) => a + b, 0);
    let r = rng() * total;
    let chosenIdx = 0;
    for (let i = 0; i < pool.length; i++) {
      r -= weights[i];
      if (r <= 0) {
        chosenIdx = i;
        break;
      }
    }
    picks.push(pool[chosenIdx]);
    pool.splice(chosenIdx, 1);
  }
  return picks;
}

export function calculateDamage(params: {
  rawAtk: number;
  targetDef: number;
  critChance: number;
  isCritRoll: number; // 0..1
  bossMultiplier?: number;
}): { damage: number; isCrit: boolean } {
  const isCrit = params.isCritRoll < params.critChance;
  const critMult = isCrit ? 1.75 : 1;
  const mitigation = 100 / (100 + Math.max(0, params.targetDef) * 2.2);
  const raw = params.rawAtk * critMult * (params.bossMultiplier ?? 1) * mitigation;
  return {
    damage: Math.max(2, Math.round(raw)),
    isCrit,
  };
}

export function computeStageClearRewards(
  progress: PlayerProgress,
  stageId: number,
  battleGoldCollected: number,
  goldPctBonus = 0
): {
  nextProgress: PlayerProgress;
  totalGoldEarned: number;
  firstClearBonus: number;
  unlockedAnimal?: AnimalDef;
  unlockedCard?: PowerCardDef;
  ticketsEarned: number;
} {
  const stage = STAGES.find((s) => s.id === stageId) ?? STAGES[0];
  const diffDef = getDifficultyDef(progress.difficulty);
  const isFirstClear = !progress.clearedStages.includes(stageId);
  const firstClearBonus = isFirstClear
    ? Math.round(stage.firstClearBonusGold * (1 + (diffDef.rewardGoldMult - 1) * 0.5))
    : 0;
  const stageGold =
    Math.round((stage.rewardGold * diffDef.rewardGoldMult + battleGoldCollected) * (1 + goldPctBonus)) +
    firstClearBonus;

  const nextOwned = { ...progress.owned };
  const nextSquad = [...progress.squad];
  let unlockedAnimal: AnimalDef | undefined;

  if (isFirstClear && stage.unlockAnimalId && !nextOwned[stage.unlockAnimalId]) {
    unlockedAnimal = getAnimalDef(stage.unlockAnimalId);
    nextOwned[stage.unlockAnimalId] = { id: stage.unlockAnimalId, level: 1, shards: 0 };
    if (nextSquad.length < 5 && !nextSquad.includes(stage.unlockAnimalId)) {
      nextSquad.push(stage.unlockAnimalId);
    }
  } else if (isFirstClear && stage.unlockAnimalId && nextOwned[stage.unlockAnimalId]) {
    unlockedAnimal = getAnimalDef(stage.unlockAnimalId);
    nextOwned[stage.unlockAnimalId] = {
      ...nextOwned[stage.unlockAnimalId],
      shards: nextOwned[stage.unlockAnimalId].shards + 3,
    };
  }

  const nextUnlockedCards = [...(progress.unlockedCards ?? STARTER_CARD_IDS)];
  let unlockedCard: PowerCardDef | undefined;
  if (stage.unlockCardId) {
    const cardDef = getPowerCardDef(stage.unlockCardId);
    if (cardDef && !nextUnlockedCards.includes(cardDef.id)) {
      nextUnlockedCards.push(cardDef.id);
      unlockedCard = cardDef;
    }
  }

  const ticketsEarned = isFirstClear && (stageId === 5 || stageId === 10 || stageId === 12) ? 2 : 1;

  return {
    nextProgress: {
      ...progress,
      gold: progress.gold + stageGold,
      highestUnlockedStage: Math.min(STAGES.length, Math.max(progress.highestUnlockedStage, stageId + 1)),
      clearedStages: isFirstClear ? [...progress.clearedStages, stageId] : progress.clearedStages,
      owned: nextOwned,
      squad: nextSquad,
      unlockedCards: nextUnlockedCards,
      freeWheelSpins: (progress.freeWheelSpins ?? 0) + 1,
      eventTickets: (progress.eventTickets ?? 0) + ticketsEarned,
    },
    totalGoldEarned: stageGold,
    firstClearBonus,
    unlockedAnimal,
    unlockedCard,
    ticketsEarned,
  };
}

export function performCardGachaPull(
  progress: PlayerProgress,
  count: 1 | 5,
  rng: () => number = Math.random
): { nextProgress: PlayerProgress; results: CardGachaPullItem[]; error?: string } {
  const cost = count === 5 ? CARD_GACHA_MULTI_COST : CARD_GACHA_SINGLE_COST;
  if (progress.gold < cost) {
    return { nextProgress: progress, results: [], error: `Không đủ Vàng (cần ${cost} Vàng).` };
  }

  let nextGold = progress.gold - cost;
  let nextScrap = progress.junkScrap ?? 0;
  const nextUnlocked = [...(progress.unlockedCards ?? STARTER_CARD_IDS)];
  const gachaPool = POWER_CARDS.filter((c) => !c.starter);
  const results: CardGachaPullItem[] = [];

  for (let i = 0; i < count; i++) {
    // Prefer unowned cards with slightly boosted weight so players meaningfully progress
    const weights = gachaPool.map((c) => {
      const baseW = Math.max(1, RARITY_CONFIG[c.rarity].weight);
      return nextUnlocked.includes(c.id) ? baseW : baseW * 1.45;
    });
    const totalW = weights.reduce((s, w) => s + w, 0);
    let r = rng() * totalW;
    let chosenIdx = 0;
    for (let idx = 0; idx < gachaPool.length; idx++) {
      r -= weights[idx];
      if (r <= 0) {
        chosenIdx = idx;
        break;
      }
    }
    const chosen = gachaPool[chosenIdx] ?? gachaPool[0];
    if (!nextUnlocked.includes(chosen.id)) {
      nextUnlocked.push(chosen.id);
      results.push({ card: chosen, isNew: true, bonusGold: 0, bonusScrap: 0 });
    } else {
      const bonusGold = chosen.rarity === 'legendary' ? 22 : chosen.rarity === 'epic' ? 14 : 8;
      const bonusScrap = 2;
      nextGold += bonusGold;
      nextScrap += bonusScrap;
      results.push({ card: chosen, isNew: false, bonusGold, bonusScrap });
    }
  }

  return {
    nextProgress: {
      ...progress,
      gold: nextGold,
      junkScrap: nextScrap,
      unlockedCards: nextUnlocked,
    },
    results,
  };
}

export function performLimitedEventPull(
  progress: PlayerProgress,
  count: 1 | 10 | 50,
  rng: () => number = Math.random
): {
  nextProgress: PlayerProgress;
  results: LimitedEventPullItem[];
  usedTickets: boolean;
  costGold: number;
  error?: string;
} {
  const tickets = progress.eventTickets ?? 0;
  const useTickets = tickets >= count;
  const goldCost =
    count === 50
      ? LIMITED_EVENT_FIFTY_COST
      : count === 10
        ? LIMITED_EVENT_TEN_COST
        : LIMITED_EVENT_SINGLE_COST;

  if (!useTickets && progress.gold < goldCost) {
    return {
      nextProgress: progress,
      results: [],
      usedTickets: false,
      costGold: 0,
      error: `Cần ${count} Vé Sự Kiện hoặc ${goldCost} Vàng để quay x${count}!`,
    };
  }

  let nextGold = useTickets ? progress.gold : progress.gold - goldCost;
  const nextTickets = useTickets ? tickets - count : tickets;
  let nextScrap = progress.junkScrap ?? 0;
  const nextOwned = { ...progress.owned };
  const nextSquad = [...progress.squad];
  const limitedDef = getAnimalDef(LIMITED_EVENT_PET_ID);
  const results: LimitedEventPullItem[] = [];

  for (let i = 0; i < count; i++) {
    const roll = rng();
    if (roll < LIMITED_EVENT_RATE) {
      const existing = nextOwned[limitedDef.id];
      if (!existing) {
        nextOwned[limitedDef.id] = { id: limitedDef.id, level: 1, shards: 0 };
        if (nextSquad.length < 5 && !nextSquad.includes(limitedDef.id)) {
          nextSquad.push(limitedDef.id);
        }
        results.push({
          kind: 'pet',
          animal: limitedDef,
          isNewPet: true,
          shardsGained: 0,
        });
      } else {
        const shards = RARITY_CONFIG.limited.shardBonus;
        nextOwned[limitedDef.id] = { ...existing, shards: existing.shards + shards };
        results.push({
          kind: 'pet',
          animal: limitedDef,
          isNewPet: false,
          shardsGained: shards,
        });
      }
    } else {
      const junk = JUNK_EVENT_ITEMS[Math.floor(rng() * JUNK_EVENT_ITEMS.length)] ?? JUNK_EVENT_ITEMS[0];
      nextGold += junk.gold;
      nextScrap += junk.scrap;
      results.push({
        kind: 'junk',
        junk,
      });
    }
  }

  return {
    nextProgress: {
      ...progress,
      gold: nextGold,
      eventTickets: nextTickets,
      junkScrap: nextScrap,
      eventRolls: (progress.eventRolls ?? 0) + count,
      owned: nextOwned,
      squad: nextSquad,
    },
    results,
    usedTickets: useTickets,
    costGold: useTickets ? 0 : goldCost,
  };
}

export function performChiikawaEventPull(
  progress: PlayerProgress,
  count: 1 | 10 | 50,
  rng: () => number = Math.random
): {
  nextProgress: PlayerProgress;
  results: LimitedEventPullItem[];
  usedTickets: boolean;
  costGold: number;
  error?: string;
} {
  const tickets = progress.eventTickets ?? 0;
  const useTickets = tickets >= count;
  const goldCost =
    count === 50
      ? CHIIKAWA_EVENT_FIFTY_COST
      : count === 10
        ? CHIIKAWA_EVENT_TEN_COST
        : CHIIKAWA_EVENT_SINGLE_COST;

  if (!useTickets && progress.gold < goldCost) {
    return {
      nextProgress: progress,
      results: [],
      usedTickets: false,
      costGold: 0,
      error: `Cần ${count} Vé Sự Kiện hoặc ${goldCost} Vàng để quay Chiikawa x${count}!`,
    };
  }

  let nextGold = useTickets ? progress.gold : progress.gold - goldCost;
  const nextTickets = useTickets ? tickets - count : tickets;
  let nextScrap = progress.junkScrap ?? 0;
  const nextOwned = { ...progress.owned };
  const nextSquad = [...progress.squad];
  const results: LimitedEventPullItem[] = [];

  for (let i = 0; i < count; i++) {
    const roll = rng();
    if (roll < CHIIKAWA_EVENT_RATE) {
      const pickIdx = Math.min(
        CHIIKAWA_EVENT_PET_IDS.length - 1,
        Math.floor(rng() * CHIIKAWA_EVENT_PET_IDS.length)
      );
      const chiikawaDef = getAnimalDef(CHIIKAWA_EVENT_PET_IDS[pickIdx]);
      const existing = nextOwned[chiikawaDef.id];
      if (!existing) {
        nextOwned[chiikawaDef.id] = { id: chiikawaDef.id, level: 1, shards: 0 };
        if (nextSquad.length < 5 && !nextSquad.includes(chiikawaDef.id)) {
          nextSquad.push(chiikawaDef.id);
        }
        results.push({
          kind: 'pet',
          animal: chiikawaDef,
          isNewPet: true,
          shardsGained: 0,
        });
      } else {
        const shards = RARITY_CONFIG.limited.shardBonus;
        nextOwned[chiikawaDef.id] = { ...existing, shards: existing.shards + shards };
        results.push({
          kind: 'pet',
          animal: chiikawaDef,
          isNewPet: false,
          shardsGained: shards,
        });
      }
    } else {
      const junk =
        CHIIKAWA_JUNK_ITEMS[Math.floor(rng() * CHIIKAWA_JUNK_ITEMS.length)] ?? CHIIKAWA_JUNK_ITEMS[0];
      nextGold += junk.gold;
      nextScrap += junk.scrap;
      results.push({
        kind: 'junk',
        junk,
      });
    }
  }

  return {
    nextProgress: {
      ...progress,
      gold: nextGold,
      eventTickets: nextTickets,
      junkScrap: nextScrap,
      eventRolls: (progress.eventRolls ?? 0) + count,
      owned: nextOwned,
      squad: nextSquad,
    },
    results,
    usedTickets: useTickets,
    costGold: useTickets ? 0 : goldCost,
  };
}

export const MAX_BISCUIT_LEVEL = 25;

export function getBiscuitCost(currentLevel: number): { scrapCost: number; goldCost: number } {
  const safeLv = Math.max(0, currentLevel);
  return {
    scrapCost: 5 + Math.floor(safeLv / 3) * 2,
    goldCost: 25 + safeLv * 10,
  };
}

export function craftPetBiscuit(progress: PlayerProgress): {
  nextProgress: PlayerProgress;
  error?: string;
} {
  const curLv = progress.petBiscuitLevel ?? 0;
  if (curLv >= MAX_BISCUIT_LEVEL) {
    return { nextProgress: progress, error: `Lò Bánh đã đạt cấp tối đa (Lv.${MAX_BISCUIT_LEVEL})!` };
  }
  const { scrapCost, goldCost } = getBiscuitCost(curLv);
  if ((progress.junkScrap ?? 0) < scrapCost) {
    return { nextProgress: progress, error: `Cần ${scrapCost} Đồ Dỏm (hiện có ${progress.junkScrap ?? 0}).` };
  }
  if (progress.gold < goldCost) {
    return { nextProgress: progress, error: `Cần ${goldCost} Vàng để nướng bánh.` };
  }
  return {
    nextProgress: {
      ...progress,
      gold: progress.gold - goldCost,
      junkScrap: (progress.junkScrap ?? 0) - scrapCost,
      petBiscuitLevel: curLv + 1,
    },
  };
}

export function applyMiniGameReward(
  progress: PlayerProgress,
  goldEarned: number,
  ticketsEarned: number
): PlayerProgress {
  return {
    ...progress,
    gold: progress.gold + Math.max(0, Math.round(goldEarned)),
    eventTickets: (progress.eventTickets ?? 0) + Math.max(0, Math.round(ticketsEarned)),
  };
}

export const LUCKY_WHEEL_COST = 35;

export interface WheelPrize {
  id: string;
  label: string;
  kind: 'gold' | 'shards' | 'gacha_free';
  amount: number;
  color: string;
  weight: number;
}

export const LUCKY_WHEEL_PRIZES: WheelPrize[] = [
  { id: 'gold_35', label: '+35 Vàng', kind: 'gold', amount: 35, color: '#f59e0b', weight: 30 },
  { id: 'shards_2', label: '+2 Mảnh Thú', kind: 'shards', amount: 2, color: '#38bdf8', weight: 25 },
  { id: 'gold_70', label: '+70 Vàng', kind: 'gold', amount: 70, color: '#eab308', weight: 18 },
  { id: 'free_gacha', label: 'Thú Ngẫu Nhiên!', kind: 'gacha_free', amount: 1, color: '#a855f7', weight: 12 },
  { id: 'shards_4', label: '+4 Mảnh Hiếm', kind: 'shards', amount: 4, color: '#10b981', weight: 10 },
  { id: 'jackpot_150', label: 'JACKPOT +150V', kind: 'gold', amount: 150, color: '#ef4444', weight: 5 },
];

export function spinLuckyWheel(
  progress: PlayerProgress,
  rng: () => number = Math.random
): {
  nextProgress: PlayerProgress;
  prizeIndex: number;
  prize: WheelPrize;
  detailText: string;
  error?: string;
} {
  const useFree = (progress.freeWheelSpins ?? 0) > 0;
  if (!useFree && progress.gold < LUCKY_WHEEL_COST) {
    return {
      nextProgress: progress,
      prizeIndex: 0,
      prize: LUCKY_WHEEL_PRIZES[0],
      detailText: '',
      error: `Cần ${LUCKY_WHEEL_COST} Vàng hoặc 1 lượt quay miễn phí.`,
    };
  }

  const totalW = LUCKY_WHEEL_PRIZES.reduce((s, p) => s + p.weight, 0);
  let r = rng() * totalW;
  let prizeIndex = 0;
  for (let i = 0; i < LUCKY_WHEEL_PRIZES.length; i++) {
    r -= LUCKY_WHEEL_PRIZES[i].weight;
    if (r <= 0) {
      prizeIndex = i;
      break;
    }
  }
  const prize = LUCKY_WHEEL_PRIZES[prizeIndex];

  let nextGold = useFree ? progress.gold : progress.gold - LUCKY_WHEEL_COST;
  const nextFree = useFree ? progress.freeWheelSpins - 1 : progress.freeWheelSpins;
  const nextOwned = { ...progress.owned };
  const nextSquad = [...progress.squad];
  let detailText = prize.label;
  const standardPool = ANIMALS.filter((a) => a.rarity !== 'limited');

  if (prize.kind === 'gold') {
    nextGold += prize.amount;
    detailText = `Trúng ${prize.label}!`;
  } else if (prize.kind === 'shards') {
    const ownedIds = Object.keys(nextOwned);
    const pickId = ownedIds[Math.floor(rng() * ownedIds.length)] ?? 'shiba';
    nextOwned[pickId] = {
      ...nextOwned[pickId],
      shards: nextOwned[pickId].shards + prize.amount,
    };
    detailText = `+${prize.amount} Mảnh cho ${getAnimalDef(pickId).name}!`;
  } else if (prize.kind === 'gacha_free') {
    const chosen = standardPool[Math.floor(rng() * standardPool.length)] ?? standardPool[0];
    if (!nextOwned[chosen.id]) {
      nextOwned[chosen.id] = { id: chosen.id, level: 1, shards: 0 };
      if (nextSquad.length < 5) nextSquad.push(chosen.id);
      detailText = `Nhận thú mới ${chosen.name}!`;
    } else {
      nextOwned[chosen.id] = { ...nextOwned[chosen.id], shards: nextOwned[chosen.id].shards + 3 };
      detailText = `Trúng ${chosen.name} (+3 Mảnh)!`;
    }
  }

  return {
    nextProgress: {
      ...progress,
      gold: nextGold,
      freeWheelSpins: nextFree,
      owned: nextOwned,
      squad: nextSquad,
    },
    prizeIndex,
    prize,
    detailText,
  };
}

export interface FunQuestDef {
  id: string;
  title: string;
  desc: string;
  target: number;
  rewardGold: number;
  rewardRuby: number;
  rewardTickets?: number;
  metric: (p: PlayerProgress) => number;
}

export const FUN_QUESTS: FunQuestDef[] = [
  {
    id: 'q_gacha_1',
    title: 'Thử Vận May Lần Đầu',
    desc: 'Quay Gacha ít nhất 1 lần.',
    target: 1,
    rewardGold: 55,
    rewardRuby: 5,
    metric: (p) => p.totalGachaRolls,
  },
  {
    id: 'q_checkin_1',
    title: 'Chỉ Huy Chăm Chỉ',
    desc: 'Điểm danh nhận quà hàng ngày ít nhất 1 lần.',
    target: 1,
    rewardGold: 50,
    rewardRuby: 5,
    metric: (p) => p.dailyStreak ?? 0,
  },
  {
    id: 'q_stage_1',
    title: 'Giải Cứu Đồng Cỏ',
    desc: 'Vượt qua Màn 1: Đồng Cỏ Bình Minh.',
    target: 1,
    rewardGold: 70,
    rewardRuby: 8,
    metric: (p) => p.clearedStages.length,
  },
  {
    id: 'q_kills_15',
    title: 'Dọn Sạch Quái Vật',
    desc: 'Hạ gục tổng cộng 15 quái vật.',
    target: 15,
    rewardGold: 65,
    rewardRuby: 6,
    metric: (p) => p.totalKills,
  },
  {
    id: 'q_level_3',
    title: 'Huấn Luyện Chuyên Cần',
    desc: 'Nâng bất kỳ thú cưng nào lên Lv.3.',
    target: 3,
    rewardGold: 85,
    rewardRuby: 8,
    metric: (p) => Math.max(...Object.values(p.owned).map((o) => o.level), 1),
  },
  {
    id: 'q_aqua_1',
    title: 'Bạn Bè Đại Dương',
    desc: 'Sở hữu ít nhất 1 thú thủy sinh (Cá Chép, Cá Nóc, Bạch Tuộc, Cua Hoàng Đế hoặc Chim Cánh Cụt).',
    target: 1,
    rewardGold: 85,
    rewardRuby: 8,
    metric: (p) =>
      ['koi', 'puffer', 'octopus', 'king_crab', 'penguin'].some((id) => Boolean(p.owned[id])) ? 1 : 0,
  },
  {
    id: 'q_biscuit_1',
    title: 'Đầu Bếp Tiệm Bánh',
    desc: 'Tái chế Đồ Dỏm để nướng Bánh Thú Cưng lên Lv.1.',
    target: 1,
    rewardGold: 70,
    rewardRuby: 8,
    metric: (p) => p.petBiscuitLevel ?? 0,
  },
  {
    id: 'q_pets_6',
    title: 'Biệt Đội Đông Đúc',
    desc: 'Sưu tầm ít nhất 6 loài thú cưng khác nhau.',
    target: 6,
    rewardGold: 110,
    rewardRuby: 10,
    metric: (p) => Object.keys(p.owned).length,
  },
  {
    id: 'q_awaken_1',
    title: 'Thức Tỉnh Sức Mạnh',
    desc: 'Thức Tỉnh ít nhất ★1 cho bất kỳ thú cưng nào.',
    target: 1,
    rewardGold: 120,
    rewardRuby: 12,
    metric: (p) => Math.max(...Object.values(p.owned).map((o) => o.awakening ?? 0), 0),
  },
  {
    id: 'q_stage_3',
    title: 'Chinh Phục Màn 3',
    desc: 'Vượt qua Màn 3: Bờ Biển San Hô.',
    target: 1,
    rewardGold: 120,
    rewardRuby: 12,
    metric: (p) => (p.clearedStages.includes(3) ? 1 : 0),
  },
  {
    id: 'q_endless_3',
    title: 'Chinh Phục Tháp Vô Tận',
    desc: 'Leo Tháp Vô Tận đạt ít nhất Tầng 3.',
    target: 3,
    rewardGold: 90,
    rewardRuby: 10,
    metric: (p) => p.bestEndlessFloor ?? 0,
  },
  {
    id: 'q_cards_8',
    title: 'Nhà Sưu Tầm Thẻ Bài',
    desc: 'Mở khóa ít nhất 8 Thẻ Bài (từ Gacha Thẻ hoặc Vượt Màn).',
    target: 8,
    rewardGold: 95,
    rewardRuby: 10,
    metric: (p) => (p.unlockedCards ?? STARTER_CARD_IDS).length,
  },
  {
    id: 'q_event_10',
    title: 'Thợ Săn Sự Kiện Giới Hạn',
    desc: 'Quay Sự Kiện Giới Hạn (Chiikawa hoặc Thần Long) ít nhất 10 lần.',
    target: 10,
    rewardGold: 80,
    rewardRuby: 10,
    metric: (p) => p.eventRolls ?? 0,
  },
  {
    id: 'q_power_1000',
    title: 'Đội Hình Tinh Nhuệ',
    desc: 'Đạt Tổng Lực Chiến đội hình từ 1.000 trở lên.',
    target: 1000,
    rewardGold: 150,
    rewardRuby: 15,
    metric: (p) => computeSquadPower(p),
  },
  {
    id: 'q_club_boss',
    title: 'Chiến Hữu Club Co-op',
    desc: 'Đánh bại 1 Boss trong Club Co-op.',
    target: 1,
    rewardGold: 110,
    rewardRuby: 15,
    metric: (p) => p.clubBossKills ?? 0,
  },
  {
    id: 'q_stage_6',
    title: 'Anh Hùng Rừng Sâu',
    desc: 'Vượt qua Màn 6: Đỉnh Nham Thạch.',
    target: 1,
    rewardGold: 160,
    rewardRuby: 15,
    metric: (p) => (p.clearedStages.includes(6) ? 1 : 0),
  },
  {
    id: 'q_endless_8',
    title: 'Bá Chủ Tháp Vô Tận',
    desc: 'Leo Tháp Vô Tận đạt ít nhất Tầng 8.',
    target: 8,
    rewardGold: 200,
    rewardRuby: 20,
    metric: (p) => p.bestEndlessFloor ?? 0,
  },
  {
    id: 'q_stage_10',
    title: 'Chinh Phục 10 Chương',
    desc: 'Vượt qua Màn 10: Tinh Vân Hoàng Đế.',
    target: 1,
    rewardGold: 180,
    rewardRuby: 22,
    metric: (p) => (p.clearedStages.includes(10) ? 1 : 0),
  },
  {
    id: 'q_stage_12',
    title: 'Huyền Thoại 12 Chương',
    desc: 'Vượt qua Màn 12: Ngai Vàng Tối Thượng.',
    target: 1,
    rewardGold: 260,
    rewardRuby: 35,
    metric: (p) => (p.clearedStages.includes(12) ? 1 : 0),
  },
  {
    id: 'q_pvp_1',
    title: 'Chiến Binh Đấu Trường',
    desc: 'Giành chiến thắng 1 trận Đấu Rank, Đấu Thường hoặc Solo Bạn Bè.',
    target: 1,
    rewardGold: 95,
    rewardRuby: 10,
    metric: (p) => p.pvpWins ?? 0,
  },
  {
    id: 'q_pvp_3',
    title: 'Bá Chủ Đấu Trường',
    desc: 'Giành chiến thắng tổng cộng 3 trận PvP Đấu Trường.',
    target: 3,
    rewardGold: 185,
    rewardRuby: 18,
    metric: (p) => p.pvpWins ?? 0,
  },
];

export function claimQuestReward(progress: PlayerProgress, questId: string): PlayerProgress {
  const q = FUN_QUESTS.find((x) => x.id === questId);
  if (!q) return progress;
  if ((progress.claimedQuests ?? []).includes(questId)) return progress;
  if (q.metric(progress) < q.target) return progress;
  return {
    ...progress,
    gold: progress.gold + q.rewardGold,
    ruby: (progress.ruby ?? 0) + q.rewardRuby,
    claimedQuests: [...(progress.claimedQuests ?? []), questId],
  };
}

export interface RubyShopItemDef {
  id: string;
  name: string;
  desc: string;
  rubyCost: number;
  badgeText: string;
  kind: 'tickets' | 'scrap' | 'gold' | 'spins' | 'shards' | 'card';
  amount: number;
}

export const RUBY_SHOP_ITEMS: RubyShopItemDef[] = [
  {
    id: 'ruby_spins_3',
    name: '3 Lượt Quay May Mắn',
    desc: 'Nhận ngay 3 lượt quay Vòng Quay May Mắn miễn phí.',
    rubyCost: 6,
    badgeText: '+3 Lượt Quay',
    kind: 'spins',
    amount: 3,
  },
  {
    id: 'ruby_scrap_25',
    name: 'Rương Đồ Dỏm Tái Chế',
    desc: 'Nhận +25 Đồ Dỏm để nướng Bánh Thú Cưng tăng HP & ATK vĩnh viễn.',
    rubyCost: 8,
    badgeText: '+25 Đồ Dỏm',
    kind: 'scrap',
    amount: 25,
  },
  {
    id: 'ruby_tickets_5',
    name: 'Túi Vé Sự Kiện Giới Hạn',
    desc: 'Nhận +5 Vé Sự Kiện dùng để săn Chiikawa (0,3%) hoặc Thần Long (0,01%).',
    rubyCost: 10,
    badgeText: '+5 Vé Sự Kiện',
    kind: 'tickets',
    amount: 5,
  },
  {
    id: 'ruby_gold_350',
    name: 'Kho Báu Hoàng Gia',
    desc: 'Đổi Ruby lấy +350 Vàng để nâng cấp cấp độ và chiêu mộ thú.',
    rubyCost: 10,
    badgeText: '+350 Vàng',
    kind: 'gold',
    amount: 350,
  },
  {
    id: 'ruby_shards_12',
    name: 'Gói 12 Mảnh Linh Hồn',
    desc: 'Tặng +12 Mảnh nâng cấp & Thức Tỉnh ★ cho Đội Trưởng đang ra trận.',
    rubyCost: 12,
    badgeText: '+12 Mảnh Đội Trưởng',
    kind: 'shards',
    amount: 12,
  },
  {
    id: 'ruby_card_unlock',
    name: 'Rương Thẻ Bài Mới Chưa Mở',
    desc: 'Mở khóa chắc chắn 1 Thẻ Bài Chiến Thuật bạn chưa sở hữu.',
    rubyCost: 18,
    badgeText: '+1 Thẻ Mới',
    kind: 'card',
    amount: 1,
  },
];

export function buyRubyShopItem(
  progress: PlayerProgress,
  itemId: string,
  rng: () => number = Math.random
): { nextProgress: PlayerProgress; detailText: string; error?: string } {
  const item = RUBY_SHOP_ITEMS.find((x) => x.id === itemId);
  if (!item) {
    return { nextProgress: progress, detailText: '', error: 'Vật phẩm Ruby không tồn tại.' };
  }
  const currentRuby = progress.ruby ?? 0;
  if (currentRuby < item.rubyCost) {
    return {
      nextProgress: progress,
      detailText: '',
      error: `Cần ${item.rubyCost} Ruby (hiện có ${currentRuby} Ruby). Hoàn thành thêm Nhiệm Vụ để nhận Ruby!`,
    };
  }

  switch (item.kind) {
    case 'tickets':
      return {
        nextProgress: {
          ...progress,
          ruby: currentRuby - item.rubyCost,
          eventTickets: (progress.eventTickets ?? 0) + item.amount,
        },
        detailText: `Đã đổi ${item.rubyCost} Ruby lấy +${item.amount} Vé Sự Kiện!`,
      };
    case 'scrap':
      return {
        nextProgress: {
          ...progress,
          ruby: currentRuby - item.rubyCost,
          junkScrap: (progress.junkScrap ?? 0) + item.amount,
        },
        detailText: `Đã đổi ${item.rubyCost} Ruby lấy +${item.amount} Đồ Dỏm!`,
      };
    case 'gold':
      return {
        nextProgress: {
          ...progress,
          ruby: currentRuby - item.rubyCost,
          gold: progress.gold + item.amount,
        },
        detailText: `Đã đổi ${item.rubyCost} Ruby lấy +${item.amount} Vàng!`,
      };
    case 'spins':
      return {
        nextProgress: {
          ...progress,
          ruby: currentRuby - item.rubyCost,
          freeWheelSpins: (progress.freeWheelSpins ?? 0) + item.amount,
        },
        detailText: `Đã đổi ${item.rubyCost} Ruby lấy +${item.amount} lượt Quay May Mắn!`,
      };
    case 'shards': {
      const targetId =
        progress.squad.find((id) => Boolean(progress.owned[id])) ?? Object.keys(progress.owned)[0];
      if (!targetId || !progress.owned[targetId]) {
        return {
          nextProgress: progress,
          detailText: '',
          error: 'Chưa có thú cưng để nhận Mảnh!',
        };
      }
      const petName = getAnimalDef(targetId).name;
      return {
        nextProgress: {
          ...progress,
          ruby: currentRuby - item.rubyCost,
          owned: {
            ...progress.owned,
            [targetId]: {
              ...progress.owned[targetId],
              shards: (progress.owned[targetId].shards ?? 0) + item.amount,
            },
          },
        },
        detailText: `Đã đổi ${item.rubyCost} Ruby lấy +${item.amount} Mảnh cho ${petName}!`,
      };
    }
    case 'card': {
      const unlockedSet = new Set(progress.unlockedCards ?? STARTER_CARD_IDS);
      const lockedCards = POWER_CARDS.filter((c) => !unlockedSet.has(c.id));
      if (lockedCards.length === 0) {
        return {
          nextProgress: progress,
          detailText: '',
          error: 'Bạn đã mở khóa toàn bộ Thẻ Bài Chiến Thuật rồi!',
        };
      }
      const picked = lockedCards[Math.floor(rng() * lockedCards.length)] ?? lockedCards[0];
      return {
        nextProgress: {
          ...progress,
          ruby: currentRuby - item.rubyCost,
          unlockedCards: [...unlockedSet, picked.id],
        },
        detailText: `Đã đổi ${item.rubyCost} Ruby mở khóa Thẻ Bài mới: ${picked.name}!`,
      };
    }
  }
}

export interface DailyCheckInReward {
  day: number;
  gold: number;
  freeSpins: number;
  label: string;
}

export const DAILY_CHECKIN_REWARDS: DailyCheckInReward[] = [
  { day: 1, gold: 35, freeSpins: 0, label: '+35 Vàng' },
  { day: 2, gold: 50, freeSpins: 1, label: '+50V & 1 Quay' },
  { day: 3, gold: 65, freeSpins: 0, label: '+65 Vàng' },
  { day: 4, gold: 80, freeSpins: 1, label: '+80V & 1 Quay' },
  { day: 5, gold: 95, freeSpins: 0, label: '+95 Vàng' },
  { day: 6, gold: 115, freeSpins: 1, label: '+115V & 1 Quay' },
  { day: 7, gold: 160, freeSpins: 2, label: '+160V & 2 Quay' },
];

export function getLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function claimDailyCheckIn(
  progress: PlayerProgress,
  todayKey: string = getLocalDateKey()
): {
  nextProgress: PlayerProgress;
  rewardGold: number;
  rewardSpins: number;
  streak: number;
  error?: string;
} {
  if ((progress.lastDailyCheckIn ?? '') === todayKey) {
    return {
      nextProgress: progress,
      rewardGold: 0,
      rewardSpins: 0,
      streak: progress.dailyStreak ?? 0,
      error: 'Hôm nay bạn đã điểm danh rồi! Hãy quay lại vào ngày mai nhé.',
    };
  }
  const nextStreak = ((progress.dailyStreak ?? 0) % 7) + 1;
  const reward = DAILY_CHECKIN_REWARDS[nextStreak - 1] ?? DAILY_CHECKIN_REWARDS[0];
  return {
    nextProgress: {
      ...progress,
      gold: progress.gold + reward.gold,
      freeWheelSpins: (progress.freeWheelSpins ?? 0) + reward.freeSpins,
      lastDailyCheckIn: todayKey,
      dailyStreak: nextStreak,
    },
    rewardGold: reward.gold,
    rewardSpins: reward.freeSpins,
    streak: nextStreak,
  };
}

export function recordEndlessProgress(
  progress: PlayerProgress,
  floorReached: number,
  battleGoldCollected: number,
  goldPctBonus = 0,
  kills = 0
): {
  nextProgress: PlayerProgress;
  totalGoldEarned: number;
  isNewRecord: boolean;
  bonusSpinEarned: boolean;
} {
  const safeFloor = Math.max(0, Math.floor(floorReached));
  const floorBonusGold = safeFloor * 10;
  const totalGoldEarned = Math.round((floorBonusGold + battleGoldCollected) * (1 + goldPctBonus));
  const prevBest = progress.bestEndlessFloor ?? 0;
  const isNewRecord = safeFloor > prevBest;
  const bonusSpinEarned = isNewRecord && safeFloor >= 3;

  return {
    nextProgress: {
      ...progress,
      gold: progress.gold + totalGoldEarned,
      totalKills: progress.totalKills + Math.max(0, Math.floor(kills)),
      bestEndlessFloor: Math.max(prevBest, safeFloor),
      freeWheelSpins: (progress.freeWheelSpins ?? 0) + (bonusSpinEarned ? 1 : 0),
    },
    totalGoldEarned,
    isNewRecord,
    bonusSpinEarned,
  };
}

export function recordPvPOutcome(
  progress: PlayerProgress,
  params: {
    mode: 'ranked' | 'casual' | 'training' | 'friend';
    won: boolean;
    opponentRankPoints?: number;
  }
): {
  nextProgress: PlayerProgress;
  rankDelta: number;
  rewardGold: number;
  nextRankPoints: number;
  excludedByAdmin: boolean;
} {
  const currentRank = Math.max(0, Math.floor(progress.rankPoints ?? 1000));
  if (params.mode === 'training') {
    return {
      nextProgress: progress,
      rankDelta: 0,
      rewardGold: 0,
      nextRankPoints: currentRank,
      excludedByAdmin: false,
    };
  }

  const excludedByAdmin = Boolean(progress.adminMode) && params.mode === 'ranked';
  const rewardGold =
    params.mode === 'ranked'
      ? params.won
        ? 75
        : 20
      : params.mode === 'friend'
        ? params.won
          ? 55
          : 20
        : params.won
          ? 45
          : 15;

  let rankDelta = 0;
  if (params.mode === 'ranked' && !excludedByAdmin) {
    const oppRank = Math.max(0, Math.floor(params.opponentRankPoints ?? 1000));
    const diff = oppRank - currentRank;
    if (params.won) {
      rankDelta = Math.max(18, Math.min(42, Math.round(28 + diff * 0.03)));
    } else {
      rankDelta = -Math.max(10, Math.min(24, Math.round(16 - diff * 0.02)));
    }
  }

  const nextRankPoints = Math.max(0, currentRank + rankDelta);
  const winsDelta = params.won && !excludedByAdmin ? 1 : 0;
  const lossesDelta = !params.won && !excludedByAdmin ? 1 : 0;

  return {
    nextProgress: {
      ...progress,
      gold: progress.gold + rewardGold,
      rankPoints: nextRankPoints,
      pvpWins: (progress.pvpWins ?? 0) + winsDelta,
      pvpLosses: (progress.pvpLosses ?? 0) + lossesDelta,
    },
    rankDelta,
    rewardGold,
    nextRankPoints,
    excludedByAdmin,
  };
}

export function adminToggleMode(progress: PlayerProgress, enabled?: boolean): PlayerProgress {
  const nextMode = enabled !== undefined ? enabled : !progress.adminMode;
  return {
    ...progress,
    adminMode: nextMode,
    adminGodMode: nextMode ? progress.adminGodMode : false,
    adminOneHit: nextMode ? progress.adminOneHit : false,
  };
}

export function adminAddGold(progress: PlayerProgress, amount: number): PlayerProgress {
  return {
    ...progress,
    adminMode: true,
    gold: Math.max(0, Math.min(999_999_999, progress.gold + amount)),
  };
}

export function adminAddTickets(progress: PlayerProgress, amount: number): PlayerProgress {
  return {
    ...progress,
    adminMode: true,
    eventTickets: Math.max(0, Math.min(99_999, (progress.eventTickets ?? 0) + amount)),
  };
}

export function adminAddScrap(progress: PlayerProgress, amount: number): PlayerProgress {
  return {
    ...progress,
    adminMode: true,
    junkScrap: Math.max(0, Math.min(99_999, (progress.junkScrap ?? 0) + amount)),
  };
}

export function adminUnlockAllPets(progress: PlayerProgress): PlayerProgress {
  const nextOwned = { ...progress.owned };
  for (const animal of ANIMALS) {
    if (!nextOwned[animal.id]) {
      nextOwned[animal.id] = { id: animal.id, level: 1, shards: 50, awakening: 0 };
    } else {
      nextOwned[animal.id] = {
        ...nextOwned[animal.id],
        shards: (nextOwned[animal.id].shards ?? 0) + 50,
      };
    }
  }
  return {
    ...progress,
    adminMode: true,
    owned: nextOwned,
  };
}

export function adminMaxSquad(progress: PlayerProgress): PlayerProgress {
  const nextOwned = { ...progress.owned };
  for (const id of progress.squad) {
    if (nextOwned[id]) {
      nextOwned[id] = {
        ...nextOwned[id],
        level: Math.max(nextOwned[id].level, 10),
        awakening: 5,
        shards: Math.max(nextOwned[id].shards, 100),
      };
    }
  }
  return {
    ...progress,
    adminMode: true,
    owned: nextOwned,
    petBiscuitLevel: Math.max(progress.petBiscuitLevel ?? 0, 10),
  };
}

export function adminUnlockAllCards(progress: PlayerProgress): PlayerProgress {
  return {
    ...progress,
    adminMode: true,
    unlockedCards: POWER_CARDS.map((c) => c.id),
  };
}

export function adminUnlockAllStages(progress: PlayerProgress): PlayerProgress {
  return {
    ...progress,
    adminMode: true,
    highestUnlockedStage: STAGES.length,
    clearedStages: STAGES.map((s) => s.id),
  };
}

export function adminToggleGodMode(progress: PlayerProgress): PlayerProgress {
  return {
    ...progress,
    adminMode: true,
    adminGodMode: !progress.adminGodMode,
  };
}

export function adminToggleOneHit(progress: PlayerProgress): PlayerProgress {
  return {
    ...progress,
    adminMode: true,
    adminOneHit: !progress.adminOneHit,
  };
}

export interface ComboChainBonus {
  chainCount: number;
  skillMult: number;
  bonusGold: number;
  label: string;
}

export function computeComboChainBonus(chainCount: number): ComboChainBonus {
  const safeCount = Math.max(1, Math.min(8, Math.floor(chainCount)));
  if (safeCount <= 1) {
    return { chainCount: 1, skillMult: 1, bonusGold: 0, label: '' };
  }
  if (safeCount === 2) {
    return {
      chainCount: 2,
      skillMult: 1.15,
      bonusGold: 0,
      label: 'LIÊN HOÀN x2 (+15% Uy Lực)',
    };
  }
  if (safeCount === 3) {
    return {
      chainCount: 3,
      skillMult: 1.3,
      bonusGold: 2,
      label: 'LIÊN HOÀN x3 (+30% Uy Lực · +2V)',
    };
  }
  return {
    chainCount: safeCount,
    skillMult: Math.min(1.7, 1.3 + (safeCount - 3) * 0.15),
    bonusGold: 5,
    label: `SIÊU LIÊN HOÀN x${safeCount} (+${Math.round((Math.min(1.7, 1.3 + (safeCount - 3) * 0.15) - 1) * 100)}% · +5V)`,
  };
}

export interface PetRaidSkillOutcome {
  damage: number;
  healAllies: number;
  shieldAllies: number;
  teamAtkBuffDelta: number;
  armorBreakDelta: number;
  bossStaggerSec: number;
  comboGain: number;
  eventKind: 'damage' | 'heal' | 'buff' | 'debuff';
  color: string;
  label: string;
}

export function computePetRaidSkillOutcome(params: {
  animalId: string;
  role: string;
  skillName: string;
  actorName: string;
  actorPower: number;
  currentCombo: number;
  bossArmorBreakPct: number;
}): PetRaidSkillOutcome {
  const { animalId, role, skillName, actorName, actorPower, currentCombo, bossArmorBreakPct } = params;
  const comboMult = 1 + Math.min(0.85, currentCombo * 0.05);
  const armorFactor = 1 - Math.max(0.05, 0.3 * (1 - bossArmorBreakPct));
  const rawDmg = (base: number) => Math.max(25, Math.round(base * comboMult * armorFactor));

  switch (animalId) {
    case 'shiba': {
      const shieldAllies = Math.round(165 + actorPower * 0.28);
      const damage = rawDmg(105 + actorPower * 0.45);
      return {
        damage,
        healAllies: 0,
        shieldAllies,
        teamAtkBuffDelta: 0.08,
        armorBreakDelta: 0,
        bossStaggerSec: 0.6,
        comboGain: 1,
        eventKind: 'buff',
        color: '#f59e0b',
        label: `${actorName} (${skillName}) +${shieldAllies} Khiên & -${damage}!`,
      };
    }
    case 'turtle': {
      const shieldAllies = Math.round(145 + actorPower * 0.24);
      const healAllies = Math.round(70 + actorPower * 0.14);
      const damage = rawDmg(125 + actorPower * 0.5);
      return {
        damage,
        healAllies,
        shieldAllies,
        teamAtkBuffDelta: 0,
        armorBreakDelta: 0,
        bossStaggerSec: 2.2,
        comboGain: 1,
        eventKind: 'buff',
        color: '#38bdf8',
        label: `${actorName} (${skillName}) Choáng Boss +${shieldAllies} Khiên!`,
      };
    }
    case 'puffer': {
      const shieldAllies = Math.round(180 + actorPower * 0.3);
      const damage = rawDmg(135 + actorPower * 0.52);
      return {
        damage,
        healAllies: 0,
        shieldAllies,
        teamAtkBuffDelta: 0,
        armorBreakDelta: 0.06,
        bossStaggerSec: 1.0,
        comboGain: 1,
        eventKind: 'buff',
        color: '#fde047',
        label: `${actorName} (${skillName}) +${shieldAllies} Khiên & Gai -${damage}!`,
      };
    }
    case 'kungfu_panda': {
      const shieldAllies = Math.round(170 + actorPower * 0.28);
      const damage = rawDmg(155 + actorPower * 0.6);
      return {
        damage,
        healAllies: 0,
        shieldAllies,
        teamAtkBuffDelta: 0.1,
        armorBreakDelta: 0,
        bossStaggerSec: 2.4,
        comboGain: 1,
        eventKind: 'buff',
        color: '#f8fafc',
        label: `${actorName} (${skillName}) Thái Cực Choáng & -${damage}!`,
      };
    }
    case 'hachiware': {
      const shieldAllies = Math.round(175 + actorPower * 0.28);
      const damage = rawDmg(185 + actorPower * 0.68);
      return {
        damage,
        healAllies: 0,
        shieldAllies,
        teamAtkBuffDelta: 0.08,
        armorBreakDelta: 0.08,
        bossStaggerSec: 2.3,
        comboGain: 1,
        eventKind: 'buff',
        color: '#38bdf8',
        label: `${actorName} (${skillName}) Sasumata Choáng & +${shieldAllies} Khiên!`,
      };
    }
    case 'froggy': {
      const healAllies = Math.round(165 + actorPower * 0.28);
      return {
        damage: 0,
        healAllies,
        shieldAllies: Math.round(45 + actorPower * 0.08),
        teamAtkBuffDelta: 0,
        armorBreakDelta: 0,
        bossStaggerSec: 0,
        comboGain: 1,
        eventKind: 'heal',
        color: '#34d399',
        label: `${actorName} (${skillName}) +${healAllies} HP & Thanh Lọc cả Club!`,
      };
    }
    case 'koi': {
      const healAllies = Math.round(135 + actorPower * 0.24);
      const damage = rawDmg(105 + actorPower * 0.42);
      return {
        damage,
        healAllies,
        shieldAllies: 0,
        teamAtkBuffDelta: 0.12,
        armorBreakDelta: 0,
        bossStaggerSec: 0,
        comboGain: 2,
        eventKind: 'heal',
        color: '#fb923c',
        label: `${actorName} (${skillName}) +${healAllies} HP, +2 Combo & -${damage}!`,
      };
    }
    case 'capybara': {
      const healAllies = Math.round(155 + actorPower * 0.26);
      const shieldAllies = Math.round(135 + actorPower * 0.22);
      return {
        damage: 0,
        healAllies,
        shieldAllies,
        teamAtkBuffDelta: 0.15,
        armorBreakDelta: 0,
        bossStaggerSec: 1.0,
        comboGain: 1,
        eventKind: 'heal',
        color: '#fbbf24',
        label: `${actorName} (${skillName}) +${healAllies} HP, +${shieldAllies} Khiên & +15% Công!`,
      };
    }
    case 'chiikawa': {
      const healAllies = Math.round(170 + actorPower * 0.28);
      const shieldAllies = Math.round(145 + actorPower * 0.24);
      return {
        damage: 0,
        healAllies,
        shieldAllies,
        teamAtkBuffDelta: 0.14,
        armorBreakDelta: 0,
        bossStaggerSec: 0.8,
        comboGain: 2,
        eventKind: 'heal',
        color: '#f9a8d4',
        label: `${actorName} (${skillName}) Hồi ${healAllies} HP + ${shieldAllies} Khiên cả Club!`,
      };
    }
    case 'duck': {
      const damage = rawDmg(95 + actorPower * 0.4);
      return {
        damage,
        healAllies: 0,
        shieldAllies: 0,
        teamAtkBuffDelta: 0.18,
        armorBreakDelta: 0,
        bossStaggerSec: 0.8,
        comboGain: 2,
        eventKind: 'buff',
        color: '#facc15',
        label: `${actorName} (${skillName}) +18% Công toàn Club & -${damage}!`,
      };
    }
    case 'hamster': {
      const damage = rawDmg(115 + actorPower * 0.45);
      return {
        damage,
        healAllies: 0,
        shieldAllies: Math.round(60 + actorPower * 0.1),
        teamAtkBuffDelta: 0.15,
        armorBreakDelta: 0,
        bossStaggerSec: 0,
        comboGain: 3,
        eventKind: 'buff',
        color: '#f59e0b',
        label: `${actorName} (${skillName}) +3 Combo, +15% Công & -${damage}!`,
      };
    }
    case 'maneki': {
      const damage = rawDmg(135 + actorPower * 0.58);
      return {
        damage,
        healAllies: 0,
        shieldAllies: 0,
        teamAtkBuffDelta: 0.2,
        armorBreakDelta: 0.05,
        bossStaggerSec: 0,
        comboGain: 3,
        eventKind: 'buff',
        color: '#fbbf24',
        label: `${actorName} (${skillName}) +20% Công, +3 Combo & Mưa Xu -${damage}!`,
      };
    }
    case 'cat': {
      const damage = rawDmg(125 + actorPower * 0.56);
      return {
        damage,
        healAllies: 0,
        shieldAllies: 0,
        teamAtkBuffDelta: 0,
        armorBreakDelta: 0.18,
        bossStaggerSec: 0.5,
        comboGain: 1,
        eventKind: 'debuff',
        color: '#a855f7',
        label: `${actorName} (${skillName}) Phá 18% Giáp & Độc -${damage}!`,
      };
    }
    case 'octopus': {
      const damage = rawDmg(135 + actorPower * 0.6);
      return {
        damage,
        healAllies: 0,
        shieldAllies: 0,
        teamAtkBuffDelta: 0,
        armorBreakDelta: 0.22,
        bossStaggerSec: 1.5,
        comboGain: 1,
        eventKind: 'debuff',
        color: '#c084fc',
        label: `${actorName} (${skillName}) Phá 22% Giáp, Trì hoãn Boss & -${damage}!`,
      };
    }
    case 'penguin': {
      const damage = rawDmg(130 + actorPower * 0.58);
      return {
        damage,
        healAllies: 0,
        shieldAllies: 0,
        teamAtkBuffDelta: 0,
        armorBreakDelta: 0.1,
        bossStaggerSec: 2.6,
        comboGain: 1,
        eventKind: 'debuff',
        color: '#7dd3fc',
        label: `${actorName} (${skillName}) Đóng Băng Boss (-2.6s tụ lực) & -${damage}!`,
      };
    }
    case 'bunny': {
      const damage = rawDmg(165 + actorPower * 0.78);
      return {
        damage,
        healAllies: 0,
        shieldAllies: 0,
        teamAtkBuffDelta: 0,
        armorBreakDelta: 0.1,
        bossStaggerSec: 0.7,
        comboGain: 1,
        eventKind: 'damage',
        color: '#fb923c',
        label: `${actorName} (${skillName}) Mưa Tên & Phá 10% Giáp -${damage}!`,
      };
    }
    case 'redpanda': {
      const damage = rawDmg(185 + actorPower * 0.88);
      return {
        damage,
        healAllies: 0,
        shieldAllies: 0,
        teamAtkBuffDelta: 0,
        armorBreakDelta: 0.08,
        bossStaggerSec: 0,
        comboGain: 2,
        eventKind: 'damage',
        color: '#ef4444',
        label: `${actorName} (${skillName}) 3 Thiên Thạch Hỏa -${damage}!`,
      };
    }
    case 'fox': {
      const damage = rawDmg(195 + actorPower * 0.94);
      return {
        damage,
        healAllies: 0,
        shieldAllies: 0,
        teamAtkBuffDelta: 0.08,
        armorBreakDelta: 0,
        bossStaggerSec: 0,
        comboGain: 2,
        eventKind: 'damage',
        color: '#e2e8f0',
        label: `${actorName} (${skillName}) 4 Nhát Chí Mạng -${damage}!`,
      };
    }
    case 'king_crab': {
      // Armor piercing ignores half of Boss armor!
      const piercedFactor = 1 - Math.max(0.03, 0.15 * (1 - bossArmorBreakPct));
      const damage = Math.max(35, Math.round((190 + actorPower * 0.92) * comboMult * piercedFactor));
      return {
        damage,
        healAllies: 0,
        shieldAllies: 0,
        teamAtkBuffDelta: 0,
        armorBreakDelta: 0.14,
        bossStaggerSec: 1.2,
        comboGain: 1,
        eventKind: 'damage',
        color: '#f43f5e',
        label: `${actorName} (${skillName}) Xuyên Giáp -${damage}!`,
      };
    }
    case 'kitsune': {
      const piercedFactor = 1 - Math.max(0.03, 0.18 * (1 - bossArmorBreakPct));
      const damage = Math.max(40, Math.round((215 + actorPower * 0.98) * comboMult * piercedFactor));
      const healAllies = Math.round(80 + actorPower * 0.15);
      return {
        damage,
        healAllies,
        shieldAllies: 0,
        teamAtkBuffDelta: 0,
        armorBreakDelta: 0.12,
        bossStaggerSec: 0,
        comboGain: 2,
        eventKind: 'damage',
        color: '#fb7185',
        label: `${actorName} (${skillName}) Cửu Vĩ Thiên Hỏa -${damage}!`,
      };
    }
    case 'celestial_dragon': {
      const damage = rawDmg(255 + actorPower * 1.12);
      const healAllies = Math.round(135 + actorPower * 0.22);
      const shieldAllies = Math.round(145 + actorPower * 0.24);
      return {
        damage,
        healAllies,
        shieldAllies,
        teamAtkBuffDelta: 0.15,
        armorBreakDelta: 0.15,
        bossStaggerSec: 2.5,
        comboGain: 3,
        eventKind: 'damage',
        color: '#2dd4bf',
        label: `${actorName} (${skillName}) Tinh Tú Hủy Diệt -${damage} + Khiên/Hồi!`,
      };
    }
    case 'usagi': {
      const damage = rawDmg(235 + actorPower * 1.05);
      return {
        damage,
        healAllies: 0,
        shieldAllies: 0,
        teamAtkBuffDelta: 0.12,
        armorBreakDelta: 0.1,
        bossStaggerSec: 1.4,
        comboGain: 3,
        eventKind: 'damage',
        color: '#fde047',
        label: `${actorName} (${skillName}) Yaha! Pháo Nổ -${damage}!`,
      };
    }
    default: {
      if (role === 'healer') {
        const healAllies = Math.round(140 + actorPower * 0.25);
        return {
          damage: 0,
          healAllies,
          shieldAllies: 0,
          teamAtkBuffDelta: 0,
          armorBreakDelta: 0,
          bossStaggerSec: 0,
          comboGain: 1,
          eventKind: 'heal',
          color: '#4ade80',
          label: `${actorName} (${skillName}) +${healAllies} HP cả Club`,
        };
      }
      if (role === 'tank') {
        const shieldAllies = Math.round(160 + actorPower * 0.28);
        return {
          damage: 0,
          healAllies: 0,
          shieldAllies,
          teamAtkBuffDelta: 0,
          armorBreakDelta: 0,
          bossStaggerSec: 0.8,
          comboGain: 1,
          eventKind: 'buff',
          color: '#38bdf8',
          label: `${actorName} (${skillName}) +${shieldAllies} Khiên cả Club`,
        };
      }
      const damage = rawDmg(160 + actorPower * 0.85);
      return {
        damage,
        healAllies: 0,
        shieldAllies: 0,
        teamAtkBuffDelta: 0,
        armorBreakDelta: 0,
        bossStaggerSec: 0,
        comboGain: 1,
        eventKind: 'damage',
        color: '#fde047',
        label: `${actorName} (${skillName}) -${damage}!`,
      };
    }
  }
}




