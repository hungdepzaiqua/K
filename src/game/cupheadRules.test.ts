import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addSuperMeter,
  applyPetrifyBreakMash,
  applyVariableJumpCut,
  buyShopItem,
  calculateVictoryGrade,
  canExecuteJump,
  clampFrameDt,
  computeBossPhase,
  computeBossProgressRatio,
  findParryHit,
  getHeroMaxHp,
  getSuperCardsCount,
  selectBossSpriteKey,
  selectHeroSpriteKey,
  selectPlaneSpriteKey,
} from './cupheadRules';

test('clampFrameDt guards negative, NaN, and huge tab-switch deltas', () => {
  assert.equal(clampFrameDt(-0.2), 0);
  assert.equal(clampFrameDt(Number.NaN), 0);
  assert.equal(clampFrameDt(0.016), 0.016);
  assert.equal(clampFrameDt(1.5), 0.05);
});

test('jump buffering, coyote time, and variable jump cut behave responsively', () => {
  assert.equal(canExecuteJump({ grounded: true, coyoteTimer: 0, jumpBufferTimer: 0.08 }), true);
  assert.equal(canExecuteJump({ grounded: false, coyoteTimer: 0.06, jumpBufferTimer: 0.05 }), true);
  assert.equal(canExecuteJump({ grounded: false, coyoteTimer: 0, jumpBufferTimer: 0.05 }), false);
  assert.equal(applyVariableJumpCut(-600, false), -312);
  assert.equal(applyVariableJumpCut(-600, true), -600);
});

test('parry detection targets unparried pink objects and builds super cards cleanly', () => {
  const target = findParryHit(300, 400, 26, [
    { id: 1, x: 315, y: 405, radius: 14, pink: false, parried: false },
    { id: 2, x: 345, y: 410, radius: 14, pink: true, parried: false },
  ]);
  assert.ok(target);
  assert.equal(target.id, 2);

  let meter = addSuperMeter(0, 100);
  assert.equal(getSuperCardsCount(meter), 1);
  meter = addSuperMeter(meter, 450);
  assert.equal(meter, 500);
  assert.equal(getSuperCardsCount(meter), 5);
});

test('boss phase escalation and defeat progress track compute exact milestones', () => {
  assert.equal(computeBossPhase('slime', 1150, 1150), 1);
  assert.equal(computeBossPhase('slime', 720, 1150), 2);
  assert.equal(computeBossPhase('slime', 300, 1150), 3);
  assert.equal(computeBossProgressRatio(575, 1150), 0.5);
});

test('victory grade rewards S rank only with full HP, 3+ parries, and fast clear', () => {
  const sRank = calculateVictoryGrade({
    bossId: 'slime',
    elapsedSec: 55,
    hpRemaining: 3,
    maxHp: 3,
    parries: 3,
    exUsed: 2,
    difficulty: 'regular',
  });
  assert.equal(sRank.grade, 'S');
  assert.ok(sRank.coinsEarned > 45);

  const bRank = calculateVictoryGrade({
    bossId: 'slime',
    elapsedSec: 95,
    hpRemaining: 2,
    maxHp: 3,
    parries: 2,
    exUsed: 1,
    difficulty: 'regular',
  });
  assert.equal(bRank.grade, 'B');

  const cRank = calculateVictoryGrade({
    bossId: 'slime',
    elapsedSec: 120,
    hpRemaining: 1,
    maxHp: 3,
    parries: 0,
    exUsed: 0,
    difficulty: 'regular',
  });
  assert.equal(cRank.grade, 'C');
});

test('shop unlock deducts coins once and refuses insufficient funds', () => {
  const fail = buyShopItem('weapon', 'spread', 20, ['peashooter'], ['none']);
  assert.equal(fail.ok, false);
  assert.equal(fail.coins, 20);

  const ok = buyShopItem('weapon', 'spread', 65, ['peashooter'], ['none']);
  assert.equal(ok.ok, true);
  assert.equal(ok.coins, 25);
  assert.deepEqual(ok.unlockedWeapons, ['peashooter', 'spread']);
  assert.equal(getHeroMaxHp('heart'), 4);
});

test('hero and boss animation key selectors match locomotion and combat states', () => {
  assert.equal(
    selectHeroSpriteKey({
      hurtTimer: 0,
      exAnimTimer: 0,
      dashTimer: 0,
      grounded: true,
      ducking: false,
      shooting: false,
      aimUp: false,
      moving: true,
      runDist: 48,
    }),
    'hero_run_2'
  );
  assert.equal(
    selectHeroSpriteKey({
      hurtTimer: 0,
      exAnimTimer: 0,
      dashTimer: 0.1,
      grounded: false,
      ducking: false,
      shooting: true,
      aimUp: false,
      moving: true,
      runDist: 10,
    }),
    'hero_dash'
  );
  assert.equal(selectBossSpriteKey('slime', 3, 'idle'), 'slime_tombstone');
  assert.equal(selectBossSpriteKey('botanic', 2, 'attack'), 'botanic_onion');
  assert.equal(selectBossSpriteKey('dice', 3, 'attack'), 'dice_hand_slam');
  assert.equal(selectBossSpriteKey('mermaid', 1, 'idle'), 'mermaid_idle');
  assert.equal(selectBossSpriteKey('mermaid', 1, 'attack'), 'mermaid_kiss');
  assert.equal(selectBossSpriteKey('mermaid', 2, 'idle'), 'mermaid_gorgon');
  assert.equal(selectBossSpriteKey('mermaid', 3, 'attack'), 'mermaid_medusa_head');
  assert.equal(selectPlaneSpriteKey({ petrified: true, shrinking: true, shooting: true }), 'plane_stone');
  assert.equal(selectPlaneSpriteKey({ petrified: false, shrinking: true, shooting: true }), 'plane_shrink');
  assert.equal(selectPlaneSpriteKey({ petrified: false, shrinking: false, shooting: true }), 'plane_shoot');
  assert.equal(selectPlaneSpriteKey({ petrified: false, shrinking: false, shooting: false }), 'plane_idle');
  assert.equal(applyPetrifyBreakMash(1.0, 2), 0.52);
  assert.equal(applyPetrifyBreakMash(0.4, 3), 0);
  assert.equal(computeBossPhase('mermaid', 1200, 1950), 2);
  assert.equal(computeBossPhase('mermaid', 600, 1950), 3);
});
