import type { RaidBossDef } from './clubTypes.ts';

export const BOSS_ATTACK_INTERVAL_SEC = 1.4;
export const BOSS_FIRST_ATTACK_DELAY_SEC = 0.9;
export const BOSS_ENRAGE_HP_RATIO = 0.45;
export const BOSS_BASE_ARMOR_PCT = 0.3;

export function computeClubMemberMaxHp(power: number): number {
  const safePower = Math.max(100, Math.round(power));
  return Math.max(450, Math.round(safePower * 2.2));
}

export function computeClubBossMaxHp(
  boss: Pick<RaidBossDef, 'tier' | 'maxHp'>,
  memberPowers: number[]
): number {
  const totalPower = memberPowers.reduce((sum, p) => sum + Math.max(100, p), 0);
  const effectivePower = Math.max(100, totalPower);
  const multiplier = 14 + boss.tier * 6.5;
  return Math.max(boss.maxHp, Math.round(effectivePower * multiplier));
}

export function computeEffectiveBossDamage(
  rawDamage: number,
  bossArmorBreakPct: number
): number {
  const armorRemaining = Math.max(0, BOSS_BASE_ARMOR_PCT - Math.max(0, bossArmorBreakPct) * 0.6);
  return Math.max(1, Math.round(Math.max(0, rawDamage) * (1 - armorRemaining)));
}

export function computeBossAttackDamage(
  boss: Pick<RaidBossDef, 'tier' | 'atk'>,
  targetMaxHp: number,
  isAoeSkill: boolean,
  rng = 0.5,
  isEnraged = false
): number {
  const jitter = 0.9 + Math.max(0, Math.min(1, rng)) * 0.24;
  const enrageMult = isEnraged ? 1.4 : 1.0;
  const baseAtk = boss.atk * (isAoeSkill ? 1.75 : 1.35) * jitter * enrageMult;
  const hpPct =
    targetMaxHp * (isAoeSkill ? 0.095 + boss.tier * 0.024 : 0.068 + boss.tier * 0.018) * enrageMult;
  return Math.max(40, Math.round(baseAtk + hpPct));
}

export function applyDamageWithShield(
  hp: number,
  shield: number,
  damage: number
): { hp: number; shield: number; absorbed: number } {
  const incoming = Math.max(0, Math.round(damage));
  const absorbed = Math.min(Math.max(0, shield), incoming);
  const nextShield = Math.max(0, shield - absorbed);
  const rem = incoming - absorbed;
  const nextHp = Math.max(0, hp - rem);
  return { hp: nextHp, shield: nextShield, absorbed };
}

