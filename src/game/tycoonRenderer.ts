import type { TycoonAssets } from './assets/assetLoader';
import {
  STATIONS,
  WORLD_W,
  WORLD_H,
  evaluateSkyAndLighting,
  getCropStage,
  isPlotRipe,
  type ContextAction,
  type CustomerActor,
  type TycoonGameState,
} from './tycoonRules';

export interface FxParticle {
  active: boolean;
  kind: 'water' | 'fire' | 'sparkle' | 'heart' | 'coin';
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  scale: number;
}

export class FxParticlePool {
  private pool: FxParticle[];
  private cursor = 0;

  constructor(capacity = 96) {
    this.pool = Array.from({ length: capacity }, () => ({
      active: false,
      kind: 'sparkle',
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      life: 0,
      maxLife: 1,
      scale: 1,
    }));
  }

  spawnBurst(
    kind: FxParticle['kind'],
    x: number,
    y: number,
    count = 5
  ): void {
    for (let i = 0; i < count; i++) {
      const p = this.pool[this.cursor];
      this.cursor = (this.cursor + 1) % this.pool.length;
      p.active = true;
      p.kind = kind;
      p.x = x + (Math.random() - 0.5) * 28;
      p.y = y + (Math.random() - 0.5) * 16;
      p.vx = (Math.random() - 0.5) * 34;
      p.vy = kind === 'water' ? -25 - Math.random() * 25 : -42 - Math.random() * 34;
      p.life = 0;
      p.maxLife = kind === 'heart' || kind === 'coin' ? 1.05 : 0.7;
      p.scale = 0.85 + Math.random() * 0.35;
    }
  }

  update(dt: number): void {
    for (let i = 0; i < this.pool.length; i++) {
      const p = this.pool[i];
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind === 'water') {
        p.vy += 90 * dt;
      }
    }
  }

  render(ctx: CanvasRenderingContext2D, assets: TycoonAssets): void {
    for (let i = 0; i < this.pool.length; i++) {
      const p = this.pool[i];
      if (!p.active) continue;
      const t = p.life / p.maxLife;
      const alpha = t < 0.2 ? t / 0.2 : Math.max(0, 1 - (t - 0.2) / 0.8);
      let sprite: HTMLCanvasElement;
      if (p.kind === 'water') {
        sprite = assets.fx.water[Math.min(3, Math.floor(t * 4))];
      } else if (p.kind === 'fire') {
        sprite = assets.fx.fire[Math.min(3, Math.floor(t * 4))];
      } else if (p.kind === 'sparkle') {
        sprite = assets.fx.sparkle[Math.min(3, Math.floor(t * 4))];
      } else if (p.kind === 'heart') {
        sprite = assets.fx.hearts[Math.floor(t * 4) % assets.fx.hearts.length];
      } else {
        sprite = assets.fx.coins[Math.floor(t * 4) % assets.fx.coins.length];
      }
      const size = 28 * p.scale;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.drawImage(sprite, p.x - size / 2, p.y - size / 2, size, size);
      ctx.restore();
    }
  }
}

interface DrawableItem {
  ySort: number;
  draw: () => void;
}

function drawCenteredSprite(
  ctx: CanvasRenderingContext2D,
  img: HTMLCanvasElement,
  x: number,
  y: number,
  targetW: number,
  anchorY = 0.85
): void {
  const ratio = img.height / Math.max(1, img.width);
  const w = targetW;
  const h = targetW * ratio;
  ctx.drawImage(img, x - w / 2, y - h * anchorY, w, h);
}

let cachedTerrainDay: HTMLCanvasElement | null = null;
let cachedTerrainNight: HTMLCanvasElement | null = null;

function buildTerrainCanvas(assets: TycoonAssets, lightsOn: boolean): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = WORLD_W;
  c.height = WORLD_H;
  const ctx = c.getContext('2d');
  if (!ctx) return c;

  ctx.imageSmoothingEnabled = false;
  const groundTop = 195;
  ctx.fillStyle = lightsOn ? '#3f5f37' : '#5e8f44';
  ctx.fillRect(0, groundTop, WORLD_W, WORLD_H - groundTop);

  // 1. Staggered isometric grass & flower meadow (2:1 diamond interlocking grid)
  const colStep = 128;
  const rowStep = 31;
  for (let row = 0; row <= 36; row++) {
    const gy = 212 + row * rowStep;
    const offsetX = row % 2 === 1 ? colStep / 2 : 0;
    for (let col = -1; col <= 9; col++) {
      const gx = col * colStep + offsetX;
      const isFlower = ((row * 7 + col * 13) & 7) === 0;
      const tile = isFlower ? assets.tiles.grassFlower : assets.tiles.grass;
      drawCenteredSprite(ctx, tile, gx, gy, 136, 0.52);
    }
  }

  // 2. Dirt yard under farm plots (left) & livestock pens (right)
  for (let row = 0; row < 8; row++) {
    const dy = 740 + row * 31;
    const offsetX = row % 2 === 1 ? 64 : 0;
    for (let col = 0; col < 4; col++) {
      drawCenteredSprite(ctx, assets.tiles.dirtTile, 130 + col * 128 + offsetX, dy, 136, 0.52);
    }
  }
  for (let row = 0; row < 9; row++) {
    const dy = 745 + row * 31;
    const offsetX = row % 2 === 1 ? 64 : 0;
    for (let col = 0; col < 3; col++) {
      drawCenteredSprite(ctx, assets.tiles.dirtTile, 675 + col * 128 + offsetX, dy, 136, 0.52);
    }
  }

  // 3. Stone walkway connecting Flower Arch -> Patio -> Garden
  const stonePoints: Array<[number, number]> = [
    [135, 360],
    [200, 392],
    [265, 424],
    [335, 435],
    [400, 465],
    [400, 535],
    [418, 602],
    [470, 638],
    [535, 610],
  ];
  for (const [sx, sy] of stonePoints) {
    drawCenteredSprite(ctx, assets.tiles.stoneTile, sx, sy, 130, 0.54);
  }

  // 4. Staggered isometric Bistro Wood Deck & Checkered Kitchen Floor
  const floorStepX = 148;
  const floorStepY = 40;
  for (let row = 0; row < 8; row++) {
    const wy = 280 + row * floorStepY;
    const ox = row % 2 === 1 ? floorStepX / 2 : 0;
    for (let col = 0; col < 2; col++) {
      drawCenteredSprite(ctx, assets.tiles.woodFloor, 455 + col * floorStepX + ox, wy, 158, 0.52);
    }
    for (let col = 0; col < 2; col++) {
      drawCenteredSprite(ctx, assets.tiles.kitchenFloor, 735 + col * floorStepX + ox, wy, 158, 0.52);
    }
  }

  // Cozy rug under dining center
  drawCenteredSprite(ctx, assets.tiles.rug, 540, 425, 138, 0.55);

  // Corner walls & Bistro Exterior Facade at North edge
  drawCenteredSprite(ctx, assets.tiles.wallWindow, 505, 210, 175, 0.78);
  drawCenteredSprite(ctx, assets.tiles.wallCorner, 815, 210, 175, 0.78);
  const bistroImg = lightsOn ? assets.exterior.restaurantNight : assets.exterior.restaurantDay;
  drawCenteredSprite(ctx, bistroImg, 675, 212, 245, 0.92);

  // Fence along garden boundary
  drawCenteredSprite(ctx, assets.tiles.fenceGate, 175, 668, 175, 0.78);
  drawCenteredSprite(ctx, assets.tiles.fenceGate, 775, 668, 175, 0.78);

  return c;
}

export function renderTycoonFrame(
  ctx: CanvasRenderingContext2D,
  params: {
    assets: TycoonAssets;
    state: TycoonGameState;
    camera: { x: number; y: number };
    viewW: number;
    viewH: number;
    clock: number;
    fxPool: FxParticlePool;
    activeAction: ContextAction | null;
    isTitleDemo: boolean;
  }
): void {
  const { assets, state, camera, viewW, viewH, clock, fxPool, activeAction, isTitleDemo } = params;
  const skyInfo = evaluateSkyAndLighting(state.timeMinutes, state.weather);

  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, viewW, viewH);

  // Camera transform: keeps world readable on portrait mobile and fills wide desktop viewports edge-to-edge
  const baseZoom = viewW < 640 ? 0.92 : 1.05;
  const zoom = Math.max(baseZoom, (viewW + 32) / WORLD_W);
  const halfW = viewW / (2 * zoom);
  const halfH = viewH / (2 * zoom);
  const minCamX = Math.min(halfW, WORLD_W / 2);
  const maxCamX = Math.max(WORLD_W - halfW, WORLD_W / 2);
  const camX = isTitleDemo
    ? 520 + Math.sin(clock * 0.22) * 35
    : Math.max(minCamX, Math.min(maxCamX, camera.x));
  const camY = isTitleDemo
    ? 295 + Math.cos(clock * 0.18) * 18
    : Math.max(halfH, Math.min(WORLD_H - halfH, camera.y));

  // 1. Sky backdrop across top & seamless meadow fill below horizon (no sidebars on wide screens)
  const worldTopScreenY = Math.round((195 - (camY - halfH)) * zoom);
  const skyH = isTitleDemo ? Math.round(viewH * 0.44) : Math.max(0, worldTopScreenY + 24);
  const skyBase =
    skyInfo.phase === 'morning'
      ? assets.sky.morning
      : skyInfo.phase === 'sunset'
      ? assets.sky.sunset
      : skyInfo.phase === 'dusk'
      ? assets.sky.dusk
      : assets.sky.night;

  ctx.fillStyle = skyInfo.lightsOn ? '#3f5f37' : '#5e8f44';
  ctx.fillRect(0, 0, viewW, viewH);

  if (skyH > 0) {
    ctx.drawImage(skyBase, 0, 0, viewW, Math.max(160, skyH + 18));
  }

  ctx.save();
  ctx.scale(zoom, zoom);
  ctx.translate(halfW - camX, halfH - camY);

  // 2. Draw pre-baked static terrain canvas (1 drawImage instead of 140+ tiles/frame)
  if (skyInfo.lightsOn) {
    if (!cachedTerrainNight) cachedTerrainNight = buildTerrainCanvas(assets, true);
    ctx.drawImage(cachedTerrainNight, 0, 0);
  } else {
    if (!cachedTerrainDay) cachedTerrainDay = buildTerrainCanvas(assets, false);
    ctx.drawImage(cachedTerrainDay, 0, 0);
  }

  // 3. Soil Plots
  for (const plot of state.plots) {
    const soilSprite = assets.soil[plot.state];
    drawCenteredSprite(ctx, soilSprite, plot.x, plot.y, 108, 0.58);
    if (plot.crop) {
      const stage = getCropStage(plot);
      const cropSprite = assets.crops[plot.crop][stage];
      drawCenteredSprite(ctx, cropSprite, plot.x, plot.y - 6, 74, 0.78);
      if (isPlotRipe(plot)) {
        const pulse = 0.55 + Math.sin(clock * 5 + plot.x) * 0.35;
        ctx.save();
        ctx.globalAlpha = pulse;
        const sp = assets.fx.sparkle[Math.floor(clock * 6) % assets.fx.sparkle.length];
        ctx.drawImage(sp, plot.x - 16, plot.y - 62, 32, 32);
        ctx.restore();
      } else if (plot.state === 'dry') {
        // Gentle water drop hint
        ctx.save();
        ctx.globalAlpha = 0.7 + Math.sin(clock * 4) * 0.2;
        ctx.drawImage(assets.fx.water[3], plot.x - 12, plot.y - 50, 24, 24);
        ctx.restore();
      }
    }
  }

  // Action Target Highlight Ring
  if (activeAction && !isTitleDemo) {
    const pulse = 0.55 + Math.sin(clock * 6) * 0.3;
    ctx.save();
    ctx.strokeStyle = `rgba(255, 222, 110, ${pulse})`;
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.ellipse(activeAction.x, activeAction.y + 8, 42, 22, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // 4. Y-sorted Props, Buildings, Tables, Pets, Customers & Chef
  const drawList: DrawableItem[] = [];

  // Entrance Flower Arch
  drawList.push({
    ySort: STATIONS.flowerArch.y,
    draw: () => drawCenteredSprite(ctx, assets.exterior.flowerArch, STATIONS.flowerArch.x, STATIONS.flowerArch.y, 142, 0.85),
  });

  // Flower boxes & potted plants & wall lanterns
  drawList.push({
    ySort: 255,
    draw: () => {
      drawCenteredSprite(ctx, assets.tiles.wallLantern, 425, 250, 42, 0.8);
      drawCenteredSprite(ctx, assets.tiles.wallLantern, 920, 250, 42, 0.8);
      drawCenteredSprite(ctx, assets.kitchenProps.menuBoard, 392, 275, 58, 0.85);
      drawCenteredSprite(ctx, assets.kitchenProps.spiceRack, 635, 268, 72, 0.85);
    },
  });

  drawList.push({
    ySort: 580,
    draw: () => {
      drawCenteredSprite(ctx, assets.tiles.flowerBox, 260, 575, 76, 0.82);
      drawCenteredSprite(ctx, assets.kitchenProps.pottedPlant, 605, 578, 66, 0.88);
    },
  });

  // Kitchen stations
  drawList.push({
    ySort: STATIONS.stove.y,
    draw: () => {
      drawCenteredSprite(ctx, assets.kitchenProps.brickStove, STATIONS.stove.x, STATIONS.stove.y, 118, 0.78);
      if (state.cookingJob) {
        const fireFrame = assets.fx.fire[Math.floor(clock * 9) % assets.fx.fire.length];
        ctx.drawImage(fireFrame, STATIONS.stove.x - 18, STATIONS.stove.y - 82, 36, 46);
      }
    },
  });

  drawList.push({
    ySort: STATIONS.prepCounter.y,
    draw: () => drawCenteredSprite(ctx, assets.kitchenProps.prepCounter, STATIONS.prepCounter.x, STATIONS.prepCounter.y, 118, 0.78),
  });

  drawList.push({
    ySort: STATIONS.cashRegister.y,
    draw: () => {
      drawCenteredSprite(ctx, assets.kitchenProps.cashRegister, STATIONS.cashRegister.x, STATIONS.cashRegister.y, 92, 0.82);
      if (state.upgrades.includes('pet_lucky_cat')) {
        drawCenteredSprite(ctx, assets.petsAndUpgrades.luckyCat, STATIONS.cashRegister.x + 8, STATIONS.cashRegister.y - 34, 48, 0.85);
      }
    },
  });

  drawList.push({
    ySort: STATIONS.sink.y,
    draw: () => drawCenteredSprite(ctx, assets.kitchenProps.sink, STATIONS.sink.x, STATIONS.sink.y, 102, 0.78),
  });

  drawList.push({
    ySort: STATIONS.compostBin.y,
    draw: () => drawCenteredSprite(ctx, assets.kitchenProps.compostBin, STATIONS.compostBin.x, STATIONS.compostBin.y, 66, 0.82),
  });

  // Upgrades: String lights, Juice cart, Pets
  if (state.upgrades.includes('upgrade_string_lights')) {
    drawList.push({
      ySort: 268,
      draw: () => drawCenteredSprite(ctx, assets.petsAndUpgrades.stringLights, 370, 268, 175, 0.88),
    });
  }
  if (state.upgrades.includes('upgrade_juice_cart')) {
    drawList.push({
      ySort: 425,
      draw: () => drawCenteredSprite(ctx, assets.petsAndUpgrades.juiceCart, 200, 425, 118, 0.84),
    });
  }
  if (state.upgrades.includes('pet_cat')) {
    drawList.push({
      ySort: STATIONS.catCushion.y,
      draw: () => {
        const catSprite = state.catSleeping ? assets.petsAndUpgrades.catSleep : assets.petsAndUpgrades.catSit;
        drawCenteredSprite(ctx, catSprite, STATIONS.catCushion.x, STATIONS.catCushion.y, state.catSleeping ? 78 : 54, 0.85);
      },
    });
  }
  if (state.upgrades.includes('pet_corgi')) {
    drawList.push({
      ySort: state.corgiPos.y,
      draw: () => {
        ctx.save();
        ctx.translate(state.corgiPos.x, state.corgiPos.y);
        if (state.corgiPos.dirX < 0) ctx.scale(-1, 1);
        const hop = Math.abs(Math.sin(clock * 8)) * 4;
        drawCenteredSprite(ctx, assets.petsAndUpgrades.corgi, 0, -hop, 56, 0.85);
        ctx.restore();
      },
    });
  }

  // Dining tables
  for (const t of state.tables) {
    drawList.push({
      ySort: t.y,
      draw: () => {
        const cust = state.customers.find((c) => c.id === t.customerId);
        const isServed = cust?.state === 'eating';
        if (t.style === 'umbrella') {
          drawCenteredSprite(ctx, assets.exterior.umbrellaTable, t.x, t.y, 108, 0.82);
        } else if (t.style === 'booth') {
          drawCenteredSprite(ctx, assets.kitchenProps.boothTable, t.x, t.y, 126, 0.8);
        } else {
          const tblSprite = isServed
            ? assets.kitchenProps.roundTableServed
            : assets.kitchenProps.roundTableEmpty;
          drawCenteredSprite(ctx, tblSprite, t.x, t.y, 108, 0.8);
        }
        if (t.status === 'dirty') {
          drawCenteredSprite(ctx, assets.kitchenProps.dirtyPlates, t.x, t.y - 16, 44, 0.82);
        }
      },
    });
  }

  // Livestock, Orchard & Farm Props
  drawList.push({
    ySort: 765,
    draw: () => {
      drawCenteredSprite(ctx, assets.exterior.chickenCoop, 700, 765, 134, 0.85);
      const hop = Math.abs(Math.sin(clock * 4)) * 3;
      drawCenteredSprite(ctx, assets.farmToolsAndAnimals.hen, 755, 815 - hop, 46, 0.88);
    },
  });

  drawList.push({
    ySort: 905,
    draw: () => {
      drawCenteredSprite(ctx, assets.exterior.cowBarn, 870, 905, 152, 0.85);
      const sway = Math.sin(clock * 2.2) * 2;
      drawCenteredSprite(ctx, assets.farmToolsAndAnimals.cow, 770 + sway, 955, 76, 0.88);
    },
  });

  drawList.push({
    ySort: 1090,
    draw: () => {
      drawCenteredSprite(ctx, assets.petsAndUpgrades.appleTree, 185, 1090, 146, 0.86);
      drawCenteredSprite(ctx, assets.petsAndUpgrades.lemonTree, 365, 1090, 142, 0.86);
      drawCenteredSprite(ctx, assets.petsAndUpgrades.beehive, 540, 1090, 92, 0.85);
      drawCenteredSprite(ctx, assets.tiles.well, 690, 1090, 96, 0.86);
      drawCenteredSprite(ctx, assets.exterior.deliveryCrate, 860, 1090, 86, 0.85);
    },
  });

  // Producer ready badges
  for (const prod of state.producers) {
    if (!prod.ready) continue;
    drawList.push({
      ySort: prod.y + 40,
      draw: () => {
        const bob = Math.sin(clock * 4.5 + prod.x) * 4;
        const sp = assets.fx.sparkle[Math.floor(clock * 5) % assets.fx.sparkle.length];
        ctx.drawImage(sp, prod.x - 16, prod.y - 84 + bob, 32, 32);
      },
    });
  }

  // Customers
  for (const cust of state.customers) {
    drawList.push({
      ySort: cust.y + 4,
      draw: () => drawCustomer(ctx, assets, cust, clock),
    });
  }

  // Chef Player
  drawList.push({
    ySort: state.player.y + 6,
    draw: () => drawChefPlayer(ctx, assets, state, clock),
  });

  drawList.sort((a, b) => a.ySort - b.ySort);
  for (const item of drawList) {
    item.draw();
  }

  // 5. Interactive Particle FX
  fxPool.render(ctx, assets);

  // 6. Night Darkness & Warm Lights Overlay
  if (skyInfo.darkness > 0.02) {
    ctx.save();
    ctx.fillStyle = `rgba(18, 24, 52, ${skyInfo.darkness.toFixed(3)})`;
    ctx.fillRect(0, 0, WORLD_W, WORLD_H);
    ctx.restore();

    if (skyInfo.lightsOn) {
      const lights: Array<[number, number, number]> = [
        [STATIONS.stove.x, STATIONS.stove.y - 24, 145],
        [425, 250, 115],
        [920, 250, 115],
        [515, 420, 150],
        [675, 195, 165],
      ];
      if (state.upgrades.includes('upgrade_string_lights')) {
        lights.push([370, 260, 160], [320, 320, 130]);
      }
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const [lx, ly, rad] of lights) {
        const grad = ctx.createRadialGradient(lx, ly, rad * 0.1, lx, ly, rad);
        grad.addColorStop(0, 'rgba(255, 200, 105, 0.34)');
        grad.addColorStop(1, 'rgba(255, 160, 65, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(lx, ly, rad, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  ctx.restore();

  // 7. Screen-space Weather VFX (natural aspect ratio, zero distortion on portrait/desktop)
  if (state.weather === 'rain') {
    const rainFrame = assets.weatherVfx.rain[Math.floor(clock * 8) % assets.weatherVfx.rain.length];
    const tileW = 280;
    const tileH = 152;
    ctx.save();
    ctx.globalAlpha = 0.65;
    for (let rx = 0; rx < viewW; rx += tileW) {
      for (let ry = 0; ry < viewH; ry += tileH) {
        ctx.drawImage(rainFrame, rx, ry, tileW, tileH);
      }
    }
    ctx.restore();
  } else if (skyInfo.phase === 'night' || skyInfo.phase === 'dusk') {
    const ffFrame = assets.weatherVfx.fireflies[Math.floor(clock * 2.4) % assets.weatherVfx.fireflies.length];
    const fw = 240;
    const fh = 130;
    ctx.save();
    ctx.globalAlpha = 0.85;
    ctx.drawImage(ffFrame, viewW * 0.08, viewH * 0.34, fw, fh);
    if (viewW > 540) {
      ctx.drawImage(ffFrame, viewW * 0.62, viewH * 0.56, fw, fh);
    }
    ctx.restore();
  } else {
    const windIdx = Math.floor(clock * 3.5) % assets.weatherVfx.wind.length;
    const windFrame = assets.weatherVfx.wind[windIdx];
    const ww = 210;
    const wh = 114;
    const driftX = ((clock * 26) % (viewW + ww)) - ww;
    ctx.save();
    ctx.globalAlpha = 0.72;
    ctx.drawImage(windFrame, driftX, isTitleDemo ? viewH * 0.14 : viewH * 0.24, ww, wh);
    ctx.restore();
  }
}

function drawChefPlayer(
  ctx: CanvasRenderingContext2D,
  assets: TycoonAssets,
  state: TycoonGameState,
  clock: number
): void {
  const p = state.player;
  // Oval shadow under feet
  ctx.save();
  ctx.fillStyle = 'rgba(20, 14, 10, 0.28)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + 4, 22, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  let frame: HTMLCanvasElement;
  if (p.actionAnim) {
    const frames = assets.chefAction[p.actionAnim.kind];
    const idx = Math.min(frames.length - 1, Math.floor((p.actionAnim.timer / p.actionAnim.duration) * frames.length));
    frame = frames[idx];
    const ratio = frame.height / Math.max(1, frame.width);
    const drawH = 82;
    const drawW = drawH / ratio;
    ctx.drawImage(frame, p.x - drawW / 2, p.y - drawH + 10, drawW, drawH);
    return;
  }

  const dirSet = assets.chefMove[p.dir];
  if (p.carryingDish) {
    const idx = p.moving ? Math.floor(p.stepDist / 16) % dirSet.carry.length : 0;
    frame = dirSet.carry[idx];
  } else if (p.moving) {
    const idx = Math.floor(p.stepDist / 14) % dirSet.walk.length;
    frame = dirSet.walk[idx];
  } else {
    const idx = Math.floor(clock * 2.2) % dirSet.idle.length;
    frame = dirSet.idle[idx];
  }

  const ratio = frame.height / Math.max(1, frame.width);
  const drawH = 82;
  const drawW = drawH / ratio;
  const bob = p.moving ? Math.abs(Math.sin(p.stepDist * 0.18)) * 3 : 0;
  ctx.drawImage(frame, p.x - drawW / 2, p.y - drawH + 10 - bob, drawW, drawH);

  // Floating indicator of carried dish or dirty plates
  if (p.carryingDish) {
    const dishImg = assets.dishes[p.carryingDish].canvas;
    ctx.drawImage(dishImg, p.x - 16, p.y - 108 - bob, 32, 32);
  } else if (p.carryingDirtyPlates > 0) {
    drawCenteredSprite(ctx, assets.kitchenProps.dirtyPlates, p.x, p.y - 78 - bob, 32, 0.8);
  }
}

function drawCustomer(
  ctx: CanvasRenderingContext2D,
  assets: TycoonAssets,
  cust: CustomerActor,
  clock: number
): void {
  ctx.save();
  ctx.fillStyle = 'rgba(20, 14, 10, 0.25)';
  ctx.beginPath();
  ctx.ellipse(cust.x, cust.y + 4, 20, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const set = assets.customers[cust.kind];
  let frame = set.walk;
  if (cust.state === 'waiting') frame = set.sit;
  else if (cust.state === 'eating' || cust.state === 'happy_leaving') frame = set.happy;
  else if (cust.state === 'angry_leaving') frame = set.angry;

  const ratio = frame.height / Math.max(1, frame.width);
  const drawH = 78;
  const drawW = drawH / ratio;
  const bob = cust.state === 'entering' || cust.state === 'happy_leaving' ? Math.abs(Math.sin(cust.animTime * 8)) * 3 : 0;
  ctx.drawImage(frame, cust.x - drawW / 2, cust.y - drawH + 8 - bob, drawW, drawH);

  // Overhead reaction or order icon
  if (cust.state === 'waiting') {
    const ratioLeft = cust.patience / Math.max(1, cust.maxPatience);
    const dishCanvas = assets.dishes[cust.orderDishId].canvas;
    const floatY = cust.y - 96 + Math.sin(clock * 3 + cust.x) * 2.5;
    if (ratioLeft <= 0.28) {
      drawCenteredSprite(ctx, assets.ui.bubbles.angry, cust.x + 20, floatY + 12, 32, 0.5);
    } else if (ratioLeft <= 0.55) {
      drawCenteredSprite(ctx, assets.ui.bubbles.wait, cust.x + 20, floatY + 12, 32, 0.5);
    }
    ctx.drawImage(dishCanvas, cust.x - 16, floatY - 14, 32, 32);
  } else if (cust.state === 'eating' || cust.state === 'happy_leaving') {
    drawCenteredSprite(ctx, assets.ui.bubbles.heart, cust.x, cust.y - 88, 34, 0.5);
  } else if (cust.state === 'angry_leaving') {
    drawCenteredSprite(ctx, assets.ui.bubbles.angry, cust.x, cust.y - 88, 34, 0.5);
  }
}
