import { useEffect, useRef, type MutableRefObject } from 'react';
import {
  BOSSES,
  WEAPONS,
  type BossId,
  type CharmId,
  type DifficultyMode,
  type WeaponId,
} from '../game/cupheadData';
import {
  ARENA_HEIGHT,
  ARENA_WIDTH,
  addSuperMeter,
  applyPetrifyBreakMash,
  applyVariableJumpCut,
  calculateVictoryGrade,
  canExecuteJump,
  clampFrameDt,
  computeBossPhase,
  COYOTE_TIME_SEC,
  DASH_BUFFER_SEC,
  findParryHit,
  getBossMaxHp,
  getDamageMultiplier,
  getHeroMaxHp,
  getSuperCardsCount,
  GROUND_Y,
  HERO_DASH_COOLDOWN,
  HERO_DASH_DURATION,
  HERO_DASH_SPEED,
  HERO_GRAVITY,
  HERO_JUMP_VEL,
  HERO_PARRY_BOUNCE_VEL,
  HERO_RUN_SPEED,
  JUMP_BUFFER_SEC,
  MAX_SUPER_METER,
  selectBossSpriteKey,
  selectHeroSpriteKey,
  selectPlaneSpriteKey,
} from '../game/cupheadRules';
import { cupheadAudio } from '../game/cupheadAudio';
import { getCupheadSpriteEntry, preloadCupheadSprites } from '../game/cupheadSprites';
import type { HudSnapshot, TouchControlState } from './CupheadHud';
import type { RunResultSnapshot } from './CupheadModals';

interface PlayerShot {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  damage: number;
  radius: number;
  color: string;
  coreColor: string;
  life: number;
  maxLife: number;
  weapon: WeaponId;
  isEx: boolean;
  isMegaBeam: boolean;
  boomerangTimer: number;
  dirX: number;
}

interface BossShot {
  id: number;
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  gravity: number;
  radius: number;
  pink: boolean;
  parried: boolean;
  shootable: boolean;
  hp: number;
  kind:
    | 'orb'
    | 'card'
    | 'tear'
    | 'carrot'
    | 'chip'
    | 'wave'
    | 'puffer'
    | 'turtle'
    | 'mine'
    | 'seahorse'
    | 'geyser'
    | 'ghost'
    | 'eel';
  color: string;
  life: number;
  spin: number;
  subTimer?: number;
}

interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  ring: boolean;
}

interface CupheadCanvasProps {
  runKey: number;
  bossId: BossId;
  difficulty: DifficultyMode;
  primaryWeapon: WeaponId;
  secondaryWeapon: WeaponId;
  charm: CharmId;
  paused: boolean;
  touchRef: MutableRefObject<TouchControlState>;
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onRunFinished: (result: RunResultSnapshot) => void;
  onTogglePause: () => void;
  onToggleMute: () => void;
  onRestart: () => void;
}

const PARTICLE_POOL_SIZE = 200;
const PLAYER_SHOT_POOL_SIZE = 72;
const BOSS_SHOT_POOL_SIZE = 64;

export function CupheadCanvas({
  runKey,
  bossId,
  difficulty,
  primaryWeapon,
  secondaryWeapon,
  charm,
  paused,
  touchRef,
  onHudUpdate,
  onRunFinished,
  onTogglePause,
  onToggleMute,
  onRestart,
}: CupheadCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Store latest props in refs so 60Hz loop stays isolated and never tears down on HUD updates
  const pausedRef = useRef(paused);
  pausedRef.current = paused;

  const callbacksRef = useRef({
    onHudUpdate,
    onRunFinished,
    onTogglePause,
    onToggleMute,
    onRestart,
  });
  callbacksRef.current = {
    onHudUpdate,
    onRunFinished,
    onTogglePause,
    onToggleMute,
    onRestart,
  };

  useEffect(() => {
    void preloadCupheadSprites();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const bossDef = BOSSES[bossId];
    const heroMaxHp = getHeroMaxHp(charm);
    const dmgMult = getDamageMultiplier(charm, difficulty);
    const bossMaxHp = getBossMaxHp(bossId, difficulty);

    // Pre-allocated zero-GC pools
    const particles: Particle[] = Array.from({ length: PARTICLE_POOL_SIZE }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      size: 6,
      color: '#fff8e7',
      life: 0,
      maxLife: 0.4,
      ring: false,
    }));
    let particleCursor = 0;

    const playerShots: PlayerShot[] = Array.from({ length: PLAYER_SHOT_POOL_SIZE }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      damage: 10,
      radius: 9,
      color: '#38bdf8',
      coreColor: '#ffffff',
      life: 0,
      maxLife: 1,
      weapon: 'peashooter',
      isEx: false,
      isMegaBeam: false,
      boomerangTimer: 0,
      dirX: 1,
    }));

    const bossShots: BossShot[] = Array.from({ length: BOSS_SHOT_POOL_SIZE }, (_, idx) => ({
      id: idx + 1,
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      gravity: 0,
      radius: 16,
      pink: false,
      parried: false,
      shootable: false,
      hp: 10,
      kind: 'orb',
      color: '#38bdf8',
      life: 0,
      spin: 0,
    }));
    let nextBossShotId = 100;

    const spawnParticle = (
      x: number,
      y: number,
      vx: number,
      vy: number,
      size: number,
      color: string,
      maxLife: number,
      ring = false
    ) => {
      const p = particles[particleCursor];
      particleCursor = (particleCursor + 1) % PARTICLE_POOL_SIZE;
      p.active = true;
      p.x = x;
      p.y = y;
      p.vx = vx;
      p.vy = vy;
      p.size = size;
      p.color = color;
      p.life = 0;
      p.maxLife = maxLife;
      p.ring = ring;
    };

    const spawnParticleBurst = (
      x: number,
      y: number,
      count: number,
      color: string,
      speed = 240,
      size = 7
    ) => {
      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
        const spd = speed * (0.45 + Math.random() * 0.7);
        spawnParticle(
          x,
          y,
          Math.cos(ang) * spd,
          Math.sin(ang) * spd - 40,
          size * (0.7 + Math.random() * 0.6),
          color,
          0.28 + Math.random() * 0.25,
          false
        );
      }
    };

    const spawnPlayerShot = (spec: Omit<PlayerShot, 'active'>) => {
      for (const s of playerShots) {
        if (!s.active) {
          Object.assign(s, spec, { active: true });
          return;
        }
      }
    };

    const spawnBossShot = (spec: Omit<BossShot, 'id' | 'active' | 'parried'>) => {
      for (const s of bossShots) {
        if (!s.active) {
          Object.assign(s, spec, { id: nextBossShotId++, active: true, parried: false });
          return;
        }
      }
    };

    const isPlaneStage = Boolean(bossDef.isPlaneStage);

    // Hero simulation state
    const hero = {
      x: 220,
      y: isPlaneStage ? 330 : GROUND_Y,
      vx: 0,
      vy: 0,
      facing: 1 as 1 | -1,
      grounded: !isPlaneStage,
      coyoteTimer: 0,
      jumpBufferTimer: 0,
      dashBufferTimer: 0,
      dashTimer: 0,
      dashCooldown: 0,
      dashDir: 1 as 1 | -1,
      ducking: false,
      aimUp: false,
      shrinking: false,
      petrifyTimer: 0,
      planeParrySpin: 0,
      fireCooldown: 0,
      exAnimTimer: 0,
      hurtTimer: 0,
      invulnTimer: 0,
      squashX: 1,
      squashY: 1,
      runDist: 0,
      hp: heroMaxHp,
      maxHp: heroMaxHp,
      superMeter: 100, // Start with 1 EX card ready so players can feel EX blast early!
      parries: 0,
      exUsed: 0,
      activeSlot: 'primary' as 'primary' | 'secondary',
      parryCooldown: 0,
      pSugarAvailable: charm === 'p_sugar',
    };

    // Boss simulation state
    const boss = {
      x: isPlaneStage ? 1055 : 980,
      y: isPlaneStage ? 645 : GROUND_Y,
      vx: 0,
      vy: 0,
      facing: -1 as 1 | -1,
      hp: bossMaxHp,
      maxHp: bossMaxHp,
      phase: 1 as 1 | 2 | 3,
      aiState: 'idle' as 'idle' | 'windup' | 'attack' | 'hurt',
      aiTimer: 1.25, // Fair opening 1.25s beat so player is safe without input for first few seconds
      attackIndex: 0,
      squashX: 1,
      squashY: 1,
      hitFlashTimer: 0,
      radiusX: isPlaneStage ? 115 : 74,
      radiusY: isPlaneStage ? 165 : 92,
      tombTargetX: 640,
      tombSlammed: false,
      slimeAirborne: false,
      koTimer: 0,
    };

    let elapsedSec = 0;
    let hitstopTimer = 0;
    let trauma = 0;
    let gazeTelegraphTimer = 0;
    let gazeActiveTimer = 0;
    let gazeCooldown = 3.2;
    let caveScroll = 0;
    let bannerText = 'SẴN SÀNG! WALLOP!';
    let bannerTimer = 1.45;
    let runState: 'playing' | 'ko_victory' | 'ko_defeat' | 'done' = 'playing';
    let lastHudSignature = '';

    // Input tracking
    const keys = new Set<string>();
    const justPressed = new Set<string>();
    let prevJumpHeld = false;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (pausedRef.current) {
        if (e.key === 'Escape' || e.key.toLowerCase() === 'p') {
          e.preventDefault();
          callbacksRef.current.onTogglePause();
        }
        return;
      }

      const code = e.code;
      const lower = e.key.toLowerCase();

      if (code === 'Escape' || lower === 'p') {
        e.preventDefault();
        callbacksRef.current.onTogglePause();
        return;
      }
      if (lower === 'm') {
        e.preventDefault();
        callbacksRef.current.onToggleMute();
        return;
      }
      if (lower === 'r') {
        e.preventDefault();
        callbacksRef.current.onRestart();
        return;
      }
      if (code === 'Tab' || lower === 'e') {
        e.preventDefault();
        justPressed.add('SWAP');
      }
      if (
        code === 'Space' ||
        code === 'ArrowUp' ||
        code === 'ArrowDown' ||
        code === 'ArrowLeft' ||
        code === 'ArrowRight'
      ) {
        e.preventDefault();
      }

      if (!keys.has(code)) {
        justPressed.add(code);
      }
      keys.add(code);
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keys.delete(e.code);
    };

    const clearInputs = () => {
      keys.clear();
      justPressed.clear();
      touchRef.current.moveX = 0;
      touchRef.current.aimY = 0;
      touchRef.current.duck = false;
      touchRef.current.shootHeld = false;
      touchRef.current.jumpHeld = false;
      touchRef.current.shrinkHeld = false;
    };

    const handleVisibility = () => {
      if (document.hidden) clearInputs();
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', clearInputs);
    document.addEventListener('visibilitychange', handleVisibility);

    // Fixed native 1280x720 arena buffer scaled cleanly via CSS for rock-solid 60fps compositing
    canvas.width = ARENA_WIDTH;
    canvas.height = ARENA_HEIGHT;
    const syncContainerTint = () => {
      container.style.backgroundColor = bossDef.backdropPalette.curtain;
    };
    syncContainerTint();

    cupheadAudio.playWallop();
    cupheadAudio.startMusic(isPlaneStage ? 'mermaid' : 'default', 1);

    const hurtHero = () => {
      if (hero.invulnTimer > 0 || runState !== 'playing') return;
      if (hero.dashTimer > 0 && charm === 'smoke_bomb') return;

      hero.hp = Math.max(0, hero.hp - 1);
      hero.invulnTimer = 1.45;
      hero.hurtTimer = 0.34;
      hero.vx = -hero.facing * 260;
      hero.vy = -380;
      hero.grounded = false;
      hero.squashX = 0.76;
      hero.squashY = 1.28;
      hitstopTimer = 0.065;
      trauma = Math.min(1, trauma + 0.65);
      cupheadAudio.playHurt();
      spawnParticleBurst(hero.x, hero.y - 45, 16, '#ef4444', 320, 8);

      if (hero.hp <= 0) {
        runState = 'ko_defeat';
        boss.koTimer = 0.55;
        bannerText = 'BẠN ĐÃ GỤC!';
        bannerTimer = 1.0;
        cupheadAudio.stopMusic();
      }
    };

    const damageBoss = (rawDmg: number, isEx = false) => {
      if (runState !== 'playing' || boss.hp <= 0) return;
      const dmg = rawDmg * dmgMult;
      const prevPhase = boss.phase;
      boss.hp = Math.max(0, boss.hp - dmg);
      boss.hitFlashTimer = 0.045;
      if (!isEx) {
        hero.superMeter = addSuperMeter(hero.superMeter, Math.max(2.2, dmg * 0.42));
      }
      cupheadAudio.playHitEnemy();

      const nextPhase = computeBossPhase(bossId, boss.hp, boss.maxHp);
      if (nextPhase !== prevPhase && boss.hp > 0) {
        boss.phase = nextPhase;
        boss.aiState = 'hurt';
        boss.aiTimer = 0.78;
        boss.attackIndex = 0;
        boss.squashX = 1.32;
        boss.squashY = 0.72;
        hitstopTimer = 0.075;
        trauma = Math.min(1, trauma + 0.5);
        gazeTelegraphTimer = 0;
        gazeActiveTimer = 0;
        cupheadAudio.setMusicPhase(nextPhase);
        spawnParticleBurst(boss.x, boss.y - boss.radiusY, 24, '#facc15', 380, 10);
        // Clear existing shots cleanly on major phase shift so transitions stay fair
        for (const s of bossShots) s.active = false;
        if (bossId === 'slime' && nextPhase === 3) {
          boss.y = 220;
          boss.vy = 0;
          boss.slimeAirborne = true;
        } else if (bossId === 'mermaid') {
          boss.y = nextPhase === 3 ? 350 : 645;
          boss.vy = 0;
          if (nextPhase === 2) {
            spawnParticleBurst(boss.x, 380, 24, '#2dd4bf', 420, 9);
          } else if (nextPhase === 3) {
            spawnParticleBurst(boss.x, 350, 28, '#a855f7', 460, 10);
          }
        } else {
          boss.y = GROUND_Y;
          boss.vy = 0;
          boss.slimeAirborne = false;
        }
      }

      if (boss.hp <= 0) {
        boss.hp = 0;
        runState = 'ko_victory';
        boss.koTimer = 0.65;
        boss.aiState = 'hurt';
        hitstopTimer = 0.08;
        trauma = 0.9;
        bannerText = 'HẠ ĐO VÁN!';
        bannerTimer = 1.6;
        cupheadAudio.stopMusic();
        cupheadAudio.playKnockout();
        spawnParticleBurst(boss.x, boss.y - boss.radiusY, 34, '#facc15', 460, 11);
        spawnParticleBurst(boss.x, boss.y - boss.radiusY, 22, '#ec4899', 360, 9);
      }
    };

    const updateBossAi = (simDt: number) => {
      boss.aiTimer -= simDt;
      boss.facing = hero.x < boss.x ? -1 : 1;

      if (bossId === 'slime') {
        const sizeScale = boss.phase === 1 ? 1 : boss.phase === 2 ? 1.28 : 1.32;
        boss.radiusX = 62 * sizeScale;
        boss.radiusY = 70 * sizeScale;

        if (boss.phase < 3) {
          // Bouncy horizontal + parabolic jumping slime
          if (boss.slimeAirborne) {
            boss.vy += 1750 * simDt;
            boss.x += boss.vx * simDt;
            boss.y += boss.vy * simDt;
            if (boss.x < 110) {
              boss.x = 110;
              boss.vx = Math.abs(boss.vx);
            }
            if (boss.x > ARENA_WIDTH - 110) {
              boss.x = ARENA_WIDTH - 110;
              boss.vx = -Math.abs(boss.vx);
            }
            if (boss.y >= GROUND_Y) {
              boss.y = GROUND_Y;
              boss.vy = 0;
              boss.vx = 0;
              boss.slimeAirborne = false;
              boss.squashX = 1.28;
              boss.squashY = 0.74;
              trauma = Math.min(1, trauma + 0.18);
              spawnParticleBurst(boss.x, GROUND_Y, 8, '#38bdf8', 180, 6);
              boss.aiState = 'idle';
              boss.aiTimer = boss.phase === 1 ? 0.45 : 0.38;
            }
          } else if (boss.aiTimer <= 0) {
            if (boss.aiState === 'idle' || boss.aiState === 'hurt') {
              boss.aiState = 'windup';
              boss.aiTimer = boss.phase === 1 ? 0.36 : 0.44;
              boss.squashX = 1.24;
              boss.squashY = 0.74;
            } else if (boss.aiState === 'windup') {
              boss.attackIndex++;
              // Phase 2 boxing punch every 2nd move; otherwise high slime bounce
              if (boss.phase === 2 && boss.attackIndex % 2 === 0) {
                boss.aiState = 'attack';
                boss.aiTimer = 0.42;
                boss.squashX = 1.28;
                boss.squashY = 0.85;
                const dir = hero.x < boss.x ? -1 : 1;
                boss.vx = dir * 160;
                // Giant boxing shock-orb + pink airborne glob
                spawnBossShot({
                  x: boss.x + dir * 75,
                  y: GROUND_Y - 78,
                  vx: dir * (difficulty === 'expert' ? 540 : 440),
                  vy: 0,
                  gravity: 0,
                  radius: 22,
                  pink: false,
                  shootable: false,
                  hp: 1,
                  kind: 'orb',
                  color: '#ef4444',
                  life: 4,
                  spin: 0,
                });
                spawnBossShot({
                  x: boss.x + dir * 40,
                  y: GROUND_Y - 125,
                  vx: dir * 240,
                  vy: -480,
                  gravity: 960,
                  radius: 17,
                  pink: true,
                  shootable: false,
                  hp: 1,
                  kind: 'orb',
                  color: '#ec4899',
                  life: 4.5,
                  spin: 0,
                });
              } else {
                boss.aiState = 'idle';
                boss.slimeAirborne = true;
                const dir = hero.x < boss.x ? -1 : 1;
                const jumpSpd = boss.phase === 1 ? 260 : 320;
                boss.vx = dir * jumpSpd;
                boss.vy = -(boss.phase === 1 ? 690 : 760);
                boss.squashX = 0.78;
                boss.squashY = 1.26;
                if (boss.attackIndex % 2 === 1) {
                  spawnBossShot({
                    x: boss.x,
                    y: GROUND_Y - 90,
                    vx: dir * 210,
                    vy: -470,
                    gravity: 880,
                    radius: 16,
                    pink: true,
                    shootable: false,
                    hp: 1,
                    kind: 'orb',
                    color: '#ec4899',
                    life: 5,
                    spin: 0,
                  });
                }
              }
            } else {
              boss.vx = 0;
              boss.aiState = 'idle';
              boss.aiTimer = 0.45;
            }
          }
        } else {
          // Phase 3: Crowned Tombstone hovers then slams down!
          if (boss.aiState === 'hurt') {
            if (boss.aiTimer <= 0) {
              boss.aiState = 'idle';
              boss.aiTimer = 1.2;
              boss.y = 215;
            }
          } else if (boss.aiState === 'idle') {
            // Smooth hover sweep tracking player X
            const targetX = Math.max(150, Math.min(ARENA_WIDTH - 150, hero.x));
            boss.x += (targetX - boss.x) * Math.min(1, simDt * 3.4);
            boss.y = 215 + Math.sin(elapsedSec * 5) * 14;
            if (boss.aiTimer <= 0) {
              boss.aiState = 'windup';
              boss.tombTargetX = boss.x;
              boss.tombSlammed = false;
              boss.aiTimer = 0.52;
            }
          } else if (boss.aiState === 'windup') {
            boss.x += (boss.tombTargetX - boss.x) * Math.min(1, simDt * 8);
            if (boss.aiTimer <= 0) {
              boss.aiState = 'attack';
              boss.aiTimer = 0.58;
              boss.vy = 1650;
            }
          } else if (boss.aiState === 'attack') {
            if (!boss.tombSlammed) {
              boss.y += boss.vy * simDt;
              if (boss.y >= GROUND_Y) {
                boss.y = GROUND_Y;
                boss.tombSlammed = true;
                boss.squashX = 1.3;
                boss.squashY = 0.72;
                trauma = Math.min(1, trauma + 0.45);
                spawnParticleBurst(boss.x, GROUND_Y, 16, '#94a3b8', 290, 8);
                // Twin ground shockwaves + 1 pink spark up high
                [-1, 1].forEach((dir) => {
                  spawnBossShot({
                    x: boss.x + dir * 48,
                    y: GROUND_Y - 22,
                    vx: dir * (difficulty === 'expert' ? 430 : 350),
                    vy: 0,
                    gravity: 0,
                    radius: 17,
                    pink: false,
                    shootable: false,
                    hp: 1,
                    kind: 'wave',
                    color: '#64748b',
                    life: 4,
                    spin: 0,
                  });
                });
                spawnBossShot({
                  x: boss.x,
                  y: GROUND_Y - 120,
                  vx: (hero.x < boss.x ? -1 : 1) * 190,
                  vy: -430,
                  gravity: 720,
                  radius: 17,
                  pink: true,
                  shootable: false,
                  hp: 1,
                  kind: 'orb',
                  color: '#ec4899',
                  life: 4.5,
                  spin: 0,
                });
              }
            } else if (boss.aiTimer <= 0) {
              boss.aiState = 'idle';
              boss.aiTimer = difficulty === 'expert' ? 0.95 : 1.25;
              boss.y = 215;
            }
          }
        }
        return;
      }

      if (bossId === 'botanic') {
        boss.radiusX = 78;
        boss.radiusY = 104;
        if (boss.phase === 1) {
          boss.x = 1050;
          boss.y = GROUND_Y;
          if (boss.aiTimer <= 0) {
            if (boss.aiState === 'idle' || boss.aiState === 'hurt') {
              boss.aiState = 'windup';
              boss.aiTimer = 0.38;
              boss.squashX = 1.18;
              boss.squashY = 0.85;
            } else if (boss.aiState === 'windup') {
              boss.aiState = 'attack';
              boss.aiTimer = 0.3;
              boss.attackIndex++;
              const isPinkWorm = boss.attackIndex % 3 === 0;
              const spd = difficulty === 'expert' ? -520 : -430;
              spawnBossShot({
                x: boss.x - 66,
                y: isPinkWorm ? GROUND_Y - 105 : GROUND_Y - 42,
                vx: spd,
                vy: isPinkWorm ? -160 : 0,
                gravity: isPinkWorm ? 340 : 0,
                radius: isPinkWorm ? 18 : 17,
                pink: isPinkWorm,
                shootable: false,
                hp: 1,
                kind: 'orb',
                color: isPinkWorm ? '#ec4899' : '#78350f',
                life: 5,
                spin: 0,
              });
            } else {
              boss.aiState = 'idle';
              boss.aiTimer = difficulty === 'expert' ? 0.34 : 0.48;
            }
          }
        } else if (boss.phase === 2) {
          // Crying Onion in center-right raining vertical teardrops!
          boss.x += (740 - boss.x) * Math.min(1, simDt * 4);
          boss.y = GROUND_Y;
          if (boss.aiTimer <= 0) {
            if (boss.aiState === 'idle' || boss.aiState === 'hurt') {
              boss.aiState = 'windup';
              boss.aiTimer = 0.4;
              boss.squashX = 1.15;
              boss.squashY = 0.88;
            } else {
              boss.aiState = 'attack';
              boss.aiTimer = difficulty === 'expert' ? 0.65 : 0.82;
              const dropCount = difficulty === 'expert' ? 4 : 3;
              for (let i = 0; i < dropCount; i++) {
                const pinkDrop = i === 1 && Math.random() < 0.72;
                spawnBossShot({
                  x: 110 + Math.random() * 1020,
                  y: -30 - i * 45,
                  vx: (Math.random() - 0.5) * 40,
                  vy: difficulty === 'expert' ? 360 : 295,
                  gravity: 120,
                  radius: 16,
                  pink: pinkDrop,
                  shootable: false,
                  hp: 1,
                  kind: 'tear',
                  color: pinkDrop ? '#ec4899' : '#38bdf8',
                  life: 5,
                  spin: 0,
                });
              }
            }
          }
        } else {
          // Psychic Carrot summoning shootable homing carrots + third-eye psychic rings
          boss.x += (1000 - boss.x) * Math.min(1, simDt * 4);
          boss.y = GROUND_Y;
          if (boss.aiTimer <= 0) {
            if (boss.aiState === 'idle' || boss.aiState === 'hurt') {
              boss.aiState = 'windup';
              boss.aiTimer = 0.42;
            } else if (boss.aiState === 'windup') {
              boss.aiState = 'attack';
              boss.aiTimer = 0.9;
              boss.attackIndex++;
              if (boss.attackIndex % 2 === 1) {
                // Homing mini-carrot missiles (shootable!)
                for (let i = 0; i < 2; i++) {
                  spawnBossShot({
                    x: 240 + i * 740,
                    y: -30,
                    vx: 0,
                    vy: 150,
                    gravity: 0,
                    radius: 19,
                    pink: false,
                    shootable: true,
                    hp: 26,
                    kind: 'carrot',
                    color: '#f97316',
                    life: 7,
                    spin: 0,
                  });
                }
              } else {
                // Psychic third-eye wave burst (includes 1 pink orb!)
                const dx = hero.x - boss.x;
                const dy = hero.y - 50 - (boss.y - 165);
                const baseAng = Math.atan2(dy, dx);
                [-0.18, 0, 0.18].forEach((offset, idx) => {
                  const ang = baseAng + offset;
                  const isPink = idx === 1;
                  spawnBossShot({
                    x: boss.x - 20,
                    y: boss.y - 165,
                    vx: Math.cos(ang) * 390,
                    vy: Math.sin(ang) * 390,
                    gravity: 0,
                    radius: 16,
                    pink: isPink,
                    shootable: false,
                    hp: 1,
                    kind: 'orb',
                    color: isPink ? '#ec4899' : '#f59e0b',
                    life: 5,
                    spin: 0,
                  });
                });
              }
            } else {
              boss.aiState = 'idle';
              boss.aiTimer = difficulty === 'expert' ? 0.55 : 0.78;
            }
          }
        }
        return;
      }

      if (bossId === 'mermaid') {
        boss.facing = -1;
        if (boss.phase < 3) {
          boss.radiusX = 110;
          boss.radiusY = 175;
          boss.x = 1055 + Math.sin(elapsedSec * 1.4) * 28;
          boss.y = 648 + Math.sin(elapsedSec * 2.3) * 14;
        } else {
          // Phase 3: Floating Medusa Stone Head gliding in underwater coral cavern!
          boss.radiusX = 95;
          boss.radiusY = 125;
          boss.x = 1045 + Math.cos(elapsedSec * 1.1) * 32;
          boss.y = 465 + Math.sin(elapsedSec * 1.9) * 95;
        }

        if (boss.phase === 1) {
          if (boss.aiTimer <= 0) {
            if (boss.aiState === 'idle' || boss.aiState === 'hurt') {
              boss.aiState = 'windup';
              boss.aiTimer = 0.48;
              boss.squashX = 1.1;
              boss.squashY = 0.92;
            } else if (boss.aiState === 'windup') {
              boss.aiState = 'attack';
              boss.aiTimer = 0.55;
              boss.attackIndex++;
              const cycle = boss.attackIndex % 4;
              if (cycle === 1) {
                // 1. Pufferfish Wave (1 is Pink Parryable!)
                const baseY = 140 + Math.random() * 140;
                for (let i = 0; i < 3; i++) {
                  const isPink = i === 1;
                  spawnBossShot({
                    x: ARENA_WIDTH + 40 + i * 75,
                    y: baseY + i * 115,
                    vx: -(difficulty === 'expert' ? 290 : 235),
                    vy: 0,
                    gravity: 0,
                    radius: 26,
                    pink: isPink,
                    shootable: true,
                    hp: 24,
                    kind: 'puffer',
                    color: isPink ? '#ec4899' : '#2dd4bf',
                    life: 7.5,
                    spin: 0,
                    subTimer: i * 1.1,
                  });
                }
              } else if (cycle === 2) {
                // 2. Spiky Turtle + Detonating Sea Mine
                spawnBossShot({
                  x: boss.x - 120,
                  y: 230 + Math.random() * 160,
                  vx: -210,
                  vy: 0,
                  gravity: 0,
                  radius: 28,
                  pink: false,
                  shootable: true,
                  hp: 34,
                  kind: 'turtle',
                  color: '#4ade80',
                  life: 6,
                  spin: 0,
                });
                spawnBossShot({
                  x: boss.x - 165,
                  y: 260 + Math.random() * 150,
                  vx: -155,
                  vy: -35,
                  gravity: 40,
                  radius: 21,
                  pink: false,
                  shootable: false,
                  hp: 1,
                  kind: 'mine',
                  color: '#f97316',
                  life: 4,
                  spin: 0,
                  subTimer: 1.35,
                });
              } else if (cycle === 3) {
                // 3. Seahorse + Upward Ocean Geyser Stream
                const gx = 240 + Math.random() * 340;
                spawnBossShot({
                  x: gx,
                  y: 620,
                  vx: 0,
                  vy: 0,
                  gravity: 0,
                  radius: 28,
                  pink: false,
                  shootable: true,
                  hp: 30,
                  kind: 'seahorse',
                  color: '#22c55e',
                  life: 2.3,
                  spin: 0,
                });
                spawnBossShot({
                  x: gx,
                  y: 420,
                  vx: 0,
                  vy: -380,
                  gravity: 0,
                  radius: 34,
                  pink: false,
                  shootable: false,
                  hp: 1,
                  kind: 'geyser',
                  color: '#38bdf8',
                  life: 1.9,
                  spin: 0,
                });
              } else {
                // 4. Pirate Ghost Skulls (including 1 Pink Parryable!)
                [-1, 1].forEach((dir, idx) => {
                  const isPink = idx === 1;
                  spawnBossShot({
                    x: boss.x - 110,
                    y: 220 + idx * 170,
                    vx: -(difficulty === 'expert' ? 320 : 265),
                    vy: dir * 60,
                    gravity: 0,
                    radius: 20,
                    pink: isPink,
                    shootable: false,
                    hp: 1,
                    kind: 'ghost',
                    color: isPink ? '#ec4899' : '#e2e8f0',
                    life: 6,
                    spin: 0,
                    subTimer: idx * 1.5,
                  });
                });
              }
            } else {
              boss.aiState = 'idle';
              boss.aiTimer = difficulty === 'expert' ? 0.72 : 0.96;
            }
          }
        } else {
          // Phase 2 (Electric Gorgon) & Phase 3 (Medusa Head): Stone Gaze + Eels / Cavern Bubbles
          gazeCooldown -= simDt;
          if (gazeTelegraphTimer > 0) {
            gazeTelegraphTimer -= simDt;
            if (gazeTelegraphTimer <= 0) {
              gazeActiveTimer = 0.36;
              cupheadAudio.playPetrify();
              trauma = Math.min(1, trauma + 0.25);
            }
          } else if (gazeActiveTimer > 0) {
            gazeActiveTimer -= simDt;
            // Petrifying gaze cone hits plane unless shrinking far away or invuln/smoke_bomb!
            const eyeY = boss.phase === 2 ? boss.y - 315 : boss.y - 140;
            const dy = Math.abs(hero.y - eyeY);
            const coneHalfH = Math.max(70, (boss.x - hero.x) * 0.36);
            if (
              hero.x < boss.x &&
              dy <= coneHalfH &&
              hero.petrifyTimer <= 0 &&
              hero.invulnTimer <= 0 &&
              !(hero.shrinking && charm === 'smoke_bomb')
            ) {
              hero.petrifyTimer = difficulty === 'expert' ? 1.45 : 1.15;
              spawnParticleBurst(hero.x, hero.y, 12, '#94a3b8', 200, 7);
            }
          } else if (gazeCooldown <= 0) {
            gazeTelegraphTimer = 0.72;
            gazeCooldown = boss.phase === 2 ? 4.4 : 3.9;
            boss.aiState = 'windup';
          }

          if (boss.aiTimer <= 0) {
            boss.aiState = gazeTelegraphTimer > 0 ? 'windup' : 'attack';
            boss.aiTimer = difficulty === 'expert' ? 0.95 : 1.2;
            boss.attackIndex++;

            if (boss.phase === 2) {
              // Spawn Electric Eel firing 3 shock orbs (center pink parryable!)
              if (boss.attackIndex % 2 === 1) {
                spawnBossShot({
                  x: 780 + Math.random() * 140,
                  y: 590,
                  vx: -95,
                  vy: -40,
                  gravity: 0,
                  radius: 26,
                  pink: false,
                  shootable: true,
                  hp: 26,
                  kind: 'eel',
                  color: '#facc15',
                  life: 4.5,
                  spin: 0,
                  subTimer: 0.75,
                });
              } else {
                [-0.22, 0, 0.22].forEach((angOff, idx) => {
                  const ang = Math.PI + angOff;
                  const isPink = idx === 1;
                  spawnBossShot({
                    x: boss.x - 110,
                    y: boss.y - 250,
                    vx: Math.cos(ang) * 350,
                    vy: Math.sin(ang) * 350,
                    gravity: 0,
                    radius: 17,
                    pink: isPink,
                    shootable: false,
                    hp: 1,
                    kind: 'orb',
                    color: isPink ? '#ec4899' : '#facc15',
                    life: 5,
                    spin: 0,
                  });
                });
              }
            } else {
              // Phase 3 Coral Cavern ghost skull bubbles (alternating pink parry!)
              const isPink = boss.attackIndex % 2 === 0;
              spawnBossShot({
                x: boss.x - 75,
                y: boss.y - 135 + (Math.random() - 0.5) * 90,
                vx: -(difficulty === 'expert' ? 340 : 280),
                vy: (Math.random() - 0.5) * 80,
                gravity: 0,
                radius: 20,
                pink: isPink,
                shootable: false,
                hp: 1,
                kind: 'ghost',
                color: isPink ? '#ec4899' : '#cbd5e1',
                life: 5.5,
                spin: 0,
                subTimer: Math.random() * 2,
              });
            }
          }
        }
        return;
      }

      // Boss 3: King Dice Casino Boss
      boss.radiusX = 76;
      boss.radiusY = 108;
      if (boss.phase === 1) {
        boss.x += (1040 - boss.x) * Math.min(1, simDt * 4);
        boss.y = GROUND_Y;
        if (boss.aiTimer <= 0) {
          if (boss.aiState === 'idle' || boss.aiState === 'hurt') {
            boss.aiState = 'windup';
            boss.aiTimer = 0.4;
          } else if (boss.aiState === 'windup') {
            boss.aiState = 'attack';
            boss.aiTimer = 0.55;
            boss.attackIndex++;
            // Launch 2 casino poker chips + 1 glowing pink heart card
            [-240, -140, -40].forEach((yOff, idx) => {
              const isPink = idx === 1;
              spawnBossShot({
                x: boss.x - 64,
                y: GROUND_Y + yOff,
                vx: -(difficulty === 'expert' ? 430 : 350) - idx * 30,
                vy: Math.sin(boss.attackIndex + idx) * 65,
                gravity: 0,
                radius: 18,
                pink: isPink,
                shootable: false,
                hp: 1,
                kind: isPink ? 'card' : 'chip',
                color: isPink ? '#ec4899' : '#eab308',
                life: 5.5,
                spin: 0,
              });
            });
          } else {
            boss.aiState = 'idle';
            boss.aiTimer = difficulty === 'expert' ? 0.55 : 0.78;
          }
        }
      } else if (boss.phase === 2) {
        // Card Parade Marching!
        boss.x += (1060 - boss.x) * Math.min(1, simDt * 4);
        boss.y = GROUND_Y;
        if (boss.aiTimer <= 0) {
          if (boss.aiState === 'idle' || boss.aiState === 'hurt') {
            boss.aiState = 'windup';
            boss.aiTimer = 0.36;
          } else {
            boss.aiState = 'attack';
            boss.aiTimer = difficulty === 'expert' ? 0.72 : 0.92;
            boss.attackIndex++;
            const isPinkHeart = boss.attackIndex % 2 === 0;
            spawnBossShot({
              x: boss.x - 50,
              y: isPinkHeart ? GROUND_Y - 120 : GROUND_Y - 46,
              vx: -(difficulty === 'expert' ? 410 : 335),
              vy: 0,
              gravity: 0,
              radius: 20,
              pink: isPinkHeart,
              shootable: false,
              hp: 1,
              kind: 'card',
              color: isPinkHeart ? '#ec4899' : '#1e293b',
              life: 6,
              spin: 0,
            });
          }
        }
      } else {
        // Phase 3: Giant White-Gloved Hand Slam + Card Fan
        boss.x += (1010 - boss.x) * Math.min(1, simDt * 4);
        boss.y = GROUND_Y;
        if (boss.aiTimer <= 0) {
          if (boss.aiState === 'idle' || boss.aiState === 'hurt') {
            boss.aiState = 'windup';
            boss.aiTimer = 0.52;
            boss.squashX = 1.14;
            boss.squashY = 0.88;
          } else if (boss.aiState === 'windup') {
            boss.aiState = 'attack';
            boss.aiTimer = 0.62;
            boss.squashX = 1.24;
            boss.squashY = 0.82;
            trauma = Math.min(1, trauma + 0.35);
            spawnParticleBurst(boss.x - 140, GROUND_Y, 14, '#fff8e7', 260, 7);
            // Shockwave across ground + aerial parry heart
            spawnBossShot({
              x: boss.x - 140,
              y: GROUND_Y - 26,
              vx: -(difficulty === 'expert' ? 500 : 410),
              vy: 0,
              gravity: 0,
              radius: 22,
              pink: false,
              shootable: false,
              hp: 1,
              kind: 'wave',
              color: '#f8fafc',
              life: 5,
              spin: 0,
            });
            spawnBossShot({
              x: boss.x - 120,
              y: GROUND_Y - 175,
              vx: -280,
              vy: 30,
              gravity: 0,
              radius: 19,
              pink: true,
              shootable: false,
              hp: 1,
              kind: 'card',
              color: '#ec4899',
              life: 6,
              spin: 0,
            });
          } else {
            boss.aiState = 'idle';
            boss.aiTimer = difficulty === 'expert' ? 0.52 : 0.72;
          }
        }
      }
    };

    // Pre-bake static stage backdrop & vignette once per fight for fast 60fps software/hardware compositing
    const backdropCanvas = document.createElement('canvas');
    backdropCanvas.width = ARENA_WIDTH;
    backdropCanvas.height = ARENA_HEIGHT;
    const bCtx = backdropCanvas.getContext('2d');
    if (bCtx) {
      const pal = bossDef.backdropPalette;
      const skyGrad = bCtx.createLinearGradient(0, 0, 0, GROUND_Y);
      skyGrad.addColorStop(0, pal.skyTop);
      skyGrad.addColorStop(1, pal.skyBottom);
      bCtx.fillStyle = skyGrad;
      bCtx.fillRect(0, 0, ARENA_WIDTH, GROUND_Y);

      bCtx.fillStyle = bossId === 'dice' ? 'rgba(250, 204, 21, 0.22)' : 'rgba(254, 240, 138, 0.75)';
      bCtx.beginPath();
      bCtx.arc(930, 190, 96, 0, Math.PI * 2);
      bCtx.fill();

      bCtx.fillStyle = pal.hillFar;
      bCtx.beginPath();
      bCtx.moveTo(0, GROUND_Y);
      for (let x = 0; x <= ARENA_WIDTH; x += 64) {
        const y = GROUND_Y - 125 - Math.sin(x * 0.0045 + 0.8) * 42;
        bCtx.lineTo(x, y);
      }
      bCtx.lineTo(ARENA_WIDTH, GROUND_Y);
      bCtx.closePath();
      bCtx.fill();

      bCtx.fillStyle = pal.hillNear;
      bCtx.strokeStyle = '#1c140f';
      bCtx.lineWidth = 3;
      bCtx.beginPath();
      bCtx.moveTo(0, GROUND_Y);
      for (let x = 0; x <= ARENA_WIDTH; x += 48) {
        const y = GROUND_Y - 58 - Math.cos(x * 0.0065) * 26;
        bCtx.lineTo(x, y);
      }
      bCtx.lineTo(ARENA_WIDTH, GROUND_Y);
      bCtx.closePath();
      bCtx.fill();
      bCtx.stroke();

      const groundGrad = bCtx.createLinearGradient(0, GROUND_Y, 0, ARENA_HEIGHT);
      groundGrad.addColorStop(0, pal.groundTop);
      groundGrad.addColorStop(1, pal.groundBottom);
      bCtx.fillStyle = groundGrad;
      bCtx.fillRect(0, GROUND_Y, ARENA_WIDTH, ARENA_HEIGHT - GROUND_Y);

      bCtx.strokeStyle = '#1c140f';
      bCtx.lineWidth = 4;
      bCtx.beginPath();
      bCtx.moveTo(0, GROUND_Y);
      bCtx.lineTo(ARENA_WIDTH, GROUND_Y);
      bCtx.stroke();

      bCtx.strokeStyle = 'rgba(28, 20, 15, 0.35)';
      bCtx.lineWidth = 2.5;
      for (let x = 36; x < ARENA_WIDTH; x += 72) {
        bCtx.beginPath();
        bCtx.moveTo(x, GROUND_Y + 12);
        bCtx.lineTo(x + 28, GROUND_Y + 12);
        bCtx.stroke();
      }

      bCtx.fillStyle = pal.curtain;
      bCtx.strokeStyle = '#1c140f';
      bCtx.lineWidth = 3;
      bCtx.beginPath();
      bCtx.moveTo(0, 0);
      bCtx.lineTo(52, 0);
      bCtx.quadraticCurveTo(28, 320, 44, GROUND_Y);
      bCtx.lineTo(0, GROUND_Y);
      bCtx.closePath();
      bCtx.fill();
      bCtx.stroke();

      bCtx.beginPath();
      bCtx.moveTo(ARENA_WIDTH, 0);
      bCtx.lineTo(ARENA_WIDTH - 52, 0);
      bCtx.quadraticCurveTo(ARENA_WIDTH - 28, 320, ARENA_WIDTH - 44, GROUND_Y);
      bCtx.lineTo(ARENA_WIDTH, GROUND_Y);
      bCtx.closePath();
      bCtx.fill();
      bCtx.stroke();
    }

    const vigGrad = ctx.createRadialGradient(
      ARENA_WIDTH / 2,
      ARENA_HEIGHT / 2,
      ARENA_WIDTH * 0.32,
      ARENA_WIDTH / 2,
      ARENA_HEIGHT / 2,
      ARENA_WIDTH * 0.68
    );
    vigGrad.addColorStop(0, 'rgba(28, 20, 15, 0)');
    vigGrad.addColorStop(1, 'rgba(28, 20, 15, 0.28)');

    const drawStageBackdrop = (time: number) => {
      ctx.drawImage(backdropCanvas, 0, 0);

      // Drifting 1930s clouds layered smoothly in front of far sun
      ctx.fillStyle = bossId === 'dice' ? 'rgba(244, 114, 182, 0.14)' : 'rgba(255, 248, 231, 0.72)';
      for (let i = 0; i < 4; i++) {
        const cx = ((i * 360 + time * (16 + i * 4)) % (ARENA_WIDTH + 220)) - 110;
        const cy = 95 + (i % 2) * 58;
        ctx.beginPath();
        ctx.arc(cx, cy, 34, 0, Math.PI * 2);
        ctx.arc(cx + 30, cy - 10, 42, 0, Math.PI * 2);
        ctx.arc(cx + 66, cy, 30, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    let lastTs = 0;
    let rafId = 0;
    let lastHudEmitTs = 0;
    let renderedPausedFrame = false;

    const frame = (ts: number) => {
      if (lastTs === 0) lastTs = ts;
      const rawDt = (ts - lastTs) / 1000;
      lastTs = ts;
      const dt = clampFrameDt(rawDt);

      if (pausedRef.current && renderedPausedFrame) {
        rafId = window.requestAnimationFrame(frame);
        return;
      }
      renderedPausedFrame = pausedRef.current;

      // Update camera shake trauma in real time
      trauma = Math.max(0, trauma - dt * 2.1);

      if (!pausedRef.current) {
        if (bannerTimer > 0) bannerTimer = Math.max(0, bannerTimer - dt);

        if (hitstopTimer > 0) {
          hitstopTimer = Math.max(0, hitstopTimer - dt);
        } else if (runState === 'playing') {
          const simDt = dt;
          elapsedSec += simDt;

          // Read unified keyboard + mobile touch input
          const touch = touchRef.current;
          const moveLeft = keys.has('ArrowLeft') || keys.has('KeyA') || touch.moveX < 0;
          const moveRight = keys.has('ArrowRight') || keys.has('KeyD') || touch.moveX > 0;
          const rawMoveX = (moveRight ? 1 : 0) - (moveLeft ? 1 : 0);

          const aimUp = keys.has('ArrowUp') || keys.has('KeyW') || touch.aimY < 0;
          const moveDown = keys.has('ArrowDown') || keys.has('KeyS') || touch.duck;
          const ducking = !isPlaneStage && moveDown && hero.grounded;
          hero.aimUp = aimUp;
          hero.ducking = ducking;
          const lockAim = keys.has('KeyC');
          const shootHeld = keys.has('KeyJ') || keys.has('KeyZ') || touch.shootHeld;
          const jumpHeld = keys.has('Space') || touch.jumpHeld;
          const shrinkHeld =
            isPlaneStage &&
            (keys.has('ShiftLeft') ||
              keys.has('ShiftRight') ||
              keys.has('KeyK') ||
              Boolean(touch.shrinkHeld));

          const jumpJust = justPressed.has('Space') || touch.jumpJustPressed || (jumpHeld && !prevJumpHeld);
          const dashJust =
            justPressed.has('ShiftLeft') ||
            justPressed.has('ShiftRight') ||
            justPressed.has('KeyK') ||
            touch.dashJustPressed;
          const exJust = justPressed.has('KeyQ') || justPressed.has('KeyX') || touch.exJustPressed;
          const swapJust = justPressed.has('SWAP') || touch.swapJustPressed;
          const mashEvents =
            justPressed.size +
            (touch.jumpJustPressed ? 1 : 0) +
            (touch.dashJustPressed ? 1 : 0) +
            (touch.exJustPressed ? 1 : 0);

          prevJumpHeld = jumpHeld;
          justPressed.clear();
          touch.jumpJustPressed = false;
          touch.dashJustPressed = false;
          touch.exJustPressed = false;
          touch.swapJustPressed = false;

          if (swapJust && (isPlaneStage || primaryWeapon !== secondaryWeapon)) {
            hero.activeSlot = hero.activeSlot === 'primary' ? 'secondary' : 'primary';
          }

          hero.dashCooldown = Math.max(0, hero.dashCooldown - simDt);
          hero.fireCooldown = Math.max(0, hero.fireCooldown - simDt);
          hero.exAnimTimer = Math.max(0, hero.exAnimTimer - simDt);
          hero.hurtTimer = Math.max(0, hero.hurtTimer - simDt);
          hero.invulnTimer = Math.max(0, hero.invulnTimer - simDt);
          hero.parryCooldown = Math.max(0, hero.parryCooldown - simDt);
          hero.planeParrySpin = Math.max(0, hero.planeParrySpin - simDt);

          if (isPlaneStage) {
            // Cala Maria Aeroplane Mode: 8-way flight, Shrink dodge, Stone Mash Escape, Spinning Plane Parry!
            hero.facing = 1;
            hero.grounded = false;
            hero.shrinking = shrinkHeld && hero.petrifyTimer <= 0;
            if (boss.phase === 3) {
              caveScroll += 250 * simDt;
            }

            if (hero.petrifyTimer > 0) {
              const prevPetrified = hero.petrifyTimer;
              hero.petrifyTimer = applyPetrifyBreakMash(hero.petrifyTimer - simDt, mashEvents);
              if (mashEvents > 0) {
                hero.squashX = 1.14;
                hero.squashY = 0.88;
                spawnParticleBurst(hero.x, hero.y, 4, '#cbd5e1', 150, 5);
              }
              if (prevPetrified > 0 && hero.petrifyTimer <= 0) {
                cupheadAudio.playBreakFree();
                spawnParticleBurst(hero.x, hero.y, 12, '#e2e8f0', 260, 7);
              }
              // Stone plane sinks gently!
              hero.vx *= Math.exp(-8 * simDt);
              hero.vy = 165;
            } else {
              const rawMoveY = (moveDown ? 1 : 0) - (aimUp ? 1 : 0);
              const planeSpeed = hero.shrinking ? 500 : 365;
              const diagNorm = rawMoveX !== 0 && rawMoveY !== 0 ? Math.SQRT1_2 : 1;
              const targetVx = rawMoveX * planeSpeed * diagNorm;
              const targetVy = rawMoveY * planeSpeed * diagNorm;
              hero.vx += (targetVx - hero.vx) * Math.min(1, simDt * 14);
              hero.vy += (targetVy - hero.vy) * Math.min(1, simDt * 14);
            }

            hero.x += hero.vx * simDt;
            hero.y += hero.vy * simDt;
            hero.x = Math.max(66, Math.min(ARENA_WIDTH - 130, hero.x));
            hero.y = Math.max(54, Math.min(595, hero.y));

            // Phase 3 Coral Cavern Ceiling/Floor Spike Hazard check
            if (boss.phase === 3 && hero.invulnTimer <= 0) {
              const spikeH = hero.shrinking ? 96 : 112;
              if (hero.y < spikeH || hero.y > ARENA_HEIGHT - spikeH - 34) {
                hurtHero();
              }
            }

            // Plane Pink Parry spin (Space / PARRY button / P. Sugar)
            if (jumpJust && hero.parryCooldown <= 0 && hero.petrifyTimer <= 0) {
              hero.planeParrySpin = 0.26;
              hero.parryCooldown = 0.28;
            }
            const tryPlaneParry =
              hero.petrifyTimer <= 0 && (hero.planeParrySpin > 0 || hero.pSugarAvailable);
            if (tryPlaneParry) {
              const parryHit = findParryHit(hero.x, hero.y, hero.shrinking ? 26 : 36, bossShots);
              if (parryHit) {
                const fullHit = bossShots.find((s) => s.id === parryHit.id);
                if (fullHit) {
                  fullHit.parried = true;
                  fullHit.active = false;
                  hero.pSugarAvailable = false;
                  hero.parries++;
                  hero.superMeter = addSuperMeter(hero.superMeter, 100);
                  hero.squashX = 1.28;
                  hero.squashY = 0.78;
                  hitstopTimer = 0.06;
                  trauma = Math.min(1, trauma + 0.25);
                  cupheadAudio.playParry();
                  spawnParticle(fullHit.x, fullHit.y, 0, 0, 18, '#ec4899', 0.32, true);
                  spawnParticleBurst(fullHit.x, fullHit.y, 14, '#f472b6', 320, 7);
                }
              }
            }
          } else {
            if (jumpJust) hero.jumpBufferTimer = JUMP_BUFFER_SEC;
            else hero.jumpBufferTimer = Math.max(0, hero.jumpBufferTimer - simDt);

            if (dashJust) hero.dashBufferTimer = DASH_BUFFER_SEC;
            else hero.dashBufferTimer = Math.max(0, hero.dashBufferTimer - simDt);

            if (hero.grounded) hero.coyoteTimer = COYOTE_TIME_SEC;
            else hero.coyoteTimer = Math.max(0, hero.coyoteTimer - simDt);

            // Facing & horizontal movement
            if (rawMoveX !== 0 && hero.dashTimer <= 0) {
              hero.facing = rawMoveX > 0 ? 1 : -1;
            }

            // Dash execution
            if (hero.dashBufferTimer > 0 && hero.dashCooldown <= 0 && hero.dashTimer <= 0) {
              hero.dashBufferTimer = 0;
              hero.dashTimer = HERO_DASH_DURATION;
              hero.dashCooldown = HERO_DASH_COOLDOWN;
              hero.dashDir = hero.facing;
              hero.vy = 0;
              hero.squashX = 1.28;
              hero.squashY = 0.78;
              cupheadAudio.playDash();
              spawnParticleBurst(
                hero.x,
                hero.y - 40,
                7,
                charm === 'smoke_bomb' ? '#c084fc' : '#fff8e7',
                210,
                8
              );
            }

            if (hero.dashTimer > 0) {
              hero.dashTimer = Math.max(0, hero.dashTimer - simDt);
              hero.vx = hero.dashDir * HERO_DASH_SPEED;
              hero.vy = 0;
            } else {
              // Jump execution (coyote + buffered)
              if (canExecuteJump(hero)) {
                hero.jumpBufferTimer = 0;
                hero.coyoteTimer = 0;
                hero.grounded = false;
                hero.vy = HERO_JUMP_VEL;
                hero.squashX = 0.78;
                hero.squashY = 1.24;
                hero.pSugarAvailable = charm === 'p_sugar';
                cupheadAudio.playJump();
                spawnParticleBurst(hero.x, GROUND_Y, 5, '#e7d7b5', 140, 6);
              }

              // Mid-air Parry slap check (manual Space press OR P. Sugar auto-parry!)
              const tryParry = !hero.grounded && hero.parryCooldown <= 0 && (jumpJust || hero.pSugarAvailable);
              if (tryParry) {
                const parryHit = findParryHit(hero.x, hero.y - 45, 28, bossShots);
                if (parryHit) {
                  const fullHit = bossShots.find((s) => s.id === parryHit.id);
                  if (fullHit) {
                    fullHit.parried = true;
                    fullHit.active = false;
                    hero.vy = HERO_PARRY_BOUNCE_VEL;
                    hero.dashCooldown = 0;
                    hero.parryCooldown = 0.14;
                    hero.pSugarAvailable = false;
                    hero.parries++;
                    hero.superMeter = addSuperMeter(hero.superMeter, 100);
                    hero.squashX = 1.25;
                    hero.squashY = 0.78;
                    hitstopTimer = 0.065;
                    trauma = Math.min(1, trauma + 0.25);
                    cupheadAudio.playParry();
                    spawnParticle(fullHit.x, fullHit.y, 0, 0, 16, '#ec4899', 0.32, true);
                    spawnParticleBurst(fullHit.x, fullHit.y, 14, '#f472b6', 320, 7);
                  }
                }
              }

              // Horizontal speed (locked while holding Aim Lock C or Ducking)
              const canMoveHoriz = !lockAim && !ducking;
              const targetVx = canMoveHoriz ? rawMoveX * HERO_RUN_SPEED : 0;
              hero.vx += (targetVx - hero.vx) * Math.min(1, simDt * 18);

              // Variable jump cut & gravity
              hero.vy = applyVariableJumpCut(hero.vy, jumpHeld);
              hero.vy += HERO_GRAVITY * simDt;
            }

            hero.x += hero.vx * simDt;
            hero.y += hero.vy * simDt;
            hero.x = Math.max(70, Math.min(ARENA_WIDTH - 70, hero.x));

            if (hero.grounded && Math.abs(hero.vx) > 25) {
              hero.runDist += Math.abs(hero.vx) * simDt;
            }

            if (hero.y >= GROUND_Y) {
              if (!hero.grounded) {
                hero.squashX = 1.24;
                hero.squashY = 0.76;
                spawnParticleBurst(hero.x, GROUND_Y, 4, '#dfd0b4', 120, 5);
              }
              hero.y = GROUND_Y;
              hero.vy = 0;
              hero.grounded = true;
            } else {
              hero.grounded = false;
            }
          }

          // Smooth squash-and-stretch spring recovery
          const springFactor = 1 - Math.exp(-16 * simDt);
          hero.squashX += (1 - hero.squashX) * springFactor;
          hero.squashY += (1 - hero.squashY) * springFactor;
          boss.squashX += (1 - boss.squashX) * (1 - Math.exp(-14 * simDt));
          boss.squashY += (1 - boss.squashY) * (1 - Math.exp(-14 * simDt));
          boss.hitFlashTimer = Math.max(0, boss.hitFlashTimer - simDt);

          // Active Weapon firing
          const activeWeaponId = hero.activeSlot === 'primary' ? primaryWeapon : secondaryWeapon;
          const wDef = WEAPONS[activeWeaponId];

          // EX Super / Mega Beam (Q / X)
          const cardsAvail = getSuperCardsCount(hero.superMeter);
          if (exJust && cardsAvail >= 1 && hero.dashTimer <= 0 && hero.petrifyTimer <= 0) {
            const useMegaBeam = cardsAvail >= 5;
            hero.superMeter = useMegaBeam ? 0 : hero.superMeter - 100;
            hero.exUsed++;
            hero.exAnimTimer = useMegaBeam ? 0.42 : 0.24;
            hero.vx = -hero.facing * 240;
            hero.squashX = 0.78;
            hero.squashY = 1.24;
            hitstopTimer = useMegaBeam ? 0.075 : 0.04;
            trauma = Math.min(1, trauma + (useMegaBeam ? 0.55 : 0.3));
            cupheadAudio.playExSuper(useMegaBeam);

            const shootY = isPlaneStage ? hero.y : ducking ? hero.y - 34 : hero.y - 58;
            spawnPlayerShot({
              x: hero.x + hero.facing * 42,
              y: shootY,
              vx: hero.facing * (useMegaBeam ? 1150 : 760),
              vy: !isPlaneStage && aimUp && rawMoveX === 0 ? -420 : 0,
              damage: useMegaBeam ? wDef.exDamage * 3.1 : wDef.exDamage,
              radius: useMegaBeam ? 44 : 26,
              color: useMegaBeam ? '#facc15' : '#ec4899',
              coreColor: '#fff8e7',
              life: 0,
              maxLife: 1.5,
              weapon: activeWeaponId,
              isEx: true,
              isMegaBeam: useMegaBeam,
              boomerangTimer: 0,
              dirX: hero.facing,
            });
            spawnParticleBurst(
              hero.x + hero.facing * 42,
              shootY,
              useMegaBeam ? 22 : 12,
              useMegaBeam ? '#facc15' : '#ec4899',
              340,
              9
            );
          }

          // Primary finger-gun / Aeroplane fire
          if (shootHeld && hero.fireCooldown <= 0 && hero.dashTimer <= 0 && hero.petrifyTimer <= 0) {
            if (isPlaneStage) {
              const useLobberBomb = hero.activeSlot === 'secondary';
              hero.fireCooldown = useLobberBomb ? 0.28 : hero.shrinking ? 0.14 : 0.095;
              cupheadAudio.playShoot(useLobberBomb ? 'roundabout' : 'peashooter');
              const muzzleX = hero.x + 48;
              const muzzleY = hero.y + 4;
              if (useLobberBomb) {
                spawnPlayerShot({
                  x: muzzleX,
                  y: muzzleY + 10,
                  vx: 540,
                  vy: 140,
                  damage: hero.shrinking ? 15 : 27,
                  radius: 14,
                  color: '#f97316',
                  coreColor: '#fef3c7',
                  life: 0,
                  maxLife: 1.6,
                  weapon: 'spread',
                  isEx: false,
                  isMegaBeam: false,
                  boomerangTimer: 0,
                  dirX: 1,
                });
              } else {
                const dmg = hero.shrinking ? 6.5 : 10.5;
                [-8, 8].forEach((offY) => {
                  spawnPlayerShot({
                    x: muzzleX,
                    y: muzzleY + offY,
                    vx: 1080,
                    vy: 0,
                    damage: dmg,
                    radius: hero.shrinking ? 6 : 8,
                    color: '#facc15',
                    coreColor: '#fff8e7',
                    life: 0,
                    maxLife: 1.35,
                    weapon: 'peashooter',
                    isEx: false,
                    isMegaBeam: false,
                    boomerangTimer: 0,
                    dirX: 1,
                  });
                });
              }
              spawnParticle(muzzleX, muzzleY, 90, 0, 7, '#fde047', 0.1, false);
            } else {
              hero.fireCooldown = wDef.fireInterval;
              hero.squashX = 0.94;
              hero.squashY = 1.05;
              cupheadAudio.playShoot(activeWeaponId);

              const muzzleY = ducking ? hero.y - 32 : aimUp && rawMoveX === 0 ? hero.y - 94 : hero.y - 54;
              const muzzleX = hero.x + hero.facing * 38;
              let baseAngle = hero.facing > 0 ? 0 : Math.PI;
              if (aimUp) {
                baseAngle = rawMoveX === 0 ? -Math.PI / 2 : hero.facing > 0 ? -Math.PI / 4 : -Math.PI * 0.75;
              }

              if (activeWeaponId === 'spread') {
                [-0.32, -0.16, 0, 0.16, 0.32].forEach((offset) => {
                  const a = baseAngle + offset;
                  spawnPlayerShot({
                    x: muzzleX,
                    y: muzzleY,
                    vx: Math.cos(a) * wDef.speed,
                    vy: Math.sin(a) * wDef.speed,
                    damage: wDef.damage,
                    radius: 8,
                    color: wDef.color,
                    coreColor: wDef.coreColor,
                    life: 0,
                    maxLife: wDef.range / wDef.speed,
                    weapon: 'spread',
                    isEx: false,
                    isMegaBeam: false,
                    boomerangTimer: 0,
                    dirX: hero.facing,
                  });
                });
              } else {
                spawnPlayerShot({
                  x: muzzleX,
                  y: muzzleY,
                  vx: Math.cos(baseAngle) * wDef.speed,
                  vy: Math.sin(baseAngle) * wDef.speed,
                  damage: wDef.damage,
                  radius: activeWeaponId === 'roundabout' ? 12 : 9,
                  color: wDef.color,
                  coreColor: wDef.coreColor,
                  life: 0,
                  maxLife: wDef.range / wDef.speed,
                  weapon: activeWeaponId,
                  isEx: false,
                  isMegaBeam: false,
                  boomerangTimer: 0,
                  dirX: hero.facing,
                });
              }
              spawnParticle(muzzleX, muzzleY, hero.facing * 80, (Math.random() - 0.5) * 60, 8, wDef.color, 0.12, false);
            }
          }

          // Update Boss AI
          updateBossAi(simDt);

          // Player shots update & collisions
          for (const s of playerShots) {
            if (!s.active) continue;
            s.life += simDt;
            if (s.life >= s.maxLife) {
              s.active = false;
              continue;
            }

            if (!isPlaneStage && s.weapon === 'chaser' && !s.isEx) {
              const targetY = boss.y - boss.radiusY;
              const dx = boss.x - s.x;
              const dy = targetY - s.y;
              const dist = Math.hypot(dx, dy) || 1;
              const desiredVx = (dx / dist) * WEAPONS.chaser.speed;
              const desiredVy = (dy / dist) * WEAPONS.chaser.speed;
              s.vx += (desiredVx - s.vx) * Math.min(1, simDt * 7.5);
              s.vy += (desiredVy - s.vy) * Math.min(1, simDt * 7.5);
            } else if (!isPlaneStage && s.weapon === 'roundabout' && !s.isEx) {
              s.boomerangTimer += simDt;
              if (s.boomerangTimer > 0.24) {
                s.vx -= s.dirX * 2600 * simDt;
              }
            } else if (isPlaneStage && s.weapon === 'spread' && !s.isEx) {
              // Plane Lobber Sea-Bomb arcs downward!
              s.vy += 650 * simDt;
            }

            s.x += s.vx * simDt;
            s.y += s.vy * simDt;

            if (s.x < -80 || s.x > ARENA_WIDTH + 80 || s.y < -80 || s.y > ARENA_HEIGHT + 80) {
              s.active = false;
              continue;
            }

            // Check hit against shootable boss projectiles (mini-carrots, pufferfish, turtle, seahorse, eel)
            let hitMinor = false;
            for (const bs of bossShots) {
              if (!bs.active || !bs.shootable) continue;
              const dist = Math.hypot(s.x - bs.x, s.y - bs.y);
              if (dist <= s.radius + bs.radius) {
                bs.hp -= s.damage;
                if (!s.isMegaBeam) s.active = false;
                hitMinor = true;
                spawnParticleBurst(bs.x, bs.y, 4, '#f97316', 140, 5);
                if (bs.hp <= 0) {
                  bs.active = false;
                  spawnParticleBurst(bs.x, bs.y, 10, '#facc15', 220, 7);
                }
                break;
              }
            }
            if (hitMinor && !s.active) continue;

            // Boss hitbox check
            const bx = boss.x;
            const by = boss.y - boss.radiusY;
            if (
              Math.abs(s.x - bx) <= boss.radiusX + s.radius &&
              Math.abs(s.y - by) <= boss.radiusY + s.radius
            ) {
              damageBoss(s.damage, s.isEx);
              spawnParticleBurst(s.x, s.y, s.isEx ? 12 : 4, s.color, s.isEx ? 260 : 140, s.isEx ? 8 : 5);
              if (!s.isMegaBeam) {
                s.active = false;
              } else {
                // Mega beam ticks damage across frame instead of infinite instant-kill
                s.damage *= 0.25;
                if (s.damage < 4) s.active = false;
              }
            }
          }

          // Boss projectiles update & hero collision
          const heroCenterY = isPlaneStage ? hero.y : ducking ? hero.y - 26 : hero.y - 46;
          const heroHitRadius = isPlaneStage ? (hero.shrinking ? 12 : 22) : ducking ? 18 : 22;

          for (const bs of bossShots) {
            if (!bs.active) continue;
            bs.life -= simDt;
            if (bs.life <= 0) {
              bs.active = false;
              continue;
            }
            bs.spin += simDt * 6;

            if (bs.kind === 'carrot') {
              // Gentle homing toward player
              const dx = hero.x - bs.x;
              const dy = heroCenterY - bs.y;
              const len = Math.hypot(dx, dy) || 1;
              bs.vx += ((dx / len) * 235 - bs.vx) * Math.min(1, simDt * 3.5);
              bs.vy += ((dy / len) * 235 - bs.vy) * Math.min(1, simDt * 3.5);
            } else if (bs.kind === 'mine') {
              // Sea Mine ticks and explodes into 6 spread bullets!
              bs.vy += bs.gravity * simDt;
              bs.subTimer = (bs.subTimer ?? 1.2) - simDt;
              if (bs.subTimer <= 0) {
                bs.active = false;
                spawnParticleBurst(bs.x, bs.y, 12, '#f97316', 260, 7);
                for (let k = 0; k < 6; k++) {
                  const a = (Math.PI * 2 * k) / 6;
                  spawnBossShot({
                    x: bs.x,
                    y: bs.y,
                    vx: Math.cos(a) * 285,
                    vy: Math.sin(a) * 285,
                    gravity: 0,
                    radius: 13,
                    pink: k === 3,
                    shootable: false,
                    hp: 1,
                    kind: 'orb',
                    color: k === 3 ? '#ec4899' : '#f97316',
                    life: 4,
                    spin: 0,
                  });
                }
                continue;
              }
            } else if (bs.kind === 'puffer' || bs.kind === 'ghost') {
              bs.vy = Math.sin(elapsedSec * 4 + (bs.subTimer ?? 0)) * 72;
            } else if (bs.kind === 'eel') {
              // Electric eel bobs up out of ocean then spits shock orb
              bs.y = 510 + Math.sin(elapsedSec * 5) * 35;
              bs.subTimer = (bs.subTimer ?? 1) - simDt;
              if (bs.subTimer <= 0) {
                bs.subTimer = 1.45;
                spawnBossShot({
                  x: bs.x - 24,
                  y: bs.y - 20,
                  vx: -340,
                  vy: (heroCenterY - bs.y) * 0.45,
                  gravity: 0,
                  radius: 15,
                  pink: Math.random() < 0.35,
                  shootable: false,
                  hp: 1,
                  kind: 'orb',
                  color: '#facc15',
                  life: 4.5,
                  spin: 0,
                });
              }
            } else {
              bs.vy += bs.gravity * simDt;
            }

            bs.x += bs.vx * simDt;
            bs.y += bs.vy * simDt;

            if (
              bs.x < -120 ||
              bs.x > ARENA_WIDTH + 140 ||
              (!isPlaneStage && bs.y > GROUND_Y + 60) ||
              (isPlaneStage && bs.y > ARENA_HEIGHT + 90)
            ) {
              bs.active = false;
              continue;
            }

            const dist = Math.hypot(bs.x - hero.x, bs.y - heroCenterY);
            if (dist <= bs.radius + heroHitRadius) {
              if (bs.kind === 'geyser') {
                // Seahorse water stream pushes the plane gently upward instead of hurting!
                if (isPlaneStage && hero.petrifyTimer <= 0) {
                  hero.vy -= 1400 * simDt;
                }
              } else if (bs.pink && charm === 'p_sugar' && !hero.grounded && hero.pSugarAvailable) {
                bs.parried = true;
                bs.active = false;
                if (!isPlaneStage) hero.vy = HERO_PARRY_BOUNCE_VEL;
                hero.pSugarAvailable = false;
                hero.parries++;
                hero.superMeter = addSuperMeter(hero.superMeter, 100);
                cupheadAudio.playParry();
                spawnParticleBurst(bs.x, bs.y, 12, '#ec4899', 260, 7);
              } else {
                bs.active = false;
                hurtHero();
              }
            }
          }

          // Boss body contact collision
          const bossCenterY = boss.y - boss.radiusY * (isPlaneStage ? 0.95 : 0.85);
          if (
            Math.abs(hero.x - boss.x) <= boss.radiusX * 0.72 + heroHitRadius &&
            Math.abs(heroCenterY - bossCenterY) <= boss.radiusY * 0.72 + heroHitRadius
          ) {
            hurtHero();
          }
        } else if (runState === 'ko_victory' || runState === 'ko_defeat') {
          boss.koTimer -= dt;
          if (runState === 'ko_victory') {
            boss.y += Math.sin(ts * 0.04) * 3;
          } else {
            // Ghost Cuphead spirit rises gently
            hero.y -= 130 * dt;
          }

          if (boss.koTimer <= 0) {
            runState = 'done';
            if (boss.hp <= 0) {
              const res = calculateVictoryGrade({
                bossId,
                elapsedSec,
                hpRemaining: hero.hp,
                maxHp: hero.maxHp,
                parries: hero.parries,
                exUsed: hero.exUsed,
                difficulty,
              });
              callbacksRef.current.onRunFinished({
                outcome: 'victory',
                bossId,
                elapsedSec,
                hpRemaining: hero.hp,
                maxHp: hero.maxHp,
                parries: hero.parries,
                exUsed: hero.exUsed,
                bossHpRemaining: 0,
                bossMaxHp: boss.maxHp,
                grade: res.grade,
                coinsEarned: res.coinsEarned,
                difficulty,
              });
            } else {
              callbacksRef.current.onRunFinished({
                outcome: 'defeat',
                bossId,
                elapsedSec,
                hpRemaining: 0,
                maxHp: hero.maxHp,
                parries: hero.parries,
                exUsed: hero.exUsed,
                bossHpRemaining: boss.hp,
                bossMaxHp: boss.maxHp,
                coinsEarned: Math.max(5, Math.round((1 - boss.hp / boss.maxHp) * 18)),
                difficulty,
              });
            }
          }
        }

        // Update particles even during hitstop/KO
        for (const p of particles) {
          if (!p.active) continue;
          p.life += dt;
          if (p.life >= p.maxLife) {
            p.active = false;
            continue;
          }
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          if (!p.ring) p.vy += 420 * dt;
        }
      }

      // Throttled discrete HUD snapshot update (max ~10Hz or immediately on discrete HP/Phase/Weapon change)
      const activeWeaponId = hero.activeSlot === 'primary' ? primaryWeapon : secondaryWeapon;
      const hudWeaponId = isPlaneStage
        ? hero.activeSlot === 'secondary'
          ? 'spread'
          : 'peashooter'
        : activeWeaponId;
      const hudSig = `${hero.hp}|${Math.floor(hero.superMeter / 25)}|${Math.round(boss.hp)}|${boss.phase}|${hudWeaponId}|${hero.parries}`;
      if (hudSig !== lastHudSignature && (ts - lastHudEmitTs >= 90 || hero.hp <= 0 || boss.hp <= 0)) {
        lastHudSignature = hudSig;
        lastHudEmitTs = ts;
        callbacksRef.current.onHudUpdate({
          hp: hero.hp,
          maxHp: hero.maxHp,
          superMeter: hero.superMeter,
          parries: hero.parries,
          activeWeapon: hudWeaponId,
          secondaryWeapon: hero.activeSlot === 'primary' ? secondaryWeapon : primaryWeapon,
          bossId,
          bossHp: boss.hp,
          bossMaxHp: boss.maxHp,
          bossPhase: boss.phase,
          elapsedSec,
        });
      }

      // ========================
      // RENDER PASS (native 1280x720)
      // ========================
      const shakeMag = trauma * trauma * 16;
      const shakeX = (Math.random() - 0.5) * 2 * shakeMag;
      const shakeY = (Math.random() - 0.5) * 2 * shakeMag;

      ctx.setTransform(1, 0, 0, 1, shakeX, shakeY);
      ctx.clearRect(-24, -24, ARENA_WIDTH + 48, ARENA_HEIGHT + 48);

      if (isPlaneStage && boss.phase === 3) {
        // Phase 3 Underwater Crimson Coral Cavern!
        const cavGrad = ctx.createLinearGradient(0, 0, 0, ARENA_HEIGHT);
        cavGrad.addColorStop(0, '#1e0b1a');
        cavGrad.addColorStop(0.5, '#4c1428');
        cavGrad.addColorStop(1, '#1a0715');
        ctx.fillStyle = cavGrad;
        ctx.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);
      } else {
        drawStageBackdrop(elapsedSec);
      }

      // Tombstone slam telegraph target shadow
      if (bossId === 'slime' && boss.phase === 3 && (boss.aiState === 'windup' || (boss.aiState === 'attack' && !boss.tombSlammed))) {
        ctx.fillStyle = 'rgba(220, 38, 38, 0.35)';
        ctx.beginPath();
        ctx.ellipse(boss.tombTargetX, GROUND_Y + 4, 86, 16, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Draw Boss shadow & Sprite
      if (!isPlaneStage) {
        ctx.fillStyle = 'rgba(28, 20, 15, 0.25)';
        ctx.beginPath();
        ctx.ellipse(boss.x, GROUND_Y + 6, boss.radiusX * 0.85, 13, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      const bossKey = selectBossSpriteKey(bossId, boss.phase, boss.aiState);
      const bossEntry = getCupheadSpriteEntry(bossKey);
      const breathY = 1 + Math.sin(elapsedSec * 5.2) * 0.032;
      const breathX = 1 / breathY;
      const bossBaseSize =
        bossId === 'mermaid'
          ? boss.phase === 3
            ? 265
            : 430
          : bossId === 'slime'
          ? boss.phase === 1
            ? 152
            : 215
          : bossId === 'botanic'
          ? 230
          : 238;

      ctx.save();
      ctx.translate(boss.x, boss.y);
      // Native sprite directions: Slime/Dice face RIGHT (+1), Botanic Potato & Mermaid face LEFT (-1)
      let flipBossX = 1;
      if (bossId === 'slime' || bossId === 'dice') {
        flipBossX = boss.facing < 0 ? -1 : 1;
      } else if (bossId === 'botanic' && boss.phase === 1) {
        flipBossX = boss.facing > 0 ? -1 : 1;
      }
      ctx.scale(flipBossX * boss.squashX * breathX, boss.squashY * breathY);

      if (bossEntry) {
        const drawH = bossBaseSize * bossEntry.normHeightScale;
        const drawW = (bossEntry.canvas.width / Math.max(1, bossEntry.canvas.height)) * drawH;
        const offsetXDraw = bossEntry.anchorOffsetX * drawH;
        ctx.drawImage(bossEntry.canvas, -drawW / 2 + offsetXDraw, -drawH, drawW, drawH);
        if (boss.hitFlashTimer > 0) {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = 0.28;
          ctx.drawImage(bossEntry.canvas, -drawW / 2 + offsetXDraw, -drawH, drawW, drawH);
          ctx.restore();
        }
      } else {
        // Fallback rubber-hose shape if sheet still loading
        ctx.fillStyle = boss.hitFlashTimer > 0 ? '#fde047' : bossDef.phases[boss.phase - 1].accent;
        ctx.strokeStyle = '#1c140f';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.ellipse(0, -boss.radiusY, boss.radiusX, boss.radiusY, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();

      // Animated Ocean Waves (Phase 1 & 2) OR Coral Cavern Stalactite Corridor (Phase 3) for Cala Maria!
      if (isPlaneStage) {
        if (boss.phase < 3) {
          // Rolling foreground ocean wave concealing Cala Maria's waist cut cleanly!
          ctx.fillStyle = '#0e7490';
          ctx.strokeStyle = '#1c140f';
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.moveTo(0, ARENA_HEIGHT);
          for (let wx = 0; wx <= ARENA_WIDTH + 40; wx += 40) {
            const wy = 594 + Math.sin(wx * 0.015 + elapsedSec * 4.5) * 14;
            ctx.lineTo(wx, wy);
          }
          ctx.lineTo(ARENA_WIDTH, ARENA_HEIGHT);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#164e63';
          ctx.beginPath();
          ctx.moveTo(0, ARENA_HEIGHT);
          for (let wx = 0; wx <= ARENA_WIDTH + 40; wx += 40) {
            const wy = 636 + Math.cos(wx * 0.018 - elapsedSec * 5.2) * 12;
            ctx.lineTo(wx, wy);
          }
          ctx.lineTo(ARENA_WIDTH, ARENA_HEIGHT);
          ctx.closePath();
          ctx.fill();
        } else {
          // Scrolling Top Stalactites & Bottom Stalagmites
          ctx.fillStyle = '#5b1e31';
          ctx.strokeStyle = '#1c140f';
          ctx.lineWidth = 3;
          const toothW = 90;
          const offset = caveScroll % toothW;
          for (let x = -toothW; x < ARENA_WIDTH + toothW; x += toothW) {
            const sx = x - offset;
            // Ceiling spike
            ctx.beginPath();
            ctx.moveTo(sx, 0);
            ctx.lineTo(sx + toothW * 0.5, 96);
            ctx.lineTo(sx + toothW, 0);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            // Floor spike
            ctx.beginPath();
            ctx.moveTo(sx, ARENA_HEIGHT);
            ctx.lineTo(sx + toothW * 0.5, ARENA_HEIGHT - 102);
            ctx.lineTo(sx + toothW, ARENA_HEIGHT);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          }
        }

        // Medusa Petrifying Gaze Telegraph & Beam
        if (gazeTelegraphTimer > 0 || gazeActiveTimer > 0) {
          const eyeX = boss.x - 45;
          const eyeY = boss.phase === 2 ? boss.y - 315 : boss.y - 140;
          ctx.save();
          if (gazeTelegraphTimer > 0) {
            ctx.fillStyle = 'rgba(250, 204, 21, 0.22)';
            ctx.beginPath();
            ctx.moveTo(eyeX, eyeY);
            ctx.lineTo(0, Math.max(0, eyeY - 260));
            ctx.lineTo(0, Math.min(ARENA_HEIGHT, eyeY + 260));
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#fde047';
            ctx.beginPath();
            ctx.arc(eyeX, eyeY, 16 + Math.sin(elapsedSec * 28) * 5, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.fillStyle = 'rgba(167, 243, 208, 0.58)';
            ctx.beginPath();
            ctx.moveTo(eyeX, eyeY);
            ctx.lineTo(0, Math.max(0, eyeY - 260));
            ctx.lineTo(0, Math.min(ARENA_HEIGHT, eyeY + 260));
            ctx.closePath();
            ctx.fill();
          }
          ctx.restore();
        }
      }

      // Boss Windup Exclamation Signpost Telegraph
      if (boss.aiState === 'windup' && runState === 'playing' && !isPlaneStage) {
        ctx.save();
        ctx.translate(boss.x, boss.y - bossBaseSize - 22);
        ctx.fillStyle = '#facc15';
        ctx.strokeStyle = '#1c140f';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, 17, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#b91c1c';
        ctx.font = '900 20px Fraunces, serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('!', 0, 1);
        ctx.restore();
      }

      // Draw Hero shadow & Sprite (Ground Hero OR Red 1930s Biplane!)
      if (runState !== 'ko_defeat' && !isPlaneStage) {
        const distFromGround = Math.max(0, GROUND_Y - hero.y);
        const shadowScale = Math.max(0.4, 1 - distFromGround / 320);
        ctx.fillStyle = 'rgba(28, 20, 15, 0.25)';
        ctx.beginPath();
        ctx.ellipse(hero.x, GROUND_Y + 5, 34 * shadowScale, 8 * shadowScale, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      const heroShootingNow = keys.has('KeyJ') || keys.has('KeyZ') || touchRef.current.shootHeld;
      const heroSpriteKey = isPlaneStage
        ? selectPlaneSpriteKey({
            petrified: hero.petrifyTimer > 0,
            shrinking: hero.shrinking,
            shooting: heroShootingNow,
          })
        : selectHeroSpriteKey({
            hurtTimer: hero.hurtTimer,
            exAnimTimer: hero.exAnimTimer,
            dashTimer: hero.dashTimer,
            grounded: hero.grounded,
            ducking: hero.ducking,
            shooting: heroShootingNow,
            aimUp: keys.has('ArrowUp') || keys.has('KeyW') || touchRef.current.aimY < 0,
            moving: Math.abs(hero.vx) > 30,
            runDist: hero.runDist,
          });
      const heroEntry = getCupheadSpriteEntry(heroSpriteKey);

      ctx.save();
      ctx.translate(hero.x, hero.y);
      if (hero.invulnTimer > 0 && Math.floor(elapsedSec * 18) % 2 === 0) {
        ctx.globalAlpha = 0.45;
      }
      if (!isPlaneStage && hero.dashTimer > 0 && charm === 'smoke_bomb') {
        ctx.globalAlpha = 0.35;
      }
      if (isPlaneStage && hero.planeParrySpin > 0) {
        ctx.rotate((0.26 - hero.planeParrySpin) * 24);
      }
      ctx.scale(hero.facing * hero.squashX, hero.squashY);

      if (heroEntry) {
        const baseHeroH = isPlaneStage ? (hero.shrinking ? 62 : 96) : 112;
        const drawH = baseHeroH * (isPlaneStage ? 1 : heroEntry.normHeightScale);
        const drawW = (heroEntry.canvas.width / Math.max(1, heroEntry.canvas.height)) * drawH;
        const offX = isPlaneStage ? 0 : heroEntry.anchorOffsetX * drawH;
        ctx.drawImage(
          heroEntry.canvas,
          -drawW / 2 + offX,
          isPlaneStage ? -drawH / 2 : -drawH,
          drawW,
          drawH
        );
      } else {
        ctx.fillStyle = '#fff8e7';
        ctx.strokeStyle = '#1c140f';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(0, isPlaneStage ? 0 : -52, 26, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();

      if (isPlaneStage && hero.petrifyTimer > 0) {
        ctx.save();
        ctx.fillStyle = '#facc15';
        ctx.strokeStyle = '#1c140f';
        ctx.lineWidth = 4;
        ctx.font = '900 15px Fraunces, serif';
        ctx.textAlign = 'center';
        ctx.strokeText('BẤM PHÍM ĐỂ PHÁ ĐÁ!', hero.x, hero.y - 62);
        ctx.fillText('BẤM PHÍM ĐỂ PHÁ ĐÁ!', hero.x, hero.y - 62);
        ctx.restore();
      }

      // Player Projectiles
      for (const s of playerShots) {
        if (!s.active) continue;
        ctx.save();
        ctx.translate(s.x, s.y);
        const angle = Math.atan2(s.vy, s.vx);
        ctx.rotate(angle);
        ctx.fillStyle = s.color;
        ctx.strokeStyle = '#1c140f';
        ctx.lineWidth = 2.5;
        if (s.isEx) {
          ctx.beginPath();
          ctx.ellipse(0, 0, s.radius * 1.45, s.radius * 0.9, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = s.coreColor;
          ctx.beginPath();
          ctx.ellipse(4, 0, s.radius * 0.75, s.radius * 0.45, 0, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.ellipse(0, 0, s.radius * 1.5, s.radius * 0.72, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = s.coreColor;
          ctx.beginPath();
          ctx.arc(3, 0, s.radius * 0.42, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Boss Projectiles & Sea Minions (with unmistakable glowing PINK aura on parryable targets!)
      for (const bs of bossShots) {
        if (!bs.active) continue;
        ctx.save();
        ctx.translate(bs.x, bs.y);

        if (bs.pink) {
          ctx.fillStyle = 'rgba(236, 72, 153, 0.38)';
          ctx.beginPath();
          ctx.arc(0, 0, bs.radius + 10 + Math.sin(elapsedSec * 14) * 2.5, 0, Math.PI * 2);
          ctx.fill();
        }

        if (
          bs.kind === 'puffer' ||
          bs.kind === 'turtle' ||
          bs.kind === 'seahorse' ||
          bs.kind === 'eel'
        ) {
          const spriteKey =
            bs.kind === 'puffer'
              ? 'minion_puffer'
              : bs.kind === 'turtle'
              ? 'minion_turtle'
              : bs.kind === 'seahorse'
              ? 'minion_seahorse'
              : 'minion_eel';
          const mEntry = getCupheadSpriteEntry(spriteKey);
          if (mEntry) {
            const mH = bs.radius * 2.35;
            const mW = (mEntry.canvas.width / Math.max(1, mEntry.canvas.height)) * mH;
            ctx.drawImage(mEntry.canvas, -mW / 2, -mH / 2, mW, mH);
            if (bs.pink) {
              ctx.strokeStyle = '#ec4899';
              ctx.lineWidth = 3.5;
              ctx.beginPath();
              ctx.arc(0, 0, bs.radius + 7, 0, Math.PI * 2);
              ctx.stroke();
            }
            ctx.restore();
            continue;
          }
        }

        if (bs.kind === 'geyser') {
          ctx.fillStyle = 'rgba(56, 189, 248, 0.55)';
          ctx.strokeStyle = '#1c140f';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.roundRect(-24, -180, 48, 360, 18);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
          continue;
        }

        ctx.rotate(bs.kind === 'chip' || bs.kind === 'carrot' || bs.kind === 'mine' ? bs.spin : 0);
        ctx.fillStyle = bs.pink ? '#ec4899' : bs.color;
        ctx.strokeStyle = '#1c140f';
        ctx.lineWidth = 3;

        if (bs.kind === 'card') {
          ctx.beginPath();
          ctx.roundRect(-14, -20, 28, 40, 5);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#fff8e7';
          ctx.font = '900 18px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(bs.pink ? '♥' : '♠', 0, 1);
        } else if (bs.kind === 'carrot') {
          ctx.beginPath();
          ctx.moveTo(0, bs.radius);
          ctx.lineTo(-bs.radius * 0.65, -bs.radius * 0.75);
          ctx.lineTo(bs.radius * 0.65, -bs.radius * 0.75);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, bs.radius, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = bs.pink ? '#fdf2f8' : 'rgba(255,255,255,0.6)';
          ctx.beginPath();
          ctx.arc(-bs.radius * 0.3, -bs.radius * 0.3, bs.radius * 0.32, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Pooled Particles
      for (const p of particles) {
        if (!p.active) continue;
        const t = p.life / p.maxLife;
        ctx.save();
        ctx.globalAlpha = 1 - t;
        if (p.ring) {
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 4 * (1 - t);
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size + t * 44, 0, Math.PI * 2);
          ctx.stroke();
        } else {
          ctx.fillStyle = p.color;
          ctx.strokeStyle = '#1c140f';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * (1 - t * 0.45), 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      }

      // 1930s Animated Title Card Banners ("SẴN SÀNG! WALLOP!" / "HẠ ĐO VÁN!")
      if (bannerTimer > 0 && bannerText) {
        const popScale = Math.min(1, (1.5 - bannerTimer) * 5.2 + 0.65);
        ctx.save();
        ctx.translate(ARENA_WIDTH / 2, ARENA_HEIGHT * 0.36);
        ctx.scale(popScale, popScale);
        ctx.font = '900 72px Fraunces, Georgia, serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 12;
        ctx.strokeStyle = '#1c140f';
        ctx.strokeText(bannerText, 0, 0);
        ctx.fillStyle = runState === 'ko_victory' ? '#facc15' : '#fff8e7';
        ctx.fillText(bannerText, 0, 0);
        ctx.restore();
      }

      // Subtle 1930s vintage film frame border & warm vignette
      ctx.fillStyle = vigGrad;
      ctx.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);

      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);

    return () => {
      window.cancelAnimationFrame(rafId);
      cupheadAudio.stopMusic();
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', clearInputs);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [runKey, bossId, difficulty, primaryWeapon, secondaryWeapon, charm, touchRef]);

  return (
    <div
      ref={containerRef}
      data-testid="cuphead-canvas-container"
      className="fixed inset-0 z-10 overflow-hidden bg-[#1c140f] flex items-center justify-center"
    >
      <canvas ref={canvasRef} className="w-full h-full object-contain block touch-none" />
    </div>
  );
}
