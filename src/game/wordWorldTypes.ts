export type WordMaterial = 'iron' | 'wood' | 'spring' | 'fire' | 'stone' | 'ether';

export type WordShape = 'anvil' | 'bridge' | 'spring' | 'flame' | 'block';

export interface WordSpec {
  word: string;
  normalized: string;
  material: WordMaterial;
  shape: WordShape;
  mass: number;
  bounciness: number;
  flammable: boolean;
  heatSource: boolean;
  deformsSoil: boolean;
  width: number;
  height: number;
  color: string;
  accentColor: string;
  source: 'preset' | 'heuristic' | 'gemini';
  traitLabel: string;
}

export interface WordEntity {
  id: number;
  word: string;
  spec: WordSpec;
  x: number;
  y: number;
  vx: number;
  vy: number;
  width: number;
  height: number;
  grounded: boolean;
  wasGrounded: boolean;
  burning: boolean;
  burnTimer: number;
  maxBurnTime: number;
  springCompress: number;
  squashX: number;
  squashY: number;
  spawnAnim: number;
  slammedOnce: boolean;
  inferredPending?: boolean;
}

export interface SolidRect {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: 'stone' | 'pillar';
}

export interface SoftSoilZone {
  id: string;
  x: number;
  baseY: number;
  w: number;
  bottomY: number;
  colWidth: number;
  depths: number[];
  maxDepth: number;
}

export interface WeakPlatform {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  broken: boolean;
  crackProgress: number;
}

export interface SwitchPad {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  pressed: boolean;
  requiredMass: number;
  targetGateId: string;
}

export interface RuneGate {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  openProgress: number;
  isOpen: boolean;
}

export interface FlammableObstacle {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  burning: boolean;
  burnTimer: number;
  maxBurnTime: number;
  destroyed: boolean;
}

export interface PortalGoal {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface PlayerState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  facing: 1 | -1;
  grounded: boolean;
  wasGrounded: boolean;
  coyoteTimer: number;
  jumpBufferTimer: number;
  walkDistance: number;
  squashX: number;
  squashY: number;
  dead: boolean;
  deathTimer: number;
}

export type ParticleKind = 'dust' | 'spark' | 'ember' | 'smoke' | 'wood' | 'rune';

export interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  kind: ParticleKind;
  gravity: number;
}

export type WorldEventType =
  | 'word_spawn'
  | 'anvil_slam'
  | 'soil_dent'
  | 'spring_bounce'
  | 'fire_ignite'
  | 'wood_shatter'
  | 'switch_press'
  | 'gate_open'
  | 'player_jump'
  | 'player_land'
  | 'player_fall'
  | 'portal_clear';

export interface WorldEvent {
  type: WorldEventType;
  x: number;
  y: number;
  intensity?: number;
}

export interface LevelDef {
  index: number;
  name: string;
  subtitle: string;
  hint: string;
  suggestedWords: string[];
  playerSpawn: { x: number; y: number };
  solids: Omit<SolidRect, never>[];
  softSoils: { id: string; x: number; baseY: number; w: number; bottomY: number; maxDepth?: number }[];
  weakPlatforms: { id: string; x: number; y: number; w: number; h: number }[];
  switches: { id: string; x: number; y: number; w: number; h: number; requiredMass: number; targetGateId: string }[];
  gates: { id: string; x: number; y: number; w: number; h: number }[];
  flammables: { id: string; x: number; y: number; w: number; h: number; maxBurnTime?: number }[];
  portal: PortalGoal;
}

export interface WorldState {
  levelIndex: number;
  levelName: string;
  levelHint: string;
  width: number;
  height: number;
  time: number;
  elapsedPlayTime: number;
  hitstopTimer: number;
  shakeTrauma: number;
  maxActiveWords: number;
  nextWordId: number;
  wordsSpawnedCount: number;
  cleared: boolean;
  failed: boolean;
  player: PlayerState;
  solids: SolidRect[];
  softSoils: SoftSoilZone[];
  weakPlatforms: WeakPlatform[];
  switches: SwitchPad[];
  gates: RuneGate[];
  flammables: FlammableObstacle[];
  portal: PortalGoal;
  words: WordEntity[];
  particles: Particle[];
  particleCursor: number;
  events: WorldEvent[];
}

export type GameScreenState = 'title' | 'playing' | 'paused' | 'gameover';

export interface InputSnapshot {
  left: boolean;
  right: boolean;
  jumpHeld: boolean;
  jumpJustPressed: boolean;
  jumpJustReleased: boolean;
}
