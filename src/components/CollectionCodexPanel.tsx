import { useState } from 'react';
import {
  CheckCircle2,
  Eye,
  Layers,
  Lock,
  Shield,
  Sparkles,
  Star,
  Swords,
  X,
  Zap,
} from 'lucide-react';
import {
  ANIMALS,
  AnimalDef,
  FACTIONS,
  FactionId,
  POWER_CARDS,
  RARITY_CONFIG,
  STARTER_CARD_IDS,
  getFactionDef,
} from '../game/data';
import {
  MAX_AWAKENING,
  PlayerProgress,
  computeAnimalStats,
} from '../game/rules';
import { FACTION_ARTWORKS } from '../game/factions';
import { getCardPixelSpriteDataUrl } from '../game/pixelSprites';
import { PixelSpriteImg } from './PixelSpriteImg';

interface CollectionCodexPanelProps {
  progress: PlayerProgress;
  onGoToGacha?: (subTab: 'chiikawa' | 'limited' | 'pets' | 'cards') => void;
}

type PetFilter = 'all' | 'owned' | 'unowned' | 'limited';
type CardFilter = 'all' | 'owned' | 'unowned';

export function CollectionCodexPanel({ progress, onGoToGacha }: CollectionCodexPanelProps) {
  const [selectedFaction, setSelectedFaction] = useState<'all' | FactionId>('all');
  const [petFilter, setPetFilter] = useState<PetFilter>('all');
  const [cardFilter, setCardFilter] = useState<CardFilter>('all');
  const [inspectedAnimal, setInspectedAnimal] = useState<AnimalDef | null>(null);
  const [previewStars, setPreviewStars] = useState<number>(0);

  const ownedCount = ANIMALS.filter((a) => Boolean(progress.owned[a.id])).length;
  const limitedCount = ANIMALS.filter((a) => a.rarity === 'limited').length;

  const unlockedCardSet = new Set(progress.unlockedCards ?? STARTER_CARD_IDS);
  const unlockedCardCount = POWER_CARDS.filter((c) => unlockedCardSet.has(c.id)).length;

  const activeFactionDef = selectedFaction === 'all' ? null : getFactionDef(selectedFaction);

  const filteredAnimals = ANIMALS.filter((a) => {
    if (selectedFaction !== 'all' && a.factionId !== selectedFaction) return false;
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

  const openPetDetail = (def: AnimalDef) => {
    const owned = progress.owned[def.id];
    setPreviewStars(owned?.awakening ?? 0);
    setInspectedAnimal(def);
  };

  return (
    <section className="space-y-6">
      {/* Summary Header */}
      <div className="pixel-panel rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-amber-300">
            Thư Mục Phe Thú Cưng & Bộ Sưu Tập
          </h1>
          <p className="text-sm text-slate-300 mt-0.5">
            Chạm vào từng <strong>Phe Thú Cưng</strong> để xem tranh minh họa tuyệt đẹp, truyền thuyết và kỹ năng cộng hưởng của {ANIMALS.length} thú cưng!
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

      {/* SECTION 0: INTERACTIVE FACTION GALLERY & ILLUSTRATED ARTWORK */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg font-bold text-white flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-pink-300" />
            Phe Thú Cưng (Bấm vào Phe để xem tranh vẽ & lọc đội)
          </h2>
          <span className="text-xs text-slate-400">
            {activeFactionDef ? `Đang xem phe: ${activeFactionDef.name}` : 'Đang hiển thị tất cả 6 Phe'}
          </span>
        </div>

        {/* Faction Selector Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
          <button
            type="button"
            data-testid="codex-faction-all"
            onClick={() => setSelectedFaction('all')}
            className={`rounded-xl p-2.5 border-2 text-left transition-all cursor-pointer flex flex-col justify-between ${
              selectedFaction === 'all'
                ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                : 'bg-slate-900/90 border-slate-700 text-slate-300 hover:border-slate-500'
            }`}
          >
            <div className="text-xs font-display font-bold">Tất Cả Phe</div>
            <div className="text-[11px] font-mono-num text-slate-400 mt-1">
              {ANIMALS.length} thú cưng
            </div>
          </button>

          {FACTIONS.map((f) => {
            const active = selectedFaction === f.id;
            const ownedInFaction = f.petIds.filter((pid) => Boolean(progress.owned[pid])).length;
            return (
              <button
                key={f.id}
                type="button"
                data-testid={`codex-faction-${f.id}`}
                onClick={() => setSelectedFaction(f.id)}
                style={{
                  borderColor: active ? f.accentColor : '#334155',
                  backgroundColor: active ? f.bgColor : '#0f172a',
                }}
                className="rounded-xl overflow-hidden border-2 text-left transition-transform hover:-translate-y-0.5 cursor-pointer flex flex-col"
              >
                <div className="h-14 w-full bg-slate-950 overflow-hidden relative">
                  <img
                    src={FACTION_ARTWORKS[f.id]}
                    alt={`Tranh minh họa phe ${f.name}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-transparent to-transparent" />
                  <span
                    className="absolute bottom-1 right-1.5 text-[10px] font-mono-num font-bold bg-slate-950/85 px-1.5 py-0.5 rounded border border-white/10"
                    style={{ color: f.accentColor }}
                  >
                    {ownedInFaction}/{f.petIds.length}
                  </span>
                </div>
                <div className="p-2">
                  <div className="text-xs font-display font-bold text-white truncate">
                    {f.name}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Hero Illustrated Banner for Selected Faction */}
        {activeFactionDef && (
          <div
            data-testid={`codex-faction-banner-${activeFactionDef.id}`}
            style={{
              borderColor: activeFactionDef.borderColor,
              backgroundColor: activeFactionDef.bgColor,
            }}
            className="rounded-2xl border-2 overflow-hidden shadow-xl grid grid-cols-1 lg:grid-cols-5"
          >
            <div className="lg:col-span-3 relative min-h-56 md:min-h-72 bg-slate-950 overflow-hidden">
              <img
                src={FACTION_ARTWORKS[activeFactionDef.id]}
                alt={`Tranh vẽ phe ${activeFactionDef.name}`}
                referrerPolicy="no-referrer"
                data-testid="codex-faction-artwork-img"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-slate-950/90 to-transparent pointer-events-none" />
              <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between gap-2">
                <div>
                  <div
                    className="text-xs font-mono-num font-bold uppercase"
                    style={{ color: activeFactionDef.accentColor }}
                  >
                    Tranh Minh Họa Phe
                  </div>
                  <h3 className="font-display text-2xl font-bold text-white drop-shadow">
                    {activeFactionDef.name}
                  </h3>
                </div>
              </div>
            </div>

            <div className="lg:col-span-2 p-5 flex flex-col justify-between gap-4 bg-slate-950/65">
              <div className="space-y-3">
                <div
                  className="text-xs font-display font-bold"
                  style={{ color: activeFactionDef.accentColor }}
                >
                  {activeFactionDef.tagline}
                </div>
                <p className="text-sm text-slate-200 leading-relaxed">
                  {activeFactionDef.lore}
                </p>

                <div className="space-y-1.5 pt-1">
                  <div className="text-xs font-display font-bold text-amber-300">
                    Hiệu Ứng Cộng Hưởng Khi Ra Trận:
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-900/90 border border-slate-700 text-xs font-mono-num text-emerald-300">
                    <div>{activeFactionDef.tier2Label}</div>
                    <div className="mt-1 text-amber-300">{activeFactionDef.tier3Label}</div>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-800">
                {activeFactionDef.petIds.map((pid) => {
                  const petDef = ANIMALS.find((x) => x.id === pid);
                  if (!petDef) return null;
                  const owned = Boolean(progress.owned[pid]);
                  return (
                    <button
                      key={pid}
                      type="button"
                      onClick={() => openPetDetail(petDef)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs cursor-pointer transition-colors ${
                        owned
                          ? 'bg-slate-900 border-slate-600 text-white hover:border-amber-400'
                          : 'bg-slate-950/70 border-slate-800 text-slate-400 hover:border-slate-600'
                      }`}
                    >
                      <PixelSpriteImg spriteId={petDef.id} alt={petDef.name} size={24} animate={owned} />
                      <span className="font-display font-semibold">{petDef.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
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
              const faction = getFactionDef(def.factionId);
              const isChiikawa = def.id === 'chiikawa' || def.id === 'hachiware' || def.id === 'usagi';
              const stars = owned?.awakening ?? 0;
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
                    owned ? '' : 'opacity-80'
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

                      <h3 className="font-display font-bold text-base text-white mt-0.5 truncate flex items-center gap-1.5">
                        {def.name}
                        {stars > 0 && (
                          <span className="text-xs text-amber-300 font-mono-num">★{stars}</span>
                        )}
                      </h3>

                      <button
                        type="button"
                        onClick={() => setSelectedFaction(def.factionId)}
                        className="text-[11px] font-mono-num hover:underline cursor-pointer"
                        style={{ color: faction.accentColor }}
                      >
                        Phe: {faction.name}
                      </button>

                      {owned ? (
                        <div className="text-xs text-amber-300 font-mono-num mt-0.5">
                          Lv.{owned.level} · {owned.shards} Mảnh{inSquad ? ' · Đang trong đội' : ''}
                        </div>
                      ) : (
                        <div className="text-xs text-rose-300/90 mt-0.5">{hint}</div>
                      )}
                    </div>
                  </div>

                  <div className="space-y-1.5 text-xs text-slate-300 leading-relaxed">
                    <p>
                      <strong className="text-amber-300">Tuyệt chiêu · {def.skillName}:</strong> {def.skillDesc}
                    </p>
                    <p className="text-[11px] text-sky-200/90 bg-slate-900/70 border border-sky-500/25 rounded-lg px-2.5 py-1.5">
                      <strong className="text-sky-300">Nội tại · {def.passiveName}:</strong> {def.passiveDesc}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <button
                      type="button"
                      data-testid={`codex-inspect-${def.id}`}
                      onClick={() => openPetDetail(def)}
                      className="pixel-btn inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900/90 border border-slate-600 text-xs font-display font-bold text-slate-100 hover:border-amber-400 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5 text-amber-300" />
                      Chi Tiết & Chỉ Số
                    </button>

                    {!owned && def.rarity === 'limited' && onGoToGacha && (
                      <button
                        type="button"
                        onClick={() => onGoToGacha(isChiikawa ? 'chiikawa' : 'limited')}
                        className="pixel-btn px-3 py-1.5 rounded-lg bg-pink-500/20 border border-pink-400/60 text-pink-200 text-xs font-display font-bold cursor-pointer"
                      >
                        {isChiikawa ? 'Sự Kiện Chiikawa ->' : 'Sự Kiện 0,01% ->'}
                      </button>
                    )}
                  </div>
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
                      className={`w-12 h-12 object-contain ${isUnlocked ? '' : 'grayscale opacity-45'}`}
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

      {/* PET DETAIL & FACTION ARTWORK MODAL */}
      {inspectedAnimal && (() => {
        const owned = progress.owned[inspectedAnimal.id];
        const rc = RARITY_CONFIG[inspectedAnimal.rarity];
        const faction = getFactionDef(inspectedAnimal.factionId);
        const lv = owned?.level ?? 1;
        const previewStats = computeAnimalStats(
          inspectedAnimal,
          lv,
          progress.petBiscuitLevel ?? 0,
          previewStars
        );
        const isChiikawa =
          inspectedAnimal.id === 'chiikawa' ||
          inspectedAnimal.id === 'hachiware' ||
          inspectedAnimal.id === 'usagi';

        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
            role="dialog"
            aria-modal="true"
            aria-label={`Chi tiết ${inspectedAnimal.name}`}
            data-testid="pet-detail-modal"
          >
            <div className="pixel-panel w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border-2 border-slate-600">
              {/* Faction Artwork Header */}
              <div className="relative h-44 w-full bg-slate-950 overflow-hidden">
                <img
                  src={FACTION_ARTWORKS[faction.id]}
                  alt={`Tranh phe ${faction.name}`}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#131722] via-slate-950/35 to-transparent" />
                <button
                  type="button"
                  onClick={() => setInspectedAnimal(null)}
                  aria-label="Đóng chi tiết thú cưng"
                  className="pixel-btn absolute top-3 right-3 w-9 h-9 rounded-lg bg-slate-950/90 border border-slate-500 text-slate-100 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>

                <div className="absolute bottom-3 left-5 right-5 flex items-end gap-4">
                  <div
                    className="w-24 h-24 rounded-2xl border-2 flex items-center justify-center shrink-0 shadow-lg"
                    style={{ backgroundColor: rc.bg, borderColor: rc.border }}
                  >
                    <PixelSpriteImg spriteId={inspectedAnimal.id} alt={inspectedAnimal.name} size={82} />
                  </div>
                  <div className="pb-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-mono-num">
                      <span className="font-bold" style={{ color: rc.color }}>
                        {rc.label} · {inspectedAnimal.roleLabel}
                      </span>
                      <span
                        className="px-2 py-0.5 rounded bg-slate-950/85 border font-bold"
                        style={{ borderColor: faction.borderColor, color: faction.accentColor }}
                      >
                        {faction.name}
                      </span>
                    </div>
                    <h3 className="font-display text-2xl font-bold text-white">
                      {inspectedAnimal.name}
                    </h3>
                    <div className="text-xs text-slate-300">{inspectedAnimal.title}</div>
                  </div>
                </div>
              </div>

              <div className="p-6 space-y-5">
                <div className="text-sm italic text-amber-200 bg-slate-900/80 border border-slate-700 rounded-xl px-4 py-2.5">
                  "{inspectedAnimal.quote}"
                </div>

                {/* Awakening Star Preview Switcher */}
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-display font-bold text-slate-300">
                      Xem Trước Chỉ Số Thức Tỉnh (Cấp {lv}):
                    </span>
                    <div className="flex items-center gap-1">
                      {[0, 1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setPreviewStars(star)}
                          className={`px-2.5 py-1 rounded-md text-xs font-mono-num font-bold border cursor-pointer ${
                            previewStars === star
                              ? 'bg-amber-500 text-slate-950 border-amber-200'
                              : 'bg-slate-900 text-slate-300 border-slate-700'
                          }`}
                        >
                          {star}★
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 text-center bg-slate-900/90 rounded-xl p-3 border border-slate-700 text-xs font-mono-num">
                    <div>
                      <div className="text-slate-400">HP</div>
                      <div className="text-emerald-300 font-bold text-sm">{previewStats.maxHp}</div>
                    </div>
                    <div>
                      <div className="text-slate-400 flex items-center justify-center gap-1">
                        <Swords className="w-3 h-3" /> ATK
                      </div>
                      <div className="text-rose-300 font-bold text-sm">{previewStats.atk}</div>
                    </div>
                    <div>
                      <div className="text-slate-400 flex items-center justify-center gap-1">
                        <Shield className="w-3 h-3" /> DEF
                      </div>
                      <div className="text-sky-300 font-bold text-sm">{previewStats.def}</div>
                    </div>
                    <div>
                      <div className="text-slate-400 flex items-center justify-center gap-1">
                        <Zap className="w-3 h-3" /> Tốc
                      </div>
                      <div className="text-amber-200 font-bold text-sm">{previewStats.attackSpeed}</div>
                    </div>
                    <div>
                      <div className="text-slate-400">Chí Mạng</div>
                      <div className="text-orange-300 font-bold text-sm">
                        {Math.round(previewStats.critChance * 100)}%
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-400">Hồi Chiêu</div>
                      <div className="text-purple-300 font-bold text-sm">{previewStats.skillCooldown}s</div>
                    </div>
                  </div>
                </div>

                {/* Skill, Passive Talent & Faction Bonus Info */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-700 space-y-1">
                    <div className="text-xs font-display font-bold text-amber-300 flex items-center gap-1.5">
                      <Star className="w-3.5 h-3.5 fill-amber-400" />
                      Tuyệt Chiêu: {inspectedAnimal.skillName}
                    </div>
                    <p className="text-xs text-slate-200 leading-relaxed">
                      {inspectedAnimal.skillDesc}
                    </p>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-900/80 border border-sky-500/40 space-y-1">
                    <div className="text-xs font-display font-bold text-sky-300 flex items-center gap-1.5">
                      <Zap className="w-3.5 h-3.5 text-sky-400" />
                      Nội Tại: {inspectedAnimal.passiveName}
                    </div>
                    <p className="text-xs text-slate-200 leading-relaxed">
                      {inspectedAnimal.passiveDesc}
                    </p>
                  </div>

                  <div className="sm:col-span-2 p-3.5 rounded-xl bg-slate-900/80 border border-slate-700 space-y-1">
                    <div
                      className="text-xs font-display font-bold"
                      style={{ color: faction.accentColor }}
                    >
                      Cộng Hưởng Phe: {faction.name}
                    </div>
                    <div className="text-xs text-slate-300">
                      <div>{faction.tier2Label}</div>
                      <div className="text-amber-200 mt-0.5">{faction.tier3Label}</div>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800">
                  <div className="text-xs font-mono-num text-slate-400">
                    {owned
                      ? `Đã sở hữu: Lv.${owned.level} · ${owned.awakening ?? 0}/${MAX_AWAKENING}★ · ${owned.shards} Mảnh`
                      : inspectedAnimal.unlockHint ??
                        (inspectedAnimal.shopPrice > 0
                          ? `Mở bằng Gacha hoặc Cửa Hàng (${inspectedAnimal.shopPrice} Vàng)`
                          : 'Chỉ nhận từ Sự Kiện Giới Hạn')}
                  </div>

                  <div className="flex items-center gap-2">
                    {!owned && onGoToGacha && (
                      <button
                        type="button"
                        onClick={() => {
                          setInspectedAnimal(null);
                          onGoToGacha(
                            isChiikawa
                              ? 'chiikawa'
                              : inspectedAnimal.rarity === 'limited'
                                ? 'limited'
                                : 'pets'
                          );
                        }}
                        className="pixel-btn px-4 py-2 rounded-lg bg-pink-500 text-slate-950 font-display font-bold text-xs cursor-pointer"
                      >
                        Đi Chiêu Mộ Ngay -&gt;
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setInspectedAnimal(null)}
                      className="pixel-btn px-4 py-2 rounded-lg bg-slate-700 text-white font-display font-bold text-xs cursor-pointer"
                    >
                      Đóng
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </section>
  );
}
