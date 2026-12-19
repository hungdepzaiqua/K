import { useEffect, useState } from 'react';
import {
  BOSS_ORDER,
  BOSSES,
  CHARMS,
  WEAPONS,
  type BossId,
  type CharmId,
  type DifficultyMode,
  type RankGrade,
  type WeaponId,
} from '../game/cupheadData';
import { CUPHEAD_TITLE_BG_SRC } from '../game/cupheadSprites';

interface CupheadTitleScreenProps {
  selectedBoss: BossId;
  difficulty: DifficultyMode;
  coins: number;
  equippedPrimary: WeaponId;
  equippedSecondary: WeaponId;
  equippedCharm: CharmId;
  bestGrades: Partial<Record<BossId, RankGrade>>;
  muted: boolean;
  modalOpen?: boolean;
  onSelectBoss: (bossId: BossId) => void;
  onToggleDifficulty: (diff: DifficultyMode) => void;
  onStart: () => void;
  onOpenShop: () => void;
  onToggleMute: () => void;
}

export function CupheadTitleScreen({
  selectedBoss,
  difficulty,
  coins,
  equippedPrimary,
  equippedSecondary,
  equippedCharm,
  bestGrades,
  muted,
  modalOpen = false,
  onSelectBoss,
  onToggleDifficulty,
  onStart,
  onOpenShop,
  onToggleMute,
}: CupheadTitleScreenProps) {
  const [bgFailed, setBgFailed] = useState(false);

  // Enter / Space starts gameplay from title screen unless a modal is covering it
  useEffect(() => {
    if (modalOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        const activeTag = document.activeElement?.tagName;
        if (activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'BUTTON') return;
        e.preventDefault();
        onStart();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onStart, modalOpen]);

  const activeBoss = BOSSES[selectedBoss];

  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between overflow-hidden bg-[#eed9a9]">
      {/* Illustrated Key-Art Backdrop with fallback mesh */}
      {!bgFailed ? (
        <img
          src={CUPHEAD_TITLE_BG_SRC}
          alt="Cảnh nền Đảo Inkwell 1930s"
          referrerPolicy="no-referrer"
          onError={() => setBgFailed(true)}
          className="absolute inset-0 w-full h-full object-cover object-right select-none pointer-events-none"
        />
      ) : (
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: 'linear-gradient(135deg, #f6e4b8 0%, #e7ba7e 55%, #8f1d22 100%)',
          }}
        />
      )}

      {/* Subtle warm left scrim strictly over text zone so left-column ink typography stays high contrast */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(90deg, rgba(247, 232, 198, 0.88) 0%, rgba(247, 232, 198, 0.72) 46%, rgba(247, 232, 198, 0.08) 78%, rgba(28, 20, 15, 0.16) 100%)',
        }}
      />

      {/* Top right utility: Coins & Sound */}
      <div className="relative z-10 flex items-center justify-end gap-2 px-5 pt-4 sm:px-8">
        <span className="font-num text-sm font-black text-[#1c140f] bg-[#facc15] border-2 border-[#1c140f] rounded-lg px-3 py-1.5 shadow-[0_3px_0_#1c140f]">
          {coins} Xu
        </span>
        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
          className="ink-btn w-10 h-10 rounded-lg bg-[#fff8e7] border-2 border-[#1c140f] text-[#1c140f] flex items-center justify-center cursor-pointer"
        >
          <svg viewBox="0 0 24 24" className="w-5 h-5 fill-none stroke-current" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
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
      </div>

      {/* Left-third negative-space Title Lockup & Controls */}
      <main className="relative z-10 flex-1 flex items-center px-5 sm:px-10 lg:px-14">
        <div className="w-full max-w-xl space-y-5">
          {/* Custom inline <svg> 1930s rubber-hose theatrical emblem */}
          <div className="space-y-2">
            <svg
              viewBox="0 0 460 118"
              className="w-full max-w-[440px] h-auto drop-shadow-[0_4px_0_rgba(28,20,15,0.22)]"
              role="img"
              aria-label="Cuphead: Inkwell Rush"
            >
              {/* Cup Silhouette Crest */}
              <g transform="translate(8, 12)">
                <path
                  d="M28 18 L44 6 L50 11 L36 22 Z"
                  fill="#dc2626"
                  stroke="#1c140f"
                  strokeWidth="3.2"
                  strokeLinejoin="round"
                />
                <path
                  d="M14 26 Q14 70 38 70 Q62 70 62 26 Z"
                  fill="#fff8e7"
                  stroke="#1c140f"
                  strokeWidth="3.5"
                />
                <path
                  d="M62 34 C74 34 74 56 60 56"
                  fill="none"
                  stroke="#1c140f"
                  strokeWidth="4"
                  strokeLinecap="round"
                />
                <ellipse cx="30" cy="43" rx="5.5" ry="8" fill="#1c140f" />
                <ellipse cx="45" cy="43" rx="5.5" ry="8" fill="#1c140f" />
                <circle cx="38" cy="52" r="4" fill="#dc2626" stroke="#1c140f" strokeWidth="2" />
              </g>

              {/* Vintage Display Lettering */}
              <text
                x="92"
                y="58"
                fill="#dc2626"
                stroke="#1c140f"
                strokeWidth="7"
                paintOrder="stroke fill"
                fontFamily="Fraunces, Georgia, serif"
                fontWeight="900"
                fontSize="54"
                letterSpacing="-1"
              >
                CUPHEAD
              </text>
              <g transform="translate(92, 70)">
                <rect
                  x="0"
                  y="0"
                  width="290"
                  height="34"
                  rx="8"
                  fill="#facc15"
                  stroke="#1c140f"
                  strokeWidth="3"
                />
                <text
                  x="145"
                  y="23"
                  textAnchor="middle"
                  fill="#1c140f"
                  fontFamily="Fraunces, Georgia, serif"
                  fontWeight="900"
                  fontSize="18"
                  letterSpacing="1.6"
                >
                  ĐẠI CHIẾN INKWELL 2D
                </text>
              </g>
            </svg>
          </div>

          {/* 3 Boss Contract Selector */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="font-display font-black text-sm text-[#1c140f] uppercase tracking-wide">
                Chọn Hợp Đồng Boss
              </span>
              <div className="inline-flex items-center rounded-lg border-2 border-[#1c140f] bg-[#fff8e7] p-0.5">
                <button
                  type="button"
                  onClick={() => onToggleDifficulty('regular')}
                  className={`px-2.5 py-1 rounded-md text-xs font-extrabold cursor-pointer ${
                    difficulty === 'regular'
                      ? 'bg-[#1c140f] text-[#fff8e7]'
                      : 'text-[#1c140f] hover:bg-[#efe0bf]'
                  }`}
                >
                  Thường
                </button>
                <button
                  type="button"
                  onClick={() => onToggleDifficulty('expert')}
                  className={`px-2.5 py-1 rounded-md text-xs font-extrabold cursor-pointer ${
                    difficulty === 'expert'
                      ? 'bg-[#b91c1c] text-[#fff8e7]'
                      : 'text-[#1c140f] hover:bg-[#efe0bf]'
                  }`}
                >
                  Chuyên Gia
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {BOSS_ORDER.map((bId, idx) => {
                const b = BOSSES[bId];
                const selected = bId === selectedBoss;
                const grade = bestGrades[bId];
                return (
                  <button
                    key={bId}
                    type="button"
                    onClick={() => onSelectBoss(bId)}
                    className={`ink-btn text-left p-2.5 rounded-xl border-2 border-[#1c140f] cursor-pointer ${
                      selected
                        ? 'bg-[#fff8e7] ring-2 ring-[#dc2626]'
                        : 'bg-[#efe0bf]/95 hover:bg-[#fff8e7]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 text-[11px] font-bold text-[#6b4f3a]">
                      <span>Màn {idx + 1}</span>
                      {grade ? (
                        <span className="font-num font-black text-[#b91c1c]">{grade}</span>
                      ) : b.isPlaneStage ? (
                        <span className="text-[10px] font-extrabold text-[#0284c7]">Máy bay</span>
                      ) : null}
                    </div>
                    <div className="font-display font-black text-xs sm:text-sm text-[#1c140f] leading-tight mt-0.5">
                      {b.name}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Active Boss contract summary line */}
            <div className="bg-[#fff8e7]/95 border-2 border-[#1c140f] rounded-xl px-3.5 py-2.5 text-[#1c140f]">
              <div className="flex items-center justify-between gap-2 text-xs font-bold text-[#9f1239]">
                <span>
                  {activeBoss.location}
                  {activeBoss.isPlaneStage ? ' · Không Chiến Máy Bay' : ''}
                </span>
                <span className="font-num">Thưởng +{activeBoss.rewardCoins} Xu</span>
              </div>
              <p className="text-xs sm:text-sm font-medium text-[#3b291c] mt-0.5 leading-snug">
                {activeBoss.description}
              </p>
              <div className="mt-1.5 text-[11px] font-bold text-[#6b4f3a] leading-snug">
                {activeBoss.isPlaneStage
                  ? 'Trang bị Máy bay: Súng Đôi / Bom Hải Tặc (Shift: Thu nhỏ né đòn)'
                  : `Trang bị: ${WEAPONS[equippedPrimary].name} / ${WEAPONS[equippedSecondary].name} · ${CHARMS[equippedCharm].name}`}
              </div>
            </div>
          </div>

          {/* Primary Actions (<= 2 main buttons) */}
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              data-start="true"
              onClick={onStart}
              className="ink-btn h-13 px-7 rounded-xl bg-[#dc2626] text-[#fff8e7] border-[3px] border-[#1c140f] font-display font-black text-lg tracking-wide cursor-pointer whitespace-nowrap"
            >
              VÀO TRẬN!
            </button>

            <button
              type="button"
              onClick={onOpenShop}
              className="ink-btn h-13 px-5 rounded-xl bg-[#facc15] text-[#1c140f] border-[3px] border-[#1c140f] font-display font-black text-base cursor-pointer whitespace-nowrap"
            >
              Cửa Hàng & Trang Bị
            </button>
          </div>
        </div>
      </main>

      {/* Single flat borderless bottom control hint line with soft cream scrim for legibility */}
      <footer className="relative z-10 bg-gradient-to-t from-[#f7e8c6]/95 via-[#f7e8c6]/80 to-transparent px-5 pt-3 pb-3 sm:px-10 text-xs font-bold text-[#1c140f]">
        <span className="hidden sm:inline">
          Di chuyển WASD/Mũi tên · Nhảy & Parry hồng Space · Bắn J/Z · {activeBoss.isPlaneStage ? 'Thu nhỏ Shift/K' : 'Lướt Shift/K'} · Chiêu EX Q/X · Đổi súng Tab · Tạm dừng P
        </span>
        <span className="sm:hidden">
          {activeBoss.isPlaneStage
            ? 'Dùng D-pad, Parry hồng, Thu nhỏ & Bắn cảm ứng để đấu Boss'
            : 'Dùng D-pad, Nhảy/Parry hồng, Lướt & Bắn cảm ứng để đấu Boss'}
        </span>
      </footer>
    </div>
  );
}
