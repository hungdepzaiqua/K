import { useCallback, useEffect, useRef, useState } from 'react';
import {
  FastForward,
  Flame,
  HeartPulse,
  Home,
  LogOut,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
  Coins,
} from 'lucide-react';
import {
  AnimalDef,
  BiomeTheme,
  PowerCardDef,
  StageDef,
  getAnimalDef,
  getDifficultyDef,
  getMonsterDef,
} from '../game/data';
import {
  CardModifiers,
  PlayerProgress,
  SquadSynergySummary,
  aggregateCardModifiers,
  calculateDamage,
  computeAnimalStats,
  computeSquadSynergies,
  drawRandomPowerCards,
} from '../game/rules';
import { getPixelSpriteCanvas } from '../game/pixelSprites';
import { audioEngine } from '../game/audioEngine';
import { PixelSpriteImg } from './PixelSpriteImg';
import { StoryDialogueModal } from './StoryDialogueModal';
import { CardDraftModal } from './CardDraftModal';

export interface StageVictorySummary {
  stageId: number;
  battleGoldCollected: number;
  goldPctBonus: number;
  kills: number;
  clearTimeSec: number;
  pickedCardsCount: number;
}

export interface EndlessFinishSummary {
  floorReached: number;
  battleGoldCollected: number;
  goldPctBonus: number;
  kills: number;
  clearTimeSec: number;
  pickedCardsCount: number;
}

interface BattleArenaProps {
  stage: StageDef;
  progress: PlayerProgress;
  mode?: 'story' | 'endless';
  skipIntro?: boolean;
  muted: boolean;
  onToggleMute: () => void;
  onExitToCamp: () => void;
  onStageVictory: (summary: StageVictorySummary) => {
    totalGoldEarned: number;
    firstClearBonus: number;
    unlockedAnimal?: AnimalDef;
    unlockedCard?: PowerCardDef;
    ticketsEarned?: number;
  };
  onEndlessFinish?: (summary: EndlessFinishSummary) => {
    totalGoldEarned: number;
    isNewRecord: boolean;
    bonusSpinEarned: boolean;
  };
  onNextStage: (nextStageId: number) => void;
  hasNextStage: boolean;
}

interface AllyActor {
  slotIdx: number;
  def: AnimalDef;
  level: number;
  awakening: number;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  shield: number;
  atk: number;
  defStat: number;
  attackSpeed: number;
  range: number;
  moveSpeed: number;
  critChance: number;
  baseCooldown: number;
  cooldownRemaining: number;
  attackTimer: number;
  flashTimer: number;
  lungeTimer: number;
  atkBuffTimer: number;
  atkBuffPct: number;
  spdBuffPct: number;
  defBuffPct: number;
  critBuffPct: number;
  invulnTimer: number;
  alive: boolean;
  koTimer: number;
}

interface EnemyActor {
  uid: number;
  id: string;
  name: string;
  behavior: 'chaser' | 'rusher' | 'ranged' | 'bruiser' | 'boss';
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  atk: number;
  defStat: number;
  attackSpeed: number;
  range: number;
  moveSpeed: number;
  goldDrop: number;
  sizeScale: number;
  accentColor: string;
  attackTimer: number;
  flashTimer: number;
  lungeTimer: number;
  slowTimer: number;
  slowPct: number;
  stunTimer: number;
  poisonTimer: number;
  poisonDps: number;
  armorBreakPct: number;
  debuffTimer: number;
  telegraphTimer: number;
  telegraphMax: number;
  telegraphTargetX: number;
  telegraphTargetY: number;
  enraged: boolean;
  alive: boolean;
  koTimer: number;
}

interface Projectile {
  active: boolean;
  fromAlly: boolean;
  kind: 'orb' | 'arrow' | 'slash' | 'frost' | 'fire' | 'star';
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetUid: number;
  damage: number;
  isCrit: boolean;
  color: string;
  size: number;
  life: number;
}

interface FloatingText {
  active: boolean;
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  scale: number;
  life: number;
  maxLife: number;
}

interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  life: number;
  maxLife: number;
  gravity: number;
}

interface GroundVfx {
  active: boolean;
  kind: 'ring' | 'meteor' | 'slash' | 'beam' | 'petal' | 'nova' | 'frost' | 'coin' | 'star';
  x: number;
  y: number;
  radius: number;
  color: string;
  life: number;
  maxLife: number;
}

type BattlePhase =
  | 'story_intro'
  | 'fighting'
  | 'card_draft'
  | 'story_outro'
  | 'paused'
  | 'victory'
  | 'defeat';

interface HudAllySnapshot {
  slotIdx: number;
  id: string;
  name: string;
  skillName: string;
  skillDesc: string;
  hp: number;
  maxHp: number;
  shield: number;
  cooldownRemaining: number;
  cooldownMax: number;
  alive: boolean;
  buffed: boolean;
}

interface HudSnapshot {
  phase: BattlePhase;
  waveIndex: number;
  totalWaves: number;
  currentBiome: BiomeTheme;
  battleGold: number;
  kills: number;
  elapsedSec: number;
  allies: HudAllySnapshot[];
  boss: { name: string; hp: number; maxHp: number; enraged: boolean } | null;
  pickedCards: PowerCardDef[];
  draftOptions: PowerCardDef[];
  synergyLabel?: string;
  tacticalSpells: {
    rallyCd: number;
    rallyMax: number;
    meteorCd: number;
    meteorMax: number;
  };
  victoryOutcome?: {
    totalGoldEarned: number;
    firstClearBonus: number;
    unlockedAnimal?: AnimalDef;
    unlockedCard?: PowerCardDef;
    ticketsEarned?: number;
  };
  endlessOutcome?: {
    floorReached: number;
    totalGoldEarned: number;
    isNewRecord: boolean;
    bonusSpinEarned: boolean;
  };
}

const PARTICLE_POOL = 200;
const PROJECTILE_POOL = 80;
const TEXT_POOL = 60;
const VFX_POOL = 32;

const ENDLESS_BIOMES: BiomeTheme[] = ['meadow', 'forest', 'snow', 'ocean', 'sky', 'volcano', 'citadel', 'abyss'];

function generateEndlessEnemies(floorNumber: number): Array<{ monsterId: string; count: number }> {
  const f = Math.max(1, floorNumber);
  const pool = ['slime', 'goblin', 'bat', 'mushroom', 'skeleton', 'crab', 'imp', 'shadow_knight'];
  const maxIdx = Math.min(pool.length, 2 + Math.floor(f / 2));
  const primary = pool[(f - 1) % maxIdx];
  const secondary = pool[(f + 1) % maxIdx];
  const baseCount = Math.min(6, 2 + Math.floor(f / 2));

  if (f % 3 === 0) {
    const bossPool = ['dragon_boss', 'abyss_kraken', 'titan_boss', 'void_emperor'];
    const bossId = bossPool[Math.floor((f / 3 - 1) % bossPool.length)];
    return [
      { monsterId: primary, count: Math.min(4, 2 + Math.floor(f / 4)) },
      { monsterId: bossId, count: 1 },
    ];
  }
  return [
    { monsterId: primary, count: baseCount },
    { monsterId: secondary, count: Math.min(4, 1 + Math.floor(f / 3)) },
  ];
}

const BIOME_SCENE: Record<
  BiomeTheme,
  { skyTop: string; skyMid: string; skyLow: string; hillFar: string; hillNear: string; groundTop: string; groundBot: string; particleColor: string }
> = {
  meadow: {
    skyTop: '#24476e',
    skyMid: '#457b9d',
    skyLow: '#a8dadc',
    hillFar: '#2d6a4f',
    hillNear: '#40916c',
    groundTop: '#52b788',
    groundBot: '#2d6a4f',
    particleColor: '#fde047',
  },
  forest: {
    skyTop: '#0f172a',
    skyMid: '#16324f',
    skyLow: '#1d4e6b',
    hillFar: '#134e4a',
    hillNear: '#115e59',
    groundTop: '#1e3a3a',
    groundBot: '#0f2424',
    particleColor: '#5eead4',
  },
  snow: {
    skyTop: '#1e293b',
    skyMid: '#3b5978',
    skyLow: '#93c5fd',
    hillFar: '#64748b',
    hillNear: '#94a3b8',
    groundTop: '#e2e8f0',
    groundBot: '#94a3b8',
    particleColor: '#ffffff',
  },
  ocean: {
    skyTop: '#082f49',
    skyMid: '#0e7490',
    skyLow: '#22d3ee',
    hillFar: '#0f766e',
    hillNear: '#115e59',
    groundTop: '#0d9488',
    groundBot: '#134e4a',
    particleColor: '#bae6fd',
  },
  sky: {
    skyTop: '#0369a1',
    skyMid: '#38bdf8',
    skyLow: '#bae6fd',
    hillFar: '#e0f2fe',
    hillNear: '#f8fafc',
    groundTop: '#e0f2fe',
    groundBot: '#7dd3fc',
    particleColor: '#fde047',
  },
  volcano: {
    skyTop: '#1a0b12',
    skyMid: '#45121b',
    skyLow: '#7f1d1d',
    hillFar: '#3f161b',
    hillNear: '#291519',
    groundTop: '#44201c',
    groundBot: '#ea580c',
    particleColor: '#fb923c',
  },
  citadel: {
    skyTop: '#0d091a',
    skyMid: '#241442',
    skyLow: '#3b1d66',
    hillFar: '#1f1235',
    hillNear: '#2d194d',
    groundTop: '#32224d',
    groundBot: '#191029',
    particleColor: '#c084fc',
  },
  abyss: {
    skyTop: '#060312',
    skyMid: '#180c36',
    skyLow: '#311259',
    hillFar: '#1e1035',
    hillNear: '#2b154d',
    groundTop: '#241340',
    groundBot: '#0e071c',
    particleColor: '#e879f9',
  },
};

export function BattleArena({
  stage,
  progress,
  mode = 'story',
  skipIntro = false,
  muted,
  onToggleMute,
  onExitToCamp,
  onStageVictory,
  onEndlessFinish,
  onNextStage,
  hasNextStage,
}: BattleArenaProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const victoryReportedRef = useRef(false);

  const [speedMult, setSpeedMult] = useState<1 | 2>(1);
  const speedMultRef = useRef<1 | 2>(1);
  speedMultRef.current = speedMult;

  // Simulation mutable state ref
  const simRef = useRef<{
    phase: BattlePhase;
    waveIndex: number;
    currentBiome: BiomeTheme;
    battleGold: number;
    kills: number;
    elapsedSec: number;
    time: number;
    hitstop: number;
    trauma: number;
    revivesUsed: number;
    allies: AllyActor[];
    enemies: EnemyActor[];
    nextEnemyUid: number;
    pickedCards: PowerCardDef[];
    mods: CardModifiers;
    synergy: SquadSynergySummary;
    rallyCd: number;
    meteorCd: number;
    draftOptions: PowerCardDef[];
    particles: Particle[];
    particleCursor: number;
    projectiles: Projectile[];
    texts: FloatingText[];
    vfx: GroundVfx[];
    ambientWeather: Array<{ x: number; y: number; speed: number; phase: number }>;
    victoryOutcome?: {
      totalGoldEarned: number;
      firstClearBonus: number;
      unlockedAnimal?: AnimalDef;
      unlockedCard?: PowerCardDef;
      ticketsEarned?: number;
    };
    endlessOutcome?: {
      floorReached: number;
      totalGoldEarned: number;
      isNewRecord: boolean;
      bonusSpinEarned: boolean;
    };
  } | null>(null);

  const [hud, setHud] = useState<HudSnapshot | null>(null);

  const syncBodyState = (phase: BattlePhase) => {
    if (phase === 'paused') {
      document.body.dataset.state = 'paused';
    } else if (phase === 'victory' || phase === 'defeat') {
      document.body.dataset.state = 'gameover';
    } else {
      document.body.dataset.state = 'playing';
    }
  };

  const syncHudNow = useCallback(() => {
    const sim = simRef.current;
    if (!sim) return;
    const bossActor = sim.enemies.find((e) => e.alive && e.behavior === 'boss') ?? null;
    const cdrTotal = Math.min(0.65, sim.mods.cdrPct + sim.synergy.cdrPct);
    const synergyLabel =
      sim.synergy.activeSynergies.length > 0
        ? sim.synergy.activeSynergies.map((s) => `${s.name} (${s.count})`).join(' · ')
        : undefined;
    setHud({
      phase: sim.phase,
      waveIndex: sim.waveIndex,
      totalWaves: mode === 'endless' ? 999 : stage.waves.length,
      currentBiome: sim.currentBiome,
      battleGold: sim.battleGold,
      kills: sim.kills,
      elapsedSec: sim.elapsedSec,
      allies: sim.allies.map((a) => ({
        slotIdx: a.slotIdx,
        id: a.def.id,
        name: a.def.name,
        skillName: a.def.skillName,
        skillDesc: a.def.skillDesc,
        hp: Math.max(0, Math.round(a.hp)),
        maxHp: Math.round(a.maxHp),
        shield: Math.round(a.shield),
        cooldownRemaining: Math.max(0, Number(a.cooldownRemaining.toFixed(1))),
        cooldownMax: Math.max(2, Number((a.baseCooldown * (1 - cdrTotal)).toFixed(1))),
        alive: a.alive,
        buffed: a.atkBuffTimer > 0,
      })),
      boss: bossActor
        ? {
            name: bossActor.name,
            hp: Math.max(0, Math.round(bossActor.hp)),
            maxHp: Math.round(bossActor.maxHp),
            enraged: bossActor.enraged,
          }
        : null,
      pickedCards: [...sim.pickedCards],
      draftOptions: [...sim.draftOptions],
      synergyLabel,
      tacticalSpells: {
        rallyCd: Math.max(0, Number(sim.rallyCd.toFixed(1))),
        rallyMax: 14,
        meteorCd: Math.max(0, Number(sim.meteorCd.toFixed(1))),
        meteorMax: 18,
      },
      victoryOutcome: sim.victoryOutcome,
      endlessOutcome: sim.endlessOutcome,
    });
  }, [mode, stage.waves.length]);

  const spawnWave = useCallback(
    (waveIdx: number, w: number, h: number) => {
      const sim = simRef.current;
      if (!sim) return;
      const enemiesList =
        mode === 'endless'
          ? generateEndlessEnemies(waveIdx + 1)
          : stage.waves[waveIdx]?.enemies ?? [];
      if (enemiesList.length === 0) return;

      const diff = getDifficultyDef(progress.difficulty);
      const stageScaling =
        mode === 'endless'
          ? 0.95 + waveIdx * 0.34
          : 1 + (stage.id - 1) * 0.34 + waveIdx * 0.08;
      const groundTop = h * 0.48;
      const groundBot = h * 0.74;

      const spawned: EnemyActor[] = [];
      let totalIdx = 0;

      for (const group of enemiesList) {
        const mDef = getMonsterDef(group.monsterId);
        for (let c = 0; c < group.count; c++) {
          const laneT = ((totalIdx % 5) + 0.5) / 5;
          const spawnY = groundTop + laneT * (groundBot - groundTop);
          const spawnX = w * 0.64 + (Math.floor(totalIdx / 5) * 64) + (c % 2) * 24;
          const hp = Math.round(mDef.baseHp * stageScaling * diff.enemyHpMult);
          const monsterGold =
            mode === 'endless'
              ? Math.max(1, Math.round(mDef.goldDrop * 0.65 + waveIdx * 0.35))
              : Math.max(1, Math.round(mDef.goldDrop * 0.8 + stage.id * 0.25));

          spawned.push({
            uid: sim.nextEnemyUid++,
            id: mDef.id,
            name:
              mDef.behavior === 'boss'
                ? mode === 'endless'
                  ? `${mDef.name} (Tầng ${waveIdx + 1})`
                  : `${mDef.name} (Màn ${stage.id})`
                : mDef.name,
            behavior: mDef.behavior,
            x: spawnX,
            y: spawnY,
            hp,
            maxHp: hp,
            atk: Math.round(
              mDef.baseAtk *
                (mode === 'endless'
                  ? 0.9 + waveIdx * 0.25
                  : 1 + (stage.id - 1) * 0.28 + waveIdx * 0.06) *
                diff.enemyAtkMult
            ),
            defStat: Math.round(
              mDef.baseDef *
                (mode === 'endless' ? 1 + waveIdx * 0.18 : 1 + (stage.id - 1) * 0.22)
            ),
            attackSpeed: Number((mDef.attackSpeed * diff.enemySpdMult).toFixed(2)),
            range: mDef.range,
            moveSpeed: Math.round(mDef.moveSpeed * diff.enemySpdMult),
            goldDrop: monsterGold,
            sizeScale: mDef.sizeScale,
            accentColor: mDef.accentColor,
            attackTimer: 0.6 + (totalIdx % 3) * 0.25,
            flashTimer: 0,
            lungeTimer: 0,
            slowTimer: 0,
            slowPct: 0,
            stunTimer: 0,
            poisonTimer: 0,
            poisonDps: 0,
            armorBreakPct: 0,
            debuffTimer: 0,
            telegraphTimer: 0,
            telegraphMax: 0.65,
            telegraphTargetX: 0,
            telegraphTargetY: 0,
            enraged: false,
            alive: true,
            koTimer: 0,
          });
          totalIdx++;
        }
      }

      sim.enemies = spawned;

      // Reposition alive allies smoothly on left formation & apply start-of-wave cards + faction wave heal
      const aliveAllies = sim.allies.filter((a) => a.alive);
      aliveAllies.forEach((a, idx) => {
        const isTank = a.def.role === 'tank';
        const laneT = ((idx % 5) + 0.5) / 5;
        a.x = w * (isTank ? 0.34 : 0.23) + (idx % 2) * 22;
        a.y = groundTop + laneT * (groundBot - groundTop);
        if (waveIdx > 0) {
          const baseHealPct = mode === 'endless' ? 0.1 : 0.05;
          const totalHealPct = sim.mods.waveHealPct + sim.synergy.waveHealPct + baseHealPct;
          if (totalHealPct > 0) {
            a.hp = Math.min(a.maxHp, a.hp + a.maxHp * totalHealPct);
          }
        }
        if (sim.mods.shieldStartPct > 0) {
          a.shield = Math.max(a.shield, a.maxHp * sim.mods.shieldStartPct);
        }
      });
    },
    [mode, progress.difficulty, stage.id, stage.waves]
  );

  const initBattle = useCallback(() => {
    victoryReportedRef.current = false;
    const w = typeof window !== 'undefined' ? window.innerWidth : 1280;
    const h = typeof window !== 'undefined' ? window.innerHeight : 720;
    const groundTop = h * 0.48;
    const groundBot = h * 0.74;
    const biscuitLv = progress.petBiscuitLevel ?? 0;
    const synergy = computeSquadSynergies(progress.squad);

    const allies: AllyActor[] = progress.squad.map((id, idx) => {
      const def = getAnimalDef(id);
      const ownedState = progress.owned[id];
      const level = ownedState?.level ?? 1;
      const awakening = ownedState?.awakening ?? 0;
      const stats = computeAnimalStats(def, level, biscuitLv, awakening);
      const isTank = def.role === 'tank';
      const laneT = ((idx % 5) + 0.5) / 5;
      const synergyHp = Math.round(stats.maxHp * (1 + synergy.hpPct));
      const synergyAtk = Math.round(stats.atk * (1 + synergy.atkPct));

      return {
        slotIdx: idx,
        def,
        level,
        awakening,
        x: w * (isTank ? 0.34 : 0.23) + (idx % 2) * 22,
        y: groundTop + laneT * (groundBot - groundTop),
        hp: synergyHp,
        maxHp: synergyHp,
        shield: 0,
        atk: synergyAtk,
        defStat: stats.def + synergy.defFlat,
        attackSpeed: stats.attackSpeed,
        range: stats.range,
        moveSpeed: stats.moveSpeed,
        critChance: Math.min(0.9, stats.critChance + synergy.critPct),
        baseCooldown: stats.skillCooldown,
        cooldownRemaining: 0, // Ready at battle start so players can trigger skills right away
        attackTimer: 0.3 + idx * 0.12,
        flashTimer: 0,
        lungeTimer: 0,
        atkBuffTimer: 0,
        atkBuffPct: 0,
        spdBuffPct: 0,
        defBuffPct: 0,
        critBuffPct: 0,
        invulnTimer: 0,
        alive: true,
        koTimer: 0,
      };
    });

    const initialPhase: BattlePhase =
      mode === 'endless' || skipIntro || stage.storyIntro.length === 0
        ? 'fighting'
        : 'story_intro';
    const initialBiome: BiomeTheme = mode === 'endless' ? ENDLESS_BIOMES[0] : stage.biome;

    simRef.current = {
      phase: initialPhase,
      waveIndex: 0,
      currentBiome: initialBiome,
      battleGold: 0,
      kills: 0,
      elapsedSec: 0,
      time: 0,
      hitstop: 0,
      trauma: 0,
      revivesUsed: 0,
      allies,
      enemies: [],
      nextEnemyUid: 1,
      pickedCards: [],
      mods: aggregateCardModifiers([]),
      synergy,
      rallyCd: 0,
      meteorCd: 0,
      draftOptions: [],
      particles: Array.from({ length: PARTICLE_POOL }, () => ({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        color: '#fff',
        size: 4,
        life: 0,
        maxLife: 1,
        gravity: 0,
      })),
      particleCursor: 0,
      projectiles: Array.from({ length: PROJECTILE_POOL }, () => ({
        active: false,
        fromAlly: true,
        kind: 'orb',
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        targetUid: 0,
        damage: 0,
        isCrit: false,
        color: '#fff',
        size: 6,
        life: 0,
      })),
      texts: Array.from({ length: TEXT_POOL }, () => ({
        active: false,
        x: 0,
        y: 0,
        vy: -30,
        text: '',
        color: '#fff',
        scale: 1,
        life: 0,
        maxLife: 0.8,
      })),
      vfx: Array.from({ length: VFX_POOL }, () => ({
        active: false,
        kind: 'ring',
        x: 0,
        y: 0,
        radius: 40,
        color: '#fff',
        life: 0,
        maxLife: 0.5,
      })),
      ambientWeather: Array.from({ length: 34 }, (_, i) => ({
        x: (i * 137) % Math.max(800, w),
        y: (i * 89) % Math.max(500, h),
        speed: 18 + (i % 5) * 9,
        phase: i * 0.7,
      })),
    };

    spawnWave(0, w, h);
    syncBodyState(initialPhase);
    syncHudNow();
  }, [mode, progress.owned, progress.petBiscuitLevel, progress.squad, skipIntro, spawnWave, stage.biome, stage.storyIntro.length, syncHudNow]);

  // Helpers to spawn pooled particles/texts/vfx
  const emitParticles = (
    x: number,
    y: number,
    count: number,
    color: string,
    speed = 90,
    gravity = 120
  ) => {
    const sim = simRef.current;
    if (!sim) return;
    for (let i = 0; i < count; i++) {
      const p = sim.particles[sim.particleCursor];
      sim.particleCursor = (sim.particleCursor + 1) % PARTICLE_POOL;
      const ang = Math.random() * Math.PI * 2;
      const spd = speed * (0.4 + Math.random() * 0.8);
      p.active = true;
      p.x = x;
      p.y = y;
      p.vx = Math.cos(ang) * spd;
      p.vy = Math.sin(ang) * spd - 35;
      p.color = color;
      p.size = 4 + (i % 3) * 2;
      p.life = 0;
      p.maxLife = 0.35 + Math.random() * 0.35;
      p.gravity = gravity;
    }
  };

  const emitText = (x: number, y: number, text: string, color: string, scale = 1) => {
    const sim = simRef.current;
    if (!sim) return;
    const slot = sim.texts.find((t) => !t.active) ?? sim.texts[0];
    slot.active = true;
    slot.x = x + (Math.random() - 0.5) * 16;
    slot.y = y - 12;
    slot.vy = -42;
    slot.text = text;
    slot.color = color;
    slot.scale = scale;
    slot.life = 0;
    slot.maxLife = 0.85;
  };

  const emitVfx = (kind: GroundVfx['kind'], x: number, y: number, radius: number, color: string) => {
    const sim = simRef.current;
    if (!sim) return;
    const slot = sim.vfx.find((v) => !v.active) ?? sim.vfx[0];
    slot.active = true;
    slot.kind = kind;
    slot.x = x;
    slot.y = y;
    slot.radius = radius;
    slot.color = color;
    slot.life = 0;
    slot.maxLife = 0.45;
  };

  // Trigger an animal's active special skill!
  const triggerSkill = useCallback(
    (slotIdx: number) => {
      const sim = simRef.current;
      if (!sim || sim.phase !== 'fighting') return;
      const actor = sim.allies.find((a) => a.slotIdx === slotIdx);
      if (!actor || !actor.alive || actor.cooldownRemaining > 0) return;

      const skillMult = 1 + sim.mods.skillPowerPct + sim.synergy.skillPowerPct;
      const maxCd = Math.max(2, actor.baseCooldown * (1 - Math.min(0.65, sim.mods.cdrPct + sim.synergy.cdrPct)));
      actor.cooldownRemaining = maxCd;
      actor.lungeTimer = 0.28;
      sim.trauma = Math.min(1, sim.trauma + 0.32);

      const aliveAllies = sim.allies.filter((a) => a.alive);
      const aliveEnemies = sim.enemies.filter((e) => e.alive);

      emitVfx('nova', actor.x, actor.y, 48, actor.def.accentColor);
      emitText(actor.x, actor.y - 38, actor.def.skillName.toUpperCase(), '#fef08a', 1.15);

      switch (actor.def.skillKind) {
        case 'shield_team': {
          audioEngine.playSfx('buff');
          aliveAllies.forEach((ally) => {
            const shieldAmt = Math.round(ally.maxHp * 0.28 * skillMult);
            ally.shield += shieldAmt;
            ally.defBuffPct = Math.max(ally.defBuffPct, 0.25);
            ally.atkBuffTimer = Math.max(ally.atkBuffTimer, 5);
            emitVfx('ring', ally.x, ally.y, 44, '#fbbf24');
            emitText(ally.x, ally.y - 18, `+${shieldAmt} Khiên`, '#fde047', 1);
          });
          break;
        }
        case 'arrow_rain': {
          audioEngine.playSfx('skill');
          sim.hitstop = 0.04;
          aliveEnemies.forEach((en) => {
            const { damage, isCrit } = calculateDamage({
              rawAtk: actor.atk * 2.2 * skillMult,
              targetDef: en.defStat * (1 - en.armorBreakPct),
              critChance: actor.critChance + sim.mods.critPct,
              isCritRoll: Math.random(),
            });
            en.hp -= damage;
            en.flashTimer = 0.08;
            en.slowTimer = Math.max(en.slowTimer, 3.5);
            en.slowPct = Math.max(en.slowPct, 0.35);
            emitParticles(en.x, en.y, 8, '#fb923c', 120, 180);
            emitVfx('ring', en.x, en.y, 36, '#fb923c');
            emitText(en.x, en.y - 14, `${damage}${isCrit ? '!' : ''}`, '#fb923c', isCrit ? 1.25 : 1);
          });
          break;
        }
        case 'heal_team': {
          audioEngine.playSfx('heal');
          aliveAllies.forEach((ally) => {
            const healAmt = Math.round((actor.atk * 1.35 + ally.maxHp * 0.18) * skillMult);
            ally.hp = Math.min(ally.maxHp, ally.hp + healAmt);
            emitParticles(ally.x, ally.y, 10, '#4ade80', 70, -40);
            emitVfx('ring', ally.x, ally.y, 42, '#4ade80');
            emitText(ally.x, ally.y - 16, `+${healAmt} HP`, '#4ade80', 1.1);
          });
          break;
        }
        case 'buff_team': {
          audioEngine.playSfx('buff');
          aliveAllies.forEach((ally) => {
            ally.atkBuffTimer = 6;
            ally.atkBuffPct = Math.max(ally.atkBuffPct, 0.35 * skillMult);
            ally.spdBuffPct = Math.max(ally.spdBuffPct, 0.35 * skillMult);
            emitParticles(ally.x, ally.y, 9, '#facc15', 85, -30);
            emitVfx('ring', ally.x, ally.y, 44, '#facc15');
            emitText(ally.x, ally.y - 16, '+Công & Tốc!', '#fde047', 1);
          });
          break;
        }
        case 'debuff_enemies': {
          audioEngine.playSfx('debuff');
          aliveEnemies.forEach((en) => {
            en.debuffTimer = 5.5;
            en.armorBreakPct = Math.max(en.armorBreakPct, 0.35);
            en.poisonTimer = Math.max(en.poisonTimer, 5.5);
            en.poisonDps = Math.max(en.poisonDps, Math.round(actor.atk * 0.65 * skillMult));
            emitParticles(en.x, en.y, 10, '#c084fc', 95, 90);
            emitVfx('ring', en.x, en.y, 40, '#a855f7');
            emitText(en.x, en.y - 16, '-Giáp & Độc!', '#d8b4fe', 1);
          });
          break;
        }
        case 'stun_slam': {
          audioEngine.playSfx('crit');
          sim.hitstop = 0.05;
          const selfHeal = Math.round(actor.maxHp * 0.28 * skillMult);
          actor.hp = Math.min(actor.maxHp, actor.hp + selfHeal);
          emitText(actor.x, actor.y - 18, `+${selfHeal} HP`, '#38bdf8', 1.05);
          aliveEnemies.forEach((en) => {
            const { damage } = calculateDamage({
              rawAtk: actor.atk * 1.8 * skillMult,
              targetDef: en.defStat,
              critChance: actor.critChance,
              isCritRoll: Math.random(),
            });
            en.hp -= damage;
            en.stunTimer = Math.max(en.stunTimer, 2.2);
            en.flashTimer = 0.08;
            emitVfx('ring', en.x, en.y, 48, '#38bdf8');
            emitText(en.x, en.y - 14, `CHOÁNG! -${damage}`, '#7dd3fc', 1.05);
          });
          break;
        }
        case 'meteor_aoe': {
          audioEngine.playSfx('skill');
          sim.hitstop = 0.06;
          sim.trauma = 0.65;
          aliveEnemies.forEach((en) => {
            const { damage, isCrit } = calculateDamage({
              rawAtk: actor.atk * 3.1 * skillMult,
              targetDef: en.defStat * (1 - en.armorBreakPct),
              critChance: actor.critChance + sim.mods.critPct,
              isCritRoll: Math.random(),
            });
            en.hp -= damage;
            en.flashTimer = 0.1;
            emitVfx('meteor', en.x, en.y, 65, '#ef4444');
            emitParticles(en.x, en.y, 14, '#f97316', 150, 120);
            emitText(en.x, en.y - 18, `-${damage}${isCrit ? '!' : ''}`, '#fca5a5', 1.3);
          });
          break;
        }
        case 'crit_dash': {
          audioEngine.playSfx('crit');
          sim.hitstop = 0.05;
          actor.critBuffPct = 0.4;
          actor.atkBuffTimer = Math.max(actor.atkBuffTimer, 5);
          const target = [...aliveEnemies].sort((a, b) => b.hp - a.hp)[0];
          if (target) {
            const { damage } = calculateDamage({
              rawAtk: actor.atk * 3.4 * skillMult,
              targetDef: target.defStat * (1 - target.armorBreakPct),
              critChance: 1,
              isCritRoll: 0,
            });
            target.hp -= damage;
            target.flashTimer = 0.1;
            emitVfx('slash', target.x, target.y, 56, '#38bdf8');
            emitParticles(target.x, target.y, 16, '#e2e8f0', 160, 80);
            emitText(target.x, target.y - 20, `CHÍ MẠNG -${damage}!`, '#38bdf8', 1.3);
          }
          break;
        }
        case 'cdr_forge': {
          audioEngine.playSfx('buff');
          aliveAllies.forEach((ally) => {
            if (ally.slotIdx !== actor.slotIdx) {
              ally.cooldownRemaining = Math.max(0, ally.cooldownRemaining * 0.55);
            }
            ally.atkBuffTimer = Math.max(ally.atkBuffTimer, 5);
            ally.atkBuffPct = Math.max(ally.atkBuffPct, 0.25 * skillMult);
            emitVfx('ring', ally.x, ally.y, 42, '#f59e0b');
            emitText(ally.x, ally.y - 16, 'Giảm Hồi Chiêu!', '#fbbf24', 1);
          });
          break;
        }
        case 'citrus_miracle': {
          audioEngine.playSfx('heal');
          sim.hitstop = 0.05;
          aliveAllies.forEach((ally) => {
            const healAmt = Math.round(ally.maxHp * 0.26 * skillMult);
            const shieldAmt = Math.round(ally.maxHp * 0.22 * skillMult);
            ally.hp = Math.min(ally.maxHp, ally.hp + healAmt);
            ally.shield += shieldAmt;
            ally.atkBuffTimer = Math.max(ally.atkBuffTimer, 6);
            ally.atkBuffPct = Math.max(ally.atkBuffPct, 0.35 * skillMult);
            emitParticles(ally.x, ally.y, 12, '#fde047', 90, -20);
            emitVfx('ring', ally.x, ally.y, 48, '#fbbf24');
            emitText(ally.x, ally.y - 16, `+${healAmt} HP`, '#86efac', 1.1);
          });
          aliveEnemies.forEach((en) => {
            en.slowTimer = Math.max(en.slowTimer, 4.5);
            en.slowPct = Math.max(en.slowPct, 0.35);
            emitText(en.x, en.y - 14, 'Làm chậm!', '#fde047', 0.95);
          });
          break;
        }
        case 'koi_wave': {
          audioEngine.playSfx('heal');
          sim.hitstop = 0.04;
          aliveAllies.forEach((ally) => {
            const healAmt = Math.round(ally.maxHp * 0.22 * skillMult);
            ally.hp = Math.min(ally.maxHp, ally.hp + healAmt);
            ally.atkBuffTimer = Math.max(ally.atkBuffTimer, 5);
            ally.spdBuffPct = Math.max(ally.spdBuffPct, 0.25 * skillMult);
            emitParticles(ally.x, ally.y, 10, '#38bdf8', 85, -35);
            emitVfx('ring', ally.x, ally.y, 44, '#38bdf8');
            emitText(ally.x, ally.y - 16, `+${healAmt} HP & Tốc!`, '#7dd3fc', 1.05);
          });
          aliveEnemies.forEach((en) => {
            const { damage } = calculateDamage({
              rawAtk: actor.atk * 1.4 * skillMult,
              targetDef: en.defStat * (1 - en.armorBreakPct),
              critChance: actor.critChance + sim.mods.critPct,
              isCritRoll: Math.random(),
            });
            en.hp -= damage;
            en.flashTimer = 0.08;
            emitParticles(en.x, en.y, 8, '#fb923c', 110, 90);
            emitText(en.x, en.y - 14, `-${damage}`, '#fbbf24', 1);
          });
          break;
        }
        case 'puffer_thorns': {
          audioEngine.playSfx('buff');
          sim.hitstop = 0.04;
          const maxRight = typeof window !== 'undefined' ? window.innerWidth - 70 : 1150;
          aliveAllies.forEach((ally) => {
            const shieldAmt = Math.round(ally.maxHp * 0.3 * skillMult);
            ally.shield += shieldAmt;
            emitVfx('ring', ally.x, ally.y, 46, '#fde047');
            emitText(ally.x, ally.y - 16, `+${shieldAmt} Khiên Gai`, '#fde047', 1);
          });
          aliveEnemies.forEach((en) => {
            const { damage } = calculateDamage({
              rawAtk: actor.atk * 1.75 * skillMult,
              targetDef: en.defStat * (1 - en.armorBreakPct),
              critChance: actor.critChance,
              isCritRoll: Math.random(),
            });
            en.hp -= damage;
            en.x = Math.min(maxRight, en.x + 58);
            en.slowTimer = Math.max(en.slowTimer, 2.5);
            en.slowPct = Math.max(en.slowPct, 0.25);
            en.flashTimer = 0.08;
            emitParticles(en.x, en.y, 9, '#facc15', 130, 120);
            emitText(en.x, en.y - 16, `ĐẨY LÙI -${damage}`, '#fef08a', 1.05);
          });
          break;
        }
        case 'octopus_ink': {
          audioEngine.playSfx('debuff');
          aliveEnemies.forEach((en) => {
            const { damage } = calculateDamage({
              rawAtk: actor.atk * 1.9 * skillMult,
              targetDef: en.defStat * (1 - en.armorBreakPct),
              critChance: actor.critChance + sim.mods.critPct,
              isCritRoll: Math.random(),
            });
            en.hp -= damage;
            en.debuffTimer = 5.5;
            en.armorBreakPct = Math.max(en.armorBreakPct, 0.4);
            en.slowTimer = Math.max(en.slowTimer, 5.5);
            en.slowPct = Math.max(en.slowPct, 0.35);
            en.flashTimer = 0.08;
            emitVfx('ring', en.x, en.y, 44, '#c084fc');
            emitParticles(en.x, en.y, 12, '#7e22ce', 95, 70);
            emitText(en.x, en.y - 16, `MỰC TÍM -${damage}`, '#d8b4fe', 1.05);
          });
          break;
        }
        case 'crab_crush': {
          audioEngine.playSfx('crit');
          sim.hitstop = 0.05;
          const mainTarget = [...aliveEnemies].sort((a, b) => b.hp - a.hp)[0];
          if (mainTarget) {
            const { damage } = calculateDamage({
              rawAtk: actor.atk * 3.3 * skillMult,
              targetDef: mainTarget.defStat * 0.3,
              critChance: 1,
              isCritRoll: 0,
            });
            mainTarget.hp -= damage;
            mainTarget.flashTimer = 0.1;
            emitVfx('slash', mainTarget.x, mainTarget.y, 58, '#fbbf24');
            emitParticles(mainTarget.x, mainTarget.y, 16, '#f43f5e', 150, 110);
            emitText(mainTarget.x, mainTarget.y - 22, `KẸP NÁT -${damage}!`, '#fde047', 1.3);
          }
          aliveEnemies.forEach((en) => {
            if (mainTarget && en.uid === mainTarget.uid) return;
            const { damage } = calculateDamage({
              rawAtk: actor.atk * 1.4 * skillMult,
              targetDef: en.defStat * (1 - en.armorBreakPct),
              critChance: actor.critChance,
              isCritRoll: Math.random(),
            });
            en.hp -= damage;
            en.flashTimer = 0.08;
            emitText(en.x, en.y - 14, `-${damage}`, '#fb7185', 1);
          });
          break;
        }
        case 'penguin_blizzard': {
          audioEngine.playSfx('debuff');
          sim.hitstop = 0.04;
          aliveEnemies.forEach((en) => {
            const { damage, isCrit } = calculateDamage({
              rawAtk: actor.atk * 1.8 * skillMult,
              targetDef: en.defStat * (1 - en.armorBreakPct),
              critChance: actor.critChance + sim.mods.critPct,
              isCritRoll: Math.random(),
            });
            en.hp -= damage;
            en.slowTimer = Math.max(en.slowTimer, 3.2);
            en.slowPct = Math.max(en.slowPct, 0.45);
            en.stunTimer = Math.max(en.stunTimer, en.behavior === 'boss' ? 1.0 : 1.6);
            en.flashTimer = 0.08;
            emitVfx('ring', en.x, en.y, 44, '#38bdf8');
            emitParticles(en.x, en.y, 10, '#e0f2fe', 95, 60);
            emitText(en.x, en.y - 16, `ĐÓNG BĂNG -${damage}${isCrit ? '!' : ''}`, '#bae6fd', 1.05);
          });
          break;
        }
        case 'maneki_fortune': {
          audioEngine.playSfx('coin');
          sim.battleGold += 6;
          emitVfx('coin', actor.x, actor.y - 14, 48, '#fbbf24');
          emitText(actor.x, actor.y - 36, '+6 Vàng May Mắn!', '#fbbf24', 1.15);
          aliveAllies.forEach((ally) => {
            ally.atkBuffTimer = Math.max(ally.atkBuffTimer, 6);
            ally.atkBuffPct = Math.max(ally.atkBuffPct, 0.35 * skillMult);
            ally.critBuffPct = Math.max(ally.critBuffPct, 0.25);
            emitParticles(ally.x, ally.y, 10, '#fbbf24', 90, -35);
            emitVfx('coin', ally.x, ally.y, 38, '#fbbf24');
          });
          break;
        }
        case 'panda_taiji': {
          audioEngine.playSfx('crit');
          sim.hitstop = 0.05;
          aliveAllies.forEach((ally) => {
            const shieldAmt = Math.round(ally.maxHp * 0.28 * skillMult);
            ally.shield += shieldAmt;
            emitVfx('nova', ally.x, ally.y, 44, '#e2e8f0');
            emitText(ally.x, ally.y - 16, `+${shieldAmt} Khiên`, '#f8fafc', 1);
          });
          aliveEnemies.forEach((en) => {
            const { damage } = calculateDamage({
              rawAtk: actor.atk * 2.2 * skillMult,
              targetDef: en.defStat * (1 - en.armorBreakPct),
              critChance: actor.critChance,
              isCritRoll: Math.random(),
            });
            en.hp -= damage;
            en.stunTimer = Math.max(en.stunTimer, 2.4);
            en.flashTimer = 0.09;
            emitVfx('slash', en.x, en.y, 48, '#f8fafc');
            emitParticles(en.x, en.y, 12, '#f8fafc', 120, 90);
            emitText(en.x, en.y - 16, `THÁI CỰC -${damage}`, '#e2e8f0', 1.1);
          });
          break;
        }
        case 'kitsune_nineflame': {
          audioEngine.playSfx('skill');
          sim.hitstop = 0.05;
          sim.trauma = Math.min(1, sim.trauma + 0.45);
          const selfHeal = Math.round(actor.maxHp * 0.25 * skillMult);
          actor.hp = Math.min(actor.maxHp, actor.hp + selfHeal);
          emitVfx('nova', actor.x, actor.y, 58, '#fb7185');
          emitText(actor.x, actor.y - 18, `+${selfHeal} HP`, '#fb7185', 1.05);
          aliveEnemies.forEach((en) => {
            const { damage, isCrit } = calculateDamage({
              rawAtk: actor.atk * 3.6 * skillMult,
              targetDef: en.defStat * 0.6 * (1 - en.armorBreakPct),
              critChance: actor.critChance + sim.mods.critPct,
              isCritRoll: Math.random(),
            });
            en.hp -= damage;
            en.poisonTimer = Math.max(en.poisonTimer, 5);
            en.poisonDps = Math.max(en.poisonDps, Math.round(actor.atk * 0.8 * skillMult));
            en.flashTimer = 0.1;
            emitVfx('nova', en.x, en.y, 58, '#fb7185');
            emitParticles(en.x, en.y, 16, '#f43f5e', 150, 100);
            emitText(en.x, en.y - 18, `CỬU VĨ -${damage}${isCrit ? '!' : ''}`, '#fda4af', 1.25);
          });
          break;
        }
        case 'celestial_starfall': {
          audioEngine.playSfx('skill');
          sim.hitstop = 0.06;
          sim.trauma = 0.75;
          aliveAllies.forEach((ally) => {
            const healAmt = Math.round(ally.maxHp * 0.28 * skillMult);
            const shieldAmt = Math.round(ally.maxHp * 0.25 * skillMult);
            ally.hp = Math.min(ally.maxHp, ally.hp + healAmt);
            ally.shield += shieldAmt;
            emitVfx('star', ally.x, ally.y, 50, '#2dd4bf');
            emitText(ally.x, ally.y - 18, `+${healAmt} HP`, '#5eead4', 1.1);
          });
          aliveEnemies.forEach((en) => {
            const { damage } = calculateDamage({
              rawAtk: actor.atk * 4.2 * skillMult,
              targetDef: en.defStat * 0.5,
              critChance: 1,
              isCritRoll: 0,
            });
            en.hp -= damage;
            en.stunTimer = Math.max(en.stunTimer, 2.5);
            en.flashTimer = 0.12;
            emitVfx('beam', en.x, en.y, 68, '#2dd4bf');
            emitVfx('star', en.x, en.y, 72, '#fde047');
            emitParticles(en.x, en.y, 20, '#fde047', 170, 95);
            emitText(en.x, en.y - 22, `TINH TÚ -${damage}!`, '#5eead4', 1.35);
          });
          break;
        }
        case 'chiikawa_song': {
          audioEngine.playSfx('heal');
          sim.hitstop = 0.04;
          aliveAllies.forEach((ally) => {
            const healAmt = Math.round(ally.maxHp * 0.3 * skillMult);
            const shieldAmt = Math.round(ally.maxHp * 0.25 * skillMult);
            ally.hp = Math.min(ally.maxHp, ally.hp + healAmt);
            ally.shield += shieldAmt;
            ally.atkBuffTimer = Math.max(ally.atkBuffTimer, 6);
            ally.atkBuffPct = Math.max(ally.atkBuffPct, 0.3 * skillMult);
            ally.defBuffPct = Math.max(ally.defBuffPct, 0.3);
            emitParticles(ally.x, ally.y, 14, '#f9a8d4', 90, -35);
            emitVfx('petal', ally.x, ally.y, 48, '#f9a8d4');
            emitText(ally.x, ally.y - 18, `♪ +${healAmt} HP`, '#fbcfe8', 1.1);
          });
          break;
        }
        case 'hachiware_spear': {
          audioEngine.playSfx('crit');
          sim.hitstop = 0.05;
          aliveAllies.forEach((ally) => {
            const shieldAmt = Math.round(ally.maxHp * 0.26 * skillMult);
            ally.shield += shieldAmt;
            emitVfx('ring', ally.x, ally.y, 44, '#38bdf8');
            emitText(ally.x, ally.y - 16, `+${shieldAmt} Khiên`, '#7dd3fc', 1);
          });
          aliveEnemies.forEach((en) => {
            const { damage, isCrit } = calculateDamage({
              rawAtk: actor.atk * 2.9 * skillMult,
              targetDef: en.defStat * (1 - en.armorBreakPct),
              critChance: actor.critChance + sim.mods.critPct,
              isCritRoll: Math.random(),
            });
            en.hp -= damage;
            en.stunTimer = Math.max(en.stunTimer, 2.3);
            en.flashTimer = 0.1;
            emitVfx('beam', en.x, en.y, 46, '#38bdf8');
            emitVfx('slash', en.x, en.y, 50, '#bae6fd');
            emitParticles(en.x, en.y, 14, '#bae6fd', 130, 100);
            emitText(en.x, en.y - 18, `SASUMATA -${damage}${isCrit ? '!' : ''}`, '#7dd3fc', 1.2);
          });
          break;
        }
        case 'usagi_chaos': {
          audioEngine.playSfx('skill');
          sim.hitstop = 0.06;
          sim.trauma = 0.62;
          aliveAllies.forEach((ally) => {
            ally.atkBuffTimer = Math.max(ally.atkBuffTimer, 5);
            ally.spdBuffPct = Math.max(ally.spdBuffPct, 0.45 * skillMult);
            ally.critBuffPct = Math.max(ally.critBuffPct, 0.25);
            emitVfx('star', ally.x, ally.y, 42, '#fde047');
          });
          aliveEnemies.forEach((en) => {
            const { damage, isCrit } = calculateDamage({
              rawAtk: actor.atk * 3.9 * skillMult,
              targetDef: en.defStat * (1 - en.armorBreakPct),
              critChance: actor.critChance + sim.mods.critPct + 0.15,
              isCritRoll: Math.random(),
            });
            en.hp -= damage;
            en.slowTimer = Math.max(en.slowTimer, 4);
            en.slowPct = Math.max(en.slowPct, 0.4);
            en.flashTimer = 0.1;
            emitVfx('nova', en.x, en.y, 62, '#fde047');
            emitParticles(en.x, en.y, 18, '#fef08a', 170, 115);
            emitText(en.x, en.y - 20, `YAHA! -${damage}${isCrit ? '!' : ''}`, '#fde047', 1.3);
          });
          break;
        }
      }

      syncHudNow();
    },
    [syncHudNow]
  );

  // Commander Tactical Support Spells: [Q] Cổ Vũ & [E] Sao Băng Chi Viện
  const triggerTacticalSpell = useCallback(
    (kind: 'rally' | 'meteor') => {
      const sim = simRef.current;
      if (!sim || sim.phase !== 'fighting') return;
      const aliveAllies = sim.allies.filter((a) => a.alive);
      const aliveEnemies = sim.enemies.filter((e) => e.alive);

      if (kind === 'rally') {
        if (sim.rallyCd > 0) return;
        sim.rallyCd = 14;
        audioEngine.playSfx('heal');
        sim.trauma = Math.min(1, sim.trauma + 0.18);
        aliveAllies.forEach((ally) => {
          const healAmt = Math.round(ally.maxHp * 0.22);
          ally.hp = Math.min(ally.maxHp, ally.hp + healAmt);
          ally.atkBuffTimer = Math.max(ally.atkBuffTimer, 5);
          ally.atkBuffPct = Math.max(ally.atkBuffPct, 0.25);
          ally.spdBuffPct = Math.max(ally.spdBuffPct, 0.25);
          emitVfx('petal', ally.x, ally.y, 46, '#4ade80');
          emitParticles(ally.x, ally.y, 10, '#fde047', 85, -30);
          emitText(ally.x, ally.y - 22, `CỔ VŨ +${healAmt} HP`, '#86efac', 1.05);
        });
      } else {
        if (sim.meteorCd > 0) return;
        sim.meteorCd = 18;
        audioEngine.playSfx('skill');
        sim.hitstop = 0.05;
        sim.trauma = Math.min(1, sim.trauma + 0.55);
        const leadAtk = aliveAllies.reduce((mx, a) => Math.max(mx, a.atk), 26);
        aliveEnemies.forEach((en) => {
          const { damage, isCrit } = calculateDamage({
            rawAtk: 95 + leadAtk * 2.6,
            targetDef: en.defStat * 0.65,
            critChance: 0.25,
            isCritRoll: Math.random(),
          });
          en.hp -= damage;
          en.slowTimer = Math.max(en.slowTimer, 3.5);
          en.slowPct = Math.max(en.slowPct, 0.35);
          en.flashTimer = 0.1;
          emitVfx('beam', en.x, en.y, 60, '#f97316');
          emitVfx('star', en.x, en.y, 58, '#fde047');
          emitParticles(en.x, en.y, 14, '#fb923c', 155, 110);
          emitText(en.x, en.y - 20, `SAO BĂNG -${damage}${isCrit ? '!' : ''}`, '#fde047', 1.25);
        });
      }
      syncHudNow();
    },
    [syncHudNow]
  );

  // Initialize battle when stage or mode changes
  useEffect(() => {
    initBattle();
    audioEngine.playTheme(mode === 'endless' ? ENDLESS_BIOMES[0] : stage.biome);
    return () => {
      // Stop biome music when leaving arena
    };
  }, [initBattle, mode, stage.biome]);

  // Keyboard shortcuts: 1-5 for pet skills, Q/E for commander tactical spells, P/Escape for pause, M for mute
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const sim = simRef.current;
      if (!sim) return;
      if (e.key >= '1' && e.key <= '5') {
        triggerSkill(Number(e.key) - 1);
      } else if (e.key === 'q' || e.key === 'Q') {
        triggerTacticalSpell('rally');
      } else if (e.key === 'e' || e.key === 'E') {
        triggerTacticalSpell('meteor');
      } else if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') {
        if (sim.phase === 'fighting') {
          sim.phase = 'paused';
          syncBodyState('paused');
          syncHudNow();
        } else if (sim.phase === 'paused') {
          sim.phase = 'fighting';
          syncBodyState('fighting');
          syncHudNow();
        }
      } else if (e.key === 'm' || e.key === 'M') {
        onToggleMute();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onToggleMute, syncHudNow, triggerSkill, triggerTacticalSpell]);

  // Main 60fps Canvas Simulation & Render Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTs = performance.now();
    let hudTimer = 0;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const frameLoop = (now: number) => {
      const rawDt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;

      const sim = simRef.current;
      if (!sim) {
        rafId = requestAnimationFrame(frameLoop);
        return;
      }

      const w = canvas.width;
      const h = canvas.height;
      const speed = speedMultRef.current;

      // Real-time visual shake & hitstop decay
      sim.trauma = Math.max(0, sim.trauma - rawDt * 2.4);
      if (sim.hitstop > 0) {
        sim.hitstop = Math.max(0, sim.hitstop - rawDt);
      }

      // Simulation step only when fighting & not in hitstop
      if (sim.phase === 'fighting' && sim.hitstop <= 0) {
        const dt = rawDt * speed;
        sim.time += dt;
        sim.elapsedSec += dt;
        sim.rallyCd = Math.max(0, sim.rallyCd - dt);
        sim.meteorCd = Math.max(0, sim.meteorCd - dt);

        const aliveAllies = sim.allies.filter((a) => a.alive);
        const aliveEnemies = sim.enemies.filter((e) => e.alive);

        // Update allies
        for (const a of sim.allies) {
          if (!a.alive) {
            if (a.koTimer > 0) a.koTimer = Math.max(0, a.koTimer - dt);
            continue;
          }
          a.cooldownRemaining = Math.max(0, a.cooldownRemaining - dt);
          a.flashTimer = Math.max(0, a.flashTimer - rawDt);
          a.lungeTimer = Math.max(0, a.lungeTimer - dt);
          a.invulnTimer = Math.max(0, a.invulnTimer - dt);
          if (a.atkBuffTimer > 0) {
            a.atkBuffTimer = Math.max(0, a.atkBuffTimer - dt);
            if (a.atkBuffTimer === 0) {
              a.atkBuffPct = 0;
              a.spdBuffPct = 0;
              a.defBuffPct = 0;
              a.critBuffPct = 0;
            }
          }

          if (aliveEnemies.length === 0) continue;

          // Pick closest enemy
          let target = aliveEnemies[0];
          let minDist = Math.hypot(target.x - a.x, target.y - a.y);
          for (let i = 1; i < aliveEnemies.length; i++) {
            const d = Math.hypot(aliveEnemies[i].x - a.x, aliveEnemies[i].y - a.y);
            if (d < minDist) {
              minDist = d;
              target = aliveEnemies[i];
            }
          }

          if (minDist > a.range) {
            const nx = (target.x - a.x) / minDist;
            const ny = (target.y - a.y) / minDist;
            a.x += nx * a.moveSpeed * dt;
            a.y += ny * a.moveSpeed * dt;
          } else {
            a.attackTimer -= dt;
            if (a.attackTimer <= 0) {
              const effSpd = a.attackSpeed * (1 + sim.mods.spdPct + sim.synergy.spdPct + a.spdBuffPct);
              a.attackTimer = 1 / Math.max(0.3, effSpd);
              a.lungeTimer = 0.14;

              const effAtk = a.atk * (1 + sim.mods.atkPct + a.atkBuffPct);
              const effCrit = a.critChance + sim.mods.critPct + a.critBuffPct;
              const isBossOrBruiser = target.behavior === 'boss' || target.behavior === 'bruiser';
              const bossMult = isBossOrBruiser ? 1 + sim.mods.bossSlayerPct : 1;

              const { damage, isCrit } = calculateDamage({
                rawAtk: effAtk,
                targetDef: target.defStat * (1 - target.armorBreakPct),
                critChance: effCrit,
                isCritRoll: Math.random(),
                bossMultiplier: bossMult,
              });

              if (a.range > 120) {
                const proj = sim.projectiles.find((p) => !p.active);
                if (proj) {
                  const ang = Math.atan2(target.y - a.y, target.x - a.x);
                  const id = a.def.id;
                  proj.kind =
                    id === 'bunny' || id === 'duck'
                      ? 'arrow'
                      : id === 'penguin' || id === 'koi' || id === 'octopus'
                        ? 'frost'
                        : id === 'fox' || id === 'kitsune' || id === 'cat'
                          ? 'fire'
                          : id === 'usagi' || id === 'chiikawa' || id === 'celestial_dragon'
                            ? 'star'
                            : 'orb';
                  proj.active = true;
                  proj.fromAlly = true;
                  proj.x = a.x + 14;
                  proj.y = a.y - 6;
                  proj.vx = Math.cos(ang) * 455;
                  proj.vy = Math.sin(ang) * 455;
                  proj.targetUid = target.uid;
                  proj.damage = damage;
                  proj.isCrit = isCrit;
                  proj.color = a.def.accentColor;
                  proj.size = isCrit ? 9 : 7;
                  proj.life = 1.4;
                }
              } else {
                emitVfx('slash', target.x, target.y - 4, 24, a.def.accentColor);
                applyHitToEnemy(sim, a, target, damage, isCrit);
              }
            }
          }
        }

        // Update enemies
        for (const e of sim.enemies) {
          if (!e.alive) {
            if (e.koTimer > 0) e.koTimer = Math.max(0, e.koTimer - dt);
            continue;
          }
          e.flashTimer = Math.max(0, e.flashTimer - rawDt);
          e.lungeTimer = Math.max(0, e.lungeTimer - dt);
          e.slowTimer = Math.max(0, e.slowTimer - dt);
          if (e.slowTimer === 0) e.slowPct = 0;
          e.debuffTimer = Math.max(0, e.debuffTimer - dt);
          if (e.debuffTimer === 0) e.armorBreakPct = 0;

          if (e.poisonTimer > 0) {
            e.poisonTimer = Math.max(0, e.poisonTimer - dt);
            e.hp -= e.poisonDps * dt;
            if (Math.random() < 0.12) {
              emitParticles(e.x, e.y - 12, 1, '#a855f7', 24, -20);
            }
          }

          if (e.hp <= 0 && e.alive) {
            handleEnemyDefeated(sim, e);
            continue;
          }

          // Boss Enrage below 50% HP
          if (e.behavior === 'boss' && !e.enraged && e.hp <= e.maxHp * 0.5) {
            e.enraged = true;
            e.atk = Math.round(e.atk * 1.35);
            e.attackSpeed = Number((e.attackSpeed * 1.25).toFixed(2));
            sim.trauma = Math.min(1, sim.trauma + 0.5);
            emitVfx('ring', e.x, e.y, 88, '#ef4444');
            emitParticles(e.x, e.y, 18, '#ef4444', 140, 80);
            emitText(e.x, e.y - 52, 'CUỒNG NỘ!', '#ef4444', 1.45);
          }

          if (e.stunTimer > 0) {
            // Bosses resist 50% stun duration
            const stunDecay = e.behavior === 'boss' ? dt * 2 : dt;
            e.stunTimer = Math.max(0, e.stunTimer - stunDecay);
            continue;
          }

          if (aliveAllies.length === 0) continue;

          // Boss telegraphed slam handling
          if (e.telegraphTimer > 0) {
            e.telegraphTimer -= dt;
            if (e.telegraphTimer <= 0) {
              // Boss AoE slam lands (wide 125px radius)
              audioEngine.playSfx('crit');
              sim.trauma = Math.min(1, sim.trauma + 0.5);
              emitVfx('ring', e.telegraphTargetX, e.telegraphTargetY, 125, '#f43f5e');
              emitParticles(e.telegraphTargetX, e.telegraphTargetY, 20, '#f43f5e', 140, 120);
              for (const ally of aliveAllies) {
                if (Math.hypot(ally.x - e.telegraphTargetX, ally.y - e.telegraphTargetY) <= 125) {
                  const { damage } = calculateDamage({
                    rawAtk: e.atk * (e.enraged ? 1.95 : 1.6),
                    targetDef: (ally.defStat + sim.mods.defFlat) * (1 + ally.defBuffPct),
                    critChance: 0,
                    isCritRoll: 1,
                  });
                  applyDamageToAlly(sim, ally, damage, e);
                }
              }
            }
            continue;
          }

          // Pick closest ally (prefer tanks slightly if close)
          let target = aliveAllies[0];
          let minDist = Math.hypot(target.x - e.x, target.y - e.y);
          for (let i = 1; i < aliveAllies.length; i++) {
            const cand = aliveAllies[i];
            const d = Math.hypot(cand.x - e.x, cand.y - e.y) - (cand.def.role === 'tank' ? 18 : 0);
            if (d < minDist) {
              minDist = d;
              target = cand;
            }
          }

          const actualDist = Math.hypot(target.x - e.x, target.y - e.y);
          const slowFactor = 1 - e.slowPct;

          if (actualDist > e.range) {
            const nx = (target.x - e.x) / actualDist;
            const ny = (target.y - e.y) / actualDist;
            e.x += nx * e.moveSpeed * slowFactor * dt;
            e.y += ny * e.moveSpeed * slowFactor * dt;
          } else {
            e.attackTimer -= dt * slowFactor;
            if (e.attackTimer <= 0) {
              e.attackTimer = 1 / Math.max(0.3, e.attackSpeed);
              e.lungeTimer = 0.16;

              if (e.behavior === 'boss' && Math.random() < (e.enraged ? 0.5 : 0.4)) {
                // Start telegraphed boss AoE slam
                e.telegraphTimer = e.telegraphMax;
                e.telegraphTargetX = target.x;
                e.telegraphTargetY = target.y;
                emitText(e.x, e.y - 44, e.enraged ? 'ĐÒN CUỒNG NỘ!' : 'CẨN THẬN!', '#f43f5e', 1.2);
              } else if (e.behavior === 'boss') {
                // Boss 3-orb dark barrage spread
                const baseAng = Math.atan2(target.y - e.y, target.x - e.x);
                for (const offset of [-0.21, 0, 0.21]) {
                  const proj = sim.projectiles.find((p) => !p.active);
                  if (!proj) break;
                  const ang = baseAng + offset;
                  proj.active = true;
                  proj.fromAlly = false;
                  proj.kind = 'orb';
                  proj.x = e.x - 16;
                  proj.y = e.y - 8;
                  proj.vx = Math.cos(ang) * 345;
                  proj.vy = Math.sin(ang) * 345;
                  proj.targetUid = target.slotIdx;
                  proj.damage = Math.round(
                    e.atk * (e.id === 'slime_king' || e.id === 'mushroom_king' ? 0.65 : 0.85)
                  );
                  proj.isCrit = false;
                  proj.color = e.enraged ? '#ef4444' : e.accentColor;
                  proj.size = 9;
                  proj.life = 1.6;
                }
              } else if (e.range > 120) {
                const proj = sim.projectiles.find((p) => !p.active);
                if (proj) {
                  const ang = Math.atan2(target.y - e.y, target.x - e.x);
                  proj.active = true;
                  proj.fromAlly = false;
                  proj.kind = 'orb';
                  proj.x = e.x - 14;
                  proj.y = e.y - 6;
                  proj.vx = Math.cos(ang) * 340;
                  proj.vy = Math.sin(ang) * 340;
                  proj.targetUid = target.slotIdx;
                  proj.damage = e.atk;
                  proj.isCrit = false;
                  proj.color = e.accentColor;
                  proj.size = 7;
                  proj.life = 1.5;
                }
              } else {
                const { damage } = calculateDamage({
                  rawAtk: e.atk,
                  targetDef: (target.defStat + sim.mods.defFlat) * (1 + target.defBuffPct),
                  critChance: 0.05,
                  isCritRoll: Math.random(),
                });
                applyDamageToAlly(sim, target, damage, e);
              }
            }
          }
        }

        // Update projectiles
        for (const p of sim.projectiles) {
          if (!p.active) continue;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.life -= dt;
          if (p.life <= 0) {
            p.active = false;
            continue;
          }

          if (p.fromAlly) {
            const hit = sim.enemies.find((e) => e.alive && Math.hypot(e.x - p.x, e.y - p.y) < 28 * e.sizeScale);
            if (hit) {
              p.active = false;
              const attacker = sim.allies.find((a) => a.alive) ?? sim.allies[0];
              applyHitToEnemy(sim, attacker, hit, p.damage, p.isCrit);
            }
          } else {
            const hit = sim.allies.find((a) => a.alive && Math.hypot(a.x - p.x, a.y - p.y) < 26);
            if (hit) {
              p.active = false;
              const { damage } = calculateDamage({
                rawAtk: p.damage,
                targetDef: (hit.defStat + sim.mods.defFlat) * (1 + hit.defBuffPct),
                critChance: 0,
                isCritRoll: 1,
              });
              applyDamageToAlly(sim, hit, damage, null);
            }
          }
        }

        // Check wave end / victory / defeat
        const anyAllyAlive = sim.allies.some((a) => a.alive);
        const anyEnemyAlive = sim.enemies.some((e) => e.alive);

        if (!anyAllyAlive) {
          if (mode === 'endless' && !victoryReportedRef.current) {
            victoryReportedRef.current = true;
            const outcome = onEndlessFinish?.({
              floorReached: sim.waveIndex,
              battleGoldCollected: sim.battleGold,
              goldPctBonus: sim.mods.goldPct + sim.synergy.goldPct,
              kills: sim.kills,
              clearTimeSec: Math.round(sim.elapsedSec),
              pickedCardsCount: sim.pickedCards.length,
            });
            sim.endlessOutcome = outcome
              ? { floorReached: sim.waveIndex, ...outcome }
              : {
                  floorReached: sim.waveIndex,
                  totalGoldEarned: sim.battleGold,
                  isNewRecord: false,
                  bonusSpinEarned: false,
                };
          }
          sim.phase = 'defeat';
          syncBodyState('defeat');
          audioEngine.playSfx('defeat');
          syncHudNow();
        } else if (!anyEnemyAlive) {
          if (mode === 'endless') {
            sim.draftOptions = drawRandomPowerCards(3, progress.unlockedCards);
            sim.phase = 'card_draft';
            audioEngine.playSfx('card_pick');
            syncHudNow();
          } else {
            const isFinalWave = sim.waveIndex >= stage.waves.length - 1;
            if (isFinalWave) {
              if (stage.storyOutro.length > 0 && !victoryReportedRef.current) {
                sim.phase = 'story_outro';
                syncHudNow();
              } else {
                finalizeVictory();
              }
            } else {
              // Offer 3 random unlocked power-up cards!
              sim.draftOptions = drawRandomPowerCards(3, progress.unlockedCards);
              sim.phase = 'card_draft';
              audioEngine.playSfx('card_pick');
              syncHudNow();
            }
          }
        }
      }

      // Tick particles, floating text & ground VFX even during hitstop/modals
      for (const p of sim.particles) {
        if (!p.active) continue;
        p.life += rawDt;
        if (p.life >= p.maxLife) {
          p.active = false;
          continue;
        }
        p.vy += p.gravity * rawDt;
        p.x += p.vx * rawDt;
        p.y += p.vy * rawDt;
      }
      for (const t of sim.texts) {
        if (!t.active) continue;
        t.life += rawDt;
        if (t.life >= t.maxLife) {
          t.active = false;
          continue;
        }
        t.y += t.vy * rawDt;
      }
      for (const v of sim.vfx) {
        if (!v.active) continue;
        v.life += rawDt;
        if (v.life >= v.maxLife) {
          v.active = false;
        }
      }

      // RENDER SCENE
      drawBiomeScene(ctx, sim, sim.currentBiome, w, h, now / 1000);

      // Throttled HUD sync (~10 Hz) during active combat
      if (sim.phase === 'fighting') {
        hudTimer += rawDt;
        if (hudTimer >= 0.1) {
          hudTimer = 0;
          syncHudNow();
        }
      }

      rafId = requestAnimationFrame(frameLoop);
    };

    const applyHitToEnemy = (
      sim: NonNullable<typeof simRef.current>,
      attacker: AllyActor,
      enemy: EnemyActor,
      damage: number,
      isCrit: boolean
    ) => {
      if (!enemy.alive) return;
      enemy.hp -= damage;
      enemy.flashTimer = 0.06;
      if (isCrit) {
        audioEngine.playSfx('crit');
        sim.hitstop = Math.max(sim.hitstop, 0.03);
        sim.trauma = Math.min(1, sim.trauma + 0.16);
      } else {
        audioEngine.playSfx('hit');
      }

      emitParticles(enemy.x, enemy.y - 8, isCrit ? 9 : 4, enemy.accentColor, 90, 140);
      emitText(
        enemy.x,
        enemy.y - 20,
        `${damage}${isCrit ? '!' : ''}`,
        isCrit ? '#fde047' : '#ffffff',
        isCrit ? 1.25 : 0.95
      );

      // Card triggers: lifesteal, poison, slow, lucky crit gold, chain spark
      if (sim.mods.lifestealPct > 0 && attacker.alive) {
        const heal = Math.max(1, Math.round(damage * sim.mods.lifestealPct));
        attacker.hp = Math.min(attacker.maxHp, attacker.hp + heal);
      }
      if (sim.mods.poisonHit > 0) {
        enemy.poisonTimer = Math.max(enemy.poisonTimer, 3);
        enemy.poisonDps = Math.max(enemy.poisonDps, sim.mods.poisonHit);
      }
      if (sim.mods.slowHit > 0) {
        enemy.slowTimer = Math.max(enemy.slowTimer, 2.5);
        enemy.slowPct = Math.max(enemy.slowPct, sim.mods.slowHit);
      }
      if (isCrit && sim.mods.luckyCritGold > 0) {
        sim.battleGold += sim.mods.luckyCritGold;
        emitText(enemy.x, enemy.y - 36, `+${sim.mods.luckyCritGold}V`, '#fbbf24', 0.95);
      }
      if (sim.mods.chainSparkPct > 0 && Math.random() < 0.35) {
        const nearby = sim.enemies
          .filter((o) => o.alive && o.uid !== enemy.uid)
          .slice(0, 2);
        nearby.forEach((n) => {
          const sparkDmg = Math.max(3, Math.round(attacker.atk * sim.mods.chainSparkPct));
          n.hp -= sparkDmg;
          n.flashTimer = 0.06;
          emitVfx('ring', n.x, n.y, 26, '#fde047');
          emitText(n.x, n.y - 16, `⚡-${sparkDmg}`, '#fef08a', 0.95);
          if (n.hp <= 0 && n.alive) handleEnemyDefeated(sim, n);
        });
      }

      if (enemy.hp <= 0 && enemy.alive) {
        handleEnemyDefeated(sim, enemy);
      }
    };

    const handleEnemyDefeated = (sim: NonNullable<typeof simRef.current>, enemy: EnemyActor) => {
      enemy.alive = false;
      enemy.koTimer = 0.35;
      sim.kills += 1;
      sim.battleGold += enemy.goldDrop;
      audioEngine.playSfx('coin');
      emitParticles(enemy.x, enemy.y, 14, '#fbbf24', 120, 160);
      emitText(enemy.x, enemy.y - 26, `+${enemy.goldDrop} Vàng`, '#fbbf24', 1.05);
    };

    const applyDamageToAlly = (
      sim: NonNullable<typeof simRef.current>,
      ally: AllyActor,
      damage: number,
      attacker: EnemyActor | null
    ) => {
      if (!ally.alive || ally.invulnTimer > 0) return;

      let rem = damage;
      if (ally.shield > 0) {
        const absorbed = Math.min(ally.shield, rem);
        ally.shield -= absorbed;
        rem -= absorbed;
      }

      if (rem > 0) {
        ally.hp -= rem;
        ally.flashTimer = 0.06;
        emitParticles(ally.x, ally.y - 6, 4, '#f87171', 70, 120);
        emitText(ally.x, ally.y - 18, `-${rem}`, '#fca5a5', 0.9);
      } else {
        emitText(ally.x, ally.y - 18, 'CHẮN!', '#fde047', 0.9);
      }

      // Thorns card reflection
      if (attacker && attacker.alive && sim.mods.thornsPct > 0) {
        const refl = Math.max(2, Math.round(damage * sim.mods.thornsPct));
        attacker.hp -= refl;
        emitText(attacker.x, attacker.y - 14, `-${refl}`, '#4ade80', 0.85);
        if (attacker.hp <= 0 && attacker.alive) handleEnemyDefeated(sim, attacker);
      }

      if (ally.hp <= 0) {
        if (sim.revivesUsed < sim.mods.reviveCharges) {
          sim.revivesUsed += 1;
          ally.hp = Math.round(ally.maxHp * 0.6);
          ally.invulnTimer = 3;
          audioEngine.playSfx('heal');
          emitVfx('ring', ally.x, ally.y, 55, '#fb923c');
          emitText(ally.x, ally.y - 28, 'HỒI SINH!', '#fde047', 1.25);
        } else {
          ally.hp = 0;
          ally.alive = false;
          ally.koTimer = 0.4;
        }
      }
    };

    const finalizeVictory = () => {
      const sim = simRef.current;
      if (!sim || victoryReportedRef.current) return;
      victoryReportedRef.current = true;
      sim.phase = 'victory';
      syncBodyState('victory');
      audioEngine.playSfx('victory');
      const outcome = onStageVictory({
        stageId: stage.id,
        battleGoldCollected: sim.battleGold,
        goldPctBonus: sim.mods.goldPct + sim.synergy.goldPct,
        kills: sim.kills,
        clearTimeSec: Math.round(sim.elapsedSec),
        pickedCardsCount: sim.pickedCards.length,
      });
      sim.victoryOutcome = outcome;
      syncHudNow();
    };

    rafId = requestAnimationFrame(frameLoop);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [mode, onEndlessFinish, onStageVictory, progress.unlockedCards, stage.id, stage.storyOutro.length, stage.waves.length, syncHudNow]);

  const drawBiomeScene = (
    ctx: CanvasRenderingContext2D,
    sim: NonNullable<typeof simRef.current>,
    biome: BiomeTheme,
    w: number,
    h: number,
    realTime: number
  ) => {
    const pal = BIOME_SCENE[biome] ?? BIOME_SCENE.meadow;
    ctx.imageSmoothingEnabled = false;

    ctx.save();
    // Apply trauma shake
    if (sim.trauma > 0.01) {
      const shake = sim.trauma * sim.trauma * 14;
      ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    }

    // 1. Sky bands
    const skyH = Math.round(h * 0.44);
    ctx.fillStyle = pal.skyTop;
    ctx.fillRect(0, 0, w, Math.round(skyH * 0.36));
    ctx.fillStyle = pal.skyMid;
    ctx.fillRect(0, Math.round(skyH * 0.35), w, Math.round(skyH * 0.35));
    ctx.fillStyle = pal.skyLow;
    ctx.fillRect(0, Math.round(skyH * 0.68), w, Math.round(skyH * 0.35));

    // Biome-specific backdrop props
    if (biome === 'meadow' || biome === 'snow') {
      // Sun or icy moon
      const sunX = Math.round(w * 0.76);
      const sunY = Math.round(skyH * 0.42);
      ctx.fillStyle = biome === 'snow' ? 'rgba(186,230,253,0.22)' : 'rgba(253,224,71,0.2)';
      ctx.fillRect(sunX - 38, sunY - 38, 76, 76);
      ctx.fillStyle = biome === 'snow' ? '#e0f2fe' : '#fde047';
      ctx.fillRect(sunX - 20, sunY - 20, 40, 40);

      // Drifting pixel clouds below top HUD bar
      ctx.fillStyle = biome === 'snow' ? 'rgba(226,232,240,0.72)' : 'rgba(255,255,255,0.85)';
      for (let i = 0; i < 4; i++) {
        const cx = ((i * 380 + realTime * (10 + i * 3)) % (w + 160)) - 80;
        const cy = 104 + (i % 2) * 34;
        ctx.fillRect(Math.round(cx), cy, 90, 14);
        ctx.fillRect(Math.round(cx) + 16, cy - 10, 56, 10);
      }

      // Distant pixel mountains
      ctx.fillStyle = biome === 'snow' ? '#475569' : '#2d5a4c';
      for (let mx = 0; mx < w + 180; mx += 180) {
        const mh = 82 + ((mx * 5) % 36);
        ctx.beginPath();
        ctx.moveTo(mx - 60, skyH);
        ctx.lineTo(mx + 45, skyH - mh);
        ctx.lineTo(mx + 150, skyH);
        ctx.closePath();
        ctx.fill();
        if (biome === 'snow') {
          ctx.fillStyle = '#f8fafc';
          ctx.beginPath();
          ctx.moveTo(mx + 22, skyH - mh + 26);
          ctx.lineTo(mx + 45, skyH - mh);
          ctx.lineTo(mx + 68, skyH - mh + 26);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#475569';
        }
      }
    } else if (biome === 'citadel') {
      // Full pixel moon + castle battlements + torches
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(Math.round(w * 0.78), 88, 48, 48);
      ctx.fillStyle = '#1f1235';
      for (let bx = 0; bx < w; bx += 64) {
        ctx.fillRect(bx, skyH - 48, 36, 48);
        if (bx % 128 === 0) {
          ctx.fillStyle = '#f97316';
          ctx.fillRect(bx + 12, skyH - 60 - (Math.floor(realTime * 6) % 2) * 3, 10, 12);
          ctx.fillStyle = '#1f1235';
        }
      }
    } else if (biome === 'forest') {
      // Giant glowing mushrooms & pine silhouettes in background
      for (let mx = 70; mx < w; mx += 210) {
        ctx.fillStyle = '#0f3f3c';
        ctx.fillRect(mx - 40, skyH - 90, 26, 90);
        ctx.fillStyle = '#134e4a';
        ctx.fillRect(mx + 18, skyH - 54, 14, 54);
        ctx.fillStyle = mx % 420 === 70 ? '#2dd4bf' : '#a855f7';
        ctx.fillRect(mx - 4, skyH - 72, 56, 22);
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(mx + 6, skyH - 66, 6, 6);
        ctx.fillRect(mx + 30, skyH - 62, 6, 6);
      }
    } else if (biome === 'volcano') {
      // Distant volcanic peaks with glowing rim
      ctx.fillStyle = '#291519';
      for (let vx = 40; vx < w; vx += 260) {
        ctx.beginPath();
        ctx.moveTo(vx - 80, skyH);
        ctx.lineTo(vx + 30, skyH - 104);
        ctx.lineTo(vx + 140, skyH);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#fb923c';
        ctx.fillRect(vx + 20, skyH - 106, 20, 6);
        ctx.fillStyle = '#291519';
      }
    } else if (biome === 'ocean') {
      // Sunlit underwater light rays + swaying kelp silhouettes
      ctx.fillStyle = 'rgba(186, 230, 253, 0.14)';
      for (let rx = 60; rx < w; rx += 220) {
        const sway = Math.sin(realTime * 0.9 + rx) * 14;
        ctx.beginPath();
        ctx.moveTo(rx, 0);
        ctx.lineTo(rx + 48, 0);
        ctx.lineTo(rx + 120 + sway, skyH + 30);
        ctx.lineTo(rx + 40 + sway, skyH + 30);
        ctx.closePath();
        ctx.fill();
      }
      for (let kx = 50; kx < w; kx += 130) {
        const sway = Math.round(Math.sin(realTime * 2 + kx) * 5);
        ctx.fillStyle = '#0f766e';
        ctx.fillRect(kx + sway, skyH - 72, 12, 72);
        ctx.fillStyle = '#14b8a6';
        ctx.fillRect(kx + sway + 4, skyH - 86, 8, 22);
      }
    } else if (biome === 'sky') {
      // Pixel rainbow arc + floating cloud islands
      const rainbowColors = ['#f43f5e', '#fb923c', '#facc15', '#4ade80', '#38bdf8'];
      rainbowColors.forEach((rc, idx) => {
        ctx.strokeStyle = rc;
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(w * 0.5, skyH + 30, 230 - idx * 7, Math.PI, 0);
        ctx.stroke();
      });
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      for (let i = 0; i < 5; i++) {
        const cx = ((i * 300 + realTime * 16) % (w + 180)) - 90;
        const cy = 78 + (i % 3) * 28;
        ctx.fillRect(Math.round(cx), cy, 98, 16);
        ctx.fillRect(Math.round(cx) + 18, cy - 12, 60, 12);
      }
    } else if (biome === 'abyss') {
      // Pulsing void portal & drifting nebula stars
      const px = Math.round(w * 0.75);
      const py = Math.round(skyH * 0.48);
      const pulse = Math.sin(realTime * 3) * 6;
      ctx.strokeStyle = 'rgba(232, 121, 249, 0.45)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(px, py, 54 + pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#1e1035';
      ctx.beginPath();
      ctx.arc(px, py, 38, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f0abfc';
      for (let sx = 30; sx < w; sx += 95) {
        ctx.fillRect(sx, 28 + ((sx * 7) % (skyH - 40)), 4, 4);
      }
    }

    // 2. Parallax hills
    ctx.fillStyle = pal.hillFar;
    ctx.fillRect(0, Math.round(h * 0.39), w, Math.round(h * 0.07));
    ctx.fillStyle = pal.hillNear;
    ctx.fillRect(0, Math.round(h * 0.43), w, Math.round(h * 0.06));

    // Pixel trees / rocks / crystals / corals on horizon
    for (let px = 44; px < w; px += 140) {
      if (biome === 'meadow') {
        ctx.fillStyle = '#78350f';
        ctx.fillRect(px + 8, Math.round(h * 0.43) - 12, 8, 16);
        ctx.fillStyle = '#2d6a4f';
        ctx.fillRect(px - 6, Math.round(h * 0.43) - 34, 36, 24);
        ctx.fillStyle = '#40916c';
        ctx.fillRect(px, Math.round(h * 0.43) - 42, 24, 12);
      } else if (biome === 'snow') {
        ctx.fillStyle = '#7dd3fc';
        ctx.fillRect(px, Math.round(h * 0.43) - 28, 14, 28);
        ctx.fillStyle = '#e0f2fe';
        ctx.fillRect(px + 4, Math.round(h * 0.43) - 36, 6, 12);
      } else if (biome === 'ocean') {
        ctx.fillStyle = px % 280 === 44 ? '#fb7185' : '#f59e0b';
        ctx.fillRect(px, Math.round(h * 0.43) - 26, 12, 26);
        ctx.fillRect(px - 8, Math.round(h * 0.43) - 18, 8, 12);
        ctx.fillRect(px + 12, Math.round(h * 0.43) - 20, 8, 14);
      } else if (biome === 'volcano') {
        ctx.fillStyle = '#1c1917';
        ctx.fillRect(px, Math.round(h * 0.43) - 24, 18, 24);
      }
    }

    // 3. Playfield arena floor
    const arenaTop = Math.round(h * 0.46);
    ctx.fillStyle = pal.groundTop;
    ctx.fillRect(0, arenaTop, w, Math.round(h * 0.32));
    ctx.fillStyle = pal.groundBot;
    ctx.fillRect(0, Math.round(h * 0.78), w, Math.round(h * 0.24));
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.fillRect(0, arenaTop, w, 3);

    // Floor pixel texture details (grass, flowers, shells, lava shimmer)
    for (let tx = 24; tx < w; tx += 68) {
      if (biome === 'meadow') {
        ctx.fillStyle = '#74c69d';
        ctx.fillRect(tx, arenaTop + 20 + ((tx * 3) % 130), 10, 4);
        if (tx % 136 === 24) {
          ctx.fillStyle = tx % 272 === 24 ? '#fde047' : '#f472b6';
          ctx.fillRect(tx + 18, arenaTop + 34 + ((tx * 5) % 110), 6, 6);
        }
      } else if (biome === 'ocean') {
        ctx.fillStyle = '#5eead4';
        ctx.fillRect(tx, arenaTop + 26 + ((tx * 3) % 120), 14, 4);
        if (tx % 136 === 24) {
          ctx.fillStyle = '#fde68a';
          ctx.fillRect(tx + 20, arenaTop + 44 + ((tx * 7) % 100), 8, 6);
        }
      } else if (biome === 'volcano') {
        ctx.fillStyle = '#f97316';
        ctx.fillRect(tx, Math.round(h * 0.79) + ((tx * 3) % 24), 28, 5);
      } else {
        ctx.fillStyle = 'rgba(255,255,255,0.1)';
        ctx.fillRect(tx, arenaTop + 24 + ((tx * 3) % 120), 16, 4);
      }
    }

    // Ambient weather particles
    ctx.fillStyle = pal.particleColor;
    for (const aw of sim.ambientWeather) {
      let ax = aw.x;
      let ay = aw.y;
      if (biome === 'snow') {
        ay = (aw.y + realTime * aw.speed * 1.6) % h;
        ax = (aw.x + Math.sin(realTime + aw.phase) * 24 + w) % w;
      } else if (biome === 'volcano' || biome === 'ocean') {
        ay = h - ((aw.y + realTime * aw.speed * (biome === 'ocean' ? 1.4 : 2)) % h);
        ax = (aw.x + Math.sin(realTime * 2 + aw.phase) * 18 + w) % w;
      } else {
        ax = (aw.x + realTime * aw.speed) % w;
        ay = aw.y + Math.sin(realTime * 2 + aw.phase) * 14;
      }
      ctx.globalAlpha = biome === 'ocean' ? 0.52 : 0.6;
      const sz = biome === 'ocean' ? 5 : 4;
      ctx.fillRect(Math.round(ax), Math.round(ay), sz, sz);
    }
    ctx.globalAlpha = 1;

    // Ground telegraphs (Boss slams)
    for (const e of sim.enemies) {
      if (e.alive && e.telegraphTimer > 0) {
        const prog = 1 - e.telegraphTimer / e.telegraphMax;
        ctx.save();
        ctx.strokeStyle = '#f43f5e';
        ctx.lineWidth = 3;
        ctx.fillStyle = 'rgba(244, 63, 94, 0.24)';
        ctx.beginPath();
        ctx.arc(e.telegraphTargetX, e.telegraphTargetY, 125, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(e.telegraphTargetX, e.telegraphTargetY, 125 * prog, 0, Math.PI * 2);
        ctx.strokeStyle = '#fde047';
        ctx.stroke();
        ctx.restore();
      }
    }

    // Ground VFX rings/meteors/slashes/beams/petals/novas/coins/stars
    for (const v of sim.vfx) {
      if (!v.active) continue;
      const t = v.life / v.maxLife;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - t);
      ctx.strokeStyle = v.color;
      ctx.fillStyle = v.color;
      ctx.lineWidth = 4;
      if (v.kind === 'ring' || v.kind === 'meteor') {
        ctx.beginPath();
        ctx.arc(v.x, v.y, v.radius * (0.4 + t * 0.7), 0, Math.PI * 2);
        ctx.stroke();
        if (v.kind === 'meteor') {
          ctx.globalAlpha *= 0.25;
          ctx.fill();
        }
      } else if (v.kind === 'slash') {
        const s = v.radius * 0.65;
        ctx.beginPath();
        ctx.moveTo(v.x - s, v.y - s);
        ctx.lineTo(v.x + s, v.y + s);
        ctx.moveTo(v.x + s, v.y - s);
        ctx.lineTo(v.x - s, v.y + s);
        ctx.stroke();
      } else if (v.kind === 'beam') {
        const bw = Math.max(4, v.radius * 0.35 * (1 - t));
        ctx.fillStyle = v.color;
        ctx.globalAlpha *= 0.45;
        ctx.fillRect(Math.round(v.x - bw), 0, Math.round(bw * 2), Math.round(v.y));
        ctx.globalAlpha = 1 - t;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(Math.round(v.x - bw * 0.4), 0, Math.round(bw * 0.8), Math.round(v.y));
      } else if (v.kind === 'nova' || v.kind === 'star') {
        const rays = v.kind === 'star' ? 8 : 10;
        const rInner = v.radius * 0.25 * (1 + t);
        const rOuter = v.radius * (0.45 + t * 0.8);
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
          const dist = v.radius * 0.55 * (0.3 + t * 0.7);
          const px = Math.round(v.x + Math.cos(ang) * dist);
          const py = Math.round(v.y - t * 28 + Math.sin(ang) * dist * 0.55);
          ctx.fillRect(px - 3, py - 3, 6, 6);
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

    // Sort actors by Y for crisp 2.5D depth
    type RenderItem =
      | { kind: 'ally'; y: number; actor: AllyActor }
      | { kind: 'enemy'; y: number; actor: EnemyActor };
    const items: RenderItem[] = [];
    for (const a of sim.allies) {
      if (a.alive || a.koTimer > 0) items.push({ kind: 'ally', y: a.y, actor: a });
    }
    for (const e of sim.enemies) {
      if (e.alive || e.koTimer > 0) items.push({ kind: 'enemy', y: e.y, actor: e });
    }
    items.sort((a, b) => a.y - b.y);

    const animFrame = Math.floor(sim.time * 4) % 2;

    for (const item of items) {
      if (item.kind === 'ally') {
        const a = item.actor;
        const sprite = getPixelSpriteCanvas(
          a.def.id,
          a.lungeTimer > 0 ? 1 : animFrame,
          4,
          a.flashTimer > 0
        );
        ctx.save();
        if (!a.alive) ctx.globalAlpha = a.koTimer / 0.4;
        // Shadow
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        ctx.fillRect(Math.round(a.x - 22), Math.round(a.y + 24), 44, 8);

        // Elemental rarity & awakening ground aura ring
        if (a.alive) {
          const hasRichAura =
            a.awakening > 0 || a.def.rarity === 'epic' || a.def.rarity === 'legendary' || a.def.rarity === 'limited';
          const pulse = 1 + Math.sin(realTime * 5 + a.slotIdx) * 0.08;
          ctx.strokeStyle = a.def.accentColor;
          ctx.globalAlpha = hasRichAura ? 0.8 : 0.4;
          ctx.lineWidth = hasRichAura ? 2.5 : 1.5;
          ctx.beginPath();
          ctx.ellipse(a.x, a.y + 26, 26 * pulse, 9 * pulse, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }

        // Shield aura
        if (a.shield > 0 && a.alive) {
          ctx.strokeStyle = 'rgba(253, 224, 71, 0.8)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(a.x, a.y, 35, 0, Math.PI * 2);
          ctx.stroke();
        }
        // Buff aura
        if (a.atkBuffTimer > 0 && a.alive) {
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.78)';
          ctx.lineWidth = 2;
          ctx.strokeRect(Math.round(a.x - 27), Math.round(a.y + 21), 54, 11);
        }

        const bob = a.alive ? Math.sin(sim.time * 6 + a.slotIdx) * 2.5 : 0;
        const lungeX = a.lungeTimer > 0 ? 11 : 0;
        if (sprite) {
          // Motion afterimage ghost while lunging/casting
          if (a.lungeTimer > 0.04 && a.alive) {
            ctx.save();
            ctx.globalAlpha = 0.28;
            ctx.drawImage(
              sprite,
              Math.round(a.x - sprite.width / 2 - 8),
              Math.round(a.y - sprite.height / 2 + bob)
            );
            ctx.restore();
          }
          ctx.drawImage(
            sprite,
            Math.round(a.x - sprite.width / 2 + lungeX),
            Math.round(a.y - sprite.height / 2 + bob)
          );
        }

        // Overhead mini HP bar & awakening stars
        if (a.alive) {
          const bw = 46;
          const bx = Math.round(a.x - bw / 2);
          const by = Math.round(a.y - 38);
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(bx - 1, by - 1, bw + 2, 7);
          ctx.fillStyle = '#22c55e';
          ctx.fillRect(bx, by, Math.round((a.hp / a.maxHp) * bw), 5);
          if (a.shield > 0) {
            ctx.fillStyle = '#fde047';
            ctx.fillRect(bx, by - 3, Math.min(bw, Math.round((a.shield / a.maxHp) * bw)), 2);
          }
          if (a.awakening > 0) {
            ctx.font = '700 10px "JetBrains Mono", monospace';
            ctx.textAlign = 'center';
            ctx.fillStyle = '#fde047';
            ctx.fillText(`★${a.awakening}`, a.x, by - 6);
          }
        }
        ctx.restore();
      } else {
        const e = item.actor;
        const scalePx = Math.max(3, Math.round(4 * e.sizeScale));
        const sprite = getPixelSpriteCanvas(
          e.id,
          e.lungeTimer > 0 ? 1 : animFrame,
          scalePx,
          e.flashTimer > 0
        );
        ctx.save();
        if (!e.alive) ctx.globalAlpha = e.koTimer / 0.35;
        const shadowW = Math.round(42 * e.sizeScale);
        ctx.fillStyle = 'rgba(0,0,0,0.38)';
        ctx.fillRect(Math.round(e.x - shadowW / 2), Math.round(e.y + 22 * e.sizeScale), shadowW, 8);

        const bob = e.alive ? Math.sin(sim.time * 5 + e.uid) * 2.5 : 0;
        const lungeX = e.lungeTimer > 0 ? -10 : 0;
        if (e.alive && e.enraged) {
          ctx.strokeStyle = 'rgba(239, 68, 68, 0.85)';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(e.x, e.y, 44 * e.sizeScale + Math.sin(realTime * 14) * 3, 0, Math.PI * 2);
          ctx.stroke();
        }
        if (sprite) {
          ctx.save();
          ctx.translate(Math.round(e.x + lungeX), Math.round(e.y + bob));
          ctx.scale(-1, 1); // Face left toward allies
          ctx.drawImage(sprite, -sprite.width / 2, -sprite.height / 2);
          ctx.restore();
        }

        if (e.alive) {
          const bw = Math.round(46 * e.sizeScale);
          const bx = Math.round(e.x - bw / 2);
          const by = Math.round(e.y - 36 * e.sizeScale);
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(bx - 1, by - 1, bw + 2, 7);
          ctx.fillStyle = e.enraged ? '#f97316' : '#ef4444';
          ctx.fillRect(bx, by, Math.max(0, Math.round((e.hp / e.maxHp) * bw)), 5);

          if (e.stunTimer > 0) {
            ctx.fillStyle = '#fde047';
            ctx.font = 'bold 12px monospace';
            ctx.textAlign = 'center';
            ctx.fillText('★ CHOÁNG ★', e.x, by - 6);
          }
        }
        ctx.restore();
      }
    }

    // Stylized Projectiles with motion trails
    for (const p of sim.projectiles) {
      if (!p.active) continue;
      const trailX = p.x - p.vx * 0.025;
      const trailY = p.y - p.vy * 0.025;
      ctx.save();
      ctx.strokeStyle = p.color;
      ctx.globalAlpha = 0.45;
      ctx.lineWidth = Math.max(3, p.size * 0.65);
      ctx.beginPath();
      ctx.moveTo(trailX, trailY);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
      ctx.globalAlpha = 1;

      if (p.kind === 'arrow') {
        const ang = Math.atan2(p.vy, p.vx);
        ctx.translate(p.x, p.y);
        ctx.rotate(ang);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(-7, -3, 14, 6);
        ctx.fillStyle = p.color;
        ctx.fillRect(-6, -2, 12, 4);
      } else if (p.kind === 'star') {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(Math.round(p.x - p.size / 2 - 2), Math.round(p.y - 2), p.size + 4, 4);
        ctx.fillRect(Math.round(p.x - 2), Math.round(p.y - p.size / 2 - 2), 4, p.size + 4);
        ctx.fillStyle = p.color;
        ctx.fillRect(Math.round(p.x - p.size / 2), Math.round(p.y - p.size / 2), p.size, p.size);
      } else {
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(Math.round(p.x - p.size / 2 - 1), Math.round(p.y - p.size / 2 - 1), p.size + 2, p.size + 2);
        ctx.fillStyle = p.color;
        ctx.fillRect(Math.round(p.x - p.size / 2), Math.round(p.y - p.size / 2), p.size, p.size);
      }
      ctx.restore();
    }

    // Particles
    for (const p of sim.particles) {
      if (!p.active) continue;
      ctx.globalAlpha = Math.max(0, 1 - p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
    }
    ctx.globalAlpha = 1;

    // Floating Combat Texts
    ctx.textAlign = 'center';
    for (const t of sim.texts) {
      if (!t.active) continue;
      const alpha = Math.max(0, 1 - t.life / t.maxLife);
      ctx.globalAlpha = alpha;
      ctx.font = `700 ${Math.round(14 * t.scale)}px "JetBrains Mono", monospace`;
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#090d16';
      ctx.strokeText(t.text, Math.round(t.x), Math.round(t.y));
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, Math.round(t.x), Math.round(t.y));
    }
    ctx.globalAlpha = 1;

    ctx.restore();
  };

  const handlePickCard = (card: PowerCardDef) => {
    const sim = simRef.current;
    const canvas = canvasRef.current;
    if (!sim || !canvas) return;
    audioEngine.playSfx('card_pick');
    sim.pickedCards.push(card);
    sim.mods = aggregateCardModifiers(sim.pickedCards);

    // Immediate heal if Hearty Stew picked (preserving Awakening & Faction Synergy HP)
    if (card.effectType === 'hp_pct') {
      const biscuitLv = progress.petBiscuitLevel ?? 0;
      for (const a of sim.allies) {
        if (a.alive) {
          const oldMax = a.maxHp;
          a.maxHp = Math.round(
            computeAnimalStats(a.def, a.level, biscuitLv, a.awakening).maxHp *
              (1 + sim.synergy.hpPct) *
              (1 + sim.mods.hpPct)
          );
          a.hp = Math.min(a.maxHp, a.hp + Math.max(0, a.maxHp - oldMax) + a.maxHp * 0.2);
        }
      }
    }

    sim.waveIndex += 1;
    if (mode === 'endless') {
      const nextBiome = ENDLESS_BIOMES[sim.waveIndex % ENDLESS_BIOMES.length];
      if (nextBiome !== sim.currentBiome) {
        sim.currentBiome = nextBiome;
        audioEngine.playTheme(nextBiome);
      }
    }
    sim.phase = 'fighting';
    spawnWave(sim.waveIndex, canvas.width, canvas.height);
    syncBodyState('fighting');
    syncHudNow();
  };

  const handleOutroFinish = () => {
    const sim = simRef.current;
    if (!sim || victoryReportedRef.current) return;
    victoryReportedRef.current = true;
    sim.phase = 'victory';
    syncBodyState('victory');
    audioEngine.playSfx('victory');
    const outcome = onStageVictory({
      stageId: stage.id,
      battleGoldCollected: sim.battleGold,
      goldPctBonus: sim.mods.goldPct + sim.synergy.goldPct,
      kills: sim.kills,
      clearTimeSec: Math.round(sim.elapsedSec),
      pickedCardsCount: sim.pickedCards.length,
    });
    sim.victoryOutcome = outcome;
    syncHudNow();
  };

  const togglePause = () => {
    const sim = simRef.current;
    if (!sim) return;
    if (sim.phase === 'fighting') {
      sim.phase = 'paused';
      syncBodyState('paused');
      syncHudNow();
    } else if (sim.phase === 'paused') {
      sim.phase = 'fighting';
      syncBodyState('fighting');
      syncHudNow();
    }
  };

  return (
    <div className="relative w-full h-screen overflow-hidden select-none bg-[#0f1420]">
      <canvas
        ref={canvasRef}
        data-testid="battle-canvas"
        className="absolute inset-0 w-full h-full block pixelated"
      />

      {/* TOP HUD CLUSTER (No backdrop-blur over live canvas) */}
      {hud && (
        <div className="fixed inset-x-0 top-0 z-20 p-3 md:p-4 pointer-events-none flex flex-wrap items-start justify-between gap-3">
          {/* Left: Stage + Wave + Gold */}
          <div className="pointer-events-auto flex items-center gap-4 px-4 py-2 rounded-xl bg-[#141a29] border-2 border-[#34415e] shadow-lg">
            <div>
              <div className="text-[11px] font-mono-num text-amber-300 font-bold">
                {mode === 'endless'
                  ? `Tầng ${hud.waveIndex + 1} · Vô Tận`
                  : `Đợt ${hud.waveIndex + 1}/${hud.totalWaves}`}{' '}
                · {getDifficultyDef(progress.difficulty).name}
              </div>
              <div className="font-display font-bold text-sm md:text-base text-white">
                {mode === 'endless' ? 'Tháp Thử Thách Vô Tận' : stage.name}
              </div>
            </div>
            <div className="h-7 w-px bg-slate-700" />
            <div className="font-mono-num text-sm font-bold text-amber-300 flex items-center gap-1.5">
              <Coins className="w-4 h-4 text-amber-400" />
              +{hud.battleGold}
            </div>
          </div>

          {/* Center: Boss Health Bar if active */}
          {hud.boss && (
            <div className="pointer-events-none flex-1 max-w-md mx-auto px-4 py-2 rounded-xl bg-[#1a1019]/92 border-2 border-rose-500/70">
              <div className="flex items-center justify-between text-xs font-display font-bold text-rose-200 mb-1">
                <span>
                  {hud.boss.name}{' '}
                  {hud.boss.enraged && <span className="text-amber-300">· CUỒNG NỘ!</span>}
                </span>
                <span className="font-mono-num">
                  {hud.boss.hp}/{hud.boss.maxHp}
                </span>
              </div>
              <div className="h-3 w-full rounded bg-slate-900 overflow-hidden border border-rose-900">
                <div
                  className={`h-full transition-[width] duration-100 ${
                    hud.boss.enraged ? 'bg-orange-500' : 'bg-rose-500'
                  }`}
                  style={{ width: `${Math.max(0, (hud.boss.hp / hud.boss.maxHp) * 100)}%` }}
                />
              </div>
            </div>
          )}

          {/* Right: Synergy, Speed, Mute, Pause */}
          <div className="pointer-events-auto flex items-center gap-2">
            {hud.synergyLabel && (
              <div
                data-testid="battle-synergy-badge"
                className="hidden lg:flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#141a29]/92 border-2 border-emerald-500/50 text-xs text-emerald-300 font-mono-num"
              >
                {hud.synergyLabel}
              </div>
            )}
            {hud.pickedCards.length > 0 && (
              <div className="hidden md:flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#141a29]/92 border-2 border-[#34415e] text-xs text-sky-300 font-mono-num">
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                {hud.pickedCards.length} Thẻ
              </div>
            )}

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                setSpeedMult((s) => (s === 1 ? 2 : 1));
              }}
              aria-label="Đổi tốc độ trận đấu"
              className={`pixel-btn h-10 px-3 rounded-lg border-2 font-mono-num text-xs font-bold cursor-pointer ${
                speedMult === 2
                  ? 'bg-amber-500 text-slate-950 border-amber-200'
                  : 'bg-[#141a29]/95 text-slate-200 border-[#34415e]'
              }`}
            >
              <FastForward className="w-3.5 h-3.5 inline mr-1" />
              {speedMult}x
            </button>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleMute();
              }}
              aria-label={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
              className="pixel-btn flex items-center justify-center w-10 h-10 rounded-lg bg-[#141a29]/95 border-2 border-[#34415e] text-amber-300 cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                togglePause();
              }}
              aria-label="Tạm dừng trận đấu"
              className="pixel-btn flex items-center justify-center w-10 h-10 rounded-lg bg-[#141a29]/95 border-2 border-[#34415e] text-slate-100 cursor-pointer"
            >
              <Pause className="w-4 h-4" />
            </button>

            <button
              type="button"
              tabIndex={-1}
              data-testid="exit-to-lobby"
              onClick={(e) => {
                e.currentTarget.blur();
                onExitToCamp();
              }}
              aria-label="Thoát ra sảnh"
              className="pixel-btn inline-flex items-center gap-1.5 h-10 px-3 rounded-lg bg-[#141a29]/95 border-2 border-rose-500/60 text-rose-200 font-display font-bold text-xs whitespace-nowrap cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Thoát ra sảnh
            </button>
          </div>
        </div>
      )}

      {/* BOTTOM UNIFIED SKILL DOCK: Pet Skills [1-5] + Commander Tactical Spells [Q / E] */}
      {hud && (
        <div className="fixed inset-x-0 bottom-0 z-20 p-3 pointer-events-none flex justify-center">
          <div className="pointer-events-auto flex flex-wrap items-stretch justify-center gap-2 max-w-6xl">
            {hud.allies.map((a) => {
              const ready = a.alive && a.cooldownRemaining <= 0;
              const cdPct = a.cooldownMax > 0 ? Math.min(100, (a.cooldownRemaining / a.cooldownMax) * 100) : 0;
              const hpPct = a.maxHp > 0 ? Math.max(0, (a.hp / a.maxHp) * 100) : 0;

              return (
                <button
                  key={a.slotIdx}
                  type="button"
                  disabled={!ready || hud.phase !== 'fighting'}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    triggerSkill(a.slotIdx);
                  }}
                  data-testid={`skill-btn-${a.slotIdx}`}
                  aria-label={`Tuyệt chiêu ${a.skillName} của ${a.name}`}
                  className={`relative overflow-hidden rounded-xl p-2.5 w-40 md:w-44 text-left border-2 transition-transform cursor-pointer ${
                    !a.alive
                      ? 'bg-slate-900/90 border-slate-700 opacity-50'
                      : ready
                      ? 'bg-[#1f293d]/95 border-amber-400 shadow-[0_0_16px_rgba(251,191,36,0.3)] hover:-translate-y-0.5'
                      : 'bg-[#141a29]/95 border-slate-600'
                  }`}
                >
                  {/* Cooldown fill sweep */}
                  {a.alive && !ready && (
                    <div
                      className="absolute inset-x-0 bottom-0 bg-slate-950/65 pointer-events-none"
                      style={{ height: `${cdPct}%` }}
                    />
                  )}

                  <div className="relative z-10 flex items-center gap-2">
                    <div className="relative shrink-0 w-10 h-10 rounded-lg bg-slate-900 border border-slate-700 flex items-center justify-center">
                      <PixelSpriteImg spriteId={a.id} alt={a.name} size={34} animate={a.alive} />
                      <span className="absolute -top-1.5 -left-1.5 px-1.5 py-0.5 rounded bg-slate-950 border border-slate-500 text-[10px] font-mono-num font-bold text-amber-300">
                        {a.slotIdx + 1}
                      </span>
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-display font-bold text-white truncate">
                        {a.skillName}
                      </div>
                      <div className="text-[11px] font-mono-num mt-0.5">
                        {!a.alive ? (
                          <span className="text-rose-400 font-bold">GỤC NGÃ</span>
                        ) : ready ? (
                          <span className="text-amber-300 font-bold">SẴN SÀNG!</span>
                        ) : (
                          <span className="text-sky-300 font-bold">Hồi {a.cooldownRemaining}s</span>
                        )}
                      </div>
                      {/* Mini HP bar */}
                      <div className="mt-1.5 h-1.5 w-full rounded bg-slate-900 overflow-hidden">
                        <div
                          className="h-full bg-emerald-400"
                          style={{ width: `${hpPct}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}

            {/* Commander Tactical Support Spells [Q] & [E] */}
            <button
              type="button"
              disabled={hud.tacticalSpells.rallyCd > 0 || hud.phase !== 'fighting'}
              onClick={(e) => {
                e.currentTarget.blur();
                triggerTacticalSpell('rally');
              }}
              data-testid="spell-rally-btn"
              aria-label="Phép bổ trợ Cổ Vũ"
              className={`relative overflow-hidden rounded-xl p-2.5 w-36 text-left border-2 cursor-pointer ${
                hud.tacticalSpells.rallyCd <= 0 && hud.phase === 'fighting'
                  ? 'bg-emerald-950/90 border-emerald-400 text-white'
                  : 'bg-[#141a29]/95 border-slate-700 text-slate-400'
              }`}
            >
              <div className="flex items-center gap-2">
                <div className="relative w-9 h-9 rounded-lg bg-emerald-900/70 border border-emerald-500/60 flex items-center justify-center shrink-0">
                  <HeartPulse className="w-5 h-5 text-emerald-300" />
                  <span className="absolute -top-1.5 -left-1.5 px-1.5 py-0.5 rounded bg-slate-950 border border-emerald-500 text-[10px] font-mono-num font-bold text-emerald-300">
                    Q
                  </span>
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-display font-bold truncate">Cổ Vũ</div>
                  <div className="text-[11px] font-mono-num text-emerald-300 font-bold">
                    {hud.tacticalSpells.rallyCd <= 0 ? '+HP & Công' : `Hồi ${hud.tacticalSpells.rallyCd}s`}
                  </div>
                </div>
              </div>
            </button>

            <button
              type="button"
              disabled={hud.tacticalSpells.meteorCd > 0 || hud.phase !== 'fighting'}
              onClick={(e) => {
                e.currentTarget.blur();
                triggerTacticalSpell('meteor');
              }}
              data-testid="spell-meteor-btn"
              aria-label="Phép bổ trợ Sao Băng Chi Viện"
              className={`relative overflow-hidden rounded-xl p-2.5 w-36 text-left border-2 cursor-pointer ${
                hud.tacticalSpells.meteorCd <= 0 && hud.phase === 'fighting'
                  ? 'bg-orange-950/90 border-orange-400 text-white'
                  : 'bg-[#141a29]/95 border-slate-700 text-slate-400'
              }`}
            >
              <div className="flex items-center gap-2">
                <div className="relative w-9 h-9 rounded-lg bg-orange-900/70 border border-orange-500/60 flex items-center justify-center shrink-0">
                  <Flame className="w-5 h-5 text-orange-300" />
                  <span className="absolute -top-1.5 -left-1.5 px-1.5 py-0.5 rounded bg-slate-950 border border-orange-500 text-[10px] font-mono-num font-bold text-orange-300">
                    E
                  </span>
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-display font-bold truncate">Sao Băng</div>
                  <div className="text-[11px] font-mono-num text-orange-300 font-bold">
                    {hud.tacticalSpells.meteorCd <= 0 ? 'Dội Toàn Địch' : `Hồi ${hud.tacticalSpells.meteorCd}s`}
                  </div>
                </div>
              </div>
            </button>
          </div>
        </div>
      )}

      {/* STORY INTRO */}
      {hud?.phase === 'story_intro' && (
        <StoryDialogueModal
          title={stage.name}
          lines={stage.storyIntro}
          onFinish={() => {
            if (!simRef.current) return;
            simRef.current.phase = 'fighting';
            syncBodyState('fighting');
            syncHudNow();
          }}
        />
      )}

      {/* STORY OUTRO */}
      {hud?.phase === 'story_outro' && (
        <StoryDialogueModal
          title={`Hoàn Thành ${stage.name}`}
          lines={stage.storyOutro}
          onFinish={handleOutroFinish}
        />
      )}

      {/* POWER-UP CARD DRAFT */}
      {hud?.phase === 'card_draft' && (
        <CardDraftModal
          waveNumber={hud.waveIndex + 1}
          modeLabel={
            mode === 'endless'
              ? `Vượt Tầng ${hud.waveIndex + 1} · Chuẩn bị lên Tầng ${hud.waveIndex + 2}`
              : undefined
          }
          cards={hud.draftOptions}
          onPickCard={handlePickCard}
        />
      )}

      {/* PAUSE MODAL */}
      {hud?.phase === 'paused' && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Tạm dừng"
        >
          <div className="pixel-panel w-full max-w-sm rounded-xl p-6 text-center space-y-5">
            <h2 className="font-display text-2xl font-bold text-amber-300">Đang Tạm Dừng</h2>
            <div className="grid grid-cols-2 gap-3 bg-slate-900/80 p-3 rounded-lg border border-slate-700 font-mono-num text-xs">
              <div>
                <div className="text-slate-400">{mode === 'endless' ? 'Tầng hiện tại' : 'Đợt quái'}</div>
                <div className="text-white font-bold text-sm">
                  {mode === 'endless' ? `Tầng ${hud.waveIndex + 1}` : `${hud.waveIndex + 1}/${hud.totalWaves}`}
                </div>
              </div>
              <div>
                <div className="text-slate-400">Vàng nhặt được</div>
                <div className="text-amber-300 font-bold text-sm">+{hud.battleGold}</div>
              </div>
            </div>
            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={togglePause}
                className="pixel-btn w-full py-3 rounded-lg bg-emerald-500 text-slate-950 font-display font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-slate-950" />
                Tiếp tục chơi tiếp
              </button>
              {mode === 'endless' && hud.waveIndex > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    const sim = simRef.current;
                    if (!sim || victoryReportedRef.current) return;
                    victoryReportedRef.current = true;
                    const outcome = onEndlessFinish?.({
                      floorReached: sim.waveIndex,
                      battleGoldCollected: sim.battleGold,
                      goldPctBonus: sim.mods.goldPct,
                      kills: sim.kills,
                      clearTimeSec: Math.round(sim.elapsedSec),
                      pickedCardsCount: sim.pickedCards.length,
                    });
                    sim.endlessOutcome = outcome
                      ? { floorReached: sim.waveIndex, ...outcome }
                      : {
                          floorReached: sim.waveIndex,
                          totalGoldEarned: sim.battleGold,
                          isNewRecord: false,
                          bonusSpinEarned: false,
                        };
                    sim.phase = 'defeat';
                    syncBodyState('defeat');
                    syncHudNow();
                  }}
                  className="pixel-btn w-full py-2.5 rounded-lg bg-amber-500 text-slate-950 font-display font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Coins className="w-4 h-4" />
                  Dừng & Nhận Thưởng ({hud.waveIndex} Tầng)
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  initBattle();
                }}
                className="pixel-btn w-full py-2.5 rounded-lg bg-slate-700 text-white font-display font-semibold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Chơi lại từ đầu
              </button>
              <button
                type="button"
                onClick={onExitToCamp}
                className="pixel-btn w-full py-2.5 rounded-lg bg-slate-800 border border-slate-600 text-slate-200 font-display font-semibold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Home className="w-4 h-4" />
                Thoát ra sảnh
              </button>
            </div>
          </div>
        </div>
      )}

      {/* VICTORY MODAL */}
      {hud?.phase === 'victory' && hud.victoryOutcome && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/78 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Chiến thắng màn chơi"
        >
          <div className="pixel-panel w-full max-w-md rounded-xl p-6 text-center space-y-5">
            <div>
              <div className="text-xs font-mono-num text-emerald-300 font-bold">
                HOÀN THÀNH MÀN CHƠI
              </div>
              <h2 className="font-display text-2xl font-bold text-amber-300 mt-1">
                Chiến Thắng Rực Rỡ!
              </h2>
            </div>

            <div className="grid grid-cols-3 gap-2.5 bg-slate-900/90 p-3.5 rounded-lg border border-slate-700 font-mono-num text-xs">
              <div>
                <div className="text-slate-400">Tổng Vàng</div>
                <div className="text-amber-300 font-bold text-base">
                  +{hud.victoryOutcome.totalGoldEarned}
                </div>
              </div>
              <div>
                <div className="text-slate-400">Quái hạ</div>
                <div className="text-white font-bold text-base">{hud.kills}</div>
              </div>
              <div>
                <div className="text-slate-400">Thời gian</div>
                <div className="text-sky-300 font-bold text-base">
                  {Math.round(hud.elapsedSec)}s
                </div>
              </div>
            </div>

            {hud.victoryOutcome.unlockedAnimal && (
              <div className="flex items-center gap-3 p-3 rounded-xl bg-emerald-950/70 border border-emerald-500/60 text-left">
                <PixelSpriteImg
                  spriteId={hud.victoryOutcome.unlockedAnimal.id}
                  alt={hud.victoryOutcome.unlockedAnimal.name}
                  size={52}
                />
                <div>
                  <div className="text-xs text-emerald-300 font-bold">Đồng Đội Mới Gia Nhập!</div>
                  <div className="font-display font-bold text-base text-white">
                    {hud.victoryOutcome.unlockedAnimal.name}
                  </div>
                </div>
              </div>
            )}

            {hud.victoryOutcome.unlockedCard && (
              <div className="flex items-center gap-3 p-3 rounded-xl bg-sky-950/70 border border-sky-500/60 text-left">
                <PixelSpriteImg
                  spriteId={`card_${hud.victoryOutcome.unlockedCard.iconKind}`}
                  alt={hud.victoryOutcome.unlockedCard.name}
                  size={44}
                />
                <div>
                  <div className="text-xs text-sky-300 font-bold">Mở Khóa Thẻ Bài Mới!</div>
                  <div className="font-display font-bold text-sm text-white">
                    {hud.victoryOutcome.unlockedCard.name}
                  </div>
                </div>
              </div>
            )}

            {(hud.victoryOutcome.ticketsEarned ?? 0) > 0 && (
              <div className="text-xs font-mono-num text-fuchsia-300 font-bold">
                + {hud.victoryOutcome.ticketsEarned} Vé Sự Kiện Giới Hạn
              </div>
            )}

            <div className="flex flex-col gap-2.5">
              {hasNextStage && (
                <button
                  type="button"
                  data-start="true"
                  onClick={() => onNextStage(stage.id + 1)}
                  className="pixel-btn w-full py-3 rounded-lg bg-emerald-500 text-slate-950 font-display font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-slate-950" />
                  Tiếp tục chơi tiếp (Màn sau)
                </button>
              )}
              <button
                type="button"
                onClick={onExitToCamp}
                className="pixel-btn w-full py-2.5 rounded-lg bg-amber-500 text-slate-950 font-display font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Home className="w-4 h-4" />
                Thoát ra sảnh (Gacha & Club)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DEFEAT / ENDLESS SUMMARY MODAL */}
      {hud?.phase === 'defeat' && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/78 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={mode === 'endless' ? 'Kết thúc Tháp Vô Tận' : 'Thất bại'}
        >
          <div className="pixel-panel w-full max-w-md rounded-xl p-6 text-center space-y-5">
            <div>
              <div className="text-xs font-mono-num text-rose-400 font-bold">
                {mode === 'endless' ? 'TỔNG KẾT THÁP VÔ TẬN' : 'ĐỘI HÌNH ĐÃ GỤC NGÃ'}
              </div>
              <h2 className="font-display text-2xl font-bold text-white mt-1">
                {mode === 'endless'
                  ? `Đã Vượt ${hud.endlessOutcome?.floorReached ?? hud.waveIndex} Tầng!`
                  : `Thất Bại Tại Đợt ${hud.waveIndex + 1}/${hud.totalWaves}`}
              </h2>
              {mode === 'endless' && hud.endlessOutcome?.isNewRecord && (
                <div className="inline-block mt-2 px-3 py-1 rounded-md bg-amber-500/20 border border-amber-400 text-xs font-display font-bold text-amber-300">
                  KỶ LỤC LEO THÁP MỚI! {hud.endlessOutcome.bonusSpinEarned ? '(+1 Vòng Quay Miễn Phí)' : ''}
                </div>
              )}
              <p className="text-xs text-slate-300 mt-1.5">
                {mode === 'endless'
                  ? 'Thành tích leo tháp đã được ghi nhận lên Bảng Xếp Hạng!'
                  : 'Hãy nâng cấp thú cưng, quay Gacha thêm đồng đội hoặc chọn thẻ phòng thủ nhé!'}
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2.5 bg-slate-900/90 p-3.5 rounded-lg border border-slate-700 font-mono-num text-xs">
              <div>
                <div className="text-slate-400">Quái đã hạ</div>
                <div className="text-white font-bold text-base">{hud.kills}</div>
              </div>
              <div>
                <div className="text-slate-400">{mode === 'endless' ? 'Vàng thưởng' : 'Đợt đạt tới'}</div>
                <div className="text-amber-300 font-bold text-base">
                  {mode === 'endless'
                    ? `+${hud.endlessOutcome?.totalGoldEarned ?? hud.battleGold}`
                    : `${hud.waveIndex + 1}/${hud.totalWaves}`}
                </div>
              </div>
              <div>
                <div className="text-slate-400">Thời gian</div>
                <div className="text-sky-300 font-bold text-base">{Math.round(hud.elapsedSec)}s</div>
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                data-start="true"
                onClick={() => initBattle()}
                className="pixel-btn w-full py-3 rounded-lg bg-amber-500 text-slate-950 font-display font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                {mode === 'endless' ? 'Leo Tháp Lại' : 'Thử Lại Màn Này'}
              </button>
              <button
                type="button"
                onClick={onExitToCamp}
                className="pixel-btn w-full py-2.5 rounded-lg bg-slate-700 text-white font-display font-semibold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Home className="w-4 h-4" />
                Thoát ra sảnh
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
