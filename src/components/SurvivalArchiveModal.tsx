import { useEffect } from 'react';
import { Trash2, Trophy, Skull } from 'lucide-react';
import type { RunArchiveEntry } from '../game/survivalTypes';

interface SurvivalArchiveModalProps {
  entries: RunArchiveEntry[];
  onClearArchive: () => void;
  onClose: () => void;
}

function formatArchiveDate(iso: string): string {
  try {
    return new Date(iso).toLocaleString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export function SurvivalArchiveModal({
  entries,
  onClearArchive,
  onClose,
}: SurvivalArchiveModalProps) {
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
      aria-labelledby="archive-modal-title"
      data-testid="archive-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-2 sm:p-4 overflow-y-auto"
    >
      <div className="w-full max-w-3xl max-h-[90vh] flex flex-col rpg-board-shell border-2 border-[#c8a15a] rounded-xl shadow-2xl overflow-hidden">
        <div className="rpg-emerald-band border-b-2 border-[#8c6b3b] px-4 py-3 flex items-center justify-between gap-3 shrink-0">
          <div>
            <h2
              id="archive-modal-title"
              className="font-display text-lg sm:text-xl font-bold text-[#f4e6c8] uppercase tracking-wide"
            >
              Lịch sử các lần sinh tồn
            </h2>
            <p className="text-xs text-[#d6c29b]">
              Lưu tối đa 10 lượt chơi gần nhất đã kết thúc ({entries.length}/10)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng bảng thành tích"
            className="w-8 h-8 rounded bg-[#163a2e] hover:bg-[#1e4d3d] border border-[#9e7b44] text-[#f4e6c8] font-bold cursor-pointer shrink-0"
          >
            &times;
          </button>
        </div>

        <div className="p-4 sm:p-5 flex-1 overflow-y-auto survival-scroll space-y-3">
          {entries.length === 0 ? (
            <div className="rpg-parchment-panel rounded-lg border-2 border-[#9e7b44] p-6 text-center text-[#3d2b18] space-y-1.5">
              <p className="font-display text-base font-bold">Chưa có lượt chơi nào hoàn tất</p>
              <p className="text-xs text-[#5b4128]">
                Hãy hoàn thành 10 ngày sinh tồn hoặc kết thúc một chiến dịch để lưu vào bảng thành tích.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5" data-testid="archive-list">
              {entries.map((item) => (
                <article
                  key={item.id}
                  className={`rounded-lg border-2 p-3.5 space-y-1.5 ${
                    item.won
                      ? 'bg-[#123026]/95 border-[#d4af6a]'
                      : 'bg-[#2a1514]/95 border-[#a85544]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {item.won ? (
                        <Trophy className="w-4 h-4 text-[#f5d073] shrink-0" />
                      ) : (
                        <Skull className="w-4 h-4 text-[#fca5a5] shrink-0" />
                      )}
                      <span
                        className={`font-display text-sm font-bold uppercase ${
                          item.won ? 'text-[#f6e3b6]' : 'text-[#fecaca]'
                        }`}
                      >
                        {item.resultLabel}
                      </span>
                      {item.rankTitle && (
                        <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-[#221509]/70 border border-[#d4af6a]/60 text-[#f3d185]">
                          {item.rankTitle}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-3 font-num text-xs">
                      <span className="font-bold text-[#e8c67c]">{item.score} điểm</span>
                      <span className="text-[#cbb894]">{formatArchiveDate(item.playedAt)}</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#d6c5a3]">
                    <span>Bối cảnh: {item.scenarioLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span>Độ khó: {item.difficultyLabel}</span>
                  </div>

                  <p className="text-xs sm:text-sm text-[#f4e8cd] leading-relaxed">
                    {item.summary}
                  </p>
                </article>
              ))}
            </div>
          )}
        </div>

        <div className="rpg-emerald-band border-t-2 border-[#8c6b3b] px-4 py-3 flex items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={onClearArchive}
            disabled={entries.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-[#4f1818] hover:bg-[#6b2121] border border-[#c87a68] text-xs font-bold text-[#fde2d4] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Xóa lịch sử</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="rpg-gold-btn px-5 py-2 rounded border-2 border-[#f3d696] text-[#221509] font-display font-bold text-xs sm:text-sm uppercase tracking-wider cursor-pointer"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}
