import {
  addInventoryItem,
  normalizeItemName,
  removeInventoryItem,
  removeInventoryItemAt,
} from './survivalItems.ts';
import { resolveActionScene } from './survivalScenes.ts';
import {
  DIFFICULTIES,
  SCENARIOS,
  type DiceRollResult,
  type DifficultyId,
  type GameOutcome,
  type LogEntry,
  type NpcInteraction,
  type ScenarioId,
  type SurvivalState,
  type TurnAIResult,
} from './survivalTypes.ts';

export const MAX_STATUSES = 4;
export const MAX_HISTORY = 6;

export function createInitialState(
  scenarioId: ScenarioId = 'bunker',
  difficultyId: DifficultyId = 'normal'
): SurvivalState {
  const scenario = SCENARIOS[scenarioId] ?? SCENARIOS.bunker;
  const difficulty = DIFFICULTIES[difficultyId] ?? DIFFICULTIES.normal;

  return {
    day: 1,
    maxDays: 10,
    food: scenario.food,
    fuel: scenario.fuel,
    morale: scenario.morale,
    danger: scenario.danger,
    scenario: scenario.id,
    difficulty: difficulty.id,
    statuses: [],
    inventory: [...scenario.starterInventory],
    history: [],
    activeNpc: null,
    isGameOver: false,
  };
}

export function createIntroLogEntry(
  scenarioId: ScenarioId = 'bunker',
  difficultyId: DifficultyId = 'normal'
): LogEntry {
  const scenario = SCENARIOS[scenarioId] ?? SCENARIOS.bunker;
  const difficulty = DIFFICULTIES[difficultyId] ?? DIFFICULTIES.normal;

  return {
    id: `intro-${scenario.id}-${Date.now()}`,
    day: 0,
    action: scenario.name,
    eventText: `Bạn bắt đầu chiến dịch 10 ngày tại ${scenario.name} (Độ khó: ${difficulty.name}). ${scenario.description} Hãy giữ Lương thực, Nhiên liệu và Tinh thần lớn hơn 0 qua từng ngày khắc nghiệt.`,
    diceRollResult: 'NONE',
    foodChange: 0,
    fuelChange: 0,
    moraleChange: 0,
    dangerChange: 0,
    itemAdded: null,
    itemRemoved: null,
    statusAdd: '',
    statusRemove: '',
    npcInteraction: null,
    sceneId: scenario.id === 'gas_station' ? 'expedition' : scenario.id === 'apartment' ? 'scavenge' : 'bunker',
    isIntro: true,
  };
}

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function clampStat(value: number): number {
  return clamp(Math.round(value), 0, 100);
}

export function sanitizeIntChange(raw: unknown, min: number, max: number): number {
  const num = Number(raw);
  if (!Number.isFinite(num)) return 0;
  return clamp(Math.round(num), min, max);
}

function normalizeNullableString(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.toLowerCase() === 'null' || trimmed.toLowerCase() === 'none') {
    return null;
  }
  return trimmed;
}

function normalizeDiceRoll(raw: unknown): DiceRollResult {
  if (typeof raw !== 'string') return 'NONE';
  const upper = raw.trim().toUpperCase();
  if (upper === 'SUCCESS' || upper.includes('SUCCESS') || upper.includes('THÀNH CÔNG')) {
    return 'SUCCESS';
  }
  if (upper === 'FAILURE' || upper.includes('FAILURE') || upper.includes('THẤT BẠI')) {
    return 'FAILURE';
  }
  return 'NONE';
}

function normalizeNpc(raw: unknown): NpcInteraction | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  const name = typeof obj.name === 'string' ? obj.name.trim() : '';
  const dialogue = typeof obj.dialogue === 'string' ? obj.dialogue.trim() : '';
  const mood = typeof obj.mood === 'string' && obj.mood.trim() ? obj.mood.trim() : 'Cảnh giác';
  if (!name || !dialogue) return null;
  return { name, mood, dialogue };
}

export function parseAIResponse(rawText: string): TurnAIResult {
  if (typeof rawText !== 'string' || !rawText.trim()) {
    throw new Error('Phản hồi từ AI rỗng hoặc không hợp lệ.');
  }

  let cleaned = rawText
    .replace(/```json\s*/gi, '')
    .replace(/```/g, '')
    .trim();

  const firstBrace = cleaned.indexOf('{');
  const lastBrace = cleaned.lastIndexOf('}');
  if (firstBrace === -1 || lastBrace === -1 || lastBrace < firstBrace) {
    throw new Error('Không tìm thấy dữ liệu JSON hợp lệ trong phản hồi AI.');
  }

  cleaned = cleaned.slice(firstBrace, lastBrace + 1);

  let parsed: Record<string, unknown>;
  try {
    const decoded = JSON.parse(cleaned);
    if (!decoded || typeof decoded !== 'object' || Array.isArray(decoded)) {
      throw new Error('Cấu trúc JSON không phải đối tượng.');
    }
    parsed = decoded as Record<string, unknown>;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    throw new Error(`Lỗi giải mã JSON từ AI: ${msg}`);
  }

  const eventText = typeof parsed.event_text === 'string' ? parsed.event_text.trim() : '';
  if (!eventText) {
    throw new Error('AI không trả về nội dung diễn biến (event_text).');
  }

  const rawItemAdd = normalizeNullableString(parsed.item_added);
  const rawItemRem = normalizeNullableString(parsed.item_removed);

  return {
    event_text: eventText,
    dice_roll_result: normalizeDiceRoll(parsed.dice_roll_result),
    food_change: sanitizeIntChange(parsed.food_change, -30, 30),
    fuel_change: sanitizeIntChange(parsed.fuel_change, -30, 30),
    morale_change: sanitizeIntChange(parsed.morale_change, -30, 30),
    danger_change: sanitizeIntChange(parsed.danger_change, -20, 20),
    item_added: rawItemAdd ? normalizeItemName(rawItemAdd) : null,
    item_removed: rawItemRem ? normalizeItemName(rawItemRem) : null,
    status_added: normalizeNullableString(parsed.status_added ?? parsed.status_add),
    status_removed: normalizeNullableString(parsed.status_removed ?? parsed.status_remove),
    npc_interaction: normalizeNpc(parsed.npc_interaction),
  };
}

export function applyStatusesUpdate(
  currentStatuses: string[],
  statusAdd: string | null,
  statusRemove: string | null
): string[] {
  let next = [...currentStatuses];

  const rem = (statusRemove ?? '').trim();
  if (rem) {
    const remLower = rem.toLowerCase();
    next = next.filter((item) => item.toLowerCase() !== remLower);
  }

  const add = (statusAdd ?? '').trim();
  if (add) {
    const addLower = add.toLowerCase();
    const exists = next.some((item) => item.toLowerCase() === addLower);
    if (!exists) {
      if (next.length >= MAX_STATUSES) {
        next.shift();
      }
      next.push(add);
    }
  }

  return next;
}

export function classifyStatusTone(statusText: string): 'good' | 'bad' {
  const s = statusText.toLowerCase();
  if (
    /vũ khí|khiên|gia cố|rào chắn|vững chắc|an toàn|tinh thần thép|ấm áp|bảo vệ|tỉnh táo/.test(
      s
    )
  ) {
    return 'good';
  }
  return 'bad';
}

export function getDefeatReasons(state: Pick<SurvivalState, 'food' | 'fuel' | 'morale'>): string[] {
  const reasons: string[] = [];
  if (state.food <= 0) reasons.push('Lương thực cạn kiệt');
  if (state.fuel <= 0) reasons.push('Nhiên liệu cạn kiệt');
  if (state.morale <= 0) reasons.push('Tinh thần suy sụp');
  return reasons;
}

export function getDefeatEpitaph(reasons: string[]): string {
  if (reasons.includes('Lương thực cạn kiệt')) {
    return 'Ngọn đèn dầu tắt lịm bên chiếc bàn trống không. Cái đói kéo dài đã cướp đi hơi thở cuối cùng trước khi bình minh kịp ló rạng.';
  }
  if (reasons.includes('Nhiên liệu cạn kiệt')) {
    return 'Máy sưởi ngừng quay, hơi lạnh tro bụi tràn qua khe cửa thép. Căn hầm chìm vào bóng tối đóng băng vĩnh viễn.';
  }
  return 'Áp lực cô độc và nỗi kinh hoàng ngoài kia đã đánh gục ý chí cuối cùng. Cửa hầm mở toang vào màn đêm vô định.';
}

export function calculateSurvivalScore(
  state: Pick<SurvivalState, 'food' | 'fuel' | 'morale' | 'danger' | 'inventory'>
): number {
  return Math.max(
    0,
    state.food + state.fuel + state.morale + state.inventory.length - state.danger
  );
}

export function getSurvivalRankTitle(score: number): string {
  if (score >= 220) return 'Kẻ Sống Sót Huyền Thoại';
  if (score >= 160) return 'Người Bảo Vệ Kiên Cường';
  if (score >= 100) return 'Chiến Binh Tro Tàn';
  return 'Kẻ Thoát Hiểm May Mắn';
}

export function getStatStateLabel(
  value: number,
  isDanger = false
): { label: string; tone: 'good' | 'warn' | 'critical' } {
  if (isDanger) {
    if (value >= 75) return { label: 'Nguy cấp', tone: 'critical' };
    if (value >= 50) return { label: 'Cảnh giác', tone: 'warn' };
    return { label: 'Kiểm soát', tone: 'good' };
  }
  if (value < 25) return { label: 'Nguy cấp', tone: 'critical' };
  if (value <= 45) return { label: 'Thiếu hụt', tone: 'warn' };
  return { label: 'Ổn định', tone: 'good' };
}

export function resolveTurn(
  prevState: SurvivalState,
  rawAction: string,
  aiResult: TurnAIResult,
  diceRollChance?: number
): {
  nextState: SurvivalState;
  outcome: GameOutcome | null;
  logEntry: LogEntry;
} {
  const action = rawAction.trim();
  const currentDay = prevState.day;
  const scenarioId: ScenarioId =
    prevState.scenario && SCENARIOS[prevState.scenario] ? prevState.scenario : 'bunker';
  const difficultyId: DifficultyId =
    prevState.difficulty && DIFFICULTIES[prevState.difficulty] ? prevState.difficulty : 'normal';
  const diffCfg = DIFFICULTIES[difficultyId];

  const effectiveFoodChange = aiResult.food_change - diffCfg.dailyFoodDrain;
  const effectiveFuelChange = aiResult.fuel_change - diffCfg.dailyFuelDrain;

  const nextFood = clampStat(prevState.food + effectiveFoodChange);
  const nextFuel = clampStat(prevState.fuel + effectiveFuelChange);
  const nextMorale = clampStat(prevState.morale + aiResult.morale_change);
  const nextDanger = clampStat(prevState.danger + aiResult.danger_change);
  const nextStatuses = applyStatusesUpdate(
    prevState.statuses,
    aiResult.status_added,
    aiResult.status_removed
  );

  let nextInventory = removeInventoryItem(prevState.inventory, aiResult.item_removed);
  nextInventory = addInventoryItem(nextInventory, aiResult.item_added);

  const nextHistory = [
    ...prevState.history,
    {
      day: currentDay,
      action,
      result: aiResult.event_text,
    },
  ].slice(-MAX_HISTORY);

  const defeatReasons = getDefeatReasons({
    food: nextFood,
    fuel: nextFuel,
    morale: nextMorale,
  });

  let isGameOver = false;
  let nextDay = currentDay;
  let outcome: GameOutcome | null = null;

  if (defeatReasons.length > 0) {
    isGameOver = true;
    outcome = {
      won: false,
      reasons: defeatReasons,
      daysSurvived: currentDay,
      epitaph: getDefeatEpitaph(defeatReasons),
      message: `Căn cứ sụp đổ ở Ngày ${currentDay}: ${defeatReasons.join(', ')}.`,
    };
  } else if (currentDay >= prevState.maxDays) {
    isGameOver = true;
    const score = calculateSurvivalScore({
      food: nextFood,
      fuel: nextFuel,
      morale: nextMorale,
      danger: nextDanger,
      inventory: nextInventory,
    });
    outcome = {
      won: true,
      reasons: [],
      score,
      rankTitle: getSurvivalRankTitle(score),
      daysSurvived: prevState.maxDays,
      message:
        'Bạn đã kiên cường giữ vững căn cứ vượt qua trọn vẹn 10 ngày tận thế và đón được tín hiệu giải cứu!',
    };
  } else {
    nextDay = currentDay + 1;
  }

  const nextState: SurvivalState = {
    day: nextDay,
    maxDays: prevState.maxDays,
    food: nextFood,
    fuel: nextFuel,
    morale: nextMorale,
    danger: nextDanger,
    scenario: scenarioId,
    difficulty: difficultyId,
    statuses: nextStatuses,
    inventory: nextInventory,
    history: nextHistory,
    activeNpc: isGameOver ? null : aiResult.npc_interaction,
    isGameOver,
  };

  const resolvedScene = resolveActionScene(action, {
    won: Boolean(outcome?.won),
    lost: Boolean(outcome && !outcome.won),
  });

  const drainNote =
    diffCfg.dailyFoodDrain > 0 || diffCfg.dailyFuelDrain > 0
      ? ` (Khắc nghiệt qua ngày: -${diffCfg.dailyFoodDrain} Lương thực, -${diffCfg.dailyFuelDrain} Nhiên liệu)`
      : '';

  const logEntry: LogEntry = {
    id: `day-${currentDay}-${Date.now()}`,
    day: currentDay,
    action,
    eventText: `${aiResult.event_text}${drainNote}`,
    diceRollResult: aiResult.dice_roll_result,
    diceRollChance,
    foodChange: effectiveFoodChange,
    fuelChange: effectiveFuelChange,
    moraleChange: aiResult.morale_change,
    dangerChange: aiResult.danger_change,
    itemAdded: aiResult.item_added,
    itemRemoved: aiResult.item_removed,
    statusAdd: aiResult.status_added ?? '',
    statusRemove: aiResult.status_removed ?? '',
    npcInteraction: aiResult.npc_interaction,
    sceneId: resolvedScene.id,
  };

  return { nextState, outcome, logEntry };
}

export function applyConsumableItemUse(
  prevState: SurvivalState,
  itemIndex: number
): {
  used: boolean;
  requiresRadioAction?: boolean;
  nextState: SurvivalState;
  logEntry?: LogEntry;
} {
  if (prevState.isGameOver) {
    return { used: false, nextState: prevState };
  }
  const rawItem = prevState.inventory[itemIndex];
  if (!rawItem) return { used: false, nextState: prevState };

  const itemName = normalizeItemName(rawItem);
  if (itemName === 'Xà beng / Rìu') {
    return { used: false, nextState: prevState };
  }
  if (itemName === 'Bộ đàm cũ') {
    return { used: false, requiresRadioAction: true, nextState: prevState };
  }

  let foodDelta = 0;
  let fuelDelta = 0;
  let moraleDelta = 0;
  let statusRemoved = '';
  let text = '';

  if (itemName === 'Hộp đồ khô') {
    foodDelta = 20;
    text = 'Bạn mở một hộp đồ khô dự trữ, chia khẩu phần hợp lý giúp bổ sung +20 Lương thực.';
  } else if (itemName === 'Can dầu máy') {
    fuelDelta = 20;
    text = 'Bạn châm thêm dầu máy từ can dự phòng, máy phát chạy êm hơn (+20 Nhiên liệu).';
  } else if (itemName === 'Bộ sơ cứu') {
    moraleDelta = 10;
    const injured = prevState.statuses.find((s) => /bị thương/i.test(s));
    statusRemoved = injured ?? 'Bị thương';
    text = injured
      ? `Bạn dùng Bộ sơ cứu xử lý vết thương, gỡ bỏ trạng thái "${injured}" và ổn định +10 Tinh thần.`
      : 'Bạn kiểm tra lại băng gạc và sát trùng cẩn thận, cảm thấy yên tâm hơn (+10 Tinh thần).';
  } else if (itemName === 'Thuốc an thần') {
    moraleDelta = 25;
    const panic = prevState.statuses.find((s) => /hoảng loạn/i.test(s));
    statusRemoved = panic ?? 'Hoảng loạn';
    text = panic
      ? `Thuốc an thần phát huy tác dụng, xua tan "${panic}" và khôi phục +25 Tinh thần.`
      : 'Bạn uống một liều thuốc an thần nhẹ, đầu óc bình tĩnh trở lại (+25 Tinh thần).';
  } else {
    return { used: false, nextState: prevState };
  }

  const nextStatuses = applyStatusesUpdate(prevState.statuses, null, statusRemoved);
  const nextInventory = removeInventoryItemAt(prevState.inventory, itemIndex);

  const nextState: SurvivalState = {
    ...prevState,
    food: clampStat(prevState.food + foodDelta),
    fuel: clampStat(prevState.fuel + fuelDelta),
    morale: clampStat(prevState.morale + moraleDelta),
    statuses: nextStatuses,
    inventory: nextInventory,
  };

  const logEntry: LogEntry = {
    id: `use-${prevState.day}-${Date.now()}`,
    day: prevState.day,
    action: `Sử dụng: ${itemName}`,
    eventText: text,
    diceRollResult: 'NONE',
    foodChange: foodDelta,
    fuelChange: fuelDelta,
    moraleChange: moraleDelta,
    dangerChange: 0,
    itemAdded: null,
    itemRemoved: itemName,
    statusAdd: '',
    statusRemove: prevState.statuses.some(
      (s) => s.toLowerCase() === statusRemoved.toLowerCase()
    )
      ? statusRemoved
      : '',
    npcInteraction: null,
    sceneId: itemName === 'Bộ sơ cứu' || itemName === 'Thuốc an thần' ? 'medical' : 'rest',
  };

  return { used: true, nextState, logEntry };
}
