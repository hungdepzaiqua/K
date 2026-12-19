import { useEffect } from 'react';
import { FolderOpen, History } from 'lucide-react';
import type { SurvivalRecords } from '../game/survivalStorage';

interface SurvivalTitleScreenProps {
  hasSavedRun: boolean;
  savedDay: number;
  records: SurvivalRecords;
  archiveCount: number;
  importError: string | null;
  onDismissImportError: () => void;
  onStartNew: () => void;
  onContinue: () => void;
  onImportSave: () => void;
  onOpenArchive: () => void;
}

export function SurvivalTitleScreen({
  hasSavedRun,
  savedDay,
  records,
  archiveCount,
  importError,
  onDismissImportError,
  onStartNew,
  onContinue,
  onImportSave,
  onOpenArchive,
}: SurvivalTitleScreenProps) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && e.target.closest('[role="dialog"]')) {
        return;
      }
      if (e.key === 'Enter' || e.key === ' ') {
        const activeTag = document.activeElement?.tagName;
        if (activeTag === 'BUTTON') return;
        e.preventDefault();
        if (hasSavedRun) {
          onContinue();
        } else {
          onStartNew();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [hasSavedRun, onContinue, onStartNew]);

  return (
    <main className="relative min-h-screen w-full overflow-hidden bg-[#16110d] flex items-center">
      {/* Illustrated Key Art Backdrop */}
      <div className="absolute inset-0">
        <img
          src="/src/assets/images/title_bunker_art_1797259407522.jpg"
          alt="Cửa hầm trú ẩn nhìn ra thành phố đổ nát hậu tận thế"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#131f19] via-[#131f19]/92 to-[#16110d]/35"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#16110d] via-transparent to-[#131f19]/55"
        />
      </div>

      {/* Left-third Content Lockup */}
      <div className="relative z-10 w-full max-w-[1280px] mx-auto px-6 py-10 md:px-10">
        <div className="max-w-xl space-y-5">
          {/* Custom Inline SVG Ornate Medallion Emblem */}
          <div className="inline-flex items-center gap-3">
            <svg viewBox="0 0 40 40" className="w-10 h-10 shrink-0" aria-hidden="true">
              <circle cx="20" cy="20" r="18" fill="#133027" stroke="#d4af6a" strokeWidth="2.2" />
              <path
                d="M12 25 L20 11 L28 25 Z"
                fill="none"
                stroke="#f4e6c8"
                strokeWidth="2"
                strokeLinejoin="round"
              />
              <circle cx="20" cy="21" r="2.2" fill="#e5be6d" />
            </svg>
            <span className="text-xs font-bold tracking-widest uppercase text-[#e8c67c]">
              Chiến dịch sinh tồn · 10 Ngày sống sót
            </span>
          </div>

          <div className="space-y-2.5">
            <h1
              className="font-display text-3xl sm:text-5xl md:text-6xl font-bold tracking-tight text-[#f6e8c8] leading-[1.08]"
              style={{ textWrap: 'balance' }}
            >
              Sinh Tồn Tận Thế: 10 Ngày Sống Sót
            </h1>
            <p className="text-sm sm:text-lg text-[#e3d5b7] leading-relaxed max-w-lg">
              Giữ Lương thực, Nhiên liệu và Tinh thần lớn hơn 0 qua 10 ngày khắc nghiệt. Mọi quyết định và vật phẩm của bạn đều được Quản Trò AI phân xử theo nhân quả thực tế.
            </p>
          </div>

          {importError && (
            <div
              role="alert"
              className="flex items-start justify-between gap-3 rounded bg-[#4f1818] border border-[#e08a6d] px-3.5 py-2 text-xs sm:text-sm text-[#fde2d4]"
            >
              <span>{importError}</span>
              <button
                type="button"
                onClick={onDismissImportError}
                aria-label="Đóng thông báo lỗi"
                className="font-bold px-1.5 cursor-pointer"
              >
                &times;
              </button>
            </div>
          )}

          {/* Primary Actions */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            {hasSavedRun ? (
              <>
                <button
                  type="button"
                  data-start="true"
                  onClick={onContinue}
                  className="rpg-gold-btn px-6 py-3 rounded border-2 border-[#f3d696] text-[#221509] font-display font-bold text-sm sm:text-base uppercase tracking-wider cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e5be6d]"
                >
                  Tiếp tục lượt chơi dở (Ngày {savedDay})
                </button>
                <button
                  type="button"
                  onClick={onStartNew}
                  className="px-5 py-3 rounded bg-[#163a2e] hover:bg-[#1e4d3d] text-[#f4e6c8] border-2 border-[#9e7b44] font-semibold text-sm sm:text-base transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e5be6d]"
                >
                  Chơi mới từ Ngày 1
                </button>
              </>
            ) : (
              <button
                type="button"
                data-start="true"
                onClick={onStartNew}
                className="rpg-gold-btn px-7 py-3.5 rounded border-2 border-[#f3d696] text-[#221509] font-display font-bold text-base uppercase tracking-wider cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e5be6d]"
              >
                Bắt đầu sinh tồn
              </button>
            )}
          </div>

          {/* Secondary Utility Actions */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onImportSave}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-[#1a2c24]/90 hover:bg-[#223b30] border border-[#9e7b44]/85 text-xs font-semibold text-[#f4e6c8] cursor-pointer transition-colors"
            >
              <FolderOpen className="w-3.5 h-3.5 text-[#e5be6d]" />
              <span>Nạp File Save (.json)</span>
            </button>

            <button
              type="button"
              onClick={onOpenArchive}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-[#1a2c24]/90 hover:bg-[#223b30] border border-[#9e7b44]/85 text-xs font-semibold text-[#f4e6c8] cursor-pointer transition-colors"
            >
              <History className="w-3.5 h-3.5 text-[#e5be6d]" />
              <span>Lịch sử các lần sinh tồn ({archiveCount})</span>
            </button>
          </div>

          {/* Unboxed Metadata Line */}
          {records.runsPlayed > 0 && (
            <div className="flex flex-wrap items-center gap-2 text-sm text-[#cbb894] font-num">
              <span>Kỷ lục: {records.bestScore} điểm</span>
              <span aria-hidden="true">·</span>
              <span>Sống sót thành công: {records.wins}/{records.runsPlayed} lượt</span>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Control Hint */}
      <div className="absolute bottom-3 left-0 right-0 z-10 px-6 md:px-10 hidden sm:block">
        <div className="max-w-[1280px] mx-auto text-xs text-[#b8a582]">
          Enter / Space Bắt đầu · Phím 1–4 Chọn hành động nhanh · M Tắt/Bật âm thanh
        </div>
      </div>
    </main>
  );
}
