import {
  BOSSES,
  CHARMS,
  WEAPONS,
  type BossId,
  type CharmId,
  type DifficultyMode,
  type RankGrade,
  type WeaponId,
} from './cupheadData';

export const ARENA_WIDTH = 1280;
export const ARENA_HEIGHT = 720;
export const GROUND_Y = 584;

export const MAX_SUPER_METER = 500; // 5 cards of 100 each
export const CARD_COST = 100;
export const COYOTE_TIME_SEC = 0.11;
export const JUMP_BUFFER_SEC = 0.13;
export const DASH_BUFFER_SEC = 0.11;

export const HERO_GRAVITY = 2150;
export const HERO_JUMP_VEL = -820;
export const HERO_PARRY_BOUNCE_VEL = -700;
export const HERO_RUN_SPEED = 370;
export const HERO_DASH_SPEED = 780;
export const HERO_DASH_DURATION = 0.23;
export const HERO_DASH_COOLDOWN = 0.28;

export type HeroSpriteKey =
  | 'hero_idle'
  | 'hero_run_1'
  | 'hero_run_2'
  | 'hero_run_3'
  | 'hero_jump_parry'
  | 'hero_dash'
  | 'hero_shoot_stand'
  | 'hero_shoot_run'
  | 'hero_shoot_up'
  | 'hero_shoot_duck'
  | 'hero_ex_blast'
  | 'hero_hurt'
  | 'plane_idle'
  | 'plane_shoot'
  | 'plane_shrink'
  | 'plane_stone';

export type BossSpriteKey =
  | 'slime_idle'
  | 'slime_crouch'
  | 'slime_punch'
  | 'slime_tombstone'
  | 'botanic_potato'
  | 'botanic_onion'
  | 'botanic_carrot_idle'
  | 'botanic_carrot_beam'
  | 'dice_idle'
  | 'dice_snap'
  | 'dice_hand_slam'
  | 'dice_hurt'
  | 'mermaid_idle'
  | 'mermaid_kiss'
  | 'mermaid_gorgon'
  | 'mermaid_medusa_head'
  | 'minion_puffer'
  | 'minion_turtle'
  | 'minion_seahorse'
  | 'minion_eel';

export function clampFrameDt(rawDt: number): number {
  if (!Number.isFinite(rawDt) || rawDt <= 0) return 0;
  return Math.min(rawDt, 0.05);
}

export function getHeroMaxHp(charm: CharmId): number {
  return charm === 'heart' ? 4 : 3;
}

export function getDamageMultiplier(charm: CharmId, difficulty: DifficultyMode): number {
  const charmMult = charm === 'heart' ? 0.95 : 1;
  const diffMult = difficulty === 'expert' ? 0.85 : 1;
  return charmMult * diffMult;
}

export function getBossMaxHp(bossId: BossId, difficulty: DifficultyMode): number {
  const base = BOSSES[bossId].maxHp;
  return difficulty === 'expert' ? Math.round(base * 1.28) : base;
}

export function computeBossPhase(bossId: BossId, currentHp: number, maxHp: number): 1 | 2 | 3 {
  const ratio = Math.max(0, currentHp) / Math.max(1, maxHp);
  const phases = BOSSES[bossId].phases;
  if (ratio <= phases[2].hpThresholdRatio) return 3;
  if (ratio <= phases[1].hpThresholdRatio) return 2;
  return 1;
}

export function computeBossProgressRatio(currentHp: number, maxHp: number): number {
  const dealt = Math.max(0, maxHp - Math.max(0, currentHp));
  return Math.max(0, Math.min(1, dealt / Math.max(1, maxHp)));
}

export interface JumpAttemptInput {
  grounded: boolean;
  coyoteTimer: number;
  jumpBufferTimer: number;
}

export function canExecuteJump(input: JumpAttemptInput): boolean {
  return input.jumpBufferTimer > 0 && (input.grounded || input.coyoteTimer > 0);
}

export function applyVariableJumpCut(vy: number, jumpHeld: boolean): number {
  if (!jumpHeld && vy < -220) {
    return vy * 0.52;
  }
  return vy;
}

export interface ParryCandidate {
  id: number;
  x: number;
  y: number;
  radius: number;
  pink: boolean;
  parried: boolean;
}

export function findParryHit(
  heroX: number,
  heroY: number,
  heroRadius: number,
  candidates: readonly ParryCandidate[]
): ParryCandidate | null {
  for (const c of candidates) {
    if (!c.pink || c.parried) continue;
    const dx = c.x - heroX;
    const dy = c.y - heroY;
    const reach = heroRadius + c.radius + 26; // generous rubber-hose parry slap radius
    if (dx * dx + dy * dy <= reach * reach) {
      return c;
    }
  }
  return null;
}

export function addSuperMeter(current: number, delta: number): number {
  return Math.max(0, Math.min(MAX_SUPER_METER, Math.round(current + delta)));
}

export function getSuperCardsCount(meter: number): number {
  return Math.floor(Math.max(0, meter) / CARD_COST);
}

export interface VictoryMetrics {
  bossId: BossId;
  elapsedSec: number;
  hpRemaining: number;
  maxHp: number;
  parries: number;
  exUsed: number;
  difficulty: DifficultyMode;
}

export function calculateVictoryGrade(metrics: VictoryMetrics): {
  grade: RankGrade;
  score: number;
  coinsEarned: number;
} {
  const boss = BOSSES[metrics.bossId];
  let pts = 0;

  // Time factor (up to 40 pts)
  const timeRatio = metrics.elapsedSec / Math.max(1, boss.targetTimeSec);
  if (timeRatio <= 0.85) pts += 40;
  else if (timeRatio <= 1.05) pts += 32;
  else if (timeRatio <= 1.35) pts += 24;
  else pts += 15;

  // HP bonus (up to 30 pts)
  if (metrics.hpRemaining >= metrics.maxHp) pts += 30;
  else if (metrics.hpRemaining === metrics.maxHp - 1) pts += 22;
  else pts += 12;

  // Parry bonus (up to 20 pts, target 3+)
  pts += Math.min(20, metrics.parries * 7);

  // Super usage (up to 10 pts)
  pts += Math.min(10, metrics.exUsed * 4);

  if (metrics.difficulty === 'expert') pts += 8;

  let grade: RankGrade = 'C';
  if (pts >= 98 && metrics.hpRemaining >= metrics.maxHp && metrics.parries >= 3) grade = 'S';
  else if (pts >= 88) grade = 'A+';
  else if (pts >= 75) grade = 'A';
  else if (pts >= 58) grade = 'B';

  const bonusRatio = grade === 'S' ? 1.5 : grade === 'A+' ? 1.3 : grade === 'A' ? 1.15 : 1;
  const diffMult = metrics.difficulty === 'expert' ? 1.35 : 1;
  const coinsEarned = Math.round(boss.rewardCoins * bonusRatio * diffMult);

  return { grade, score: Math.min(100, pts) * 100 + metrics.parries * 50, coinsEarned };
}

export interface ShopPurchaseResult {
  ok: boolean;
  coins: number;
  unlockedWeapons: WeaponId[];
  unlockedCharms: CharmId[];
  reason?: string;
}

export function buyShopItem(
  itemType: 'weapon' | 'charm',
  itemId: WeaponId | CharmId,
  coins: number,
  unlockedWeapons: readonly WeaponId[],
  unlockedCharms: readonly CharmId[]
): ShopPurchaseResult {
  if (itemType === 'weapon') {
    const wId = itemId as WeaponId;
    if (unlockedWeapons.includes(wId)) {
      return {
        ok: true,
        coins,
        unlockedWeapons: [...unlockedWeapons],
        unlockedCharms: [...unlockedCharms],
      };
    }
    const def = WEAPONS[wId];
    if (coins < def.cost) {
      return {
        ok: false,
        coins,
        unlockedWeapons: [...unlockedWeapons],
        unlockedCharms: [...unlockedCharms],
        reason: 'Chưa đủ Xu Vàng',
      };
    }
    return {
      ok: true,
      coins: coins - def.cost,
      unlockedWeapons: [...unlockedWeapons, wId],
      unlockedCharms: [...unlockedCharms],
    };
  }

  const cId = itemId as CharmId;
  if (unlockedCharms.includes(cId)) {
    return {
      ok: true,
      coins,
      unlockedWeapons: [...unlockedWeapons],
      unlockedCharms: [...unlockedCharms],
    };
  }
  const def = CHARMS[cId];
  if (coins < def.cost) {
    return {
      ok: false,
      coins,
      unlockedWeapons: [...unlockedWeapons],
      unlockedCharms: [...unlockedCharms],
      reason: 'Chưa đủ Xu Vàng',
    };
  }
  return {
    ok: true,
    coins: coins - def.cost,
    unlockedWeapons: [...unlockedWeapons],
    unlockedCharms: [...unlockedCharms, cId],
  };
}

export interface HeroAnimQuery {
  hurtTimer: number;
  exAnimTimer: number;
  dashTimer: number;
  grounded: boolean;
  ducking: boolean;
  shooting: boolean;
  aimUp: boolean;
  moving: boolean;
  runDist: number;
}

export function selectHeroSpriteKey(q: HeroAnimQuery): HeroSpriteKey {
  if (q.hurtTimer > 0) return 'hero_hurt';
  if (q.exAnimTimer > 0) return 'hero_ex_blast';
  if (q.dashTimer > 0) return 'hero_dash';
  if (!q.grounded) return 'hero_jump_parry';
  if (q.ducking) return 'hero_shoot_duck';
  if (q.shooting && q.aimUp && !q.moving) return 'hero_shoot_up';
  if (q.moving) {
    if (q.shooting) {
      const cycle = Math.floor(q.runDist / 52) % 2;
      return cycle === 0 ? 'hero_shoot_run' : 'hero_run_2';
    }
    const runFrames: HeroSpriteKey[] = ['hero_run_1', 'hero_run_2', 'hero_run_3', 'hero_run_2'];
    const idx = Math.floor(q.runDist / 44) % runFrames.length;
    return runFrames[idx];
  }
  if (q.shooting) return 'hero_shoot_stand';
  return 'hero_idle';
}

export function selectPlaneSpriteKey(q: {
  petrified: boolean;
  shrinking: boolean;
  shooting: boolean;
}): HeroSpriteKey {
  if (q.petrified) return 'plane_stone';
  if (q.shrinking) return 'plane_shrink';
  if (q.shooting) return 'plane_shoot';
  return 'plane_idle';
}

export function applyPetrifyBreakMash(petrifyTimer: number, mashCount: number): number {
  if (petrifyTimer <= 0 || mashCount <= 0) return Math.max(0, petrifyTimer);
  return Math.max(0, petrifyTimer - mashCount * 0.24);
}

export function selectBossSpriteKey(
  bossId: BossId,
  phase: 1 | 2 | 3,
  state: 'idle' | 'windup' | 'attack' | 'hurt'
): BossSpriteKey {
  if (bossId === 'slime') {
    if (phase === 3) return 'slime_tombstone';
    if (state === 'windup') return 'slime_crouch';
    if (state === 'attack') return 'slime_punch';
    return 'slime_idle';
  }
  if (bossId === 'botanic') {
    if (phase === 1) return 'botanic_potato';
    if (phase === 2) return 'botanic_onion';
    return state === 'attack' || state === 'windup' ? 'botanic_carrot_beam' : 'botanic_carrot_idle';
  }
  if (bossId === 'mermaid') {
    if (phase === 1) return state === 'windup' || state === 'attack' ? 'mermaid_kiss' : 'mermaid_idle';
    if (phase === 2) return 'mermaid_gorgon';
    return 'mermaid_medusa_head';
  }
  if (state === 'hurt') return 'dice_hurt';
  if (phase === 3 && state === 'attack') return 'dice_hand_slam';
  if (state === 'windup' || state === 'attack') return 'dice_snap';
  return 'dice_idle';
}
