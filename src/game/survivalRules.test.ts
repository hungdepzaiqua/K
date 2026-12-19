import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyConsumableItemUse,
  applyStatusesUpdate,
  calculateSurvivalScore,
  classifyStatusTone,
  createInitialState,
  createIntroLogEntry,
  getSurvivalRankTitle,
  parseAIResponse,
  resolveTurn,
} from './survivalRules.ts';
import {
  addInventoryItem,
  computeDiceSuccessChance,
  MAX_INVENTORY_SLOTS,
  normalizeItemName,
} from './survivalItems.ts';
import { resolveActionScene } from './survivalScenes.ts';
import {
  appendRunArchiveList,
  buildRunArchiveEntry,
  createSaveFileJson,
  MAX_ARCHIVE_ENTRIES,
  parseImportedSaveFile,
} from './survivalStorage.ts';

test('createInitialState initializes with exact starting values and starter inventory per scenario', () => {
  const s = createInitialState();
  assert.equal(s.day, 1);
  assert.equal(s.maxDays, 10);
  assert.equal(s.food, 60);
  assert.equal(s.fuel, 60);
  assert.equal(s.morale, 60);
  assert.equal(s.danger, 20);
  assert.equal(s.scenario, 'bunker');
  assert.equal(s.difficulty, 'normal');
  assert.deepEqual(s.statuses, []);
  assert.deepEqual(s.inventory, ['Hộp đồ khô', 'Bộ sơ cứu']);
  assert.equal(s.activeNpc, null);
  assert.equal(s.isGameOver, false);

  const gas = createInitialState('gas_station', 'hard');
  assert.equal(gas.food, 40);
  assert.equal(gas.fuel, 85);
  assert.equal(gas.morale, 55);
  assert.equal(gas.danger, 30);
  assert.equal(gas.scenario, 'gas_station');
  assert.equal(gas.difficulty, 'hard');
  assert.deepEqual(gas.inventory, ['Can dầu máy', 'Bộ sơ cứu']);

  const apt = createInitialState('apartment', 'easy');
  assert.equal(apt.food, 80);
  assert.equal(apt.fuel, 40);
  assert.equal(apt.morale, 50);
  assert.equal(apt.danger, 40);
  assert.deepEqual(apt.inventory, ['Hộp đồ khô', 'Xà beng / Rìu']);
});

test('parseAIResponse handles dice_roll_result, nullable item/status fields, and NPC dialogue', () => {
  const raw =
    '```json\n{"event_text":"Bạn đụng độ người lạ trước cửa hầm.","dice_roll_result":"SUCCESS","food_change":40,"fuel_change":"-15","morale_change":10,"danger_change":-25,"item_added":"can dầu máy","item_removed":null,"status_added":"Gia cố vững chắc","status_removed":"null","npc_interaction":{"name":"Lão Minh","mood":"Thân thiện","dialogue":"Tôi có dầu máy cần đổi lấy chút đồ ăn."}}\n```';
  const parsed = parseAIResponse(raw);
  assert.equal(parsed.dice_roll_result, 'SUCCESS');
  assert.equal(parsed.food_change, 30);
  assert.equal(parsed.fuel_change, -15);
  assert.equal(parsed.danger_change, -20);
  assert.equal(parsed.item_added, 'Can dầu máy');
  assert.equal(parsed.item_removed, null);
  assert.equal(parsed.status_added, 'Gia cố vững chắc');
  assert.equal(parsed.status_removed, null);
  assert.equal(parsed.npc_interaction?.name, 'Lão Minh');
});

test('inventory enforces 10-slot cap and item normalization', () => {
  assert.equal(normalizeItemName('can xăng'), 'Can dầu máy');
  assert.equal(normalizeItemName('xà beng'), 'Xà beng / Rìu');
  let inv: string[] = [];
  for (let i = 0; i < 14; i++) {
    inv = addInventoryItem(inv, 'Hộp đồ khô');
  }
  assert.equal(inv.length, MAX_INVENTORY_SLOTS);
});

test('applyConsumableItemUse heals injured status and boosts stats cleanly', () => {
  const s = {
    ...createInitialState(),
    food: 40,
    morale: 40,
    statuses: ['Bị thương'],
    inventory: ['Hộp đồ khô', 'Bộ sơ cứu', 'Xà beng / Rìu'],
  };
  const useFood = applyConsumableItemUse(s, 0);
  assert.equal(useFood.used, true);
  assert.equal(useFood.nextState.food, 60);
  assert.equal(useFood.nextState.inventory.length, 2);

  const useMed = applyConsumableItemUse(useFood.nextState, 0);
  assert.equal(useMed.used, true);
  assert.equal(useMed.nextState.morale, 50);
  assert.deepEqual(useMed.nextState.statuses, []);
});

test('applyStatusesUpdate removes case-insensitively, deduplicates, and caps at 4 FIFO', () => {
  const step1 = applyStatusesUpdate(
    ['Đói bụng', 'Kiệt sức', 'Bị thương nhẹ', 'Hoang mang'],
    'Có khiên tạm',
    'đói BỤNG'
  );
  assert.deepEqual(step1, ['Kiệt sức', 'Bị thương nhẹ', 'Hoang mang', 'Có khiên tạm']);
  assert.equal(classifyStatusTone('Gia cố vững chắc'), 'good');
  assert.equal(classifyStatusTone('Bị thương'), 'bad');
});

test('resolveTurn triggers defeat immediately when any of food/fuel/morale reaches 0', () => {
  const s = { ...createInitialState(), day: 10, food: 15, fuel: 10, morale: 40 };
  const { nextState, outcome, logEntry } = resolveTurn(s, 'Đi tìm đồ', {
    event_text: 'Bão bụi bất ngờ cuốn trôi kho lương thực.',
    dice_roll_result: 'FAILURE',
    food_change: -20,
    fuel_change: -10,
    morale_change: -5,
    danger_change: 10,
    item_added: null,
    item_removed: null,
    status_added: null,
    status_removed: null,
    npc_interaction: null,
  });
  assert.equal(nextState.isGameOver, true);
  assert.equal(outcome?.won, false);
  assert.ok(outcome?.epitaph && outcome.epitaph.length > 10);
  assert.equal(logEntry.sceneId, 'defeat');
});

test('hard difficulty subtracts fixed -5 food and -5 fuel daily drain in resolveTurn', () => {
  const hardStart = createInitialState('gas_station', 'hard'); // food 40, fuel 85
  const { nextState, logEntry } = resolveTurn(hardStart, 'Nghỉ ngơi & Sửa sang', {
    event_text: 'Một đêm gió lạnh thổi qua trạm xăng.',
    dice_roll_result: 'NONE',
    food_change: 0,
    fuel_change: 0,
    morale_change: 5,
    danger_change: 0,
    item_added: null,
    item_removed: null,
    status_added: null,
    status_removed: null,
    npc_interaction: null,
  });
  assert.equal(nextState.food, 35);
  assert.equal(nextState.fuel, 80);
  assert.equal(nextState.scenario, 'gas_station');
  assert.equal(nextState.difficulty, 'hard');
  assert.equal(logEntry.foodChange, -5);
  assert.equal(logEntry.fuelChange, -5);
});

test('resolveTurn triggers victory after completing day 10 alive and calculates exact score + title', () => {
  const s = {
    ...createInitialState(),
    day: 10,
    food: 80,
    fuel: 70,
    morale: 85,
    danger: 15,
    inventory: ['Hộp đồ khô', 'Xà beng / Rìu', 'Bộ đàm cũ'],
  };
  const { nextState, outcome } = resolveTurn(s, 'Gia cố căn cứ', {
    event_text: 'Đội cứu hộ hạ cánh trước cổng hầm.',
    dice_roll_result: 'SUCCESS',
    food_change: 0,
    fuel_change: 0,
    morale_change: 5,
    danger_change: -5,
    item_added: null,
    item_removed: null,
    status_added: null,
    status_removed: null,
    npc_interaction: null,
  });
  assert.equal(nextState.isGameOver, true);
  assert.equal(outcome?.won, true);
  const expected = calculateSurvivalScore({
    food: 80,
    fuel: 70,
    morale: 90,
    danger: 10,
    inventory: ['Hộp đồ khô', 'Xà beng / Rìu', 'Bộ đàm cũ'],
  });
  assert.equal(expected, 80 + 70 + 90 + 3 - 10);
  assert.equal(outcome?.score, expected);
  assert.equal(outcome?.rankTitle, getSurvivalRankTitle(expected));
  assert.equal(outcome?.rankTitle, 'Kẻ Sống Sót Huyền Thoại');
});

test('computeDiceSuccessChance increases with gear and difficulty bonus, and resolveActionScene maps scenes', () => {
  const baseChance = computeDiceSuccessChance('Đi tìm đồ', [], [], 20);
  const easyChance = computeDiceSuccessChance('Đi tìm đồ', [], [], 20, 10);
  const gearedChance = computeDiceSuccessChance('Đi tìm đồ', ['Xà beng / Rìu'], ['Có khiên tạm'], 20);
  assert.equal(easyChance, baseChance + 10);
  assert.ok(gearedChance > baseChance);
  assert.equal(resolveActionScene('Dùng Bộ đàm cũ gọi cứu viện').id, 'radio');
});

test('save file export/import validates schema and rejects corrupt payloads', () => {
  const s = { ...createInitialState('apartment', 'hard'), day: 4 };
  const json = createSaveFileJson({
    state: s,
    logs: [createIntroLogEntry('apartment', 'hard')],
    outcome: null,
  });
  const imported = parseImportedSaveFile(json);
  assert.equal(imported.state.day, 4);
  assert.equal(imported.state.scenario, 'apartment');
  assert.equal(imported.state.difficulty, 'hard');

  assert.throws(() => parseImportedSaveFile('not json'));
  assert.throws(() => parseImportedSaveFile('{"state":{"day":99}}'));
});

test('run archive caps at 10 newest entries', () => {
  let list: ReturnType<typeof buildRunArchiveEntry>[] = [];
  for (let i = 1; i <= 12; i++) {
    const s = { ...createInitialState('bunker', 'normal'), day: 10, food: 50 + i };
    const entry = buildRunArchiveEntry(s, {
      won: true,
      reasons: [],
      score: 150 + i,
      daysSurvived: 10,
      message: `Lượt ${i}`,
    });
    list = appendRunArchiveList(list, entry);
  }
  assert.equal(list.length, MAX_ARCHIVE_ENTRIES);
  assert.equal(list[0].summary, 'Lượt 12');
});
