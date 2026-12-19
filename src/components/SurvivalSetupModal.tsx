import { useEffect, useState } from 'react';
import {
  DIFFICULTIES,
  SCENARIOS,
  type DifficultyId,
  type ScenarioId,
} from '../game/survivalTypes';

interface SurvivalSetupModalProps {
  initialScenario: ScenarioId;
  initialDifficulty: DifficultyId;
  hasUnfinishedSave: boolean;
  savedDay: number;
  canCancel: boolean;
  onConfirmStart: (scenario: ScenarioId, difficulty: DifficultyId) => void;
  onContinueSaved?: () => void;
  onClose: () => void;
}

const SCENARIO_LIST = Object.values(SCENARIOS);
const DIFFICULTY_LIST = Object.values(DIFFICULTIES);

export function SurvivalSetupModal({
  initialScenario,
  initialDifficulty,
  hasUnfinishedSave,
  savedDay,
  canCancel,
  onConfirmStart,
  onContinueSaved,
  onClose,
}: SurvivalSetupModalProps) {
  const [selectedScenario, setSelectedScenario] = useState<ScenarioId>(initialScenario);
  const [selectedDifficulty, setSelectedDifficulty] = useState<DifficultyId>(initialDifficulty);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="setup-modal-title"
      data-testid="setup-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-2 sm:p-4 overflow-y-auto"
    >
      <div className="w-full max-w-4xl max-h-[94vh] overflow-y-auto survival-scroll rpg-board-shell border-2 border-[#c8a15a] rounded-xl shadow-2xl">
        {/* Emerald Header */}
        <div className="rpg-emerald-band border-b-2 border-[#8c6b3b] px-4 py-3 flex items-center justify-between gap-3 sticky top-0 z-10">
          <div>
            <h2
              id="setup-modal-title"
              className="font-display text-lg sm:text-xl font-bold text-[#f4e6c8] uppercase tracking-wide"
            >
              Thiết lập chiến dịch sinh tồn
            </h2>
            <p className="text-xs text-[#d6c29b]">
              Chọn bối cảnh khởi đầu và độ khó trước khi bước vào Ngày 1
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng thiết lập"
            className="w-8 h-8 rounded bg-[#163a2e] hover:bg-[#1e4d3d] border border-[#9e7b44] text-[#f4e6c8] font-bold cursor-pointer shrink-0"
          >
            &times;
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-5">
          {/* Scenario Picker */}
          <div className="space-y-2.5">
            <h3 className="font-display text-sm sm:text-base font-bold text-[#e8c67c] uppercase tracking-wide">
              1. Chọn bối cảnh khởi đầu
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {SCENARIO_LIST.map((sc) => {
                const isSelected = selectedScenario === sc.id;
                return (
                  <button
                    key={sc.id}
                    type="button"
                    data-testid={`scenario-${sc.id}`}
                    aria-pressed={isSelected}
                    onClick={() => setSelectedScenario(sc.id)}
                    className={`text-left rounded-lg border-2 p-3.5 transition-all cursor-pointer flex flex-col justify-between gap-2.5 ${
                      isSelected
                        ? 'bg-[#173d31] border-[#e5be6d] shadow-[0_0_0_1px_rgba(229,190,109,0.5)]'
                        : 'bg-[#1f1610]/90 hover:bg-[#2a1d15] border-[#8c6b3b]/70'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-sm sm:text-base font-bold text-[#f6e8c8]">
                          {sc.name}
                        </span>
                        {isSelected && (
                          <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-[#e5be6d] text-[#221509]">
                            Đã chọn
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#d6c5a3] leading-relaxed">{sc.description}</p>
                    </div>

                    <div className="space-y-1.5 pt-2 border-t border-[#8c6b3b]/40">
                      <div className="grid grid-cols-2 gap-1.5 font-num text-[11px]">
                        <span className="text-[#f4e6c8]">Lương thực: {sc.food}</span>
                        <span className="text-[#fbbf24]">Nhiên liệu: {sc.fuel}</span>
                        <span className="text-[#fdba74]">Tinh thần: {sc.morale}</span>
                        <span className="text-[#fca5a5]">Nguy hiểm: {sc.danger}</span>
                      </div>
                      <div className="text-[11px] text-[#a7d7c5]">
                        Trang bị: {sc.starterInventory.join(', ')}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Difficulty Picker */}
          <div className="space-y-2.5">
            <h3 className="font-display text-sm sm:text-base font-bold text-[#e8c67c] uppercase tracking-wide">
              2. Chọn độ khó sinh tồn
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {DIFFICULTY_LIST.map((diff) => {
                const isSelected = selectedDifficulty === diff.id;
                return (
                  <button
                    key={diff.id}
                    type="button"
                    data-testid={`difficulty-${diff.id}`}
                    aria-pressed={isSelected}
                    onClick={() => setSelectedDifficulty(diff.id)}
                    className={`text-left rounded-lg border-2 p-3.5 transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                      isSelected
                        ? 'bg-[#173d31] border-[#e5be6d] shadow-[0_0_0_1px_rgba(229,190,109,0.5)]'
                        : 'bg-[#1f1610]/90 hover:bg-[#2a1d15] border-[#8c6b3b]/70'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-sm font-bold text-[#f6e8c8]">
                        {diff.name}
                      </span>
                      {isSelected && (
                        <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-[#e5be6d] text-[#221509]">
                          Đã chọn
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#d6c5a3] leading-relaxed">{diff.description}</p>
                    <div className="font-num text-[11px] text-[#e8c67c]">
                      {diff.dailyFoodDrain > 0
                        ? `Tiêu hao qua ngày: -${diff.dailyFoodDrain} Thực / -${diff.dailyFuelDrain} Dầu`
                        : diff.diceBonus > 0
                          ? `Xúc xắc: +${diff.diceBonus}% may mắn`
                          : 'Tiêu hao chuẩn theo sự kiện'}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Actions Footer */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#8c6b3b]/50">
            <div className="flex flex-wrap items-center gap-2">
              {hasUnfinishedSave && onContinueSaved && (
                <button
                  type="button"
                  onClick={onContinueSaved}
                  className="px-4 py-2.5 rounded bg-[#163a2e] hover:bg-[#1e4d3d] border border-[#9e7b44] text-xs sm:text-sm font-bold text-[#f4e6c8] cursor-pointer"
                >
                  Tiếp tục lượt chơi dở (Ngày {savedDay})
                </button>
              )}
              {canCancel && (
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 rounded bg-[#281c14] hover:bg-[#36261b] border border-[#8c6b3b] text-xs sm:text-sm font-semibold text-[#e3d2af] cursor-pointer"
                >
                  Hủy
                </button>
              )}
            </div>

            <button
              type="button"
              data-testid="confirm-setup-btn"
              onClick={() => onConfirmStart(selectedScenario, selectedDifficulty)}
              className="rpg-gold-btn px-6 py-2.5 rounded border-2 border-[#f3d696] text-[#221509] font-display font-bold text-sm uppercase tracking-wider cursor-pointer whitespace-nowrap"
            >
              Bắt đầu Ngày 1
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
