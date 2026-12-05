import { useState } from 'react';
import { ChevronRight, SkipForward } from 'lucide-react';
import { StoryLine } from '../game/data';
import { PixelSpriteImg } from './PixelSpriteImg';

interface StoryDialogueModalProps {
  title: string;
  lines: StoryLine[];
  onFinish: () => void;
}

export function StoryDialogueModal({ title, lines, onFinish }: StoryDialogueModalProps) {
  const [index, setIndex] = useState(0);
  const current = lines[index];

  if (!current) {
    return null;
  }

  const isLast = index >= lines.length - 1;

  const handleNext = () => {
    if (isLast) {
      onFinish();
    } else {
      setIndex((i) => i + 1);
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-end md:items-center justify-center bg-black/70 p-4 md:p-8"
      role="dialog"
      aria-modal="true"
      aria-label={`Cốt truyện: ${title}`}
    >
      <div className="pixel-panel-warm w-full max-w-2xl rounded-xl p-5 md:p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-amber-900/60 pb-2.5">
          <span className="font-display font-bold text-sm text-amber-300">{title}</span>
          <span className="text-xs font-mono-num text-amber-200/70">
            Thoại {index + 1}/{lines.length}
          </span>
        </div>

        <div className="flex items-center gap-4 md:gap-5">
          <div className="w-20 h-20 rounded-xl bg-slate-900 border-2 border-amber-500/60 flex items-center justify-center shrink-0">
            <PixelSpriteImg spriteId={current.speakerId} alt={current.speakerName} size={64} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="font-display font-bold text-base text-amber-300 mb-1">
              {current.speakerName}
            </div>
            <p className="text-sm md:text-base text-amber-50 leading-relaxed">{current.text}</p>
          </div>
        </div>

        <div className="flex items-center justify-between pt-2">
          <button
            type="button"
            onClick={onFinish}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs text-slate-300 hover:text-white hover:bg-slate-800/80 cursor-pointer"
          >
            <SkipForward className="w-3.5 h-3.5" />
            Bỏ qua
          </button>

          <button
            type="button"
            onClick={handleNext}
            data-testid="story-next"
            className="pixel-btn inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-amber-500 text-slate-950 font-display font-bold text-sm cursor-pointer"
          >
            {isLast ? 'Vào Trận Ngay' : 'Tiếp theo'}
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
