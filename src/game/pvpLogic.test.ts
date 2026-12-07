import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ADMIN_OWNER_EMAIL,
  createInitialProgress,
  isOwnerAdmin,
  recordPvPOutcome,
  stripAdminFlagsIfUnauthorized,
} from './rules';
import {
  DOJO_OPPONENTS,
  castPvPDuelSkill,
  castPvPDuelSpell,
  getRankTier,
  initializePvPDuelState,
  stepPvPDuelSimulation,
} from './pvpLogic';

test('Owner Admin lock strictly grants access ONLY to verified duyquitdepzai@gmail.com', () => {
  assert.equal(isOwnerAdmin(null), false);
  assert.equal(isOwnerAdmin({ email: ADMIN_OWNER_EMAIL, emailVerified: false }), false);
  assert.equal(isOwnerAdmin({ email: 'hacker@gmail.com', emailVerified: true }), false);
  assert.equal(isOwnerAdmin({ email: 'duyquitdepzai@gmail.com', emailVerified: true }), true);
  assert.equal(isOwnerAdmin({ email: '  DUYQUITDEPZAI@gmail.com ', emailVerified: true }), true);

  const dirty = {
    ...createInitialProgress(() => 0.5),
    adminMode: true,
    adminGodMode: true,
    adminOneHit: true,
  };
  const stripped = stripAdminFlagsIfUnauthorized(dirty, false);
  assert.equal(stripped.adminMode, false);
  assert.equal(stripped.adminGodMode, false);
  assert.equal(stripped.adminOneHit, false);

  const kept = stripAdminFlagsIfUnauthorized(dirty, true);
  assert.equal(kept.adminMode, true);
});

test('PvP Rank tiers and outcome scoring update rankPoints, gold, and block adminMode from Ranked points', () => {
  assert.equal(getRankTier(950).id, 'bronze');
  assert.equal(getRankTier(1150).id, 'silver');
  assert.equal(getRankTier(1350).id, 'gold');
  assert.equal(getRankTier(1600).id, 'platinum');
  assert.equal(getRankTier(1900).id, 'diamond');
  assert.equal(getRankTier(2200).id, 'master');

  const base = createInitialProgress(() => 0.4);
  assert.equal(base.rankPoints, 1000);

  // Ranked win increases rankPoints & wins
  const rankedWin = recordPvPOutcome(base, {
    mode: 'ranked',
    won: true,
    opponentRankPoints: 1200,
  });
  assert.ok(rankedWin.rankDelta >= 20);
  assert.equal(rankedWin.nextProgress.rankPoints, 1000 + rankedWin.rankDelta);
  assert.equal(rankedWin.nextProgress.pvpWins, 1);

  // Casual win grants gold & win count but NEVER changes rankPoints
  const casualLoss = recordPvPOutcome(rankedWin.nextProgress, {
    mode: 'casual',
    won: false,
  });
  assert.equal(casualLoss.rankDelta, 0);
  assert.equal(casualLoss.nextProgress.rankPoints, rankedWin.nextProgress.rankPoints);
  assert.ok(casualLoss.rewardGold > 0);

  // Training grants zero gold and zero rank change
  const train = recordPvPOutcome(base, { mode: 'training', won: true });
  assert.equal(train.rewardGold, 0);
  assert.equal(train.rankDelta, 0);
  assert.equal(train.nextProgress.gold, base.gold);

  // AdminMode prevents Ranked points contamination
  const adminRanked = recordPvPOutcome(
    { ...base, adminMode: true },
    { mode: 'ranked', won: true, opponentRankPoints: 2000 }
  );
  assert.equal(adminRanked.excludedByAdmin, true);
  assert.equal(adminRanked.rankDelta, 0);
  assert.equal(adminRanked.nextProgress.pvpWins, 0);
});

test('Server-authoritative 1v1 Friend Duel simulation runs combat, skills, and determines winner cleanly', () => {
  const left = {
    playerId: 'p1',
    name: 'Chỉ Huy Trái',
    avatarId: 'shiba',
    rankPoints: 1200,
    squadPower: 900,
    biscuitLevel: 2,
    squad: [
      { id: 'shiba', level: 5, awakening: 2 },
      { id: 'bunny', level: 5, awakening: 1 },
      { id: 'celestial_dragon', level: 5, awakening: 2 },
    ],
    side: 'left' as const,
    ready: true,
    online: true,
  };
  const right = {
    playerId: 'p2',
    name: 'Bạn Bè Phải',
    avatarId: 'cat',
    rankPoints: 1000,
    squadPower: 300,
    biscuitLevel: 0,
    squad: [{ id: 'cat', level: 1, awakening: 0 }],
    side: 'right' as const,
    ready: true,
    online: true,
  };

  const duel = initializePvPDuelState(left, right, false, 'citadel');
  assert.equal(duel.actors.length, 4);
  assert.ok(DOJO_OPPONENTS.length >= 6);

  // Advance simulation 2s so cooldowns become ready
  for (let i = 0; i < 20; i++) {
    stepPvPDuelSimulation(duel, 0.1, () => 0.5);
  }
  const castOk = castPvPDuelSkill(duel, 'left', 2);
  assert.equal(castOk, true);
  const spellOk = castPvPDuelSpell(duel, 'left', 'meteor');
  assert.equal(spellOk, true);

  // Step until duel finishes
  for (let i = 0; i < 300 && !duel.winnerSide; i++) {
    stepPvPDuelSimulation(duel, 0.1, () => 0.5);
  }
  assert.equal(duel.winnerSide, 'left');
});
