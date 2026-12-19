import { useEffect, useRef } from 'react';
import type { ActionSceneMeta } from '../game/survivalScenes';
import type { DiceRollResult } from '../game/survivalTypes';

interface SurvivalSceneStageProps {
  scene: ActionSceneMeta;
  modeLabel: string;
  actionTitle: string;
  isLoading: boolean;
  diceRollResult?: DiceRollResult;
  diceRollChance?: number;
  highDanger?: boolean;
  canResetInspection?: boolean;
  onResetInspection?: () => void;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  life: number;
  maxLife: number;
}

const POOL_SIZE = 32;

export function SurvivalSceneStage({
  scene,
  modeLabel,
  actionTitle,
  isLoading,
  diceRollResult = 'NONE',
  diceRollChance,
  highDanger = false,
  canResetInspection = false,
  onResetInspection,
}: SurvivalSceneStageProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const effectRef = useRef(scene.effectMode);
  const loadingRef = useRef(isLoading);

  effectRef.current = scene.effectMode;
  loadingRef.current = isLoading;

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = Math.max(300, container.clientWidth);
    let height = Math.max(220, container.clientHeight);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = Math.max(300, container.clientWidth);
      height = Math.max(220, container.clientHeight);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const ro = new ResizeObserver(resize);
    ro.observe(container);

    const pool: Particle[] = Array.from({ length: POOL_SIZE }, (_, idx) => ({
      x: ((idx * 37) % 100) / 100,
      y: ((idx * 61) % 100) / 100,
      vx: 0,
      vy: 0,
      size: 1.5 + (idx % 3),
      alpha: 0.3 + ((idx % 5) * 0.12),
      life: (idx % 10) * 0.25,
      maxLife: 2.5 + (idx % 4) * 0.6,
    }));

    const resetParticle = (p: Particle, mode: string) => {
      p.life = 0;
      p.maxLife = 1.8 + Math.random() * 2.2;
      if (mode === 'sparks') {
        p.x = 0.35 + Math.random() * 0.25;
        p.y = 0.45 + Math.random() * 0.15;
        p.vx = (Math.random() - 0.35) * 0.48;
        p.vy = -0.32 + Math.random() * 0.22;
        p.size = 1.5 + Math.random() * 2.2;
        p.maxLife = 0.7 + Math.random() * 0.8;
      } else if (mode === 'flare-sparks' || mode === 'embers') {
        p.x = 0.1 + Math.random() * 0.8;
        p.y = 0.88 + Math.random() * 0.15;
        p.vx = (Math.random() - 0.5) * 0.08;
        p.vy = -(0.09 + Math.random() * 0.14);
        p.size = 1.4 + Math.random() * 2.4;
      } else if (mode === 'ash-radar' || mode === 'red-alert') {
        p.x = -0.05;
        p.y = Math.random();
        p.vx = 0.12 + Math.random() * 0.14;
        p.vy = 0.03 + Math.random() * 0.06;
        p.size = 1.2 + Math.random() * 1.8;
      } else {
        p.x = Math.random();
        p.y = Math.random();
        p.vx = (Math.random() - 0.5) * 0.04;
        p.vy = -0.02 + Math.random() * 0.04;
        p.size = 1.3 + Math.random() * 2.2;
      }
      p.alpha = 0.25 + Math.random() * 0.6;
    };

    for (let i = 0; i < POOL_SIZE; i++) {
      resetParticle(pool[i], effectRef.current);
      pool[i].life = Math.random() * pool[i].maxLife;
    }

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const drawFrame = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      elapsed += dt * (loadingRef.current ? 1.85 : 1);

      ctx.clearRect(0, 0, width, height);

      const mode = effectRef.current;

      if (mode === 'dust-beam') {
        const sweep = 0.35 + Math.sin(elapsed * 1.1) * 0.14;
        const grad = ctx.createRadialGradient(
          width * 0.32,
          height * 0.52,
          10,
          width * sweep + width * 0.25,
          height * 0.55,
          width * 0.58
        );
        grad.addColorStop(0, 'rgba(245, 185, 80, 0.18)');
        grad.addColorStop(1, 'rgba(245, 185, 80, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);
      } else if (mode === 'ash-radar') {
        const scanX = ((elapsed * 0.28) % 1.2 - 0.1) * width;
        const grad = ctx.createLinearGradient(scanX - 45, 0, scanX + 45, 0);
        grad.addColorStop(0, 'rgba(134, 239, 172, 0)');
        grad.addColorStop(0.5, 'rgba(134, 239, 172, 0.14)');
        grad.addColorStop(1, 'rgba(134, 239, 172, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);
      } else if (mode === 'beacon-rays') {
        const pulse = 0.12 + Math.sin(elapsed * 1.8) * 0.06;
        const grad = ctx.createRadialGradient(
          width * 0.36,
          height * 0.28,
          10,
          width * 0.52,
          height * 0.55,
          width * 0.65
        );
        grad.addColorStop(0, `rgba(253, 224, 71, ${pulse})`);
        grad.addColorStop(1, 'rgba(253, 224, 71, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);
      } else if (mode === 'red-alert') {
        const pulse = 0.08 + Math.max(0, Math.sin(elapsed * 3.2)) * 0.12;
        ctx.fillStyle = `rgba(220, 38, 38, ${pulse})`;
        ctx.fillRect(0, 0, width, height);
      } else if (mode === 'sparks') {
        const flash = Math.max(0, Math.sin(elapsed * 7.5)) * 0.14;
        const grad = ctx.createRadialGradient(
          width * 0.44,
          height * 0.48,
          6,
          width * 0.44,
          height * 0.48,
          width * 0.32
        );
        grad.addColorStop(0, `rgba(245, 158, 11, ${0.12 + flash})`);
        grad.addColorStop(1, 'rgba(245, 158, 11, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);
      }

      for (let i = 0; i < POOL_SIZE; i++) {
        const p = pool[i];
        p.life += dt;
        if (p.life >= p.maxLife || p.x < -0.1 || p.x > 1.1 || p.y < -0.1 || p.y > 1.1) {
          resetParticle(p, mode);
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (mode === 'sparks') {
          p.vy += 0.55 * dt;
        }

        const fade = Math.sin((p.life / p.maxLife) * Math.PI);
        const alpha = Math.max(0, p.alpha * fade);
        const px = p.x * width;
        const py = p.y * height;

        if (mode === 'sparks' || mode === 'flare-sparks') {
          ctx.fillStyle = `rgba(245, 185, 80, ${alpha})`;
        } else if (mode === 'beacon-rays') {
          ctx.fillStyle = `rgba(253, 224, 71, ${alpha})`;
        } else if (mode === 'red-alert') {
          ctx.fillStyle = `rgba(248, 113, 113, ${alpha})`;
        } else if (mode === 'ash-radar') {
          ctx.fillStyle = `rgba(187, 247, 208, ${alpha * 0.7})`;
        } else {
          ctx.fillStyle = `rgba(245, 208, 138, ${alpha})`;
        }

        ctx.beginPath();
        ctx.arc(px, py, p.size, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!reducedMotion) {
        rafId = requestAnimationFrame(drawFrame);
      }
    };

    if (reducedMotion) {
      drawFrame(performance.now());
    } else {
      rafId = requestAnimationFrame(drawFrame);
    }

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [scene.id]);

  return (
    <section
      data-testid="scene-stage"
      data-scene-id={scene.id}
      className={`rpg-stage-card rounded-lg border-2 overflow-hidden h-full min-h-[340px] sm:min-h-[380px] flex flex-col bg-[#16100b] shadow-lg ${
        highDanger ? 'border-[#dc2626]' : 'border-[#9e7b44]'
      }`}
    >
      <div
        ref={containerRef}
        className="rpg-stage-canvas-wrap relative flex-1 w-full min-h-[340px] overflow-hidden bg-[#140e0a]"
      >
        <img
          key={scene.imageSrc + scene.id}
          src={scene.imageSrc}
          alt={scene.imageAlt}
          referrerPolicy="no-referrer"
          className={`w-full h-full object-cover object-center ${scene.motionClass}`}
        />

        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="absolute inset-0 w-full h-full pointer-events-none"
        />

        <div
          aria-hidden="true"
          className="crt-scanlines absolute inset-0 pointer-events-none opacity-15"
        />

        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#16100b] via-transparent to-[#16100b]/25 pointer-events-none"
        />

        {/* Top-Left Dice Roll Badge */}
        {diceRollResult !== 'NONE' && !isLoading && (
          <div
            className={`absolute top-3 left-3 rounded px-2.5 py-1 text-xs font-bold border shadow-md ${
              diceRollResult === 'SUCCESS'
                ? 'bg-[#123127]/95 border-[#d4af6a] text-[#dcfce7]'
                : 'bg-[#4f1818]/95 border-[#e0936f] text-[#fee2e2]'
            }`}
          >
            Xúc xắc: {diceRollResult === 'SUCCESS' ? 'THÀNH CÔNG' : 'THẤT BẠI'}
            {typeof diceRollChance === 'number' ? ` (${diceRollChance}%)` : ''}
          </div>
        )}

        {/* Top-Right AI Processing Indicator */}
        {isLoading && (
          <div className="absolute top-3 right-3 inline-flex items-center gap-2 rounded bg-[#123127]/95 border border-[#c8a15a] px-2.5 py-1 text-xs font-bold text-[#f3e4c3]">
            <span className="w-3 h-3 rounded-full border-2 border-[#c8a15a]/35 border-t-[#e5be6d] animate-spin" />
            <span>Quản Trò AI đang xử lý...</span>
          </div>
        )}

        {/* Bottom Caption Overlay */}
        <div className="absolute bottom-0 inset-x-0 px-4 py-3 flex flex-wrap items-end justify-between gap-2 bg-gradient-to-t from-[#130d08]/95 via-[#130d08]/75 to-transparent">
          <div className="min-w-0 space-y-0.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#e6c57a]">
              <span>{modeLabel}</span>
              <span aria-hidden="true" className="text-[#a88a59]">·</span>
              <span className="text-[#f4e6c8] truncate">{scene.caption}</span>
            </div>
            <div
              data-testid="scene-action-title"
              className="font-display text-sm sm:text-base font-bold text-[#faf0da] truncate"
            >
              {actionTitle}
            </div>
          </div>

          {canResetInspection && onResetInspection && (
            <button
              type="button"
              onClick={onResetInspection}
              className="px-2.5 py-1 rounded bg-[#173d31] hover:bg-[#1f5040] border border-[#c8a15a] text-xs font-bold text-[#f4e6c8] cursor-pointer shrink-0"
            >
              Về hiện tại
            </button>
          )}
        </div>

        {/* Animated Gold AI Progress Bar */}
        {isLoading && (
          <div
            aria-hidden="true"
            className="absolute bottom-0 inset-x-0 h-1 bg-[#1b140d] overflow-hidden"
          >
            <div className="h-full w-1/2 bg-[#d9ad5b] ai-progress-slide" />
          </div>
        )}
      </div>
    </section>
  );
}
