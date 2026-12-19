import type { BgRemovalMode, GridSheetConfig, RectCollectionConfig, SpriteRect } from './spriteConfig';

function colorDistSq(r1: number, g1: number, b1: number, r2: number, g2: number, b2: number): number {
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  return dr * dr + dg * dg + db * db;
}

/**
 * Xóa dấu watermark ngôi sao 4 cánh ở góc dưới phải ảnh gốc (nếu lọt vào vùng cắt)
 */
function stripCornerWatermark(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  cellX: number,
  cellY: number,
  sheetW: number,
  sheetH: number,
  bgR: number,
  bgG: number,
  bgB: number
): void {
  const wmMinX = sheetW - 156;
  const wmMaxX = sheetW - 82;
  const wmMinY = sheetH - 156;
  const wmMaxY = sheetH - 82;
  if (cellX + w < wmMinX || cellX > wmMaxX || cellY + h < wmMinY || cellY > wmMaxY) return;

  for (let y = 0; y < h; y++) {
    const gy = cellY + y;
    if (gy < wmMinY || gy > wmMaxY) continue;
    for (let x = 0; x < w; x++) {
      const gx = cellX + x;
      if (gx < wmMinX || gx > wmMaxX) continue;
      const idx = (y * w + x) * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      const maxC = Math.max(r, g, b);
      const minC = Math.min(r, g, b);
      const sat = maxC - minC;
      const dBg = Math.sqrt(colorDistSq(r, g, b, bgR, bgG, bgB));
      const isDarkOutline = r < 90 && g < 90 && b < 90 && bgR > 105;
      if (!isDarkOutline && sat <= 16 && dBg <= 78 && Math.abs(r - bgR) >= 10) {
        data[idx] = bgR;
        data[idx + 1] = bgG;
        data[idx + 2] = bgB;
      }
    }
  }
}

/**
 * Lấy mẫu màu nền đồng nhất từ 4 góc của ô sprite (tự thích ứng nền trắng/xám/tối)
 */
function sampleCornerBackground(data: Uint8ClampedArray, w: number, h: number): [number, number, number] {
  const pts: Array<[number, number]> = [
    [1, 1],
    [Math.max(0, w - 2), 1],
    [1, Math.max(0, h - 2)],
    [Math.max(0, w - 2), Math.max(0, h - 2)],
  ];
  const samples = pts.map(([px, py]) => {
    const i = (py * w + px) * 4;
    return [data[i], data[i + 1], data[i + 2]] as [number, number, number];
  });
  // Chọn mẫu gần nhất với 3 mẫu còn lại (median-like robust pick)
  let bestIdx = 0;
  let bestScore = Infinity;
  for (let i = 0; i < samples.length; i++) {
    let score = 0;
    for (let j = 0; j < samples.length; j++) {
      score += colorDistSq(samples[i][0], samples[i][1], samples[i][2], samples[j][0], samples[j][1], samples[j][2]);
    }
    if (score < bestScore) {
      bestScore = score;
      bestIdx = i;
    }
  }
  return samples[bestIdx];
}

/**
 * Tự động tách nền bằng Flood-Fill từ viền ngoài ô sprite (loại bỏ nền trắng/xám/tối đồng nhất)
 * và làm mượt nhẹ viền ngoài (anti-alias feather)
 */
function removeBackgroundFlood(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  bgR: number,
  bgG: number,
  bgB: number,
  tolerance: number
): void {
  const tolSq = tolerance * tolerance;
  const softTolSq = (tolerance + 16) * (tolerance + 16);
  const visited = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;

  const tryPush = (x: number, y: number) => {
    const pos = y * w + x;
    if (visited[pos]) return;
    const idx = pos * 4;
    if (colorDistSq(data[idx], data[idx + 1], data[idx + 2], bgR, bgG, bgB) <= tolSq) {
      visited[pos] = 1;
      queue[tail++] = pos;
    }
  };

  for (let x = 0; x < w; x++) {
    tryPush(x, 0);
    tryPush(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    tryPush(0, y);
    tryPush(w - 1, y);
  }

  while (head < tail) {
    const pos = queue[head++];
    data[pos * 4 + 3] = 0;
    const x = pos % w;
    const y = (pos - x) / w;
    if (x > 0) tryPush(x - 1, y);
    if (x < w - 1) tryPush(x + 1, y);
    if (y > 0) tryPush(x, y - 1);
    if (y < h - 1) tryPush(x, y + 1);
  }

  // Làm mượt nhẹ viền răng cưa tại các pixel tiếp giáp nền đã tách
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const pos = y * w + x;
      const idx = pos * 4;
      if (data[idx + 3] === 0) continue;
      const bgNeighbors =
        (data[(pos - 1) * 4 + 3] === 0 ? 1 : 0) +
        (data[(pos + 1) * 4 + 3] === 0 ? 1 : 0) +
        (data[(pos - w) * 4 + 3] === 0 ? 1 : 0) +
        (data[(pos + w) * 4 + 3] === 0 ? 1 : 0);
      if (bgNeighbors > 0) {
        const dSq = colorDistSq(data[idx], data[idx + 1], data[idx + 2], bgR, bgG, bgB);
        if (dSq <= softTolSq) {
          const factor = Math.max(0.18, Math.min(1, (Math.sqrt(dSq) - tolerance * 0.65) / 24));
          data[idx + 3] = Math.round(255 * factor);
        }
      }
    }
  }
}

function removeBackgroundVfxAlpha(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  bgR: number,
  bgG: number,
  bgB: number,
  tolerance: number
): void {
  for (let i = 0; i < w * h; i++) {
    const idx = i * 4;
    const r = data[idx];
    const g = data[idx + 1];
    const b = data[idx + 2];
    const dist = Math.sqrt(colorDistSq(r, g, b, bgR, bgG, bgB));
    if (dist <= 22) {
      data[idx + 3] = 0;
    } else if (dist < tolerance + 28) {
      const alpha = Math.min(1, (dist - 22) / (tolerance + 10));
      data[idx + 3] = Math.round(alpha * alpha * 255);
    }
  }
}

function removeBackgroundChroma(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  bgR: number,
  bgG: number,
  bgB: number,
  tolerance: number
): void {
  const tolSq = tolerance * tolerance;
  for (let i = 0; i < w * h; i++) {
    const idx = i * 4;
    if (colorDistSq(data[idx], data[idx + 1], data[idx + 2], bgR, bgG, bgB) <= tolSq) {
      data[idx + 3] = 0;
    }
  }
}

export function sliceSpriteRect(
  img: HTMLImageElement,
  rect: SpriteRect,
  bgMode: BgRemovalMode,
  bgTolerance: number,
  cleanCornerWatermark = false,
  innerInset = 0
): HTMLCanvasElement {
  const sx = Math.max(0, Math.round(rect.x + innerInset));
  const sy = Math.max(0, Math.round(rect.y + innerInset));
  const sw = Math.max(1, Math.min(img.width - sx, Math.round(rect.w - innerInset * 2)));
  const sh = Math.max(1, Math.min(img.height - sy, Math.round(rect.h - innerInset * 2)));

  const canvas = document.createElement('canvas');
  canvas.width = sw;
  canvas.height = sh;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
  if (bgMode === 'none' && !cleanCornerWatermark) return canvas;

  const imgData = ctx.getImageData(0, 0, sw, sh);
  const data = imgData.data;
  const [bgR, bgG, bgB] = sampleCornerBackground(data, sw, sh);

  if (cleanCornerWatermark) {
    if (bgMode === 'none') {
      const wmMinX = Math.max(4, img.width - 156 - sx);
      const wmMaxX = Math.min(sw - 5, img.width - 82 - sx);
      const wmMinY = Math.max(0, img.height - 156 - sy);
      const wmMaxY = Math.min(sh - 1, img.height - 82 - sy);
      if (wmMinX < wmMaxX && wmMinY < wmMaxY) {
        const span = Math.max(1, wmMaxX - wmMinX);
        for (let y = wmMinY; y <= wmMaxY; y++) {
          const lIdx = (y * sw + (wmMinX - 3)) * 4;
          const rIdx = (y * sw + (wmMaxX + 3)) * 4;
          for (let x = wmMinX; x <= wmMaxX; x++) {
            const idx = (y * sw + x) * 4;
            const t = (x - wmMinX) / span;
            const estR = data[lIdx] * (1 - t) + data[rIdx] * t;
            const estG = data[lIdx + 1] * (1 - t) + data[rIdx + 1] * t;
            const estB = data[lIdx + 2] * (1 - t) + data[rIdx + 2] * t;
            const r = data[idx];
            const g = data[idx + 1];
            const b = data[idx + 2];
            const sat = Math.max(r, g, b) - Math.min(r, g, b);
            if (r - estR >= 10 && sat <= 28) {
              data[idx] = Math.round(estR);
              data[idx + 1] = Math.round(estG);
              data[idx + 2] = Math.round(estB);
            }
          }
        }
        ctx.putImageData(imgData, 0, 0);
      }
      return canvas;
    }
    stripCornerWatermark(data, sw, sh, sx, sy, img.width, img.height, bgR, bgG, bgB);
  }

  if (bgMode === 'flood') {
    removeBackgroundFlood(data, sw, sh, bgR, bgG, bgB, bgTolerance);
  } else if (bgMode === 'vfx-alpha') {
    removeBackgroundVfxAlpha(data, sw, sh, bgR, bgG, bgB, bgTolerance);
  } else if (bgMode === 'chroma') {
    removeBackgroundChroma(data, sw, sh, bgR, bgG, bgB, bgTolerance);
  }

  ctx.putImageData(imgData, 0, 0);
  return canvas;
}

/**
 * Tách nền hiệu ứng thời tiết trên nền tối (mưa, gió/hoa, đom đóm, tuyết)
 */
export function convertDarkPanelToVfx(canvas: HTMLCanvasElement, threshold = 32): HTMLCanvasElement {
  const w = canvas.width;
  const h = canvas.height;
  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  const ctx = out.getContext('2d');
  if (!ctx) return canvas;
  ctx.drawImage(canvas, 0, 0);
  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;
  const [bgR, bgG, bgB] = sampleCornerBackground(data, w, h);
  removeBackgroundVfxAlpha(data, w, h, bgR, bgG, bgB, threshold);
  ctx.putImageData(imgData, 0, 0);
  return out;
}

export function sliceGridSheet(img: HTMLImageElement, cfg: GridSheetConfig): HTMLCanvasElement[][] {
  const scaleX = img.width / cfg.sheetWidth;
  const scaleY = img.height / cfg.sheetHeight;
  const rows: HTMLCanvasElement[][] = [];

  for (let r = 0; r < cfg.rows; r++) {
    const rowArr: HTMLCanvasElement[] = [];
    for (let c = 0; c < cfg.cols; c++) {
      const baseRect = cfg.explicitCells?.[r]?.[c] ?? {
        x: cfg.marginX + c * (cfg.frameWidth + cfg.paddingX),
        y: cfg.marginY + r * (cfg.frameHeight + cfg.paddingY),
        w: cfg.frameWidth,
        h: cfg.frameHeight,
      };
      const scaledRect: SpriteRect = {
        x: baseRect.x * scaleX,
        y: baseRect.y * scaleY,
        w: baseRect.w * scaleX,
        h: baseRect.h * scaleY,
      };
      rowArr.push(
        sliceSpriteRect(
          img,
          scaledRect,
          cfg.bgMode,
          cfg.bgTolerance,
          cfg.cleanCornerWatermark ?? false,
          cfg.innerInset ?? 0
        )
      );
    }
    rows.push(rowArr);
  }
  return rows;
}

export function sliceRectCollection(
  img: HTMLImageElement,
  cfg: RectCollectionConfig
): Record<string, HTMLCanvasElement> {
  const scaleX = img.width / cfg.sheetWidth;
  const scaleY = img.height / cfg.sheetHeight;
  const out: Record<string, HTMLCanvasElement> = {};
  for (const [key, rect] of Object.entries(cfg.rects)) {
    out[key] = sliceSpriteRect(
      img,
      {
        x: rect.x * scaleX,
        y: rect.y * scaleY,
        w: rect.w * scaleX,
        h: rect.h * scaleY,
      },
      cfg.bgMode,
      cfg.bgTolerance,
      cfg.cleanCornerWatermark ?? false,
      0
    );
  }
  return out;
}
