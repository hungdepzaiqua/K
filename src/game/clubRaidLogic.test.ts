import test from 'node:test';
import assert from 'node:assert/strict';
import { RAID_BOSSES } from './clubTypes';
import {
  applyDamageWithShield,
  CLUB_DISCONNECT_GRACE_MS,
  computeBossAttackDamage,
  computeClubBossMaxHp,
  computeClubMemberMaxHp,
  computeEffectiveBossDamage,
  pruneDisconnectedClubMembers,
} from './clubRaidLogic';

test('computeClubBossMaxHp scales above base HP for stronger squads including Tier 4 boss', () => {
  const tier1 = RAID_BOSSES[0];
  assert.equal(computeClubBossMaxHp(tier1, [200]), tier1.maxHp);

  const highPowerHp = computeClubBossMaxHp(tier1, [1200]);
  assert.ok(highPowerHp >= 22000, `Expected scaled HP >= 22000, got ${highPowerHp}`);

  const multiMemberHp = computeClubBossMaxHp(RAID_BOSSES[2], [1000, 1000, 1000]);
  assert.equal(multiMemberHp, 100500);

  const tier4 = RAID_BOSSES[3];
  assert.ok(tier4 && tier4.tier === 4);
  assert.ok(computeClubBossMaxHp(tier4, [1500, 1500]) >= 120000);
});

test('computeEffectiveBossDamage applies 30% base boss armor and rewards armor break debuffs', () => {
  assert.equal(computeEffectiveBossDamage(1000, 0), 700);
  assert.equal(computeEffectiveBossDamage(1000, 0.25), 850);
  assert.equal(computeEffectiveBossDamage(1000, 0.5), 1000);
});

test('computeBossAttackDamage deals stronger pressure and scales further when enraged', () => {
  const tier1 = RAID_BOSSES[0];
  const memberHp = computeClubMemberMaxHp(1000);
  const normalHit = computeBossAttackDamage(tier1, memberHp, false, 0.5, false);
  const aoeHit = computeBossAttackDamage(tier1, memberHp, true, 0.5, false);
  const enragedAoe = computeBossAttackDamage(tier1, memberHp, true, 0.5, true);

  assert.ok(normalHit >= 240, `Normal hit ${normalHit} should visibly hurt a ${memberHp} HP member`);
  assert.ok(aoeHit > normalHit, `AoE skill ${aoeHit} must deal more than normal hit ${normalHit}`);
  assert.ok(enragedAoe > aoeHit, `Enraged AoE ${enragedAoe} must exceed normal AoE ${aoeHit}`);
});

test('applyDamageWithShield absorbs damage into shield first before reducing HP', () => {
  const partial = applyDamageWithShield(1000, 120, 200);
  assert.deepEqual(partial, { hp: 920, shield: 0, absorbed: 120 });

  const fullBlock = applyDamageWithShield(1000, 300, 180);
  assert.deepEqual(fullBlock, { hp: 1000, shield: 120, absorbed: 180 });
});

test('pruneDisconnectedClubMembers keeps temporarily offline members within 180s grace and transfers host on expiry', () => {
  const t0 = 1_000_000;
  const members = [
    { id: 'host', isHost: true, online: false, disconnectedAt: t0 },
    { id: 'mate', isHost: false, online: true },
  ];

  // Still inside grace window (e.g. player switched tab or F5 refreshed)
  const keptWithinGrace = pruneDisconnectedClubMembers(
    members.map((m) => ({ ...m })),
    t0 + 30_000
  );
  assert.equal(keptWithinGrace.length, 2);
  assert.equal(keptWithinGrace[0].id, 'host');
  assert.equal(keptWithinGrace[0].isHost, true);

  // After 180s expiry, disconnected host is removed and online teammate becomes host
  const prunedAfterExpiry = pruneDisconnectedClubMembers(
    members.map((m) => ({ ...m })),
    t0 + CLUB_DISCONNECT_GRACE_MS + 1000
  );
  assert.equal(prunedAfterExpiry.length, 1);
  assert.equal(prunedAfterExpiry[0].id, 'mate');
  assert.equal(prunedAfterExpiry[0].isHost, true);
});
