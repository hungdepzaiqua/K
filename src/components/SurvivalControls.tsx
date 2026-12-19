import { FormEvent, useState } from 'react';
import { computeDiceSuccessChance } from '../game/survivalItems';
import { DIFFICULTIES, QUICK_ACTIONS, type DifficultyId } from '../game/survivalTypes';

interface SurvivalControlsProps {
  disabled: boolean;
  isLoading: boolean;
  inventory: string[];
  statuses: string[];
  danger: number;
  difficulty: DifficultyId;
  errorMessage: string | null;
  onDismissError: () => void;
  onPreviewAction: (action: string | null) => void;
  onSubmitAction: (action: string) => Promise<boolean>;
}

function QuickActionIcon({ id }: { id: string }) {
  if (id === 'scavenge') {
    return (
      <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0 text-[#e4b966]" aria-hidden="true">
        <path
          d="M8 7V5a4 4 0 0 1 8 0v2m-9 0h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2Zm2 6h6"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (id === 'fortify') {
    return (
      <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0 text-[#e4b966]" aria-hidden="true">
        <path
          d="m14.5 5.5 4 4m-11 11 9-9M7 7l3 3m4 4 3 3M5 10l4-4 3 3-4 4-3-3Z"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (id === 'rest') {
    return (
      <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0 text-[#f59e0b]" aria-hidden="true">
        <path
          d="M12 4c2.5 3 4 5.2 4 7.5a4 4 0 1 1-8 0C8 9.2 9.5 7 12 4Zm-6 15 12-3m-12 0 12 3"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0 text-[#e4b966]" aria-hidden="true">
      <path
        d="M4 17 19 6l2 3-15 11-2-3Zm4 2-2 2m9-11 2 3"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function SurvivalControls({
  disabled,
  isLoading,
  inventory,
  statuses,
  danger,
  difficulty,
  errorMessage,
  onDismissError,
  onPreviewAction,
  onSubmitAction,
}: SurvivalControlsProps) {
  const [customAction, setCustomAction] = useState('');
  const [hoveredQuick, setHoveredQuick] = useState<string | null>(null);

  const difficultyBonus = DIFFICULTIES[difficulty]?.diceBonus ?? 0;
  const activeHintAction = customAction.trim() || hoveredQuick || '';
  const estimatedChance = activeHintAction
    ? computeDiceSuccessChance(activeHintAction, inventory, statuses, danger, difficultyBonus)
    : null;

  const handleCustomChange = (value: string) => {
    setCustomAction(value);
    const trimmed = value.trim();
    onPreviewAction(trimmed ? trimmed : null);
  };

  const handleCustomSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (disabled) return;
    const trimmed = customAction.trim();
    if (!trimmed) {
      await onSubmitAction('');
      return;
    }
    const succeeded = await onSubmitAction(trimmed);
    if (succeeded) {
      setCustomAction('');
      onPreviewAction(null);
    }
  };

  return (
    <section className="rpg-emerald-band rpg-dock-section border-2 border-[#9e7b44] rounded-lg p-3 space-y-2">
      {errorMessage && (
        <div
          role="alert"
          data-testid="error-banner"
          className="flex items-start justify-between gap-3 rounded bg-[#4f1818] border border-[#e08a6d] px-3.5 py-2 text-sm text-[#fde2d4]"
        >
          <span>{errorMessage}</span>
          <button
            type="button"
            onClick={onDismissError}
            aria-label="Đóng thông báo lỗi"
            className="text-[#fde2d4] hover:text-white font-bold px-1.5 py-0.5 rounded cursor-pointer shrink-0"
          >
            &times;
          </button>
        </div>
      )}

      {/* Dock Row: 4 Compact Carved Quick Action Tiles + Wide Custom Input + Gold Submit */}
      <div className="rpg-dock-row flex flex-col lg:flex-row items-stretch lg:items-center gap-2.5">
        <div className="rpg-quick-grid grid grid-cols-2 sm:grid-cols-4 gap-2 shrink-0">
          {QUICK_ACTIONS.map((item) => (
            <button
              key={item.id}
              type="button"
              disabled={disabled}
              title={`${item.label} (Phím ${item.hotkey}) — ${item.hint}`}
              onMouseEnter={() => {
                if (!disabled && !customAction.trim()) {
                  setHoveredQuick(item.label);
                  onPreviewAction(item.label);
                }
              }}
              onMouseLeave={() => {
                setHoveredQuick(null);
                if (!customAction.trim()) onPreviewAction(null);
              }}
              onFocus={() => {
                if (!disabled && !customAction.trim()) {
                  setHoveredQuick(item.label);
                  onPreviewAction(item.label);
                }
              }}
              onBlur={() => {
                setHoveredQuick(null);
                if (!customAction.trim()) onPreviewAction(null);
              }}
              onClick={() => void onSubmitAction(item.label)}
              className="group relative flex items-center gap-2 px-2.5 py-2 rounded border-2 border-[#9e7b44] bg-[#163a2e] hover:bg-[#1e4d3d] hover:border-[#e0b86b] disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer lg:w-[122px] min-h-[48px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e5be6d]"
            >
              <QuickActionIcon id={item.id} />
              <span className="font-display text-[11px] font-bold tracking-wide text-[#f4e6c8] group-hover:text-[#fde68a] uppercase leading-tight text-left pr-3">
                {item.label}
              </span>
              <span className="font-num text-[10px] font-bold text-[#cbb285] bg-[#0e241c] border border-[#8c6b3b]/70 px-1 rounded absolute top-1 right-1 leading-tight">
                {item.hotkey}
              </span>
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => void handleCustomSubmit(e)}
          className="flex-1 flex flex-col sm:flex-row items-stretch sm:items-center gap-2 min-w-0"
        >
          <label htmlFor="custom-action-input" className="sr-only">
            Nhập hành động tùy chỉnh
          </label>
          <div className="relative flex-1 min-w-[220px]">
            <input
              id="custom-action-input"
              type="text"
              maxLength={120}
              value={customAction}
              disabled={disabled}
              onChange={(e) => handleCustomChange(e.target.value)}
              placeholder="Nhập hành động tự do của bạn (Ví dụ: Cầm súng cảnh giác, mở hé cửa hỏi chuyện...)..."
              className="w-full h-12 bg-[#1b1510] text-[#f4e8cd] placeholder:text-[#a89578] border-2 border-[#8c6b3b] rounded px-3.5 pr-14 text-sm outline-none focus:border-[#e5be6d] disabled:opacity-45 disabled:cursor-not-allowed"
            />
            <span className="font-num text-[10px] text-[#b49d79] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none">
              {customAction.length}/120
            </span>
          </div>

          <button
            type="submit"
            disabled={disabled}
            className="rpg-gold-btn h-12 px-5 rounded border-2 border-[#f3d696] text-[#221509] font-display font-bold text-sm tracking-wider uppercase transition-transform active:scale-[0.99] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e5be6d]"
          >
            {isLoading ? 'Đang xử lý...' : 'Gửi hành động'}
          </button>
        </form>
      </div>

      {/* Quiet Dice Odds & Tip Line */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#cbb894] px-0.5">
        <span>
          Xà beng / Rìu và Bộ đàm cũ giúp tăng tỷ lệ xúc xắc thành công.
        </span>
        <span className="font-num font-semibold text-[#e8c67c]">
          {estimatedChance !== null
            ? `Tỷ lệ xúc xắc dự kiến: ${estimatedChance}%`
            : 'Chọn nhanh (1–4) hoặc nhập hành động'}
        </span>
      </div>
    </section>
  );
}
