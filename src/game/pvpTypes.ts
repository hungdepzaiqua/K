import type { BiomeTheme } from './data.ts';

export type PvPMode = 'ranked' | 'casual' | 'training' | 'friend';

export type TrainingPresetId = 'steel_dummy' | 'forest_pack' | 'mirror_squad' | 'boss_dummy';

export interface PvPRankTier {
  id: 'bronze' | 'silver' | 'gold' | 'platinum' | 'diamond' | 'master';
  name: string;
  minPoints: number;
  color: string;
  bgColor: string;
  borderColor: string;
}

export interface PvPSquadUnitSpec {
  id: string;
  level: number;
  awakening?: number;
}

export interface PvPOpponentProfile {
  playerId: string;
  playerName: string;
  avatarId: string;
  rankPoints: number;
  pvpWins: number;
  pvpLosses: number;
  squadPower: number;
  biscuitLevel: number;
  squad: PvPSquadUnitSpec[];
  isBot?: boolean;
  title?: string;
}

export interface PvPParticipant {
  playerId: string;
  name: string;
  avatarId: string;
  rankPoints: number;
  squadPower: number;
  biscuitLevel: number;
  squad: PvPSquadUnitSpec[];
  side: 'left' | 'right';
  ready: boolean;
  online: boolean;
}

export interface PvPCombatActor {
  uid: string;
  side: 'left' | 'right';
  slotIdx: number;
  id: string;
  name: string;
  role: string;
  skillName: string;
  accentColor: string;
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
  cooldownRemaining: number;
  cooldownMax: number;
  attackTimer: number;
  lungeTimer: number;
  flashTimer: number;
  atkBuffTimer: number;
  atkBuffPct: number;
  slowTimer: number;
  slowPct: number;
  stunTimer: number;
  alive: boolean;
  awakening: number;
}

export interface PvPProjectile {
  id: string;
  side: 'left' | 'right';
  kind: 'orb' | 'arrow' | 'fire' | 'frost' | 'star';
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  damage: number;
  isCrit: boolean;
  life: number;
}

export interface PvPCombatEvent {
  id: string;
  kind: 'skill' | 'hit' | 'heal' | 'shield' | 'ko';
  side: 'left' | 'right';
  x: number;
  y: number;
  text: string;
  color: string;
  timestamp: number;
}

export interface PvPDuelState {
  timeElapsed: number;
  timeLimit: number;
  biome: BiomeTheme;
  actors: PvPCombatActor[];
  projectiles: PvPProjectile[];
  events: PvPCombatEvent[];
  leftSpellRallyCd: number;
  leftSpellMeteorCd: number;
  rightSpellRallyCd: number;
  rightSpellMeteorCd: number;
  winnerSide: 'left' | 'right' | 'draw' | null;
}

export interface PvPChatMessage {
  id: string;
  senderName: string;
  avatarId: string;
  text: string;
  isSystem?: boolean;
  timestamp: number;
}

export interface PvPRoomState {
  code: string;
  hostId: string;
  fairMode: boolean;
  status: 'lobby' | 'fighting' | 'finished';
  players: PvPParticipant[];
  duel: PvPDuelState | null;
  chat: PvPChatMessage[];
}

export interface PublicPvPRoomSummary {
  code: string;
  hostName: string;
  playerCount: number;
  fairMode: boolean;
  status: 'lobby' | 'fighting' | 'finished';
}
