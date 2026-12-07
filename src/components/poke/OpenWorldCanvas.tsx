import { useEffect, useRef, useState } from 'react';
import { MAP_BUILDINGS, getSpecies } from '../../poke/pokemonData';
import { getPokeSpriteCanvas } from '../../poke/pokemonSprites';
import type { CoopMemberSummary, MapBuilding, WildSpawn } from '../../poke/types';
import {
  MAP_COLS,
  MAP_ROWS,
  PLAYER_SPAWN_X,
  PLAYER_SPAWN_Y,
  TILE_SIZE,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  findNearbyBuilding,
  getTileBiome,
  isTreeOrWallTile,
  isWorldPointWalkable,
} from '../../poke/worldMap';

interface OpenWorldCanvasProps {
  playerName: string;
  leadSpeciesId: string;
  wildSpawns: WildSpawn[];
  coopMembers: CoopMemberSummary[];
  localPlayerId: string;
  paused: boolean;
  onMoveBroadcast?: (x: number, y: number, dir: 'up' | 'down' | 'left' | 'right') => void;
  onEngageWild: (spawn: WildSpawn) => void;
  onEnterBuilding: (buildingId: MapBuilding['id']) => void;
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

      if (biome === 'town') {
        ctx.fillStyle = checker ? '#cbd5e1' : '#b8c4d4';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.08)';
        ctx.fillRect(px, py + TILE_SIZE - 2, TILE_SIZE, 2);
      } else if (biome === 'meadow') {
        ctx.fillStyle = checker ? '#228b4c' : '#1e7a42';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        if ((tx * 13 + ty * 7) % 9 === 0) {
          ctx.fillStyle = '#fde047';
          ctx.fillRect(px + 10, py + 12, 4, 4);
          ctx.fillStyle = '#f472b6';
          ctx.fillRect(px + 20, py + 22, 4, 4);
        }
      } else if (biome === 'lake') {
        ctx.fillStyle = checker ? '#1d6fa5' : '#196292';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        if (tx >= 4 && tx <= 9 && ty >= 26 && ty <= 31) {
          ctx.fillStyle = '#0284c7';
          ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        }
      } else if (biome === 'volcano') {
        ctx.fillStyle = checker ? '#451a1a' : '#3a1515';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        if ((tx * 17 + ty * 31) % 13 === 0) {
          ctx.fillStyle = '#f97316';
          ctx.fillRect(px + 12, py + 14, 6, 4);
        }
      } else if (biome === 'peak') {
        ctx.fillStyle = checker ? '#312e59' : '#28254a';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
      } else {
        ctx.fillStyle = checker ? '#164e32' : '#13422a';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
      }

      if ((tx >= 22 && tx <= 25) || (ty >= 17 && ty <= 19)) {
        ctx.fillStyle = checker ? '#e2c799' : '#d6b886';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
      }

      if (isTreeOrWallTile(tx, ty) && !(tx >= 4 && tx <= 9 && ty >= 26 && ty <= 31)) {
        const insideBuilding = MAP_BUILDINGS.some(
          (b) => tx >= b.tx && tx < b.tx + b.tw && ty >= b.ty && ty < b.ty + b.th
        );
        if (!insideBuilding) {
          ctx.fillStyle = '#78350f';
          ctx.fillRect(px + 11, py + 18, 10, 12);
          ctx.fillStyle = biome === 'volcano' ? '#7c2d12' : '#14532d';
          ctx.fillRect(px + 4, py + 4, 24, 18);
          ctx.fillStyle = biome === 'volcano' ? '#ea580c' : '#22c55e';
          ctx.fillRect(px + 7, py + 6, 18, 10);
        }
      }
    }
  }

  for (const b of MAP_BUILDINGS) {
    const bx = b.tx * TILE_SIZE;
    const by = b.ty * TILE_SIZE;
    const bw = b.tw * TILE_SIZE;
    const bh = b.th * TILE_SIZE;

    ctx.fillStyle = 'rgba(0,0,0,0.35)';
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
    ctx.fillStyle = 'rgba(13, 19, 33, 0.88)';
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
  wildSpawns,
  coopMembers,
  localPlayerId,
  paused,
  onMoveBroadcast,
  onEngageWild,
  onEnterBuilding,
}: OpenWorldCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const posRef = useRef({ x: PLAYER_SPAWN_X, y: PLAYER_SPAWN_Y, dir: 'down' as 'up' | 'down' | 'left' | 'right' });
  const keysRef = useRef<Set<string>>(new Set());
  const joyRef = useRef({ active: false, dx: 0, dy: 0 });
  const tapTargetRef = useRef<{ x: number; y: number } | null>(null);
  const lastSyncRef = useRef(0);

  const [nearbyBuilding, setNearbyBuilding] = useState<MapBuilding | null>(null);
  const [nearbyWild, setNearbyWild] = useState<WildSpawn | null>(null);

  const propsRef = useRef({
    playerName,
    leadSpeciesId,
    wildSpawns,
    coopMembers,
    localPlayerId,
    paused,
    onMoveBroadcast,
    onEngageWild,
    onEnterBuilding,
  });
  propsRef.current = {
    playerName,
    leadSpeciesId,
    wildSpawns,
    coopMembers,
    localPlayerId,
    paused,
    onMoveBroadcast,
    onEngageWild,
    onEnterBuilding,
  };

  const wildPositionsRef = useRef<Map<string, { x: number; y: number; phase: number }>>(new Map());
  useEffect(() => {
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
          const speed = 185;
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
          const b = findNearbyBuilding(posRef.current.x, posRef.current.y);
          setNearbyBuilding((prev) => (prev?.id === b?.id ? prev : b));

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

      // Blit static world map & buildings in a single fast drawImage call!
      if (sw > 0 && sh > 0) {
        ctx.drawImage(worldCache, sx, sy, sw, sh, 0, 0, sw, sh);
      }

      ctx.translate(-sx, -sy);
      const animFrame = Math.floor(tSec * 3.5) % 2;

      // Wild & Boss Pokemon
      for (const w of propsRef.current.wildSpawns) {
        const wp = wildPositionsRef.current.get(w.uid) ?? w;
        if (wp.x < sx - 80 || wp.x > sx + viewW + 80 || wp.y < sy - 80 || wp.y > sy + viewH + 80) continue;
        const sp = getSpecies(w.speciesId);
        const spr = getPokeSpriteCanvas(w.speciesId, animFrame);
        const sz = w.isBoss ? 54 : 38;

        if (w.isBoss) {
          ctx.strokeStyle = '#f97316';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(wp.x, wp.y + 6, 26 + Math.sin(tSec * 4) * 3, 0, Math.PI * 2);
          ctx.stroke();
        }

        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        ctx.fillRect(wp.x - sz * 0.35, wp.y + sz * 0.3, sz * 0.7, 7);

        if (spr) {
          ctx.drawImage(spr, wp.x - sz / 2, wp.y - sz / 2, sz, sz);
        }

        ctx.font = 'bold 11px "Be Vietnam Pro", sans-serif';
        ctx.textAlign = 'center';
        const tag = w.isBoss ? `BOSS Lv.${w.level}` : `${sp.name} Lv.${w.level}`;
        const tw = ctx.measureText(tag).width + 10;
        ctx.fillStyle = w.isBoss ? 'rgba(124, 45, 18, 0.92)' : 'rgba(15, 23, 42, 0.85)';
        ctx.fillRect(wp.x - tw / 2, wp.y - sz / 2 - 18, tw, 15);
        ctx.fillStyle = w.isBoss ? '#fde047' : '#e2e8f0';
        ctx.fillText(tag, wp.x, wp.y - sz / 2 - 7);
      }

      // Co-op Teammates
      for (const member of propsRef.current.coopMembers) {
        if (member.playerId === propsRef.current.localPlayerId) continue;
        const tSpr = getPokeSpriteCanvas('trainer', animFrame);
        const buddy = getPokeSpriteCanvas(member.avatarSpecies || 'pikachu', animFrame);
        if (buddy) ctx.drawImage(buddy, member.x - 32, member.y - 12, 26, 26);
        if (tSpr) ctx.drawImage(tSpr, member.x - 18, member.y - 22, 36, 36);

        ctx.font = 'bold 11px "Be Vietnam Pro", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(30, 58, 138, 0.9)';
        ctx.fillRect(member.x - 36, member.y - 38, 72, 15);
        ctx.fillStyle = '#93c5fd';
        ctx.fillText(member.name, member.x, member.y - 27);
      }

      // Local Player + Lead Buddy
      const px = posRef.current.x;
      const py = posRef.current.y;
      const buddySpr = getPokeSpriteCanvas(propsRef.current.leadSpeciesId, animFrame);
      const trainerSpr = getPokeSpriteCanvas('trainer', animFrame);
      if (buddySpr) ctx.drawImage(buddySpr, px - 38, py - 10, 28, 28);
      ctx.fillStyle = 'rgba(0,0,0,0.38)';
      ctx.fillRect(px - 12, py + 12, 24, 7);
      if (trainerSpr) ctx.drawImage(trainerSpr, px - 18, py - 24, 38, 38);

      ctx.font = 'bold 12px "Chakra Petch", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
      ctx.fillRect(px - 44, py - 42, 88, 16);
      ctx.fillStyle = '#fde047';
      ctx.fillText(propsRef.current.playerName, px, py - 30);

      if (tapTargetRef.current) {
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(tapTargetRef.current.x, tapTargetRef.current.y, 10 + Math.sin(tSec * 8) * 3, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.restore();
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

    const camX = Math.max(0, Math.min(WORLD_WIDTH - rect.width, posRef.current.x - rect.width / 2));
    const camY = Math.max(0, Math.min(WORLD_HEIGHT - rect.height, posRef.current.y - rect.height / 2));
    const worldX = clickX + camX;
    const worldY = clickY + camY;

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

      {(nearbyBuilding || nearbyWild) && (
        <div className="fixed bottom-24 right-4 z-20 sm:bottom-8 sm:right-6">
          {nearbyWild ? (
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
