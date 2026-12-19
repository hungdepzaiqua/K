import type { TycoonAssets } from '../assets/assetLoader';
import { getStarRating, type TycoonGameState } from '../tycoonRules';

interface DaySummaryModalProps {
  assets: TycoonAssets;
  state: TycoonGameState;
  onNextDay: () => void;
}

export function DaySummaryModal({ assets, state, onNextDay }: DaySummaryModalProps) {
  const stars = getStarRating(state.starPoints);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Tổng kết cuối ngày"
      className="fixed inset-0 z-50 bg-[#140a05]/80 flex items-center justify-center p-4"
    >
      <div className="w-full max-w-[390px] bg-[#f7ebd2] border-4 border-[#6d411f] rounded-2xl shadow-[0_8px_0_#3b200c] p-5 text-[#3c210e] relative">
        <div className="flex flex-col items-center text-center mb-4">
          <img
            src={assets.portraits.chefSparkle}
            alt="Đầu bếp"
            className="w-16 h-16 rounded-full bg-[#fff5de] border-2 border-[#c88c45] object-cover mb-2"
          />
          <h2
            className="text-2xl font-bold text-[#462612]"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Tổng Kết Ngày {state.day}
          </h2>
          <p className="text-xs font-bold text-[#7c4f2b]">
            Tiến trình đã được tự động lưu lại!
          </p>
        </div>

        <div className="flex flex-col gap-2.5 mb-5">
          <div className="flex items-center justify-between bg-[#ead5ae] border-2 border-[#b58750] rounded-xl px-3.5 py-2.5">
            <span className="text-sm font-bold text-[#4d2d15]">Xu kiếm được hôm nay</span>
            <span className="text-lg font-extrabold text-[#a75c0f] tabular-nums">
              +{state.dayCoinsEarned} xu
            </span>
          </div>

          <div className="flex items-center justify-between bg-[#ead5ae] border-2 border-[#b58750] rounded-xl px-3.5 py-2.5">
            <span className="text-sm font-bold text-[#4d2d15]">Đánh giá quán ăn</span>
            <span className="text-lg font-extrabold text-[#b47b0c] tabular-nums">
              {stars.toFixed(1)} / 5.0 ★
            </span>
          </div>

          <div className="flex items-center justify-between bg-[#ead5ae] border-2 border-[#b58750] rounded-xl px-3.5 py-2.5">
            <span className="text-sm font-bold text-[#4d2d15]">Khách hài lòng</span>
            <span className="text-lg font-extrabold text-[#2e6b21] tabular-nums">
              {state.dayHappyCustomers} khách
            </span>
          </div>
        </div>

        <button
          type="button"
          data-testid="btn-next-day"
          onClick={onNextDay}
          className="min-h-[48px] w-full rounded-xl bg-[#d97724] hover:bg-[#e58431] active:translate-y-0.5 text-[#fffaf0] text-base font-extrabold border-2 border-[#5b2f10] shadow-[0_4px_0_#5b2f10] cursor-pointer"
        >
          Sang Ngày {state.day + 1}
        </button>
      </div>
    </div>
  );
}
