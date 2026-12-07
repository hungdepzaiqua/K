import { useEffect, useRef } from 'react';
import { BookOpen, Cloud, Play, UserCheck, Volume2, VolumeX } from 'lucide-react';
import { getHdSpriteCanvas } from '../game/pixelSprites';
import titleSanctuaryImg from '../assets/images/title_sanctuary_128_1796544773922.jpg';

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

  // Foreground 128-bit HD Character Showcase & Volumetric Firefly Layer
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let time = 0;
    let lastTs = performance.now();

    const fireflies = Array.from({ length: 24 }, (_, i) => ({
      x: (i * 113) % 1440,
      y: 180 + ((i * 67) % 480),
      phase: i * 0.75,
      size: 2.5 + (i % 3) * 1.4,
    }));

    const showcaseAnimals = [
      { id: 'shiba', x: 0.56, y: 0.76, flip: true, scale: 82 },
      { id: 'bunny', x: 0.65, y: 0.72, flip: true, scale: 78 },
      { id: 'chiikawa', x: 0.73, y: 0.78, flip: true, scale: 76 },
      { id: 'froggy', x: 0.82, y: 0.75, flip: true, scale: 76 },
      { id: 'capybara', x: 0.9, y: 0.72, flip: true, scale: 84 },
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
      ctx.clearRect(0, 0, w, h);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';

      // Soft warm radial glow near right sanctuary campfire
      const glowX = Math.round(w * 0.74);
      const glowY = Math.round(h * 0.68);
      const pulseR = 220 + Math.sin(time * 2.2) * 18;
      const fireGrad = ctx.createRadialGradient(glowX, glowY, 12, glowX, glowY, pulseR);
      fireGrad.addColorStop(0, 'rgba(251, 191, 36, 0.24)');
      fireGrad.addColorStop(0.5, 'rgba(249, 115, 22, 0.08)');
      fireGrad.addColorStop(1, 'rgba(249, 115, 22, 0)');
      ctx.fillStyle = fireGrad;
      ctx.beginPath();
      ctx.arc(glowX, glowY, pulseR, 0, Math.PI * 2);
      ctx.fill();

      // Animated 128-bit HD cel-shaded animal squad idling on the sanctuary terrace
      const frameIdx = Math.floor(time * 2.4) % 2;
      for (const a of showcaseAnimals) {
        const ax = Math.round(w * a.x);
        const ay = Math.round(h * a.y + Math.sin(time * 2.8 + ax * 0.01) * 4);
        const spriteSize = Math.round(a.scale * Math.min(1.15, Math.max(0.68, w / 1280)));

        // Smooth elliptical ground contact shadow
        const shadowGrad = ctx.createRadialGradient(
          ax,
          ay + spriteSize * 0.42,
          2,
          ax,
          ay + spriteSize * 0.42,
          spriteSize * 0.46
        );
        shadowGrad.addColorStop(0, 'rgba(6, 10, 20, 0.55)');
        shadowGrad.addColorStop(1, 'rgba(6, 10, 20, 0)');
        ctx.fillStyle = shadowGrad;
        ctx.beginPath();
        ctx.ellipse(ax, ay + spriteSize * 0.42, spriteSize * 0.45, spriteSize * 0.14, 0, 0, Math.PI * 2);
        ctx.fill();

        const hdSprite = getHdSpriteCanvas(a.id, frameIdx, false);
        if (hdSprite) {
          ctx.save();
          ctx.translate(ax, ay);
          if (a.flip) ctx.scale(-1, 1);
          ctx.drawImage(hdSprite, -spriteSize / 2, -spriteSize / 2, spriteSize, spriteSize);
          ctx.restore();
        }
      }

      // Soft volumetric golden fireflies & spirit orbs
      for (const f of fireflies) {
        const fx = (f.x + time * 16) % w;
        const fy = f.y + Math.sin(time * 2.1 + f.phase) * 16;
        const alpha = 0.25 + 0.55 * Math.abs(Math.sin(time * 2.6 + f.phase));
        const orbGrad = ctx.createRadialGradient(fx, fy, 0, fx, fy, f.size * 3.2);
        orbGrad.addColorStop(0, `rgba(254, 240, 138, ${alpha.toFixed(2)})`);
        orbGrad.addColorStop(0.45, `rgba(251, 191, 36, ${(alpha * 0.45).toFixed(2)})`);
        orbGrad.addColorStop(1, 'rgba(251, 191, 36, 0)');
        ctx.fillStyle = orbGrad;
        ctx.beginPath();
        ctx.arc(fx, fy, f.size * 3.2, 0, Math.PI * 2);
        ctx.fill();
      }

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);

    const onKeyDown = (e: KeyboardEvent) => {
      if (disableShortcuts) return;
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
  }, [onStart, disableShortcuts]);

  return (
    <div className="relative w-full h-screen overflow-hidden select-none bg-[#0b0e17]">
      {/* 128-bit Illustrated Console RPG Key Art Backdrop */}
      <img
        src={titleSanctuaryImg}
        alt="Thung lũng thánh địa Biệt Đội Thú Cưng 128-Bit"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover object-center scale-[1.02]"
      />

      {/* Calm atmospheric scrim on left third for crisp editorial legibility */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(92deg, rgba(11,14,23,0.92) 0%, rgba(11,14,23,0.72) 44%, rgba(11,14,23,0.12) 100%)',
        }}
      />
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(180deg, rgba(11,14,23,0.35) 0%, rgba(11,14,23,0) 24%, rgba(11,14,23,0.68) 100%)',
        }}
      />

      {/* Foreground 128-bit HD characters & fireflies canvas */}
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full block pointer-events-none" />

      {/* Top-right account and audio utility controls */}
      <div className="absolute top-5 left-5 right-5 md:left-auto md:right-8 z-20 flex flex-wrap items-center justify-end gap-2.5">
        <button
          type="button"
          onClick={onOpenAuth}
          data-testid="title-auth-btn"
          className="pixel-btn inline-flex items-center gap-2 h-11 px-4 rounded-xl bg-slate-900/85 border border-amber-400/50 text-amber-200 font-display font-bold text-xs cursor-pointer backdrop-blur-sm"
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
          className="pixel-btn flex items-center justify-center w-11 h-11 rounded-xl bg-slate-900/85 border border-slate-600/80 text-amber-300 cursor-pointer backdrop-blur-sm"
        >
          {muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
        </button>
      </div>

      {/* Left-third negative space composition: Sculpted 128-Bit Console Crest & Start CTA */}
      <div className="relative z-10 flex flex-col justify-center h-full max-w-2xl px-8 md:px-16">
        <div className="mb-5">
          <svg
            viewBox="0 0 460 112"
            className="w-full max-w-lg h-auto drop-shadow-[0_8px_18px_rgba(2,6,23,0.85)]"
            aria-label="Biệt Đội Thú Cưng 128-Bit"
          >
            <defs>
              <linearGradient id="crestGold128" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#fef08a" />
                <stop offset="50%" stopColor="#f59e0b" />
                <stop offset="100%" stopColor="#b45309" />
              </linearGradient>
              <linearGradient id="crestCore128" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#26314f" />
                <stop offset="100%" stopColor="#111728" />
              </linearGradient>
            </defs>
            {/* Sculpted Shield Emblem */}
            <path
              d="M46 8 L82 22 L76 70 L46 98 L16 70 L10 22 Z"
              fill="url(#crestGold128)"
              stroke="#0b0e17"
              strokeWidth="4"
            />
            <path
              d="M46 16 L74 27 L69 66 L46 89 L23 66 L18 27 Z"
              fill="url(#crestCore128)"
            />
            {/* Smooth 128-bit Vector Paw Insignia */}
            <ellipse cx="46" cy="59" rx="13" ry="10" fill="#fde047" />
            <circle cx="32" cy="43" r="5" fill="#fde047" />
            <circle cx="46" cy="37" r="5.5" fill="#fde047" />
            <circle cx="60" cy="43" r="5" fill="#fde047" />

            {/* Clean Display Typography Lockup */}
            <text
              x="104"
              y="48"
              fill="#fde68a"
              fontFamily="Bricolage Grotesque, sans-serif"
              fontWeight="800"
              fontSize="32"
              letterSpacing="-0.5"
            >
              BIỆT ĐỘI THÚ CƯNG
            </text>
            <text
              x="104"
              y="84"
              fill="#f8fafc"
              fontFamily="Bricolage Grotesque, sans-serif"
              fontWeight="700"
              fontSize="21"
              letterSpacing="2.5"
            >
              128-BIT EDITION
            </text>
          </svg>
        </div>

        <p className="text-base md:text-lg text-slate-200 max-w-lg leading-relaxed mb-8">
          Triệu hồi 22 linh thú HD cel-shaded (Chiikawa Limited & Thần Long), sưu tầm Thẻ Bài chiến thuật và chinh phục 12 màn cốt truyện, Club Co-op cùng Mini-Game 1–4 người.
        </p>

        <div className="flex flex-wrap items-center gap-4">
          <button
            type="button"
            data-start="true"
            onClick={onStart}
            className="pixel-btn inline-flex items-center gap-3 px-8 py-4 rounded-xl bg-gradient-to-b from-amber-300 to-amber-500 text-slate-950 font-display font-bold text-lg border border-amber-200 cursor-pointer"
          >
            <Play className="w-5 h-5 fill-slate-950" />
            Bắt đầu chơi
          </button>

          <button
            type="button"
            onClick={onOpenGuide}
            className="pixel-btn inline-flex items-center gap-2.5 px-6 py-4 rounded-xl bg-slate-900/85 text-slate-100 font-display font-semibold text-base border border-slate-500/70 cursor-pointer backdrop-blur-sm"
          >
            <BookOpen className="w-5 h-5 text-sky-400" />
            Hướng dẫn chơi
          </button>
        </div>
      </div>

      {/* Flat borderless bottom control hint */}
      <div className="absolute bottom-5 left-8 md:left-16 right-8 z-10 text-xs text-slate-300/90 font-mono-num">
        Enter / Space Bắt đầu · Phím 1–5 Tung tuyệt chiêu · P Tạm dừng · M Tắt/Bật nhạc
      </div>
    </div>
  );
}
