import type { WordMaterial, WordShape, WordSpec } from './wordWorldTypes';

export const QUICK_WORD_CHIPS = ['ĐE', 'CẦU', 'LÒ XO', 'LỬA', 'ĐÁ'] as const;

export function normalizeWordKey(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/\s+/g, ' ');
}

interface PresetEntry {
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
  traitLabel: string;
}

const PRESET_MAP: Record<string, PresetEntry> = {
  de: {
    material: 'iron',
    shape: 'anvil',
    mass: 6.5,
    bounciness: 0.05,
    flammable: false,
    heatSource: false,
    deformsSoil: true,
    width: 22,
    height: 16,
    color: '#4e5568',
    accentColor: '#98a4be',
    traitLabel: 'Sắt nặng · Lún đất · Đè công tắc',
  },
  anvil: {
    material: 'iron',
    shape: 'anvil',
    mass: 6.5,
    bounciness: 0.05,
    flammable: false,
    heatSource: false,
    deformsSoil: true,
    width: 22,
    height: 16,
    color: '#4e5568',
    accentColor: '#98a4be',
    traitLabel: 'Sắt nặng · Lún đất · Đè công tắc',
  },
  cau: {
    material: 'wood',
    shape: 'bridge',
    mass: 1.6,
    bounciness: 0.08,
    flammable: true,
    heatSource: false,
    deformsSoil: false,
    width: 98,
    height: 10,
    color: '#6b4735',
    accentColor: '#b5845d',
    traitLabel: 'Nhịp gỗ · Bắc qua vực · Dễ cháy',
  },
  go: {
    material: 'wood',
    shape: 'bridge',
    mass: 1.5,
    bounciness: 0.1,
    flammable: true,
    heatSource: false,
    deformsSoil: false,
    width: 64,
    height: 12,
    color: '#754e38',
    accentColor: '#c28e64',
    traitLabel: 'Thanh gỗ · Đứng lên được · Dễ cháy',
  },
  bridge: {
    material: 'wood',
    shape: 'bridge',
    mass: 1.6,
    bounciness: 0.08,
    flammable: true,
    heatSource: false,
    deformsSoil: false,
    width: 98,
    height: 10,
    color: '#6b4735',
    accentColor: '#b5845d',
    traitLabel: 'Nhịp gỗ · Bắc qua vực · Dễ cháy',
  },
  'lo xo': {
    material: 'spring',
    shape: 'spring',
    mass: 1.4,
    bounciness: 1.55,
    flammable: false,
    heatSource: false,
    deformsSoil: false,
    width: 20,
    height: 14,
    color: '#3f7c78',
    accentColor: '#88e0d0',
    traitLabel: 'Đàn hồi cao · Bật nảy lên cao',
  },
  spring: {
    material: 'spring',
    shape: 'spring',
    mass: 1.4,
    bounciness: 1.55,
    flammable: false,
    heatSource: false,
    deformsSoil: false,
    width: 20,
    height: 14,
    color: '#3f7c78',
    accentColor: '#88e0d0',
    traitLabel: 'Đàn hồi cao · Bật nảy lên cao',
  },
  lua: {
    material: 'fire',
    shape: 'flame',
    mass: 0.5,
    bounciness: 0.12,
    flammable: false,
    heatSource: true,
    deformsSoil: false,
    width: 16,
    height: 16,
    color: '#d96432',
    accentColor: '#ffcb6b',
    traitLabel: 'Nguồn nhiệt · Đốt cháy gỗ & dây gai',
  },
  fire: {
    material: 'fire',
    shape: 'flame',
    mass: 0.5,
    bounciness: 0.12,
    flammable: false,
    heatSource: true,
    deformsSoil: false,
    width: 16,
    height: 16,
    color: '#d96432',
    accentColor: '#ffcb6b',
    traitLabel: 'Nguồn nhiệt · Đốt cháy gỗ & dây gai',
  },
  da: {
    material: 'stone',
    shape: 'block',
    mass: 4.5,
    bounciness: 0.05,
    flammable: false,
    heatSource: false,
    deformsSoil: true,
    width: 20,
    height: 18,
    color: '#4a475c',
    accentColor: '#8783a3',
    traitLabel: 'Khối đá nặng · Đè bệ & làm bậc nhảy',
  },
  nang: {
    material: 'stone',
    shape: 'block',
    mass: 5.2,
    bounciness: 0.04,
    flammable: false,
    heatSource: false,
    deformsSoil: true,
    width: 22,
    height: 18,
    color: '#3f3d52',
    accentColor: '#7e799e',
    traitLabel: 'Vật nặng · Lực nén lớn',
  },
  dem: {
    material: 'spring',
    shape: 'spring',
    mass: 1.0,
    bounciness: 1.35,
    flammable: true,
    heatSource: false,
    deformsSoil: false,
    width: 26,
    height: 12,
    color: '#5c4b7d',
    accentColor: '#b79fe3',
    traitLabel: 'Đệm êm · Bật nhẹ · Dễ cháy',
  },
  bong: {
    material: 'spring',
    shape: 'spring',
    mass: 0.8,
    bounciness: 1.45,
    flammable: false,
    heatSource: false,
    deformsSoil: false,
    width: 18,
    height: 16,
    color: '#516a8c',
    accentColor: '#98c1f5',
    traitLabel: 'Đàn hồi · Bật nảy',
  },
};

export function resolveWordSpecLocal(rawInput: string): WordSpec {
  const cleaned = rawInput.trim().slice(0, 18);
  const displayWord = cleaned.toUpperCase() || 'TỪ';
  const normalized = normalizeWordKey(cleaned);

  const exact = PRESET_MAP[normalized];
  if (exact) {
    return {
      word: displayWord,
      normalized,
      ...exact,
      source: 'preset',
    };
  }

  // Keyword heuristics for Vietnamese & English freeform words
  if (/(sat|thep|chi|ta|bua|chuy|khoi|nang|rock|iron|metal|lead|stone|weight|heavy)/.test(normalized)) {
    return {
      word: displayWord,
      normalized,
      material: 'iron',
      shape: 'anvil',
      mass: 5.5,
      bounciness: 0.05,
      flammable: false,
      heatSource: false,
      deformsSoil: true,
      width: 22,
      height: 16,
      color: '#4e5568',
      accentColor: '#98a4be',
      source: 'heuristic',
      traitLabel: 'Vật nặng · Lún đất mềm',
    };
  }

  if (/(lua|nhiet|nen|duoc|than|nong|chay|tro|flame|fire|torch|ember|lava|sun)/.test(normalized)) {
    return {
      word: displayWord,
      normalized,
      material: 'fire',
      shape: 'flame',
      mass: 0.6,
      bounciness: 0.1,
      flammable: false,
      heatSource: true,
      deformsSoil: false,
      width: 16,
      height: 16,
      color: '#d96432',
      accentColor: '#ffcb6b',
      source: 'heuristic',
      traitLabel: 'Tỏa nhiệt · Đốt vật dễ cháy',
    };
  }

  if (/(nay|lo xo|bat|nem|dem|cao su|bounce|jump|trampoline|rubber|pillow)/.test(normalized)) {
    return {
      word: displayWord,
      normalized,
      material: 'spring',
      shape: 'spring',
      mass: 1.2,
      bounciness: 1.48,
      flammable: false,
      heatSource: false,
      deformsSoil: false,
      width: 22,
      height: 13,
      color: '#48747c',
      accentColor: '#95e2de',
      source: 'heuristic',
      traitLabel: 'Đàn hồi · Bật nảy lên cao',
    };
  }

  if (/(cau|van|thanh|cui|la|giay|vai|may|thang|plank|wood|bridge|leaf|paper|cloud)/.test(normalized)) {
    return {
      word: displayWord,
      normalized,
      material: 'wood',
      shape: 'bridge',
      mass: 1.5,
      bounciness: 0.08,
      flammable: true,
      heatSource: false,
      deformsSoil: false,
      width: 68,
      height: 10,
      color: '#6b4735',
      accentColor: '#b5845d',
      source: 'heuristic',
      traitLabel: 'Vật liệu gỗ · Dễ cháy · Làm bệ',
    };
  }

  // Deterministic hash fallback for any poetic/arbitrary word
  let hash = 0;
  for (let i = 0; i < normalized.length; i++) {
    hash = (hash * 31 + normalized.charCodeAt(i)) >>> 0;
  }
  const bucket = hash % 3;
  if (bucket === 0) {
    return {
      word: displayWord,
      normalized,
      material: 'stone',
      shape: 'block',
      mass: 3.4,
      bounciness: 0.08,
      flammable: false,
      heatSource: false,
      deformsSoil: true,
      width: Math.min(40, Math.max(20, 14 + displayWord.length * 2)),
      height: 16,
      color: '#4c4663',
      accentColor: '#9b91c4',
      source: 'heuristic',
      traitLabel: 'Khối chữ rắn · Làm bệ & đè nhẹ',
    };
  }
  if (bucket === 1) {
    return {
      word: displayWord,
      normalized,
      material: 'wood',
      shape: 'bridge',
      mass: 1.4,
      bounciness: 0.12,
      flammable: true,
      heatSource: false,
      deformsSoil: false,
      width: Math.min(64, Math.max(36, 20 + displayWord.length * 4)),
      height: 10,
      color: '#61464d',
      accentColor: '#c29098',
      source: 'heuristic',
      traitLabel: 'Thanh chữ nhẹ · Bệ đứng · Dễ cháy',
    };
  }
  return {
    word: displayWord,
    normalized,
    material: 'ether',
    shape: 'block',
    mass: 1.8,
    bounciness: 0.72,
    flammable: false,
    heatSource: false,
    deformsSoil: false,
    width: Math.min(38, Math.max(20, 14 + displayWord.length * 2)),
    height: 15,
    color: '#3f4c73',
    accentColor: '#8eb1f0',
    source: 'heuristic',
    traitLabel: 'Khối mộng ảo · Hơi nảy',
  };
}

export interface GeminiInferredWordPayload {
  material: WordMaterial;
  shape: WordShape;
  mass: number;
  bounciness: number;
  flammable: boolean;
  heatSource: boolean;
  deformsSoil: boolean;
  traitLabel: string;
}

export async function inferWordSpecWithServer(
  rawWord: string,
  baseSpec: WordSpec,
  signal?: AbortSignal
): Promise<WordSpec | null> {
  if (baseSpec.source === 'preset') return null;
  try {
    const res = await fetch('/api/word/infer', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal,
      body: JSON.stringify({ word: rawWord }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      configured?: boolean;
      inferred?: GeminiInferredWordPayload | null;
    };
    if (!data.configured || !data.inferred) return null;
    const inf = data.inferred;
    const shape: WordShape = ['anvil', 'bridge', 'spring', 'flame', 'block'].includes(inf.shape)
      ? inf.shape
      : baseSpec.shape;
    const material: WordMaterial = ['iron', 'wood', 'spring', 'fire', 'stone', 'ether'].includes(inf.material)
      ? inf.material
      : baseSpec.material;

    const dimsByShape: Record<WordShape, { w: number; h: number; color: string; accent: string }> = {
      anvil: { w: 22, h: 16, color: '#4e5568', accent: '#98a4be' },
      bridge: { w: 70, h: 10, color: '#6b4735', accent: '#b5845d' },
      spring: { w: 20, h: 14, color: '#3f7c78', accent: '#88e0d0' },
      flame: { w: 16, h: 16, color: '#d96432', accent: '#ffcb6b' },
      block: { w: 22, h: 16, color: '#4a475c', accent: '#9a94bd' },
    };
    const dims = dimsByShape[shape];
    return {
      ...baseSpec,
      material,
      shape,
      mass: Math.max(0.4, Math.min(8, Number(inf.mass) || baseSpec.mass)),
      bounciness: Math.max(0, Math.min(1.65, Number(inf.bounciness) || 0)),
      flammable: Boolean(inf.flammable),
      heatSource: Boolean(inf.heatSource),
      deformsSoil: Boolean(inf.deformsSoil),
      width: dims.w,
      height: dims.h,
      color: dims.color,
      accentColor: dims.accent,
      source: 'gemini',
      traitLabel: typeof inf.traitLabel === 'string' && inf.traitLabel.trim()
        ? inf.traitLabel.trim().slice(0, 42)
        : baseSpec.traitLabel,
    };
  } catch {
    return null;
  }
}
