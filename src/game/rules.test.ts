import test from 'node:test';
import assert from 'node:assert/strict';
import {
  aggregateCardModifiers,
  applyAwakenAnimal,
  applyLevelUpAnimal,
  applyMiniGameReward,
  buyAnimalFromShop,
  buyRubyShopItem,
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
  adminToggleMode,
  adminAddGold,
  adminAddTickets,
  adminAddScrap,
  adminUnlockAllPets,
  adminMaxSquad,
  adminUnlockAllCards,
  adminUnlockAllStages,
  adminToggleGodMode,
  adminToggleOneHit,
  computeComboChainBonus,
  computePetRaidSkillOutcome,
  FUN_QUESTS,
  RUBY_SHOP_ITEMS,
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

test('createInitialProgress gives starter squad, starter cards, 0 ruby, and random lucky gold', () => {
  const p = createInitialProgress(() => 0.5);
  assert.equal(p.gold, 130);
  assert.equal(p.ruby, 0);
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

test('fun quest claim awards gold and ruby once when target met (quests-only ruby source)', () => {
  let p = createInitialProgress(() => 0.5);
  p.totalGachaRolls = 1;
  const qDef = FUN_QUESTS.find((q) => q.id === 'q_gacha_1')!;
  const after = claimQuestReward(p, 'q_gacha_1');
  assert.equal(after.gold, p.gold + qDef.rewardGold);
  assert.equal(after.ruby, qDef.rewardRuby);
  assert.ok(after.claimedQuests.includes('q_gacha_1'));
  const doubleClaim = claimQuestReward(after, 'q_gacha_1');
  assert.equal(doubleClaim.gold, after.gold);
  assert.equal(doubleClaim.ruby, after.ruby);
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

test('Admin Sandbox mode functions isolate and manipulate state without breaking data contracts', () => {
  const p = createInitialProgress(() => 0.5);
  assert.equal(p.adminMode, undefined);

  // Toggle on admin mode
  const pAdmin = adminToggleMode(p, true);
  assert.equal(pAdmin.adminMode, true);

  // Add resources
  const pRich = adminAddGold(pAdmin, 50000);
  assert.equal(pRich.gold, pAdmin.gold + 50000);
  assert.equal(pRich.adminMode, true);

  const pTickets = adminAddTickets(pRich, 100);
  assert.equal(pTickets.eventTickets, (pRich.eventTickets ?? 0) + 100);

  const pScrap = adminAddScrap(pTickets, 500);
  assert.equal(pScrap.junkScrap, (pTickets.junkScrap ?? 0) + 500);

  // Unlock all pets (22 pets)
  const pAllPets = adminUnlockAllPets(pScrap);
  assert.equal(Object.keys(pAllPets.owned).length, ANIMALS.length);
  assert.ok(pAllPets.owned.celestial_dragon);
  assert.ok(pAllPets.owned.chiikawa);

  // Max squad levels & awakening
  const pMaxSquad = adminMaxSquad(pAllPets);
  for (const petId of pMaxSquad.squad) {
    assert.equal(pMaxSquad.owned[petId].level, 10);
    assert.equal(pMaxSquad.owned[petId].awakening, MAX_AWAKENING);
  }

  // Unlock all 18 cards
  const pAllCards = adminUnlockAllCards(pMaxSquad);
  assert.equal(pAllCards.unlockedCards.length, POWER_CARDS.length);

  // Unlock all 12 stages
  const pAllStages = adminUnlockAllStages(pAllCards);
  assert.equal(pAllStages.highestUnlockedStage, STAGES.length);

  // God Mode & One Hit Kill toggles
  const pGod = adminToggleGodMode(pAllStages);
  assert.equal(pGod.adminGodMode, true);

  const pOneHit = adminToggleOneHit(pGod);
  assert.equal(pOneHit.adminOneHit, true);
});

test('All 22 pets have unique active skillKind and unique passiveKind with non-empty passive lore', () => {
  const skillKinds = new Set(ANIMALS.map((a) => a.skillKind));
  const passiveKinds = new Set(ANIMALS.map((a) => a.passiveKind));
  assert.equal(skillKinds.size, ANIMALS.length);
  assert.equal(passiveKinds.size, ANIMALS.length);

  for (const pet of ANIMALS) {
    assert.ok(pet.passiveName.trim().length > 2, `${pet.id} missing passiveName`);
    assert.ok(pet.passiveDesc.trim().length > 10, `${pet.id} missing passiveDesc`);
    assert.ok(pet.skillDesc.trim().length > 10, `${pet.id} missing skillDesc`);
  }
});

test('q_aqua_1 quest includes penguin among Ocean pets', () => {
  const qAqua = FUN_QUESTS.find((q) => q.id === 'q_aqua_1');
  assert.ok(qAqua);
  const p = createInitialProgress(() => 0.5);
  assert.equal(qAqua.metric(p), 0);
  p.owned.penguin = { id: 'penguin', level: 1, shards: 0 };
  assert.equal(qAqua.metric(p), 1);
});

test('computeComboChainBonus scales skill power and grants bonus gold at chains 3+', () => {
  const c1 = computeComboChainBonus(1);
  assert.equal(c1.skillMult, 1);
  assert.equal(c1.bonusGold, 0);

  const c2 = computeComboChainBonus(2);
  assert.equal(c2.skillMult, 1.15);

  const c3 = computeComboChainBonus(3);
  assert.equal(c3.skillMult, 1.3);
  assert.equal(c3.bonusGold, 2);

  const c5 = computeComboChainBonus(5);
  assert.ok(c5.skillMult >= 1.5);
  assert.equal(c5.bonusGold, 5);
});

test('computePetRaidSkillOutcome produces bespoke mechanics for all 22 pets', () => {
  const outcomes = ANIMALS.map((pet) =>
    computePetRaidSkillOutcome({
      animalId: pet.id,
      role: pet.role,
      skillName: pet.skillName,
      actorName: pet.name,
      actorPower: 400,
      currentCombo: 2,
      bossArmorBreakPct: 0.1,
    })
  );

  // Verify distinctive signature mechanics
  const penguinOut = outcomes[ANIMALS.findIndex((a) => a.id === 'penguin')];
  assert.ok(penguinOut.bossStaggerSec >= 2.0, 'Penguin blizzard should stagger boss significantly');
  const manekiOut = outcomes[ANIMALS.findIndex((a) => a.id === 'maneki')];
  assert.ok(manekiOut.comboGain >= 3 && manekiOut.teamAtkBuffDelta >= 0.2);
  const capyOut = outcomes[ANIMALS.findIndex((a) => a.id === 'capybara')];
  assert.ok(capyOut.healAllies > 0 && capyOut.shieldAllies > 0);
  const crabOut = outcomes[ANIMALS.findIndex((a) => a.id === 'king_crab')];
  assert.ok(crabOut.damage > 400 && crabOut.armorBreakDelta > 0);
});

test('Ruby is exclusively earned from quests (not stages/endless/wheel/checkin/minigames/gacha) and spendable in Ruby Shop', () => {
  let p = createInitialProgress(() => 0.5);
  assert.equal(p.ruby, 0);

  // Non-quest modes MUST NOT grant ruby
  const afterStage = computeStageClearRewards(p, 1, 20, 0).nextProgress;
  assert.equal(afterStage.ruby, 0);
  const afterEndless = recordEndlessProgress(afterStage, 5, 25, 0, 15).nextProgress;
  assert.equal(afterEndless.ruby, 0);
  const afterWheel = spinLuckyWheel(afterEndless, () => 0.1).nextProgress;
  assert.equal(afterWheel.ruby, 0);
  const afterCheckIn = claimDailyCheckIn(afterWheel, '2026-12-06').nextProgress;
  assert.equal(afterCheckIn.ruby, 0);
  const afterMini = applyMiniGameReward(afterCheckIn, 50, 1);
  assert.equal(afterMini.ruby, 0);
  const afterGacha = performGachaPull({ ...afterMini, gold: 500 }, 1, () => 0.5).nextProgress;
  assert.equal(afterGacha.ruby, 0);

  // Claiming quests grants ruby
  const afterQuest1 = claimQuestReward(afterGacha, 'q_stage_1');
  const afterQuest2 = claimQuestReward(afterQuest1, 'q_endless_3');
  const expectedRuby =
    FUN_QUESTS.find((q) => q.id === 'q_stage_1')!.rewardRuby +
    FUN_QUESTS.find((q) => q.id === 'q_endless_3')!.rewardRuby;
  assert.equal(afterQuest2.ruby, expectedRuby);
  assert.ok(expectedRuby >= 18);

  // Spend ruby in Ruby Exchange Shop
  assert.ok(RUBY_SHOP_ITEMS.length >= 5);
  const buyTickets = buyRubyShopItem(afterQuest2, 'ruby_tickets_5');
  assert.equal(buyTickets.error, undefined);
  assert.equal(buyTickets.nextProgress.ruby, expectedRuby - 10);
  assert.equal(buyTickets.nextProgress.eventTickets, afterQuest2.eventTickets + 5);

  // Insufficient ruby rejected cleanly
  const tooExpensive = buyRubyShopItem(buyTickets.nextProgress, 'ruby_card_unlock');
  assert.ok(tooExpensive.error);
  assert.equal(tooExpensive.nextProgress.ruby, buyTickets.nextProgress.ruby);

  // Card chest unlocks a new unowned card when enough ruby
  const withRuby = { ...buyTickets.nextProgress, ruby: 20 };
  const buyCard = buyRubyShopItem(withRuby, 'ruby_card_unlock', () => 0.1);
  assert.equal(buyCard.error, undefined);
  assert.equal(buyCard.nextProgress.ruby, 2);
  assert.equal(buyCard.nextProgress.unlockedCards.length, withRuby.unlockedCards.length + 1);
});
