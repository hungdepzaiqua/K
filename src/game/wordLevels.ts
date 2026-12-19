import type { LevelDef } from './wordWorldTypes';

export const WORLD_WIDTH = 480;
export const WORLD_HEIGHT = 270;

export const DEMO_LEVELS: LevelDef[] = [
  {
    index: 0,
    name: 'Màn 1 · Thung Lũng Lún',
    subtitle: 'Trọng lượng & Nhịp cầu',
    hint: 'Thả "ĐE" làm lún đất mềm & giữ công tắc, rồi bắc "CẦU" qua vực tới cổng sáng.',
    suggestedWords: ['ĐE', 'CẦU', 'ĐÁ'],
    playerSpawn: { x: 34, y: 186 },
    solids: [
      { id: 'l1_start', x: 0, y: 216, w: 112, h: 54, kind: 'stone' },
      { id: 'l1_switch_ledge', x: 184, y: 216, w: 44, h: 54, kind: 'stone' },
      { id: 'l1_end', x: 316, y: 216, w: 164, h: 54, kind: 'stone' },
      { id: 'l1_ceiling_wall', x: 356, y: 108, w: 14, h: 60, kind: 'pillar' },
    ],
    softSoils: [
      {
        id: 'l1_soil',
        x: 112,
        baseY: 210,
        w: 72,
        bottomY: 270,
        maxDepth: 22,
      },
    ],
    weakPlatforms: [],
    switches: [
      {
        id: 'sw1',
        x: 194,
        y: 210,
        w: 22,
        h: 6,
        requiredMass: 3.0,
        targetGateId: 'gate1',
      },
    ],
    gates: [
      {
        id: 'gate1',
        x: 357,
        y: 168,
        w: 12,
        h: 48,
      },
    ],
    flammables: [],
    portal: { x: 432, y: 184, w: 20, h: 32 },
  },
  {
    index: 1,
    name: 'Màn 2 · Rừng Tro & Bệ Yếu',
    subtitle: 'Lửa thiêu & Lực bật',
    hint: 'Đốt rào gai bằng "LỬA", thả "ĐE" sập bệ yếu đè công tắc, rồi bật "LÒ XO" lên thềm cao.',
    suggestedWords: ['LỬA', 'ĐE', 'LÒ XO'],
    playerSpawn: { x: 28, y: 186 },
    solids: [
      { id: 'l2_start', x: 0, y: 216, w: 152, h: 54, kind: 'stone' },
      { id: 'l2_lintel', x: 112, y: 72, w: 18, h: 66, kind: 'pillar' },
      { id: 'l2_pit_floor', x: 152, y: 238, w: 108, h: 32, kind: 'stone' },
      { id: 'l2_mid', x: 260, y: 216, w: 96, h: 54, kind: 'stone' },
      { id: 'l2_high', x: 356, y: 158, w: 124, h: 112, kind: 'stone' },
      { id: 'l2_top_pillar', x: 388, y: 66, w: 14, h: 44, kind: 'pillar' },
    ],
    softSoils: [
      {
        id: 'l2_soil',
        x: 272,
        baseY: 212,
        w: 56,
        bottomY: 270,
        maxDepth: 18,
      },
    ],
    weakPlatforms: [
      {
        id: 'weak2',
        x: 156,
        y: 196,
        w: 100,
        h: 10,
      },
    ],
    switches: [
      {
        id: 'sw2',
        x: 194,
        y: 232,
        w: 24,
        h: 6,
        requiredMass: 3.0,
        targetGateId: 'gate2',
      },
    ],
    gates: [
      {
        id: 'gate2',
        x: 389,
        y: 110,
        w: 12,
        h: 48,
      },
    ],
    flammables: [
      {
        id: 'vine2',
        x: 114,
        y: 138,
        w: 14,
        h: 78,
        maxBurnTime: 1.0,
      },
    ],
    portal: { x: 438, y: 126, w: 20, h: 32 },
  },
  {
    index: 2,
    name: 'Màn 3 · Đỉnh Mộng Tưởng',
    subtitle: 'Tổng hợp từ ngữ',
    hint: 'Bắc "CẦU" qua vực, thả "ĐE" phá bệ giữ công tắc, đốt rào bằng "LỬA" và bật "LÒ XO" lên đỉnh.',
    suggestedWords: ['CẦU', 'ĐE', 'LỬA', 'LÒ XO'],
    playerSpawn: { x: 26, y: 186 },
    solids: [
      { id: 'l3_start', x: 0, y: 216, w: 96, h: 54, kind: 'stone' },
      { id: 'l3_pit_floor', x: 176, y: 238, w: 96, h: 32, kind: 'stone' },
      { id: 'l3_mid', x: 272, y: 212, w: 96, h: 58, kind: 'stone' },
      { id: 'l3_high', x: 368, y: 148, w: 112, h: 122, kind: 'stone' },
      { id: 'l3_top_pillar', x: 300, y: 84, w: 14, h: 80, kind: 'pillar' },
      { id: 'l3_vine_lintel', x: 330, y: 84, w: 18, h: 50, kind: 'pillar' },
    ],
    softSoils: [
      {
        id: 'l3_soil',
        x: 272,
        baseY: 208,
        w: 28,
        bottomY: 270,
        maxDepth: 16,
      },
    ],
    weakPlatforms: [
      {
        id: 'weak3',
        x: 180,
        y: 204,
        w: 88,
        h: 10,
      },
    ],
    switches: [
      {
        id: 'sw3',
        x: 212,
        y: 232,
        w: 24,
        h: 6,
        requiredMass: 3.0,
        targetGateId: 'gate3',
      },
    ],
    gates: [
      {
        id: 'gate3',
        x: 301,
        y: 164,
        w: 12,
        h: 48,
      },
    ],
    flammables: [
      {
        id: 'vine3',
        x: 332,
        y: 134,
        w: 14,
        h: 78,
        maxBurnTime: 1.0,
      },
    ],
    portal: { x: 438, y: 116, w: 20, h: 32 },
  },
];
