export interface MiniGamePlayer {
  id: string;
  name: string;
  avatarId: string;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  score: number;
  stunTimer: number;
  isBot: boolean;
  color: string;
}

export interface MiniGameItem {
  id: string;
  kind: 'star' | 'gem' | 'bomb';
  x: number;
  y: number;
  vy: number;
  radius: number;
}

export interface MiniGameRoomState {
  code: string;
  status: 'lobby' | 'playing' | 'finished';
  timeRemaining: number;
  players: MiniGamePlayer[];
  items: MiniGameItem[];
  hostId: string;
}

export interface PublicMiniGameRoomSummary {
  code: string;
  playerCount: number;
  maxPlayers: number;
  status: 'lobby' | 'playing' | 'finished';
}

export const MINIGAME_ARENA_W = 760;
export const MINIGAME_ARENA_H = 420;
export const MINIGAME_DURATION_SEC = 25;

export function computeMiniGamePlacementReward(rankIndex: number, score: number): {
  gold: number;
  tickets: number;
} {
  // Moderated rewards to fight gold inflation while keeping 1-4P mini-game rewarding
  const rankGold = rankIndex === 0 ? 55 : rankIndex === 1 ? 40 : rankIndex === 2 ? 28 : 18;
  const scoreBonus = Math.min(15, Math.floor(Math.max(0, score) / 25) * 2);
  const tickets = rankIndex === 0 ? 2 : 1;
  return {
    gold: rankGold + scoreBonus,
    tickets,
  };
}
