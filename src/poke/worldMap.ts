import { MAP_BUILDINGS } from './pokemonData.ts';
import type { BiomeId, MapBuilding, WildSpawn } from './types.ts';

export const TILE_SIZE = 32;
export const MAP_COLS = 48;
export const MAP_ROWS = 36;
export const WORLD_WIDTH = MAP_COLS * TILE_SIZE; // 1536
export const WORLD_HEIGHT = MAP_ROWS * TILE_SIZE; // 1152

export const PLAYER_SPAWN_X = 24 * TILE_SIZE;
export const PLAYER_SPAWN_Y = 18 * TILE_SIZE + 16;

export function getTileBiome(tx: number, ty: number): BiomeId {
  // Town plaza in center (tx 12..36, ty 12..25)
  if (tx >= 12 && tx <= 36 && ty >= 12 && ty <= 25) return 'town';
  if (tx < 24 && ty < 18) return 'meadow';
  if (tx >= 24 && ty < 18) return 'volcano';
  if (tx < 24 && ty >= 18) return 'lake';
  if (tx >= 36 && ty >= 18) return 'peak';
  return 'forest';
}

export function isTreeOrWallTile(tx: number, ty: number): boolean {
  if (tx <= 0 || ty <= 0 || tx >= MAP_COLS - 1 || ty >= MAP_ROWS - 1) return true;

  // Buildings footprints (leave doors walkable!)
  for (const b of MAP_BUILDINGS) {
    if (tx >= b.tx && tx < b.tx + b.tw && ty >= b.ty && ty < b.ty + b.th) {
      return true;
    }
  }

  // Water pond in Lake biome (bottom-left)
  if (tx >= 4 && tx <= 9 && ty >= 26 && ty <= 31) return true;

  // Scattered scenic trees/rocks outside town paths (never blocking main roads)
  const isMainRoad =
    (tx >= 22 && tx <= 25) || (ty >= 17 && ty <= 19) || (tx >= 17 && tx <= 31 && ty >= 16 && ty <= 24);
  if (isMainRoad) return false;

  const hash = (tx * 73 + ty * 137) % 29;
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
  let bestDist = 72;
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

export function createInitialWildSpawns(): WildSpawn[] {
  const candidates: Omit<WildSpawn, 'uid'>[] = [
    // Meadow (Top-Left)
    { speciesId: 'pikachu', level: 3, x: 8 * TILE_SIZE, y: 7 * TILE_SIZE, homeX: 8 * TILE_SIZE, homeY: 7 * TILE_SIZE, biome: 'meadow' },
    { speciesId: 'eevee', level: 2, x: 14 * TILE_SIZE, y: 5 * TILE_SIZE, homeX: 14 * TILE_SIZE, homeY: 5 * TILE_SIZE, biome: 'meadow' },
    { speciesId: 'bulbasaur', level: 3, x: 5 * TILE_SIZE, y: 12 * TILE_SIZE, homeX: 5 * TILE_SIZE, homeY: 12 * TILE_SIZE, biome: 'meadow' },
    { speciesId: 'snorlax', level: 6, x: 10 * TILE_SIZE, y: 4 * TILE_SIZE, homeX: 10 * TILE_SIZE, homeY: 4 * TILE_SIZE, biome: 'meadow', isBoss: true, bossId: 'boss_snorlax' },
    // Lake (Bottom-Left)
    { speciesId: 'squirtle', level: 4, x: 11 * TILE_SIZE, y: 27 * TILE_SIZE, homeX: 11 * TILE_SIZE, homeY: 27 * TILE_SIZE, biome: 'lake' },
    { speciesId: 'vaporeon', level: 6, x: 6 * TILE_SIZE, y: 24 * TILE_SIZE, homeX: 6 * TILE_SIZE, homeY: 24 * TILE_SIZE, biome: 'lake' },
    { speciesId: 'gyarados', level: 10, x: 12 * TILE_SIZE, y: 32 * TILE_SIZE, homeX: 12 * TILE_SIZE, homeY: 32 * TILE_SIZE, biome: 'lake', isBoss: true, bossId: 'boss_gyarados' },
    // Volcano (Top-Right)
    { speciesId: 'charmander', level: 4, x: 32 * TILE_SIZE, y: 7 * TILE_SIZE, homeX: 32 * TILE_SIZE, homeY: 7 * TILE_SIZE, biome: 'volcano' },
    { speciesId: 'flareon', level: 7, x: 40 * TILE_SIZE, y: 6 * TILE_SIZE, homeX: 40 * TILE_SIZE, homeY: 6 * TILE_SIZE, biome: 'volcano' },
    { speciesId: 'charizard', level: 14, x: 42 * TILE_SIZE, y: 11 * TILE_SIZE, homeX: 42 * TILE_SIZE, homeY: 11 * TILE_SIZE, biome: 'volcano', isBoss: true, bossId: 'boss_charizard' },
    // Forest (Bottom-Center)
    { speciesId: 'gengar', level: 8, x: 26 * TILE_SIZE, y: 30 * TILE_SIZE, homeX: 26 * TILE_SIZE, homeY: 30 * TILE_SIZE, biome: 'forest' },
    { speciesId: 'gardevoir', level: 8, x: 31 * TILE_SIZE, y: 28 * TILE_SIZE, homeX: 31 * TILE_SIZE, homeY: 28 * TILE_SIZE, biome: 'forest' },
    { speciesId: 'lucario', level: 9, x: 21 * TILE_SIZE, y: 31 * TILE_SIZE, homeX: 21 * TILE_SIZE, homeY: 31 * TILE_SIZE, biome: 'forest' },
    // Dragon Peak (Bottom-Right)
    { speciesId: 'dragonite', level: 13, x: 41 * TILE_SIZE, y: 26 * TILE_SIZE, homeX: 41 * TILE_SIZE, homeY: 26 * TILE_SIZE, biome: 'peak' },
    { speciesId: 'rayquaza', level: 16, x: 43 * TILE_SIZE, y: 31 * TILE_SIZE, homeX: 43 * TILE_SIZE, homeY: 31 * TILE_SIZE, biome: 'peak' },
    { speciesId: 'mewtwo', level: 18, x: 38 * TILE_SIZE, y: 32 * TILE_SIZE, homeX: 38 * TILE_SIZE, homeY: 32 * TILE_SIZE, biome: 'peak', isBoss: true, bossId: 'boss_mewtwo' },
  ];

  return candidates.map((c, i) => ({
    ...c,
    uid: `wild-${c.speciesId}-${i}`,
  }));
}
