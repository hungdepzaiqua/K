import type { WeatherKind } from '../tycoonRules';

interface SettingsModalProps {
  muted: boolean;
  weather: WeatherKind;
  onToggleAudio: () => void;
  onToggleWeather: () => void;
  onEndDayNow: () => void;
  onSaveNow: () => void;
  onReturnTitle: () => void;
  onClose: () => void;
}

export function SettingsModal({
  muted,
  weather,
  onToggleAudio,
  onToggleWeather,
  onEndDayNow,
  onSaveNow,
  onReturnTitle,
  onClose,
}: SettingsModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Cài đặt trò chơi"
      className="fixed inset-0 z-40 bg-[#190e07]/75 flex items-center justify-center p-4"
    >
      <div className="w-full max-w-[340px] bg-[#f7ebd2] border-4 border-[#6d411f] rounded-2xl shadow-[0_8px_0_#3b200c] p-4 text-[#3c210e]">
        <div className="flex items-center justify-between mb-3.5">
          <h2 className="text-lg font-extrabold text-[#462612]">Cài Đặt Quán Ăn</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cài đặt"
            className="min-h-[38px] min-w-[38px] rounded-lg bg-[#e4cea5] border-2 border-[#6d411f] font-extrabold cursor-pointer"
          >
            ✕
          </button>
        </div>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] w-full rounded-xl bg-[#d97724] text-[#fffaf0] font-extrabold text-sm border-2 border-[#5b2f10] shadow-[0_3px_0_#5b2f10] cursor-pointer"
          >
            Tiếp tục chơi
          </button>

          <button
            type="button"
            onClick={onToggleAudio}
            className="min-h-[44px] w-full rounded-xl bg-[#efe0bf] text-[#3f2411] font-bold text-sm border-2 border-[#8b5a2b] cursor-pointer"
          >
            {muted ? 'Âm thanh: Đang tắt (Bật lại)' : 'Âm thanh: Đang bật (Tắt)'}
          </button>

          <button
            type="button"
            onClick={onToggleWeather}
            className="min-h-[44px] w-full rounded-xl bg-[#efe0bf] text-[#3f2411] font-bold text-sm border-2 border-[#8b5a2b] cursor-pointer"
          >
            {weather === 'rain' ? 'Thời tiết: Mưa phùn (Đổi nắng)' : 'Thời tiết: Nắng nhẹ (Đổi mưa)'}
          </button>

          <button
            type="button"
            data-testid="btn-end-day"
            onClick={onEndDayNow}
            className="min-h-[44px] w-full rounded-xl bg-[#efe0bf] text-[#3f2411] font-bold text-sm border-2 border-[#8b5a2b] cursor-pointer"
          >
            Tổng kết ngày hôm nay
          </button>

          <button
            type="button"
            onClick={onSaveNow}
            className="min-h-[44px] w-full rounded-xl bg-[#4d933a] text-[#fffef6] font-extrabold text-sm border-2 border-[#2a541e] cursor-pointer"
          >
            Lưu tiến trình
          </button>

          <button
            type="button"
            onClick={onReturnTitle}
            className="min-h-[44px] w-full rounded-xl bg-[#844836] text-[#fff6ee] font-bold text-sm border-2 border-[#472014] cursor-pointer"
          >
            Về màn hình chính
          </button>
        </div>
      </div>
    </div>
  );
}
