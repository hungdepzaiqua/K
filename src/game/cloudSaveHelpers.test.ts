import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createInitialProgress } from './rules.ts';
import {
  hydrateProgressFromCloud,
  mapAuthErrorMessage,
  sanitizeDisplayName,
  sanitizeProgressForCloud,
} from './cloudSaveHelpers.ts';

test('sanitizeProgressForCloud enforces schema bounds and strips invalid animals', () => {
  const base = createInitialProgress(() => 0.1);
  base.gold = -999;
  base.ruby = 45;
  base.playerName = '   Chỉ Huy Siêu Cấp   ';
  base.squad = ['shiba', 'unknown_beast', 'bunny', 'shiba', 'bunny', 'shiba', 'shiba'];
  base.highestUnlockedStage = 999;
  base.clearedStages = [0, 1, 2, 2, 99];
  base.bestEndlessFloor = 1234;
  base.lastDailyCheckIn = '  2026-12-04  ';
  base.dailyStreak = 5;
  base.difficulty = 'hell';
  base.unlockedCards = ['card_sharp_fangs', 'fake_card', 'card_thunder_chain'];
  base.eventRolls = 25;
  base.eventTickets = 8;
  base.junkScrap = 17;
  base.petBiscuitLevel = 3;
  base.owned.hacker = { id: 'hacker', level: 999, shards: 999 };

  const out = sanitizeProgressForCloud(base, 'uid_123');
  assert.equal(out.ownerId, 'uid_123');
  assert.equal(out.gold, 0);
  assert.equal(out.ruby, 45);
  assert.equal(out.playerName, 'Chỉ Huy Siêu Cấp');
  assert.equal(out.highestUnlockedStage, 50);
  assert.deepEqual(out.clearedStages, [1, 2, 12]);
  assert.equal(out.bestEndlessFloor, 999);
  assert.equal(out.lastDailyCheckIn, '2026-12-04');
  assert.equal(out.dailyStreak, 5);
  assert.equal(out.difficulty, 'hell');
  assert.ok(out.unlockedCards.includes('card_thunder_chain'));
  assert.ok(!out.unlockedCards.includes('fake_card'));
  assert.equal(out.eventRolls, 25);
  assert.equal(out.eventTickets, 8);
  assert.equal(out.junkScrap, 17);
  assert.equal(out.petBiscuitLevel, 3);
  assert.equal(out.owned.hacker, undefined);
  assert.equal(out.squad.length, 5);
  assert.ok(!out.squad.includes('unknown_beast'));
  assert.equal(out.schemaVersion, 1);
});

test('hydrateProgressFromCloud safely restores missing fields from fallback', () => {
  const fallback = createInitialProgress(() => 0.2);
  const restored = hydrateProgressFromCloud(
    {
      playerName: 'Thỏ Vô Địch',
      gold: 880,
      highestUnlockedStage: 3,
      clearedStages: [1, 2],
      owned: { shiba: { id: 'shiba', level: 4, shards: 3 } },
      squad: ['shiba'],
      bestEndlessFloor: 7,
      difficulty: 'nightmare',
    },
    fallback
  );

  assert.equal(restored.playerName, 'Thỏ Vô Địch');
  assert.equal(restored.gold, 880);
  assert.equal(restored.highestUnlockedStage, 3);
  assert.deepEqual(restored.clearedStages, [1, 2]);
  assert.equal(restored.freeWheelSpins, fallback.freeWheelSpins);
  assert.equal(restored.bestEndlessFloor, 7);
  assert.equal(restored.dailyStreak, 0);
  assert.equal(restored.difficulty, 'nightmare');
  assert.equal(restored.eventTickets, fallback.eventTickets);
  assert.deepEqual(restored.claimedQuests, []);
});

test('sanitizeDisplayName trims and falls back safely', () => {
  assert.equal(sanitizeDisplayName('   ', 'Khách'), 'Khách');
  assert.equal(sanitizeDisplayName('a'.repeat(60)).length, 40);
});

test('mapAuthErrorMessage returns helpful Vietnamese message', () => {
  assert.match(mapAuthErrorMessage({ code: 'auth/email-already-in-use' }), /đã có tài khoản/i);
  assert.match(mapAuthErrorMessage({ code: 'auth/operation-not-allowed' }), /Google/i);
  assert.match(mapAuthErrorMessage({ code: 'auth/unauthorized-domain' }), /Authorized domains/i);
});

test('sanitizeProgressForCloud and hydrateProgressFromCloud clamp and preserve pet awakening stars', () => {
  const p = createInitialProgress(() => 0.3);
  p.owned.shiba = { id: 'shiba', level: 4, shards: 7, awakening: 99 };
  p.owned.bunny = { id: 'bunny', level: 2, shards: 1, awakening: 3 };

  const sanitized = sanitizeProgressForCloud(p, 'uid_awaken');
  assert.equal(sanitized.owned.shiba.awakening, 5);
  assert.equal(sanitized.owned.bunny.awakening, 3);

  const hydrated = hydrateProgressFromCloud(
    sanitized as unknown as Record<string, unknown>,
    createInitialProgress(() => 0.3)
  );
  assert.equal(hydrated.owned.shiba.awakening, 5);
  assert.equal(hydrated.owned.bunny.awakening, 3);
});

test('sanitizeProgressForCloud and hydrateProgressFromCloud clamp and preserve PvP rankPoints, wins, and losses', () => {
  const p = createInitialProgress(() => 0.25);
  p.rankPoints = 1480;
  p.pvpWins = 12;
  p.pvpLosses = -4;

  const sanitized = sanitizeProgressForCloud(p, 'uid_pvp');
  assert.equal(sanitized.rankPoints, 1480);
  assert.equal(sanitized.pvpWins, 12);
  assert.equal(sanitized.pvpLosses, 0);

  const hydrated = hydrateProgressFromCloud(
    sanitized as unknown as Record<string, unknown>,
    createInitialProgress(() => 0.25)
  );
  assert.equal(hydrated.rankPoints, 1480);
  assert.equal(hydrated.pvpWins, 12);
  assert.equal(hydrated.pvpLosses, 0);
});
