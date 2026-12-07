export type ElementType =
  | 'electric'
  | 'fire'
  | 'water'
  | 'grass'
  | 'psychic'
  | 'dragon'
  | 'ghost'
  | 'normal'
  | 'steel';

export type Rarity = 'common' | 'rare' | 'epic' | 'legendary';

export type SkillEffectKind =
  | 'damage'
  | 'stun'
  | 'burn'
  | 'heal_self'
  | 'heal_team'
  | 'shield'
  | 'lifesteal'
  | 'armor_break'
  | 'multi_hit';

export interface SkillDef {
  id: string;
  name: string;
  type: ElementType;
  power: number; // 1.0 = normal attack, 1.5 = strong, 2.2 = ultimate
  cooldown: number; // turns
  effect: SkillEffectKind;
  effectChance?: number; // 0..1
  effectValue?: number; // e.g., heal ratio 0.35 or shield ratio 0.3
  description: string;
}

export interface PokemonSpecies {
  id: string;
  dexNumber: number;
  name: string;
  type: ElementType;
  rarity: Rarity;
  baseHp: number;
  baseAtk: number;
  baseDef: number;
  baseSpd: number;
  isStarter?: boolean;
  evolvesTo?: string;
  evolveLevel?: number;
  evolveGold?: number;
  lore: string;
  skills: SkillDef[];
}

export interface OwnedPokemon {
  uid: string;
  speciesId: string;
  level: number;
  exp: number;
  hp: number; // current HP persisted across battles; healed at Nurse Joy or via Potions!
  maxHp: number;
  atk: number;
  def: number;
  spd: number;
  awakening: number; // duplicate bonus stars 0..5
  isShiny?: boolean;
}

export type ItemId =
  | 'potion'
  | 'hyper_potion'
  | 'revive_stone'
  | 'max_revive'
  | 'pokeball'
  | 'greatball'
  | 'ultraball'
  | 'exp_candy';

export interface ShopItemDef {
  id: ItemId;
  name: string;
  category: 'heal' | 'revive' | 'ball' | 'upgrade';
  price: number;
  description: string;
  color: string;
}

export interface QuestDef {
  id: string;
  title: string;
  description: string;
  metric: 'wildKills' | 'catches' | 'stagesCleared' | 'bossKills' | 'heals' | 'arenaWins';
  target: number;
  rewardTickets: number;
  rewardGold: number;
  rewardBalls: number;
}

export interface StageDef {
  id: number;
  name: string;
  biome: BiomeId;
  recommendedLevel: number;
  waves: { speciesId: string; level: number; isBoss?: boolean }[][];
  rewardGold: number;
  rewardTickets: number;
  rewardExp: number;
  description: string;
}

export interface BossDef {
  id: string;
  name: string;
  speciesId: string;
  level: number;
  maxHp: number;
  atk: number;
  def: number;
  biome: BiomeId;
  rewardGold: number;
  rewardTickets: number;
  rewardPotions: number;
  description: string;
}

export type BiomeId =
  | 'town'
  | 'meadow'
  | 'forest'
  | 'lake'
  | 'volcano'
  | 'steel_valley'
  | 'peak';

export interface ZoneDef {
  id: BiomeId;
  name: string;
  subtitle: string;
  accent: string;
  minLevel: number;
  maxLevel: number;
}

export interface WildSpawn {
  uid: string;
  speciesId: string;
  level: number;
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  biome: BiomeId;
  zoneName?: string;
  isBoss?: boolean;
  bossId?: string;
  isShiny?: boolean;
  spawnedAt?: number;
  expiresAt?: number;
}

export interface RareSpawnAlert {
  id: string;
  spawnUid: string;
  speciesId: string;
  speciesName: string;
  rarity: Rarity;
  isBoss?: boolean;
  isShiny?: boolean;
  zoneId: BiomeId;
  zoneName: string;
  x: number;
  y: number;
  directionHint: string;
  expiresAt: number;
  createdAt: number;
}

export interface TreasureChestSpawn {
  uid: string;
  x: number;
  y: number;
  biome: BiomeId;
  zoneName: string;
  kind: 'gold' | 'ticket' | 'supply';
  expiresAt: number;
}

export type NpcCharacterId = 'nurse_joy' | 'shopkeeper' | 'oracle' | 'coach' | 'pet';
export type NpcMood = 'happy' | 'caring' | 'excited' | 'worried' | 'battle' | 'proud';

export interface MapBuilding {
  id: 'nurse_house' | 'shop' | 'gacha_shrine' | 'stage_gate' | 'arena' | 'boss_lair';
  name: string;
  subtitle: string;
  tx: number;
  ty: number;
  tw: number;
  th: number;
  doorTx: number;
  doorTy: number;
  accent: string;
}

export interface CoopMemberSummary {
  playerId: string;
  name: string;
  avatarSpecies: string;
  isHost: boolean;
  x: number;
  y: number;
  dir: 'up' | 'down' | 'left' | 'right';
  ready: boolean;
  squad: OwnedPokemon[];
  emote?: { text: string; ts: number };
}

export interface CoopBattleUnit {
  uid: string;
  ownerId: string;
  ownerName: string;
  speciesId: string;
  name: string;
  type: ElementType;
  level: number;
  hp: number;
  maxHp: number;
  atk: number;
  def: number;
  spd: number;
  shield: number;
  burnTurns: number;
  stunTurns: number;
  cooldowns: Record<string, number>;
}

export interface CoopBattleState {
  mode: 'stage' | 'boss';
  stageId?: number;
  bossId?: string;
  waveIndex: number;
  totalWaves: number;
  allies: CoopBattleUnit[];
  enemies: CoopBattleUnit[];
  activeTurn: 'allies' | 'enemies';
  activeAllyIndex: number;
  logs: string[];
  status: 'fighting' | 'victory' | 'defeat';
  rewardGold: number;
  rewardTickets: number;
}

export interface CoopRoomState {
  code: string;
  hostId: string;
  status: 'explore' | 'battle';
  members: CoopMemberSummary[];
  battle: CoopBattleState | null;
  wildSpawns?: WildSpawn[];
  chests?: TreasureChestSpawn[];
  rareAlerts?: RareSpawnAlert[];
  chat: { id: string; sender: string; text: string; isSystem?: boolean; ts: number }[];
}

export interface PvpDuelState {
  code: string;
  hostId: string;
  status: 'lobby' | 'fighting' | 'finished';
  players: {
    playerId: string;
    name: string;
    side: 'left' | 'right';
    ready: boolean;
    team: CoopBattleUnit[];
    activeIdx: number;
  }[];
  turnSide: 'left' | 'right';
  winnerSide: 'left' | 'right' | null;
  logs: string[];
}

export interface PlayerSave {
  playerId: string;
  playerName: string;
  starterChosen: boolean;
  gold: number;
  tickets: number;
  pityCount: number;
  collection: OwnedPokemon[];
  partyUids: string[]; // up to 4 active slots in solo play
  bag: Record<ItemId, number>;
  stats: {
    wildKills: number;
    catches: number;
    stagesCleared: number;
    bossKills: number;
    heals: number;
    arenaWins: number;
    gachaRolls: number;
  };
  clearedStageIds: number[];
  claimedQuestIds: string[];
  dayTimeCycle: number; // 0..1 ambient time
}
