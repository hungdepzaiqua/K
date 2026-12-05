import { useEffect, useRef, useState } from 'react';
import { BookOpen, Cloud, Play, UserCheck, Volume2, VolumeX } from 'lucide-react';
import { getPixelSpriteCanvas } from '../game/pixelSprites';
import { PWAInstallButton } from './PWAInstallModal';

interface TitleScreenProps {
  onStart: () => void;
  onOpenGuide: () => void;
  onOpenAuth: () => void;
  accountLabel?: string | null;
  muted: boolean;
  onToggleMute: () => void;
  disableShortcuts?: boolean;
}

export function TitleScreen({
  onStart,
  onOpenGuide,
  onOpenAuth,
  accountLabel,
  muted,
  onToggleMute,
  disableShortcuts = false,
}: TitleScreenProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [pwaModalOpen, setPwaModalOpen] = useState(false);

  // Live Parallax Pixel Meadow World Tour with animated campfire & cute animals
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let time = 0;
    let lastTs = performance.now();

    const clouds = [
      { x: 120, y: 80, w: 92, speed: 12 },
      { x: 460, y: 58, w: 120, speed: 9 },
      { x: 860, y: 95, w: 104, speed: 14 },
      { x: 1200, y: 66, w: 86, speed: 10 },
    ];

    const fireflies = Array.from({ length: 18 }, (_, i) => ({
      x: (i * 97) % 1440,
      y: 240 + ((i * 53) % 340),
      phase: i * 0.8,
    }));

    const showcaseAnimals = [
      { id: 'shiba', x: 0.62, y: 0.71, flip: true },
      { id: 'bunny', x: 0.71, y: 0.68, flip: true },
      { id: 'froggy', x: 0.79, y: 0.73, flip: true },
      { id: 'capybara', x: 0.87, y: 0.69, flip: true },
    ];

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      time += dt;

      const w = canvas.width;
      const h = canvas.height;
      ctx.imageSmoothingEnabled = false;

      // Pixel sky bands (warm twilight-to-dawn sky with calm negative space on left)
      const skyColors = ['#1b2845', '#274060', '#3d5a80', '#638475', '#98c1a9'];
      const bandH = Math.ceil((h * 0.66) / skyColors.length);
      skyColors.forEach((col, i) => {
        ctx.fillStyle = col;
        ctx.fillRect(0, i * bandH, w, bandH + 2);
      });

      // Pixel sun on right
      const sunX = Math.round(w * 0.78);
      const sunY = Math.round(h * 0.24);
      ctx.fillStyle = 'rgba(253, 224, 71, 0.16)';
      ctx.fillRect(sunX - 52, sunY - 52, 104, 104);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(sunX - 28, sunY - 28, 56, 56);

      // Drifting pixel clouds
      ctx.fillStyle = 'rgba(255, 248, 231, 0.85)';
      for (const c of clouds) {
        c.x += c.speed * dt;
        if (c.x > w + 140) c.x = -140;
        const cx = Math.round(c.x);
        const cy = Math.round(c.y);
        ctx.fillRect(cx, cy, c.w, 16);
        ctx.fillRect(cx + 16, cy - 12, c.w - 32, 12);
      }

      // Far mountains
      ctx.fillStyle = '#2d4a53';
      for (let x = 0; x < w + 180; x += 180) {
        const mh = 110 + ((x * 7) % 45);
        ctx.beginPath();
        ctx.moveTo(x - 60, h * 0.66);
        ctx.lineTo(x + 60, h * 0.66 - mh);
        ctx.lineTo(x + 180, h * 0.66);
        ctx.closePath();
        ctx.fill();
      }

      // Midground rolling pixel hills
      ctx.fillStyle = '#2e6f40';
      ctx.fillRect(0, Math.round(h * 0.62), w, Math.round(h * 0.12));
      ctx.fillStyle = '#3b8c4e';
      ctx.fillRect(0, Math.round(h * 0.68), w, Math.round(h * 0.34));

      // Pixel grass blades & flowers
      const groundY = Math.round(h * 0.68);
      for (let gx = 20; gx < w; gx += 48) {
        const sway = Math.round(Math.sin(time * 2 + gx) * 2);
        ctx.fillStyle = '#4ade80';
        ctx.fillRect(gx + sway, groundY + 18, 4, 8);
        ctx.fillRect(gx + 6 + sway, groundY + 22, 4, 6);
        if (gx % 96 === 20) {
          ctx.fillStyle = gx % 192 === 20 ? '#fde047' : '#f472b6';
          ctx.fillRect(gx + 22, groundY + 42, 6, 6);
        }
      }

      // Campfire on the right side
      const fireX = Math.round(w * 0.74);
      const fireY = Math.round(h * 0.76);
      ctx.fillStyle = '#78350f';
      ctx.fillRect(fireX - 18, fireY + 8, 36, 8);
      const flicker = Math.floor(time * 8) % 2;
      ctx.fillStyle = '#f97316';
      ctx.fillRect(fireX - 10, fireY - 8 - flicker * 4, 20, 18 + flicker * 4);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(fireX - 5, fireY - 2 - flicker * 3, 10, 10);

      // Animated cute animal squad idling in the meadow
      const frameIdx = Math.floor(time * 2.5) % 2;
      for (const a of showcaseAnimals) {
        const ax = Math.round(w * a.x);
        const ay = Math.round(h * a.y + Math.sin(time * 3 + ax) * 3);
        ctx.fillStyle = 'rgba(0,0,0,0.28)';
        ctx.fillRect(ax - 22, ay + 24, 44, 8);

        const sprite = getPixelSpriteCanvas(a.id, frameIdx, 4, false);
        if (sprite) {
          ctx.save();
          ctx.translate(ax, ay);
          if (a.flip) ctx.scale(-1, 1);
          ctx.drawImage(sprite, -sprite.width / 2, -sprite.height / 2);
          ctx.restore();
        }
      }

      // Drifting golden fireflies
      for (const f of fireflies) {
        const fx = (f.x + time * 18) % w;
        const fy = f.y + Math.sin(time * 2.4 + f.phase) * 14;
        const alpha = 0.35 + 0.55 * Math.abs(Math.sin(time * 3 + f.phase));
        ctx.fillStyle = `rgba(253, 224, 71, ${alpha.toFixed(2)})`;
        ctx.fillRect(Math.round(fx), Math.round(fy), 4, 4);
      }

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);

    const onKeyDown = (e: KeyboardEvent) => {
      if (disableShortcuts || pwaModalOpen) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onStart();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onStart, disableShortcuts, pwaModalOpen]);

  return (
    <div className="relative w-full h-screen overflow-hidden select-none">
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full block pixelated" />

      {/* Calm left-side scrim for crisp typography contrast */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(90deg, rgba(13,18,30,0.88) 0%, rgba(13,18,30,0.62) 45%, rgba(13,18,30,0.08) 100%)',
        }}
      />

      {/* Top-right account, PWA install, and audio button */}
      <div className="absolute top-4 left-4 right-4 md:left-auto md:right-6 z-20 flex flex-wrap items-center justify-end gap-2">
        <PWAInstallButton onModalOpenChange={setPwaModalOpen} />

        <button
          type="button"
          onClick={onOpenAuth}
          data-testid="title-auth-btn"
          className="pixel-btn inline-flex items-center gap-2 h-11 px-4 rounded-lg bg-slate-900/95 border-2 border-amber-400/70 text-amber-200 font-display font-bold text-xs cursor-pointer"
        >
          {accountLabel ? (
            <>
              <UserCheck className="w-4 h-4 text-emerald-400" />
              <span>{accountLabel}</span>
            </>
          ) : (
            <>
              <Cloud className="w-4 h-4 text-sky-400" />
              <span>Đăng nhập / Lưu Cloud</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
          className="pixel-btn flex items-center justify-center w-11 h-11 rounded-lg bg-slate-900/90 border-2 border-slate-600 text-amber-300 cursor-pointer"
        >
          {muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
        </button>
      </div>

      {/* Left-third negative space composition: Custom SVG Title Emblem + Start CTA */}
      <div className="relative z-10 flex flex-col justify-center h-full max-w-2xl px-8 md:px-14">
        <div className="mb-4">
          <svg
            viewBox="0 0 420 96"
            className="w-full max-w-md h-auto drop-shadow-[0_4px_0_rgba(0,0,0,0.85)]"
            aria-label="Biệt Đội Thú Cưng Pixel"
          >
            {/* Crest badge */}
            <rect x="4" y="10" width="76" height="76" rx="10" fill="#f59e0b" stroke="#1e1b18" strokeWidth="4" />
            <rect x="12" y="18" width="60" height="60" rx="6" fill="#fef3c7" />
            {/* Mini pixel paw inside crest */}
            <rect x="34" y="42" width="16" height="14" fill="#d97706" />
            <rect x="26" y="30" width="8" height="8" fill="#d97706" />
            <rect x="38" y="26" width="8" height="8" fill="#d97706" />
            <rect x="50" y="30" width="8" height="8" fill="#d97706" />
            {/* Title text */}
            <text
              x="96"
              y="44"
              fill="#fde047"
              fontFamily="Chakra Petch, sans-serif"
              fontWeight="700"
              fontSize="30"
              letterSpacing="0.5"
            >
              BIỆT ĐỘI THÚ CƯNG
            </text>
            <text
              x="96"
              y="78"
              fill="#f8fafc"
              fontFamily="Chakra Petch, sans-serif"
              fontWeight="700"
              fontSize="24"
              letterSpacing="2"
            >
              PIXEL GACHA
            </text>
          </svg>
        </div>

        <p className="text-base md:text-lg text-slate-200 max-w-lg leading-relaxed mb-8">
          Triệu hồi 22 thú cưng pixel (kể cả Chiikawa Limited & Thần Long), mở khóa Thẻ Bài chiến thuật, chọn 4 cấp độ khó và chinh phục 12 màn cốt truyện, Club Co-op cùng Mini-Game 1–4 người!
        </p>

        <div className="flex flex-wrap items-center gap-4">
          <button
            type="button"
            data-start="true"
            onClick={onStart}
            className="pixel-btn inline-flex items-center gap-3 px-7 py-4 rounded-xl bg-amber-500 text-slate-950 font-display font-bold text-lg border-2 border-amber-200 cursor-pointer"
          >
            <Play className="w-5 h-5 fill-slate-950" />
            Bắt đầu chơi
          </button>

          <button
            type="button"
            onClick={onOpenGuide}
            className="pixel-btn inline-flex items-center gap-2.5 px-5 py-4 rounded-xl bg-slate-800/95 text-slate-100 font-display font-semibold text-base border-2 border-slate-500 cursor-pointer"
          >
            <BookOpen className="w-5 h-5 text-sky-400" />
            Hướng dẫn chơi
          </button>
        </div>
      </div>

      {/* Flat borderless bottom control hint */}
      <div className="absolute bottom-4 left-8 md:left-14 right-8 z-10 text-xs text-slate-300/90 font-mono-num">
        Enter / Space Bắt đầu · Phím 1–5 Tung tuyệt chiêu · P Tạm dừng · M Tắt/Bật nhạc
      </div>
    </div>
  );
}
