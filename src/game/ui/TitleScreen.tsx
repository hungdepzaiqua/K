interface TitleScreenProps {
  hasSave: boolean;
  muted: boolean;
  onNewGame: () => void;
  onContinueGame: () => void;
  onToggleAudio: () => void;
}

export function TitleScreen({
  hasSave,
  muted,
  onNewGame,
  onContinueGame,
  onToggleAudio,
}: TitleScreenProps) {
  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between pointer-events-none select-none px-4 py-5 sm:py-7">
      {/* Khoảng trời phía trên (35-42% khung hình) cho Tiêu đề gỗ & 3 Nút chính */}
      <div className="flex flex-col items-center text-center pt-1 sm:pt-3 pointer-events-auto">
        <div className="relative mb-3.5 sm:mb-4">
          <svg
            viewBox="0 0 560 132"
            className="w-[320px] sm:w-[480px] md:w-[530px] h-auto drop-shadow-[0_8px_18px_rgba(32,18,10,0.42)]"
            role="img"
            aria-label="Bếp Quê Mùa Vụ - Nông Trại & Quán Ăn"
          >
            <rect
              x="16"
              y="14"
              width="528"
              height="100"
              rx="14"
              fill="#f6e7c9"
              stroke="#6b3e1e"
              strokeWidth="6"
            />
            <rect
              x="24"
              y="22"
              width="512"
              height="84"
              rx="9"
              fill="none"
              stroke="#c58c4b"
              strokeWidth="2.5"
            />
            <circle cx="35" cy="33" r="4.5" fill="#8b5a2b" />
            <circle cx="525" cy="33" r="4.5" fill="#8b5a2b" />
            <circle cx="35" cy="95" r="4.5" fill="#8b5a2b" />
            <circle cx="525" cy="95" r="4.5" fill="#8b5a2b" />

            <text
              x="280"
              y="66"
              textAnchor="middle"
              fill="#462612"
              fontSize="36"
              fontWeight="700"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Bếp Quê Mùa Vụ
            </text>
            <text
              x="280"
              y="92"
              textAnchor="middle"
              fill="#7c4f2b"
              fontSize="13.5"
              fontWeight="700"
              letterSpacing="2"
              style={{ fontFamily: 'var(--font-body)' }}
            >
              FARM-TO-TABLE TYCOON · NÔNG TRẠI &amp; QUÁN ĂN
            </text>
          </svg>
        </div>

        {/* 3 Nút gỗ hành động */}
        <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
          <button
            type="button"
            data-start="true"
            onClick={onNewGame}
            className="min-h-[46px] px-7 py-2.5 rounded-lg bg-[#d97724] hover:bg-[#e58431] active:translate-y-0.5 text-[#fffaf0] font-extrabold text-base border-2 border-[#5b2f10] shadow-[0_4px_0_#5b2f10] transition-transform cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#fff6dc]"
          >
            Chơi mới
          </button>

          <button
            type="button"
            disabled={!hasSave}
            onClick={onContinueGame}
            className={`min-h-[46px] px-6 py-2.5 rounded-lg font-extrabold text-base border-2 transition-transform whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#fff6dc] ${
              hasSave
                ? 'bg-[#f6e7c9] hover:bg-[#fff4dc] active:translate-y-0.5 text-[#4a2914] border-[#6b3e1e] shadow-[0_4px_0_#6b3e1e] cursor-pointer'
                : 'bg-[#d8cbb4]/80 text-[#7a6855] border-[#8c7862]/70 shadow-none cursor-not-allowed'
            }`}
          >
            Tiếp tục
          </button>

          <button
            type="button"
            onClick={onToggleAudio}
            className="min-h-[46px] px-5 py-2.5 rounded-lg bg-[#3f5e4d] hover:bg-[#4d725d] active:translate-y-0.5 text-[#f7f2e4] font-bold text-sm border-2 border-[#1f3227] shadow-[0_4px_0_#1f3227] transition-transform cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#fff6dc]"
          >
            {muted ? 'Âm thanh: Tắt' : 'Âm thanh: Bật'}
          </button>
        </div>
      </div>

      {/* Gợi ý gọn gàng ở mép dưới */}
      <div className="flex justify-center pb-1">
        <p className="px-4 py-1.5 rounded-lg bg-[#2a190e]/85 border border-[#744825] text-xs sm:text-sm font-semibold text-[#fff7e2] text-center">
          <span className="md:hidden">
            Trồng nông sản · Nấu 18 món ngon · Phục vụ thực khách
          </span>
          <span className="hidden md:inline">
            WASD / Mũi tên Di chuyển · Shift Chạy nhanh · Space / Enter Hành động
          </span>
        </p>
      </div>
    </div>
  );
}
