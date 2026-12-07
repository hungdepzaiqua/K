import type { OwnedPokemon, PokemonSpecies, SkillDef } from './types.ts';
import { getSpecies, POKEMON_SPECIES, QUESTS, SHOP_ITEMS, STAGES } from './pokemonData.ts';
import type { ElementType, ItemId, PlayerSave, Rarity } from './types.ts';

export function getCoopSlotQuota(
  playerCount: number,
  isHost: boolean,
  _memberIndex = 0
): number {
  const clamped = Math.max(1, Math.min(4, Math.floor(playerCount)));
  if (clamped === 1) return 4;
  if (clamped === 2) return 2; // Host 2, Friend 2
  if (clamped === 3) return isHost ? 2 : 1; // Host 2, Friend1 1, Friend2 1
  return 1; // 4 players -> 1 each
}

export function buildCoopRoster<T extends { playerId: string; name: string; isHost: boolean; squad: OwnedPokemon[] }>(
  members: T[]
): { ownerId: string; ownerName: string; pokemon: OwnedPokemon }[] {
  const activeMembers = members.slice(0, 4);
  const count = activeMembers.length;
  const result: { ownerId: string; ownerName: string; pokemon: OwnedPokemon }[] = [];
  activeMembers.forEach((member, idx) => {
    const quota = getCoopSlotQuota(count, member.isHost, idx);
    const chosen = member.squad.slice(0, quota);
    for (const poke of chosen) {
      result.push({
        ownerId: member.playerId,
        ownerName: member.name,
        pokemon: poke,
      });
    }
  });
  return result;
}

export function computePokemonStats(
  species: PokemonSpecies,
  level: number,
  awakening = 0,
  isShiny = false
): { maxHp: number; atk: number; def: number; spd: number } {
  const lvlMult = 1 + (level - 1) * 0.14;
  const awakeMult = 1 + awakening * 0.1;
  const shinyMult = isShiny ? 1.15 : 1.0;
  return {
    maxHp: Math.round(species.baseHp * lvlMult * awakeMult * shinyMult),
    atk: Math.round(species.baseAtk * lvlMult * awakeMult * shinyMult),
    def: Math.round(species.baseDef * lvlMult * awakeMult * shinyMult),
    spd: Math.round(species.baseSpd * (1 + (level - 1) * 0.05) * (1 + awakening * 0.04) * (isShiny ? 1.08 : 1)),
  };
}

export function createOwnedPokemon(
  speciesId: string,
  level = 1,
  awakening = 0,
  uid?: string,
  isShiny = false
): OwnedPokemon {
  const species = getSpecies(speciesId);
  const stats = computePokemonStats(species, level, awakening, isShiny);
  return {
    uid: uid ?? `pk-${speciesId}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    speciesId: species.id,
    level,
    exp: 0,
    hp: stats.maxHp,
    maxHp: stats.maxHp,
    atk: stats.atk,
    def: stats.def,
    spd: stats.spd,
    awakening,
    isShiny,
  };
}

export function createInitialSave(playerName = 'Huấn Luyện Viên'): PlayerSave {
  return {
    playerId: `tr-${Math.random().toString(36).slice(2, 9)}`,
    playerName,
    starterChosen: false,
    gold: 600,
    tickets: 3,
    pityCount: 0,
    collection: [],
    partyUids: [],
    bag: {
      potion: 4,
      hyper_potion: 1,
      revive_stone: 2,
      max_revive: 0,
      pokeball: 8,
      greatball: 2,
      ultraball: 0,
      exp_candy: 2,
    },
    stats: {
      wildKills: 0,
      catches: 0,
      stagesCleared: 0,
      bossKills: 0,
      heals: 0,
      arenaWins: 0,
      gachaRolls: 0,
    },
    clearedStageIds: [],
    claimedQuestIds: [],
    dayTimeCycle: 0.25,
  };
}

export function chooseStarterPokemon(save: PlayerSave, starterId: 'pikachu' | 'charmander' | 'squirtle'): PlayerSave {
  const starter = createOwnedPokemon(starterId, 3, 0, `starter-${starterId}`);
  return {
    ...save,
    starterChosen: true,
    collection: [starter],
    partyUids: [starter.uid],
  };
}

export function getElementMultiplier(atk: ElementType, def: ElementType): number {
  const strongAgainst: Record<ElementType, ElementType[]> = {
    electric: ['water', 'dragon'],
    fire: ['grass', 'steel'],
    water: ['fire'],
    grass: ['water'],
    psychic: ['ghost', 'steel'],
    dragon: ['dragon'],
    ghost: ['psychic', 'ghost'],
    steel: ['normal', 'grass'],
    normal: [],
  };
  const weakAgainst: Record<ElementType, ElementType[]> = {
    electric: ['grass', 'electric'],
    fire: ['water', 'fire', 'dragon'],
    water: ['grass', 'water'],
    grass: ['fire', 'grass', 'steel'],
    psychic: ['psychic'],
    dragon: ['steel'],
    ghost: ['normal'],
    steel: ['fire', 'water', 'electric'],
    normal: ['steel'],
  };
  if (strongAgainst[atk]?.includes(def)) return 1.5;
  if (weakAgainst[atk]?.includes(def)) return 0.72;
  return 1.0;
}

export function calculateCatchRate(
  maxHp: number,
  currentHp: number,
  rarity: Rarity,
  ballType: 'pokeball' | 'greatball' | 'ultraball'
): number {
  const safeMax = Math.max(1, maxHp);
  const clampedHp = Math.max(0, Math.min(safeMax, currentHp));
  const missingRatio = 1 - clampedHp / safeMax; // 0 when full, 1 when 0 HP
  const baseByRarity: Record<Rarity, number> = {
    common: 26,
    rare: 18,
    epic: 11,
    legendary: 6,
  };
  const ballBonus: Record<'pokeball' | 'greatball' | 'ultraball', number> = {
    pokeball: 1.0,
    greatball: 1.6,
    ultraball: 2.4,
  };
  // Weakened HP adds up to +62% base capture boost before ball multiplier
  const rawPct = (baseByRarity[rarity] + missingRatio * 62) * ballBonus[ballType];
  return Math.max(5, Math.min(98, Math.round(rawPct)));
}

export function rollCaptureSuccess(catchRatePct: number, rng = Math.random()): boolean {
  return rng * 100 < catchRatePct;
}

export function computeSkillDamage(params: {
  attackerAtk: number;
  defenderDef: number;
  skill: SkillDef;
  attackerType: ElementType;
  defenderType: ElementType;
  isCrit?: boolean;
}): { damage: number; effectiveness: 'super' | 'weak' | 'neutral' } {
  const mult = getElementMultiplier(params.skill.type, params.defenderType);
  const stab = params.attackerType === params.skill.type ? 1.15 : 1.0;
  const armorBypass = params.skill.effect === 'armor_break' ? 0.45 : 1.0;
  const effectiveDef = params.defenderDef * armorBypass;
  const raw = Math.max(8, params.attackerAtk * params.skill.power * stab - effectiveDef * 0.42);
  const critMult = params.isCrit ? 1.45 : 1.0;
  const damage = Math.max(6, Math.round(raw * mult * critMult));
  const effectiveness = mult > 1.1 ? 'super' : mult < 0.9 ? 'weak' : 'neutral';
  return { damage, effectiveness };
}

export function useBagItemInBattle(
  party: OwnedPokemon[],
  targetIdx: number,
  itemId: ItemId
): { ok: boolean; nextParty: OwnedPokemon[]; message: string } {
  const target = party[targetIdx];
  if (!target) return { ok: false, nextParty: party, message: 'Không tìm thấy Pokémon!' };
  const species = getSpecies(target.speciesId);

  if (itemId === 'potion' || itemId === 'hyper_potion') {
    if (target.hp <= 0) {
      return {
        ok: false,
        nextParty: party,
        message: `${species.name} đã gục ngã! Hãy dùng Đá Hồi Sinh trước.`,
      };
    }
    if (target.hp >= target.maxHp) {
      return { ok: false, nextParty: party, message: `${species.name} đã đầy máu rồi!` };
    }
    const healAmt = itemId === 'hyper_potion' ? target.maxHp : Math.round(target.maxHp * 0.5);
    const nextHp = Math.min(target.maxHp, target.hp + healAmt);
    const nextParty = party.map((p, idx) => (idx === targetIdx ? { ...p, hp: nextHp } : p));
    return {
      ok: true,
      nextParty,
      message: `${species.name} hồi phục ${nextHp - target.hp} HP!`,
    };
  }

  if (itemId === 'revive_stone' || itemId === 'max_revive') {
    if (target.hp > 0) {
      return {
        ok: false,
        nextParty: party,
        message: `${species.name} vẫn còn khỏe, không cần Đá Hồi Sinh!`,
      };
    }
    const ratio = itemId === 'max_revive' ? 1.0 : 0.6;
    const revivedHp = Math.max(1, Math.round(target.maxHp * ratio));
    const nextParty = party.map((p, idx) => (idx === targetIdx ? { ...p, hp: revivedHp } : p));
    return {
      ok: true,
      nextParty,
      message: `${species.name} đã hồi sinh với ${revivedHp} HP!`,
    };
  }

  return { ok: false, nextParty: party, message: 'Vật phẩm không dùng được cho đồng đội.' };
}

export function healPartyAtNurseJoy(save: PlayerSave): PlayerSave {
  return {
    ...save,
    collection: save.collection.map((p) => ({ ...p, hp: p.maxHp })),
    stats: {
      ...save.stats,
      heals: save.stats.heals + 1,
    },
  };
}

export function buyShopItem(
  save: PlayerSave,
  itemId: ItemId,
  qty = 1
): { ok: boolean; nextSave: PlayerSave; message: string } {
  const item = SHOP_ITEMS.find((i) => i.id === itemId);
  if (!item || qty <= 0) return { ok: false, nextSave: save, message: 'Vật phẩm không hợp lệ.' };
  const cost = item.price * qty;
  if (save.gold < cost) {
    return { ok: false, nextSave: save, message: `Cần ${cost} Vàng để mua ${qty}x ${item.name}!` };
  }
  return {
    ok: true,
    nextSave: {
      ...save,
      gold: save.gold - cost,
      bag: {
        ...save.bag,
        [itemId]: (save.bag[itemId] ?? 0) + qty,
      },
    },
    message: `Đã mua ${qty}x ${item.name}!`,
  };
}

export function levelUpPokemon(
  save: PlayerSave,
  uid: string,
  useCandy = false
): { ok: boolean; nextSave: PlayerSave; message: string } {
  const target = save.collection.find((p) => p.uid === uid);
  if (!target) return { ok: false, nextSave: save, message: 'Không tìm thấy Pokémon.' };
  if (target.level >= 50) return { ok: false, nextSave: save, message: 'Đã đạt cấp tối đa!' };
  const species = getSpecies(target.speciesId);

  if (useCandy) {
    if ((save.bag.exp_candy ?? 0) <= 0) {
      return { ok: false, nextSave: save, message: 'Hết Kẹo Kinh Nghiệm!' };
    }
  } else {
    const cost = 70 + target.level * 35;
    if (save.gold < cost) {
      return { ok: false, nextSave: save, message: `Cần ${cost} Vàng để tăng cấp!` };
    }
  }

  const nextLevel = target.level + 1;
  const stats = computePokemonStats(species, nextLevel, target.awakening, Boolean(target.isShiny));
  const hpDiff = Math.max(0, stats.maxHp - target.maxHp);
  const nextGold = useCandy ? save.gold : save.gold - (70 + target.level * 35);
  const nextBag = useCandy
    ? { ...save.bag, exp_candy: Math.max(0, (save.bag.exp_candy ?? 0) - 1) }
    : save.bag;

  return {
    ok: true,
    nextSave: {
      ...save,
      gold: nextGold,
      bag: nextBag,
      collection: save.collection.map((p) =>
        p.uid === uid
          ? {
              ...p,
              level: nextLevel,
              maxHp: stats.maxHp,
              hp: p.hp > 0 ? Math.min(stats.maxHp, p.hp + hpDiff) : 0,
              atk: stats.atk,
              def: stats.def,
              spd: stats.spd,
            }
          : p
      ),
    },
    message: `${species.name} lên Cấp ${nextLevel}!`,
  };
}

export function evolvePokemon(
  save: PlayerSave,
  uid: string
): { ok: boolean; nextSave: PlayerSave; message: string } {
  const target = save.collection.find((p) => p.uid === uid);
  if (!target) return { ok: false, nextSave: save, message: 'Không tìm thấy Pokémon.' };
  const species = getSpecies(target.speciesId);
  if (!species.evolvesTo || !species.evolveLevel || !species.evolveGold) {
    return { ok: false, nextSave: save, message: `${species.name} đã đạt dạng tiến hóa cuối!` };
  }
  if (target.level < species.evolveLevel) {
    return {
      ok: false,
      nextSave: save,
      message: `Cần đạt Lv.${species.evolveLevel} để tiến hóa!`,
    };
  }
  if (save.gold < species.evolveGold) {
    return {
      ok: false,
      nextSave: save,
      message: `Cần ${species.evolveGold} Vàng để tiến hóa!`,
    };
  }
  const nextSpecies = getSpecies(species.evolvesTo);
  const stats = computePokemonStats(nextSpecies, target.level, target.awakening, Boolean(target.isShiny));
  return {
    ok: true,
    nextSave: {
      ...save,
      gold: save.gold - species.evolveGold,
      collection: save.collection.map((p) =>
        p.uid === uid
          ? {
              ...p,
              speciesId: nextSpecies.id,
              maxHp: stats.maxHp,
              hp: stats.maxHp,
              atk: stats.atk,
              def: stats.def,
              spd: stats.spd,
            }
          : p
      ),
    },
    message: `Chúc mừng! ${species.name} đã tiến hóa thành ${nextSpecies.name}!`,
  };
}

export function performGachaSummon(
  save: PlayerSave,
  count: 1 | 10,
  rng = Math.random
): {
  ok: boolean;
  nextSave: PlayerSave;
  pulls: { species: PokemonSpecies; isNew: boolean; boostedAwakening: boolean; isShiny?: boolean }[];
  message: string;
} {
  if (save.tickets < count) {
    return {
      ok: false,
      nextSave: save,
      pulls: [],
      message: `Cần ${count} Vé Gacha! Hãy làm Nhiệm Vụ hoặc săn Boss để kiếm vé.`,
    };
  }

  let nextCollection = [...save.collection];
  let nextParty = [...save.partyUids];
  let pity = save.pityCount;
  const pulls: { species: PokemonSpecies; isNew: boolean; boostedAwakening: boolean; isShiny?: boolean }[] = [];

  const commons = POKEMON_SPECIES.filter((s) => s.rarity === 'common');
  const rares = POKEMON_SPECIES.filter((s) => s.rarity === 'rare');
  const epics = POKEMON_SPECIES.filter((s) => s.rarity === 'epic');
  const legendaries = POKEMON_SPECIES.filter((s) => s.rarity === 'legendary');

  for (let i = 0; i < count; i++) {
    pity += 1;
    const roll = rng();
    let pool = commons;
    if (pity >= 10 || roll < 0.08) {
      pool = roll < 0.35 ? legendaries : epics;
      pity = 0;
    } else if (roll < 0.32) {
      pool = epics;
    } else if (roll < 0.7) {
      pool = rares;
    }

    const picked = pool[Math.floor(rng() * pool.length)] ?? POKEMON_SPECIES[0];
    const pulledShiny = rng() < 0.07;
    const existingIdx = nextCollection.findIndex((p) => p.speciesId === picked.id);

    if (existingIdx >= 0) {
      const existing = nextCollection[existingIdx];
      const nextAwake = Math.min(5, existing.awakening + 1);
      const nextShiny = Boolean(existing.isShiny || pulledShiny);
      const stats = computePokemonStats(picked, existing.level, nextAwake, nextShiny);
      nextCollection[existingIdx] = {
        ...existing,
        awakening: nextAwake,
        isShiny: nextShiny,
        maxHp: stats.maxHp,
        hp: stats.maxHp,
        atk: stats.atk,
        def: stats.def,
        spd: stats.spd,
      };
      pulls.push({
        species: picked,
        isNew: false,
        boostedAwakening: nextAwake > existing.awakening,
        isShiny: pulledShiny,
      });
    } else {
      const created = createOwnedPokemon(picked.id, 3, 0, undefined, pulledShiny);
      nextCollection.push(created);
      if (nextParty.length < 4) {
        nextParty.push(created.uid);
      }
      pulls.push({ species: picked, isNew: true, boostedAwakening: false, isShiny: pulledShiny });
    }
  }

  return {
    ok: true,
    nextSave: {
      ...save,
      tickets: save.tickets - count,
      pityCount: pity,
      collection: nextCollection,
      partyUids: nextParty,
      stats: {
        ...save.stats,
        gachaRolls: save.stats.gachaRolls + count,
      },
    },
    pulls,
    message: `Triệu hồi thành công ${count}x Pokémon!`,
  };
}

export function claimQuestReward(
  save: PlayerSave,
  questId: string
): { ok: boolean; nextSave: PlayerSave; message: string } {
  const quest = QUESTS.find((q) => q.id === questId);
  if (!quest) return { ok: false, nextSave: save, message: 'Không tìm thấy nhiệm vụ.' };
  if (save.claimedQuestIds.includes(questId)) {
    return { ok: false, nextSave: save, message: 'Đã nhận thưởng nhiệm vụ này rồi.' };
  }
  const currentVal = save.stats[quest.metric] ?? 0;
  if (currentVal < quest.target) {
    return {
      ok: false,
      nextSave: save,
      message: `Tiến độ ${currentVal}/${quest.target}, chưa thể nhận thưởng!`,
    };
  }
  return {
    ok: true,
    nextSave: {
      ...save,
      tickets: save.tickets + quest.rewardTickets,
      gold: save.gold + quest.rewardGold,
      bag: {
        ...save.bag,
        pokeball: (save.bag.pokeball ?? 0) + quest.rewardBalls,
      },
      claimedQuestIds: [...save.claimedQuestIds, questId],
    },
    message: `Nhận +${quest.rewardTickets} Vé Gacha, +${quest.rewardGold} Vàng, +${quest.rewardBalls} Poké Ball!`,
  };
}

export function grantBattleExpToParty(
  save: PlayerSave,
  expGain: number
): PlayerSave {
  const partySet = new Set(save.partyUids);
  const nextCollection = save.collection.map((p) => {
    if (!partySet.has(p.uid)) return p;
    let level = p.level;
    let exp = p.exp + expGain;
    let needed = level * 80;
    while (exp >= needed && level < 50) {
      exp -= needed;
      level += 1;
      needed = level * 80;
    }
    const sp = getSpecies(p.speciesId);
    const stats = computePokemonStats(sp, level, p.awakening, Boolean(p.isShiny));
    const hpDiff = Math.max(0, stats.maxHp - p.maxHp);
    return {
      ...p,
      level,
      exp,
      maxHp: stats.maxHp,
      hp: p.hp > 0 ? Math.min(stats.maxHp, p.hp + hpDiff) : 0,
      atk: stats.atk,
      def: stats.def,
      spd: stats.spd,
    };
  });
  return { ...save, collection: nextCollection };
}

export function getActivePartyPokemon(save: PlayerSave): OwnedPokemon[] {
  const byUid = new Map(save.collection.map((p) => [p.uid, p]));
  const party = save.partyUids.map((uid) => byUid.get(uid)).filter((p): p is OwnedPokemon => Boolean(p));
  if (party.length > 0) return party.slice(0, 4);
  return save.collection.slice(0, 4);
}

export function togglePartyMember(save: PlayerSave, uid: string): PlayerSave {
  const exists = save.partyUids.includes(uid);
  if (exists) {
    if (save.partyUids.length <= 1) return save; // always keep at least 1 active
    return { ...save, partyUids: save.partyUids.filter((id) => id !== uid) };
  }
  if (save.partyUids.length >= 4) {
    return { ...save, partyUids: [...save.partyUids.slice(1), uid] };
  }
  return { ...save, partyUids: [...save.partyUids, uid] };
}

export function getStageById(stageId: number) {
  return STAGES.find((s) => s.id === stageId) ?? STAGES[0];
}
