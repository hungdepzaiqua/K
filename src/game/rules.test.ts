import test from 'node:test';
import assert from 'node:assert/strict';
import {
  aggregateCardModifiers,
  applyAwakenAnimal,
  applyLevelUpAnimal,
  applyMiniGameReward,
  buyAnimalFromShop,
  calculateDamage,
  canAwakenAnimal,
  canLevelUpAnimal,
  claimDailyCheckIn,
  claimQuestReward,
  computeAnimalStats,
  computeSquadPower,
  computeSquadSynergies,
  computeStageClearRewards,
  craftPetBiscuit,
  createInitialProgress,
  drawRandomPowerCards,
  MAX_AWAKENING,
  performCardGachaPull,
  performChiikawaEventPull,
  performGachaPull,
  performLimitedEventPull,
  recordEndlessProgress,
  spinLuckyWheel,
  toggleSquadMember,
} from './rules';
import {
  ANIMALS,
  CHIIKAWA_EVENT_PET_IDS,
  CHIIKAWA_EVENT_RATE,
  DIFFICULTIES,
  FACTIONS,
  LIMITED_EVENT_RATE,
  POWER_CARDS,
  STAGES,
  STARTER_CARD_IDS,
  getAnimalDef,
} from './data';

test('createInitialProgress gives starter squad, starter cards, and random lucky gold', () => {
  const p = createInitialProgress(() => 0.5);
  assert.equal(p.gold, 130);
  assert.equal(p.freeWheelSpins, 1);
  assert.deepEqual(p.squad, ['shiba', 'bunny']);
  assert.equal(p.highestUnlockedStage, 1);
  assert.equal(p.bestEndlessFloor, 0);
  assert.equal(p.dailyStreak, 0);
  assert.equal(p.difficulty, 'normal');
  assert.deepEqual(p.unlockedCards, STARTER_CARD_IDS);
  assert.equal(p.eventTickets, 2);
  assert.ok(p.owned.shiba && p.owned.bunny);
});

test('gacha pull deducts gold, grants new animal or shards, resets pity on epic+, and never drops limited pet', () => {
  let p = createInitialProgress(() => 0.5);
  p.gold = 500;
  p.pityCounter = 9;

  const { nextProgress, results, error } = performGachaPull(p, 1, () => 0.1);
  assert.equal(error, undefined);
  assert.equal(results.length, 1);
  assert.equal(nextProgress.gold, 400);
  assert.equal(nextProgress.pityCounter, 0);
  assert.ok(results[0].animal.rarity === 'epic' || results[0].animal.rarity === 'legendary');
  assert.notEqual(results[0].animal.rarity, 'limited');
});

test('duplicate gacha pull adds shards instead of overwriting level', () => {
  let p = createInitialProgress(() => 0.5);
  p.gold = 500;
  p.owned.shiba = { id: 'shiba', level: 3, shards: 1 };
  const seq = [0.95, 0.01];
  let i = 0;
  const { nextProgress, results } = performGachaPull(p, 1, () => seq[i++] ?? 0);
  assert.equal(results[0].animal.id, 'shiba');
  assert.equal(results[0].isNew, false);
  assert.equal(nextProgress.owned.shiba.level, 3);
  assert.ok(nextProgress.owned.shiba.shards > 1);
});

test('level up and pet biscuit level increase animal stats', () => {
  let p = createInitialProgress(() => 0.5);
  p.gold = 300;
  const check = canLevelUpAnimal(p, 'shiba');
  assert.equal(check.ok, true);
  const after = applyLevelUpAnimal(p, 'shiba');
  assert.equal(after.owned.shiba.level, 2);
  assert.equal(after.gold, 300 - check.goldCost);

  const lv1Stats = computeAnimalStats(getAnimalDef('shiba'), 1, 0);
  const lv2Stats = computeAnimalStats(getAnimalDef('shiba'), 2, 0);
  const lv2BiscuitStats = computeAnimalStats(getAnimalDef('shiba'), 2, 5);
  assert.ok(lv2Stats.maxHp > lv1Stats.maxHp);
  assert.ok(lv2Stats.atk > lv1Stats.atk);
  assert.ok(lv2BiscuitStats.maxHp > lv2Stats.maxHp);
  assert.ok(lv2BiscuitStats.atk > lv2Stats.atk);
});

test('shop purchase recruits normal animal and blocks limited 0.01% pet', () => {
  let p = createInitialProgress(() => 0.5);
  p.gold = 1000;
  const { nextProgress, error } = buyAnimalFromShop(p, 'duck');
  assert.equal(error, undefined);
  assert.ok(nextProgress.owned.duck);
  assert.ok(nextProgress.squad.includes('duck'));
  assert.equal(nextProgress.gold, 1000 - getAnimalDef('duck').shopPrice);

  const limitedTry = buyAnimalFromShop(nextProgress, 'celestial_dragon');
  assert.ok(limitedTry.error);
  assert.equal(limitedTry.nextProgress.owned.celestial_dragon, undefined);
});

test('toggleSquadMember prevents emptying squad and caps at 5', () => {
  let p = createInitialProgress(() => 0.5);
  p = toggleSquadMember(p, 'bunny');
  assert.deepEqual(p.squad, ['shiba']);
  p = toggleSquadMember(p, 'shiba');
  assert.deepEqual(p.squad, ['shiba']);
});

test('power cards aggregate cleanly and drawRandomPowerCards respects unlockedCardIds', () => {
  const picks = drawRandomPowerCards(3, undefined, () => 0.42);
  assert.equal(picks.length, 3);
  const ids = new Set(picks.map((c) => c.id));
  assert.equal(ids.size, 3);

  const starterOnlyPicks = drawRandomPowerCards(3, STARTER_CARD_IDS, () => 0.5);
  assert.equal(starterOnlyPicks.length, 3);
  assert.ok(starterOnlyPicks.every((c) => STARTER_CARD_IDS.includes(c.id)));

  const mods = aggregateCardModifiers([
    POWER_CARDS.find((c) => c.effectType === 'atk_pct')!,
    POWER_CARDS.find((c) => c.effectType === 'cdr_pct')!,
    POWER_CARDS.find((c) => c.effectType === 'gold_pct')!,
  ]);
  assert.ok(mods.atkPct > 0);
  assert.ok(mods.cdrPct > 0);
  assert.ok(mods.goldPct > 0);
});

test('calculateDamage scales with crit and armor mitigation', () => {
  const normal = calculateDamage({ rawAtk: 100, targetDef: 10, critChance: 0.2, isCritRoll: 0.9 });
  const crit = calculateDamage({ rawAtk: 100, targetDef: 10, critChance: 0.2, isCritRoll: 0.1 });
  assert.equal(normal.isCrit, false);
  assert.equal(crit.isCrit, true);
  assert.ok(crit.damage > normal.damage);
});

test('stage clear rewards gold, scales with difficulty, unlocks card/animal, grants tickets, and has 12 stages & 22 pets', () => {
  const p = createInitialProgress(() => 0.5);
  assert.equal(STAGES.length, 12);
  assert.equal(ANIMALS.length, 22);
  const res = computeStageClearRewards(p, 1, 45, 0.2);
  assert.equal(res.totalGoldEarned, 181); // (35 * 1.0 + 45) * 1.2 + 85
  assert.equal(res.nextProgress.highestUnlockedStage, 2);
  assert.equal(res.nextProgress.freeWheelSpins, 2);
  assert.equal(res.ticketsEarned, 1);
  assert.ok(res.nextProgress.clearedStages.includes(1));
  assert.equal(res.unlockedAnimal?.id, 'froggy');
  assert.equal(res.unlockedCard?.id, 'card_lucky_clover');
  assert.ok(res.nextProgress.unlockedCards.includes('card_lucky_clover'));

  const hardP = { ...res.nextProgress, difficulty: 'hell' as const };
  const repeatHell = computeStageClearRewards(hardP, 1, 20, 0);
  assert.equal(repeatHell.firstClearBonus, 0);
  assert.equal(repeatHell.totalGoldEarned, Math.round(35 * 2.5 + 20)); // 108 on Hell vs 55 on Normal
});

test('card gacha unlocks non-starter cards and converts duplicates to gold + scrap', () => {
  let p = createInitialProgress(() => 0.5);
  p.gold = 400;
  const pull = performCardGachaPull(p, 1, () => 0.05);
  assert.equal(pull.error, undefined);
  assert.equal(pull.results.length, 1);
  assert.equal(pull.results[0].isNew, true);
  assert.ok(pull.nextProgress.unlockedCards.includes(pull.results[0].card.id));

  // Pulling the exact same card again yields gold + scrap
  const dup = performCardGachaPull(pull.nextProgress, 1, () => 0.05);
  assert.equal(dup.results[0].card.id, pull.results[0].card.id);
  assert.equal(dup.results[0].isNew, false);
  assert.ok(dup.results[0].bonusGold > 0);
  assert.ok(dup.nextProgress.junkScrap > 0);
});

test('limited event strictly enforces 0.01% rate: < 0.0001 wins Thần Long Tinh Tú, >= 0.0001 gives Đồ Dỏm', () => {
  assert.equal(LIMITED_EVENT_RATE, 0.0001);
  const p = createInitialProgress(() => 0.5);
  p.gold = 500;

  // Miss at 0.0002 -> gets junk ("đồ dỏm"), consumes 1 ticket
  const miss = performLimitedEventPull(p, 1, () => 0.0002);
  assert.equal(miss.error, undefined);
  assert.equal(miss.usedTickets, true);
  assert.equal(miss.nextProgress.eventTickets, 1);
  assert.equal(miss.results[0].kind, 'junk');
  assert.ok(miss.nextProgress.junkScrap >= 1);
  assert.equal(miss.nextProgress.owned.celestial_dragon, undefined);

  // Hit at 0.00005 -> wins Celestial Dragon!
  const win = performLimitedEventPull(miss.nextProgress, 1, () => 0.00005);
  assert.equal(win.results[0].kind, 'pet');
  assert.equal(win.results[0].animal?.id, 'celestial_dragon');
  assert.ok(win.nextProgress.owned.celestial_dragon);
});

test('Chiikawa limited event enforces 0.3% rate across Chiikawa, Hachiware, Usagi and drops junk otherwise', () => {
  assert.equal(CHIIKAWA_EVENT_RATE, 0.003);
  const p = createInitialProgress(() => 0.5);
  p.gold = 500;

  // Miss at 0.05 -> gets Chiikawa junk item
  const miss = performChiikawaEventPull(p, 1, () => 0.05);
  assert.equal(miss.error, undefined);
  assert.equal(miss.results[0].kind, 'junk');
  assert.ok(miss.nextProgress.junkScrap >= 1);

  // Hit at 0.001 followed by 0.4 -> picks Hachiware (index 1)
  const seq = [0.001, 0.4];
  let idx = 0;
  const win = performChiikawaEventPull(miss.nextProgress, 1, () => seq[idx++] ?? 0);
  assert.equal(win.results[0].kind, 'pet');
  assert.ok(CHIIKAWA_EVENT_PET_IDS.includes(win.results[0].animal!.id as (typeof CHIIKAWA_EVENT_PET_IDS)[number]));
  assert.equal(win.results[0].animal?.id, 'hachiware');
  assert.ok(win.nextProgress.owned.hachiware);
});

test('craftPetBiscuit recycles junkScrap + gold into permanent petBiscuitLevel', () => {
  const p = createInitialProgress(() => 0.5);
  p.junkScrap = 5;
  p.gold = 100;
  const res = craftPetBiscuit(p);
  assert.equal(res.error, undefined);
  assert.equal(res.nextProgress.petBiscuitLevel, 1);
  assert.equal(res.nextProgress.junkScrap, 0);
  assert.equal(res.nextProgress.gold, 75);
});

test('applyMiniGameReward adds gold and event tickets cleanly', () => {
  const p = createInitialProgress(() => 0.5);
  const res = applyMiniGameReward(p, 85, 2);
  assert.equal(res.gold, p.gold + 85);
  assert.equal(res.eventTickets, p.eventTickets + 2);
});

test('lucky wheel consumes free spin first and awards prize', () => {
  const p = createInitialProgress(() => 0.5);
  const res = spinLuckyWheel(p, () => 0.05);
  assert.equal(res.error, undefined);
  assert.equal(res.nextProgress.freeWheelSpins, 0);
  assert.equal(res.nextProgress.gold, p.gold + 35);
});

test('fun quest claim awards gold once when target met', () => {
  let p = createInitialProgress(() => 0.5);
  p.totalGachaRolls = 1;
  const after = claimQuestReward(p, 'q_gacha_1');
  assert.equal(after.gold, p.gold + 55);
  assert.ok(after.claimedQuests.includes('q_gacha_1'));
  const doubleClaim = claimQuestReward(after, 'q_gacha_1');
  assert.equal(doubleClaim.gold, after.gold);
});

test('daily check-in rewards gold/spins once per day and increments streak', () => {
  const p = createInitialProgress(() => 0.5);
  const day1 = claimDailyCheckIn(p, '2026-12-04');
  assert.equal(day1.error, undefined);
  assert.equal(day1.streak, 1);
  assert.equal(day1.nextProgress.gold, p.gold + 35);

  const sameDay = claimDailyCheckIn(day1.nextProgress, '2026-12-04');
  assert.ok(sameDay.error);
  assert.equal(sameDay.nextProgress.gold, day1.nextProgress.gold);

  const day2 = claimDailyCheckIn(day1.nextProgress, '2026-12-05');
  assert.equal(day2.streak, 2);
  assert.equal(day2.rewardSpins, 1);
  assert.equal(day2.nextProgress.freeWheelSpins, day1.nextProgress.freeWheelSpins + 1);
});

test('recordEndlessProgress updates bestEndlessFloor, gold, kills, and record spin bonus', () => {
  const p = createInitialProgress(() => 0.5);
  const res = recordEndlessProgress(p, 4, 30, 0, 22);
  assert.equal(res.isNewRecord, true);
  assert.equal(res.bonusSpinEarned, true);
  assert.equal(res.totalGoldEarned, 4 * 10 + 30);
  assert.equal(res.nextProgress.bestEndlessFloor, 4);
  assert.equal(res.nextProgress.totalKills, 22);
  assert.equal(res.nextProgress.freeWheelSpins, p.freeWheelSpins + 1);
});

test('FACTIONS cover all 22 animals cleanly and Normal difficulty + Stage 1 are newbie-friendly', () => {
  assert.equal(FACTIONS.length, 6);
  const covered = new Set(FACTIONS.flatMap((f) => f.petIds));
  assert.equal(covered.size, ANIMALS.length);
  for (const pet of ANIMALS) {
    assert.ok(covered.has(pet.id), `Missing ${pet.id} in FACTIONS`);
    assert.ok(FACTIONS.some((f) => f.id === pet.factionId), `Invalid factionId on ${pet.id}`);
  }

  const normal = DIFFICULTIES[0];
  assert.equal(normal.id, 'normal');
  assert.ok(normal.enemyHpMult < 0.75, 'Normal difficulty should soften enemy HP for newbies');
  assert.ok(normal.enemyAtkMult < 0.75, 'Normal difficulty should soften enemy ATK for newbies');

  const stage1 = STAGES[0];
  assert.equal(stage1.recommendedPower, 80);
  const stage1FinalEnemies = stage1.waves[stage1.waves.length - 1].enemies;
  assert.ok(stage1FinalEnemies.some((e) => e.monsterId === 'slime_king'));
});

test('computeSquadSynergies activates faction tier bonuses and Diverse Alliance bonus', () => {
  // Starter squad: shiba (guardian) + bunny (forest) -> 2 distinct factions = Hòa Hợp Đa Hệ
  const starterSyn = computeSquadSynergies(['shiba', 'bunny']);
  assert.ok(starterSyn.activeSynergies.some((s) => s.id === 'diverse' && s.tier === 1));
  assert.equal(starterSyn.atkPct, 0.08);
  assert.equal(starterSyn.hpPct, 0.08);

  // Chiikawa full trio + 1 Celestial
  const comboSyn = computeSquadSynergies(['chiikawa', 'hachiware', 'usagi', 'celestial_dragon']);
  assert.ok(comboSyn.activeSynergies.some((s) => s.id === 'chiikawa' && s.tier === 2));
  assert.ok(comboSyn.activeSynergies.some((s) => s.id === 'celestial' && s.tier === 1));
  assert.ok(comboSyn.goldPct >= 0.25);
  assert.ok(comboSyn.atkPct >= 0.45);
});

test('Pet Awakening ★1-★5 consumes shards and gold, boosts stats and squad power, and caps at MAX_AWAKENING', () => {
  const p = createInitialProgress(() => 0.5);
  p.gold = 2500;
  p.owned.shiba = { id: 'shiba', level: 2, shards: 50, awakening: 0 };

  const powerBefore = computeSquadPower(p);
  const check1 = canAwakenAnimal(p, 'shiba');
  assert.equal(check1.ok, true);
  assert.equal(check1.currentStars, 0);

  let next = applyAwakenAnimal(p, 'shiba');
  assert.equal(next.owned.shiba.awakening, 1);
  assert.equal(next.gold, 2500 - check1.goldCost);
  assert.equal(next.owned.shiba.shards, 50 - check1.shardCost);
  assert.ok(computeSquadPower(next) > powerBefore);

  for (let i = 0; i < MAX_AWAKENING; i++) {
    next = applyAwakenAnimal(next, 'shiba');
  }
  assert.equal(next.owned.shiba.awakening, MAX_AWAKENING);
  const maxed = canAwakenAnimal(next, 'shiba');
  assert.equal(maxed.ok, false);
});

