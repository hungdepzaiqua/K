import { useState } from 'react';
import { CheckCircle2, Layers, Lock, Sparkles } from 'lucide-react';
import { ANIMALS, POWER_CARDS, RARITY_CONFIG, STARTER_CARD_IDS } from '../game/data';
import { PlayerProgress } from '../game/rules';
import { getCardPixelSpriteDataUrl } from '../game/pixelSprites';
import { PixelSpriteImg } from './PixelSpriteImg';

interface CollectionCodexPanelProps {
  progress: PlayerProgress;
  onGoToGacha?: (subTab: 'chiikawa' | 'limited' | 'pets' | 'cards') => void;
}

type PetFilter = 'all' | 'owned' | 'unowned' | 'limited';
type CardFilter = 'all' | 'owned' | 'unowned';

export function CollectionCodexPanel({ progress, onGoToGacha }: CollectionCodexPanelProps) {
  const [petFilter, setPetFilter] = useState<PetFilter>('all');
  const [cardFilter, setCardFilter] = useState<CardFilter>('all');

  const ownedCount = ANIMALS.filter((a) => Boolean(progress.owned[a.id])).length;
  const limitedCount = ANIMALS.filter((a) => a.rarity === 'limited').length;

  const unlockedCardSet = new Set(progress.unlockedCards ?? STARTER_CARD_IDS);
  const unlockedCardCount = POWER_CARDS.filter((c) => unlockedCardSet.has(c.id)).length;

  const filteredAnimals = ANIMALS.filter((a) => {
    const isOwned = Boolean(progress.owned[a.id]);
    if (petFilter === 'owned') return isOwned;
    if (petFilter === 'unowned') return !isOwned;
    if (petFilter === 'limited') return a.rarity === 'limited';
    return true;
  });

  const filteredCards = POWER_CARDS.filter((c) => {
    const isUnlocked = unlockedCardSet.has(c.id);
    if (cardFilter === 'owned') return isUnlocked;
    if (cardFilter === 'unowned') return !isUnlocked;
    return true;
  });

  return (
    <section className="space-y-6">
      {/* Summary Header */}
      <div className="pixel-panel rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-amber-300">
            Thư Mục Sưu Tầm · Đã Có & Chưa Có
          </h1>
          <p className="text-sm text-slate-300 mt-0.5">
            Theo dõi toàn bộ {ANIMALS.length} Thú Cưng (gồm Chiikawa & Thần Long Giới Hạn) và {POWER_CARDS.length} Thẻ Bài chiến thuật.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs font-mono-num">
          <div className="px-3.5 py-2 rounded-lg bg-slate-900 border border-slate-700">
            <span className="text-slate-400">Thú Cưng Đã Có: </span>
            <strong className="text-emerald-300" data-testid="codex-pet-count">
              {ownedCount}/{ANIMALS.length}
            </strong>
          </div>
          <div className="px-3.5 py-2 rounded-lg bg-slate-900 border border-slate-700">
            <span className="text-slate-400">Thẻ Bài Đã Mở: </span>
            <strong className="text-sky-300" data-testid="codex-card-count">
              {unlockedCardCount}/{POWER_CARDS.length}
            </strong>
          </div>
        </div>
      </div>

      {/* SECTION 1: PETS CODEX */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-xl font-bold text-white flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-300" />
            Danh Sách Thú Cưng ({filteredAnimals.length})
          </h2>

          <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-900 border border-slate-700">
            {(
              [
                { id: 'all', label: `Tất cả (${ANIMALS.length})` },
                { id: 'owned', label: `Đã có (${ownedCount})` },
                { id: 'unowned', label: `Chưa có (${ANIMALS.length - ownedCount})` },
                { id: 'limited', label: `Chiikawa & Giới Hạn (${limitedCount})` },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                data-testid={`codex-pet-filter-${f.id}`}
                onClick={() => setPetFilter(f.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-display font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  petFilter === f.id
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {filteredAnimals.length === 0 ? (
          <div className="pixel-panel rounded-xl p-8 text-center text-sm text-slate-400">
            Chưa có thú cưng nào khớp bộ lọc này.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredAnimals.map((def) => {
              const owned = progress.owned[def.id];
              const inSquad = progress.squad.includes(def.id);
              const rc = RARITY_CONFIG[def.rarity];
              const isChiikawa = def.id === 'chiikawa' || def.id === 'hachiware' || def.id === 'usagi';
              const hint =
                def.unlockHint ??
                (def.shopPrice > 0
                  ? `Quay Gacha hoặc mua Cửa Hàng (${def.shopPrice} Vàng)`
                  : 'Chỉ từ Sự Kiện Giới Hạn');

              return (
                <article
                  key={def.id}
                  data-testid={`codex-pet-${def.id}`}
                  className={`rounded-xl p-4 border-2 flex flex-col justify-between gap-3 ${
                    owned ? '' : 'opacity-75'
                  }`}
                  style={{
                    backgroundColor: owned ? rc.bg : '#181e2c',
                    borderColor: owned ? rc.border : '#334155',
                  }}
                >
                  <div className="flex items-start gap-3.5">
                    <div
                      className={`w-16 h-16 rounded-xl border flex items-center justify-center shrink-0 ${
                        owned ? 'bg-slate-950/70 border-white/20' : 'bg-slate-950/90 border-slate-700'
                      }`}
                    >
                      <div className={owned ? '' : 'grayscale opacity-50'}>
                        <PixelSpriteImg spriteId={def.id} alt={def.name} size={52} animate={Boolean(owned)} />
                      </div>
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2 text-[11px] font-mono-num">
                        <span className="font-bold" style={{ color: rc.color }}>
                          {rc.label} · {def.roleLabel}
                        </span>
                        {owned ? (
                          <span className="inline-flex items-center gap-1 text-emerald-300 font-bold shrink-0">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Đã có
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-slate-400 font-bold shrink-0">
                            <Lock className="w-3.5 h-3.5" />
                            Chưa có
                          </span>
                        )}
                      </div>

                      <h3 className="font-display font-bold text-base text-white mt-0.5 truncate">
                        {def.name}
                      </h3>

                      {owned ? (
                        <div className="text-xs text-amber-300 font-mono-num mt-0.5">
                          Lv.{owned.level} · {owned.shards} Mảnh{inSquad ? ' · Đang trong đội' : ''}
                        </div>
                      ) : (
                        <div className="text-xs text-rose-300/90 mt-0.5">{hint}</div>
                      )}
                    </div>
                  </div>

                  <p className="text-xs text-slate-300 leading-relaxed">
                    <strong className="text-amber-200">{def.skillName}:</strong> {def.skillDesc}
                  </p>

                  {!owned && def.rarity === 'limited' && onGoToGacha && (
                    <button
                      type="button"
                      onClick={() => onGoToGacha(isChiikawa ? 'chiikawa' : 'limited')}
                      className="pixel-btn self-start px-3 py-1.5 rounded-lg bg-pink-500/20 border border-pink-400/60 text-pink-200 text-xs font-display font-bold cursor-pointer"
                    >
                      {isChiikawa ? 'Tới Sự Kiện Chiikawa ->' : 'Tới Sự Kiện 0,01% ->'}
                    </button>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* SECTION 2: POWER CARDS CODEX */}
      <div className="space-y-4 pt-2 border-t border-slate-800">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-xl font-bold text-white flex items-center gap-2">
            <Layers className="w-5 h-5 text-sky-300" />
            Kho Thẻ Bài Chiến Thuật ({filteredCards.length})
          </h2>

          <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-900 border border-slate-700">
            {(
              [
                { id: 'all', label: `Tất cả (${POWER_CARDS.length})` },
                { id: 'owned', label: `Đã mở (${unlockedCardCount})` },
                { id: 'unowned', label: `Chưa mở (${POWER_CARDS.length - unlockedCardCount})` },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                data-testid={`codex-card-filter-${f.id}`}
                onClick={() => setCardFilter(f.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-display font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  cardFilter === f.id
                    ? 'bg-sky-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredCards.map((card) => {
            const isUnlocked = unlockedCardSet.has(card.id);
            const rc = RARITY_CONFIG[card.rarity];
            const cardArtUrl = getCardPixelSpriteDataUrl(card.iconKind, 4);
            const unlockMethod = card.starter
              ? 'Thẻ khởi đầu miễn phí'
              : card.unlockStageId
                ? `Vượt Màn ${card.unlockStageId} hoặc Gacha Thẻ Bài`
                : 'Chỉ mở khóa qua Gacha Thẻ Bài';

            return (
              <article
                key={card.id}
                data-testid={`codex-card-${card.id}`}
                className={`rounded-xl p-4 border-2 flex items-center gap-3.5 ${
                  isUnlocked ? '' : 'opacity-70'
                }`}
                style={{
                  backgroundColor: isUnlocked ? rc.bg : '#181e2c',
                  borderColor: isUnlocked ? rc.border : '#334155',
                }}
              >
                <div className="w-14 h-14 rounded-lg bg-slate-950/80 border border-white/15 flex items-center justify-center shrink-0">
                  {cardArtUrl && (
                    <img
                      src={cardArtUrl}
                      alt={card.name}
                      className={`w-10 h-10 pixelated ${isUnlocked ? '' : 'grayscale opacity-45'}`}
                    />
                  )}
                </div>

                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center justify-between text-[11px] font-mono-num">
                    <span className="font-bold" style={{ color: rc.color }}>
                      {rc.label} · {card.category}
                    </span>
                    <span className={isUnlocked ? 'text-emerald-300 font-bold' : 'text-slate-400 font-bold'}>
                      {isUnlocked ? 'Đã mở' : 'Chưa mở'}
                    </span>
                  </div>
                  <h3 className="font-display font-bold text-sm text-white truncate">{card.name}</h3>
                  <p className="text-xs text-slate-300 leading-snug">{card.description}</p>
                  <div className="text-[11px] text-amber-200/85 font-mono-num">
                    {isUnlocked ? 'Đã sẵn sàng xuất hiện khi rút thẻ trong trận' : unlockMethod}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
