import type { CropKind, DishSpriteId } from './assets/assetLoader';
import type { InventoryKey, UpgradeId } from './tycoonData';
import type {
  ProducerStation,
  SoilPlot,
  TycoonGameState,
  WeatherKind,
} from './tycoonRules';

const SAVE_KEY = 'bep_que_mua_vu_save_v1';

export interface TycoonSaveData {
  version: 1;
  savedAt: number;
  day: number;
  timeMinutes: number;
  weather: WeatherKind;
  coins: number;
  starPoints: number;
  inventory: Record<InventoryKey, number>;
  unlockedRecipes: DishSpriteId[];
  upgrades: UpgradeId[];
  selectedSeed: CropKind;
  plots: SoilPlot[];
  producers: ProducerStation[];
  playerX: number;
  playerY: number;
}

export function loadSavedTycoon(): TycoonSaveData | null {
  try {
    if (typeof window === 'undefined') return null;
    const raw = window.localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as TycoonSaveData;
    if (!parsed || parsed.version !== 1 || !Array.isArray(parsed.plots)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveTycoonProgress(state: TycoonGameState): boolean {
  try {
    if (typeof window === 'undefined') return false;
    const data: TycoonSaveData = {
      version: 1,
      savedAt: Date.now(),
      day: state.day,
      timeMinutes: state.timeMinutes,
      weather: state.weather,
      coins: state.coins,
      starPoints: state.starPoints,
      inventory: { ...state.inventory },
      unlockedRecipes: [...state.unlockedRecipes],
      upgrades: [...state.upgrades],
      selectedSeed: state.selectedSeed,
      plots: state.plots.map((p) => ({ ...p })),
      producers: state.producers.map((pr) => ({ ...pr })),
      playerX: state.player.x,
      playerY: state.player.y,
    };
    window.localStorage.setItem(SAVE_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

export function applySavedTycoon(state: TycoonGameState, saved: TycoonSaveData): void {
  state.day = Math.max(1, saved.day);
  state.timeMinutes = saved.timeMinutes;
  state.weather = saved.weather;
  state.coins = Math.max(0, saved.coins);
  state.starPoints = Math.max(0, Math.min(500, saved.starPoints));
  state.inventory = { ...state.inventory, ...saved.inventory };
  if (Array.isArray(saved.unlockedRecipes) && saved.unlockedRecipes.length > 0) {
    state.unlockedRecipes = [...saved.unlockedRecipes];
  }
  if (Array.isArray(saved.upgrades)) {
    state.upgrades = [...saved.upgrades];
  }
  if (saved.selectedSeed) {
    state.selectedSeed = saved.selectedSeed;
  }
  if (Array.isArray(saved.plots) && saved.plots.length === state.plots.length) {
    state.plots = saved.plots.map((p) => ({ ...p }));
  }
  if (Array.isArray(saved.producers) && saved.producers.length === state.producers.length) {
    state.producers = saved.producers.map((pr) => ({ ...pr }));
  }
  state.player.x = saved.playerX;
  state.player.y = saved.playerY;
}
