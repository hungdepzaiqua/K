import { useEffect, useRef, useState } from 'react';
import { MAP_BUILDINGS, WORLD_ZONES, getPetEffectStyle, getSpecies } from '../../poke/pokemonData';
import { getPokeSpriteCanvas } from '../../poke/pokemonSprites';
import type {
  CoopMemberSummary,
  MapBuilding,
  TreasureChestSpawn,
  WildSpawn,
  ZoneDef,
} from '../../poke/types';
import {
  MAP_COLS,
  MAP_ROWS,
  PLAYER_SPAWN_X,
  PLAYER_SPAWN_Y,
  TILE_SIZE,
  WORLD_HEIGHT,
  WORLD_SIGNPOSTS,
  WORLD_WIDTH,
  findNearbyBuilding,
  getTileBiome,
  getZoneAtPoint,
  isFountainTile,
  isLavaPoolTile,
  isTreeOrWallTile,
  isWaterPondTile,
  isWorldPointWalkable,
} from '../../poke/worldMap';

interface OpenWorldCanvasProps {
  playerName: string;
  leadSpeciesId: string;
  leadIsShiny?: boolean;
  wildSpawns: WildSpawn[];
  chests: TreasureChestSpawn[];
  coopMembers: CoopMemberSummary[];
  localPlayerId: string;
  localEmote?: { text: string; ts: number } | null;
  compassTarget?: { x: number; y: number; label: string; autoWalkSeq?: number } | null;
  paused: boolean;
  onMoveBroadcast?: (x: number, y: number, dir: 'up' | 'down' | 'left' | 'right') => void;
  onZoneChange?: (zone: ZoneDef) => void;
  onEngageWild: (spawn: WildSpawn) => void;
  onCollectChest: (chest: TreasureChestSpawn) => void;
  onEnterBuilding: (buildingId: MapBuilding['id']) => void;
}

function drawPetParticles(
  ctx: CanvasRenderingContext2D,
  speciesId: string,
  cx: number,
  cy: number,
  tSec: number,
  isShiny = false,
  scale = 1
) {
  const fx = getPetEffectStyle(speciesId);
  // Ambient glow ring under pet
  ctx.save();
  ctx.fillStyle = isShiny ? 'rgba(250, 204, 21, 0.34)' : fx.auraColor;
  ctx.beginPath();
  ctx.ellipse(cx, cy + 12 * scale, 16 * scale, 7 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  const color = isShiny ? '#fef08a' : fx.sparkColor;
  ctx.fillStyle = color;
  ctx.strokeStyle = color;

  for (let i = 0; i < 4; i++) {
    const phase = tSec * 2.4 + i * 1.57;
    const ox = Math.cos(phase) * 16 * scale;
    const oy = Math.sin(phase * 1.3) * 10 * scale - ((tSec * 14 + i * 7) % 14);

    if (fx.particleKind === 'bolt') {
      ctx.fillRect(cx + ox - 1, cy + oy - 3, 2, 6);
      ctx.fillRect(cx + ox - 3, cy + oy - 1, 6, 2);
    } else if (fx.particleKind === 'ember') {
      ctx.fillRect(cx + ox * 0.7, cy + oy - 4, 3, 4);
    } else if (fx.particleKind === 'bubble') {
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(cx + ox * 0.85, cy + oy, 2.5, 0, Math.PI * 2);
      ctx.stroke();
    } else if (fx.particleKind === 'leaf') {
      ctx.fillRect(cx + ox, cy + oy, 4, 2);
    } else if (fx.particleKind === 'shadow') {
      ctx.globalAlpha = 0.65;
      ctx.beginPath();
      ctx.arc(cx + ox, cy + oy, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    } else {
      ctx.fillRect(cx + ox - 1.5, cy + oy - 1.5, 3, 3);
    }
  }
  ctx.restore();
}

function buildStaticWorldCache(): HTMLCanvasElement {
  const off = document.createElement('canvas');
  off.width = WORLD_WIDTH;
  off.height = WORLD_HEIGHT;
  const ctx = off.getContext('2d');
  if (!ctx) return off;
  ctx.imageSmoothingEnabled = false;

  for (let ty = 0; ty < MAP_ROWS; ty++) {
    for (let tx = 0; tx < MAP_COLS; tx++) {
      const px = tx * TILE_SIZE;
      const py = ty * TILE_SIZE;
      const biome = getTileBiome(tx, ty);
      const checker = (tx + ty) % 2 === 0;
      const hash = (tx * 37 + ty * 97) % 19;

      if (biome === 'town') {
        ctx.fillStyle = checker ? '#cbd5e1' : '#bcc8d8';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.08)';
        ctx.fillRect(px, py + TILE_SIZE - 2, TILE_SIZE, 2);
        ctx.fillRect(px + TILE_SIZE - 2, py, 2, TILE_SIZE);
        if (hash === 0) {
          ctx.fillStyle = '#94a3b8';
          ctx.fillRect(px + 6, py + 6, 4, 4);
        }
      } else if (biome === 'meadow') {
        ctx.fillStyle = checker ? '#228b4c' : '#1d7a42';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        if (hash < 4) {
          ctx.fillStyle = '#4ade80';
          ctx.fillRect(px + 6, py + 16, 2, 5);
          ctx.fillRect(px + 10, py + 14, 2, 7);
        }
        if ((tx * 13 + ty * 7) % 8 === 0) {
          ctx.fillStyle = '#fde047';
          ctx.fillRect(px + 9, py + 10, 4, 4);
          ctx.fillStyle = '#f472b6';
          ctx.fillRect(px + 20, py + 21, 4, 4);
        }
      } else if (biome === 'lake') {
        ctx.fillStyle = checker ? '#1b6ca0' : '#165e8c';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        if (isWaterPondTile(tx, ty)) {
          ctx.fillStyle = checker ? '#0284c7' : '#0369a1';
          ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
          ctx.fillStyle = 'rgba(186, 230, 253, 0.35)';
          ctx.fillRect(px + 6, py + 10, 12, 2);
        } else if (hash % 5 === 0) {
          ctx.fillStyle = '#38bdf8';
          ctx.fillRect(px + 12, py + 14, 5, 3);
        }
      } else if (biome === 'volcano') {
        ctx.fillStyle = checker ? '#481a1a' : '#3d1515';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        if (isLavaPoolTile(tx, ty)) {
          ctx.fillStyle = checker ? '#ea580c' : '#dc2626';
          ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
          ctx.fillStyle = '#fde047';
          ctx.fillRect(px + 8, py + 12, 8, 4);
        } else if ((tx * 17 + ty * 31) % 11 === 0) {
          ctx.fillStyle = '#f97316';
          ctx.fillRect(px + 11, py + 14, 7, 3);
        }
      } else if (biome === 'steel_valley') {
        ctx.fillStyle = checker ? '#334155' : '#293548';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = 'rgba(148, 163, 184, 0.16)';
        ctx.fillRect(px + 2, py + 2, TILE_SIZE - 4, 2);
        if (hash === 2) {
          ctx.fillStyle = '#38bdf8';
          ctx.fillRect(px + 13, py + 13, 6, 6);
        }
      } else if (biome === 'peak') {
        ctx.fillStyle = checker ? '#312e59' : '#262348';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        if (hash < 3) {
          ctx.fillStyle = '#a78bfa';
          ctx.fillRect(px + 12, py + 8, 6, 10);
        }
      } else {
        ctx.fillStyle = checker ? '#164e32' : '#13422a';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        if (hash < 3) {
          ctx.fillStyle = '#c084fc';
          ctx.fillRect(px + 10, py + 14, 5, 4);
          ctx.fillStyle = '#e9d5ff';
          ctx.fillRect(px + 11, py + 12, 3, 2);
        }
      }

      // Main crossroads paved stone paths
      if ((tx >= 38 && tx <= 41) || (ty >= 29 && ty <= 31)) {
        ctx.fillStyle = checker ? '#e2c799' : '#d5b784';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = 'rgba(120, 53, 15, 0.14)';
        ctx.fillRect(px, py + TILE_SIZE - 2, TILE_SIZE, 2);
      }

      // Central town fountain
      if (isFountainTile(tx, ty)) {
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = '#0ea5e9';
        ctx.fillRect(px + 4, py + 4, TILE_SIZE - 8, TILE_SIZE - 8);
        ctx.fillStyle = '#e0f2fe';
        ctx.fillRect(px + 10, py + 10, 6, 4);
      }

      // Trees / Rocks / Crystal Pillars
      if (
        isTreeOrWallTile(tx, ty) &&
        !isWaterPondTile(tx, ty) &&
        !isLavaPoolTile(tx, ty) &&
        !isFountainTile(tx, ty)
      ) {
        const insideBuilding = MAP_BUILDINGS.some(
          (b) => tx >= b.tx && tx < b.tx + b.tw && ty >= b.ty && ty < b.ty + b.th
        );
        if (!insideBuilding) {
          ctx.fillStyle = 'rgba(0,0,0,0.28)';
          ctx.fillRect(px + 6, py + 25, 20, 6);
          if (biome === 'steel_valley' || biome === 'peak') {
            ctx.fillStyle = biome === 'peak' ? '#4c1d95' : '#475569';
            ctx.fillRect(px + 6, py + 4, 20, 24);
            ctx.fillStyle = biome === 'peak' ? '#a78bfa' : '#94a3b8';
            ctx.fillRect(px + 9, py + 6, 14, 10);
          } else {
            ctx.fillStyle = '#78350f';
            ctx.fillRect(px + 11, py + 18, 10, 12);
            ctx.fillStyle = biome === 'volcano' ? '#7c2d12' : biome === 'forest' ? '#3b0764' : '#14532d';
            ctx.fillRect(px + 4, py + 3, 24, 18);
            ctx.fillStyle = biome === 'volcano' ? '#ea580c' : biome === 'forest' ? '#9333ea' : '#22c55e';
            ctx.fillRect(px + 7, py + 6, 18, 10);
          }
        }
      }
    }
  }

  // Town Streetlamps
  const lampCoords = [
    [34, 29],
    [46, 29],
    [34, 31],
    [46, 31],
    [39, 25],
    [40, 35],
  ];
  for (const [lx, ly] of lampCoords) {
    const px = lx * TILE_SIZE + 12;
    const py = ly * TILE_SIZE + 4;
    ctx.fillStyle = '#334155';
    ctx.fillRect(px + 2, py + 8, 4, 16);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(px, py + 2, 8, 7);
  }

  // Directional Signposts
  for (const sign of WORLD_SIGNPOSTS) {
    const sx = sign.tx * TILE_SIZE;
    const sy = sign.ty * TILE_SIZE;
    ctx.fillStyle = '#78350f';
    ctx.fillRect(sx + 13, sy + 14, 6, 14);
    ctx.fillStyle = '#b45309';
    ctx.fillRect(sx + 2, sy + 4, 28, 12);
    ctx.strokeStyle = sign.accent;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(sx + 2, sy + 4, 28, 12);
    ctx.font = 'bold 10px "Be Vietnam Pro", sans-serif';
    ctx.textAlign = 'center';
    const w = ctx.measureText(sign.label).width + 12;
    ctx.fillStyle = 'rgba(13, 19, 33, 0.88)';
    ctx.fillRect(sx + 16 - w / 2, sy - 16, w, 16);
    ctx.fillStyle = sign.accent;
    ctx.fillText(sign.label, sx + 16, sy - 4);
  }

  // Buildings
  for (const b of MAP_BUILDINGS) {
    const bx = b.tx * TILE_SIZE;
    const by = b.ty * TILE_SIZE;
    const bw = b.tw * TILE_SIZE;
    const bh = b.th * TILE_SIZE;

    ctx.fillStyle = 'rgba(0,0,0,0.38)';
    ctx.fillRect(bx + 4, by + 8, bw, bh);

    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(bx, by + 26, bw, bh - 26);
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2;
    ctx.strokeRect(bx, by + 26, bw, bh - 26);

    ctx.fillStyle = b.accent;
    ctx.fillRect(bx - 4, by, bw + 8, 30);
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(bx - 4, by + 24, bw + 8, 6);

    const doorPx = b.doorTx * TILE_SIZE + 4;
    const doorPy = by + bh - 28;
    ctx.fillStyle = '#334155';
    ctx.fillRect(doorPx, doorPy, 24, 28);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(doorPx + 18, doorPy + 14, 4, 4);

    if (b.id === 'nurse_house') {
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(bx + bw / 2 - 9, by + 9, 18, 6);
      ctx.fillRect(bx + bw / 2 - 3, by + 3, 6, 18);
      const nurseSpr = getPokeSpriteCanvas('nurse_joy', 0);
      if (nurseSpr) ctx.drawImage(nurseSpr, doorPx - 26, doorPy - 4, 28, 28);
    }

    ctx.font = 'bold 12px "Chakra Petch", sans-serif';
    ctx.textAlign = 'center';
    const labelW = Math.max(bw + 16, ctx.measureText(b.name).width + 16);
    ctx.fillStyle = 'rgba(13, 19, 33, 0.9)';
    ctx.fillRect(bx + bw / 2 - labelW / 2, by - 22, labelW, 20);
    ctx.strokeStyle = b.accent;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(bx + bw / 2 - labelW / 2, by - 22, labelW, 20);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(b.name, bx + bw / 2, by - 8);
  }

  return off;
}

export function OpenWorldCanvas({
  playerName,
  leadSpeciesId,
  leadIsShiny = false,
  wildSpawns,
  chests,
  coopMembers,
  localPlayerId,
  localEmote = null,
  compassTarget = null,
  paused,
  onMoveBroadcast,
  onZoneChange,
  onEngageWild,
  onCollectChest,
  onEnterBuilding,
}: OpenWorldCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const posRef = useRef({
    x: PLAYER_SPAWN_X,
    y: PLAYER_SPAWN_Y,
    dir: 'down' as 'up' | 'down' | 'left' | 'right',
  });
  const keysRef = useRef<Set<string>>(new Set());
  const joyRef = useRef({ active: false, dx: 0, dy: 0 });
  const tapTargetRef = useRef<{ x: number; y: number } | null>(null);
  const lastSyncRef = useRef(0);
  const lastZoneIdRef = useRef<string>('town');

  const [nearbyBuilding, setNearbyBuilding] = useState<MapBuilding | null>(null);
  const [nearbyWild, setNearbyWild] = useState<WildSpawn | null>(null);
  const [nearbyChest, setNearbyChest] = useState<TreasureChestSpawn | null>(null);
  const [showMinimap, setShowMinimap] = useState(true);

  const propsRef = useRef({
    playerName,
    leadSpeciesId,
    leadIsShiny,
    wildSpawns,
    chests,
    coopMembers,
    localPlayerId,
    localEmote,
    compassTarget,
    paused,
    showMinimap,
    onMoveBroadcast,
    onZoneChange,
    onEngageWild,
    onCollectChest,
    onEnterBuilding,
  });
  propsRef.current = {
    playerName,
    leadSpeciesId,
    leadIsShiny,
    wildSpawns,
    chests,
    coopMembers,
    localPlayerId,
    localEmote,
    compassTarget,
    paused,
    showMinimap,
    onMoveBroadcast,
    onZoneChange,
    onEngageWild,
    onCollectChest,
    onEnterBuilding,
  };

  // Trigger auto-walk when user clicks "Định Vị" on a rare spawn alert
  useEffect(() => {
    if (compassTarget && compassTarget.autoWalkSeq) {
      tapTargetRef.current = { x: compassTarget.x, y: compassTarget.y };
    }
  }, [compassTarget]);

  const wildPositionsRef = useRef<Map<string, { x: number; y: number; phase: number }>>(new Map());
  useEffect(() => {
    const activeSet = new Set(wildSpawns.map((w) => w.uid));
    for (const k of wildPositionsRef.current.keys()) {
      if (!activeSet.has(k)) wildPositionsRef.current.delete(k);
    }
    for (const w of wildSpawns) {
      if (!wildPositionsRef.current.has(w.uid)) {
        wildPositionsRef.current.set(w.uid, { x: w.x, y: w.y, phase: Math.random() * Math.PI * 2 });
      }
    }
  }, [wildSpawns]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'w', 'a', 's', 'd', 'W', 'A', 'S', 'D'].includes(e.key)) {
        keysRef.current.add(e.key.toLowerCase());
        tapTargetRef.current = null;
      }
      if (e.key === ' ' || e.key === 'e' || e.key === 'E') {
        for (const ch of propsRef.current.chests) {
          if (Math.hypot(posRef.current.x - ch.x, posRef.current.y - ch.y) < 58) {
            propsRef.current.onCollectChest(ch);
            return;
          }
        }
        const b = findNearbyBuilding(posRef.current.x, posRef.current.y);
        if (b) {
          propsRef.current.onEnterBuilding(b.id);
          return;
        }
        for (const w of propsRef.current.wildSpawns) {
          const wp = wildPositionsRef.current.get(w.uid) ?? w;
          if (Math.hypot(posRef.current.x - wp.x, posRef.current.y - wp.y) < 62) {
            propsRef.current.onEngageWild(w);
            return;
          }
        }
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.key.toLowerCase());
    };
    const clearInputs = () => {
      keysRef.current.clear();
      joyRef.current.active = false;
      joyRef.current.dx = 0;
      joyRef.current.dy = 0;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearInputs);
    document.addEventListener('visibilitychange', clearInputs);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearInputs);
      document.removeEventListener('visibilitychange', clearInputs);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const worldCache = buildStaticWorldCache();

    const resize = () => {
      canvas.width = Math.max(1, window.innerWidth);
      canvas.height = Math.max(1, window.innerHeight);
    };
    resize();
    window.addEventListener('resize', resize);

    let raf = 0;
    let lastTs = performance.now();
    let lastDraw = 0;
    let uiCheckAcc = 0;

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (now - lastDraw < 32) return;
      lastDraw = now;
      const rawDt = (now - lastTs) / 1000;
      lastTs = now;
      const dt = Math.min(0.05, Math.max(0.001, rawDt));
      const tSec = now / 1000;
      const wallNow = Date.now();

      if (!propsRef.current.paused) {
        let vx = 0;
        let vy = 0;
        const keys = keysRef.current;
        if (keys.has('arrowleft') || keys.has('a')) vx -= 1;
        if (keys.has('arrowright') || keys.has('d')) vx += 1;
        if (keys.has('arrowup') || keys.has('w')) vy -= 1;
        if (keys.has('arrowdown') || keys.has('s')) vy += 1;

        if (joyRef.current.active) {
          vx = joyRef.current.dx;
          vy = joyRef.current.dy;
        } else if (vx === 0 && vy === 0 && tapTargetRef.current) {
          const dx = tapTargetRef.current.x - posRef.current.x;
          const dy = tapTargetRef.current.y - posRef.current.y;
          const d = Math.hypot(dx, dy);
          if (d < 8) {
            tapTargetRef.current = null;
          } else {
            vx = dx / d;
            vy = dy / d;
          }
        }

        const mag = Math.hypot(vx, vy);
        if (mag > 0.05) {
          const speed = 200;
          const nx = (vx / Math.max(1, mag)) * speed * dt;
          const ny = (vy / Math.max(1, mag)) * speed * dt;
          if (Math.abs(nx) >= Math.abs(ny)) {
            posRef.current.dir = nx > 0 ? 'right' : 'left';
          } else {
            posRef.current.dir = ny > 0 ? 'down' : 'up';
          }
          if (isWorldPointWalkable(posRef.current.x + nx, posRef.current.y)) {
            posRef.current.x += nx;
          }
          if (isWorldPointWalkable(posRef.current.x, posRef.current.y + ny)) {
            posRef.current.y += ny;
          }

          if (now - lastSyncRef.current > 120) {
            lastSyncRef.current = now;
            propsRef.current.onMoveBroadcast?.(posRef.current.x, posRef.current.y, posRef.current.dir);
          }
        }

        for (const w of propsRef.current.wildSpawns) {
          const st = wildPositionsRef.current.get(w.uid);
          if (st) {
            st.x = w.homeX + Math.sin(tSec * 0.7 + st.phase) * 26;
            st.y = w.homeY + Math.cos(tSec * 0.55 + st.phase) * 18;
          }
        }

        uiCheckAcc += dt;
        if (uiCheckAcc > 0.14) {
          uiCheckAcc = 0;
          const z = getZoneAtPoint(posRef.current.x, posRef.current.y);
          if (z.id !== lastZoneIdRef.current) {
            lastZoneIdRef.current = z.id;
            propsRef.current.onZoneChange?.(z);
          }

          const b = findNearbyBuilding(posRef.current.x, posRef.current.y);
          setNearbyBuilding((prev) => (prev?.id === b?.id ? prev : b));

          let foundChest: TreasureChestSpawn | null = null;
          for (const ch of propsRef.current.chests) {
            if (Math.hypot(posRef.current.x - ch.x, posRef.current.y - ch.y) < 54) {
              foundChest = ch;
              break;
            }
          }
          setNearbyChest((prev) => (prev?.uid === foundChest?.uid ? prev : foundChest));

          let foundWild: WildSpawn | null = null;
          for (const w of propsRef.current.wildSpawns) {
            const wp = wildPositionsRef.current.get(w.uid) ?? w;
            if (Math.hypot(posRef.current.x - wp.x, posRef.current.y - wp.y) < 62) {
              foundWild = w;
              break;
            }
          }
          setNearbyWild((prev) => (prev?.uid === foundWild?.uid ? prev : foundWild));
        }
      }

      const viewW = canvas.width;
      const viewH = canvas.height;

      ctx.save();
      ctx.imageSmoothingEnabled = false;

      const camX = Math.max(0, Math.min(WORLD_WIDTH - viewW, posRef.current.x - viewW / 2));
      const camY = Math.max(0, Math.min(WORLD_HEIGHT - viewH, posRef.current.y - viewH / 2));
      const sx = Math.floor(camX);
      const sy = Math.floor(camY);
      const sw = Math.min(WORLD_WIDTH - sx, Math.ceil(viewW));
      const sh = Math.min(WORLD_HEIGHT - sy, Math.ceil(viewH));

      ctx.fillStyle = '#0d1321';
      ctx.fillRect(0, 0, viewW, viewH);

      if (sw > 0 && sh > 0) {
        ctx.drawImage(worldCache, sx, sy, sw, sh, 0, 0, sw, sh);
      }

      ctx.translate(-sx, -sy);
      const animFrame = Math.floor(tSec * 3.5) % 2;

      // Animated water/fountain sparkle
      const fCx = 40 * TILE_SIZE;
      const fCy = 28 * TILE_SIZE;
      if (fCx > sx - 60 && fCx < sx + viewW + 60 && fCy > sy - 60 && fCy < sy + viewH + 60) {
        ctx.fillStyle = 'rgba(186, 230, 253, 0.75)';
        const jetY = -8 - Math.abs(Math.sin(tSec * 5)) * 10;
        ctx.fillRect(fCx - 3, fCy + jetY, 6, 8);
      }

      // Treasure Chests
      for (const ch of propsRef.current.chests) {
        if (ch.x < sx - 60 || ch.x > sx + viewW + 60 || ch.y < sy - 60 || ch.y > sy + viewH + 60) continue;
        const bob = Math.sin(tSec * 4) * 3;
        ctx.fillStyle = 'rgba(250, 204, 21, 0.28)';
        ctx.beginPath();
        ctx.arc(ch.x, ch.y, 18 + Math.sin(tSec * 5) * 2, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#78350f';
        ctx.fillRect(ch.x - 13, ch.y - 10 + bob, 26, 20);
        ctx.fillStyle = ch.kind === 'ticket' ? '#c084fc' : ch.kind === 'supply' ? '#38bdf8' : '#facc15';
        ctx.fillRect(ch.x - 13, ch.y - 10 + bob, 26, 6);
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(ch.x - 3, ch.y - 6 + bob, 6, 6);

        ctx.font = 'bold 10px "Be Vietnam Pro", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#fef08a';
        ctx.fillText('Rương Báu', ch.x, ch.y - 16 + bob);
      }

      // Wild & Boss Pokemon with per-pet effects + expiry countdown
      for (const w of propsRef.current.wildSpawns) {
        const wp = wildPositionsRef.current.get(w.uid) ?? w;
        if (wp.x < sx - 80 || wp.x > sx + viewW + 80 || wp.y < sy - 80 || wp.y > sy + viewH + 80) continue;
        const sp = getSpecies(w.speciesId);
        const spr = getPokeSpriteCanvas(w.speciesId, animFrame, Boolean(w.isShiny));
        const sz = w.isBoss ? 56 : 40;

        drawPetParticles(ctx, w.speciesId, wp.x, wp.y, tSec, Boolean(w.isShiny), w.isBoss ? 1.3 : 1);

        if (w.isBoss || sp.rarity === 'legendary' || w.isShiny) {
          ctx.strokeStyle = w.isShiny ? '#fef08a' : w.isBoss ? '#f97316' : '#c084fc';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(wp.x, wp.y + 4, 25 + Math.sin(tSec * 4) * 3, 0, Math.PI * 2);
          ctx.stroke();
        }

        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        ctx.fillRect(wp.x - sz * 0.35, wp.y + sz * 0.3, sz * 0.7, 7);

        if (spr) {
          ctx.drawImage(spr, wp.x - sz / 2, wp.y - sz / 2, sz, sz);
        }

        ctx.font = 'bold 11px "Be Vietnam Pro", sans-serif';
        ctx.textAlign = 'center';
        const prefix = w.isShiny ? '★ ' : w.isBoss ? 'BOSS ' : '';
        const tag = `${prefix}${sp.name} Lv.${w.level}`;
        const tw = ctx.measureText(tag).width + 10;
        ctx.fillStyle = w.isShiny
          ? 'rgba(133, 77, 14, 0.92)'
          : w.isBoss
            ? 'rgba(124, 45, 18, 0.92)'
            : 'rgba(15, 23, 42, 0.85)';
        ctx.fillRect(wp.x - tw / 2, wp.y - sz / 2 - 20, tw, 15);
        ctx.fillStyle = w.isShiny || w.isBoss ? '#fde047' : '#e2e8f0';
        ctx.fillText(tag, wp.x, wp.y - sz / 2 - 9);

        // Despawn timer indicator when < 30s remaining
        if (w.expiresAt) {
          const remSec = Math.max(0, Math.ceil((w.expiresAt - wallNow) / 1000));
          if (remSec <= 30) {
            const pct = Math.min(1, remSec / 30);
            ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
            ctx.fillRect(wp.x - 16, wp.y + sz * 0.3 + 9, 32, 4);
            ctx.fillStyle = remSec <= 10 ? '#ef4444' : '#fbbf24';
            ctx.fillRect(wp.x - 16, wp.y + sz * 0.3 + 9, 32 * pct, 4);
          }
        }
      }

      // Other Players on the Shared World Map
      for (const member of propsRef.current.coopMembers) {
        if (member.playerId === propsRef.current.localPlayerId) continue;
        const buddyId = member.avatarSpecies || 'pikachu';
        drawPetParticles(ctx, buddyId, member.x - 20, member.y + 2, tSec, false, 0.78);
        const tSpr = getPokeSpriteCanvas('trainer', animFrame);
        const buddy = getPokeSpriteCanvas(buddyId, animFrame);
        if (buddy) ctx.drawImage(buddy, member.x - 34, member.y - 12, 28, 28);
        if (tSpr) ctx.drawImage(tSpr, member.x - 18, member.y - 22, 36, 36);

        ctx.font = 'bold 11px "Be Vietnam Pro", sans-serif';
        ctx.textAlign = 'center';
        const mwTag = Math.max(58, ctx.measureText(member.name).width + 12);
        ctx.fillStyle = 'rgba(30, 58, 138, 0.9)';
        ctx.fillRect(member.x - mwTag / 2, member.y - 38, mwTag, 15);
        ctx.fillStyle = '#93c5fd';
        ctx.fillText(member.name, member.x, member.y - 27);

        if (member.emote && wallNow - member.emote.ts < 4500) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
          ctx.fillRect(member.x - 16, member.y - 62, 32, 20);
          ctx.font = '14px sans-serif';
          ctx.fillStyle = '#0f172a';
          ctx.fillText(member.emote.text, member.x, member.y - 47);
        }
      }

      // Local Player + Lead Buddy with Per-Pet Aura & Particles
      const px = posRef.current.x;
      const py = posRef.current.y;
      drawPetParticles(ctx, propsRef.current.leadSpeciesId, px - 24, py + 4, tSec, propsRef.current.leadIsShiny, 0.9);
      const buddySpr = getPokeSpriteCanvas(propsRef.current.leadSpeciesId, animFrame, propsRef.current.leadIsShiny);
      const trainerSpr = getPokeSpriteCanvas('trainer', animFrame);
      if (buddySpr) ctx.drawImage(buddySpr, px - 40, py - 12, 30, 30);
      ctx.fillStyle = 'rgba(0,0,0,0.38)';
      ctx.fillRect(px - 12, py + 12, 24, 7);
      if (trainerSpr) ctx.drawImage(trainerSpr, px - 18, py - 24, 38, 38);

      ctx.font = 'bold 12px "Chakra Petch", sans-serif';
      ctx.textAlign = 'center';
      const pName = propsRef.current.playerName;
      const pwTag = Math.max(72, ctx.measureText(pName).width + 14);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
      ctx.fillRect(px - pwTag / 2, py - 42, pwTag, 16);
      ctx.fillStyle = '#fde047';
      ctx.fillText(pName, px, py - 30);

      if (propsRef.current.localEmote && wallNow - propsRef.current.localEmote.ts < 4500) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
        ctx.fillRect(px - 16, py - 66, 32, 20);
        ctx.font = '14px sans-serif';
        ctx.fillStyle = '#0f172a';
        ctx.fillText(propsRef.current.localEmote.text, px, py - 51);
      }

      // Compass Target Beacon
      if (propsRef.current.compassTarget) {
        const ct = propsRef.current.compassTarget;
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(ct.x, ct.y, 18 + Math.sin(tSec * 6) * 5, 0, Math.PI * 2);
        ctx.stroke();

        const dx = ct.x - px;
        const dy = ct.y - py;
        const dist = Math.hypot(dx, dy);
        if (dist > 70) {
          const ang = Math.atan2(dy, dx);
          const ax = px + Math.cos(ang) * 44;
          const ay = py + Math.sin(ang) * 44;
          ctx.fillStyle = '#fde047';
          ctx.beginPath();
          ctx.arc(ax, ay, 5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (tapTargetRef.current) {
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(tapTargetRef.current.x, tapTargetRef.current.y, 10 + Math.sin(tSec * 8) * 3, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.restore();

      // Compact Corner Minimap (Top-Right under Menu button)
      if (propsRef.current.showMinimap && viewW >= 340) {
        const mw = viewW < 640 ? 80 : 128;
        const mh = Math.round((mw * WORLD_HEIGHT) / WORLD_WIDTH);
        const mx = viewW - mw - 10;
        const my = viewW < 640 ? 60 : 68;
        ctx.save();
        ctx.fillStyle = 'rgba(9, 14, 28, 0.85)';
        ctx.fillRect(mx, my, mw, mh);
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.65)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(mx, my, mw, mh);

        const scaleX = mw / WORLD_WIDTH;
        const scaleY = mh / WORLD_HEIGHT;

        // Zone color quadrants on minimap
        const zoneRects: { x: number; y: number; w: number; h: number; c: string }[] = [
          { x: 0, y: 0, w: 0.5, h: 0.5, c: 'rgba(74, 222, 128, 0.22)' },
          { x: 0.5, y: 0, w: 0.5, h: 0.5, c: 'rgba(251, 146, 60, 0.22)' },
          { x: 0, y: 0.5, w: 0.35, h: 0.5, c: 'rgba(56, 189, 248, 0.22)' },
          { x: 0.35, y: 0.5, w: 0.32, h: 0.5, c: 'rgba(192, 132, 252, 0.22)' },
          { x: 0.67, y: 0.5, w: 0.33, h: 0.2, c: 'rgba(148, 163, 184, 0.22)' },
          { x: 0.67, y: 0.7, w: 0.33, h: 0.3, c: 'rgba(167, 139, 250, 0.28)' },
          { x: 0.34, y: 0.38, w: 0.32, h: 0.24, c: 'rgba(253, 224, 71, 0.24)' },
        ];
        for (const zr of zoneRects) {
          ctx.fillStyle = zr.c;
          ctx.fillRect(mx + zr.x * mw, my + zr.y * mh, zr.w * mw, zr.h * mh);
        }

        // Chest dots
        ctx.fillStyle = '#fde047';
        for (const ch of propsRef.current.chests) {
          ctx.fillRect(mx + ch.x * scaleX - 1, my + ch.y * scaleY - 1, 2.5, 2.5);
        }

        // Rare wild dots
        for (const w of propsRef.current.wildSpawns) {
          const sp = getSpecies(w.speciesId);
          if (w.isBoss || w.isShiny || sp.rarity === 'legendary' || sp.rarity === 'epic') {
            ctx.fillStyle = w.isShiny ? '#fef08a' : w.isBoss ? '#f97316' : '#e879f9';
            ctx.fillRect(mx + w.x * scaleX - 1.5, my + w.y * scaleY - 1.5, 3, 3);
          }
        }

        // Teammate dots
        ctx.fillStyle = '#38bdf8';
        for (const m of propsRef.current.coopMembers) {
          if (m.playerId === propsRef.current.localPlayerId) continue;
          ctx.fillRect(mx + m.x * scaleX - 1.5, my + m.y * scaleY - 1.5, 3, 3);
        }

        // Player dot
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(mx + px * scaleX - 2, my + py * scaleY - 2, 4, 4);

        // Compass ping
        if (propsRef.current.compassTarget) {
          const cx = mx + propsRef.current.compassTarget.x * scaleX;
          const cy = my + propsRef.current.compassTarget.y * scaleY;
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(cx, cy, 3 + Math.abs(Math.sin(tSec * 4)) * 3, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }
    };

    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, []);

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;

    // Toggle minimap when tapping minimap corner
    const mw = rect.width < 640 ? 80 : 128;
    const mh = Math.round((mw * WORLD_HEIGHT) / WORLD_WIDTH);
    const my = rect.width < 640 ? 60 : 68;
    if (clickX >= rect.width - mw - 10 && clickX <= rect.width - 10 && clickY >= my && clickY <= my + mh) {
      setShowMinimap((v) => !v);
      return;
    }

    const camX = Math.max(0, Math.min(WORLD_WIDTH - rect.width, posRef.current.x - rect.width / 2));
    const camY = Math.max(0, Math.min(WORLD_HEIGHT - rect.height, posRef.current.y - rect.height / 2));
    const worldX = clickX + camX;
    const worldY = clickY + camY;

    for (const ch of chests) {
      if (Math.hypot(worldX - ch.x, worldY - ch.y) <= 32) {
        onCollectChest(ch);
        return;
      }
    }

    for (const w of wildSpawns) {
      const wp = wildPositionsRef.current.get(w.uid) ?? w;
      if (Math.hypot(worldX - wp.x, worldY - wp.y) <= (w.isBoss ? 38 : 30)) {
        onEngageWild(w);
        return;
      }
    }

    for (const b of MAP_BUILDINGS) {
      const bx = b.tx * TILE_SIZE;
      const by = b.ty * TILE_SIZE;
      const bw = b.tw * TILE_SIZE;
      const bh = b.th * TILE_SIZE;
      if (worldX >= bx - 8 && worldX <= bx + bw + 8 && worldY >= by - 24 && worldY <= by + bh + 12) {
        onEnterBuilding(b.id);
        return;
      }
    }

    tapTargetRef.current = { x: worldX, y: worldY };
  };

  const handleJoystickMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = e.clientX - cx;
    const dy = e.clientY - cy;
    const dist = Math.hypot(dx, dy);
    const maxR = rect.width / 2;
    if (dist > 4) {
      joyRef.current.active = true;
      joyRef.current.dx = Math.max(-1, Math.min(1, dx / maxR));
      joyRef.current.dy = Math.max(-1, Math.min(1, dy / maxR));
      tapTargetRef.current = null;
    }
  };

  const handleJoystickEnd = () => {
    joyRef.current.active = false;
    joyRef.current.dx = 0;
    joyRef.current.dy = 0;
  };

  void WORLD_ZONES;

  return (
    <div className="relative h-full w-full overflow-hidden">
      <canvas
        ref={canvasRef}
        data-testid="open-world-canvas"
        onPointerDown={handleCanvasPointerDown}
        className="block h-full w-full cursor-pointer touch-none pixelated"
      />

      {/* Mobile Android Virtual Joystick */}
      <div
        aria-label="Cần điều khiển di chuyển"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          handleJoystickMove(e);
        }}
        onPointerMove={(e) => {
          if (joyRef.current.active) handleJoystickMove(e);
        }}
        onPointerUp={handleJoystickEnd}
        onPointerCancel={handleJoystickEnd}
        className="fixed bottom-20 left-4 z-20 flex h-28 w-28 touch-none items-center justify-center rounded-full border-2 border-slate-400/70 bg-slate-900/70 sm:bottom-6 sm:left-6"
      >
        <div className="h-12 w-12 rounded-full border-2 border-amber-300/80 bg-amber-400/45" />
      </div>

      {(nearbyChest || nearbyWild || nearbyBuilding) && (
        <div className="fixed bottom-24 right-4 z-20 sm:bottom-8 sm:right-6">
          {nearbyChest ? (
            <button
              type="button"
              onClick={() => onCollectChest(nearbyChest)}
              className="poke-btn min-h-[54px] rounded-2xl border-2 border-amber-200 bg-amber-400 px-5 py-3 font-display text-sm font-bold text-slate-950 shadow-xl whitespace-nowrap"
            >
              Mở Rương Kho Báu
            </button>
          ) : nearbyWild ? (
            <button
              type="button"
              onClick={() => onEngageWild(nearbyWild)}
              className="poke-btn min-h-[54px] rounded-2xl border-2 border-rose-200 bg-rose-600 px-5 py-3 font-display text-sm font-bold text-white shadow-xl whitespace-nowrap"
            >
              Solo {getSpecies(nearbyWild.speciesId).name} Lv.{nearbyWild.level}
            </button>
          ) : nearbyBuilding ? (
            <button
              type="button"
              onClick={() => onEnterBuilding(nearbyBuilding.id)}
              className="poke-btn min-h-[54px] rounded-2xl border-2 border-emerald-200 bg-emerald-500 px-5 py-3 font-display text-sm font-bold text-slate-950 shadow-xl whitespace-nowrap"
            >
              Vào {nearbyBuilding.name}
            </button>
          ) : null}
        </div>
      )}
    </div>
  );
}
