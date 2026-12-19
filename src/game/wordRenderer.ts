import { DEMO_LEVELS, WORLD_HEIGHT, WORLD_WIDTH } from './wordLevels';
import type { WordEntity, WorldState } from './wordWorldTypes';

interface BgStar {
  x: number;
  y: number;
  phase: number;
  speed: number;
  size: number;
  color: string;
}

interface DustMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  phase: number;
  color: string;
}

function hash01(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

const BG_STARS: BgStar[] = Array.from({ length: 48 }, (_, i) => ({
  x: Math.floor(hash01(i * 3 + 1) * (WORLD_WIDTH - 16)) + 8,
  y: Math.floor(hash01(i * 3 + 2) * 126) + 8,
  phase: hash01(i * 3 + 3) * Math.PI * 2,
  speed: 1.0 + (i % 4) * 0.42,
  size: i % 8 === 0 ? 2 : 1,
  color: i % 5 === 0 ? '#c8b6ff' : i % 3 === 0 ? '#9cc4e4' : '#e6dcf5',
}));

const DUST_MOTES: DustMote[] = Array.from({ length: 24 }, (_, i) => ({
  x: Math.floor(hash01(i * 5 + 10) * WORLD_WIDTH),
  y: 26 + Math.floor(hash01(i * 5 + 11) * 185),
  vx: 2.5 + (i % 3) * 1.6,
  vy: -1.4 - (i % 2) * 1.1,
  phase: hash01(i * 5 + 12) * Math.PI * 2,
  color: i % 2 === 0 ? 'rgba(196, 178, 255, 0.36)' : 'rgba(148, 210, 210, 0.28)',
}));

function px(n: number): number {
  return Math.round(n);
}

function drawSkyAndDreamcoreBackdrop(ctx: CanvasRenderingContext2D, time: number): void {
  // Stepped dark dreamcore twilight bands
  const bands = [
    { y: 0, h: 52, color: '#090712' },
    { y: 52, h: 50, color: '#0f0b1e' },
    { y: 102, h: 58, color: '#151029' },
    { y: 160, h: 56, color: '#1c1534' },
    { y: 216, h: 54, color: '#130e24' },
  ];
  for (const b of bands) {
    ctx.fillStyle = b.color;
    ctx.fillRect(0, b.y, WORLD_WIDTH, b.h);
  }

  // Pixel dither seam between sky bands
  ctx.fillStyle = '#151029';
  for (let x = 0; x < WORLD_WIDTH; x += 4) {
    ctx.fillRect(x, 100, 2, 2);
  }
  ctx.fillStyle = '#1c1534';
  for (let x = 2; x < WORLD_WIDTH; x += 4) {
    ctx.fillRect(x, 158, 2, 2);
  }

  // Crescent dreamcore moon with stepped pixel circle halo
  const moonX = 406;
  const moonY = 38;
  ctx.fillStyle = 'rgba(197, 178, 255, 0.06)';
  ctx.fillRect(moonX - 15, moonY - 11, 30, 22);
  ctx.fillRect(moonX - 11, moonY - 15, 22, 30);
  ctx.fillStyle = 'rgba(197, 178, 255, 0.12)';
  ctx.fillRect(moonX - 10, moonY - 8, 20, 16);
  ctx.fillRect(moonX - 8, moonY - 10, 16, 20);
  ctx.fillStyle = '#dcd4f7';
  ctx.fillRect(moonX - 6, moonY - 6, 12, 12);
  ctx.fillRect(moonX - 7, moonY - 4, 14, 8);
  ctx.fillRect(moonX - 4, moonY - 7, 8, 14);
  ctx.fillStyle = '#090712';
  ctx.fillRect(moonX - 2, moonY - 5, 9, 10);

  // Twinkling pixel stars
  for (const s of BG_STARS) {
    const twinkle = Math.sin(time * s.speed + s.phase);
    if (twinkle < -0.55) continue;
    ctx.globalAlpha = twinkle > 0.35 ? 0.9 : 0.42;
    ctx.fillStyle = s.color;
    ctx.fillRect(s.x, s.y, s.size, s.size);
  }
  ctx.globalAlpha = 1;

  // Distant silhouettes: dreamcore ruined pillars & horizon hills
  ctx.fillStyle = '#130f24';
  const silhouettes = [
    [16, 148, 24, 70],
    [48, 166, 36, 52],
    [138, 156, 18, 62],
    [220, 140, 26, 78],
    [252, 168, 42, 50],
    [336, 150, 20, 68],
    [442, 158, 28, 60],
  ];
  for (const [sx, sy, sw, sh] of silhouettes) {
    ctx.fillRect(sx, sy, sw, sh);
    // Tiny distant lit window speck
    if (sw >= 24) {
      ctx.fillStyle = 'rgba(167, 139, 250, 0.28)';
      ctx.fillRect(sx + 6, sy + 10, 2, 3);
      ctx.fillStyle = '#130f24';
    }
  }

  // Slow drifting pixel mist bands
  ctx.fillStyle = 'rgba(176, 156, 232, 0.06)';
  for (let i = 0; i < 4; i++) {
    const drift = ((time * (5 + i * 1.8) + i * 120) % (WORLD_WIDTH + 140)) - 140;
    const my = 128 + i * 24;
    ctx.fillRect(px(drift), my, 110 + i * 16, 4);
    ctx.fillRect(px(drift + 16), my - 2, 74, 2);
  }

  // Floating dust motes
  for (const m of DUST_MOTES) {
    const mx = ((m.x + time * m.vx) % WORLD_WIDTH + WORLD_WIDTH) % WORLD_WIDTH;
    const my = ((m.y + Math.sin(time * 0.9 + m.phase) * 7 + time * m.vy) % 210 + 210) % 210 + 14;
    ctx.fillStyle = m.color;
    ctx.fillRect(px(mx), px(my), 1, 1);
  }
}

function drawWarmLights(ctx: CanvasRenderingContext2D, world: WorldState): void {
  for (const w of world.words) {
    if (!w.spec.heatSource && !w.burning) continue;
    const cx = px(w.x + w.width * 0.5);
    const cy = px(w.y + w.height * 0.5);
    const flicker = Math.sin(world.time * 16 + w.id) * 3;
    const r = 40 + flicker;
    const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, r);
    grad.addColorStop(0, 'rgba(255, 194, 94, 0.34)');
    grad.addColorStop(0.5, 'rgba(235, 108, 48, 0.14)');
    grad.addColorStop(1, 'rgba(235, 108, 48, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  }

  for (const f of world.flammables) {
    if (!f.burning || f.destroyed) continue;
    const cx = px(f.x + f.w * 0.5);
    const cy = px(f.y + f.h * 0.5);
    const r = 46;
    const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, r);
    grad.addColorStop(0, 'rgba(255, 186, 86, 0.32)');
    grad.addColorStop(1, 'rgba(230, 96, 40, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  }
}

function drawSolids(ctx: CanvasRenderingContext2D, world: WorldState): void {
  for (const s of world.solids) {
    const x = px(s.x);
    const y = px(s.y);
    const w = px(s.w);
    const h = px(s.h);

    // Main dark slate stone body
    ctx.fillStyle = '#1e1930';
    ctx.fillRect(x, y, w, h);

    // Crisp outer pixel border
    ctx.fillStyle = '#0c0916';
    ctx.fillRect(x, y, w, 1);
    ctx.fillRect(x, y, 1, h);
    ctx.fillRect(x + w - 1, y, 1, h);

    // Top stone rim highlight
    ctx.fillStyle = s.kind === 'pillar' ? '#352d52' : '#413763';
    ctx.fillRect(x + 1, y + 1, Math.max(0, w - 2), 3);
    ctx.fillStyle = '#5a4d87';
    ctx.fillRect(x + 1, y + 1, Math.max(0, w - 2), 1);

    // Pixel brick pattern inside stone
    ctx.fillStyle = '#28213e';
    for (let by = y + 8; by < y + h - 4; by += 10) {
      const offset = ((by - y) / 10) % 2 === 0 ? 4 : 10;
      for (let bx = x + offset; bx < x + w - 6; bx += 16) {
        ctx.fillRect(bx, by, 8, 4);
      }
    }
  }
}

function drawSoftSoils(ctx: CanvasRenderingContext2D, world: WorldState): void {
  for (const soil of world.softSoils) {
    for (let i = 0; i < soil.depths.length; i++) {
      const cx = px(soil.x + i * soil.colWidth);
      const cy = px(soil.baseY + soil.depths[i]);
      const ch = Math.max(1, soil.bottomY - cy);

      // Subsoil body
      ctx.fillStyle = '#2d223b';
      ctx.fillRect(cx, cy, soil.colWidth, ch);

      // Soft moss-violet topsoil cap
      ctx.fillStyle = '#52406e';
      ctx.fillRect(cx, cy, soil.colWidth, 3);
      ctx.fillStyle = '#735c99';
      ctx.fillRect(cx, cy, soil.colWidth, 1);

      // Pixel pebble grain
      if ((i + Math.round(soil.depths[i])) % 3 === 0) {
        ctx.fillStyle = '#3d2f52';
        ctx.fillRect(cx + 1, cy + 6 + (i % 4) * 3, 2, 2);
      }

      // Highlight crater stress edge
      if (soil.depths[i] > 2) {
        ctx.fillStyle = '#9279bd';
        ctx.fillRect(cx, cy, soil.colWidth, 1);
      }
    }

    // Crisp side pixel borders
    ctx.fillStyle = '#120d1c';
    ctx.fillRect(px(soil.x), px(soil.baseY + soil.depths[0]), 1, soil.bottomY - soil.baseY);
    ctx.fillRect(
      px(soil.x + soil.w - 1),
      px(soil.baseY + soil.depths[soil.depths.length - 1]),
      1,
      soil.bottomY - soil.baseY
    );
  }
}

function drawWeakPlatforms(ctx: CanvasRenderingContext2D, world: WorldState): void {
  for (const wp of world.weakPlatforms) {
    if (wp.broken) continue;
    const x = px(wp.x);
    const y = px(wp.y);
    ctx.fillStyle = '#4f352e';
    ctx.fillRect(x, y, wp.w, wp.h);
    ctx.fillStyle = '#785245';
    ctx.fillRect(x + 1, y + 1, wp.w - 2, 2);

    // Visible crack markings signaling fragility
    ctx.fillStyle = '#1f1315';
    for (let cx = x + 14; cx < x + wp.w - 10; cx += 20) {
      ctx.fillRect(cx, y + 2, 2, 3);
      ctx.fillRect(cx + 1, y + 5, 2, 3);
    }
    ctx.strokeStyle = '#140c10';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, wp.w - 1, wp.h - 1);
  }
}

function drawSwitchesAndGates(ctx: CanvasRenderingContext2D, world: WorldState): void {
  // Subtle rune energy lines linking switch -> gate
  for (const sw of world.switches) {
    const gate = world.gates.find((g) => g.id === sw.targetGateId);
    if (gate) {
      ctx.fillStyle = sw.pressed ? 'rgba(136, 224, 208, 0.48)' : 'rgba(167, 139, 250, 0.16)';
      const sx = px(sw.x + sw.w * 0.5);
      const gx = px(gate.x + gate.w * 0.5);
      const minX = Math.min(sx, gx);
      const maxX = Math.max(sx, gx);
      for (let x = minX; x <= maxX; x += 6) {
        ctx.fillRect(x, 246, 2, 1);
      }
    }

    const x = px(sw.x);
    const y = px(sw.y + (sw.pressed ? 3 : 0));
    const h = sw.pressed ? 3 : sw.h;
    ctx.fillStyle = '#161124';
    ctx.fillRect(x - 1, px(sw.y + sw.h - 2), sw.w + 2, 2);
    ctx.fillStyle = sw.pressed ? '#47a89a' : '#65548f';
    ctx.fillRect(x, y, sw.w, h);
    ctx.fillStyle = sw.pressed ? '#9ff5e6' : '#a994db';
    ctx.fillRect(x + 2, y, sw.w - 4, 2);
  }

  for (const g of world.gates) {
    const remainingH = px(g.h * (1 - g.openProgress));
    if (remainingH <= 2) {
      // Open recessed doorway marker
      ctx.fillStyle = 'rgba(136, 224, 208, 0.25)';
      ctx.fillRect(px(g.x + 2), px(g.y), g.w - 4, 2);
      continue;
    }
    const x = px(g.x);
    const y = px(g.y);
    ctx.fillStyle = '#251e3d';
    ctx.fillRect(x, y, g.w, remainingH);
    ctx.fillStyle = '#0c0916';
    ctx.fillRect(x, y, 1, remainingH);
    ctx.fillRect(x + g.w - 1, y, 1, remainingH);

    // Glowing rune slit down the center of the gate
    ctx.fillStyle = g.isOpen ? '#9ff5e6' : '#8e78c7';
    for (let ry = y + 4; ry < y + remainingH - 4; ry += 8) {
      ctx.fillRect(x + 4, ry, g.w - 8, 4);
    }
  }
}

function drawFlammables(ctx: CanvasRenderingContext2D, world: WorldState): void {
  for (const f of world.flammables) {
    if (f.destroyed) continue;
    const x = px(f.x);
    const burnRatio = f.burning ? f.burnTimer / f.maxBurnTime : 0;
    const visibleH = Math.max(2, px(f.h * (1 - burnRatio * 0.85)));
    const y = px(f.y + (f.h - visibleH));

    ctx.fillStyle = f.burning ? '#5c2d23' : '#3d2c36';
    ctx.fillRect(x + 2, y, f.w - 4, visibleH);

    // Thorny dried pixel branches
    ctx.fillStyle = f.burning ? '#ff9f4d' : '#6e505e';
    for (let vy = y + 3; vy < y + visibleH - 2; vy += 7) {
      ctx.fillRect(x, vy, 3, 2);
      ctx.fillRect(x + f.w - 3, vy + 3, 3, 2);
    }

    if (f.burning) {
      const flick = Math.floor(world.time * 16) % 2;
      ctx.fillStyle = '#ffcb6b';
      ctx.fillRect(x + 2 + flick, y - 2, f.w - 4, 4);
    }
  }
}

function drawPortal(ctx: CanvasRenderingContext2D, world: WorldState): void {
  const { x, y, w, h } = world.portal;
  const t = world.time;

  // Soft outer glow
  const glowR = 32 + Math.sin(t * 3) * 3;
  const grad = ctx.createRadialGradient(x + w * 0.5, y + h * 0.5, 4, x + w * 0.5, y + h * 0.5, glowR);
  grad.addColorStop(0, 'rgba(159, 245, 230, 0.32)');
  grad.addColorStop(0.55, 'rgba(167, 139, 250, 0.14)');
  grad.addColorStop(1, 'rgba(167, 139, 250, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(x + w * 0.5 - glowR, y + h * 0.5 - glowR, glowR * 2, glowR * 2);

  // Stone archway frame
  ctx.fillStyle = '#2d2447';
  ctx.fillRect(px(x - 2), px(y - 2), w + 4, h + 2);
  ctx.fillStyle = '#0c0916';
  ctx.fillRect(px(x - 2), px(y - 2), w + 4, 1);

  // Swirling inner dreamcore portal field
  ctx.fillStyle = '#1b2b3b';
  ctx.fillRect(px(x + 2), px(y + 2), w - 4, h - 2);

  const pulse = Math.floor(t * 8) % 4;
  for (let py = y + 4; py < y + h - 2; py += 4) {
    const shift = ((py + pulse * 2) % 6) - 2;
    ctx.fillStyle = (py + pulse) % 2 === 0 ? '#9ff5e6' : '#c5a3ff';
    ctx.fillRect(px(x + 4 + Math.max(0, shift)), py, w - 10, 2);
  }
}

function drawWordEntity(ctx: CanvasRenderingContext2D, w: WordEntity, time: number): void {
  const cx = w.x + w.width * 0.5;
  const bottomY = w.y + w.height;
  const scalePop = 1 + w.spawnAnim * 0.18;
  const sx = w.squashX * scalePop;
  const sy = w.squashY * (w.spec.shape === 'spring' ? 1 - w.springCompress * 0.42 : 1) * scalePop;

  ctx.save();
  ctx.translate(px(cx), px(bottomY));
  ctx.scale(sx, sy);

  const hw = px(w.width * 0.5);
  const h = px(w.height);

  switch (w.spec.shape) {
    case 'anvil': {
      // Classic pixel iron anvil silhouette
      ctx.fillStyle = '#12131c';
      ctx.fillRect(-hw - 1, -h - 1, w.width + 2, h + 2);
      // Top flat horn & face
      ctx.fillStyle = '#606980';
      ctx.fillRect(-hw, -h, w.width, 6);
      ctx.fillStyle = '#9aa6c2';
      ctx.fillRect(-hw + 1, -h, w.width - 2, 2);
      // Narrow waist
      ctx.fillStyle = '#3d4354';
      ctx.fillRect(-hw + 5, -h + 6, w.width - 10, 5);
      // Heavy base
      ctx.fillStyle = '#4e5568';
      ctx.fillRect(-hw + 2, -5, w.width - 4, 5);
      break;
    }
    case 'bridge': {
      ctx.fillStyle = '#191012';
      ctx.fillRect(-hw - 1, -h - 1, w.width + 2, h + 2);
      ctx.fillStyle = w.burning ? '#8c3b27' : w.spec.color;
      ctx.fillRect(-hw, -h, w.width, h);
      ctx.fillStyle = w.burning ? '#ff9f4d' : w.spec.accentColor;
      ctx.fillRect(-hw + 1, -h + 1, w.width - 2, 2);
      // Plank ribs
      ctx.fillStyle = '#2d1c18';
      for (let rx = -hw + 8; rx < hw - 6; rx += 12) {
        ctx.fillRect(rx, -h + 3, 2, h - 4);
      }
      break;
    }
    case 'spring': {
      // Base plate
      ctx.fillStyle = '#111924';
      ctx.fillRect(-hw, -3, w.width, 3);
      // Zigzag pixel coil
      ctx.fillStyle = '#7591a8';
      ctx.fillRect(-4, -h + 4, 8, 2);
      ctx.fillRect(-6, -h + 7, 12, 2);
      ctx.fillRect(-3, -6, 6, 3);
      // Glowing bounce pad top
      ctx.fillStyle = w.spec.color;
      ctx.fillRect(-hw, -h, w.width, 4);
      ctx.fillStyle = w.spec.accentColor;
      ctx.fillRect(-hw + 1, -h, w.width - 2, 2);
      break;
    }
    case 'flame': {
      const f = Math.floor(time * 12 + w.id) % 3;
      // Outer orange flame
      ctx.fillStyle = '#d9582b';
      ctx.fillRect(-6, -11, 12, 11);
      ctx.fillRect(-4, -14 - f, 8, 4);
      // Mid golden core
      ctx.fillStyle = '#f59f3d';
      ctx.fillRect(-4, -9, 8, 8);
      ctx.fillRect(-2, -12 + (f % 2), 4, 4);
      // Bright yellow heart
      ctx.fillStyle = '#ffe58f';
      ctx.fillRect(-2, -6, 4, 5);
      break;
    }
    default: {
      ctx.fillStyle = '#110e1c';
      ctx.fillRect(-hw - 1, -h - 1, w.width + 2, h + 2);
      ctx.fillStyle = w.spec.color;
      ctx.fillRect(-hw, -h, w.width, h);
      ctx.fillStyle = w.spec.accentColor;
      ctx.fillRect(-hw + 1, -h + 1, w.width - 2, 2);
      ctx.fillRect(-hw + 2, -h + 5, 3, 3);
      break;
    }
  }

  ctx.restore();

  // Crisp readable floating word label above the object (with room for Vietnamese diacritics)
  const labelY = px(w.y - 6);
  ctx.font = 'bold 8px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  const textW = ctx.measureText(w.word).width;
  ctx.fillStyle = 'rgba(9, 7, 18, 0.86)';
  ctx.fillRect(px(cx - textW * 0.5 - 3), labelY - 11, px(textW + 6), 12);
  ctx.fillStyle = w.burning ? '#ffb86b' : '#f0eaff';
  ctx.fillText(w.word, px(cx), labelY - 1);
}

function drawPlayer(ctx: CanvasRenderingContext2D, world: WorldState): void {
  const p = world.player;
  if (p.dead) return;

  const cx = p.x + p.w * 0.5;
  const bottomY = p.y + p.h;
  const stepPhase = Math.floor(p.walkDistance / 5) % 2;
  const isMoving = Math.abs(p.vx) > 8 && p.grounded;
  const idleBob = !isMoving && p.grounded ? (Math.sin(world.time * 4) > 0.35 ? 1 : 0) : 0;

  ctx.save();
  ctx.translate(px(cx), px(bottomY));
  ctx.scale(p.facing * p.squashX, p.squashY);

  // Dark pixel silhouette outline
  ctx.fillStyle = '#0c0914';
  ctx.fillRect(-6, -15 + idleBob, 12, 12);

  // Cloak / body (twilight violet-slate)
  ctx.fillStyle = '#7e6aa8';
  ctx.fillRect(-5, -13 + idleBob, 10, 9);
  ctx.fillStyle = '#a48fd1';
  ctx.fillRect(-4, -14 + idleBob, 8, 3);

  // Head / hood & glowing pale eyes
  ctx.fillStyle = '#251e38';
  ctx.fillRect(-3, -12 + idleBob, 7, 5);
  ctx.fillStyle = '#e7fcf7';
  ctx.fillRect(0, -10 + idleBob, 2, 2);
  ctx.fillRect(3, -10 + idleBob, 1, 2);

  // Little scarf tail
  ctx.fillStyle = '#88e0d0';
  ctx.fillRect(-6, -9 + idleBob, 3, 2);

  // Animated feet
  ctx.fillStyle = '#d3c8eb';
  if (!p.grounded) {
    ctx.fillRect(-4, -4, 3, 3);
    ctx.fillRect(1, -3, 3, 3);
  } else if (isMoving) {
    if (stepPhase === 0) {
      ctx.fillRect(-4, -4, 3, 4);
      ctx.fillRect(1, -2, 3, 2);
    } else {
      ctx.fillRect(-4, -2, 3, 2);
      ctx.fillRect(1, -4, 3, 4);
    }
  } else {
    ctx.fillRect(-4, -3, 3, 3);
    ctx.fillRect(1, -3, 3, 3);
  }

  ctx.restore();
}

function drawParticles(ctx: CanvasRenderingContext2D, world: WorldState): void {
  for (let i = 0; i < world.particles.length; i++) {
    const p = world.particles[i];
    if (!p.active) continue;
    const alpha = Math.max(0, 1 - p.life / p.maxLife);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.fillRect(px(p.x), px(p.y), p.size, p.size);
  }
  ctx.globalAlpha = 1;
}

function drawCrispTag(ctx: CanvasRenderingContext2D, text: string, x: number, y: number): void {
  ctx.font = 'bold 8px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.fillStyle = 'rgba(8, 6, 15, 0.82)';
  ctx.fillText(text, px(x) + 1, px(y) + 1);
  ctx.fillStyle = 'rgba(218, 208, 247, 0.72)';
  ctx.fillText(text, px(x), px(y));
}

function drawWorldHintRibbon(ctx: CanvasRenderingContext2D, world: WorldState): void {
  if (world.levelIndex === 0) {
    drawCrispTag(ctx, 'Đất mềm', 148, 254);
    drawCrispTag(ctx, 'Công tắc', 206, 200);
    drawCrispTag(ctx, 'Vực sâu', 272, 236);
  } else if (world.levelIndex === 1) {
    drawCrispTag(ctx, 'Rào gai', 121, 134);
    drawCrispTag(ctx, 'Bệ yếu', 206, 188);
  }
}

function drawAimReticle(
  ctx: CanvasRenderingContext2D,
  aimTarget: { x: number; y: number } | null
): void {
  if (!aimTarget) return;
  const ax = px(aimTarget.x);
  const ay = px(aimTarget.y);
  ctx.fillStyle = 'rgba(159, 245, 230, 0.85)';
  ctx.fillRect(ax - 5, ay - 5, 3, 1);
  ctx.fillRect(ax - 5, ay - 5, 1, 3);
  ctx.fillRect(ax + 3, ay - 5, 3, 1);
  ctx.fillRect(ax + 5, ay - 5, 1, 3);
  ctx.fillRect(ax - 5, ay + 5, 3, 1);
  ctx.fillRect(ax - 5, ay + 3, 1, 3);
  ctx.fillRect(ax + 3, ay + 5, 3, 1);
  ctx.fillRect(ax + 5, ay + 3, 1, 3);
}

export function renderWorld(
  ctx: CanvasRenderingContext2D,
  world: WorldState,
  aimTarget: { x: number; y: number } | null = null
): void {
  ctx.imageSmoothingEnabled = false;

  ctx.save();
  if (world.shakeTrauma > 0.01) {
    const shake = world.shakeTrauma * world.shakeTrauma * 5.5;
    const ox = Math.round((Math.random() * 2 - 1) * shake);
    const oy = Math.round((Math.random() * 2 - 1) * shake);
    ctx.translate(ox, oy);
  }

  drawSkyAndDreamcoreBackdrop(ctx, world.time);
  drawWarmLights(ctx, world);
  drawPortal(ctx, world);
  drawSolids(ctx, world);
  drawSoftSoils(ctx, world);
  drawWeakPlatforms(ctx, world);
  drawSwitchesAndGates(ctx, world);
  drawFlammables(ctx, world);

  for (const w of world.words) {
    drawWordEntity(ctx, w, world.time);
  }

  drawPlayer(ctx, world);
  drawParticles(ctx, world);
  drawWorldHintRibbon(ctx, world);
  drawAimReticle(ctx, aimTarget);

  ctx.restore();

  ctx.fillStyle = 'rgba(7, 5, 14, 0.28)';
  ctx.fillRect(0, 0, WORLD_WIDTH, 4);
  ctx.fillRect(0, WORLD_HEIGHT - 4, WORLD_WIDTH, 4);

  void DEMO_LEVELS;
}
