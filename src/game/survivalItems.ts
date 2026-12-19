export type ItemKind = 'consumable' | 'gear';

export interface SurvivalItemDef {
  name: string;
  kind: ItemKind;
  shortEffect: string;
  description: string;
  iconKey: 'rations' | 'fuel' | 'medkit' | 'sedative' | 'crowbar' | 'radio';
}

export const MAX_INVENTORY_SLOTS = 10;

export const ITEM_CATALOG: Record<string, SurvivalItemDef> = {
  'Hộp đồ khô': {
    name: 'Hộp đồ khô',
    kind: 'consumable',
    shortEffect: '+20 Lương thực',
    description: 'Khẩu phần quân đội nén chân không, bổ sung ngay +20 Lương thực.',
    iconKey: 'rations',
  },
  'Can dầu máy': {
    name: 'Can dầu máy',
    kind: 'consumable',
    shortEffect: '+20 Nhiên liệu',
    description: 'Nhiên liệu dự phòng giúp chạy máy phát và sưởi ấm (+20 Nhiên liệu).',
    iconKey: 'fuel',
  },
  'Bộ sơ cứu': {
    name: 'Bộ sơ cứu',
    kind: 'consumable',
    shortEffect: 'Gỡ Bị thương, +10 Tinh thần',
    description: 'Băng gạc và thuốc sát trùng. Xóa trạng thái "Bị thương" và hồi +10 Tinh thần.',
    iconKey: 'medkit',
  },
  'Thuốc an thần': {
    name: 'Thuốc an thần',
    kind: 'consumable',
    shortEffect: '+25 Tinh thần, gỡ Hoảng loạn',
    description: 'Giúp ổn định tâm lý trong hầm tối. +25 Tinh thần và xóa trạng thái "Hoảng loạn".',
    iconKey: 'sedative',
  },
  'Xà beng / Rìu': {
    name: 'Xà beng / Rìu',
    kind: 'gear',
    shortEffect: 'Bị động: +Tỷ lệ tìm đồ & Thủ',
    description: 'Công cụ phá khóa và tự vệ. Tăng tỷ lệ thành công khi tìm đồ và phòng thủ căn cứ.',
    iconKey: 'crowbar',
  },
  'Bộ đàm cũ': {
    name: 'Bộ đàm cũ',
    kind: 'consumable',
    shortEffect: 'Mở khóa gọi cứu viện / sự kiện ẩn',
    description: 'Máy thu phát sóng ngắn. Kích hoạt để phát tín hiệu cầu cứu hoặc dò tần số ẩn.',
    iconKey: 'radio',
  },
};

const ALIAS_MAP: Array<[RegExp, string]> = [
  [/hộp đồ khô|đồ khô|đồ hộp|khẩu phần|lương khô/i, 'Hộp đồ khô'],
  [/can dầu|dầu máy|can xăng|xăng/i, 'Can dầu máy'],
  [/sơ cứu|y tế|băng gạc|hộp thuốc/i, 'Bộ sơ cứu'],
  [/an thần|thuốc ngủ|thuốc trấn tĩnh/i, 'Thuốc an thần'],
  [/xà beng|rìu|vũ khí|cây sắt/i, 'Xà beng / Rìu'],
  [/bộ đàm|radio|máy phát tín hiệu/i, 'Bộ đàm cũ'],
];

export function normalizeItemName(rawName: string | null | undefined): string {
  const trimmed = typeof rawName === 'string' ? rawName.trim() : '';
  if (!trimmed) return '';
  for (const key of Object.keys(ITEM_CATALOG)) {
    if (key.toLowerCase() === trimmed.toLowerCase()) {
      return key;
    }
  }
  for (const [pattern, canonical] of ALIAS_MAP) {
    if (pattern.test(trimmed)) {
      return canonical;
    }
  }
  return trimmed;
}

export function getItemDefinition(itemName: string): SurvivalItemDef {
  const normalized = normalizeItemName(itemName);
  if (ITEM_CATALOG[normalized]) {
    return ITEM_CATALOG[normalized];
  }
  return {
    name: itemName,
    kind: 'gear',
    shortEffect: 'Vật phẩm đặc biệt',
    description: 'Vật phẩm thu thập được trong khu vực đổ nát.',
    iconKey: 'crowbar',
  };
}

export function addInventoryItem(inventory: string[], rawItem: string | null | undefined): string[] {
  const name = normalizeItemName(rawItem);
  if (!name) return inventory;
  if (inventory.length >= MAX_INVENTORY_SLOTS) {
    return inventory;
  }
  return [...inventory, name];
}

export function removeInventoryItem(inventory: string[], rawItem: string | null | undefined): string[] {
  const name = normalizeItemName(rawItem);
  if (!name) return inventory;
  const idx = inventory.findIndex((entry) => entry.toLowerCase() === name.toLowerCase());
  if (idx === -1) return inventory;
  const next = [...inventory];
  next.splice(idx, 1);
  return next;
}

export function removeInventoryItemAt(inventory: string[], index: number): string[] {
  if (index < 0 || index >= inventory.length) return inventory;
  const next = [...inventory];
  next.splice(index, 1);
  return next;
}

export function computeDiceSuccessChance(
  action: string,
  inventory: string[],
  statuses: string[],
  danger: number,
  difficultyBonus = 0
): number {
  let chance = 65 + difficultyBonus - Math.round((danger - 20) * 0.35);
  const lowerAction = action.toLowerCase();
  const hasWeapon = inventory.some((i) => normalizeItemName(i) === 'Xà beng / Rìu');
  const hasRadio = inventory.some((i) => normalizeItemName(i) === 'Bộ đàm cũ');

  if (hasWeapon && /tìm đồ|lục|cửa|gia cố|đánh|chống|cướp|thú/.test(lowerAction)) {
    chance += 18;
  }
  if (hasRadio && /do thám|radio|tín hiệu|cứu|liên lạc/.test(lowerAction)) {
    chance += 15;
  }

  for (const st of statuses) {
    const s = st.toLowerCase();
    if (/có khiên|gia cố|rào chắn|có vũ khí/.test(s)) chance += 10;
    if (/bị thương|kiệt sức|đói|hoảng loạn/.test(s)) chance -= 12;
  }

  return Math.max(15, Math.min(92, Math.round(chance)));
}
