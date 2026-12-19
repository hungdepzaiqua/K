import type { GameOutcome, SurvivalState } from '../game/survivalTypes';

interface SurvivalOutcomeModalProps {
  outcome: GameOutcome;
  state: SurvivalState;
  bestScore: number;
  onRestart: () => void;
}

export function SurvivalOutcomeModal({
  outcome,
  state,
  bestScore,
  onRestart,
}: SurvivalOutcomeModalProps) {
  return (
    <section
      role="alert"
      data-testid="outcome-banner"
      className={`rounded-lg border-2 p-5 space-y-4 shadow-lg ${
        outcome.won
          ? 'bg-gradient-to-b from-[#163a2e] to-[#0f271f] border-[#d4af6a]'
          : 'bg-gradient-to-b from-[#331313] to-[#1d0b0b] border-[#b91c1c]'
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1.5 flex-1 min-w-[260px]">
          {outcome.won && outcome.rankTitle && (
            <div className="text-xs font-bold uppercase tracking-wider text-[#f3d185]">
              Danh hiệu: {outcome.rankTitle}
            </div>
          )}
          <h2
            className={`font-display text-2xl sm:text-3xl font-bold tracking-wide uppercase ${
              outcome.won ? 'text-[#f6e3b6]' : 'text-[#fca5a5]'
            }`}
          >
            {outcome.won ? 'Sinh tồn thành công' : 'Thất bại — Căn cứ sụp đổ'}
          </h2>
          <p className="text-sm sm:text-base text-[#f4e8cd] leading-relaxed">
            {outcome.message}
          </p>
          {!outcome.won && outcome.epitaph && (
            <p className="text-xs sm:text-sm text-[#fde2d4] italic leading-relaxed border-t border-[#991b1b]/60 pt-2">
              Di chúc cuối: “{outcome.epitaph}”
            </p>
          )}
        </div>

        {outcome.won && outcome.score !== undefined && (
          <div className="rpg-parchment-plate border-2 border-[#9e7b44] rounded-md px-4 py-2.5 text-right shrink-0">
            <div className="text-xs font-semibold text-[#5c4327]">Tổng điểm sinh tồn</div>
            <div data-testid="final-score" className="font-num text-3xl font-bold text-[#2b1d10]">
              {outcome.score}
            </div>
          </div>
        )}
      </div>

      {/* End Game Stats Snapshot */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
        <div className="rpg-parchment-plate border border-[#9e7b44] rounded px-3 py-2">
          <span className="text-[#5c4327] font-semibold">Lương thực</span>
          <div className="font-num text-base font-bold text-[#2b1d10] mt-0.5">{state.food}</div>
        </div>
        <div className="rpg-parchment-plate border border-[#9e7b44] rounded px-3 py-2">
          <span className="text-[#5c4327] font-semibold">Nhiên liệu</span>
          <div className="font-num text-base font-bold text-[#2b1d10] mt-0.5">{state.fuel}</div>
        </div>
        <div className="rpg-parchment-plate border border-[#9e7b44] rounded px-3 py-2">
          <span className="text-[#5c4327] font-semibold">Tinh thần</span>
          <div className="font-num text-base font-bold text-[#2b1d10] mt-0.5">{state.morale}</div>
        </div>
        <div className="rpg-parchment-plate border border-[#9e7b44] rounded px-3 py-2">
          <span className="text-[#5c4327] font-semibold">Vật phẩm còn</span>
          <div className="font-num text-base font-bold text-[#2b1d10] mt-0.5">
            {state.inventory.length}
          </div>
        </div>
        <div className="rpg-parchment-plate border border-[#9e7b44] rounded px-3 py-2">
          <span className="text-[#5c4327] font-semibold">Độ Nguy Hiểm</span>
          <div className="font-num text-base font-bold text-[#2b1d10] mt-0.5">{state.danger}</div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <span className="font-num text-xs text-[#e5d2aa]">
          Điểm cao nhất (High Score): {Math.max(bestScore, outcome.score ?? 0)}
          {!outcome.won ? ` · Trụ vững: ${outcome.daysSurvived}/${state.maxDays} ngày` : ''}
        </span>
        <button
          type="button"
          data-start="true"
          onClick={onRestart}
          className="rpg-gold-btn px-5 py-2.5 rounded border-2 border-[#f3d696] text-[#221509] font-display font-bold text-sm uppercase tracking-wider cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e5be6d]"
        >
          Chơi lại
        </button>
      </div>
    </section>
  );
}
