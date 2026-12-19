import { DEMO_LEVELS, WORLD_HEIGHT, WORLD_WIDTH } from './wordLevels';
import type {
  InputSnapshot,
  Particle,
  ParticleKind,
  SoftSoilZone,
  WordEntity,
  WordSpec,
  WorldEvent,
  WorldState,
} from './wordWorldTypes';

export const GRAVITY = 560;
export const PLAYER_SPEED = 98;
export const PLAYER_ACCEL = 880;
export const PLAYER_FRICTION = 760;
export const JUMP_VELOCITY = -215;
export const SPRING_VELOCITY = -345;
export const COYOTE_TIME = 0.1;
export const JUMP_BUFFER_TIME = 0.12;
export const MAX_ACTIVE_WORDS = 5;
export const PARTICLE_POOL_SIZE = 180;
export const SOIL_COL_WIDTH = 4;

interface RectBox {
  x: number;
  y: number;
  w: number;
  h: number;
  kind?: 'solid' | 'weak' | 'gate' | 'flammable' | 'word';
  wordRef?: WordEntity;
  weakIndex?: number;
}

function createParticlePool(): Particle[] {
  const pool: Particle[] = [];
  for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
    pool.push({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      life: 0,
      maxLife: 1,
      size: 2,
      color: '#ffffff',
      kind: 'dust',
      gravity: 100,
    });
  }
  return pool;
}

export function spawnParticle(
  world: WorldState,
  x: number,
  y: number,
  vx: number,
  vy: number,
  maxLife: number,
  size: number,
  color: string,
  kind: ParticleKind,
  gravity = 160
): void {
  const p = world.particles[world.particleCursor];
  world.particleCursor = (world.particleCursor + 1) % world.particles.length;
  p.active = true;
  p.x = x;
  p.y = y;
  p.vx = vx;
  p.vy = vy;
  p.life = 0;
  p.maxLife = maxLife;
  p.size = size;
  p.color = color;
  p.kind = kind;
  p.gravity = gravity;
}

export function emitBurst(
  world: WorldState,
  x: number,
  y: number,
  count: number,
  color: string,
  kind: ParticleKind,
  speed = 70,
  gravity = 190
): void {
  for (let i = 0; i < count; i++) {
    const angle = -Math.PI * Math.random();
    const mag = speed * (0.35 + Math.random() * 0.75);
    spawnParticle(
      world,
      x + (Math.random() - 0.5) * 8,
      y + (Math.random() - 0.5) * 4,
      Math.cos(angle) * mag,
      Math.sin(angle) * mag - 15,
      0.35 + Math.random() * 0.45,
      Math.random() > 0.45 ? 2 : 1,
      color,
      kind,
      gravity
    );
  }
}

function pushEvent(world: WorldState, evt: WorldEvent): void {
  world.events.push(evt);
}

export function createWorldForLevel(levelIndex: number): WorldState {
  const safeIndex = Math.max(0, Math.min(DEMO_LEVELS.length - 1, levelIndex));
  const def = DEMO_LEVELS[safeIndex];

  const softSoils: SoftSoilZone[] = def.softSoils.map((s) => {
    const cols = Math.max(1, Math.ceil(s.w / SOIL_COL_WIDTH));
    return {
      id: s.id,
      x: s.x,
      baseY: s.baseY,
      w: s.w,
      bottomY: s.bottomY,
      colWidth: SOIL_COL_WIDTH,
      depths: new Array(cols).fill(0),
      maxDepth: s.maxDepth ?? 20,
    };
  });

  return {
    levelIndex: safeIndex,
    levelName: def.name,
    levelHint: def.hint,
    width: WORLD_WIDTH,
    height: WORLD_HEIGHT,
    time: 0,
    elapsedPlayTime: 0,
    hitstopTimer: 0,
    shakeTrauma: 0,
    maxActiveWords: MAX_ACTIVE_WORDS,
    nextWordId: 1,
    wordsSpawnedCount: 0,
    cleared: false,
    failed: false,
    player: {
      x: def.playerSpawn.x,
      y: def.playerSpawn.y,
      vx: 0,
      vy: 0,
      w: 12,
      h: 16,
      facing: 1,
      grounded: false,
      wasGrounded: false,
      coyoteTimer: 0,
      jumpBufferTimer: 0,
      walkDistance: 0,
      squashX: 1,
      squashY: 1,
      dead: false,
      deathTimer: 0,
    },
    solids: def.solids.map((s) => ({ ...s })),
    softSoils,
    weakPlatforms: def.weakPlatforms.map((w) => ({
      ...w,
      broken: false,
      crackProgress: 0,
    })),
    switches: def.switches.map((sw) => ({
      ...sw,
      pressed: false,
    })),
    gates: def.gates.map((g) => ({
      ...g,
      openProgress: 0,
      isOpen: false,
    })),
    flammables: def.flammables.map((f) => ({
      ...f,
      burning: false,
      burnTimer: 0,
      maxBurnTime: f.maxBurnTime ?? 1.0,
      destroyed: false,
    })),
    portal: { ...def.portal },
    words: [],
    particles: createParticlePool(),
    particleCursor: 0,
    events: [],
  };
}

export function getSoftSoilSurfaceY(soil: SoftSoilZone, worldX: number): number {
  const local = Math.floor((worldX - soil.x) / soil.colWidth);
  const idx = Math.max(0, Math.min(soil.depths.length - 1, local));
  return soil.baseY + soil.depths[idx];
}

export function getSoftSoilSurfaceForSpan(
  soil: SoftSoilZone,
  x: number,
  w: number
): number {
  const startIdx = Math.max(0, Math.floor((x - soil.x) / soil.colWidth));
  const endIdx = Math.min(
    soil.depths.length - 1,
    Math.floor((x + w - 0.1 - soil.x) / soil.colWidth)
  );
  let minY = Infinity;
  for (let i = startIdx; i <= endIdx; i++) {
    const sy = soil.baseY + soil.depths[i];
    if (sy < minY) minY = sy;
  }
  return minY === Infinity ? soil.baseY : minY;
}

export function dentSoftSoil(
  world: WorldState,
  soil: SoftSoilZone,
  impactX: number,
  impactWidth: number,
  forceAmount: number
): number {
  const centerX = impactX + impactWidth * 0.5;
  const radius = impactWidth * 0.65 + 10;
  let totalDelta = 0;

  for (let i = 0; i < soil.depths.length; i++) {
    const colCenterX = soil.x + (i + 0.5) * soil.colWidth;
    const dist = Math.abs(colCenterX - centerX);
    if (dist <= radius) {
      const falloff = Math.cos((dist / radius) * (Math.PI * 0.5));
      const targetAdd = forceAmount * Math.max(0.15, falloff);
      const prev = soil.depths[i];
      const next = Math.min(soil.maxDepth, prev + targetAdd);
      if (next > prev) {
        totalDelta += next - prev;
        soil.depths[i] = next;
      }
    }
  }

  // Smooth sharp cliffs slightly across neighbors so dents look like organic displaced earth
  if (totalDelta > 0.2) {
    const copy = [...soil.depths];
    for (let i = 1; i < copy.length - 1; i++) {
      soil.depths[i] = Math.min(
        soil.maxDepth,
        copy[i] * 0.72 + (copy[i - 1] + copy[i + 1]) * 0.14
      );
    }
    emitBurst(
      world,
      centerX,
      getSoftSoilSurfaceY(soil, centerX),
      Math.min(18, Math.max(6, Math.round(totalDelta * 0.9))),
      '#685478',
      'dust',
      75,
      220
    );
    pushEvent(world, {
      type: 'soil_dent',
      x: centerX,
      y: getSoftSoilSurfaceY(soil, centerX),
      intensity: Math.min(1, totalDelta / 12),
    });
  }
  return totalDelta;
}

export function spawnWordInWorld(
  world: WorldState,
  spec: WordSpec,
  customPos?: { x: number; y: number }
): WordEntity {
  // Enforce active word cap (4-5 words) by dissolving the oldest word cleanly
  while (world.words.length >= world.maxActiveWords) {
    const removed = world.words.shift();
    if (removed) {
      emitBurst(
        world,
        removed.x + removed.width * 0.5,
        removed.y + removed.height * 0.5,
        10,
        removed.spec.accentColor,
        'rune',
        55,
        40
      );
    }
  }

  const forwardOffset = spec.shape === 'bridge' ? 14 : 5;
  const spawnX = customPos
    ? Math.max(4, Math.min(world.width - spec.width - 4, customPos.x - spec.width * 0.5))
    : Math.max(
        8,
        Math.min(
          world.width - spec.width - 8,
          world.player.x +
            (world.player.facing === 1 ? world.player.w + forwardOffset : -spec.width - forwardOffset)
        )
      );
  const spawnY = customPos
    ? Math.max(12, Math.min(world.height - spec.height - 8, customPos.y - spec.height * 0.5))
    : Math.max(16, world.player.y - 26);

  const entity: WordEntity = {
    id: world.nextWordId++,
    word: spec.word,
    spec,
    x: spawnX,
    y: spawnY,
    vx: 0,
    vy: spec.shape === 'anvil' || spec.shape === 'block' ? 28 : 10,
    width: spec.width,
    height: spec.height,
    grounded: false,
    wasGrounded: false,
    burning: false,
    burnTimer: 0,
    maxBurnTime: 1.15,
    springCompress: 0,
    squashX: 0.78,
    squashY: 1.24,
    spawnAnim: 1,
    slammedOnce: false,
  };

  world.words.push(entity);
  world.wordsSpawnedCount += 1;
  emitBurst(
    world,
    entity.x + entity.width * 0.5,
    entity.y + entity.height * 0.5,
    8,
    spec.accentColor,
    'rune',
    55,
    25
  );
  pushEvent(world, {
    type: 'word_spawn',
    x: entity.x + entity.width * 0.5,
    y: entity.y + entity.height * 0.5,
  });

  return entity;
}

function rectsOverlap(
  ax: number,
  ay: number,
  aw: number,
  ah: number,
  bx: number,
  by: number,
  bw: number,
  bh: number
): boolean {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

function gatherBlockingRects(world: WorldState, ignoreWordId?: number): RectBox[] {
  const list: RectBox[] = [];
  for (const s of world.solids) {
    list.push({ x: s.x, y: s.y, w: s.w, h: s.h, kind: 'solid' });
  }
  for (let i = 0; i < world.weakPlatforms.length; i++) {
    const wp = world.weakPlatforms[i];
    if (!wp.broken) {
      list.push({ x: wp.x, y: wp.y, w: wp.w, h: wp.h, kind: 'weak', weakIndex: i });
    }
  }
  for (const g of world.gates) {
    const remainingH = Math.round(g.h * (1 - g.openProgress));
    if (remainingH > 3) {
      list.push({ x: g.x, y: g.y, w: g.w, h: remainingH, kind: 'gate' });
    }
  }
  for (const f of world.flammables) {
    if (!f.destroyed) {
      list.push({ x: f.x, y: f.y, w: f.w, h: f.h, kind: 'flammable' });
    }
  }
  for (const w of world.words) {
    if (w.id === ignoreWordId) continue;
    if (w.spec.shape === 'flame') continue;
    list.push({ x: w.x, y: w.y, w: w.width, h: w.height, kind: 'word', wordRef: w });
  }
  return list;
}

function resolveSoftSoilSupport(
  world: WorldState,
  x: number,
  y: number,
  w: number,
  h: number,
  vy: number,
  prevBottom: number,
  isHeavyDeformer: boolean
): { y: number; landed: boolean; dented: boolean; hitSpeed: number } {
  let newY = y;
  let landed = false;
  let dented = false;
  let hitSpeed = 0;

  for (const soil of world.softSoils) {
    if (x + w <= soil.x + 0.5 || x >= soil.x + soil.w - 0.5) continue;
    const surfaceY = getSoftSoilSurfaceForSpan(soil, x, w);
    const bottom = newY + h;
    if (vy >= 0 && prevBottom <= surfaceY + 7 && bottom >= surfaceY) {
      hitSpeed = vy;
      if (isHeavyDeformer && vy > 40) {
        const dentDepth = Math.min(13, 3.5 + vy * 0.032);
        const delta = dentSoftSoil(world, soil, x, w, dentDepth);
        if (delta > 0.3) dented = true;
      } else if (isHeavyDeformer) {
        // Resting heavy object gently settles slightly into uncompacted soil
        const curMid = getSoftSoilSurfaceY(soil, x + w * 0.5);
        if (curMid - soil.baseY < 6) {
          dentSoftSoil(world, soil, x, w, 0.35);
        }
      }
      newY = getSoftSoilSurfaceForSpan(soil, x, w) - h;
      landed = true;
    }
  }

  return { y: newY, landed, dented, hitSpeed };
}

export function stepWorld(
  world: WorldState,
  rawDt: number,
  input: InputSnapshot
): void {
  const dt = Math.min(Math.max(rawDt, 0), 0.05);
  world.events.length = 0;
  world.time += dt;
  world.shakeTrauma = Math.max(0, world.shakeTrauma - dt * 2.4);

  // Update pooled particles even during hitstop
  for (let i = 0; i < world.particles.length; i++) {
    const p = world.particles[i];
    if (!p.active) continue;
    p.life += dt;
    if (p.life >= p.maxLife) {
      p.active = false;
      continue;
    }
    p.vy += p.gravity * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }

  if (world.hitstopTimer > 0) {
    world.hitstopTimer = Math.max(0, world.hitstopTimer - dt);
    return;
  }

  if (world.cleared || world.failed) {
    return;
  }

  world.elapsedPlayTime += dt;

  // 1. Step Word Entities (physics, pushing, soil denting, weak platforms, fire)
  for (let wi = 0; wi < world.words.length; wi++) {
    const word = world.words[wi];
    word.spawnAnim = Math.max(0, word.spawnAnim - dt * 4.5);
    word.springCompress = Math.max(0, word.springCompress - dt * 4.2);
    word.squashX += (1 - word.squashX) * Math.min(1, dt * 14);
    word.squashY += (1 - word.squashY) * Math.min(1, dt * 14);
    word.wasGrounded = word.grounded;

    const gravityScale = word.spec.shape === 'flame' ? 0.55 : 1;
    word.vy = Math.min(440, word.vy + GRAVITY * gravityScale * dt);

    // Friction on horizontal motion
    const damp = word.grounded ? 10 : 2.5;
    word.vx -= word.vx * Math.min(1, damp * dt);
    if (Math.abs(word.vx) < 1) word.vx = 0;

    const blockers = gatherBlockingRects(world, word.id);

    // Horizontal move
    word.x += word.vx * dt;
    if (word.x < 0) {
      word.x = 0;
      word.vx = 0;
    }
    if (word.x + word.width > world.width) {
      word.x = world.width - word.width;
      word.vx = 0;
    }

    for (const b of blockers) {
      if (rectsOverlap(word.x, word.y, word.width, word.height, b.x, b.y, b.w, b.h)) {
        if (word.vx > 0) word.x = b.x - word.width;
        else if (word.vx < 0) word.x = b.x + b.w;
        word.vx = 0;
      }
    }

    // Vertical move
    const prevBottom = word.y + word.height;
    const impactVy = word.vy;
    word.y += word.vy * dt;
    word.grounded = false;

    for (const b of blockers) {
      if (!rectsOverlap(word.x, word.y, word.width, word.height, b.x, b.y, b.w, b.h)) {
        continue;
      }
      if (word.vy >= 0 && prevBottom <= b.y + 8) {
        // Weak platform shatter check for heavy objects
        if (b.kind === 'weak' && b.weakIndex !== undefined && word.spec.mass >= 3.0) {
          const wp = world.weakPlatforms[b.weakIndex];
          wp.broken = true;
          word.vy = Math.max(40, impactVy * 0.45);
          world.hitstopTimer = 0.045;
          world.shakeTrauma = Math.min(1, world.shakeTrauma + 0.55);
          emitBurst(world, wp.x + wp.w * 0.5, wp.y + 4, 18, '#9b6b4d', 'wood', 95, 240);
          pushEvent(world, { type: 'wood_shatter', x: wp.x + wp.w * 0.5, y: wp.y });
          continue;
        }

        // Bouncing onto a spring word
        if (b.kind === 'word' && b.wordRef?.spec.shape === 'spring' && impactVy > 35) {
          word.y = b.y - word.height;
          word.vy = -Math.max(220, impactVy * 0.85 * b.wordRef.spec.bounciness);
          b.wordRef.springCompress = 1;
          pushEvent(world, { type: 'spring_bounce', x: b.x + b.w * 0.5, y: b.y });
          continue;
        }

        word.y = b.y - word.height;
        if (!word.wasGrounded && impactVy > 95) {
          word.squashX = 1.24;
          word.squashY = 0.76;
          if (word.spec.deformsSoil && word.spec.mass >= 4) {
            world.shakeTrauma = Math.min(1, world.shakeTrauma + 0.35);
            emitBurst(world, word.x + word.width * 0.5, word.y + word.height, 8, '#98a4be', 'spark', 60, 180);
            pushEvent(world, {
              type: 'anvil_slam',
              x: word.x + word.width * 0.5,
              y: word.y + word.height,
              intensity: Math.min(1, impactVy / 280),
            });
          }
        }
        word.vy = 0;
        word.grounded = true;
      } else if (word.vy < 0) {
        word.y = b.y + b.h;
        word.vy = 0;
      }
    }

    // Soft soil support & denting
    const soilRes = resolveSoftSoilSupport(
      world,
      word.x,
      word.y,
      word.width,
      word.height,
      word.vy,
      prevBottom,
      word.spec.deformsSoil
    );
    if (soilRes.landed) {
      word.y = soilRes.y;
      if (!word.wasGrounded && soilRes.hitSpeed > 80 && word.spec.deformsSoil) {
        word.squashX = 1.28;
        word.squashY = 0.72;
        world.shakeTrauma = Math.min(1, world.shakeTrauma + (soilRes.dented ? 0.45 : 0.25));
        world.hitstopTimer = Math.max(world.hitstopTimer, soilRes.dented ? 0.035 : 0);
        pushEvent(world, {
          type: 'anvil_slam',
          x: word.x + word.width * 0.5,
          y: word.y + word.height,
          intensity: Math.min(1, soilRes.hitSpeed / 260),
        });
      }
      word.vy = 0;
      word.grounded = true;
    }

    // Emit ambient embers for flame words
    if (word.spec.heatSource && Math.random() < dt * 18) {
      spawnParticle(
        world,
        word.x + 2 + Math.random() * (word.width - 4),
        word.y + 4,
        (Math.random() - 0.5) * 18,
        -25 - Math.random() * 28,
        0.35 + Math.random() * 0.25,
        Math.random() > 0.5 ? 2 : 1,
        Math.random() > 0.4 ? '#ffcb6b' : '#e66c37',
        'ember',
        -20
      );
    }
  }

  // Remove words that fell way below abyss
  world.words = world.words.filter((w) => w.y < world.height + 70);

  // 2. Heat & Fire Propagation (Fire words -> flammable barriers & flammable words)
  for (const w of world.words) {
    if (!w.spec.heatSource) continue;
    const hx = w.x - 10;
    const hy = w.y - 10;
    const hw = w.width + 20;
    const hh = w.height + 20;

    for (const f of world.flammables) {
      if (!f.destroyed && !f.burning && rectsOverlap(hx, hy, hw, hh, f.x, f.y, f.w, f.h)) {
        f.burning = true;
        pushEvent(world, { type: 'fire_ignite', x: f.x + f.w * 0.5, y: f.y + f.h * 0.5 });
      }
    }

    for (const other of world.words) {
      if (other.id !== w.id && other.spec.flammable && !other.burning) {
        if (rectsOverlap(hx, hy, hw, hh, other.x, other.y, other.width, other.height)) {
          other.burning = true;
          pushEvent(world, {
            type: 'fire_ignite',
            x: other.x + other.width * 0.5,
            y: other.y + other.height * 0.5,
          });
        }
      }
    }
  }

  // Spread fire between adjacent burning objects
  for (const f of world.flammables) {
    if (!f.burning || f.destroyed) continue;
    f.burnTimer += dt;
    if (Math.random() < dt * 24) {
      spawnParticle(
        world,
        f.x + Math.random() * f.w,
        f.y + Math.random() * f.h,
        (Math.random() - 0.5) * 22,
        -35 - Math.random() * 30,
        0.35 + Math.random() * 0.25,
        2,
        Math.random() > 0.4 ? '#ffcb6b' : '#f06c3a',
        'ember',
        -30
      );
    }
    if (f.burnTimer >= f.maxBurnTime) {
      f.destroyed = true;
      emitBurst(world, f.x + f.w * 0.5, f.y + f.h * 0.5, 16, '#8a5d4b', 'smoke', 55, -20);
    }
  }

  for (let i = world.words.length - 1; i >= 0; i--) {
    const w = world.words[i];
    if (!w.burning) continue;
    w.burnTimer += dt;
    if (Math.random() < dt * 22) {
      spawnParticle(
        world,
        w.x + Math.random() * w.width,
        w.y + 2,
        (Math.random() - 0.5) * 18,
        -28 - Math.random() * 24,
        0.3 + Math.random() * 0.2,
        2,
        '#ff9f4d',
        'ember',
        -20
      );
    }
    if (w.burnTimer >= w.maxBurnTime) {
      emitBurst(
        world,
        w.x + w.width * 0.5,
        w.y + w.height * 0.5,
        14,
        '#786c7a',
        'smoke',
        50,
        -25
      );
      world.words.splice(i, 1);
    }
  }

  // 3. Pressure Switches & Gates
  for (const sw of world.switches) {
    const wasPressed = sw.pressed;
    let totalMass = 0;

    // Check player standing on switch (player mass = 1.2)
    if (
      rectsOverlap(
        world.player.x,
        world.player.y + world.player.h - 2,
        world.player.w,
        5,
        sw.x,
        sw.y - 3,
        sw.w,
        sw.h + 4
      )
    ) {
      totalMass += 1.2;
    }

    // Check heavy words resting on switch
    for (const w of world.words) {
      if (
        rectsOverlap(
          w.x,
          w.y + w.height - 3,
          w.width,
          6,
          sw.x - 2,
          sw.y - 4,
          sw.w + 4,
          sw.h + 5
        )
      ) {
        totalMass += w.spec.mass;
      }
    }

    sw.pressed = totalMass >= sw.requiredMass;
    if (!wasPressed && sw.pressed) {
      pushEvent(world, { type: 'switch_press', x: sw.x + sw.w * 0.5, y: sw.y });
    }
  }

  for (const g of world.gates) {
    const linked = world.switches.some(
      (sw) => sw.targetGateId === g.id && sw.pressed
    );
    const wasOpen = g.isOpen;
    g.isOpen = linked;
    if (!wasOpen && g.isOpen) {
      pushEvent(world, { type: 'gate_open', x: g.x + g.w * 0.5, y: g.y + g.h * 0.5 });
    }
    const targetProgress = g.isOpen ? 1 : 0;
    g.openProgress += (targetProgress - g.openProgress) * Math.min(1, dt * 8);
  }

  // 4. Player Movement, Coyote Time, Jump Buffer, Pushing Heavy Words & Springs
  const p = world.player;
  p.wasGrounded = p.grounded;
  p.squashX += (1 - p.squashX) * Math.min(1, dt * 15);
  p.squashY += (1 - p.squashY) * Math.min(1, dt * 15);

  if (p.grounded) {
    p.coyoteTimer = COYOTE_TIME;
  } else {
    p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);
  }

  if (input.jumpJustPressed) {
    p.jumpBufferTimer = JUMP_BUFFER_TIME;
  } else {
    p.jumpBufferTimer = Math.max(0, p.jumpBufferTimer - dt);
  }

  const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  if (moveDir !== 0) {
    p.facing = moveDir as 1 | -1;
    p.vx += moveDir * PLAYER_ACCEL * dt;
    if (Math.abs(p.vx) > PLAYER_SPEED) {
      p.vx = moveDir * PLAYER_SPEED;
    }
  } else {
    const decel = PLAYER_FRICTION * dt;
    if (Math.abs(p.vx) <= decel) p.vx = 0;
    else p.vx -= Math.sign(p.vx) * decel;
  }

  // Execute buffered jump with coyote time
  if (p.jumpBufferTimer > 0 && p.coyoteTimer > 0) {
    p.vy = JUMP_VELOCITY;
    p.grounded = false;
    p.coyoteTimer = 0;
    p.jumpBufferTimer = 0;
    p.squashX = 0.82;
    p.squashY = 1.2;
    emitBurst(world, p.x + p.w * 0.5, p.y + p.h, 5, '#9d93b8', 'dust', 40, 120);
    pushEvent(world, { type: 'player_jump', x: p.x + p.w * 0.5, y: p.y + p.h });
  }

  // Variable jump height cut
  if (input.jumpJustReleased && p.vy < -60) {
    p.vy *= 0.48;
  }

  p.vy = Math.min(460, p.vy + GRAVITY * dt);

  const playerBlockers = gatherBlockingRects(world);

  // Horizontal movement + pushing pushable word entities
  const prevPx = p.x;
  p.x += p.vx * dt;
  if (p.x < 0) {
    p.x = 0;
    p.vx = 0;
  }
  if (p.x + p.w > world.width) {
    p.x = world.width - p.w;
    p.vx = 0;
  }

  for (const b of playerBlockers) {
    if (!rectsOverlap(p.x, p.y, p.w, p.h, b.x, b.y, b.w, b.h)) continue;

    // Allow stepping gently up a tiny <= 5px ledge (like dented soil edge or switch)
    const stepUpDelta = p.y + p.h - b.y;
    if (p.grounded && stepUpDelta > 0 && stepUpDelta <= 5) {
      p.y = b.y - p.h;
      continue;
    }

    if (b.kind === 'word' && b.wordRef) {
      const targetWord = b.wordRef;
      const pushFactor = Math.max(0.28, 1.3 / Math.max(1, targetWord.spec.mass * 0.35));
      const pushVel = moveDir * PLAYER_SPEED * pushFactor;
      if (moveDir !== 0) {
        targetWord.vx = pushVel;
        // Nudge immediately so pushing feels responsive
        const nudge = pushVel * dt;
        targetWord.x = Math.max(0, Math.min(world.width - targetWord.width, targetWord.x + nudge));
      }
    }

    if (p.x + p.w * 0.5 < b.x + b.w * 0.5 && p.vx >= 0) {
      p.x = b.x - p.w;
      p.vx = 0;
    } else if (p.vx <= 0) {
      p.x = b.x + b.w;
      p.vx = 0;
    }
  }

  if (p.grounded) {
    p.walkDistance += Math.abs(p.x - prevPx);
  }

  // Vertical movement
  const prevPBottom = p.y + p.h;
  const fallVy = p.vy;
  p.y += p.vy * dt;
  p.grounded = false;

  for (const b of playerBlockers) {
    if (!rectsOverlap(p.x, p.y, p.w, p.h, b.x, b.y, b.w, b.h)) continue;

    if (p.vy >= 0 && prevPBottom <= b.y + 8) {
      // Spring bounce!
      if (b.kind === 'word' && b.wordRef?.spec.shape === 'spring') {
        p.y = b.y - p.h;
        p.vy = SPRING_VELOCITY * Math.min(1.15, b.wordRef.spec.bounciness / 1.5);
        p.grounded = false;
        p.squashX = 0.76;
        p.squashY = 1.32;
        b.wordRef.springCompress = 1;
        emitBurst(world, b.x + b.w * 0.5, b.y, 10, b.wordRef.spec.accentColor, 'rune', 75, 110);
        pushEvent(world, { type: 'spring_bounce', x: b.x + b.w * 0.5, y: b.y });
        continue;
      }

      p.y = b.y - p.h;
      if (!p.wasGrounded && fallVy > 85) {
        p.squashX = 1.24;
        p.squashY = 0.78;
        emitBurst(world, p.x + p.w * 0.5, p.y + p.h, 4, '#8b7fa8', 'dust', 45, 130);
        pushEvent(world, {
          type: 'player_land',
          x: p.x + p.w * 0.5,
          y: p.y + p.h,
          intensity: Math.min(1, fallVy / 300),
        });
      }
      p.vy = 0;
      p.grounded = true;
    } else if (p.vy < 0) {
      p.y = b.y + b.h;
      p.vy = 0;
    }
  }

  // Soft soil support for player
  const playerSoil = resolveSoftSoilSupport(
    world,
    p.x,
    p.y,
    p.w,
    p.h,
    p.vy,
    prevPBottom,
    false
  );
  if (playerSoil.landed) {
    p.y = playerSoil.y;
    if (!p.wasGrounded && playerSoil.hitSpeed > 85) {
      p.squashX = 1.22;
      p.squashY = 0.8;
      emitBurst(world, p.x + p.w * 0.5, p.y + p.h, 4, '#685478', 'dust', 40, 140);
      pushEvent(world, {
        type: 'player_land',
        x: p.x + p.w * 0.5,
        y: p.y + p.h,
        intensity: Math.min(1, playerSoil.hitSpeed / 300),
      });
    }
    p.vy = 0;
    p.grounded = true;
  }

  // Check abyss fall
  if (p.y > world.height + 26) {
    p.dead = true;
    world.failed = true;
    pushEvent(world, { type: 'player_fall', x: p.x + p.w * 0.5, y: world.height });
    return;
  }

  // Check Portal clear
  if (
    rectsOverlap(
      p.x,
      p.y,
      p.w,
      p.h,
      world.portal.x + 2,
      world.portal.y + 4,
      world.portal.w - 4,
      world.portal.h - 4
    )
  ) {
    world.cleared = true;
    emitBurst(
      world,
      world.portal.x + world.portal.w * 0.5,
      world.portal.y + world.portal.h * 0.5,
      24,
      '#c5a3ff',
      'rune',
      95,
      30
    );
    pushEvent(world, {
      type: 'portal_clear',
      x: world.portal.x + world.portal.w * 0.5,
      y: world.portal.y + world.portal.h * 0.5,
    });
  }
}
