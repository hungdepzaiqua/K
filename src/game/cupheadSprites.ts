import type { BossSpriteKey, HeroSpriteKey } from './cupheadRules';

export type CupheadSpriteKey = HeroSpriteKey | BossSpriteKey;

export const CUPHEAD_TITLE_BG_SRC = '/src/assets/images/cuphead_title_bg_1797169515304.jpg';

interface SheetSpec {
  src: string;
  cols: number;
  rows: number;
  stripBottomCaptions?: boolean;
  keys: CupheadSpriteKey[];
}

const SHEET_SPECS: SheetSpec[] = [
  {
    src: '/src/assets/images/cuphead_hero_run_sheet_1797169516484.jpg',
    cols: 3,
    rows: 2,
    stripBottomCaptions: true,
    keys: ['hero_idle', 'hero_run_1', 'hero_run_2', 'hero_run_3', 'hero_jump_parry', 'hero_dash'],
  },
  {
    src: '/src/assets/images/cuphead_hero_combat_sheet_1797169515231.jpg',
    cols: 3,
    rows: 2,
    keys: ['hero_shoot_stand', 'hero_shoot_run', 'hero_shoot_up', 'hero_shoot_duck', 'hero_ex_blast', 'hero_hurt'],
  },
  {
    src: '/src/assets/images/cuphead_boss_slime_sheet_1797169516594.jpg',
    cols: 2,
    rows: 2,
    keys: ['slime_idle', 'slime_crouch', 'slime_punch', 'slime_tombstone'],
  },
  {
    src: '/src/assets/images/cuphead_boss_botanic_sheet_1797169515969.jpg',
    cols: 2,
    rows: 2,
    keys: ['botanic_potato', 'botanic_onion', 'botanic_carrot_idle', 'botanic_carrot_beam'],
  },
  {
    src: '/src/assets/images/cuphead_boss_dice_sheet_1797169516441.jpg',
    cols: 2,
    rows: 2,
    keys: ['dice_idle', 'dice_snap', 'dice_hand_slam', 'dice_hurt'],
  },
  {
    src: '/src/assets/images/cuphead_plane_sheet_1797171711623.jpg',
    cols: 2,
    rows: 2,
    keys: ['plane_idle', 'plane_shoot', 'plane_shrink', 'plane_stone'],
  },
  {
    src: '/src/assets/images/cuphead_boss_mermaid_sheet_1797171710897.jpg',
    cols: 2,
    rows: 2,
    keys: ['mermaid_idle', 'mermaid_kiss', 'mermaid_gorgon', 'mermaid_medusa_head'],
  },
  {
    src: '/src/assets/images/cuphead_mermaid_minions_sheet_1797171711949.jpg',
    cols: 2,
    rows: 2,
    keys: ['minion_puffer', 'minion_turtle', 'minion_seahorse', 'minion_eel'],
  },
];

export interface SpriteFrameEntry {
  canvas: HTMLCanvasElement;
  normHeightScale: number;
  anchorOffsetX: number;
}

const frameCache = new Map<CupheadSpriteKey, SpriteFrameEntry>();
let preloadPromise: Promise<void> | null = null;

function isNearWhite(r: number, g: number, b: number): boolean {
  const minC = Math.min(r, g, b);
  const maxC = Math.max(r, g, b);
  return minC >= 224 && maxC - minC <= 28;
}

/**
 * Flood-fills ONLY from the outer sheet perimeter so enclosed white character fills
 * (Cuphead's porcelain head, white cartoon gloves, Slime teeth, King Dice die head)
 * stay 100% solid and opaque!
 */
function removePerimeterWhiteBg(ctx: CanvasRenderingContext2D, w: number, h: number): Uint8Array {
  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;
  const total = w * h;
  const visited = new Uint8Array(total);
  const isBg = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const tryPush = (idx: number) => {
    if (visited[idx]) return;
    visited[idx] = 1;
    const o = idx * 4;
    if (isNearWhite(data[o], data[o + 1], data[o + 2])) {
      isBg[idx] = 1;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < w; x++) {
    tryPush(x);
    tryPush((h - 1) * w + x);
  }
  for (let y = 0; y < h; y++) {
    tryPush(y * w);
    tryPush(y * w + (w - 1));
  }

  while (head < tail) {
    const idx = queue[head++];
    const x = idx % w;
    const y = (idx - x) / w;
    if (x > 0) tryPush(idx - 1);
    if (x < w - 1) tryPush(idx + 1);
    if (y > 0) tryPush(idx - w);
    if (y < h - 1) tryPush(idx + w);
  }

  for (let i = 0; i < total; i++) {
    if (isBg[i]) {
      data[i * 4 + 3] = 0;
    } else {
      const x = i % w;
      const y = (i - x) / w;
      const touchesBg =
        (x > 0 && isBg[i - 1]) ||
        (x < w - 1 && isBg[i + 1]) ||
        (y > 0 && isBg[i - w]) ||
        (y < h - 1 && isBg[i + w]);
      if (touchesBg) {
        const o = i * 4;
        const lum = (data[o] + data[o + 1] + data[o + 2]) / 3;
        if (lum > 170) {
          const factor = Math.max(0.28, (242 - lum) / 72);
          data[o] = Math.round(data[o] * factor);
          data[o + 1] = Math.round(data[o + 1] * factor);
          data[o + 2] = Math.round(data[o + 2] * factor);
          data[o + 3] = Math.round(Math.max(40, factor * 220));
        }
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return isBg;
}

function findLowestDensityCut(
  counts: Int32Array,
  approxIndex: number,
  searchRadius: number
): number {
  const start = Math.max(2, Math.floor(approxIndex - searchRadius));
  const end = Math.min(counts.length - 3, Math.ceil(approxIndex + searchRadius));
  let bestIdx = Math.round(approxIndex);
  let bestVal = Number.POSITIVE_INFINITY;

  for (let i = start; i <= end; i++) {
    const score = counts[i] * 1000 + Math.abs(i - approxIndex) * 0.1;
    if (score < bestVal) {
      bestVal = score;
      bestIdx = i;
    }
  }
  return bestIdx;
}

/**
 * Strips any bottom caption lines inside a cell by scanning downward from the main sprite
 * and cutting right when a clear >= 6px horizontal empty white gap occurs below the main body.
 */
function findCaptionCutoffY(
  imgData: Uint8ClampedArray,
  w: number,
  x0: number,
  x1: number,
  y0: number,
  y1: number
): number {
  const cellH = y1 - y0;
  const startScanY = y0 + Math.floor(cellH * 0.42);
  let emptyStreak = 0;
  let seenCharacterAbove = false;

  for (let y = y0; y < startScanY; y++) {
    for (let x = x0; x < x1; x++) {
      if (imgData[(y * w + x) * 4 + 3] > 28) {
        seenCharacterAbove = true;
        break;
      }
    }
    if (seenCharacterAbove) break;
  }
  if (!seenCharacterAbove) return y1;

  for (let y = startScanY; y < y1; y++) {
    let rowOpaque = 0;
    for (let x = x0; x < x1; x++) {
      if (imgData[(y * w + x) * 4 + 3] > 28) rowOpaque++;
    }
    if (rowOpaque <= 2) {
      emptyStreak++;
      if (emptyStreak >= 6) {
        return y - emptyStreak + 1;
      }
    } else {
      emptyStreak = 0;
    }
  }
  return y1;
}

interface RawCellCrop {
  key: CupheadSpriteKey;
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  comOffsetX: number;
}

async function processSheet(spec: SheetSpec): Promise<void> {
  const img = new Image();
  img.decoding = 'async';
  img.referrerPolicy = 'no-referrer';

  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error(`Failed to load ${spec.src}`));
    img.src = spec.src;
  });

  const maxW = 1152;
  const scale = img.naturalWidth > maxW ? maxW / img.naturalWidth : 1;
  const w = Math.max(64, Math.round(img.naturalWidth * scale));
  const h = Math.max(64, Math.round(img.naturalHeight * scale));

  const sheetCanvas = document.createElement('canvas');
  sheetCanvas.width = w;
  sheetCanvas.height = h;
  const sCtx = sheetCanvas.getContext('2d', { willReadFrequently: true });
  if (!sCtx) return;

  sCtx.drawImage(img, 0, 0, w, h);
  const isBg = removePerimeterWhiteBg(sCtx, w, h);

  const rowOpaqueCounts = new Int32Array(h);
  for (let y = 0; y < h; y++) {
    let count = 0;
    const rowStart = y * w;
    for (let x = 0; x < w; x++) {
      if (!isBg[rowStart + x]) count++;
    }
    rowOpaqueCounts[y] = count;
  }

  const rowCuts: number[] = [0];
  for (let r = 1; r < spec.rows; r++) {
    rowCuts.push(findLowestDensityCut(rowOpaqueCounts, (h * r) / spec.rows, h * 0.1));
  }
  rowCuts.push(h);

  const imgData = sCtx.getImageData(0, 0, w, h).data;
  const rawCrops: RawCellCrop[] = [];

  for (let r = 0; r < spec.rows; r++) {
    const y0 = rowCuts[r];
    const y1 = rowCuts[r + 1];

    const colOpaqueCounts = new Int32Array(w);
    for (let x = 0; x < w; x++) {
      let count = 0;
      for (let y = y0; y < y1; y++) {
        if (!isBg[y * w + x]) count++;
      }
      colOpaqueCounts[x] = count;
    }

    const colCuts: number[] = [0];
    for (let c = 1; c < spec.cols; c++) {
      colCuts.push(findLowestDensityCut(colOpaqueCounts, (w * c) / spec.cols, w * 0.09));
    }
    colCuts.push(w);

    for (let c = 0; c < spec.cols; c++) {
      const key = spec.keys[r * spec.cols + c];
      if (!key) continue;

      const x0 = colCuts[c];
      const x1 = colCuts[c + 1];
      const maxCellY = spec.stripBottomCaptions
        ? findCaptionCutoffY(imgData, w, x0, x1, y0, y1)
        : y1;

      let minX = x1;
      let minY = maxCellY;
      let maxX = x0 - 1;
      let maxY = y0 - 1;
      let sumX = 0;
      let mass = 0;

      for (let y = y0; y < maxCellY; y++) {
        for (let x = x0; x < x1; x++) {
          const alpha = imgData[(y * w + x) * 4 + 3];
          if (alpha > 24) {
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
            sumX += x;
            mass++;
          }
        }
      }

      if (maxX <= minX || maxY <= minY || mass === 0) continue;

      const pad = 3;
      const sx = Math.max(0, minX - pad);
      const sy = Math.max(0, minY - pad);
      const sw = Math.min(w - sx, maxX - minX + 1 + pad * 2);
      const sh = Math.min(h - sy, maxY - minY + 1 + pad * 2);

      const boxCenterX = sx + sw / 2;
      const comX = sumX / mass;
      const comOffsetX = (boxCenterX - comX) / Math.max(1, sh);

      rawCrops.push({ key, sx, sy, sw, sh, comOffsetX });
    }
  }

  const heights = rawCrops
    .filter((c) => !c.key.includes('dash') && !c.key.includes('duck'))
    .map((c) => c.sh)
    .sort((a, b) => a - b);
  const refHeight = heights.length > 0 ? heights[Math.floor(heights.length * 0.5)] : h / spec.rows;

  for (const crop of rawCrops) {
    const frameCanvas = document.createElement('canvas');
    frameCanvas.width = crop.sw;
    frameCanvas.height = crop.sh;
    const fCtx = frameCanvas.getContext('2d');
    if (!fCtx) continue;
    fCtx.drawImage(sheetCanvas, crop.sx, crop.sy, crop.sw, crop.sh, 0, 0, crop.sw, crop.sh);

    const rawRatio = crop.sh / Math.max(1, refHeight);
    const normHeightScale = Math.max(0.68, Math.min(1.24, rawRatio));

    frameCache.set(crop.key, {
      canvas: frameCanvas,
      normHeightScale,
      anchorOffsetX: Math.max(-0.24, Math.min(0.24, crop.comOffsetX)),
    });
  }
}

export function preloadCupheadSprites(): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  if (!preloadPromise) {
    preloadPromise = Promise.all(
      SHEET_SPECS.map((spec) =>
        processSheet(spec).catch(() => {
          // Non-fatal fallback handled cleanly by canvas renderer
        })
      )
    ).then(() => undefined);
  }
  return preloadPromise;
}

export function getCupheadSpriteEntry(key: CupheadSpriteKey): SpriteFrameEntry | null {
  return frameCache.get(key) ?? null;
}

export function isCupheadSpritesReady(): boolean {
  return frameCache.size >= 14;
}
