import type { BossId, CharmId, DifficultyMode, RankGrade, WeaponId } from './cupheadData';

export interface CupheadSaveState {
  coins: number;
  unlockedWeapons: WeaponId[];
  unlockedCharms: CharmId[];
  equippedPrimary: WeaponId;
  equippedSecondary: WeaponId;
  equippedCharm: CharmId;
  selectedBoss: BossId;
  difficulty: DifficultyMode;
  highestUnlockedBossIdx: number;
  bestGrades: Partial<Record<BossId, RankGrade>>;
  muted: boolean;
}

const STORAGE_KEY = 'cuphead_inkwell_rush_save_v1';

const DEFAULT_SAVE: CupheadSaveState = {
  coins: 65,
  unlockedWeapons: ['peashooter'],
  unlockedCharms: ['none'],
  equippedPrimary: 'peashooter',
  equippedSecondary: 'peashooter',
  equippedCharm: 'none',
  selectedBoss: 'slime',
  difficulty: 'regular',
  highestUnlockedBossIdx: 2, // allow sampling all 3 bosses right away while still tracking best grades
  bestGrades: {},
  muted: false,
};

export function loadCupheadSave(): CupheadSaveState {
  if (typeof window === 'undefined') return { ...DEFAULT_SAVE };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SAVE };
    const parsed = JSON.parse(raw) as Partial<CupheadSaveState>;
    return {
      ...DEFAULT_SAVE,
      ...parsed,
      unlockedWeapons: Array.isArray(parsed.unlockedWeapons) && parsed.unlockedWeapons.length > 0
        ? parsed.unlockedWeapons
        : DEFAULT_SAVE.unlockedWeapons,
      unlockedCharms: Array.isArray(parsed.unlockedCharms) && parsed.unlockedCharms.length > 0
        ? parsed.unlockedCharms
        : DEFAULT_SAVE.unlockedCharms,
      bestGrades: parsed.bestGrades ?? {},
    };
  } catch {
    return { ...DEFAULT_SAVE };
  }
}

export function saveCupheadSave(state: CupheadSaveState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function rankOrderValue(grade?: RankGrade): number {
  switch (grade) {
    case 'S': return 5;
    case 'A+': return 4;
    case 'A': return 3;
    case 'B': return 2;
    case 'C': return 1;
    default: return 0;
  }
}
