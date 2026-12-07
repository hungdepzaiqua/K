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
  Zap,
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
  computeComboChainBonus,
  computeSquadSynergies,
  drawRandomPowerCards,
} from '../game/rules';
import { getCardPixelSpriteDataUrl } from '../game/pixelSprites';
import { audioEngine } from '../game/audioEngine';
import { PixelSpriteImg } from './PixelSpriteImg';
import { StoryDialogueModal } from './StoryDialogueModal';
import { CardDraftModal } from './CardDraftModal';
import arenaHorizonImg from '../assets/images/arena_horizon_128_1796544776804.jpg';
import {
  CanvasUnitRender,
  SkillCutInBanner,
  renderRich128BitArena,
} from './battleCanvasRenderer';
import type { PvPOpponentProfile, TrainingPresetId } from '../game/pvpTypes';
import { DOJO_OPPONENTS, extractSquadSpecs, getRankTier } from '../game/pvpLogic';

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

export type BattleArenaMode = 'story' | 'endless' | 'pvp_ranked' | 'pvp_casual' | 'training';

interface BattleArenaProps {
  stage: StageDef;
  progress: PlayerProgress;
  mode?: BattleArenaMode;
  pvpOpponent?: PvPOpponentProfile;
  trainingPreset?: TrainingPresetId;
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
  onPvPFinish?: (won: boolean) => {
    rankDelta: number;
    rewardGold: number;
    newRankPoints: number;
    adminExcluded?: boolean;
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
  spdBuffTimer: number;
  spdBuffPct: number;
  defBuffTimer: number;
  defBuffPct: number;
  critBuffTimer: number;
  critBuffPct: number;
  invulnTimer: number;
  attackCount: number;
  passiveTimer: number;
  guaranteedCrit: boolean;
  fireStacks: number;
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
  atkDebuffPct: number;
  markedPct: number;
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
  shooterSlotIdx: number;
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
  passiveName: string;
  passiveDesc: string;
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
  comboChainCount: number;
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
  totalDamageDealt: number;
  teamHpPct: number;
  enemyTeamHpPct: number;
  pvpOutcome?: {
    won: boolean;
    rankDelta: number;
    rewardGold: number;
    newRankPoints: number;
    adminExcluded?: boolean;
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

export function BattleArena({
  stage,
  progress,
  mode = 'story',
  pvpOpponent,
  trainingPreset = 'steel_dummy',
  skipIntro = false,
  muted,
  onToggleMute,
  onExitToCamp,
  onStageVictory,
  onEndlessFinish,
  onPvPFinish,
  onNextStage,
  hasNextStage,
}: BattleArenaProps) {
  const isPvPMode = mode === 'pvp_ranked' || mode === 'pvp_casual';
  const isTrainingMode = mode === 'training';
  const [activeTrainingPreset, setActiveTrainingPreset] = useState<TrainingPresetId>(trainingPreset);
  const trainingPresetRef = useRef<TrainingPresetId>(activeTrainingPreset);
  trainingPresetRef.current = activeTrainingPreset;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const victoryReportedRef = useRef(false);
  const horizonImgRef = useRef<HTMLImageElement | null>(null);
  const bgCacheRef = useRef<{ key: string; canvas: HTMLCanvasElement } | null>(null);

  useEffect(() => {
    const img = new Image();
    img.src = arenaHorizonImg;
    img.onload = () => {
      horizonImgRef.current = img;
      bgCacheRef.current = null;
    };
  }, []);

  const [speedMult, setSpeedMult] = useState<number>(1);
  const speedMultRef = useRef<number>(1);
  speedMultRef.current = speedMult;

  const [autoSkill, setAutoSkill] = useState<boolean>(false);
  const autoSkillRef = useRef<boolean>(false);
  autoSkillRef.current = autoSkill;
  const autoSkillStaggerRef = useRef<number>(0);

  const adminModeRef = useRef(Boolean(progress.adminMode));
  adminModeRef.current = Boolean(progress.adminMode);

  const adminGodModeRef = useRef(Boolean(progress.adminMode && progress.adminGodMode));
  adminGodModeRef.current = Boolean(progress.adminMode && progress.adminGodMode);

  const adminOneHitRef = useRef(Boolean(progress.adminMode && progress.adminOneHit));
  adminOneHitRef.current = Boolean(progress.adminMode && progress.adminOneHit);

  // Simulation mutable state ref
  const simRef = useRef<{
    phase: BattlePhase;
    waveIndex: number;
    currentBiome: BiomeTheme;
    battleGold: number;
    kills: number;
    totalDamageDealt: number;
    elapsedSec: number;
    time: number;
    hitstop: number;
    trauma: number;
    revivesUsed: number;
    hachiwareSavedOnce: boolean;
    comboChainCount: number;
    comboChainTimer: number;
    comboBannerText: string;
    comboBannerTimer: number;
    skillCutIn: SkillCutInBanner | null;
    froggyMistTimer: number;
    capybaraZenTimer: number;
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
    pvpOutcome?: {
      won: boolean;
      rankDelta: number;
      rewardGold: number;
      newRankPoints: number;
      adminExcluded?: boolean;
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
    const allyHpTotal = sim.allies.reduce((sum, a) => sum + (a.alive ? Math.max(0, a.hp) : 0), 0);
    const allyMaxTotal = Math.max(1, sim.allies.reduce((sum, a) => sum + a.maxHp, 0));
    const enemyHpTotal = sim.enemies.reduce((sum, e) => sum + (e.alive ? Math.max(0, e.hp) : 0), 0);
    const enemyMaxTotal = Math.max(1, sim.enemies.reduce((sum, e) => sum + e.maxHp, 0));

    setHud({
      phase: sim.phase,
      waveIndex: sim.waveIndex,
      totalWaves: mode === 'endless' ? 999 : isPvPMode || isTrainingMode ? 1 : stage.waves.length,
      currentBiome: sim.currentBiome,
      battleGold: sim.battleGold,
      kills: sim.kills,
      elapsedSec: sim.elapsedSec,
      comboChainCount: sim.comboChainTimer > 0 ? sim.comboChainCount : 0,
      allies: sim.allies.map((a) => ({
        slotIdx: a.slotIdx,
        id: a.def.id,
        name: a.def.name,
        skillName: a.def.skillName,
        skillDesc: a.def.skillDesc,
        passiveName: a.def.passiveName,
        passiveDesc: a.def.passiveDesc,
        hp: Math.max(0, Math.round(a.hp)),
        maxHp: Math.round(a.maxHp),
        shield: Math.round(a.shield),
        cooldownRemaining: Math.max(0, Number(a.cooldownRemaining.toFixed(1))),
        cooldownMax: Math.max(2, Number((a.baseCooldown * (1 - cdrTotal)).toFixed(1))),
        alive: a.alive,
        buffed:
          a.atkBuffTimer > 0 || a.spdBuffTimer > 0 || a.defBuffTimer > 0 || a.critBuffTimer > 0,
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
      totalDamageDealt: Math.round(sim.totalDamageDealt),
      teamHpPct: Math.round((allyHpTotal / allyMaxTotal) * 100),
      enemyTeamHpPct: Math.round((enemyHpTotal / enemyMaxTotal) * 100),
      pvpOutcome: sim.pvpOutcome,
      victoryOutcome: sim.victoryOutcome,
      endlessOutcome: sim.endlessOutcome,
    });
  }, [isPvPMode, isTrainingMode, mode, stage.waves.length]);

  const spawnWave = useCallback(
    (waveIdx: number, w: number, h: number) => {
      const sim = simRef.current;
      if (!sim) return;
      const groundTop = h * 0.48;
      const groundBot = h * 0.74;
      const spawned: EnemyActor[] = [];

      const buildPetEnemySquad = (
        specs: ReturnType<typeof extractSquadSpecs>,
        biscuitLevel = 0,
        scaleHp = 1.0,
        scaleAtk = 1.0
      ) => {
        specs.forEach((spec, idx) => {
          const aDef = getAnimalDef(spec.id);
          const stats = computeAnimalStats(aDef, spec.level, biscuitLevel, spec.awakening ?? 0);
          const isTank = aDef.role === 'tank';
          const laneT = ((idx % 5) + 0.5) / 5;
          const spawnY = groundTop + laneT * (groundBot - groundTop);
          const spawnX = w * (isTank ? 0.66 : 0.78) - (idx % 2) * 20;
          const maxHp = Math.max(120, Math.round(stats.maxHp * scaleHp));
          spawned.push({
            uid: sim.nextEnemyUid++,
            id: aDef.id,
            name: `${aDef.name} Lv.${spec.level}`,
            behavior: aDef.range > 120 ? 'ranged' : 'rusher',
            x: spawnX,
            y: spawnY,
            hp: maxHp,
            maxHp,
            atk: Math.max(6, Math.round(stats.atk * scaleAtk)),
            defStat: stats.def,
            attackSpeed: stats.attackSpeed,
            range: aDef.range,
            moveSpeed: stats.moveSpeed,
            goldDrop: 0,
            sizeScale: 1.05,
            accentColor: aDef.accentColor,
            attackTimer: 0.45 + idx * 0.14,
            flashTimer: 0,
            lungeTimer: 0,
            slowTimer: 0,
            slowPct: 0,
            stunTimer: 0,
            poisonTimer: 0,
            poisonDps: 0,
            armorBreakPct: 0,
            atkDebuffPct: 0,
            markedPct: 0,
            debuffTimer: 0,
            telegraphTimer: 0,
            telegraphMax: 0.65,
            telegraphTargetX: 0,
            telegraphTargetY: 0,
            enraged: false,
            alive: true,
            koTimer: 0,
          });
        });
      };

      if (isPvPMode) {
        const opp = pvpOpponent ?? DOJO_OPPONENTS[0];
        buildPetEnemySquad(
          opp.squad,
          opp.biscuitLevel ?? 0,
          mode === 'pvp_ranked' ? 1.15 : 1.0,
          mode === 'pvp_ranked' ? 0.96 : 0.85
        );
      } else if (isTrainingMode) {
        const preset = trainingPresetRef.current;
        if (preset === 'mirror_squad') {
          buildPetEnemySquad(extractSquadSpecs(progress), progress.petBiscuitLevel ?? 0, 1.6, 0.35);
        } else if (preset === 'boss_dummy') {
          const bossDef = getMonsterDef('void_emperor');
          spawned.push({
            uid: sim.nextEnemyUid++,
            id: bossDef.id,
            name: 'Bia Hư Không Tập Luyện',
            behavior: 'boss',
            x: w * 0.72,
            y: (groundTop + groundBot) * 0.5,
            hp: 120000,
            maxHp: 120000,
            atk: 20,
            defStat: 18,
            attackSpeed: 0.7,
            range: 185,
            moveSpeed: 38,
            goldDrop: 0,
            sizeScale: 1.35,
            accentColor: '#e879f9',
            attackTimer: 1.0,
            flashTimer: 0,
            lungeTimer: 0,
            slowTimer: 0,
            slowPct: 0,
            stunTimer: 0,
            poisonTimer: 0,
            poisonDps: 0,
            armorBreakPct: 0,
            atkDebuffPct: 0,
            markedPct: 0,
            debuffTimer: 0,
            telegraphTimer: 0,
            telegraphMax: 0.85,
            telegraphTargetX: 0,
            telegraphTargetY: 0,
            enraged: false,
            alive: true,
            koTimer: 0,
          });
        } else if (preset === 'forest_pack') {
          const packIds = ['goblin', 'skeleton', 'shadow_knight', 'mushroom'];
          packIds.forEach((mId, idx) => {
            const mDef = getMonsterDef(mId);
            const laneT = ((idx % 5) + 0.5) / 5;
            spawned.push({
              uid: sim.nextEnemyUid++,
              id: mDef.id,
              name: `${mDef.name} (Tập)`,
              behavior: mDef.behavior,
              x: w * 0.68 + (idx % 2) * 34,
              y: groundTop + laneT * (groundBot - groundTop),
              hp: 16000,
              maxHp: 16000,
              atk: 10,
              defStat: 8,
              attackSpeed: 0.75,
              range: mDef.range,
              moveSpeed: mDef.moveSpeed * 0.65,
              goldDrop: 0,
              sizeScale: 1.05,
              accentColor: mDef.accentColor,
              attackTimer: 0.8,
              flashTimer: 0,
              lungeTimer: 0,
              slowTimer: 0,
              slowPct: 0,
              stunTimer: 0,
              poisonTimer: 0,
              poisonDps: 0,
              armorBreakPct: 0,
              atkDebuffPct: 0,
              markedPct: 0,
              debuffTimer: 0,
              telegraphTimer: 0,
              telegraphMax: 0.75,
              telegraphTargetX: 0,
              telegraphTargetY: 0,
              enraged: false,
              alive: true,
              koTimer: 0,
            });
          });
        } else {
          // Default 'steel_dummy'
          const titan = getMonsterDef('titan_boss');
          spawned.push({
            uid: sim.nextEnemyUid++,
            id: titan.id,
            name: 'Bia Thép Thử Sát Thương',
            behavior: 'bruiser',
            x: w * 0.71,
            y: (groundTop + groundBot) * 0.5,
            hp: 45000,
            maxHp: 45000,
            atk: 8,
            defStat: 10,
            attackSpeed: 0.5,
            range: 95,
            moveSpeed: 30,
            goldDrop: 0,
            sizeScale: 1.25,
            accentColor: '#38bdf8',
            attackTimer: 1.4,
            flashTimer: 0,
            lungeTimer: 0,
            slowTimer: 0,
            slowPct: 0,
            stunTimer: 0,
            poisonTimer: 0,
            poisonDps: 0,
            armorBreakPct: 0,
            atkDebuffPct: 0,
            markedPct: 0,
            debuffTimer: 0,
            telegraphTimer: 0,
            telegraphMax: 0.75,
            telegraphTargetX: 0,
            telegraphTargetY: 0,
            enraged: false,
            alive: true,
            koTimer: 0,
          });
        }
      } else {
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

        let totalIdx = 0;

        for (const group of enemiesList) {
          const mDef = getMonsterDef(group.monsterId);
          for (let c = 0; c < group.count; c++) {
            const laneT = ((totalIdx % 5) + 0.5) / 5;
            const spawnY = groundTop + laneT * (groundBot - groundTop);
            const spawnX = Math.min(w * 0.94, w * 0.64 + (Math.floor(totalIdx / 5) * 64) + (c % 2) * 24);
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
              atkDebuffPct: 0,
              markedPct: 0,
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
      }

      sim.enemies = spawned;

      // Reposition alive allies smoothly on left formation & apply start-of-wave cards + faction wave heal
      const aliveAllies = sim.allies.filter((a) => a.alive);
      const hasKoiAlive = aliveAllies.some((a) => a.def.passiveKind === 'koi_lucky_tide');
      if (waveIdx > 0 && hasKoiAlive && !isPvPMode && !isTrainingMode) {
        sim.battleGold += 3;
      }
      aliveAllies.forEach((a, idx) => {
        const isTank = a.def.role === 'tank';
        const laneT = ((idx % 5) + 0.5) / 5;
        a.x = w * (isTank ? 0.34 : 0.23) + (idx % 2) * 22;
        a.y = groundTop + laneT * (groundBot - groundTop);
        if (waveIdx > 0) {
          const baseHealPct = mode === 'endless' ? 0.1 : 0.05;
          const koiBonusHeal = hasKoiAlive ? 0.08 : 0;
          const totalHealPct = sim.mods.waveHealPct + sim.synergy.waveHealPct + baseHealPct + koiBonusHeal;
          if (totalHealPct > 0) {
            a.hp = Math.min(a.maxHp, a.hp + a.maxHp * totalHealPct);
          }
        }
        if (sim.mods.shieldStartPct > 0) {
          a.shield = Math.max(a.shield, a.maxHp * sim.mods.shieldStartPct);
        }
      });
    },
    [isPvPMode, isTrainingMode, mode, progress, pvpOpponent, stage.id, stage.waves]
  );

  const initBattle = useCallback(() => {
    victoryReportedRef.current = false;
    autoSkillStaggerRef.current = 0;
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
      const innateCritBonus = def.passiveKind === 'maneki_gold_magnet' ? 0.12 : 0;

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
        critChance: Math.min(0.95, stats.critChance + synergy.critPct + innateCritBonus),
        baseCooldown: stats.skillCooldown,
        cooldownRemaining: 0, // Ready at battle start so players can trigger skills right away
        attackTimer: 0.3 + idx * 0.12,
        flashTimer: 0,
        lungeTimer: 0,
        atkBuffTimer: 0,
        atkBuffPct: 0,
        spdBuffTimer: 0,
        spdBuffPct: 0,
        defBuffTimer: 0,
        defBuffPct: 0,
        critBuffTimer: 0,
        critBuffPct: 0,
        invulnTimer: 0,
        attackCount: 0,
        passiveTimer: 0,
        guaranteedCrit: false,
        fireStacks: 0,
        alive: true,
        koTimer: 0,
      };
    });

    const initialPhase: BattlePhase =
      mode === 'endless' || isPvPMode || isTrainingMode || skipIntro || stage.storyIntro.length === 0
        ? 'fighting'
        : 'story_intro';
    const initialBiome: BiomeTheme =
      mode === 'endless'
        ? ENDLESS_BIOMES[0]
        : mode === 'pvp_ranked'
          ? 'citadel'
          : mode === 'pvp_casual'
            ? 'meadow'
            : mode === 'training'
              ? 'forest'
              : stage.biome;

    simRef.current = {
      phase: initialPhase,
      waveIndex: 0,
      currentBiome: initialBiome,
      battleGold: 0,
      kills: 0,
      totalDamageDealt: 0,
      elapsedSec: 0,
      time: 0,
      hitstop: 0,
      trauma: 0,
      revivesUsed: 0,
      hachiwareSavedOnce: false,
      comboChainCount: 0,
      comboChainTimer: 0,
      comboBannerText: '',
      comboBannerTimer: 0,
      skillCutIn: null,
      froggyMistTimer: 3.2,
      capybaraZenTimer: 1.0,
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
        shooterSlotIdx: 0,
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
  }, [isPvPMode, isTrainingMode, mode, progress.owned, progress.petBiscuitLevel, progress.squad, skipIntro, spawnWave, stage.biome, stage.storyIntro.length, syncHudNow]);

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

  const handleEnemyDefeated = useCallback((sim: NonNullable<typeof simRef.current>, enemy: EnemyActor) => {
    if (!enemy.alive) return;
    enemy.alive = false;
    enemy.koTimer = 0.35;
    sim.kills += 1;
    sim.battleGold += enemy.goldDrop;
    audioEngine.playSfx('coin');
    emitParticles(enemy.x, enemy.y, 14, '#fbbf24', 120, 160);
    emitText(enemy.x, enemy.y - 26, `+${enemy.goldDrop} Vàng`, '#fbbf24', 1.05);
  }, []);

  const applySkillDamageToEnemy = useCallback(
    (
      sim: NonNullable<typeof simRef.current>,
      actor: AllyActor | null,
      enemy: EnemyActor,
      rawAtk: number,
      opts?: {
        armorIgnorePct?: number;
        critChance?: number;
        forceCrit?: boolean;
      }
    ) => {
      if (!enemy.alive) return { damage: 0, isCrit: false };
      const armorIgnore = Math.min(1, Math.max(0, opts?.armorIgnorePct ?? 0));
      const effDef = enemy.defStat * (1 - enemy.armorBreakPct) * (1 - armorIgnore);
      const critChance = opts?.forceCrit ? 1 : (opts?.critChance ?? 0.15);
      const calc = calculateDamage({
        rawAtk: rawAtk * (1 + enemy.markedPct),
        targetDef: effDef,
        critChance,
        isCritRoll: opts?.forceCrit ? 0 : Math.random(),
        bossMultiplier:
          enemy.behavior === 'boss' || enemy.behavior === 'bruiser'
            ? 1 + sim.mods.bossSlayerPct
            : 1,
      });
      const actualDmg =
        adminModeRef.current && adminOneHitRef.current
          ? Math.max(999999, calc.damage * 100)
          : calc.damage;
      enemy.hp -= actualDmg;
      sim.totalDamageDealt += Math.max(0, actualDmg);
      enemy.flashTimer = 0.09;

      if (actor && actor.alive && sim.mods.lifestealPct > 0) {
        const heal = Math.max(1, Math.round(calc.damage * sim.mods.lifestealPct * 0.5));
        actor.hp = Math.min(actor.maxHp, actor.hp + heal);
      }
      if (calc.isCrit && actor?.def.passiveKind === 'maneki_gold_magnet' && Math.random() < 0.4) {
        sim.battleGold += 2;
        emitText(enemy.x, enemy.y - 34, '+2V Lộc!', '#fbbf24', 0.95);
      }
      if (enemy.hp <= 0 && enemy.alive) {
        handleEnemyDefeated(sim, enemy);
      }
      return { damage: actualDmg >= 99999 ? actualDmg : calc.damage, isCrit: calc.isCrit };
    },
    [handleEnemyDefeated]
  );

  // Trigger an animal's active special skill!
  const triggerSkill = useCallback(
    (slotIdx: number) => {
      const sim = simRef.current;
      if (!sim || sim.phase !== 'fighting') return;
      const actor = sim.allies.find((a) => a.slotIdx === slotIdx);
      if (!actor || !actor.alive || actor.cooldownRemaining > 0) return;

      // Combo Chain: casting skills within 4.5s builds chain bonus!
      if (sim.comboChainTimer > 0) {
        sim.comboChainCount += 1;
      } else {
        sim.comboChainCount = 1;
      }
      sim.comboChainTimer = 4.5;
      const chainBonus = computeComboChainBonus(sim.comboChainCount);
      if (chainBonus.chainCount >= 2) {
        sim.comboBannerText = chainBonus.label;
        sim.comboBannerTimer = 2.4;
        if (chainBonus.bonusGold > 0) {
          sim.battleGold += chainBonus.bonusGold;
        }
      }

      // Kitsune Ma Hỏa passive adds up to +30% skill power!
      const kitsuneStackBonus =
        actor.def.passiveKind === 'kitsune_spirit_fire' ? actor.fireStacks * 0.05 : 0;
      const skillMult =
        (1 + sim.mods.skillPowerPct + sim.synergy.skillPowerPct + kitsuneStackBonus) *
        chainBonus.skillMult;

      const maxCd = Math.max(
        2,
        actor.baseCooldown * (1 - Math.min(0.65, sim.mods.cdrPct + sim.synergy.cdrPct))
      );
      actor.cooldownRemaining = maxCd;
      actor.lungeTimer = 0.28;
      sim.trauma = Math.min(1, sim.trauma + 0.32);

      const aliveAllies = sim.allies.filter((a) => a.alive);
      const aliveEnemies = sim.enemies.filter((e) => e.alive);
      const maxRight = typeof window !== 'undefined' ? window.innerWidth - 70 : 1150;

      // Passive Koi Lucky Tide bonus on any skill cast by Koi!
      if (actor.def.passiveKind === 'koi_lucky_tide') {
        sim.battleGold += 3;
        emitText(actor.x, actor.y - 38, '+3V Thủy Triều!', '#fbbf24', 0.95);
      }

      emitVfx('nova', actor.x, actor.y, 48, actor.def.accentColor);
      emitText(actor.x, actor.y - 38, actor.def.skillName.toUpperCase(), '#fef08a', 1.15);
      sim.skillCutIn = {
        spriteId: actor.def.id,
        petName: actor.def.name,
        skillName: actor.def.skillName,
        accentColor: actor.def.accentColor,
        timer: 1.55,
        maxTimer: 1.55,
      };

      switch (actor.def.skillKind) {
        case 'shield_team': {
          audioEngine.playSfx('buff');
          aliveAllies.forEach((ally) => {
            const shieldAmt = Math.round(ally.maxHp * 0.28 * skillMult);
            ally.shield += shieldAmt;
            ally.defBuffPct = Math.max(ally.defBuffPct, 0.25);
            ally.defBuffTimer = Math.max(ally.defBuffTimer, 5);
            emitVfx('ring', ally.x, ally.y, 44, '#fbbf24');
            emitText(ally.x, ally.y - 18, `+${shieldAmt} Khiên`, '#fde047', 1);
          });
          // Frontline cleave around Shiba
          aliveEnemies
            .filter((en) => Math.hypot(en.x - actor.x, en.y - actor.y) < 190)
            .forEach((en) => {
              const { damage } = applySkillDamageToEnemy(sim, actor, en, actor.atk * 1.2 * skillMult, {
                critChance: actor.critChance,
              });
              emitVfx('slash', en.x, en.y, 38, '#fbbf24');
              emitText(en.x, en.y - 16, `-${damage}`, '#fde047', 1);
            });
          break;
        }
        case 'arrow_rain': {
          audioEngine.playSfx('skill');
          sim.hitstop = 0.04;
          aliveEnemies.forEach((en) => {
            const { damage, isCrit } = applySkillDamageToEnemy(
              sim,
              actor,
              en,
              actor.atk * 2.2 * skillMult,
              { critChance: actor.critChance + sim.mods.critPct }
            );
            if (en.alive) {
              en.slowTimer = Math.max(en.slowTimer, 3.5);
              en.slowPct = Math.max(en.slowPct, 0.35);
              en.markedPct = Math.max(en.markedPct, 0.15);
              en.debuffTimer = Math.max(en.debuffTimer, 4);
            }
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
            ally.defBuffPct = Math.max(ally.defBuffPct, 0.15);
            ally.defBuffTimer = Math.max(ally.defBuffTimer, 4);
            emitParticles(ally.x, ally.y, 10, '#4ade80', 70, -40);
            emitVfx('ring', ally.x, ally.y, 42, '#4ade80');
            emitText(ally.x, ally.y - 16, `+${healAmt} HP`, '#4ade80', 1.1);
          });
          break;
        }
        case 'buff_team': {
          audioEngine.playSfx('buff');
          aliveAllies.forEach((ally) => {
            ally.atkBuffTimer = Math.max(ally.atkBuffTimer, 6);
            ally.atkBuffPct = Math.max(ally.atkBuffPct, 0.35 * skillMult);
            ally.spdBuffTimer = Math.max(ally.spdBuffTimer, 6);
            ally.spdBuffPct = Math.max(ally.spdBuffPct, 0.35 * skillMult);
            emitParticles(ally.x, ally.y, 9, '#facc15', 85, -30);
            emitVfx('ring', ally.x, ally.y, 44, '#facc15');
            emitText(ally.x, ally.y - 16, '+Công & Tốc!', '#fde047', 1);
          });
          // Acoustic soundwave pushback
          aliveEnemies.forEach((en) => {
            const { damage } = applySkillDamageToEnemy(sim, actor, en, actor.atk * 1.15 * skillMult, {
              critChance: actor.critChance,
            });
            if (en.alive) en.x = Math.min(maxRight, en.x + 28);
            emitText(en.x, en.y - 14, `♪ -${damage}`, '#fde047', 0.95);
          });
          break;
        }
        case 'debuff_enemies': {
          audioEngine.playSfx('debuff');
          aliveEnemies.forEach((en) => {
            const { damage } = applySkillDamageToEnemy(sim, actor, en, actor.atk * 1.4 * skillMult, {
              critChance: actor.critChance,
            });
            if (en.alive) {
              en.debuffTimer = Math.max(en.debuffTimer, 5.5);
              en.armorBreakPct = Math.max(en.armorBreakPct, 0.35);
              en.atkDebuffPct = Math.max(en.atkDebuffPct, 0.25);
              en.poisonTimer = Math.max(en.poisonTimer, 5.5);
              en.poisonDps = Math.max(en.poisonDps, Math.round(actor.atk * 0.7 * skillMult));
            }
            emitParticles(en.x, en.y, 10, '#c084fc', 95, 90);
            emitVfx('ring', en.x, en.y, 40, '#a855f7');
            emitText(en.x, en.y - 16, `ĐỘC -${damage}`, '#d8b4fe', 1);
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
            const { damage } = applySkillDamageToEnemy(sim, actor, en, actor.atk * 1.8 * skillMult, {
              critChance: actor.critChance,
            });
            if (en.alive) {
              en.stunTimer = Math.max(en.stunTimer, 2.2);
              en.x = Math.min(maxRight, en.x + 36);
            }
            emitVfx('ring', en.x, en.y, 48, '#38bdf8');
            emitText(en.x, en.y - 14, `CHOÁNG! -${damage}`, '#7dd3fc', 1.05);
          });
          break;
        }
        case 'meteor_aoe': {
          audioEngine.playSfx('skill');
          sim.hitstop = 0.06;
          sim.trauma = 0.65;
          // 3 distinct maple-fire meteors across enemy formation + heavy AoE burn
          const sortedX = [...aliveEnemies].sort((a, b) => a.x - b.x);
          for (let m = 0; m < 3; m++) {
            const anchor = sortedX[Math.min(sortedX.length - 1, Math.floor((m / 3) * sortedX.length))];
            if (anchor) {
              emitVfx('meteor', anchor.x + (m - 1) * 28, anchor.y + (m % 2 === 0 ? -12 : 12), 72, '#ef4444');
              emitVfx('beam', anchor.x + (m - 1) * 22, anchor.y, 38, '#f97316');
            }
          }
          aliveEnemies.forEach((en) => {
            const { damage, isCrit } = applySkillDamageToEnemy(
              sim,
              actor,
              en,
              actor.atk * 3.1 * skillMult,
              { critChance: actor.critChance + sim.mods.critPct }
            );
            if (en.alive) {
              en.poisonTimer = Math.max(en.poisonTimer, 4);
              en.poisonDps = Math.max(en.poisonDps, Math.round(actor.atk * 0.55 * skillMult));
            }
            emitVfx('meteor', en.x, en.y, 65, '#ef4444');
            emitParticles(en.x, en.y, 14, '#f97316', 150, 120);
            emitText(en.x, en.y - 18, `THIÊN THẠCH -${damage}${isCrit ? '!' : ''}`, '#fca5a5', 1.25);
          });
          break;
        }
        case 'crit_dash': {
          audioEngine.playSfx('crit');
          sim.hitstop = 0.05;
          actor.critBuffPct = Math.max(actor.critBuffPct, 0.4);
          actor.critBuffTimer = Math.max(actor.critBuffTimer, 5);
          // True 4 rapid dash-slashes into the strongest living enemies!
          for (let hitIdx = 0; hitIdx < 4; hitIdx++) {
            const target = sim.enemies
              .filter((e) => e.alive)
              .sort((a, b) => b.hp - a.hp)[0];
            if (!target) break;
            const { damage } = applySkillDamageToEnemy(
              sim,
              actor,
              target,
              actor.atk * 0.85 * skillMult,
              { forceCrit: true }
            );
            const ox = (hitIdx - 1.5) * 14;
            const oy = (hitIdx % 2 === 0 ? -10 : 10);
            emitVfx('slash', target.x + ox, target.y + oy, 46, hitIdx === 3 ? '#fde047' : '#38bdf8');
            emitParticles(target.x, target.y, 6, '#e2e8f0', 145, 75);
            emitText(target.x + ox, target.y - 18 - hitIdx * 10, `⚡-${damage}!`, '#38bdf8', hitIdx === 3 ? 1.25 : 1.0);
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
            emitText(ally.x, ally.y - 16, '-45% Hồi Chiêu!', '#fbbf24', 1);
          });
          // Lightning anvil hammer strike on front enemy
          const front = [...aliveEnemies].sort((a, b) => a.x - b.x)[0];
          if (front) {
            const { damage } = applySkillDamageToEnemy(sim, actor, front, actor.atk * 1.5 * skillMult, {
              critChance: actor.critChance,
            });
            emitVfx('beam', front.x, front.y, 42, '#f59e0b');
            emitText(front.x, front.y - 20, `BÚA SÉT -${damage}`, '#fde047', 1.15);
          }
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
            emitText(en.x, en.y - 14, 'Thư Giãn Chậm!', '#fde047', 0.95);
          });
          break;
        }
        case 'koi_wave': {
          audioEngine.playSfx('heal');
          sim.hitstop = 0.04;
          aliveAllies.forEach((ally) => {
            const healAmt = Math.round(ally.maxHp * 0.22 * skillMult);
            ally.hp = Math.min(ally.maxHp, ally.hp + healAmt);
            ally.spdBuffTimer = Math.max(ally.spdBuffTimer, 5);
            ally.spdBuffPct = Math.max(ally.spdBuffPct, 0.25 * skillMult);
            emitParticles(ally.x, ally.y, 10, '#38bdf8', 85, -35);
            emitVfx('ring', ally.x, ally.y, 44, '#38bdf8');
            emitText(ally.x, ally.y - 16, `+${healAmt} HP & Tốc!`, '#7dd3fc', 1.05);
          });
          aliveEnemies.forEach((en) => {
            const { damage } = applySkillDamageToEnemy(sim, actor, en, actor.atk * 1.4 * skillMult, {
              critChance: actor.critChance + sim.mods.critPct,
            });
            emitParticles(en.x, en.y, 8, '#fb923c', 110, 90);
            emitText(en.x, en.y - 14, `-${damage}`, '#fbbf24', 1);
          });
          break;
        }
        case 'puffer_thorns': {
          audioEngine.playSfx('buff');
          sim.hitstop = 0.04;
          aliveAllies.forEach((ally) => {
            const shieldAmt = Math.round(ally.maxHp * 0.3 * skillMult);
            ally.shield += shieldAmt;
            emitVfx('ring', ally.x, ally.y, 46, '#fde047');
            emitText(ally.x, ally.y - 16, `+${shieldAmt} Khiên Gai`, '#fde047', 1);
          });
          aliveEnemies.forEach((en) => {
            const { damage } = applySkillDamageToEnemy(sim, actor, en, actor.atk * 1.75 * skillMult, {
              critChance: actor.critChance,
            });
            if (en.alive) {
              en.x = Math.min(maxRight, en.x + 58);
              en.slowTimer = Math.max(en.slowTimer, 2.5);
              en.slowPct = Math.max(en.slowPct, 0.25);
            }
            emitParticles(en.x, en.y, 9, '#facc15', 130, 120);
            emitText(en.x, en.y - 16, `ĐẨY LÙI -${damage}`, '#fef08a', 1.05);
          });
          break;
        }
        case 'octopus_ink': {
          audioEngine.playSfx('debuff');
          aliveEnemies.forEach((en) => {
            const { damage } = applySkillDamageToEnemy(sim, actor, en, actor.atk * 1.9 * skillMult, {
              critChance: actor.critChance + sim.mods.critPct,
            });
            if (en.alive) {
              en.debuffTimer = Math.max(en.debuffTimer, 5.5);
              en.armorBreakPct = Math.max(en.armorBreakPct, 0.4);
              en.atkDebuffPct = Math.max(en.atkDebuffPct, 0.3);
              en.slowTimer = Math.max(en.slowTimer, 5.5);
              en.slowPct = Math.max(en.slowPct, 0.3);
            }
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
            const { damage } = applySkillDamageToEnemy(
              sim,
              actor,
              mainTarget,
              actor.atk * 3.3 * skillMult,
              { armorIgnorePct: 0.7, forceCrit: true }
            );
            emitVfx('slash', mainTarget.x, mainTarget.y, 58, '#fbbf24');
            emitParticles(mainTarget.x, mainTarget.y, 16, '#f43f5e', 150, 110);
            emitText(mainTarget.x, mainTarget.y - 22, `KẸP NÁT -${damage}!`, '#fde047', 1.3);
          }
          aliveEnemies.forEach((en) => {
            if (mainTarget && en.uid === mainTarget.uid) return;
            const { damage } = applySkillDamageToEnemy(sim, actor, en, actor.atk * 1.4 * skillMult, {
              critChance: actor.critChance,
            });
            if (en.alive) en.stunTimer = Math.max(en.stunTimer, 1.2);
            emitText(en.x, en.y - 14, `CHOÁNG -${damage}`, '#fb7185', 1);
          });
          break;
        }
        case 'penguin_blizzard': {
          audioEngine.playSfx('debuff');
          sim.hitstop = 0.04;
          aliveEnemies.forEach((en) => {
            const { damage, isCrit } = applySkillDamageToEnemy(
              sim,
              actor,
              en,
              actor.atk * 1.85 * skillMult,
              { critChance: actor.critChance + sim.mods.critPct }
            );
            if (en.alive) {
              en.slowTimer = Math.max(en.slowTimer, 5.0);
              en.slowPct = Math.max(en.slowPct, 0.45);
              en.stunTimer = Math.max(en.stunTimer, en.behavior === 'boss' ? 1.0 : 1.3);
            }
            emitVfx('frost', en.x, en.y, 44, '#7dd3fc');
            emitParticles(en.x, en.y, 10, '#e0f2fe', 95, 60);
            emitText(en.x, en.y - 16, `ĐÓNG BĂNG -${damage}${isCrit ? '!' : ''}`, '#bae6fd', 1.05);
          });
          break;
        }
        case 'maneki_fortune': {
          audioEngine.playSfx('coin');
          sim.battleGold += 12;
          emitVfx('coin', actor.x, actor.y - 14, 52, '#fbbf24');
          emitText(actor.x, actor.y - 36, '+12 Vàng Chiêu Tài!', '#fbbf24', 1.2);
          aliveAllies.forEach((ally) => {
            ally.atkBuffTimer = Math.max(ally.atkBuffTimer, 6);
            ally.atkBuffPct = Math.max(ally.atkBuffPct, 0.35 * skillMult);
            ally.critBuffTimer = Math.max(ally.critBuffTimer, 6);
            ally.critBuffPct = Math.max(ally.critBuffPct, 0.25);
            emitParticles(ally.x, ally.y, 10, '#fbbf24', 90, -35);
            emitVfx('coin', ally.x, ally.y, 38, '#fbbf24');
          });
          aliveEnemies.forEach((en) => {
            const { damage } = applySkillDamageToEnemy(sim, actor, en, actor.atk * 1.65 * skillMult, {
              critChance: actor.critChance + 0.25,
            });
            emitVfx('coin', en.x, en.y, 38, '#fbbf24');
            emitText(en.x, en.y - 16, `MƯA XU -${damage}`, '#fde047', 1.05);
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
            const { damage } = applySkillDamageToEnemy(sim, actor, en, actor.atk * 2.2 * skillMult, {
              critChance: actor.critChance,
            });
            if (en.alive) en.stunTimer = Math.max(en.stunTimer, 2.4);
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
          actor.fireStacks = 0;
          emitVfx('nova', actor.x, actor.y, 58, '#fb7185');
          emitText(actor.x, actor.y - 18, `+${selfHeal} HP`, '#fb7185', 1.05);
          aliveEnemies.forEach((en) => {
            const { damage, isCrit } = applySkillDamageToEnemy(
              sim,
              actor,
              en,
              actor.atk * 3.6 * skillMult,
              { armorIgnorePct: 0.4, critChance: actor.critChance + sim.mods.critPct }
            );
            if (en.alive) {
              en.poisonTimer = Math.max(en.poisonTimer, 5);
              en.poisonDps = Math.max(en.poisonDps, Math.round(actor.atk * 0.85 * skillMult));
            }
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
            const { damage } = applySkillDamageToEnemy(
              sim,
              actor,
              en,
              actor.atk * 4.2 * skillMult,
              { armorIgnorePct: 0.5, forceCrit: true }
            );
            if (en.alive) en.stunTimer = Math.max(en.stunTimer, 2.5);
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
            ally.defBuffTimer = Math.max(ally.defBuffTimer, 6);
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
            const { damage, isCrit } = applySkillDamageToEnemy(
              sim,
              actor,
              en,
              actor.atk * 2.9 * skillMult,
              { critChance: actor.critChance + sim.mods.critPct }
            );
            if (en.alive) {
              en.stunTimer = Math.max(en.stunTimer, 2.3);
              en.x = Math.min(maxRight, en.x + 42);
            }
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
            ally.spdBuffTimer = Math.max(ally.spdBuffTimer, 5);
            ally.spdBuffPct = Math.max(ally.spdBuffPct, 0.45 * skillMult);
            ally.critBuffTimer = Math.max(ally.critBuffTimer, 5);
            ally.critBuffPct = Math.max(ally.critBuffPct, 0.25);
            emitVfx('star', ally.x, ally.y, 42, '#fde047');
          });
          aliveEnemies.forEach((en, eIdx) => {
            const { damage, isCrit } = applySkillDamageToEnemy(
              sim,
              actor,
              en,
              actor.atk * 3.9 * skillMult,
              { critChance: actor.critChance + sim.mods.critPct + 0.15 }
            );
            if (en.alive) {
              en.slowTimer = Math.max(en.slowTimer, 4);
              en.slowPct = Math.max(en.slowPct, 0.4);
            }
            emitVfx(eIdx % 2 === 0 ? 'nova' : 'star', en.x, en.y, 62, eIdx % 2 === 0 ? '#fde047' : '#f472b6');
            emitParticles(en.x, en.y, 18, '#fef08a', 170, 115);
            emitText(en.x, en.y - 20, `YAHA! -${damage}${isCrit ? '!' : ''}`, '#fde047', 1.3);
          });
          break;
        }
      }

      syncHudNow();
    },
    [applySkillDamageToEnemy, syncHudNow]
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
          ally.spdBuffTimer = Math.max(ally.spdBuffTimer, 5);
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
          const { damage, isCrit } = applySkillDamageToEnemy(
            sim,
            null,
            en,
            95 + leadAtk * 2.6,
            { armorIgnorePct: 0.35, critChance: 0.25 }
          );
          if (en.alive) {
            en.slowTimer = Math.max(en.slowTimer, 3.5);
            en.slowPct = Math.max(en.slowPct, 0.35);
          }
          emitVfx('beam', en.x, en.y, 60, '#f97316');
          emitVfx('star', en.x, en.y, 58, '#fde047');
          emitParticles(en.x, en.y, 14, '#fb923c', 155, 110);
          emitText(en.x, en.y - 20, `SAO BĂNG -${damage}${isCrit ? '!' : ''}`, '#fde047', 1.25);
        });
      }
      syncHudNow();
    },
    [applySkillDamageToEnemy, syncHudNow]
  );

  // Initialize battle when stage or mode changes
  useEffect(() => {
    initBattle();
    audioEngine.playTheme(mode === 'endless' ? ENDLESS_BIOMES[0] : stage.biome);
    return () => {
      // Stop biome music when leaving arena
    };
  }, [initBattle, mode, stage.biome]);

  // Keyboard shortcuts: 1-5 for pet skills, Q/E for commander spells, A for Auto-Skill, P/Escape for pause, M for mute
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const sim = simRef.current;
      if (!sim) return;
      if (e.key >= '1' && e.key <= '5') {
        triggerSkill(Number(e.key) - 1);
      } else if (e.key === 'a' || e.key === 'A') {
        setAutoSkill((prev) => !prev);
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

        if (sim.comboChainTimer > 0) {
          sim.comboChainTimer = Math.max(0, sim.comboChainTimer - dt);
          if (sim.comboChainTimer === 0) {
            sim.comboChainCount = 0;
          }
        }
        if (sim.comboBannerTimer > 0) {
          sim.comboBannerTimer = Math.max(0, sim.comboBannerTimer - rawDt);
        }
        if (sim.skillCutIn) {
          sim.skillCutIn.timer = Math.max(0, sim.skillCutIn.timer - rawDt);
          if (sim.skillCutIn.timer <= 0) {
            sim.skillCutIn = null;
          }
        }

        const aliveAllies = sim.allies.filter((a) => a.alive);
        const aliveEnemies = sim.enemies.filter((e) => e.alive);
        const hasHamsterAlive = aliveAllies.some((a) => a.def.passiveKind === 'hamster_overclock');
        const cdrRate = hasHamsterAlive ? 1.12 : 1;

        // Auto-Skill [A] staggered execution
        if (autoSkillRef.current && aliveEnemies.length > 0) {
          autoSkillStaggerRef.current = Math.max(0, autoSkillStaggerRef.current - dt);
          if (autoSkillStaggerRef.current <= 0) {
            const readyAlly = aliveAllies.find((a) => a.cooldownRemaining <= 0);
            if (readyAlly) {
              autoSkillStaggerRef.current = 0.45;
              triggerSkill(readyAlly.slotIdx);
            }
          }
        }

        // Froggy Pond Mist passive (every 4s heals lowest HP ally 5%)
        const hasFroggyAlive = aliveAllies.some((a) => a.def.passiveKind === 'froggy_pond_mist');
        if (hasFroggyAlive && aliveAllies.length > 0) {
          sim.froggyMistTimer -= dt;
          if (sim.froggyMistTimer <= 0) {
            sim.froggyMistTimer = 4.0;
            const lowest = [...aliveAllies].sort((x, y) => x.hp / x.maxHp - y.hp / y.maxHp)[0];
            if (lowest && lowest.hp < lowest.maxHp) {
              const mistHeal = Math.max(4, Math.round(lowest.maxHp * 0.05));
              lowest.hp = Math.min(lowest.maxHp, lowest.hp + mistHeal);
              emitVfx('ring', lowest.x, lowest.y, 32, '#34d399');
              emitText(lowest.x, lowest.y - 22, `+${mistHeal} Sương`, '#6ee7b7', 0.9);
            }
          }
        }

        // Capybara Zen Aura passive (every 1s heals all alive allies 1.8% HP)
        const hasCapyAlive = aliveAllies.some((a) => a.def.passiveKind === 'capybara_zen_aura');
        if (hasCapyAlive && aliveAllies.length > 0) {
          sim.capybaraZenTimer -= dt;
          if (sim.capybaraZenTimer <= 0) {
            sim.capybaraZenTimer = 1.0;
            for (const ally of aliveAllies) {
              if (ally.hp < ally.maxHp) {
                const zenHeal = Math.max(2, Math.round(ally.maxHp * 0.018));
                ally.hp = Math.min(ally.maxHp, ally.hp + zenHeal);
              }
            }
          }
        }

        const minX = w * 0.04;
        const maxX = w * 0.96;
        const minY = h * 0.44;
        const maxY = h * 0.78;

        // Update allies
        for (const a of sim.allies) {
          if (!a.alive) {
            if (a.koTimer > 0) a.koTimer = Math.max(0, a.koTimer - dt);
            continue;
          }
          a.cooldownRemaining = Math.max(0, a.cooldownRemaining - dt * cdrRate);
          a.passiveTimer = Math.max(0, a.passiveTimer - dt);
          a.flashTimer = Math.max(0, a.flashTimer - rawDt);
          a.lungeTimer = Math.max(0, a.lungeTimer - dt);
          a.invulnTimer = Math.max(0, a.invulnTimer - dt);

          // Separate non-clobbering buff timers
          if (a.atkBuffTimer > 0) {
            a.atkBuffTimer = Math.max(0, a.atkBuffTimer - dt);
            if (a.atkBuffTimer === 0) a.atkBuffPct = 0;
          }
          if (a.spdBuffTimer > 0) {
            a.spdBuffTimer = Math.max(0, a.spdBuffTimer - dt);
            if (a.spdBuffTimer === 0) a.spdBuffPct = 0;
          }
          if (a.defBuffTimer > 0) {
            a.defBuffTimer = Math.max(0, a.defBuffTimer - dt);
            if (a.defBuffTimer === 0) a.defBuffPct = 0;
          }
          if (a.critBuffTimer > 0) {
            a.critBuffTimer = Math.max(0, a.critBuffTimer - dt);
            if (a.critBuffTimer === 0) a.critBuffPct = 0;
          }

          // Shiba Guardian Oath passive (<45% HP -> Shield 22% & +25% ATK)
          if (
            a.def.passiveKind === 'shiba_guardian_oath' &&
            a.hp < a.maxHp * 0.45 &&
            a.passiveTimer <= 0
          ) {
            a.passiveTimer = 14;
            const sh = Math.round(a.maxHp * 0.22);
            a.shield += sh;
            a.atkBuffTimer = Math.max(a.atkBuffTimer, 6);
            a.atkBuffPct = Math.max(a.atkBuffPct, 0.25);
            emitVfx('ring', a.x, a.y, 44, '#f59e0b');
            emitText(a.x, a.y - 26, `LỜI THỀ! +${sh}`, '#fbbf24', 1.05);
          }

          // Chiikawa Tiny Courage passive (if any ally <50% HP -> rescue heal 10% + team +25% ATK)
          if (a.def.passiveKind === 'chiikawa_tiny_courage' && a.passiveTimer <= 0) {
            const hurtAlly = aliveAllies.find((x) => x.hp < x.maxHp * 0.5);
            if (hurtAlly) {
              a.passiveTimer = 12;
              const heal = Math.round(hurtAlly.maxHp * 0.1);
              hurtAlly.hp = Math.min(hurtAlly.maxHp, hurtAlly.hp + heal);
              for (const x of aliveAllies) {
                x.atkBuffTimer = Math.max(x.atkBuffTimer, 4);
                x.atkBuffPct = Math.max(x.atkBuffPct, 0.25);
              }
              emitVfx('petal', hurtAlly.x, hurtAlly.y, 40, '#f9a8d4');
              emitText(a.x, a.y - 28, 'DŨNG KHÍ! +ATK', '#fbcfe8', 1.05);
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
            a.x = Math.max(minX, Math.min(maxX, a.x + nx * a.moveSpeed * dt));
            a.y = Math.max(minY, Math.min(maxY, a.y + ny * a.moveSpeed * dt));
          } else {
            a.attackTimer -= dt;
            if (a.attackTimer <= 0) {
              const effSpd = a.attackSpeed * (1 + sim.mods.spdPct + sim.synergy.spdPct + a.spdBuffPct);
              a.attackTimer = 1 / Math.max(0.3, effSpd);
              a.lungeTimer = 0.14;
              a.attackCount += 1;

              const effAtk = a.atk * (1 + sim.mods.atkPct + a.atkBuffPct);
              const effCrit = a.guaranteedCrit ? 1 : a.critChance + sim.mods.critPct + a.critBuffPct;
              const isBossOrBruiser = target.behavior === 'boss' || target.behavior === 'bruiser';
              const bossMult = isBossOrBruiser ? 1 + sim.mods.bossSlayerPct : 1;

              const armorPen = a.def.passiveKind === 'crab_armor_breaker' ? 0.65 : 1;
              const frostBonus =
                a.def.passiveKind === 'penguin_frostbite' && target.slowTimer > 0 ? 1.2 : 1;

              const { damage: baseCalcDmg, isCrit } = calculateDamage({
                rawAtk: effAtk * frostBonus,
                targetDef: target.defStat * (1 - target.armorBreakPct) * armorPen,
                critChance: effCrit,
                isCritRoll: a.guaranteedCrit ? 0 : Math.random(),
                bossMultiplier: bossMult,
              });
              a.guaranteedCrit = false;

              let damage = Math.round(baseCalcDmg * (1 + target.markedPct));
              if (a.def.passiveKind === 'crab_armor_breaker' && target.behavior === 'boss') {
                damage += Math.min(Math.round(effAtk * 1.5), Math.round(target.maxHp * 0.04));
              }

              // Duck passive: every 5th attack grants +18% Attack Speed to team
              if (a.def.passiveKind === 'duck_tempo_beat' && a.attackCount % 5 === 0) {
                for (const x of aliveAllies) {
                  x.spdBuffTimer = Math.max(x.spdBuffTimer, 2.5);
                  x.spdBuffPct = Math.max(x.spdBuffPct, 0.18);
                }
                emitText(a.x, a.y - 26, '♪ Nhịp Kèn!', '#facc15', 0.95);
              }

              // Usagi passive cooldown haste per basic attack
              if (a.def.passiveKind === 'usagi_hyper_bounce') {
                a.cooldownRemaining = Math.max(0, a.cooldownRemaining - 0.25);
              }

              // Dragon passive: every 3rd attack drops Astral Starburst + cooldown cut
              if (a.def.passiveKind === 'dragon_astral_echo' && a.attackCount % 3 === 0) {
                a.cooldownRemaining = Math.max(0, a.cooldownRemaining - 0.6);
                const burstTargets = sim.enemies
                  .filter((e) => e.alive && Math.hypot(e.x - target.x, e.y - target.y) < 140)
                  .slice(0, 4);
                burstTargets.forEach((bt) => {
                  const { damage: bd } = applySkillDamageToEnemy(sim, a, bt, effAtk * 1.5, {
                    critChance: effCrit,
                  });
                  emitVfx('star', bt.x, bt.y, 38, '#2dd4bf');
                  emitText(bt.x, bt.y - 24, `★-${bd}`, '#5eead4', 1.05);
                });
              }

              // Kungfu Panda passive: every 4th attack triggers Taiji Spin + 10% self shield
              if (a.def.passiveKind === 'panda_iron_belly' && a.attackCount % 4 === 0) {
                const selfSh = Math.round(a.maxHp * 0.1);
                a.shield += selfSh;
                emitVfx('nova', a.x, a.y, 40, '#f8fafc');
                emitText(a.x, a.y - 24, `+${selfSh} Khiên`, '#e2e8f0', 0.95);
                sim.enemies
                  .filter((e) => e.alive && Math.hypot(e.x - target.x, e.y - target.y) < 120)
                  .slice(0, 3)
                  .forEach((bt) => {
                    const { damage: pd } = applySkillDamageToEnemy(sim, a, bt, effAtk * 1.1, {
                      critChance: effCrit,
                    });
                    emitText(bt.x, bt.y - 20, `Cước -${pd}`, '#f8fafc', 1);
                  });
              }

              // Octopus passive: every 4th attack lashes 2 targets & slows 20%
              if (a.def.passiveKind === 'octopus_tentacle_snare' && a.attackCount % 4 === 0) {
                sim.enemies
                  .filter((e) => e.alive && e.uid !== target.uid)
                  .slice(0, 2)
                  .forEach((bt) => {
                    const { damage: od } = applySkillDamageToEnemy(sim, a, bt, effAtk * 0.7, {
                      critChance: effCrit,
                    });
                    if (bt.alive) {
                      bt.slowTimer = Math.max(bt.slowTimer, 2.5);
                      bt.slowPct = Math.max(bt.slowPct, 0.2);
                    }
                    emitVfx('ring', bt.x, bt.y, 26, '#c084fc');
                    emitText(bt.x, bt.y - 16, `Xúc Tu -${od}`, '#d8b4fe', 0.9);
                  });
              }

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
                  proj.shooterSlotIdx = a.slotIdx;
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
          if (e.debuffTimer === 0) {
            e.armorBreakPct = 0;
            e.atkDebuffPct = 0;
            e.markedPct = 0;
          }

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

          const enemyAtkScale = Math.max(0.45, 1 - e.atkDebuffPct);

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
                    rawAtk: e.atk * enemyAtkScale * (e.enraged ? 1.95 : 1.6),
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
            e.x = Math.max(minX, Math.min(maxX, e.x + nx * e.moveSpeed * slowFactor * dt));
            e.y = Math.max(minY, Math.min(maxY, e.y + ny * e.moveSpeed * slowFactor * dt));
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
                  proj.shooterSlotIdx = -1;
                  proj.kind = 'orb';
                  proj.x = e.x - 16;
                  proj.y = e.y - 8;
                  proj.vx = Math.cos(ang) * 345;
                  proj.vy = Math.sin(ang) * 345;
                  proj.targetUid = target.slotIdx;
                  proj.damage = Math.round(
                    e.atk * enemyAtkScale * (e.id === 'slime_king' || e.id === 'mushroom_king' ? 0.65 : 0.85)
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
                  proj.shooterSlotIdx = -1;
                  proj.kind = 'orb';
                  proj.x = e.x - 14;
                  proj.y = e.y - 6;
                  proj.vx = Math.cos(ang) * 340;
                  proj.vy = Math.sin(ang) * 340;
                  proj.targetUid = target.slotIdx;
                  proj.damage = Math.round(e.atk * enemyAtkScale);
                  proj.isCrit = false;
                  proj.color = e.accentColor;
                  proj.size = 7;
                  proj.life = 1.5;
                }
              } else {
                const { damage } = calculateDamage({
                  rawAtk: e.atk * enemyAtkScale,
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
              const attacker =
                sim.allies.find((a) => a.slotIdx === p.shooterSlotIdx) ??
                sim.allies.find((a) => a.alive) ??
                sim.allies[0];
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
          if (isTrainingMode) {
            // In Training mode, auto-revive allies immediately so practice never locks up
            for (const a of sim.allies) {
              a.alive = true;
              a.hp = a.maxHp;
              a.shield = 0;
              a.koTimer = 0;
            }
            syncHudNow();
          } else if (isPvPMode && !victoryReportedRef.current) {
            victoryReportedRef.current = true;
            const res = onPvPFinish?.(false);
            sim.pvpOutcome = res
              ? { won: false, ...res }
              : { won: false, rankDelta: 0, rewardGold: 0, newRankPoints: progress.rankPoints ?? 1000 };
            sim.phase = 'defeat';
            syncBodyState('defeat');
            audioEngine.playSfx('defeat');
            syncHudNow();
          } else {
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
          }
        } else if (!anyEnemyAlive) {
          if (isTrainingMode) {
            // Respawn fresh training dummies automatically after short clear
            spawnWave(0, w, h);
            emitText(w * 0.65, h * 0.45, 'HỒI SINH BIA TẬP!', '#5eead4', 1.25);
            syncHudNow();
          } else if (isPvPMode && !victoryReportedRef.current) {
            victoryReportedRef.current = true;
            const res = onPvPFinish?.(true);
            sim.pvpOutcome = res
              ? { won: true, ...res }
              : { won: true, rankDelta: 0, rewardGold: 0, newRankPoints: progress.rankPoints ?? 1000 };
            sim.phase = 'victory';
            syncBodyState('victory');
            audioEngine.playSfx('victory');
            syncHudNow();
          } else if (mode === 'endless') {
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
      const actualDmg =
        adminModeRef.current && adminOneHitRef.current ? Math.max(999999, damage * 100) : damage;
      enemy.hp -= actualDmg;
      sim.totalDamageDealt += Math.max(0, actualDmg);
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
        `${actualDmg >= 99999 ? '999k!' : `${damage}${isCrit ? '!' : ''}`}`,
        isCrit ? '#fde047' : '#ffffff',
        isCrit ? 1.25 : 0.95
      );

      // Pet on-hit Passive Talents!
      if (attacker.alive) {
        switch (attacker.def.passiveKind) {
          case 'bunny_piercing_shot': {
            if (Math.random() < 0.35 && enemy.alive) {
              const extra = Math.max(4, Math.round(attacker.atk * 0.65));
              enemy.hp -= extra;
              enemy.slowTimer = Math.max(enemy.slowTimer, 2.0);
              enemy.slowPct = Math.max(enemy.slowPct, 0.25);
              emitText(enemy.x, enemy.y - 30, `Xuyên -${extra}`, '#fb923c', 0.85);
            }
            break;
          }
          case 'cat_venom_claw': {
            if (enemy.alive) {
              enemy.debuffTimer = Math.max(enemy.debuffTimer, 3);
              enemy.armorBreakPct = Math.max(enemy.armorBreakPct, 0.12);
              enemy.poisonTimer = Math.max(enemy.poisonTimer, 3);
              enemy.poisonDps = Math.max(enemy.poisonDps, Math.round(attacker.atk * 0.28));
            }
            break;
          }
          case 'redpanda_ember_splash': {
            sim.enemies
              .filter((o) => o.alive && o.uid !== enemy.uid && Math.hypot(o.x - enemy.x, o.y - enemy.y) < 110)
              .slice(0, 2)
              .forEach((n) => {
                const splash = Math.max(3, Math.round(attacker.atk * 0.45));
                n.hp -= splash;
                n.flashTimer = 0.05;
                emitVfx('ring', n.x, n.y, 24, '#ef4444');
                emitText(n.x, n.y - 14, `-${splash}`, '#fca5a5', 0.85);
                if (n.hp <= 0 && n.alive) handleEnemyDefeated(sim, n);
              });
            break;
          }
          case 'penguin_frostbite': {
            if (enemy.alive) {
              enemy.slowTimer = Math.max(enemy.slowTimer, 2.0);
              enemy.slowPct = Math.max(enemy.slowPct, 0.22);
            }
            break;
          }
          case 'maneki_gold_magnet': {
            if (isCrit && Math.random() < 0.4) {
              sim.battleGold += 2;
              emitText(enemy.x, enemy.y - 32, '+2V Lộc!', '#fbbf24', 0.95);
            }
            break;
          }
          case 'kitsune_spirit_fire': {
            attacker.fireStacks = Math.min(6, attacker.fireStacks + 1);
            if (enemy.alive) {
              enemy.poisonTimer = Math.max(enemy.poisonTimer, 3);
              enemy.poisonDps = Math.max(enemy.poisonDps, Math.round(attacker.atk * 0.35));
            }
            break;
          }
          case 'usagi_hyper_bounce': {
            const bounce = sim.enemies.find(
              (o) => o.alive && o.uid !== enemy.uid && Math.hypot(o.x - enemy.x, o.y - enemy.y) < 140
            );
            if (bounce) {
              const bDmg = Math.max(4, Math.round(attacker.atk * 0.55));
              bounce.hp -= bDmg;
              bounce.flashTimer = 0.06;
              emitVfx('star', bounce.x, bounce.y, 22, '#fde047');
              emitText(bounce.x, bounce.y - 16, `Nảy -${bDmg}`, '#fde047', 0.9);
              if (bounce.hp <= 0 && bounce.alive) handleEnemyDefeated(sim, bounce);
            }
            break;
          }
          default:
            break;
        }
      }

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

    const applyDamageToAlly = (
      sim: NonNullable<typeof simRef.current>,
      ally: AllyActor,
      damage: number,
      attacker: EnemyActor | null
    ) => {
      if (!ally.alive || ally.invulnTimer > 0) return;
      if (adminModeRef.current && adminGodModeRef.current) {
        emitText(ally.x, ally.y - 18, 'BẤT TỬ!', '#38bdf8', 0.85);
        return;
      }

      // Fox Shadow Evade passive: 22% dodge + guaranteed crit next strike!
      if (ally.def.passiveKind === 'fox_shadow_evade' && Math.random() < 0.22) {
        ally.guaranteedCrit = true;
        emitText(ally.x, ally.y - 24, 'NÉ ĐÒN!', '#e2e8f0', 1.0);
        return;
      }

      let mitigatedDmg = damage;
      if (ally.def.passiveKind === 'turtle_iron_shell') {
        mitigatedDmg = Math.round(mitigatedDmg * 0.86);
      }
      if (
        attacker?.behavior === 'boss' &&
        sim.allies.some((x) => x.alive && x.def.passiveKind === 'capybara_zen_aura')
      ) {
        mitigatedDmg = Math.round(mitigatedDmg * 0.9);
      }

      let rem = mitigatedDmg;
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

      // Pet defensive thorns passives + Thorns card
      if (attacker && attacker.alive) {
        if (ally.def.passiveKind === 'turtle_iron_shell') {
          const refl = Math.max(3, Math.round(ally.atk * 0.32));
          attacker.hp -= refl;
          emitText(attacker.x, attacker.y - 16, `Mai -${refl}`, '#38bdf8', 0.85);
        } else if (ally.def.passiveKind === 'puffer_spike_armor') {
          const refl = Math.max(3, Math.round(ally.atk * 0.45));
          attacker.hp -= refl;
          attacker.slowTimer = Math.max(attacker.slowTimer, 1.5);
          attacker.slowPct = Math.max(attacker.slowPct, 0.25);
          emitText(attacker.x, attacker.y - 16, `Gai -${refl}`, '#fde047', 0.85);
        }
        if (sim.mods.thornsPct > 0) {
          const refl = Math.max(2, Math.round(mitigatedDmg * sim.mods.thornsPct));
          attacker.hp -= refl;
          emitText(attacker.x, attacker.y - 14, `-${refl}`, '#4ade80', 0.85);
        }
        if (attacker.hp <= 0 && attacker.alive) handleEnemyDefeated(sim, attacker);
      }

      if (ally.hp <= 0) {
        // Hachiware Loyal Shield passive: saves first ally taking lethal damage!
        const hasHachiwareAlive = sim.allies.some(
          (x) => x.alive && x.def.passiveKind === 'hachiware_loyal_shield'
        );
        if (hasHachiwareAlive && !sim.hachiwareSavedOnce) {
          sim.hachiwareSavedOnce = true;
          ally.hp = Math.max(10, Math.round(ally.maxHp * 0.25));
          ally.shield += Math.round(ally.maxHp * 0.2);
          ally.invulnTimer = 1.5;
          audioEngine.playSfx('buff');
          emitVfx('ring', ally.x, ally.y, 52, '#38bdf8');
          emitText(ally.x, ally.y - 28, 'HACHIWARE CHE CHỞ!', '#7dd3fc', 1.2);
        } else if (sim.revivesUsed < sim.mods.reviveCharges) {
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
  }, [applySkillDamageToEnemy, handleEnemyDefeated, isPvPMode, isTrainingMode, mode, onEndlessFinish, onPvPFinish, onStageVictory, progress.rankPoints, progress.unlockedCards, spawnWave, stage.id, stage.storyOutro.length, stage.waves.length, syncHudNow, triggerSkill]);

  const drawBiomeScene = (
    ctx: CanvasRenderingContext2D,
    sim: NonNullable<typeof simRef.current>,
    biome: BiomeTheme,
    w: number,
    h: number,
    realTime: number
  ) => {
    const units: CanvasUnitRender[] = [];
    for (const a of sim.allies) {
      if (!a.alive && a.koTimer <= 0) continue;
      units.push({
        uid: `ally-${a.slotIdx}`,
        spriteId: a.def.id,
        x: a.x,
        y: a.y,
        hp: a.hp,
        maxHp: a.maxHp,
        shield: a.shield,
        alive: a.alive,
        koRatio: a.koTimer / 0.4,
        isLeftTeam: true,
        sizeScale: 1,
        awakening: a.awakening,
        accentColor: a.def.accentColor,
        lungeTimer: a.lungeTimer,
        flashTimer: a.flashTimer,
        atkBuffTimer: a.atkBuffTimer,
        stunTimer: 0,
        slowTimer: 0,
      });
    }
    for (const e of sim.enemies) {
      if (!e.alive && e.koTimer <= 0) continue;
      units.push({
        uid: `enemy-${e.uid}`,
        spriteId: e.id,
        x: e.x,
        y: e.y,
        hp: e.hp,
        maxHp: e.maxHp,
        shield: 0,
        alive: e.alive,
        koRatio: e.koTimer / 0.35,
        isLeftTeam: false,
        sizeScale: e.sizeScale,
        awakening: 0,
        accentColor: e.accentColor,
        lungeTimer: e.lungeTimer,
        flashTimer: e.flashTimer,
        atkBuffTimer: 0,
        stunTimer: e.stunTimer,
        slowTimer: e.slowTimer,
        enraged: e.enraged,
        bossTelegraph:
          e.alive && e.telegraphTimer > 0
            ? {
                x: e.telegraphTargetX,
                y: e.telegraphTargetY,
                progress: 1 - e.telegraphTimer / e.telegraphMax,
              }
            : undefined,
      });
    }

    renderRich128BitArena(ctx, {
      biome,
      w,
      h,
      realTime,
      simTime: sim.time,
      trauma: sim.trauma,
      horizonImg: horizonImgRef.current,
      bgCacheRef,
      ambientWeather: sim.ambientWeather,
      units,
      projectiles: sim.projectiles
        .filter((p) => p.active)
        .map((p) => ({
          kind: p.kind,
          x: p.x,
          y: p.y,
          vx: p.vx,
          vy: p.vy,
          color: p.color,
          size: p.size,
        })),
      vfx: sim.vfx
        .filter((v) => v.active)
        .map((v) => ({
          kind: v.kind,
          x: v.x,
          y: v.y,
          radius: v.radius,
          color: v.color,
          progress: v.life / Math.max(0.01, v.maxLife),
        })),
      particles: sim.particles
        .filter((p) => p.active)
        .map((p) => ({
          x: p.x,
          y: p.y,
          color: p.color,
          size: p.size,
          alpha: Math.max(0, 1 - p.life / Math.max(0.01, p.maxLife)),
        })),
      texts: sim.texts
        .filter((t) => t.active)
        .map((t) => ({
          x: t.x,
          y: t.y,
          text: t.text,
          color: t.color,
          scale: t.scale,
          alpha: Math.max(0, 1 - t.life / Math.max(0.01, t.maxLife)),
        })),
      comboBanner:
        sim.comboBannerTimer > 0 && sim.comboBannerText
          ? { text: sim.comboBannerText, timer: sim.comboBannerTimer }
          : undefined,
      skillCutIn: sim.skillCutIn,
      isPvP: isPvPMode || isTrainingMode,
    });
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
    <div className="relative w-full h-screen overflow-hidden select-none bg-[#0b0e17]">
      <canvas
        ref={canvasRef}
        data-testid="battle-canvas"
        className="absolute inset-0 w-full h-full block"
      />

      {/* TOP 128-BIT HUD CLUSTER */}
      {hud && (
        <div className="fixed inset-x-0 top-0 z-20 p-3 md:p-4 pointer-events-none flex flex-wrap items-start justify-between gap-3">
          {/* Left: Sculpted Stage / PvP / Training Plaque */}
          <div className="pointer-events-auto flex items-center gap-3.5 px-4 py-2.5 rounded-2xl bg-[#0c1120]/94 border border-amber-400/35 shadow-[0_10px_28px_rgba(2,6,23,0.75)]">
            <div>
              <div className="text-[11px] font-mono-num text-amber-300 font-bold">
                {mode === 'endless'
                  ? `Tầng ${hud.waveIndex + 1} · Vô Tận`
                  : mode === 'pvp_ranked'
                    ? `ĐẤU RANK · ${getRankTier(progress.rankPoints ?? 1000).name}`
                    : mode === 'pvp_casual'
                      ? 'ĐẤU THƯỜNG PVP'
                      : mode === 'training'
                        ? 'PHÒNG HUẤN LUYỆN'
                        : `Đợt ${hud.waveIndex + 1}/${hud.totalWaves} · ${getDifficultyDef(progress.difficulty).name}`}
              </div>
              <div className="font-display font-bold text-sm md:text-base text-white">
                {mode === 'endless'
                  ? 'Tháp Thử Thách Vô Tận'
                  : isPvPMode
                    ? `VS ${pvpOpponent?.playerName ?? 'Đối Thủ'}`
                    : isTrainingMode
                      ? 'Thử Đội Hình & Sát Thương'
                      : stage.name}
              </div>
            </div>
            <div className="h-7 w-px bg-slate-700/80" />
            {isTrainingMode ? (
              <div className="font-mono-num text-xs font-bold text-emerald-300">
                <div>ST: {hud.totalDamageDealt.toLocaleString()}</div>
                <div className="text-[11px] text-sky-300">
                  DPS: {Math.round(hud.totalDamageDealt / Math.max(1, hud.elapsedSec)).toLocaleString()}/s
                </div>
              </div>
            ) : (
              <div className="font-mono-num text-sm font-bold text-amber-300 flex items-center gap-1.5">
                <Coins className="w-4 h-4 text-amber-400" />
                +{hud.battleGold}
              </div>
            )}
          </div>

          {/* Center: 5v5 PvP VS Tug Bar OR Boss Health Bar */}
          {isPvPMode ? (
            <div className="pointer-events-none flex-1 max-w-md mx-auto px-4 py-2.5 rounded-2xl bg-[#0c1120]/94 border border-amber-500/45 shadow-[0_10px_28px_rgba(2,6,23,0.75)]">
              <div className="flex items-center justify-between text-xs font-display font-bold mb-1.5">
                <span className="text-emerald-300">{progress.playerName} ({hud.teamHpPct}%)</span>
                <span className="text-amber-300 font-mono-num">VS</span>
                <span className="text-rose-300">{pvpOpponent?.playerName ?? 'Đối thủ'} ({hud.enemyTeamHpPct}%)</span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <div className="h-2.5 rounded-full bg-slate-950 overflow-hidden border border-emerald-800/70">
                  <div
                    className="h-full bg-gradient-to-r from-emerald-500 to-teal-300 transition-[width] duration-100"
                    style={{ width: `${hud.teamHpPct}%` }}
                  />
                </div>
                <div className="h-2.5 rounded-full bg-slate-950 overflow-hidden border border-rose-800/70 flex justify-end">
                  <div
                    className="h-full bg-gradient-to-l from-rose-500 to-orange-400 transition-[width] duration-100"
                    style={{ width: `${hud.enemyTeamHpPct}%` }}
                  />
                </div>
              </div>
            </div>
          ) : hud.boss ? (
            <div className="pointer-events-none flex-1 max-w-md mx-auto px-4 py-2.5 rounded-2xl bg-[#160d18]/92 border border-rose-500/60 shadow-[0_8px_24px_rgba(244,63,94,0.2)]">
              <div className="flex items-center justify-between text-xs font-display font-bold text-rose-200 mb-1">
                <span>
                  {hud.boss.name}{' '}
                  {hud.boss.enraged && <span className="text-amber-300">· CUỒNG NỘ!</span>}
                </span>
                <span className="font-mono-num">
                  {hud.boss.hp}/{hud.boss.maxHp}
                </span>
              </div>
              <div className="h-3 w-full rounded-full bg-slate-950/90 overflow-hidden border border-rose-900/70">
                <div
                  className={`h-full transition-[width] duration-100 rounded-full ${
                    hud.boss.enraged
                      ? 'bg-gradient-to-r from-orange-500 to-amber-400'
                      : 'bg-gradient-to-r from-rose-600 to-rose-400'
                  }`}
                  style={{ width: `${Math.max(0, (hud.boss.hp / hud.boss.maxHp) * 100)}%` }}
                />
              </div>
            </div>
          ) : null}

          {/* Right: Synergy, Combo, Auto-Skill, Speed, Mute, Pause */}
          <div className="pointer-events-auto flex flex-wrap items-center justify-end gap-2 max-w-full">
            {hud.comboChainCount >= 2 && (
              <div
                data-testid="battle-combo-badge"
                className="hidden sm:flex items-center gap-1 px-3 py-2 rounded-xl bg-amber-500/20 border border-amber-400/70 text-xs text-amber-200 font-mono-num font-bold shadow-md"
              >
                <Zap className="w-3.5 h-3.5 text-amber-300" />
                Combo x{hud.comboChainCount}
              </div>
            )}
            {hud.synergyLabel && (
              <div
                data-testid="battle-synergy-badge"
                className="hidden lg:flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#0e1322]/92 border border-emerald-500/45 text-xs text-emerald-300 font-mono-num shadow-md"
              >
                {hud.synergyLabel}
              </div>
            )}
            {hud.pickedCards.length > 0 && (
              <div className="hidden md:flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#0e1322]/92 border border-slate-600/60 text-xs text-sky-300 font-mono-num shadow-md">
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                {hud.pickedCards.length} Thẻ
              </div>
            )}

            <button
              type="button"
              tabIndex={-1}
              data-testid="toggle-auto-skill"
              onClick={(e) => {
                e.currentTarget.blur();
                setAutoSkill((prev) => !prev);
              }}
              aria-label="Bật tắt tự động tung tuyệt chiêu"
              title="Phím [A]: Tự động tung Tuyệt Chiêu khi hồi xong"
              className={`pixel-btn h-10 px-3 rounded-xl border font-display text-xs font-bold cursor-pointer whitespace-nowrap ${
                autoSkill
                  ? 'bg-emerald-500 text-slate-950 border-emerald-200'
                  : 'bg-[#0e1322]/92 text-slate-200 border-slate-600/60'
              }`}
            >
              <Zap className="w-3.5 h-3.5 inline mr-1" />
              Tự Chiêu [A]
            </button>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                setSpeedMult((s) => (s === 1 ? 2 : 1));
              }}
              aria-label="Đổi tốc độ trận đấu"
              className={`pixel-btn h-10 px-3.5 rounded-xl border font-mono-num text-xs font-bold cursor-pointer ${
                speedMult === 2
                  ? 'bg-amber-500 text-slate-950 border-amber-200'
                  : 'bg-[#0e1322]/92 text-slate-200 border-slate-600/60'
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
              className="pixel-btn flex items-center justify-center w-10 h-10 rounded-xl bg-[#0e1322]/92 border border-slate-600/60 text-amber-300 cursor-pointer"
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
              className="pixel-btn flex items-center justify-center w-10 h-10 rounded-xl bg-[#0e1322]/92 border border-slate-600/60 text-slate-100 cursor-pointer"
            >
              <Pause className="w-4 h-4" />
            </button>

            {isTrainingMode && (
              <>
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    const sim = simRef.current;
                    if (!sim) return;
                    sim.rallyCd = 0;
                    sim.meteorCd = 0;
                    sim.totalDamageDealt = 0;
                    sim.elapsedSec = 0.1;
                    for (const a of sim.allies) {
                      a.alive = true;
                      a.hp = a.maxHp;
                      a.cooldownRemaining = 0;
                    }
                    syncHudNow();
                  }}
                  className="pixel-btn h-10 px-3 rounded-xl border border-emerald-400/60 bg-emerald-950/90 text-emerald-200 font-display text-xs font-bold cursor-pointer whitespace-nowrap"
                >
                  Reset Chiêu & HP
                </button>
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    const order: TrainingPresetId[] = ['steel_dummy', 'forest_pack', 'mirror_squad', 'boss_dummy'];
                    const next = order[(order.indexOf(activeTrainingPreset) + 1) % order.length];
                    setActiveTrainingPreset(next);
                    trainingPresetRef.current = next;
                    if (canvasRef.current && simRef.current) {
                      simRef.current.totalDamageDealt = 0;
                      simRef.current.elapsedSec = 0.1;
                      spawnWave(0, canvasRef.current.width, canvasRef.current.height);
                      syncHudNow();
                    }
                  }}
                  className="pixel-btn h-10 px-3 rounded-xl border border-sky-400/60 bg-sky-950/90 text-sky-200 font-display text-xs font-bold cursor-pointer whitespace-nowrap"
                >
                  Đổi Bia ({activeTrainingPreset === 'steel_dummy' ? 'Thép' : activeTrainingPreset === 'forest_pack' ? 'Bầy Quái' : activeTrainingPreset === 'mirror_squad' ? 'Gương' : 'Boss'})
                </button>
              </>
            )}

            <button
              type="button"
              tabIndex={-1}
              data-testid="exit-to-lobby"
              onClick={(e) => {
                e.currentTarget.blur();
                onExitToCamp();
              }}
              aria-label="Thoát ra sảnh"
              className="pixel-btn inline-flex items-center gap-1.5 h-10 px-3.5 rounded-xl bg-[#0e1322]/92 border border-rose-500/50 text-rose-200 font-display font-bold text-xs whitespace-nowrap cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              {isTrainingMode ? 'Kết Thúc Tập' : 'Thoát ra sảnh'}
            </button>
          </div>
        </div>
      )}

      {/* BOTTOM UNIFIED SKILL DOCK: Pet Skills [1-5] + Commander Tactical Spells [Q / E] */}
      {hud && (
        <div className="fixed inset-x-0 bottom-0 z-20 p-3 pointer-events-none flex justify-center">
          <div className="pointer-events-auto flex flex-wrap items-stretch justify-center gap-2.5 max-w-6xl px-3 py-2.5 rounded-2xl bg-[#090d18]/78 border border-slate-700/60 shadow-[0_12px_36px_rgba(2,6,23,0.75)]">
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
                  title={`${a.skillName}: ${a.skillDesc} | Nội tại (${a.passiveName}): ${a.passiveDesc}`}
                  className={`relative overflow-hidden rounded-xl p-2.5 w-40 md:w-44 text-left border transition-all cursor-pointer ${
                    !a.alive
                      ? 'bg-slate-900/90 border-slate-700/60 opacity-45'
                      : ready
                      ? 'bg-gradient-to-b from-[#1e293b]/95 to-[#111827]/95 border-amber-400/80 shadow-[0_0_18px_rgba(251,191,36,0.28)] hover:-translate-y-0.5'
                      : 'bg-[#121828]/95 border-slate-700/70'
                  }`}
                >
                  {/* Cooldown fill sweep */}
                  {a.alive && !ready && (
                    <div
                      className="absolute inset-x-0 bottom-0 bg-slate-950/70 pointer-events-none"
                      style={{ height: `${cdPct}%` }}
                    />
                  )}

                  <div className="relative z-10 flex items-center gap-2.5">
                    <div className="relative shrink-0 w-10 h-10 rounded-xl bg-slate-950/85 border border-slate-700/70 flex items-center justify-center">
                      <PixelSpriteImg spriteId={a.id} alt={a.name} size={36} animate={a.alive} />
                      <span className="absolute -top-1.5 -left-1.5 px-1.5 py-0.5 rounded-md bg-slate-950 border border-slate-500/80 text-[10px] font-mono-num font-bold text-amber-300">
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
                      <div className="mt-1.5 h-1.5 w-full rounded-full bg-slate-950 overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-emerald-500 to-teal-300 rounded-full"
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
              className={`relative overflow-hidden rounded-xl p-2.5 w-36 text-left border cursor-pointer transition-all ${
                hud.tacticalSpells.rallyCd <= 0 && hud.phase === 'fighting'
                  ? 'bg-gradient-to-b from-emerald-900/90 to-emerald-950/95 border-emerald-400/80 text-white shadow-[0_0_16px_rgba(16,185,129,0.22)] hover:-translate-y-0.5'
                  : 'bg-[#121828]/95 border-slate-700/70 text-slate-400'
              }`}
            >
              <div className="flex items-center gap-2">
                <div className="relative w-9 h-9 rounded-xl bg-emerald-900/70 border border-emerald-500/60 flex items-center justify-center shrink-0">
                  <HeartPulse className="w-5 h-5 text-emerald-300" />
                  <span className="absolute -top-1.5 -left-1.5 px-1.5 py-0.5 rounded-md bg-slate-950 border border-emerald-500 text-[10px] font-mono-num font-bold text-emerald-300">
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
              className={`relative overflow-hidden rounded-xl p-2.5 w-36 text-left border cursor-pointer transition-all ${
                hud.tacticalSpells.meteorCd <= 0 && hud.phase === 'fighting'
                  ? 'bg-gradient-to-b from-orange-900/90 to-orange-950/95 border-orange-400/80 text-white shadow-[0_0_16px_rgba(249,115,22,0.25)] hover:-translate-y-0.5'
                  : 'bg-[#121828]/95 border-slate-700/70 text-slate-400'
              }`}
            >
              <div className="flex items-center gap-2">
                <div className="relative w-9 h-9 rounded-xl bg-orange-900/70 border border-orange-500/60 flex items-center justify-center shrink-0">
                  <Flame className="w-5 h-5 text-orange-300" />
                  <span className="absolute -top-1.5 -left-1.5 px-1.5 py-0.5 rounded-md bg-slate-950 border border-orange-500 text-[10px] font-mono-num font-bold text-orange-300">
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

      {/* PVP RESULT MODAL (RANKED & CASUAL) */}
      {(hud?.phase === 'victory' || hud?.phase === 'defeat') && hud.pvpOutcome && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/78 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Kết quả Đấu Trường"
        >
          <div className="pixel-panel w-full max-w-md rounded-2xl p-6 text-center space-y-5 border-2 border-amber-400/50">
            <div>
              <div
                className={`text-xs font-mono-num font-bold ${
                  hud.pvpOutcome.won ? 'text-emerald-300' : 'text-rose-400'
                }`}
              >
                {mode === 'pvp_ranked' ? 'KẾT QUẢ ĐẤU RANK' : 'KẾT QUẢ ĐẤU THƯỜNG'}
              </div>
              <h2 className="font-display text-2xl font-bold text-white mt-1">
                {hud.pvpOutcome.won ? 'Chiến Thắng Rực Rỡ!' : 'Thất Bại Trong Gang Tấc'}
              </h2>
              <p className="text-xs text-slate-300 mt-1">
                Đối thủ: <strong className="text-amber-200">{pvpOpponent?.playerName ?? 'Đối thủ'}</strong>
              </p>
            </div>

            {hud.pvpOutcome.adminExcluded && (
              <div className="p-2.5 rounded-xl bg-amber-950/60 border border-amber-400/50 text-xs text-amber-200">
                Đang bật Admin Mode — Kết quả Rank được cách ly hoàn toàn để bảo vệ công bằng BXH.
              </div>
            )}

            <div className="grid grid-cols-3 gap-2.5 bg-slate-900/90 p-3.5 rounded-xl border border-slate-700 font-mono-num text-xs">
              <div>
                <div className="text-slate-400">Điểm Rank</div>
                <div
                  className={`font-bold text-base ${
                    hud.pvpOutcome.rankDelta > 0
                      ? 'text-emerald-300'
                      : hud.pvpOutcome.rankDelta < 0
                        ? 'text-rose-400'
                        : 'text-slate-300'
                  }`}
                >
                  {hud.pvpOutcome.rankDelta > 0
                    ? `+${hud.pvpOutcome.rankDelta}`
                    : hud.pvpOutcome.rankDelta}
                </div>
              </div>
              <div>
                <div className="text-slate-400">Rank Mới</div>
                <div className="text-amber-300 font-bold text-base">
                  {hud.pvpOutcome.newRankPoints}đ
                </div>
              </div>
              <div>
                <div className="text-slate-400">Vàng Thưởng</div>
                <div className="text-amber-300 font-bold text-base">
                  +{hud.pvpOutcome.rewardGold}V
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => initBattle()}
                className="pixel-btn w-full py-3 rounded-lg bg-amber-500 text-slate-950 font-display font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Tái Đấu Trận Này
              </button>
              <button
                type="button"
                onClick={onExitToCamp}
                className="pixel-btn w-full py-2.5 rounded-lg bg-slate-700 text-white font-display font-semibold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Home className="w-4 h-4" />
                Về Đấu Trường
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

            {hud.victoryOutcome.unlockedCard && (() => {
              const unlockedCardArt = getCardPixelSpriteDataUrl(
                hud.victoryOutcome.unlockedCard.iconKind,
                4
              );
              return (
                <div className="flex items-center gap-3 p-3 rounded-xl bg-sky-950/70 border border-sky-500/60 text-left">
                  <div className="w-12 h-12 rounded-lg bg-slate-950/80 border border-sky-400/40 flex items-center justify-center shrink-0">
                    {unlockedCardArt ? (
                      <img
                        src={unlockedCardArt}
                        alt={hud.victoryOutcome.unlockedCard.name}
                        className="w-10 h-10 object-contain"
                      />
                    ) : (
                      <Sparkles className="w-6 h-6 text-sky-300" />
                    )}
                  </div>
                  <div>
                    <div className="text-xs text-sky-300 font-bold">Mở Khóa Thẻ Bài Mới!</div>
                    <div className="font-display font-bold text-sm text-white">
                      {hud.victoryOutcome.unlockedCard.name}
                    </div>
                  </div>
                </div>
              );
            })()}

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
      {hud?.phase === 'defeat' && !hud.pvpOutcome && (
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
