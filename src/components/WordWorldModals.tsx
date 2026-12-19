import { DEMO_LEVELS } from '../game/wordLevels';

interface TitleOverlayProps {
  onStart: () => void;
}

export function WordWorldTitleOverlay({ onStart }: TitleOverlayProps) {
  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between p-6 sm:p-10 pointer-events-none">
      {/* Upper Negative-Space Title Lockup */}
      <div className="max-w-xl pt-4 sm:pt-8 pointer-events-auto">
        <div className="inline-flex items-center gap-3 mb-3">
          {/* Custom Inline Pixel-Dreamcore Crest SVG */}
          <svg
            viewBox="0 0 36 36"
            className="w-10 h-10 shrink-0"
            shapeRendering="crispEdges"
            aria-hidden="true"
          >
            <rect x="2" y="2" width="32" height="32" fill="#17122b" stroke="#7c6ab8" strokeWidth="2" />
            <rect x="8" y="10" width="20" height="5" fill="#9aa6c2" />
            <rect x="13" y="15" width="10" height="5" fill="#4e5568" />
            <rect x="10" y="20" width="16" height="4" fill="#606980" />
            <rect x="25" y="6" width="3" height="3" fill="#9ff5e6" />
          </svg>
          <span className="text-xs font-mono tracking-widest text-[#9ff5e6]">
            DEMO 2D PIXEL · DARK DREAMCORE
          </span>
        </div>

        <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-[#f1ecff] leading-tight drop-shadow-[0_3px_0_#090712]">
          Thế Giới Viết Từ Ngữ
        </h1>

        <p className="mt-3 text-sm sm:text-base text-[#c5bae3] max-w-md leading-relaxed">
          Mỗi chữ bạn gõ hóa thành vật thể thật có trọng lượng, độ nảy và sức nóng trong cõi mộng u tối.
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button
            type="button"
            data-start="true"
            onClick={onStart}
            className="px-6 py-3 bg-[#614b99] hover:bg-[#745bb3] border-2 border-[#a994db] text-sm sm:text-base font-bold text-white shadow-[0_4px_0_#100b1f] active:translate-y-0.5 cursor-pointer transition-colors"
          >
            Bắt đầu
          </button>
        </div>
      </div>

      {/* Flat Single-Line Control Hint at Bottom Safe Margin */}
      <div className="text-xs text-[#a598c9] font-mono">
        A / D hoặc Mũi tên: Di chuyển · W / Space: Nhảy · Gõ từ (ĐE, CẦU, LÒ XO, LỬA) để giải đố · P: Tạm dừng
      </div>
    </div>
  );
}

interface PauseModalProps {
  levelIndex: number;
  onResume: () => void;
  onRestart: () => void;
  onReturnTitle: () => void;
}

export function WordWorldPauseModal({
  levelIndex,
  onResume,
  onRestart,
  onReturnTitle,
}: PauseModalProps) {
  const level = DEMO_LEVELS[levelIndex] ?? DEMO_LEVELS[0];
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#07050e]/75 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="pause-title"
        className="dream-hud-plate w-full max-w-sm p-6 text-center space-y-4"
      >
        <h2 id="pause-title" className="font-display text-2xl font-bold text-[#f1ecff]">
          Tạm dừng
        </h2>
        <p className="text-xs text-[#b5a9d9]">{level.name}</p>
        <div className="flex flex-col gap-2 pt-1">
          <button
            type="button"
            onClick={onResume}
            className="w-full py-2.5 bg-[#614b99] hover:bg-[#745bb3] border border-[#a994db] text-sm font-bold text-white cursor-pointer"
          >
            Tiếp tục
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="w-full py-2.5 bg-[#201938] hover:bg-[#2d234d] border border-[#4e4078] text-sm font-semibold text-[#e6dcf5] cursor-pointer"
          >
            Chơi lại màn
          </button>
          <button
            type="button"
            onClick={onReturnTitle}
            className="w-full py-2.5 bg-[#161126] hover:bg-[#221a3b] border border-[#3a2f5c] text-sm text-[#b5a9d9] cursor-pointer"
          >
            Màn hình chính
          </button>
        </div>
      </div>
    </div>
  );
}

interface OutcomeModalProps {
  kind: 'cleared' | 'failed';
  levelIndex: number;
  clearTimeSec: number;
  wordsUsed: number;
  onNextLevel: () => void;
  onReplay: () => void;
}

export function WordWorldOutcomeModal({
  kind,
  levelIndex,
  clearTimeSec,
  wordsUsed,
  onNextLevel,
  onReplay,
}: OutcomeModalProps) {
  const isLastLevel = levelIndex >= DEMO_LEVELS.length - 1;
  const level = DEMO_LEVELS[levelIndex] ?? DEMO_LEVELS[0];

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#07050e]/75 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="outcome-title"
        className="dream-hud-plate w-full max-w-sm p-6 text-center space-y-4"
      >
        <h2 id="outcome-title" className="font-display text-2xl font-bold text-[#f1ecff]">
          {kind === 'failed'
            ? 'Rơi vào vực sâu'
            : isLastLevel
              ? 'Hoàn thành bản Demo'
              : 'Qua màn thành công'}
        </h2>
        <p className="text-xs text-[#b5a9d9]">{level.name}</p>

        <div className="grid grid-cols-2 gap-2 py-2 border-y border-[#3b305c] text-center">
          <div>
            <div className="text-[11px] text-[#9e91c4]">Thời gian</div>
            <div className="font-mono tabular-nums text-lg font-bold text-[#9ff5e6]">
              {Math.round(clearTimeSec)}s
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[#9e91c4]">Số từ đã viết</div>
            <div className="font-mono tabular-nums text-lg font-bold text-[#e6dcf5]">
              {wordsUsed}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          {kind === 'cleared' && !isLastLevel && (
            <button
              type="button"
              data-start="true"
              onClick={onNextLevel}
              className="w-full py-2.5 bg-[#3d857b] hover:bg-[#4ba195] border border-[#9ff5e6] text-sm font-bold text-white cursor-pointer"
            >
              Màn tiếp theo
            </button>
          )}
          <button
            type="button"
            data-start={kind === 'failed' || isLastLevel ? 'true' : undefined}
            onClick={onReplay}
            className="w-full py-2.5 bg-[#614b99] hover:bg-[#745bb3] border border-[#a994db] text-sm font-bold text-white cursor-pointer"
          >
            {kind === 'failed' ? 'Thử lại màn này' : isLastLevel ? 'Chơi lại từ Màn 1' : 'Chơi lại màn'}
          </button>
        </div>
      </div>
    </div>
  );
}
