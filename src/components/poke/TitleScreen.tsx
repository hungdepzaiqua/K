import { useEffect, useRef } from 'react';
import { getPokeSpriteCanvas } from '../../poke/pokemonSprites';

interface TitleScreenProps {
  hasSave: boolean;
  onStart: () => void;
  onResetSave: () => void;
  muted: boolean;
  onToggleMute: () => void;
}

export function TitleScreen({
  hasSave,
  onStart,
  onResetSave,
  muted,
  onToggleMute,
}: TitleScreenProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onStart();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onStart]);

  // Live Pixel World Camera Tour backdrop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    const startTime = performance.now();
    let lastDraw = 0;

    let bgCache: HTMLCanvasElement | null = null;
    const buildBg = (w: number, h: number) => {
      const off = document.createElement('canvas');
      off.width = Math.max(1, w);
      off.height = Math.max(1, h);
      const octx = off.getContext('2d');
      if (!octx) return off;
      octx.imageSmoothingEnabled = false;

      const tile = Math.max(32, Math.floor(Math.min(w, h) / 14));
      const cols = Math.ceil(w / tile) + 2;
      const rows = Math.ceil(h / tile) + 2;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const px = c * tile;
          const py = r * tile;
          octx.fillStyle = (c + r) % 2 === 0 ? '#1a4731' : '#1f543a';
          octx.fillRect(px, py, tile + 1, tile + 1);
          if ((c * 19 + r * 37) % 11 === 0) {
            octx.fillStyle = (c + r) % 3 === 0 ? '#fde047' : '#f472b6';
            octx.fillRect(px + tile * 0.4, py + tile * 0.4, 6, 6);
          }
        }
      }

      const grad = octx.createRadialGradient(w * 0.5, h * 0.5, w * 0.12, w * 0.5, h * 0.5, w * 0.72);
      grad.addColorStop(0, 'rgba(13, 19, 33, 0.52)');
      grad.addColorStop(1, 'rgba(9, 13, 24, 0.88)');
      octx.fillStyle = grad;
      octx.fillRect(0, 0, w, h);
      return off;
    };

    const resize = () => {
      canvas.width = Math.max(1, window.innerWidth);
      canvas.height = Math.max(1, window.innerHeight);
      bgCache = buildBg(canvas.width, canvas.height);
    };
    resize();
    window.addEventListener('resize', resize);

    const roamers = [
      { id: 'pikachu', x: 520, y: 180, vx: 28, vy: 10 },
      { id: 'charmander', x: 820, y: 240, vx: -24, vy: 14 },
      { id: 'squirtle', x: 980, y: 540, vx: 20, vy: -12 },
      { id: 'eevee', x: 260, y: 520, vx: 24, vy: -14 },
      { id: 'bulbasaur', x: 660, y: 620, vx: -18, vy: 10 },
      { id: 'rayquaza', x: 1040, y: 130, vx: -36, vy: 6 },
    ];

    const render = (now: number) => {
      raf = requestAnimationFrame(render);
      if (now - lastDraw < 33) return;
      lastDraw = now;

      const t = (now - startTime) / 1000;
      const w = canvas.width;
      const h = canvas.height;
      ctx.imageSmoothingEnabled = false;

      if (bgCache) {
        ctx.drawImage(bgCache, 0, 0);
      } else {
        ctx.fillStyle = '#0e2438';
        ctx.fillRect(0, 0, w, h);
      }

      const tile = Math.max(32, Math.floor(Math.min(w, h) / 14));
      const panX = Math.sin(t * 0.25) * 14;
      const panY = Math.cos(t * 0.18) * 8;

      // Draw Nurse Joy House silhouette in upper-left third, keeping center negative space calm
      const houseX = Math.floor(w * 0.08 - panX);
      const houseY = Math.floor(h * 0.12 - panY);
      ctx.fillStyle = '#e11d48';
      ctx.fillRect(houseX, houseY, tile * 4.2, tile * 1.2);
      ctx.fillStyle = '#fff1f2';
      ctx.fillRect(houseX + 8, houseY + tile * 1.2, tile * 4.2 - 16, tile * 1.4);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(houseX + tile * 1.85, houseY + tile * 0.35, 16, 6);
      ctx.fillRect(houseX + tile * 1.85 + 5, houseY + tile * 0.35 - 5, 6, 16);
      const nurse = getPokeSpriteCanvas('nurse_joy', 0);
      if (nurse) ctx.drawImage(nurse, houseX + tile * 1.65, houseY + tile * 1.85, 42, 42);

      // Draw roaming pixel Pokemon
      const frame = Math.floor(t * 3) % 2;
      for (const rm of roamers) {
        const rx = ((rm.x + t * rm.vx) % (w + 120)) - 60;
        const ry = ((rm.y + t * rm.vy) % (h + 120)) - 60;
        const spr = getPokeSpriteCanvas(rm.id, frame);
        if (spr) {
          const sz = Math.max(48, Math.min(72, tile * 1.25));
          ctx.fillStyle = 'rgba(0,0,0,0.32)';
          ctx.fillRect(rx + sz * 0.15, ry + sz * 0.82, sz * 0.7, 10);
          ctx.drawImage(spr, rx, ry, sz, sz);
        }
      }
    };

    raf = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#0d1321] text-slate-50">
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full pixelated" />

      <div className="relative z-10 flex h-full flex-col items-center justify-between px-4 py-6 sm:py-10">
        {/* Top utility control */}
        <div className="flex w-full max-w-4xl items-center justify-end">
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
            className="poke-btn min-h-[44px] min-w-[44px] rounded-lg border-2 border-slate-600 bg-slate-900/90 px-3 py-2 text-xs font-semibold text-slate-100"
          >
            {muted ? 'Âm: Tắt' : 'Âm: Bật'}
          </button>
        </div>

        {/* Centerpiece SVG Title Emblem + CTA */}
        <div className="flex max-w-xl flex-col items-center text-center">
          {/* Bespoke inline SVG Pixel Pokeball Crest */}
          <svg
            viewBox="0 0 120 44"
            className="mb-3 h-14 w-auto drop-shadow-[0_6px_14px_rgba(0,0,0,0.65)]"
            aria-hidden="true"
          >
            <rect x="44" y="4" width="32" height="32" rx="6" fill="#0f172a" stroke="#facc15" strokeWidth="3" />
            <path d="M46 20 H74" stroke="#0f172a" strokeWidth="4" />
            <path d="M46 10 Q60 6 74 10 L74 18 H46 Z" fill="#ef4444" />
            <path d="M46 22 H74 L74 30 Q60 34 46 30 Z" fill="#f8fafc" />
            <circle cx="60" cy="20" r="5" fill="#f8fafc" stroke="#0f172a" strokeWidth="3" />
            <rect x="16" y="18" width="20" height="4" fill="#38bdf8" />
            <rect x="84" y="18" width="20" height="4" fill="#facc15" />
          </svg>

          <h1
            className="font-display text-4xl font-bold tracking-tight text-amber-300 sm:text-6xl"
            style={{ textShadow: '0 4px 0 #1e293b, 0 8px 24px rgba(0,0,0,0.8)' }}
          >
            PokéWorld Pixel
          </h1>
          <p className="mt-2 max-w-md text-sm font-medium text-slate-200 sm:text-base">
            Thế giới mở Pixel · Co-op 1–4 người · Thu phục Pokémon · Săn Boss &amp; Đấu Trường Solo
          </p>

          <div className="mt-7 flex flex-col items-center gap-3 sm:flex-row">
            <button
              type="button"
              data-start="true"
              onClick={onStart}
              className="poke-btn min-h-[52px] rounded-xl border-2 border-amber-200 bg-amber-400 px-8 py-3 font-display text-lg font-bold text-slate-950 whitespace-nowrap"
            >
              {hasSave ? 'Tiếp Tục Phiêu Lưu' : 'Bắt Đầu Hành Trình'}
            </button>

            {hasSave && (
              <button
                type="button"
                onClick={onResetSave}
                className="poke-btn min-h-[48px] rounded-xl border-2 border-slate-500 bg-slate-800 px-5 py-2.5 text-sm font-semibold text-slate-200 whitespace-nowrap"
              >
                Chơi Mới
              </button>
            )}
          </div>
        </div>

        {/* Clean borderless bottom control hint */}
        <p className="text-center text-xs text-slate-300/90">
          Chạm bản đồ hoặc dùng Joystick di chuyển (Mobile) · WASD / Phím mũi tên &amp; Enter (PC)
        </p>
      </div>
    </div>
  );
}
