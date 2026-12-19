import {
  calculateSurvivalScore,
  clamp,
  clampStat,
  createInitialState,
  createIntroLogEntry,
} from './survivalRules.ts';
import {
  DIFFICULTIES,
  SCENARIOS,
  type DifficultyId,
  type GameOutcome,
  type LogEntry,
  type RunArchiveEntry,
  type ScenarioId,
  type SurvivalState,
} from './survivalTypes.ts';

export const RUN_STORAGE_KEY = 'apocalypse_autosave_v1';
const LEGACY_RUN_STORAGE_KEY = 'apocalypse_survival_run_v2';
const RECORD_STORAGE_KEY = 'apocalypse_survival_records_v2';
export const ARCHIVE_STORAGE_KEY = 'apocalypse_run_history';
export const MAX_ARCHIVE_ENTRIES = 10;

export interface SavedRunSnapshot {
  version?: number;
  exportedAt?: string;
  state: SurvivalState;
  logs: LogEntry[];
  outcome: GameOutcome | null;
}

export interface SurvivalRecords {
  bestScore: number;
  wins: number;
  runsPlayed: number;
  muted: boolean;
  bgmVolume: number;
  sfxVolume: number;
}

function isValidScenarioId(raw: unknown): raw is ScenarioId {
  return typeof raw === 'string' && raw in SCENARIOS;
}

function isValidDifficultyId(raw: unknown): raw is DifficultyId {
  return typeof raw === 'string' && raw in DIFFICULTIES;
}

function hydrateSnapshot(rawObj: unknown): SavedRunSnapshot | null {
  if (!rawObj || typeof rawObj !== 'object' || Array.isArray(rawObj)) return null;
  const parsed = rawObj as Partial<SavedRunSnapshot>;
  if (!parsed.state || typeof parsed.state !== 'object' || !Array.isArray(parsed.logs)) {
    return null;
  }

  const rawState = parsed.state as Partial<SurvivalState>;
  const scenario: ScenarioId = isValidScenarioId(rawState.scenario) ? rawState.scenario : 'bunker';
  const difficulty: DifficultyId = isValidDifficultyId(rawState.difficulty)
    ? rawState.difficulty
    : 'normal';
  const base = createInitialState(scenario, difficulty);

  const hydratedDay = Number.isFinite(rawState.day) ? clamp(Math.round(rawState.day!), 1, 10) : 1;
  const hydratedFood = Number.isFinite(rawState.food) ? clampStat(rawState.food!) : base.food;
  const hydratedFuel = Number.isFinite(rawState.fuel) ? clampStat(rawState.fuel!) : base.fuel;
  const hydratedMorale = Number.isFinite(rawState.morale)
    ? clampStat(rawState.morale!)
    : base.morale;
  const hydratedDanger = Number.isFinite(rawState.danger)
    ? clampStat(rawState.danger!)
    : base.danger;

  const hydratedState: SurvivalState = {
    ...base,
    ...rawState,
    scenario,
    difficulty,
    day: hydratedDay,
    maxDays: 10,
    food: hydratedFood,
    fuel: hydratedFuel,
    morale: hydratedMorale,
    danger: hydratedDanger,
    statuses: Array.isArray(rawState.statuses)
      ? rawState.statuses.filter((s): s is string => typeof s === 'string').slice(0, 4)
      : [],
    inventory: Array.isArray(rawState.inventory)
      ? rawState.inventory.filter((i): i is string => typeof i === 'string').slice(0, 10)
      : base.inventory,
    history: Array.isArray(rawState.history) ? rawState.history.slice(-6) : [],
    activeNpc: rawState.activeNpc ?? null,
    isGameOver:
      Boolean(rawState.isGameOver) ||
      hydratedFood <= 0 ||
      hydratedFuel <= 0 ||
      hydratedMorale <= 0,
  };

  const hydratedLogs: LogEntry[] =
    parsed.logs.length > 0
      ? parsed.logs.map((entry) => ({
          ...entry,
          diceRollResult: entry.diceRollResult ?? 'NONE',
          itemAdded: entry.itemAdded ?? null,
          itemRemoved: entry.itemRemoved ?? null,
          npcInteraction: entry.npcInteraction ?? null,
        }))
      : [createIntroLogEntry(scenario, difficulty)];

  return {
    state: hydratedState,
    logs: hydratedLogs,
    outcome: parsed.outcome ?? null,
  };
}

export function loadSurvivalRun(): SavedRunSnapshot | null {
  try {
    const raw =
      localStorage.getItem(RUN_STORAGE_KEY) ?? localStorage.getItem(LEGACY_RUN_STORAGE_KEY);
    if (!raw) return null;
    return hydrateSnapshot(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function saveSurvivalRun(snapshot: SavedRunSnapshot): void {
  try {
    localStorage.setItem(RUN_STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
    // ignore storage quota errors
  }
}

export function clearSurvivalRun(): void {
  try {
    localStorage.removeItem(RUN_STORAGE_KEY);
    localStorage.removeItem(LEGACY_RUN_STORAGE_KEY);
  } catch {
    // ignore
  }
}

export function createSaveFileJson(snapshot: SavedRunSnapshot): string {
  const payload: SavedRunSnapshot = {
    version: 1,
    exportedAt: new Date().toISOString(),
    state: snapshot.state,
    logs: snapshot.logs,
    outcome: snapshot.outcome,
  };
  return JSON.stringify(payload, null, 2);
}

export function parseImportedSaveFile(rawJson: string): SavedRunSnapshot {
  if (typeof rawJson !== 'string' || !rawJson.trim()) {
    throw new Error('File save trống hoặc không đọc được.');
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    throw new Error('File save không đúng định dạng JSON hợp lệ.');
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Cấu trúc dữ liệu save không hợp lệ.');
  }

  const obj = parsed as Record<string, unknown>;
  const rawState = obj.state as Record<string, unknown> | undefined;

  if (
    !rawState ||
    typeof rawState !== 'object' ||
    typeof rawState.day !== 'number' ||
    typeof rawState.food !== 'number' ||
    typeof rawState.fuel !== 'number' ||
    typeof rawState.morale !== 'number' ||
    typeof rawState.danger !== 'number' ||
    !Array.isArray(rawState.statuses) ||
    !Array.isArray(rawState.inventory) ||
    !Array.isArray(obj.logs)
  ) {
    throw new Error('File save thiếu thông tin trạng thái hoặc nhật ký căn cứ bắt buộc.');
  }

  if (
    !Number.isFinite(rawState.day) ||
    rawState.day < 1 ||
    rawState.day > 10 ||
    !Number.isFinite(rawState.food) ||
    !Number.isFinite(rawState.fuel) ||
    !Number.isFinite(rawState.morale) ||
    !Number.isFinite(rawState.danger)
  ) {
    throw new Error('Chỉ số ngày hoặc tài nguyên trong file save nằm ngoài phạm vi hợp lệ.');
  }

  const hydrated = hydrateSnapshot(parsed);
  if (!hydrated) {
    throw new Error('Không thể khôi phục dữ liệu từ file save này.');
  }

  return hydrated;
}

export function buildRunArchiveEntry(
  state: SurvivalState,
  outcome: GameOutcome,
  playedAt = new Date().toISOString()
): RunArchiveEntry {
  const scenarioCfg = SCENARIOS[state.scenario] ?? SCENARIOS.bunker;
  const difficultyCfg = DIFFICULTIES[state.difficulty] ?? DIFFICULTIES.normal;
  const score = outcome.score ?? calculateSurvivalScore(state);

  return {
    id: `run-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    playedAt,
    scenario: scenarioCfg.id,
    scenarioLabel: scenarioCfg.name,
    difficulty: difficultyCfg.id,
    difficultyLabel: difficultyCfg.name,
    won: outcome.won,
    daysSurvived: outcome.daysSurvived,
    resultLabel: outcome.won ? 'THẮNG (10/10 ngày)' : `THUA ở Ngày ${outcome.daysSurvived}`,
    score,
    summary: outcome.message,
    rankTitle: outcome.rankTitle,
  };
}

export function appendRunArchiveList(
  existing: RunArchiveEntry[],
  entry: RunArchiveEntry,
  maxEntries = MAX_ARCHIVE_ENTRIES
): RunArchiveEntry[] {
  return [entry, ...existing].slice(0, maxEntries);
}

export function loadRunArchive(): RunArchiveEntry[] {
  try {
    const raw = localStorage.getItem(ARCHIVE_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is RunArchiveEntry => {
        return (
          Boolean(item) &&
          typeof item === 'object' &&
          typeof item.id === 'string' &&
          typeof item.scenarioLabel === 'string' &&
          typeof item.difficultyLabel === 'string' &&
          typeof item.resultLabel === 'string'
        );
      })
      .slice(0, MAX_ARCHIVE_ENTRIES);
  } catch {
    return [];
  }
}

export function appendRunArchive(entry: RunArchiveEntry): RunArchiveEntry[] {
  const next = appendRunArchiveList(loadRunArchive(), entry, MAX_ARCHIVE_ENTRIES);
  try {
    localStorage.setItem(ARCHIVE_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function clearRunArchive(): RunArchiveEntry[] {
  try {
    localStorage.removeItem(ARCHIVE_STORAGE_KEY);
  } catch {
    // ignore
  }
  return [];
}

export function loadSurvivalRecords(): SurvivalRecords {
  try {
    const raw = localStorage.getItem(RECORD_STORAGE_KEY);
    if (!raw) {
      return {
        bestScore: 0,
        wins: 0,
        runsPlayed: 0,
        muted: false,
        bgmVolume: 0.25,
        sfxVolume: 0.45,
      };
    }
    const parsed = JSON.parse(raw) as Partial<SurvivalRecords>;
    return {
      bestScore: typeof parsed.bestScore === 'number' ? parsed.bestScore : 0,
      wins: typeof parsed.wins === 'number' ? parsed.wins : 0,
      runsPlayed: typeof parsed.runsPlayed === 'number' ? parsed.runsPlayed : 0,
      muted: Boolean(parsed.muted),
      bgmVolume:
        typeof parsed.bgmVolume === 'number' && parsed.bgmVolume >= 0 && parsed.bgmVolume <= 1
          ? parsed.bgmVolume
          : 0.25,
      sfxVolume:
        typeof parsed.sfxVolume === 'number' && parsed.sfxVolume >= 0 && parsed.sfxVolume <= 1
          ? parsed.sfxVolume
          : 0.45,
    };
  } catch {
    return {
      bestScore: 0,
      wins: 0,
      runsPlayed: 0,
      muted: false,
      bgmVolume: 0.25,
      sfxVolume: 0.45,
    };
  }
}

export function saveSurvivalRecords(records: SurvivalRecords): void {
  try {
    localStorage.setItem(RECORD_STORAGE_KEY, JSON.stringify(records));
  } catch {
    // ignore
  }
}
