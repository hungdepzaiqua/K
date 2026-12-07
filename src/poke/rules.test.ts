import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCoopRoster,
  calculateCatchRate,
  chooseStarterPokemon,
  claimQuestReward,
  createInitialSave,
  createOwnedPokemon,
  evolvePokemon,
  getCoopSlotQuota,
  healPartyAtNurseJoy,
  performGachaSummon,
  useBagItemInBattle,
} from './rules.ts';
import {
  PLAYER_SPAWN_X,
  PLAYER_SPAWN_Y,
  TILE_SIZE,
  buildRareSpawnAlert,
  generateRandomWildSpawn,
  getZoneAtPoint,
  isRareBroadcastCandidate,
  isWorldPointWalkable,
  pruneExpiredWildSpawns,
} from './worldMap.ts';

test('co-op 1-4 player slot allocation matches exact specification', () => {
  // 1 player: host gets 4
  assert.equal(getCoopSlotQuota(1, true, 0), 4);
  // 2 players: host 2, friend 2
  assert.equal(getCoopSlotQuota(2, true, 0), 2);
  assert.equal(getCoopSlotQuota(2, false, 1), 2);
  // 3 players: host 2, friend1 1, friend2 1
  assert.equal(getCoopSlotQuota(3, true, 0), 2);
  assert.equal(getCoopSlotQuota(3, false, 1), 1);
  assert.equal(getCoopSlotQuota(3, false, 2), 1);
  // 4 players: each gets 1
  assert.equal(getCoopSlotQuota(4, true, 0), 1);
  assert.equal(getCoopSlotQuota(4, false, 1), 1);
  assert.equal(getCoopSlotQuota(4, false, 2), 1);
  assert.equal(getCoopSlotQuota(4, false, 3), 1);
});

test('buildCoopRoster builds exact 4-Pokemon squad across 1-4 players', () => {
  const mkSquad = (prefix: string) => [
    createOwnedPokemon('pikachu', 5, 0, `${prefix}-1`),
    createOwnedPokemon('charmander', 5, 0, `${prefix}-2`),
    createOwnedPokemon('squirtle', 5, 0, `${prefix}-3`),
    createOwnedPokemon('bulbasaur', 5, 0, `${prefix}-4`),
  ];

  const p1 = { playerId: 'p1', name: 'Host', isHost: true, squad: mkSquad('h') };
  const p2 = { playerId: 'p2', name: 'Ban2', isHost: false, squad: mkSquad('b2') };
  const p3 = { playerId: 'p3', name: 'Ban3', isHost: false, squad: mkSquad('b3') };
  const p4 = { playerId: 'p4', name: 'Ban4', isHost: false, squad: mkSquad('b4') };

  const r1 = buildCoopRoster([p1]);
  assert.equal(r1.length, 4);
  assert.equal(r1.filter((x) => x.ownerId === 'p1').length, 4);

  const r2 = buildCoopRoster([p1, p2]);
  assert.equal(r2.length, 4);
  assert.equal(r2.filter((x) => x.ownerId === 'p1').length, 2);
  assert.equal(r2.filter((x) => x.ownerId === 'p2').length, 2);

  const r3 = buildCoopRoster([p1, p2, p3]);
  assert.equal(r3.length, 4);
  assert.equal(r3.filter((x) => x.ownerId === 'p1').length, 2);
  assert.equal(r3.filter((x) => x.ownerId === 'p2').length, 1);
  assert.equal(r3.filter((x) => x.ownerId === 'p3').length, 1);

  const r4 = buildCoopRoster([p1, p2, p3, p4]);
  assert.equal(r4.length, 4);
  assert.equal(r4.filter((x) => x.ownerId === 'p1').length, 1);
  assert.equal(r4.filter((x) => x.ownerId === 'p2').length, 1);
  assert.equal(r4.filter((x) => x.ownerId === 'p3').length, 1);
  assert.equal(r4.filter((x) => x.ownerId === 'p4').length, 1);
});

test('weakening wild Pokemon HP significantly increases Pokeball catch rate', () => {
  const fullHpRate = calculateCatchRate(100, 100, 'rare', 'pokeball');
  const halfHpRate = calculateCatchRate(100, 50, 'rare', 'pokeball');
  const lowHpRate = calculateCatchRate(100, 10, 'rare', 'pokeball');
  const ultraLowRate = calculateCatchRate(100, 10, 'rare', 'ultraball');

  assert.ok(halfHpRate > fullHpRate);
  assert.ok(lowHpRate > halfHpRate);
  assert.ok(ultraLowRate > lowHpRate);
  assert.ok(lowHpRate >= 70);
});

test('battle potion heals living Pokemon and revive stone revives fainted Pokemon', () => {
  const pikachu = { ...createOwnedPokemon('pikachu', 5), hp: 30 };
  const charmander = { ...createOwnedPokemon('charmander', 5), hp: 0 };
  const party = [pikachu, charmander];

  const failHeal = useBagItemInBattle(party, 1, 'potion');
  assert.equal(failHeal.ok, false);

  const okHeal = useBagItemInBattle(party, 0, 'potion');
  assert.equal(okHeal.ok, true);
  assert.ok(okHeal.nextParty[0].hp > 30);

  const okRevive = useBagItemInBattle(party, 1, 'revive_stone');
  assert.equal(okRevive.ok, true);
  assert.ok(okRevive.nextParty[1].hp > 0);
});

test('Nurse Joy healing house restores all fainted and injured Pokemon to full HP', () => {
  let save = chooseStarterPokemon(createInitialSave(), 'pikachu');
  save = {
    ...save,
    collection: save.collection.map((p) => ({ ...p, hp: 0 })),
  };
  const healed = healPartyAtNurseJoy(save);
  assert.equal(healed.collection[0].hp, healed.collection[0].maxHp);
  assert.equal(healed.stats.heals, 1);
});

test('quests reward Gacha tickets and Gacha summon consumes tickets', () => {
  let save = chooseStarterPokemon(createInitialSave(), 'pikachu');
  save = {
    ...save,
    tickets: 0,
    stats: { ...save.stats, wildKills: 3 },
  };
  const claimed = claimQuestReward(save, 'q_wild_3');
  assert.equal(claimed.ok, true);
  assert.equal(claimed.nextSave.tickets, 2);

  const gacha = performGachaSummon(claimed.nextSave, 1, () => 0.5);
  assert.equal(gacha.ok, true);
  assert.equal(gacha.nextSave.tickets, 1);
  assert.equal(gacha.pulls.length, 1);
});

test('evolution upgrades Pikachu to Raichu when level and gold requirements are met', () => {
  let save = chooseStarterPokemon(createInitialSave(), 'pikachu');
  save = {
    ...save,
    gold: 1000,
    collection: save.collection.map((p) => ({ ...p, level: 8 })),
  };
  const evo = evolvePokemon(save, save.collection[0].uid);
  assert.equal(evo.ok, true);
  assert.equal(evo.nextSave.collection[0].speciesId, 'raichu');
});

test('open-world player spawn starts on clear walkable ground and named zones resolve accurately', () => {
  assert.equal(isWorldPointWalkable(PLAYER_SPAWN_X, PLAYER_SPAWN_Y), true);
  assert.equal(getZoneAtPoint(PLAYER_SPAWN_X, PLAYER_SPAWN_Y).id, 'town');
  assert.equal(getZoneAtPoint(10 * TILE_SIZE, 10 * TILE_SIZE).id, 'meadow');
  assert.equal(getZoneAtPoint(65 * TILE_SIZE, 10 * TILE_SIZE).id, 'volcano');
  assert.equal(getZoneAtPoint(12 * TILE_SIZE, 45 * TILE_SIZE).id, 'lake');
  assert.equal(getZoneAtPoint(40 * TILE_SIZE, 48 * TILE_SIZE).id, 'forest');
  assert.equal(getZoneAtPoint(65 * TILE_SIZE, 35 * TILE_SIZE).id, 'steel_valley');
  assert.equal(getZoneAtPoint(68 * TILE_SIZE, 50 * TILE_SIZE).id, 'peak');
});

test('random wild spawns expire automatically if left untouched and rare spawns generate zone alerts', () => {
  const t0 = 1_000_000;
  const normalSpawn = generateRandomWildSpawn(t0, 1, { preferredBiome: 'meadow' });
  const rareSpawn = generateRandomWildSpawn(t0, 2, { preferredBiome: 'peak', forceRare: true });

  assert.ok((normalSpawn.expiresAt ?? 0) > t0);
  assert.equal(isRareBroadcastCandidate(rareSpawn), true);

  const alert = buildRareSpawnAlert(rareSpawn, t0);
  assert.equal(alert.zoneId, 'peak');
  assert.ok(alert.zoneName.length > 0);
  assert.ok(alert.directionHint.includes('m'));

  // Before expiry, both remain; well after expiry, both are pruned
  assert.equal(pruneExpiredWildSpawns([normalSpawn, rareSpawn], t0 + 10_000).length, 2);
  assert.equal(pruneExpiredWildSpawns([normalSpawn, rareSpawn], t0 + 500_000).length, 0);
});

test('Shiny Ánh Kim Pokemon receive +15% stats boost', () => {
  const normal = createOwnedPokemon('pikachu', 5, 0, 'n1', false);
  const shiny = createOwnedPokemon('pikachu', 5, 0, 's1', true);
  assert.ok(shiny.maxHp > normal.maxHp);
  assert.ok(shiny.atk > normal.atk);
});
