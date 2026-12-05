export interface RaidBossDef {
  tier: 1 | 2 | 3 | 4;
  id: string;
  name: string;
  spriteId: string;
  biome: 'meadow' | 'volcano' | 'citadel' | 'abyss';
  maxHp: number;
  atk: number;
  rewardGold: number;
  durationSec: number;
  description: string;
}

export const RAID_BOSSES: RaidBossDef[] = [
  {
    tier: 1,
    id: 'mega_slime',
    name: 'Vua Slime Khổng Lồ',
    spriteId: 'slime',
    biome: 'meadow',
    maxHp: 6500,
    atk: 72,
    rewardGold: 120,
    durationSec: 80,
    description: 'Giáp dày 30%! Đừng chủ quan khi hắn nổi giận dưới 45% máu!',
  },
  {
    tier: 2,
    id: 'lava_imp_lord',
    name: 'Chúa Quỷ Dung Nham',
    spriteId: 'imp',
    biome: 'volcano',
    maxHp: 14500,
    atk: 108,
    rewardGold: 200,
    durationSec: 90,
    description: 'Giáp dung nham 30% & sát thương lửa diện rộng cực rát, cần phá giáp + hồi máu!',
  },
  {
    tier: 3,
    id: 'void_dragon',
    name: 'Hắc Long Đế Vương',
    spriteId: 'dragon_boss',
    biome: 'citadel',
    maxHp: 28000,
    atk: 145,
    rewardGold: 320,
    durationSec: 100,
    description: 'Hơi thở hắc ám cực mạnh! Khi cuồng nộ đòn quét gây sát thương khủng khiếp.',
  },
  {
    tier: 4,
    id: 'abyss_emperor',
    name: 'Hoàng Đế Hư Không',
    spriteId: 'void_emperor',
    biome: 'abyss',
    maxHp: 46000,
    atk: 185,
    rewardGold: 480,
    durationSec: 115,
    description: 'Thử thách tối thượng Tier 4! Giáp dày, đánh nhanh và Cuồng Nộ liên hoàn!',
  },
];

export interface ClubMember {
  playerId: string;
  name: string;
  avatarId: string;
  squadIds: string[];
  power: number;
  damageDealt: number;
  hp: number;
  maxHp: number;
  shield: number;
  isHost: boolean;
  online?: boolean;
  disconnectedAt?: number;
}

export interface ClubChatMessage {
  id: string;
  senderName: string;
  avatarId: string;
  text: string;
  isSystem?: boolean;
  timestamp: number;
}

export interface RaidCombatEvent {
  id: string;
  kind: 'damage' | 'heal' | 'buff' | 'debuff' | 'boss_hit' | 'emote';
  actorName: string;
  label: string;
  value?: number;
  targetPlayerId?: string;
  isBossSkill?: boolean;
  color: string;
  timestamp: number;
}

export interface ClubRoomState {
  code: string;
  name: string;
  bossTier: 1 | 2 | 3 | 4;
  status: 'lobby' | 'raiding' | 'victory' | 'defeat';
  bossHp: number;
  bossMaxHp: number;
  bossChargePct?: number;
  isBossEnraged?: boolean;
  timeRemaining: number;
  comboCount: number;
  teamAtkBuffPct: number;
  bossArmorBreakPct: number;
  members: ClubMember[];
  chat: ClubChatMessage[];
  recentEvents: RaidCombatEvent[];
}

export interface PublicClubSummary {
  code: string;
  name: string;
  memberCount: number;
  bossTier: 1 | 2 | 3 | 4;
  status: 'lobby' | 'raiding' | 'victory' | 'defeat';
}

export interface WorldChatMessage {
  id: string;
  senderName: string;
  avatarId: string;
  clubCode?: string;
  text: string;
  isSystem?: boolean;
  timestamp: number;
}

export interface LeaderboardEntry {
  playerId: string;
  playerName: string;
  avatarId: string;
  bestEndlessFloor: number;
  squadPower: number;
  clubBossKills: number;
  totalKills: number;
  updatedAt: number;
}
