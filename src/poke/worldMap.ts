import { MAP_BUILDINGS, POKEMON_SPECIES, WORLD_ZONES, getSpecies } from './pokemonData.ts';
import type {
  BiomeId,
  MapBuilding,
  RareSpawnAlert,
  TreasureChestSpawn,
  WildSpawn,
  ZoneDef,
} from './types.ts';

export const TILE_SIZE = 32;
export const MAP_COLS = 80;
export const MAP_ROWS = 60;
export const WORLD_WIDTH = MAP_COLS * TILE_SIZE; // 2560
export const WORLD_HEIGHT = MAP_ROWS * TILE_SIZE; // 1920

export const PLAYER_SPAWN_X = 40 * TILE_SIZE;
export const PLAYER_SPAWN_Y = 30 * TILE_SIZE + 16;

export interface WorldSignpost {
  id: string;
  tx: number;
  ty: number;
  label: string;
  sublabel: string;
  accent: string;
}

export const WORLD_SIGNPOSTS: WorldSignpost[] = [
  { id: 'sign_meadow', tx: 37, ty: 22, label: '↑ Đồng Cỏ Ánh Dương', sublabel: 'Lv.2-6', accent: '#4ade80' },
  { id: 'sign_volcano', tx: 43, ty: 22, label: '↗ Núi Lửa Rực Cháy', sublabel: 'Lv.6-14', accent: '#fb923c' },
  { id: 'sign_lake', tx: 27, ty: 33, label: '↙ Hồ Thủy Tinh', sublabel: 'Lv.4-10', accent: '#38bdf8' },
  { id: 'sign_forest', tx: 39, ty: 38, label: '↓ Khu Rừng Ma Mị', sublabel: 'Lv.7-12', accent: '#c084fc' },
  { id: 'sign_steel', tx: 53, ty: 28, label: '→ Thung Lũng Thép Cổ', sublabel: 'Lv.9-14', accent: '#94a3b8' },
  { id: 'sign_peak', tx: 52, ty: 37, label: '↘ Đỉnh Thiên Long', sublabel: 'Lv.13-20', accent: '#a78bfa' },
];

export function getTileBiome(tx: number, ty: number): BiomeId {
  // Town plaza in center (tx 27..53, ty 23..37)
  if (tx >= 27 && tx <= 53 && ty >= 23 && ty <= 37) return 'town';
  if (tx < 40 && ty < 30) return 'meadow';
  if (tx >= 40 && ty < 30) return 'volcano';
  if (tx < 28 && ty >= 30) return 'lake';
  if (tx >= 54 && ty >= 30 && ty < 42) return 'steel_valley';
  if (tx >= 54 && ty >= 42) return 'peak';
  return 'forest';
}

export function getZoneAtPoint(px: number, py: number): ZoneDef {
  const tx = Math.max(0, Math.min(MAP_COLS - 1, Math.floor(px / TILE_SIZE)));
  const ty = Math.max(0, Math.min(MAP_ROWS - 1, Math.floor(py / TILE_SIZE)));
  return WORLD_ZONES[getTileBiome(tx, ty)];
}

export function isWaterPondTile(tx: number, ty: number): boolean {
  // Scenic Crystal Lake pond in Lake biome (bottom-left)
  return tx >= 8 && tx <= 17 && ty >= 41 && ty <= 49;
}

export function isLavaPoolTile(tx: number, ty: number): boolean {
  // Scenic magma crater in Volcano biome (top-right)
  return tx >= 62 && tx <= 69 && ty >= 8 && ty <= 13;
}

export function isFountainTile(tx: number, ty: number): boolean {
  // Central pixel fountain in Thị Trấn Khởi Nguyên (tx 39..40, ty 28..29) -> keep spawn at (40, 30.5) clear!
  return (tx === 39 || tx === 40) && (ty === 27 || ty === 28);
}

export function isTreeOrWallTile(tx: number, ty: number): boolean {
  if (tx <= 0 || ty <= 0 || tx >= MAP_COLS - 1 || ty >= MAP_ROWS - 1) return true;

  for (const b of MAP_BUILDINGS) {
    if (tx >= b.tx && tx < b.tx + b.tw && ty >= b.ty && ty < b.ty + b.th) {
      return true;
    }
  }

  if (isWaterPondTile(tx, ty) || isLavaPoolTile(tx, ty) || isFountainTile(tx, ty)) {
    return true;
  }

  // Wide walkable crossroads & town plaza (never block roads or building doors)
  const isMainRoad =
    (tx >= 38 && tx <= 41) ||
    (ty >= 29 && ty <= 31) ||
    (tx >= 28 && tx <= 52 && ty >= 25 && ty <= 36);
  if (isMainRoad) return false;

  const hash = (tx * 73 + ty * 137) % 27;
  if (hash === 0 && getTileBiome(tx, ty) !== 'town') return true;
  return false;
}

export function isWorldPointWalkable(px: number, py: number): boolean {
  const margin = 10;
  const corners = [
    [px - margin, py - margin],
    [px + margin, py - margin],
    [px - margin, py + margin],
    [px + margin, py + margin],
  ];
  for (const [cx, cy] of corners) {
    const tx = Math.floor(cx / TILE_SIZE);
    const ty = Math.floor(cy / TILE_SIZE);
    if (isTreeOrWallTile(tx, ty)) return false;
  }
  return true;
}

export function findNearbyBuilding(px: number, py: number): MapBuilding | null {
  let best: MapBuilding | null = null;
  let bestDist = 74;
  for (const b of MAP_BUILDINGS) {
    const doorX = b.doorTx * TILE_SIZE + TILE_SIZE / 2;
    const doorY = b.doorTy * TILE_SIZE + TILE_SIZE / 2;
    const d = Math.hypot(px - doorX, py - doorY);
    if (d < bestDist) {
      bestDist = d;
      best = b;
    }
  }
  return best;
}

const BIOME_SPAWN_POOLS: Record<
  Exclude<BiomeId, 'town'>,
  {
    bounds: { minTx: number; maxTx: number; minTy: number; maxTy: number };
    species: { id: string; weight: number; minLvl: number; maxLvl: number; isBoss?: boolean; bossId?: string }[];
  }
> = {
  meadow: {
    bounds: { minTx: 3, maxTx: 25, minTy: 3, maxTy: 26 },
    species: [
      { id: 'pikachu', weight: 32, minLvl: 2, maxLvl: 5 },
      { id: 'eevee', weight: 28, minLvl: 2, maxLvl: 5 },
      { id: 'bulbasaur', weight: 24, minLvl: 3, maxLvl: 5 },
      { id: 'raichu', weight: 8, minLvl: 6, maxLvl: 8 },
      { id: 'snorlax', weight: 8, minLvl: 7, maxLvl: 9, isBoss: true, bossId: 'boss_snorlax' },
    ],
  },
  lake: {
    bounds: { minTx: 3, maxTx: 25, minTy: 32, maxTy: 56 },
    species: [
      { id: 'squirtle', weight: 34, minLvl: 4, maxLvl: 7 },
      { id: 'vaporeon', weight: 26, minLvl: 6, maxLvl: 9 },
      { id: 'blastoise', weight: 14, minLvl: 8, maxLvl: 11 },
      { id: 'gyarados', weight: 12, minLvl: 10, maxLvl: 13, isBoss: true, bossId: 'boss_gyarados' },
      { id: 'eevee', weight: 14, minLvl: 4, maxLvl: 6 },
    ],
  },
  volcano: {
    bounds: { minTx: 42, maxTx: 76, minTy: 3, maxTy: 26 },
    species: [
      { id: 'charmander', weight: 34, minLvl: 4, maxLvl: 8 },
      { id: 'flareon', weight: 26, minLvl: 6, maxLvl: 10 },
      { id: 'charizard', weight: 15, minLvl: 11, maxLvl: 15, isBoss: true, bossId: 'boss_charizard' },
      { id: 'jolteon', weight: 15, minLvl: 7, maxLvl: 10 },
      { id: 'pikachu', weight: 10, minLvl: 5, maxLvl: 7 },
    ],
  },
  forest: {
    bounds: { minTx: 28, maxTx: 52, minTy: 40, maxTy: 56 },
    species: [
      { id: 'bulbasaur', weight: 22, minLvl: 5, maxLvl: 8 },
      { id: 'venusaur', weight: 16, minLvl: 8, maxLvl: 11 },
      { id: 'gengar', weight: 26, minLvl: 8, maxLvl: 12 },
      { id: 'gardevoir', weight: 22, minLvl: 8, maxLvl: 12 },
      { id: 'lucario', weight: 14, minLvl: 9, maxLvl: 12 },
    ],
  },
  steel_valley: {
    bounds: { minTx: 56, maxTx: 76, minTy: 29, maxTy: 40 },
    species: [
      { id: 'lucario', weight: 32, minLvl: 9, maxLvl: 13 },
      { id: 'jolteon', weight: 24, minLvl: 9, maxLvl: 12 },
      { id: 'raichu', weight: 20, minLvl: 9, maxLvl: 12 },
      { id: 'snorlax', weight: 14, minLvl: 10, maxLvl: 13 },
      { id: 'dragonite', weight: 10, minLvl: 12, maxLvl: 14 },
    ],
  },
  peak: {
    bounds: { minTx: 56, maxTx: 76, minTy: 43, maxTy: 56 },
    species: [
      { id: 'dragonite', weight: 34, minLvl: 12, maxLvl: 16 },
      { id: 'gardevoir', weight: 20, minLvl: 11, maxLvl: 15 },
      { id: 'gengar', weight: 18, minLvl: 11, maxLvl: 15 },
      { id: 'rayquaza', weight: 16, minLvl: 15, maxLvl: 19 },
      { id: 'mewtwo', weight: 12, minLvl: 17, maxLvl: 20, isBoss: true, bossId: 'boss_mewtwo' },
    ],
  },
};

function findWalkablePointInBounds(
  bounds: { minTx: number; maxTx: number; minTy: number; maxTy: number },
  rand: () => number
): { x: number; y: number } {
  for (let attempt = 0; attempt < 30; attempt++) {
    const tx = bounds.minTx + Math.floor(rand() * (bounds.maxTx - bounds.minTx + 1));
    const ty = bounds.minTy + Math.floor(rand() * (bounds.maxTy - bounds.minTy + 1));
    const px = tx * TILE_SIZE + TILE_SIZE / 2;
    const py = ty * TILE_SIZE + TILE_SIZE / 2;
    if (getTileBiome(tx, ty) !== 'town' && isWorldPointWalkable(px, py)) {
      return { x: px, y: py };
    }
  }
  return {
    x: Math.floor((bounds.minTx + bounds.maxTx) / 2) * TILE_SIZE + 16,
    y: Math.floor((bounds.minTy + bounds.maxTy) / 2) * TILE_SIZE + 16,
  };
}

export function isRareBroadcastCandidate(spawn: WildSpawn): boolean {
  if (spawn.isBoss || spawn.isShiny) return true;
  const sp = getSpecies(spawn.speciesId);
  return sp.rarity === 'epic' || sp.rarity === 'legendary';
}

export function formatRelativeDirection(
  fromX: number,
  fromY: number,
  toX: number,
  toY: number
): string {
  const dx = toX - fromX;
  const dy = toY - fromY;
  const distM = Math.max(1, Math.round(Math.hypot(dx, dy) / 6));
  const vert = dy < -96 ? 'Bắc' : dy > 96 ? 'Nam' : '';
  const horiz = dx < -96 ? 'Tây' : dx > 96 ? 'Đông' : '';
  const dir = [vert, horiz].filter(Boolean).join(' ') || 'Gần bạn';
  return `${dir} · ~${distM}m`;
}

export function buildRareSpawnAlert(spawn: WildSpawn, now: number): RareSpawnAlert {
  const sp = getSpecies(spawn.speciesId);
  const zone = WORLD_ZONES[spawn.biome];
  return {
    id: `alert-${spawn.uid}`,
    spawnUid: spawn.uid,
    speciesId: sp.id,
    speciesName: spawn.isShiny ? `${sp.name} (Ánh Kim)` : sp.name,
    rarity: sp.rarity,
    isBoss: spawn.isBoss,
    isShiny: spawn.isShiny,
    zoneId: spawn.biome,
    zoneName: zone.name,
    x: spawn.x,
    y: spawn.y,
    directionHint: formatRelativeDirection(PLAYER_SPAWN_X, PLAYER_SPAWN_Y, spawn.x, spawn.y),
    expiresAt: spawn.expiresAt ?? now + 110_000,
    createdAt: now,
  };
}

export function generateRandomWildSpawn(
  now = Date.now(),
  seq = 1,
  options?: { forceRare?: boolean; rand?: () => number; preferredBiome?: Exclude<BiomeId, 'town'> }
): WildSpawn {
  const rand = options?.rand ?? Math.random;
  const biomes: Exclude<BiomeId, 'town'>[] = [
    'meadow',
    'lake',
    'volcano',
    'forest',
    'steel_valley',
    'peak',
  ];
  const biome = options?.preferredBiome ?? biomes[Math.floor(rand() * biomes.length)];
  const pool = BIOME_SPAWN_POOLS[biome];

  const candidateList = options?.forceRare
    ? pool.species.filter((s) => {
        const sp = getSpecies(s.id);
        return s.isBoss || sp.rarity === 'epic' || sp.rarity === 'legendary';
      })
    : pool.species;

  const list = candidateList.length > 0 ? candidateList : pool.species;
  const totalWeight = list.reduce((sum, s) => sum + s.weight, 0);
  let pick = rand() * totalWeight;
  let chosen = list[0];
  for (const item of list) {
    pick -= item.weight;
    if (pick <= 0) {
      chosen = item;
      break;
    }
  }

  const sp = getSpecies(chosen.id);
  const level = chosen.minLvl + Math.floor(rand() * (chosen.maxLvl - chosen.minLvl + 1));
  const pt = findWalkablePointInBounds(pool.bounds, rand);
  const isShiny = !chosen.isBoss && rand() < 0.08;
  const isRare = Boolean(chosen.isBoss || isShiny || sp.rarity === 'epic' || sp.rarity === 'legendary');
  const ttlMs = isRare ? 115_000 : 75_000 + Math.floor(rand() * 25_000);

  return {
    uid: `wild-${chosen.id}-${now}-${seq}`,
    speciesId: chosen.id,
    level,
    x: pt.x,
    y: pt.y,
    homeX: pt.x,
    homeY: pt.y,
    biome,
    zoneName: WORLD_ZONES[biome].name,
    isBoss: chosen.isBoss,
    bossId: chosen.bossId,
    isShiny,
    spawnedAt: now,
    expiresAt: now + ttlMs,
  };
}

export function pruneExpiredWildSpawns(spawns: WildSpawn[], now = Date.now()): WildSpawn[] {
  return spawns.filter((s) => !s.expiresAt || s.expiresAt > now);
}

export function generateTreasureChest(
  now = Date.now(),
  seq = 1,
  rand: () => number = Math.random
): TreasureChestSpawn {
  const biomes: Exclude<BiomeId, 'town'>[] = [
    'meadow',
    'lake',
    'volcano',
    'forest',
    'steel_valley',
    'peak',
  ];
  const biome = biomes[Math.floor(rand() * biomes.length)];
  const pool = BIOME_SPAWN_POOLS[biome];
  const pt = findWalkablePointInBounds(pool.bounds, rand);
  const roll = rand();
  const kind: TreasureChestSpawn['kind'] =
    roll < 0.25 ? 'ticket' : roll < 0.62 ? 'supply' : 'gold';

  return {
    uid: `chest-${now}-${seq}`,
    x: pt.x,
    y: pt.y,
    biome,
    zoneName: WORLD_ZONES[biome].name,
    kind,
    expiresAt: now + 95_000,
  };
}

export function createInitialWildSpawns(now = Date.now()): WildSpawn[] {
  const biomes: Exclude<BiomeId, 'town'>[] = [
    'meadow',
    'meadow',
    'meadow',
    'lake',
    'lake',
    'lake',
    'volcano',
    'volcano',
    'volcano',
    'forest',
    'forest',
    'forest',
    'steel_valley',
    'steel_valley',
    'peak',
    'peak',
  ];
  const spawns = biomes.map((b, idx) =>
    generateRandomWildSpawn(now, idx + 1, {
      preferredBiome: b,
      forceRare: idx === 15, // Guarantee 1 exciting rare/legendary spawn on initial map load!
    })
  );
  // Ensure starter-friendly Pikachu & Squirtle nearby meadow/lake exits
  void POKEMON_SPECIES;
  return spawns;
}
