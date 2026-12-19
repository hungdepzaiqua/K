import type { MutableRefObject } from 'react';
import { BOSSES, WEAPONS, type BossId, type WeaponId } from '../game/cupheadData';
import { CARD_COST, getSuperCardsCount } from '../game/cupheadRules';

export interface HudSnapshot {
  hp: number;
  maxHp: number;
  superMeter: number;
  parries: number;
  activeWeapon: WeaponId;
  secondaryWeapon: WeaponId;
  bossId: BossId;
  bossHp: number;
  bossMaxHp: number;
  bossPhase: 1 | 2 | 3;
  elapsedSec: number;
}

export interface TouchControlState {
  moveX: number; // -1 | 0 | 1
  aimY: number;  // -1 (up) | 0
  duck: boolean;
  shootHeld: boolean;
  jumpHeld: boolean;
  shrinkHeld?: boolean;
  jumpJustPressed: boolean;
  dashJustPressed: boolean;
  exJustPressed: boolean;
  swapJustPressed: boolean;
}

interface CupheadHudProps {
  hud: HudSnapshot;
  muted: boolean;
  touchRef: MutableRefObject<TouchControlState>;
  onToggleMute: () => void;
  onPause: () => void;
  onRestart: () => void;
  onSwapWeapon: () => void;
}

export function CupheadHud({
  hud,
  muted,
  touchRef,
  onToggleMute,
  onPause,
  onRestart,
  onSwapWeapon,
}: CupheadHudProps) {
  const boss = BOSSES[hud.bossId];
  const isPlane = Boolean(boss.isPlaneStage);
  const activeWeaponDef = WEAPONS[hud.activeWeapon];
  const weaponDisplayName = isPlane
    ? hud.activeWeapon === 'spread'
      ? 'Bom Hải Tặc'
      : 'Súng Máy Bay'
    : activeWeaponDef.name;
  const bossRatio = Math.max(0, Math.min(1, hud.bossHp / Math.max(1, hud.bossMaxHp)));
  const bossPercent = Math.round(bossRatio * 100);
  const cardsFull = getSuperCardsCount(hud.superMeter);
  const partialCardRatio = (hud.superMeter % CARD_COST) / CARD_COST;

  return (
    <div className="fixed inset-0 z-20 pointer-events-none select-none flex flex-col justify-between p-3 sm:p-4">
      {/* Top Row: strictly top-right Boss gauge + utility controls, keeping >=85% center unobstructed */}
      <div className="flex items-start justify-end gap-2.5 w-full">
        <div className="flex items-center gap-2.5 bg-[#f7ebd2] border-2 border-[#1c140f] rounded-xl px-3 py-1.5 shadow-[0_3px_0_#1c140f] max-w-[356px] sm:max-w-none">
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between gap-3 text-[#1c140f]">
              <span className="font-display font-extrabold text-xs sm:text-sm whitespace-nowrap truncate">
                {boss.name} · Pha {hud.bossPhase}/3
              </span>
              <span className="font-num text-xs font-bold text-[#9f1239] shrink-0">
                {bossPercent}%
              </span>
            </div>
            <div className="mt-1 h-2.5 w-36 sm:w-56 bg-[#2b1d14] rounded-full border border-[#1c140f] overflow-hidden relative">
              <div
                className="h-full bg-[#dc2626]"
                style={{ width: `${bossRatio * 100}%` }}
              />
            </div>
          </div>

          {/* Utility Icon Buttons */}
          <div className="flex items-center gap-1.5 pointer-events-auto shrink-0">
            <button
              type="button"
              tabIndex={-1}
              aria-label={muted ? 'Bật âm thanh (M)' : 'Tắt âm thanh (M)'}
              title={muted ? 'Bật âm [M]' : 'Tắt âm [M]'}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleMute();
              }}
              className="ink-btn w-9 h-9 rounded-lg bg-[#fff8e7] border-2 border-[#1c140f] text-[#1c140f] flex items-center justify-center cursor-pointer"
            >
              <svg viewBox="0 0 24 24" className="w-4 h-4 fill-none stroke-current" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor" opacity="0.18" />
                <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                {muted ? (
                  <>
                    <line x1="22" y1="9" x2="16" y2="15" />
                    <line x1="16" y1="9" x2="22" y2="15" />
                  </>
                ) : (
                  <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" />
                )}
              </svg>
            </button>

            <button
              type="button"
              tabIndex={-1}
              aria-label="Tạm dừng (P)"
              title="Tạm dừng [P]"
              onClick={(e) => {
                e.currentTarget.blur();
                onPause();
              }}
              className="ink-btn w-9 h-9 rounded-lg bg-[#fff8e7] border-2 border-[#1c140f] text-[#1c140f] flex items-center justify-center cursor-pointer"
            >
              <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current">
                <rect x="6" y="5" width="4.2" height="14" rx="1" />
                <rect x="13.8" y="5" width="4.2" height="14" rx="1" />
              </svg>
            </button>

            <button
              type="button"
              tabIndex={-1}
              aria-label="Chơi lại (R)"
              title="Chơi lại [R]"
              onClick={(e) => {
                e.currentTarget.blur();
                onRestart();
              }}
              className="ink-btn w-9 h-9 rounded-lg bg-[#fff8e7] border-2 border-[#1c140f] text-[#1c140f] flex items-center justify-center cursor-pointer"
            >
              <svg viewBox="0 0 24 24" className="w-4 h-4 fill-none stroke-current" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
                <path d="M3 3v5h5" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Row: Vintage HP + Playing Cards + Weapon HUD (left), plus Mobile Touch Pads when on small viewports */}
      <div className="flex items-end justify-between gap-2 w-full">
        <div className="flex flex-col gap-2 items-start">
          {/* Mobile Weapon Swap quick pill (<= md) */}
          <button
            type="button"
            aria-label="Đổi vũ khí"
            onClick={(e) => {
              e.currentTarget.blur();
              onSwapWeapon();
            }}
            className="flex md:hidden pointer-events-auto items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#f7ebd2]/95 border-2 border-[#1c140f] text-[11px] font-extrabold text-[#1c140f] shadow-[0_2px_0_#1c140f]"
          >
            <span
              className="w-2.5 h-2.5 rounded-full border border-[#1c140f]"
              style={{ backgroundColor: activeWeaponDef.color }}
            />
            <span>{weaponDisplayName}</span>
            <span className="text-[#9f1239]">⇄</span>
          </button>

          {/* Mobile directional pad (<= md) */}
          <div className="flex md:hidden items-center gap-1.5 pointer-events-auto">
            <button
              type="button"
              aria-label="Di chuyển trái"
              onPointerDown={(e) => {
                e.preventDefault();
                touchRef.current.moveX = -1;
              }}
              onPointerUp={() => {
                if (touchRef.current.moveX === -1) touchRef.current.moveX = 0;
              }}
              onPointerCancel={() => {
                if (touchRef.current.moveX === -1) touchRef.current.moveX = 0;
              }}
              onPointerLeave={() => {
                if (touchRef.current.moveX === -1) touchRef.current.moveX = 0;
              }}
              className="ink-btn w-12 h-12 rounded-xl bg-[#f7ebd2]/95 border-2 border-[#1c140f] text-[#1c140f] font-black text-lg flex items-center justify-center"
            >
              ◀
            </button>
            <div className="flex flex-col gap-1">
              <button
                type="button"
                aria-label={isPlane ? 'Bay lên' : 'Ngắm lên'}
                onPointerDown={(e) => {
                  e.preventDefault();
                  touchRef.current.aimY = -1;
                }}
                onPointerUp={() => {
                  touchRef.current.aimY = 0;
                }}
                onPointerCancel={() => {
                  touchRef.current.aimY = 0;
                }}
                className="ink-btn w-11 h-8 rounded-lg bg-[#f7ebd2]/95 border-2 border-[#1c140f] text-[#1c140f] font-black text-xs flex items-center justify-center"
              >
                ▲
              </button>
              <button
                type="button"
                aria-label={isPlane ? 'Bay xuống' : 'Cúi người'}
                onPointerDown={(e) => {
                  e.preventDefault();
                  touchRef.current.duck = true;
                }}
                onPointerUp={() => {
                  touchRef.current.duck = false;
                }}
                onPointerCancel={() => {
                  touchRef.current.duck = false;
                }}
                className="ink-btn w-11 h-8 rounded-lg bg-[#f7ebd2]/95 border-2 border-[#1c140f] text-[#1c140f] font-black text-xs flex items-center justify-center"
              >
                ▼
              </button>
            </div>
            <button
              type="button"
              aria-label="Di chuyển phải"
              onPointerDown={(e) => {
                e.preventDefault();
                touchRef.current.moveX = 1;
              }}
              onPointerUp={() => {
                if (touchRef.current.moveX === 1) touchRef.current.moveX = 0;
              }}
              onPointerCancel={() => {
                if (touchRef.current.moveX === 1) touchRef.current.moveX = 0;
              }}
              onPointerLeave={() => {
                if (touchRef.current.moveX === 1) touchRef.current.moveX = 0;
              }}
              className="ink-btn w-12 h-12 rounded-xl bg-[#f7ebd2]/95 border-2 border-[#1c140f] text-[#1c140f] font-black text-lg flex items-center justify-center"
            >
              ▶
            </button>
          </div>

          {/* World-matched Cuphead HP & 5 Super Card Meter */}
          <div className="flex items-center gap-2.5 bg-[#f7ebd2] border-2 border-[#1c140f] rounded-xl px-3 py-1.5 shadow-[0_3px_0_#1c140f] pointer-events-auto">
            {/* HP Pips */}
            <div className="flex items-center gap-1.5" aria-label={`Máu ${hud.hp} trên ${hud.maxHp}`}>
              <span className="font-display font-black text-sm text-[#b91c1c] leading-none pr-0.5">
                HP {hud.hp}/{hud.maxHp}
              </span>
              <div className="flex items-center gap-1">
                {Array.from({ length: hud.maxHp }).map((_, i) => {
                  const full = i < hud.hp;
                  return (
                    <svg key={i} viewBox="0 0 24 24" className="w-4 h-4">
                      <path
                        d="M12 21s-7.5-4.7-9.6-9.1C.8 8.3 2.7 4.2 6.6 4.2c2 0 3.7 1.1 5.4 3 1.7-1.9 3.4-3 5.4-3 3.9 0 5.8 4.1 4.2 7.7C19.5 16.3 12 21 12 21z"
                        fill={full ? '#dc2626' : '#d6c6aa'}
                        stroke="#1c140f"
                        strokeWidth="2.1"
                      />
                    </svg>
                  );
                })}
              </div>
            </div>

            <span className="w-[1.5px] h-6 bg-[#1c140f]/25" aria-hidden="true" />

            {/* 5 EX Playing Cards */}
            <div className="flex items-center gap-1" aria-label={`Thẻ bài EX ${cardsFull} trên 5`}>
              {Array.from({ length: 5 }).map((_, idx) => {
                const isFull = idx < cardsFull;
                const isCharging = idx === cardsFull && partialCardRatio > 0.02;
                const fillPct = isFull ? 100 : isCharging ? Math.round(partialCardRatio * 100) : 0;
                return (
                  <div
                    key={idx}
                    className={`w-4 h-6 rounded-[3px] border-[1.5px] border-[#1c140f] relative overflow-hidden bg-[#dfd0b4] ${
                      isFull ? 'ring-1 ring-[#eab308]' : ''
                    }`}
                  >
                    <div
                      className="absolute inset-x-0 bottom-0"
                      style={{
                        height: `${fillPct}%`,
                        backgroundColor: isFull ? '#ec4899' : '#f59e0b',
                      }}
                    />
                    <span className="relative z-10 flex items-center justify-center h-full text-[9px] font-black text-[#1c140f]">
                      ♠
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Active Weapon Swap button */}
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onSwapWeapon();
              }}
              className="hidden sm:inline-flex items-center gap-1.5 pl-2 border-l border-[#1c140f]/25 text-xs font-bold text-[#1c140f] hover:text-[#b91c1c] cursor-pointer whitespace-nowrap"
              title="Đổi vũ khí [Tab]"
            >
              <span
                className="w-2.5 h-2.5 rounded-full border border-[#1c140f]"
                style={{ backgroundColor: activeWeaponDef.color }}
              />
              <span>{weaponDisplayName}</span>
              <span className="font-num text-[10px] opacity-65">[Tab]</span>
            </button>
          </div>
        </div>

        {/* Mobile Action Buttons (<= md) */}
        <div className="flex md:hidden items-end gap-2 pointer-events-auto">
          <div className="flex flex-col gap-1.5">
            <button
              type="button"
              aria-label="Tuyệt chiêu EX"
              disabled={cardsFull < 1}
              onPointerDown={(e) => {
                e.preventDefault();
                touchRef.current.exJustPressed = true;
              }}
              className="ink-btn h-11 px-3 rounded-xl bg-[#ec4899] border-2 border-[#1c140f] text-[#fff8e7] font-display font-black text-xs"
            >
              EX ({cardsFull})
            </button>
            <button
              type="button"
              aria-label={isPlane ? 'Thu nhỏ máy bay' : 'Lướt né'}
              onPointerDown={(e) => {
                e.preventDefault();
                touchRef.current.dashJustPressed = true;
                touchRef.current.jumpHeld = isPlane ? touchRef.current.jumpHeld : touchRef.current.jumpHeld;
                if (isPlane) touchRef.current.shrinkHeld = true;
              }}
              onPointerUp={() => {
                if (isPlane) touchRef.current.shrinkHeld = false;
              }}
              onPointerCancel={() => {
                if (isPlane) touchRef.current.shrinkHeld = false;
              }}
              className="ink-btn h-11 px-3 rounded-xl bg-[#38bdf8] border-2 border-[#1c140f] text-[#1c140f] font-display font-black text-xs"
            >
              {isPlane ? 'THU NHỎ' : 'LƯỚT'}
            </button>
          </div>

          <div className="flex flex-col gap-1.5">
            <button
              type="button"
              aria-label="Nhảy và Parry"
              onPointerDown={(e) => {
                e.preventDefault();
                touchRef.current.jumpHeld = true;
                touchRef.current.jumpJustPressed = true;
              }}
              onPointerUp={() => {
                touchRef.current.jumpHeld = false;
              }}
              onPointerCancel={() => {
                touchRef.current.jumpHeld = false;
              }}
              className="ink-btn w-14 h-12 rounded-xl bg-[#facc15] border-2 border-[#1c140f] text-[#1c140f] font-display font-black text-xs"
            >
              {isPlane ? 'PARRY' : 'NHẢY'}
            </button>
            <button
              type="button"
              aria-label="Bắn đạn"
              onPointerDown={(e) => {
                e.preventDefault();
                touchRef.current.shootHeld = true;
              }}
              onPointerUp={() => {
                touchRef.current.shootHeld = false;
              }}
              onPointerCancel={() => {
                touchRef.current.shootHeld = false;
              }}
              onPointerLeave={() => {
                touchRef.current.shootHeld = false;
              }}
              className="ink-btn w-14 h-14 rounded-2xl bg-[#dc2626] border-2 border-[#1c140f] text-[#fff8e7] font-display font-black text-sm"
            >
              BẮN
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
