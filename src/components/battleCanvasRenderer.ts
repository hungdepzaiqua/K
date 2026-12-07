import { BiomeTheme } from '../game/data';
import { getHdSpriteCanvas } from '../game/pixelSprites';

export interface SceneBackdropPalette {
  skyTop: string;
  skyMid: string;
  skyLow: string;
  hillFar: string;
  hillNear: string;
  groundTop: string;
  groundMid: string;
  groundBot: string;
  runeColor: string;
  particleColor: string;
  tileTint: string;
}

export const RICH_BIOME_PALETTES: Record<BiomeTheme, SceneBackdropPalette> = {
  meadow: {
    skyTop: '#162d4c',
    skyMid: '#31628b',
    skyLow: '#93c5d8',
    hillFar: '#21543d',
    hillNear: '#2d6a4f',
    groundTop: '#3e8e63',
    groundMid: '#2f7251',
    groundBot: '#1d4d37',
    runeColor: 'rgba(253, 224, 71, 0.24)',
    particleColor: '#fde047',
    tileTint: 'rgba(255, 255, 255, 0.06)',
  },
  forest: {
    skyTop: '#081221',
    skyMid: '#102a43',
    skyLow: '#1b4965',
    hillFar: '#0f3836',
    hillNear: '#134e4a',
    groundTop: '#173b3a',
    groundMid: '#112c2c',
    groundBot: '#091b1c',
    runeColor: 'rgba(45, 212, 191, 0.25)',
    particleColor: '#5eead4',
    tileTint: 'rgba(94, 234, 212, 0.06)',
  },
  snow: {
    skyTop: '#0f1b2e',
    skyMid: '#264263',
    skyLow: '#7fb3e8',
    hillFar: '#475569',
    hillNear: '#64748b',
    groundTop: '#cbd5e1',
    groundMid: '#94a3b8',
    groundBot: '#64748b',
    runeColor: 'rgba(56, 189, 248, 0.30)',
    particleColor: '#f8fafc',
    tileTint: 'rgba(255, 255, 255, 0.14)',
  },
  ocean: {
    skyTop: '#041e30',
    skyMid: '#0a4e6b',
    skyLow: '#0891b2',
    hillFar: '#0d5e59',
    hillNear: '#0f766e',
    groundTop: '#0f7e74',
    groundMid: '#0b5d56',
    groundBot: '#063b38',
    runeColor: 'rgba(186, 230, 253, 0.26)',
    particleColor: '#bae6fd',
    tileTint: 'rgba(186, 230, 253, 0.07)',
  },
  sky: {
    skyTop: '#074878',
    skyMid: '#2684bf',
    skyLow: '#bae6fd',
    hillFar: '#7dd3fc',
    hillNear: '#a5f3fc',
    groundTop: '#dbeafe',
    groundMid: '#bfdbfe',
    groundBot: '#93c5fd',
    runeColor: 'rgba(250, 204, 21, 0.32)',
    particleColor: '#fef08a',
    tileTint: 'rgba(255, 255, 255, 0.16)',
  },
  volcano: {
    skyTop: '#16070d',
    skyMid: '#3d1218',
    skyLow: '#9a3412',
    hillFar: '#331215',
    hillNear: '#4c191b',
    groundTop: '#451a18',
    groundMid: '#2f1112',
    groundBot: '#1c090a',
    runeColor: 'rgba(251, 146, 60, 0.28)',
    particleColor: '#fb923c',
    tileTint: 'rgba(251, 146, 60, 0.08)',
  },
  citadel: {
    skyTop: '#090617',
    skyMid: '#1b1138',
    skyLow: '#422270',
    hillFar: '#241447',
    hillNear: '#311b5e',
    groundTop: '#261947',
    groundMid: '#1a1133',
    groundBot: '#0f0921',
    runeColor: 'rgba(244, 63, 94, 0.28)',
    particleColor: '#fb7185',
    tileTint: 'rgba(192, 132, 252, 0.08)',
  },
  abyss: {
    skyTop: '#05020d',
    skyMid: '#180933',
    skyLow: '#4a126e',
    hillFar: '#1f0b3d',
    hillNear: '#2e1054',
    groundTop: '#200c3d',
    groundMid: '#140729',
    groundBot: '#0a0317',
    runeColor: 'rgba(232, 121, 249, 0.3)',
    particleColor: '#e879f9',
    tileTint: 'rgba(232, 121, 249, 0.08)',
  },
};

export interface CanvasUnitRender {
  uid: string | number;
  spriteId: string;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  shield: number;
  alive: boolean;
  koRatio: number; // 0..1 when fading out
  isLeftTeam: boolean;
  sizeScale: number;
  awakening: number;
  accentColor: string;
  roleColor?: string;
  lungeTimer: number;
  flashTimer: number;
  atkBuffTimer: number;
  stunTimer: number;
  slowTimer: number;
  enraged?: boolean;
  bossTelegraph?: { x: number; y: number; progress: number };
}

export interface CanvasProjectileRender {
  kind: 'orb' | 'arrow' | 'slash' | 'frost' | 'fire' | 'star';
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
}

export interface CanvasVfxRender {
  kind: 'ring' | 'meteor' | 'slash' | 'beam' | 'petal' | 'nova' | 'frost' | 'coin' | 'star';
  x: number;
  y: number;
  radius: number;
  color: string;
  progress: number; // 0..1
}

export interface CanvasParticleRender {
  x: number;
  y: number;
  color: string;
  size: number;
  alpha: number;
}

export interface CanvasTextRender {
  x: number;
  y: number;
  text: string;
  color: string;
  scale: number;
  alpha: number;
}

export interface SkillCutInBanner {
  spriteId: string;
  petName: string;
  skillName: string;
  accentColor: string;
  timer: number;
  maxTimer: number;
}

export interface RichArenaRenderPayload {
  biome: BiomeTheme;
  w: number;
  h: number;
  realTime: number;
  simTime: number;
  trauma: number;
  horizonImg: HTMLImageElement | null;
  bgCacheRef: { current: { key: string; canvas: HTMLCanvasElement } | null };
  ambientWeather: Array<{ x: number; y: number; speed: number; phase: number }>;
  units: CanvasUnitRender[];
  projectiles: CanvasProjectileRender[];
  vfx: CanvasVfxRender[];
  particles: CanvasParticleRender[];
  texts: CanvasTextRender[];
  comboBanner?: { text: string; timer: number };
  skillCutIn?: SkillCutInBanner | null;
  isPvP?: boolean;
}

function buildStaticArenaBackdrop(
  biome: BiomeTheme,
  w: number,
  h: number,
  horizonImg: HTMLImageElement | null
): HTMLCanvasElement {
  const pal = RICH_BIOME_PALETTES[biome] ?? RICH_BIOME_PALETTES.meadow;
  const bgCanvas = document.createElement('canvas');
  bgCanvas.width = w;
  bgCanvas.height = h;
  const bctx = bgCanvas.getContext('2d');
  if (!bctx) return bgCanvas;

  bctx.imageSmoothingEnabled = true;
  bctx.imageSmoothingQuality = 'high';

  const skyH = Math.round(h * 0.45);
  const arenaTop = skyH;

  // 1. Deep Atmospheric Sky Gradient
  const skyGrad = bctx.createLinearGradient(0, 0, 0, skyH);
  skyGrad.addColorStop(0, pal.skyTop);
  skyGrad.addColorStop(0.55, pal.skyMid);
  skyGrad.addColorStop(1, pal.skyLow);
  bctx.fillStyle = skyGrad;
  bctx.fillRect(0, 0, w, skyH + 14);

  // Subtle painted horizon blend if image loaded
  if (horizonImg && (biome === 'meadow' || biome === 'sky' || biome === 'forest' || biome === 'citadel')) {
    bctx.save();
    bctx.globalAlpha = biome === 'meadow' ? 0.42 : biome === 'sky' ? 0.34 : 0.22;
    bctx.drawImage(horizonImg, 0, 0, w, Math.round(h * 0.54));
    bctx.restore();
  }

  // Stars for night / cosmic biomes
  if (biome === 'citadel' || biome === 'abyss' || biome === 'forest' || biome === 'volcano') {
    bctx.save();
    for (let i = 0; i < 42; i++) {
      const sx = ((i * 197 + 41) % w);
      const sy = ((i * 89 + 23) % Math.max(40, skyH - 40));
      const sr = (i % 3 === 0 ? 1.8 : 1.0);
      bctx.globalAlpha = 0.35 + (i % 4) * 0.14;
      bctx.fillStyle = biome === 'volcano' ? '#fed7aa' : '#f8fafc';
      bctx.beginPath();
      bctx.arc(sx, sy, sr, 0, Math.PI * 2);
      bctx.fill();
    }
    bctx.restore();
  }

  // Far mountain silhouette
  bctx.fillStyle = pal.hillFar;
  bctx.beginPath();
  bctx.moveTo(0, skyH);
  for (let x = 0; x <= w + 160; x += 160) {
    const peakH = 44 + ((x * 7) % 38);
    bctx.quadraticCurveTo(x + 80, skyH - peakH, x + 160, skyH);
  }
  bctx.lineTo(w, skyH + 20);
  bctx.lineTo(0, skyH + 20);
  bctx.closePath();
  bctx.fill();

  // Near rolling hills / cliffs
  bctx.fillStyle = pal.hillNear;
  bctx.beginPath();
  bctx.moveTo(0, skyH + 4);
  for (let x = 0; x <= w + 120; x += 120) {
    const hillH = 22 + ((x * 5) % 24);
    bctx.quadraticCurveTo(x + 60, skyH - hillH, x + 120, skyH + 4);
  }
  bctx.lineTo(w, skyH + 28);
  bctx.lineTo(0, skyH + 28);
  bctx.closePath();
  bctx.fill();

  // 2. Textured 2.5D Arena Ground Plane
  const floorGrad = bctx.createLinearGradient(0, arenaTop, 0, h);
  floorGrad.addColorStop(0, pal.groundTop);
  floorGrad.addColorStop(0.55, pal.groundMid);
  floorGrad.addColorStop(1, pal.groundBot);
  bctx.fillStyle = floorGrad;
  bctx.fillRect(0, arenaTop, w, h - arenaTop);

  // Horizon cliff rim lip
  bctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
  bctx.fillRect(0, arenaTop, w, 3);
  bctx.fillStyle = 'rgba(2, 6, 23, 0.28)';
  bctx.fillRect(0, arenaTop + 3, w, 6);

  // Perspective Isometric Tile Grid / Stone Pattern on Arena Floor
  bctx.save();
  bctx.strokeStyle = pal.tileTint;
  bctx.lineWidth = 1.25;
  const rows = 6;
  for (let r = 1; r <= rows; r++) {
    const t = Math.pow(r / rows, 1.35);
    const py = arenaTop + t * (h - arenaTop);
    bctx.beginPath();
    bctx.moveTo(0, py);
    bctx.lineTo(w, py);
    bctx.stroke();
  }
  const vanishX = w * 0.5;
  const vanishY = arenaTop - 160;
  for (let col = -8; col <= 8; col++) {
    const botX = vanishX + col * (w / 10);
    const ratio = (arenaTop - vanishY) / (h - vanishY);
    const topX = vanishX + (botX - vanishX) * ratio;
    bctx.beginPath();
    bctx.moveTo(topX, arenaTop);
    bctx.lineTo(botX, h);
    bctx.stroke();
  }
  bctx.restore();

  // Dappled ground foliage / stone accents along upper arena rim
  bctx.save();
  for (let gx = 28; gx < w; gx += 68) {
    const gy = arenaTop + 14 + ((gx * 13) % 18);
    if (biome === 'meadow' || biome === 'forest') {
      bctx.fillStyle = 'rgba(16, 185, 129, 0.25)';
      bctx.beginPath();
      bctx.ellipse(gx, gy, 14, 5, 0, 0, Math.PI * 2);
      bctx.fill();
      bctx.fillStyle = '#fde047';
      if (gx % 136 === 28) {
        bctx.beginPath();
        bctx.arc(gx + 3, gy - 2, 2.2, 0, Math.PI * 2);
        bctx.fill();
      }
    } else {
      bctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
      bctx.beginPath();
      bctx.ellipse(gx, gy, 12, 4.5, 0, 0, Math.PI * 2);
      bctx.fill();
    }
  }
  bctx.restore();

  // Soft stage spotlight glow at combat center
  const centerSpot = bctx.createRadialGradient(
    w * 0.5,
    arenaTop + (h - arenaTop) * 0.44,
    20,
    w * 0.5,
    arenaTop + (h - arenaTop) * 0.44,
    w * 0.45
  );
  centerSpot.addColorStop(0, 'rgba(255, 255, 255, 0.11)');
  centerSpot.addColorStop(1, 'rgba(255, 255, 255, 0)');
  bctx.fillStyle = centerSpot;
  bctx.fillRect(0, arenaTop, w, h - arenaTop);

  return bgCanvas;
}

export function renderRich128BitArena(
  ctx: CanvasRenderingContext2D,
  payload: RichArenaRenderPayload
): void {
  const { biome, w, h, realTime, simTime, trauma, horizonImg, bgCacheRef } = payload;
  const pal = RICH_BIOME_PALETTES[biome] ?? RICH_BIOME_PALETTES.meadow;
  const skyH = Math.round(h * 0.45);
  const arenaTop = skyH;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'medium';

  ctx.save();
  if (trauma > 0.01) {
    const shake = trauma * trauma * 14;
    ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
  }

  // 1. Cached Sky, Mountains & Perspective Ground
  const bgKey = `v2-${w}x${h}x${biome}x${horizonImg ? 1 : 0}`;
  if (!bgCacheRef.current || bgCacheRef.current.key !== bgKey) {
    bgCacheRef.current = {
      key: bgKey,
      canvas: buildStaticArenaBackdrop(biome, w, h, horizonImg),
    };
  }
  if (bgCacheRef.current) {
    ctx.drawImage(bgCacheRef.current.canvas, 0, 0);
  }

  // 2. Dynamic Biome Landmarks, Volumetric Lighting & Clouds
  if (biome === 'meadow' || biome === 'snow' || biome === 'sky') {
    const sunX = Math.round(w * 0.78);
    const sunY = Math.round(skyH * 0.38);
    const sunGlow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 120);
    sunGlow.addColorStop(0, biome === 'snow' ? 'rgba(224,242,254,0.92)' : 'rgba(254,240,138,0.95)');
    sunGlow.addColorStop(0.35, biome === 'snow' ? 'rgba(125,211,252,0.32)' : 'rgba(253,224,71,0.34)');
    sunGlow.addColorStop(1, 'rgba(253,224,71,0)');
    ctx.fillStyle = sunGlow;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 120, 0, Math.PI * 2);
    ctx.fill();

    // Volumetric sun shafts
    ctx.save();
    ctx.fillStyle = biome === 'snow' ? 'rgba(186,230,253,0.06)' : 'rgba(254,240,138,0.075)';
    for (let r = 0; r < 4; r++) {
      ctx.beginPath();
      ctx.moveTo(sunX, sunY);
      ctx.lineTo(sunX - 180 - r * 145, skyH + 90);
      ctx.lineTo(sunX - 90 - r * 145, skyH + 90);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Soft drifting clouds
    ctx.fillStyle = biome === 'snow' ? 'rgba(226,232,240,0.42)' : 'rgba(255,255,255,0.58)';
    for (let i = 0; i < 4; i++) {
      const cx = ((i * 390 + realTime * (12 + i * 3)) % (w + 220)) - 110;
      const cy = 66 + (i % 2) * 34;
      ctx.beginPath();
      ctx.roundRect(Math.round(cx), cy, 118, 22, 11);
      ctx.roundRect(Math.round(cx) + 22, cy - 13, 70, 24, 12);
      ctx.fill();
    }

    if (biome === 'meadow') {
      // Decorative flanking cherry/spirit trees & stone lanterns near horizon
      for (const tx of [Math.round(w * 0.1), Math.round(w * 0.9)]) {
        ctx.fillStyle = '#4a2c2a';
        ctx.fillRect(tx - 6, skyH - 64, 12, 66);
        ctx.fillStyle = '#f9a8d4';
        ctx.beginPath();
        ctx.arc(tx, skyH - 72, 34, 0, Math.PI * 2);
        ctx.arc(tx - 20, skyH - 58, 22, 0, Math.PI * 2);
        ctx.arc(tx + 20, skyH - 58, 22, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (biome === 'citadel' || biome === 'abyss') {
    const moonX = Math.round(w * 0.77);
    const moonY = Math.round(skyH * 0.36);
    const pulse = Math.sin(realTime * 2.4) * 8;
    const mg = ctx.createRadialGradient(moonX, moonY, 10, moonX, moonY, 110 + pulse);
    mg.addColorStop(0, biome === 'abyss' ? 'rgba(232, 121, 249, 0.75)' : '#fef3c7');
    mg.addColorStop(0.35, biome === 'abyss' ? 'rgba(139, 92, 246, 0.34)' : 'rgba(244, 63, 94, 0.25)');
    mg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = mg;
    ctx.beginPath();
    ctx.arc(moonX, moonY, 110 + pulse, 0, Math.PI * 2);
    ctx.fill();

    // Castle pillars + flickering torch braziers along the horizon
    ctx.fillStyle = biome === 'abyss' ? '#16092b' : '#150d28';
    for (let bx = 32; bx < w; bx += 112) {
      ctx.fillRect(bx, skyH - 52, 24, 54);
      const flicker = Math.sin(realTime * 9 + bx) * 3;
      const fg = ctx.createRadialGradient(bx + 12, skyH - 58, 2, bx + 12, skyH - 58, 26 + flicker);
      fg.addColorStop(0, biome === 'abyss' ? '#f0abfc' : '#fde047');
      fg.addColorStop(0.45, biome === 'abyss' ? 'rgba(192,132,252,0.55)' : 'rgba(249,115,22,0.6)');
      fg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.arc(bx + 12, skyH - 58, 26 + flicker, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = biome === 'abyss' ? '#16092b' : '#150d28';
    }
  } else if (biome === 'forest') {
    for (let mx = 80; mx < w; mx += 195) {
      ctx.fillStyle = '#0c3533';
      ctx.beginPath();
      ctx.roundRect(mx - 42, skyH - 96, 24, 98, 8);
      ctx.fill();
      const glowColor = mx % 390 === 80 ? 'rgba(45, 212, 191, 0.38)' : 'rgba(168, 85, 247, 0.38)';
      const mg = ctx.createRadialGradient(mx + 24, skyH - 64, 4, mx + 24, skyH - 64, 52);
      mg.addColorStop(0, glowColor);
      mg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = mg;
      ctx.beginPath();
      ctx.arc(mx + 24, skyH - 64, 52, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = mx % 390 === 80 ? '#2dd4bf' : '#c084fc';
      ctx.beginPath();
      ctx.ellipse(mx + 24, skyH - 64, 30, 14, 0, Math.PI, 0);
      ctx.fill();
    }
  } else if (biome === 'volcano') {
    for (let vx = 60; vx < w; vx += 240) {
      const vg = ctx.createRadialGradient(vx + 30, skyH - 102, 8, vx + 30, skyH - 102, 88);
      vg.addColorStop(0, 'rgba(251, 146, 60, 0.72)');
      vg.addColorStop(1, 'rgba(251, 146, 60, 0)');
      ctx.fillStyle = vg;
      ctx.beginPath();
      ctx.arc(vx + 30, skyH - 102, 88, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#241013';
      ctx.beginPath();
      ctx.moveTo(vx - 85, skyH);
      ctx.lineTo(vx + 30, skyH - 104);
      ctx.lineTo(vx + 145, skyH);
      ctx.closePath();
      ctx.fill();
    }
  } else if (biome === 'ocean') {
    for (let rx = 70; rx < w; rx += 205) {
      const sway = Math.sin(realTime * 0.9 + rx) * 16;
      const rg = ctx.createLinearGradient(rx, 0, rx + 80, skyH + 38);
      rg.addColorStop(0, 'rgba(186, 230, 253, 0.25)');
      rg.addColorStop(1, 'rgba(186, 230, 253, 0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.moveTo(rx, 0);
      ctx.lineTo(rx + 60, 0);
      ctx.lineTo(rx + 132 + sway, skyH + 38);
      ctx.lineTo(rx + 42 + sway, skyH + 38);
      ctx.closePath();
      ctx.fill();
    }
  }

  // 3. Center Grand Battle Rune Circle on the floor
  const arenaCenterX = w * 0.5;
  const arenaCenterY = arenaTop + (h - arenaTop) * 0.45;
  const runeRadiusX = Math.min(w * 0.26, 230);
  const runeRadiusY = Math.min((h - arenaTop) * 0.34, 88);
  ctx.save();
  ctx.strokeStyle = pal.runeColor;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(arenaCenterX, arenaCenterY, runeRadiusX, runeRadiusY, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.setLineDash([10, 8]);
  ctx.lineDashOffset = -realTime * 18;
  ctx.beginPath();
  ctx.ellipse(arenaCenterX, arenaCenterY, runeRadiusX * 0.78, runeRadiusY * 0.78, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Center VS Divider Line for PvP / Tactical alignment
  if (payload.isPvP) {
    const divGrad = ctx.createLinearGradient(arenaCenterX, arenaTop + 8, arenaCenterX, h - 18);
    divGrad.addColorStop(0, 'rgba(251, 191, 36, 0)');
    divGrad.addColorStop(0.5, 'rgba(251, 191, 36, 0.35)');
    divGrad.addColorStop(1, 'rgba(251, 191, 36, 0)');
    ctx.strokeStyle = divGrad;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(arenaCenterX, arenaTop + 8);
    ctx.lineTo(arenaCenterX, h - 18);
    ctx.stroke();
  }
  ctx.restore();

  // 4. Ambient weather drifting particles
  for (const aw of payload.ambientWeather) {
    let ax = aw.x;
    let ay = aw.y;
    if (biome === 'snow') {
      ay = (aw.y + realTime * aw.speed * 1.6) % h;
      ax = (aw.x + Math.sin(realTime + aw.phase) * 26 + w) % w;
    } else if (biome === 'volcano' || biome === 'ocean') {
      ay = h - ((aw.y + realTime * aw.speed * (biome === 'ocean' ? 1.4 : 2)) % h);
      ax = (aw.x + Math.sin(realTime * 2 + aw.phase) * 20 + w) % w;
    } else {
      ax = (aw.x + realTime * aw.speed) % w;
      ay = aw.y + Math.sin(realTime * 2 + aw.phase) * 16;
    }
    ctx.globalAlpha = biome === 'ocean' ? 0.5 : 0.68;
    ctx.fillStyle = pal.particleColor;
    ctx.beginPath();
    ctx.arc(ax, ay, biome === 'ocean' ? 3 : 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // 5. Ground Boss Telegraphs
  for (const u of payload.units) {
    if (u.alive && u.bossTelegraph) {
      const { x: tx, y: ty, progress } = u.bossTelegraph;
      ctx.save();
      ctx.strokeStyle = '#f43f5e';
      ctx.lineWidth = 3;
      ctx.fillStyle = 'rgba(244, 63, 94, 0.25)';
      ctx.beginPath();
      ctx.arc(tx, ty, 125, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(tx, ty, 125 * progress, 0, Math.PI * 2);
      ctx.strokeStyle = '#fde047';
      ctx.stroke();
      ctx.restore();
    }
  }

  // 6. Ground & Skill VFX
  for (const v of payload.vfx) {
    const t = Math.max(0, Math.min(1, v.progress));
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - t);
    ctx.strokeStyle = v.color;
    ctx.fillStyle = v.color;
    ctx.lineWidth = 4;

    if (v.kind === 'ring' || v.kind === 'meteor') {
      ctx.beginPath();
      ctx.arc(v.x, v.y, v.radius * (0.4 + t * 0.75), 0, Math.PI * 2);
      ctx.stroke();
      if (v.kind === 'meteor') {
        ctx.globalAlpha *= 0.28;
        ctx.fill();
      }
    } else if (v.kind === 'slash') {
      // Tapered crescent blade arc!
      const r = v.radius * 0.85;
      ctx.lineWidth = 5 * (1 - t * 0.5);
      ctx.beginPath();
      ctx.arc(v.x - r * 0.25, v.y, r, -Math.PI * 0.42, Math.PI * 0.42);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(v.x - r * 0.2, v.y, r * 0.92, -Math.PI * 0.35, Math.PI * 0.35);
      ctx.stroke();
    } else if (v.kind === 'beam') {
      const bw = Math.max(5, v.radius * 0.4 * (1 - t));
      ctx.globalAlpha *= 0.48;
      ctx.fillRect(Math.round(v.x - bw), 0, Math.round(bw * 2), Math.round(v.y));
      ctx.globalAlpha = 1 - t;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(Math.round(v.x - bw * 0.38), 0, Math.round(bw * 0.76), Math.round(v.y));
    } else if (v.kind === 'nova' || v.kind === 'star') {
      const rays = v.kind === 'star' ? 8 : 10;
      const rInner = v.radius * 0.25 * (1 + t);
      const rOuter = v.radius * (0.45 + t * 0.85);
      ctx.beginPath();
      for (let r = 0; r < rays; r++) {
        const ang = (r / rays) * Math.PI * 2 + t * 2.5;
        ctx.moveTo(v.x + Math.cos(ang) * rInner, v.y + Math.sin(ang) * rInner);
        ctx.lineTo(v.x + Math.cos(ang) * rOuter, v.y + Math.sin(ang) * rOuter);
      }
      ctx.stroke();
    } else if (v.kind === 'petal' || v.kind === 'coin') {
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2 + t * 3;
        const dist = v.radius * 0.6 * (0.3 + t * 0.7);
        const px = Math.round(v.x + Math.cos(ang) * dist);
        const py = Math.round(v.y - t * 30 + Math.sin(ang) * dist * 0.55);
        ctx.beginPath();
        ctx.arc(px, py, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (v.kind === 'frost') {
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        const px = v.x + Math.cos(ang) * v.radius * (0.4 + t * 0.5);
        const py = v.y + Math.sin(ang) * v.radius * (0.4 + t * 0.5);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
    }
    ctx.restore();
  }

  // 7. Depth-Sorted Units
  const sortedUnits = [...payload.units].sort((a, b) => a.y - b.y);
  const animFrame = Math.floor(simTime * 4) % 2;

  for (let idx = 0; idx < sortedUnits.length; idx++) {
    const u = sortedUnits[idx];
    const baseSize = u.isLeftTeam ? 74 : Math.round(68 * Math.max(0.84, u.sizeScale));
    const hdSprite = getHdSpriteCanvas(
      u.spriteId,
      u.lungeTimer > 0 ? 1 : animFrame,
      u.flashTimer > 0
    );

    ctx.save();
    if (!u.alive) ctx.globalAlpha = Math.max(0, u.koRatio);

    // Contact shadow
    const shadowR = Math.round((u.isLeftTeam ? 28 : 26) * u.sizeScale);
    const sg = ctx.createRadialGradient(u.x, u.y + 27 * u.sizeScale, 3, u.x, u.y + 27 * u.sizeScale, shadowR);
    sg.addColorStop(0, 'rgba(2, 6, 23, 0.62)');
    sg.addColorStop(1, 'rgba(2, 6, 23, 0)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.ellipse(u.x, u.y + 27 * u.sizeScale, shadowR, 9.5 * u.sizeScale, 0, 0, Math.PI * 2);
    ctx.fill();

    // Glowing Foot Halo Ring
    if (u.alive) {
      const pulse = 1 + Math.sin(realTime * 5 + idx) * 0.08;
      ctx.strokeStyle = u.isLeftTeam ? u.accentColor : u.enraged ? '#ef4444' : 'rgba(248, 113, 113, 0.6)';
      ctx.globalAlpha = u.isLeftTeam ? (u.awakening > 0 ? 0.9 : 0.55) : 0.48;
      ctx.lineWidth = u.awakening > 0 || u.enraged ? 2.5 : 1.75;
      ctx.beginPath();
      ctx.ellipse(u.x, u.y + 27 * u.sizeScale, shadowR * 1.05 * pulse, 10 * u.sizeScale * pulse, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // Shield Sphere Aura
    if (u.shield > 0 && u.alive) {
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.85)';
      ctx.fillStyle = 'rgba(253, 224, 71, 0.08)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(u.x, u.y, 40 * u.sizeScale, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Attack Buff Ring
    if (u.atkBuffTimer > 0 && u.alive) {
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.82)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(u.x, u.y + 27 * u.sizeScale, 33 * u.sizeScale, 12 * u.sizeScale, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    const bob = u.alive ? Math.sin(simTime * 5.5 + idx) * 3 : 0;
    const lungeOffset = u.lungeTimer > 0 ? (u.isLeftTeam ? 12 : -12) : 0;

    if (hdSprite) {
      if (u.lungeTimer > 0.04 && u.alive) {
        ctx.save();
        ctx.globalAlpha = 0.25;
        ctx.translate(Math.round(u.x - lungeOffset * 0.7), Math.round(u.y + bob));
        if (!u.isLeftTeam) ctx.scale(-1, 1);
        ctx.drawImage(hdSprite, -baseSize / 2, -baseSize / 2, baseSize, baseSize);
        ctx.restore();
      }
      ctx.save();
      ctx.translate(Math.round(u.x + lungeOffset), Math.round(u.y + bob));
      if (!u.isLeftTeam) ctx.scale(-1, 1);
      ctx.drawImage(hdSprite, -baseSize / 2, -baseSize / 2, baseSize, baseSize);
      ctx.restore();
    }

    // Polished Unit Overhead Health & Shield Plate
    if (u.alive) {
      const bw = Math.round(52 * Math.max(0.95, u.sizeScale));
      const bx = Math.round(u.x - bw / 2);
      const by = Math.round(u.y - 44 * Math.max(0.92, u.sizeScale));

      ctx.fillStyle = 'rgba(8, 12, 22, 0.92)';
      ctx.beginPath();
      ctx.roundRect(bx - 1.5, by - 1.5, bw + 3, 8, 4);
      ctx.fill();

      const hpRatio = u.maxHp > 0 ? Math.max(0, Math.min(1, u.hp / u.maxHp)) : 0;
      const hpGrad = ctx.createLinearGradient(bx, by, bx + bw, by);
      if (u.isLeftTeam) {
        hpGrad.addColorStop(0, '#10b981');
        hpGrad.addColorStop(1, '#34d399');
      } else if (u.enraged) {
        hpGrad.addColorStop(0, '#ea580c');
        hpGrad.addColorStop(1, '#fbbf24');
      } else {
        hpGrad.addColorStop(0, '#e11d48');
        hpGrad.addColorStop(1, '#fb7185');
      }
      ctx.fillStyle = hpGrad;
      ctx.beginPath();
      ctx.roundRect(bx, by, Math.max(2, Math.round(hpRatio * bw)), 5, 2.5);
      ctx.fill();

      if (u.shield > 0 && u.maxHp > 0) {
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.roundRect(bx, by - 3.5, Math.min(bw, Math.round((u.shield / u.maxHp) * bw)), 2.5, 1.2);
        ctx.fill();
      }

      if (u.awakening > 0) {
        ctx.font = '700 10px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#fde047';
        ctx.fillText(`★${u.awakening}`, u.x, by - 6);
      }

      if (u.stunTimer > 0) {
        ctx.font = '800 11px "Bricolage Grotesque", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#fde047';
        ctx.fillText('★ CHOÁNG', u.x, by - (u.awakening > 0 ? 17 : 7));
      } else if (u.slowTimer > 0) {
        ctx.font = '700 10px "Bricolage Grotesque", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#7dd3fc';
        ctx.fillText('❄ CHẬM', u.x, by - (u.awakening > 0 ? 17 : 7));
      }
    }

    ctx.restore();
  }

  // 8. Luminous Projectiles with Motion Trails
  for (const p of payload.projectiles) {
    const trailX = p.x - p.vx * 0.032;
    const trailY = p.y - p.vy * 0.032;
    ctx.save();
    ctx.strokeStyle = p.color;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = Math.max(3, p.size * 0.72);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(trailX, trailY);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    ctx.globalAlpha = 1;

    if (p.kind === 'arrow') {
      const ang = Math.atan2(p.vy, p.vx);
      ctx.translate(p.x, p.y);
      ctx.rotate(ang);
      ctx.fillStyle = '#090d16';
      ctx.beginPath();
      ctx.roundRect(-8, -3, 17, 6, 3);
      ctx.fill();
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.roundRect(-7, -2, 15, 4, 2);
      ctx.fill();
    } else {
      const pg = ctx.createRadialGradient(p.x, p.y, 1, p.x, p.y, p.size * 1.25);
      pg.addColorStop(0, '#ffffff');
      pg.addColorStop(0.45, p.color);
      pg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * 1.25, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 9. Soft Impact Particles
  for (const pt of payload.particles) {
    ctx.globalAlpha = Math.max(0, Math.min(1, pt.alpha));
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, Math.max(2, pt.size * 0.55), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // 10. Crisp Floating Combat Numbers
  ctx.textAlign = 'center';
  for (const t of payload.texts) {
    ctx.globalAlpha = Math.max(0, Math.min(1, t.alpha));
    ctx.font = `700 ${Math.round(14 * t.scale)}px "JetBrains Mono", monospace`;
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#070a12';
    ctx.strokeText(t.text, Math.round(t.x), Math.round(t.y));
    ctx.fillStyle = t.color;
    ctx.fillText(t.text, Math.round(t.x), Math.round(t.y));
  }
  ctx.globalAlpha = 1;

  // 11. Cinematic Ultimate Skill Cut-In Ribbon
  if (payload.skillCutIn && payload.skillCutIn.timer > 0) {
    const cut = payload.skillCutIn;
    const fade = Math.min(1, cut.timer * 3.5, (cut.maxTimer - cut.timer) * 6 + 0.25);
    const barW = Math.min(340, w * 0.72);
    const barH = 54;
    const barX = 18;
    const barY = Math.round(h * 0.21);

    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(0.95, fade));
    const grad = ctx.createLinearGradient(barX, barY, barX + barW, barY);
    grad.addColorStop(0, 'rgba(9, 13, 24, 0.94)');
    grad.addColorStop(0.75, 'rgba(18, 26, 46, 0.88)');
    grad.addColorStop(1, 'rgba(18, 26, 46, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(barX, barY, barW, barH, 12);
    ctx.fill();

    ctx.strokeStyle = cut.accentColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(barX, barY, barW * 0.85, barH, 12);
    ctx.stroke();

    const cutSprite = getHdSpriteCanvas(cut.spriteId, 1, false);
    if (cutSprite) {
      ctx.drawImage(cutSprite, barX + 8, barY + 5, 44, 44);
    }
    ctx.textAlign = 'left';
    ctx.font = '700 11px "JetBrains Mono", monospace';
    ctx.fillStyle = cut.accentColor;
    ctx.fillText(`TUYỆT CHIÊU · ${cut.petName}`, barX + 60, barY + 21);
    ctx.font = '800 16px "Bricolage Grotesque", sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(cut.skillName, barX + 60, barY + 41);
    ctx.restore();
  }

  // 12. Combo Chain Highlight
  if (payload.comboBanner && payload.comboBanner.timer > 0 && payload.comboBanner.text) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, payload.comboBanner.timer * 1.4);
    ctx.font = '800 18px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#090d16';
    ctx.strokeText(payload.comboBanner.text, w * 0.5, 96);
    ctx.fillStyle = '#fde047';
    ctx.fillText(payload.comboBanner.text, w * 0.5, 96);
    ctx.restore();
  }

  // 13. Subtle Atmospheric Frame Vignette
  const vig = ctx.createRadialGradient(
    w * 0.5,
    h * 0.5,
    Math.min(w, h) * 0.36,
    w * 0.5,
    h * 0.5,
    Math.max(w, h) * 0.72
  );
  vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vig.addColorStop(1, 'rgba(3, 6, 14, 0.42)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);

  ctx.restore();
}
