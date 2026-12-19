import type { ActionSceneId } from './survivalScenes.ts';

export type DiceRollResult = 'SUCCESS' | 'FAILURE' | 'NONE';

export type ScenarioId = 'bunker' | 'gas_station' | 'apartment';
export type DifficultyId = 'easy' | 'normal' | 'hard';

export interface ScenarioConfig {
  id: ScenarioId;
  name: string;
  description: string;
  food: number;
  fuel: number;
  morale: number;
  danger: number;
  starterInventory: string[];
  aiToneHint: string;
}

export interface DifficultyConfig {
  id: DifficultyId;
  name: string;
  description: string;
  dailyFoodDrain: number;
  dailyFuelDrain: number;
  diceBonus: number;
}

export const SCENARIOS: Record<ScenarioId, ScenarioConfig> = {
  bunker: {
    id: 'bunker',
    name: 'Hầm Trú Ẩn Ngầm',
    description: 'Cân bằng giữa phòng thủ và dự trữ trong căn hầm bê tông kiên cố.',
    food: 60,
    fuel: 60,
    morale: 60,
    danger: 20,
    starterInventory: ['Hộp đồ khô', 'Bộ sơ cứu'],
    aiToneHint: 'Không khí ngột ngạt dưới lòng đất, ưu tiên giữ kín cửa hầm và duy trì máy phát điện.',
  },
  gas_station: {
    id: 'gas_station',
    name: 'Trạm Xăng Hoang Vắng',
    description: 'Giàu nhiên liệu nhưng khan hiếm đồ ăn, dễ bị bọn cướp nhòm ngó.',
    food: 40,
    fuel: 85,
    morale: 55,
    danger: 30,
    starterInventory: ['Can dầu máy', 'Bộ sơ cứu'],
    aiToneHint: 'Bối cảnh trạm xăng gió bụi ngoài xa lộ hoang, dồi dào nhiên liệu nhưng ít thức ăn và dễ lộ dấu vết.',
  },
  apartment: {
    id: 'apartment',
    name: 'Tòa Chung Cư Đổ Nát',
    description: 'Nhiều lương thực bỏ lại nhưng cấu trúc xuống cấp và nguy hiểm cao.',
    food: 80,
    fuel: 40,
    morale: 50,
    danger: 40,
    starterInventory: ['Hộp đồ khô', 'Xà beng / Rìu'],
    aiToneHint: 'Bối cảnh tầng lửng tòa chung cư đổ nát giữa thành phố, dễ lục tìm đồ ăn nhưng nhiều kẻ rình rập và gió lạnh.',
  },
};

export const DIFFICULTIES: Record<DifficultyId, DifficultyConfig> = {
  easy: {
    id: 'easy',
    name: 'Dễ (Thử nghiệm)',
    description: 'Biến cố vừa phải, tỷ lệ xúc xắc +10% và dễ nhặt tài nguyên hơn.',
    dailyFoodDrain: 0,
    dailyFuelDrain: 0,
    diceBonus: 10,
  },
  normal: {
    id: 'normal',
    name: 'Chuẩn (Sinh tồn)',
    description: 'Cân bằng chặt chẽ giữa rủi ro sinh tồn và phần thưởng.',
    dailyFoodDrain: 0,
    dailyFuelDrain: 0,
    diceBonus: 0,
  },
  hard: {
    id: 'hard',
    name: 'Khắc nghiệt',
    description: 'Tiêu hao cố định -5 Lương thực và -5 Nhiên liệu mỗi khi qua ngày mới.',
    dailyFoodDrain: 5,
    dailyFuelDrain: 5,
    diceBonus: -8,
  },
};

export interface NpcInteraction {
  name: string;
  mood: 'Thân thiện' | 'Cảnh giác' | 'Hung dữ' | string;
  dialogue: string;
}

export interface HistoryEntry {
  day: number;
  action: string;
  result: string;
}

export interface SurvivalState {
  day: number;
  maxDays: number;
  food: number;
  fuel: number;
  morale: number;
  danger: number;
  scenario: ScenarioId;
  difficulty: DifficultyId;
  statuses: string[];
  inventory: string[];
  history: HistoryEntry[];
  activeNpc: NpcInteraction | null;
  isGameOver: boolean;
}

export interface TurnAIResult {
  event_text: string;
  dice_roll_result: DiceRollResult;
  food_change: number;
  fuel_change: number;
  morale_change: number;
  danger_change: number;
  item_added: string | null;
  item_removed: string | null;
  status_added: string | null;
  status_removed: string | null;
  npc_interaction: NpcInteraction | null;
}

export interface LogEntry {
  id: string;
  day: number;
  action: string;
  eventText: string;
  diceRollResult: DiceRollResult;
  diceRollChance?: number;
  foodChange: number;
  fuelChange: number;
  moraleChange: number;
  dangerChange: number;
  itemAdded: string | null;
  itemRemoved: string | null;
  statusAdd: string;
  statusRemove: string;
  npcInteraction: NpcInteraction | null;
  sceneId?: ActionSceneId;
  isIntro?: boolean;
}

export interface GameOutcome {
  won: boolean;
  message: string;
  epitaph?: string;
  rankTitle?: string;
  reasons: string[];
  score?: number;
  daysSurvived: number;
}

export interface RunArchiveEntry {
  id: string;
  playedAt: string;
  scenario: ScenarioId;
  scenarioLabel: string;
  difficulty: DifficultyId;
  difficultyLabel: string;
  won: boolean;
  daysSurvived: number;
  resultLabel: string;
  score: number;
  summary: string;
  rankTitle?: string;
}

export interface QuickActionOption {
  id: string;
  label: string;
  hint: string;
  hotkey: string;
}

export const QUICK_ACTIONS: QuickActionOption[] = [
  {
    id: 'scavenge',
    label: 'Đi tìm đồ',
    hint: 'Lục soát khu đổ nát kiếm lương thực, nhiên liệu & vật phẩm',
    hotkey: '1',
  },
  {
    id: 'fortify',
    label: 'Gia cố căn cứ',
    hint: 'Hàn cửa thép, dựng rào chắn giảm độ nguy hiểm',
    hotkey: '2',
  },
  {
    id: 'rest',
    label: 'Nghỉ ngơi & Sửa sang',
    hint: 'Hồi phục tinh thần, sắp xếp kho và gỡ trạng thái xấu',
    hotkey: '3',
  },
  {
    id: 'scout',
    label: 'Do thám xung quanh',
    hint: 'Theo dõi mối đe dọa, phát hiện NPC hoặc cơ hội ẩn',
    hotkey: '4',
  },
];
