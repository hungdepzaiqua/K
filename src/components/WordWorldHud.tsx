import { useState, type FormEvent } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { DEMO_LEVELS } from '../game/wordLevels';
import { QUICK_WORD_CHIPS } from '../game/wordDictionary';
import type { WordEntity } from '../game/wordWorldTypes';

interface WordWorldHudProps {
  levelIndex: number;
  activeWords: WordEntity[];
  maxActiveWords: number;
  lastSpawnedNote: string | null;
  muted: boolean;
  volume: number;
  onSelectLevel: (idx: number) => void;
  onRestartLevel: () => void;
  onPause: () => void;
  onToggleMute: () => void;
  onVolumeChange: (val: number) => void;
  onSpawnWord: (word: string) => void;
  onTouchInput: (control: 'left' | 'right' | 'jump', pressed: boolean) => void;
}

export function WordWorldHud({
  levelIndex,
  activeWords,
  maxActiveWords,
  lastSpawnedNote,
  muted,
  volume,
  onSelectLevel,
  onRestartLevel,
  onPause,
  onToggleMute,
  onVolumeChange,
  onSpawnWord,
  onTouchInput,
}: WordWorldHudProps) {
  const [draftWord, setDraftWord] = useState('');
  const level = DEMO_LEVELS[levelIndex] ?? DEMO_LEVELS[0];

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = draftWord.trim();
    if (!cleaned) return;
    onSpawnWord(cleaned);
    setDraftWord('');
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-2.5 sm:p-4">
      {/* Top Perimeter Clusters: Level & Objective (Left) + Stage/Audio Controls (Right) */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="pointer-events-auto dream-hud-plate px-3 py-2 max-w-[min(92vw,440px)]">
          <div className="flex items-center gap-2.5 text-xs sm:text-sm font-bold text-[#eae2ff]">
            <span className="font-pixel text-[#9ff5e6] tracking-wide">{level.name}</span>
            <span className="text-[#6d6091]" aria-hidden="true">
              ·
            </span>
            <span
              data-testid="active-words-count"
              className="font-mono tabular-nums text-[11px] sm:text-xs text-[#c7bce6]"
            >
              Từ: {activeWords.length}/{maxActiveWords}
            </span>
          </div>
          <p className="mt-0.5 text-[11px] sm:text-xs text-[#b5a9d9] leading-snug">
            {lastSpawnedNote ?? level.hint}
          </p>
        </div>

        <div className="pointer-events-auto flex flex-wrap items-center gap-1.5">
          {/* Quick Level Switcher */}
          <div className="dream-hud-plate flex items-center gap-1 p-1">
            {DEMO_LEVELS.map((lvl, idx) => (
              <button
                key={lvl.index}
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onSelectLevel(idx);
                }}
                aria-label={`Chuyển sang Màn ${idx + 1}`}
                className={`px-2 py-1 text-[11px] font-bold font-mono tabular-nums transition-colors cursor-pointer whitespace-nowrap ${
                  idx === levelIndex
                    ? 'bg-[#3d3163] text-[#9ff5e6] border border-[#7c6ab8]'
                    : 'text-[#b5a9d9] hover:text-[#eae2ff] hover:bg-[#231b3b]'
                }`}
              >
                Màn {idx + 1}
              </button>
            ))}
          </div>

          {/* Audio Cluster */}
          <div className="dream-hud-plate flex items-center gap-1.5 px-2 py-1">
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleMute();
              }}
              aria-label={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
              title={muted ? 'Bật âm thanh (M)' : 'Tắt âm thanh (M)'}
              className="w-7 h-7 flex items-center justify-center text-[#eae2ff] hover:text-[#9ff5e6] cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4 text-[#f28b82]" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={muted ? 0 : volume}
              onChange={(e) => onVolumeChange(Number(e.target.value))}
              aria-label="Âm lượng"
              className="w-14 sm:w-16 accent-[#9ff5e6] cursor-pointer"
            />
          </div>

          {/* Restart & Pause */}
          <div className="dream-hud-plate flex items-center gap-1 p-1">
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onRestartLevel();
              }}
              aria-label="Chơi lại màn"
              title="Chơi lại màn (R)"
              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] sm:text-xs font-semibold text-[#eae2ff] hover:text-[#9ff5e6] hover:bg-[#231b3b] cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Chơi lại</span>
            </button>
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onPause();
              }}
              aria-label="Tạm dừng"
              title="Tạm dừng (P)"
              className="inline-flex items-center justify-center w-7 h-7 text-[#eae2ff] hover:text-[#9ff5e6] hover:bg-[#231b3b] cursor-pointer"
            >
              <Pause className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Perimeter Dock: Touch D-Pad (mobile/tablet) + Compact Word Forge Bar */}
      <div className="flex flex-col gap-2 items-center w-full">
        {/* Touch Controls visible on small/touch screens */}
        <div className="pointer-events-auto flex md:hidden w-full items-center justify-between px-1">
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Đi sang trái"
              onPointerDown={() => onTouchInput('left', true)}
              onPointerUp={() => onTouchInput('left', false)}
              onPointerLeave={() => onTouchInput('left', false)}
              onPointerCancel={() => onTouchInput('left', false)}
              className="dream-touch-btn w-12 h-12 flex items-center justify-center active:scale-95 select-none touch-none"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>
            <button
              type="button"
              aria-label="Đi sang phải"
              onPointerDown={() => onTouchInput('right', true)}
              onPointerUp={() => onTouchInput('right', false)}
              onPointerLeave={() => onTouchInput('right', false)}
              onPointerCancel={() => onTouchInput('right', false)}
              className="dream-touch-btn w-12 h-12 flex items-center justify-center active:scale-95 select-none touch-none"
            >
              <ChevronRight className="w-6 h-6" />
            </button>
          </div>
          <button
            type="button"
            aria-label="Nhảy"
            onPointerDown={() => onTouchInput('jump', true)}
            onPointerUp={() => onTouchInput('jump', false)}
            onPointerLeave={() => onTouchInput('jump', false)}
            onPointerCancel={() => onTouchInput('jump', false)}
            className="dream-touch-btn px-5 h-12 font-bold text-xs uppercase whitespace-nowrap active:scale-95 select-none touch-none"
          >
            Nhảy
          </button>
        </div>

        {/* Word Typing & Quick Pick Dock */}
        <div className="pointer-events-auto dream-hud-plate w-full max-w-3xl px-2.5 py-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 sm:pb-0">
            {QUICK_WORD_CHIPS.map((word) => {
              const isSuggested = level.suggestedWords.includes(word);
              return (
                <button
                  key={word}
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onSpawnWord(word);
                  }}
                  className={`px-2.5 py-1.5 text-xs font-bold font-mono tracking-wide transition-colors cursor-pointer whitespace-nowrap shrink-0 border ${
                    isSuggested
                      ? 'bg-[#2a2147] border-[#7f6dc2] text-[#9ff5e6] hover:bg-[#372b5c]'
                      : 'bg-[#19142b] border-[#3d335e] text-[#d5cbe8] hover:bg-[#261f40]'
                  }`}
                >
                  {word}
                </button>
              );
            })}
          </div>

          <form onSubmit={handleSubmit} className="flex flex-1 items-center gap-1.5 min-w-0">
            <label htmlFor="word-forge-input" className="sr-only">
              Nhập từ ngữ để triệu hồi vật thể
            </label>
            <input
              id="word-forge-input"
              type="text"
              maxLength={18}
              value={draftWord}
              onChange={(e) => setDraftWord(e.target.value)}
              placeholder="Gõ từ bất kỳ (vd: ĐE, CẦU, MÂY)..."
              className="flex-1 min-w-0 bg-[#100c1c] border border-[#45396b] px-2.5 py-1.5 text-xs sm:text-sm text-[#f1ecff] placeholder:text-[#7c709e] focus:outline-none focus:border-[#9ff5e6]"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#5a468c] hover:bg-[#6e57a8] border border-[#9f8ce0] text-xs sm:text-sm font-bold text-[#ffffff] cursor-pointer whitespace-nowrap shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#9ff5e6]" />
              <span>Viết từ</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
