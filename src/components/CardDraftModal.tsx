import { useEffect, useState } from 'react';
import { Check, Lock, Sparkles } from 'lucide-react';
import { PowerCardDef, RARITY_CONFIG } from '../game/data';
import { getCardPixelSpriteDataUrl } from '../game/pixelSprites';

interface CardDraftModalProps {
  waveNumber: number;
  cards: PowerCardDef[];
  onPickCard: (card: PowerCardDef) => void;
  modeLabel?: string;
}

const CATEGORY_VI: Record<PowerCardDef['category'], string> = {
  attack: 'Tấn Công',
  defense: 'Phòng Thủ',
  skill: 'Kỹ Năng',
  economy: 'Tài Nguyên',
};

const LOCK_DURATION_MS = 850;

export function CardDraftModal({
  waveNumber,
  cards,
  onPickCard,
  modeLabel,
}: CardDraftModalProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [lockRemainingMs, setLockRemainingMs] = useState<number>(LOCK_DURATION_MS);
  const cardIdsKey = cards.map((c) => c.id).join('|');

  useEffect(() => {
    setSelectedId(null);
    setLockRemainingMs(LOCK_DURATION_MS);
    const startedAt = performance.now();
    const timer = window.setInterval(() => {
      const elapsed = performance.now() - startedAt;
      const rem = Math.max(0, LOCK_DURATION_MS - elapsed);
      setLockRemainingMs(rem);
      if (rem <= 0) {
        window.clearInterval(timer);
      }
    }, 50);
    return () => window.clearInterval(timer);
  }, [waveNumber, cardIdsKey]);

  const isLocked = lockRemainingMs > 0;
  const selectedCard = cards.find((c) => c.id === selectedId) ?? null;

  const handleCardClick = (card: PowerCardDef) => {
    if (isLocked) return;
    if (selectedId === card.id) {
      onPickCard(card);
    } else {
      setSelectedId(card.id);
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="card-draft-title"
    >
      <div className="pixel-panel w-full max-w-3xl rounded-2xl p-6 space-y-5 border-2 border-amber-400/50 shadow-2xl">
        <div className="text-center space-y-1.5">
          <div className="text-xs font-mono-num text-emerald-300 font-bold">
            {modeLabel ?? `Vượt Đợt ${waveNumber} Thành Công`}
          </div>
          <h2 id="card-draft-title" className="font-display text-2xl font-bold text-amber-300">
            Chọn 1 Thẻ Bài Tăng Sức Mạnh
          </h2>
          <p className="text-xs sm:text-sm text-slate-300">
            Nhấn chọn 1 thẻ để xem trước rồi bấm <strong className="text-amber-200">Xác Nhận Chọn Thẻ</strong> (tránh bấm nhầm khi đang dùng chiêu).
          </p>

          {isLocked && (
            <div
              data-testid="card-draft-lock"
              className="mx-auto max-w-xs mt-2 px-3 py-1.5 rounded-lg bg-slate-900 border border-amber-500/50 text-xs font-mono-num text-amber-300 flex items-center justify-center gap-1.5"
            >
              <Lock className="w-3.5 h-3.5" />
              Chống bấm nhầm... {(lockRemainingMs / 1000).toFixed(1)}s
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {cards.map((card, idx) => {
            const rc = RARITY_CONFIG[card.rarity];
            const isSelected = selectedId === card.id;
            const cardArtUrl = getCardPixelSpriteDataUrl(card.iconKind, 4);

            return (
              <button
                key={card.id}
                type="button"
                disabled={isLocked}
                onClick={() => handleCardClick(card)}
                data-testid={`pick-card-${idx}`}
                className={`pixel-btn text-left rounded-xl p-4 border-2 flex flex-col justify-between gap-4 transition-all ${
                  isLocked ? 'opacity-75 cursor-not-allowed' : 'cursor-pointer hover:-translate-y-1'
                } ${
                  isSelected
                    ? 'ring-2 ring-amber-300 shadow-[0_0_24px_rgba(251,191,36,0.35)] -translate-y-1'
                    : ''
                }`}
                style={{
                  backgroundColor: rc.bg,
                  borderColor: isSelected ? '#fde047' : rc.border,
                }}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold" style={{ color: rc.color }}>
                      {rc.label}
                    </span>
                    <span className="text-[11px] font-mono-num text-slate-300">
                      {CATEGORY_VI[card.category]}
                    </span>
                  </div>

                  {/* 128-bit Sculpted Card Art Frame */}
                  <div className="w-full h-28 rounded-xl bg-gradient-to-b from-slate-950/90 to-slate-900/90 border border-white/15 flex items-center justify-center relative overflow-hidden shadow-inner">
                    <div
                      className="absolute inset-0 opacity-35"
                      style={{
                        background: `radial-gradient(circle at center, ${rc.color}, transparent 70%)`,
                      }}
                    />
                    {cardArtUrl ? (
                      <img
                        src={cardArtUrl}
                        alt={card.name}
                        className="w-20 h-20 object-contain relative z-10 drop-shadow-[0_8px_12px_rgba(0,0,0,0.7)]"
                      />
                    ) : (
                      <Sparkles className="w-8 h-8 text-amber-300" />
                    )}
                    {isSelected && (
                      <span className="absolute top-2 right-2 px-2 py-0.5 rounded-md bg-amber-400 text-slate-950 text-[10px] font-display font-bold flex items-center gap-0.5 shadow">
                        <Check className="w-3 h-3" /> Đã chọn
                      </span>
                    )}
                  </div>

                  <div>
                    <h3 className="font-display font-bold text-lg text-white leading-snug">
                      {card.name}
                    </h3>
                    <p className="text-xs text-slate-200 leading-relaxed mt-1.5">
                      {card.description}
                    </p>
                  </div>
                </div>

                <div className="pt-2 border-t border-white/10 text-xs font-display font-bold text-amber-300">
                  {isLocked
                    ? 'Đợi mở khóa...'
                    : isSelected
                    ? 'Nhấn lần nữa hoặc Xác nhận'
                    : 'Nhấn để chọn thẻ'}
                </div>
              </button>
            );
          })}
        </div>

        {/* Dedicated confirmation button positioned above bottom skill dock */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-1">
          <div className="text-xs text-slate-300">
            {selectedCard
              ? `Đang chọn: ${selectedCard.name}`
              : 'Hãy chạm vào 1 thẻ bài ở trên trước khi xác nhận.'}
          </div>
          <button
            type="button"
            disabled={isLocked || !selectedCard}
            data-testid="confirm-card-btn"
            onClick={() => {
              if (!isLocked && selectedCard) {
                onPickCard(selectedCard);
              }
            }}
            className={`pixel-btn inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl font-display font-bold text-sm border-2 ${
              !isLocked && selectedCard
                ? 'bg-emerald-500 text-slate-950 border-emerald-200 cursor-pointer'
                : 'bg-slate-800 text-slate-500 border-slate-700 cursor-not-allowed'
            }`}
          >
            <Check className="w-4 h-4" />
            Xác Nhận Chọn Thẻ
          </button>
        </div>
      </div>
    </div>
  );
}
