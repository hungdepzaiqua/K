import { useEffect, useRef, useState } from 'react';
import { Cookie, Crown, Layers, Sparkles, Star, Ticket } from 'lucide-react';
import {
  CARD_GACHA_MULTI_COST,
  CARD_GACHA_SINGLE_COST,
  CHIIKAWA_EVENT_FIFTY_COST,
  CHIIKAWA_EVENT_PET_IDS,
  CHIIKAWA_EVENT_SINGLE_COST,
  CHIIKAWA_EVENT_TEN_COST,
  GACHA_MULTI_COST,
  GACHA_SINGLE_COST,
  LIMITED_EVENT_FIFTY_COST,
  LIMITED_EVENT_PET_ID,
  LIMITED_EVENT_SINGLE_COST,
  LIMITED_EVENT_TEN_COST,
  RARITY_CONFIG,
  getAnimalDef,
} from '../game/data';
import {
  CardGachaPullItem,
  GachaPullItem,
  LimitedEventPullItem,
  MAX_BISCUIT_LEVEL,
  PlayerProgress,
  getBiscuitCost,
} from '../game/rules';
import { getCardPixelSpriteDataUrl, getPixelSpriteCanvas } from '../game/pixelSprites';
import { PixelSpriteImg } from './PixelSpriteImg';

export type GachaSubTab = 'chiikawa' | 'limited' | 'pets' | 'cards' | 'biscuit';

interface GachaHubPanelProps {
  progress: PlayerProgress;
  initialSubTab?: GachaSubTab;
  onGachaPull: (count: 1 | 5) => GachaPullItem[];
  onCardGachaPull: (count: 1 | 5) => { results: CardGachaPullItem[]; error?: string };
  onLimitedEventPull: (count: 1 | 10 | 50) => {
    results: LimitedEventPullItem[];
    usedTickets: boolean;
    error?: string;
  };
  onChiikawaEventPull: (count: 1 | 10 | 50) => {
    results: LimitedEventPullItem[];
    usedTickets: boolean;
    error?: string;
  };
  onCraftBiscuit: () => { error?: string };
  onShowToast: (msg: string) => void;
}

export function GachaHubPanel({
  progress,
  initialSubTab = 'chiikawa',
  onGachaPull,
  onCardGachaPull,
  onLimitedEventPull,
  onChiikawaEventPull,
  onCraftBiscuit,
  onShowToast,
}: GachaHubPanelProps) {
  const [subTab, setSubTab] = useState<GachaSubTab>(initialSubTab);
  const [petResults, setPetResults] = useState<GachaPullItem[]>([]);
  const [cardResults, setCardResults] = useState<CardGachaPullItem[]>([]);
  const [limitedResults, setLimitedResults] = useState<LimitedEventPullItem[]>([]);
  const [chiikawaResults, setChiikawaResults] = useState<LimitedEventPullItem[]>([]);
  const chiikawaCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    setSubTab(initialSubTab);
  }, [initialSubTab]);

  // Animated Pixel Banner for Chiikawa Event
  useEffect(() => {
    if (subTab !== 'chiikawa') return;
    const canvas = chiikawaCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let time = 0;
    let lastTs = performance.now();

    const stars = Array.from({ length: 24 }, (_, i) => ({
      x: ((i * 89 + 23) % 720) + 20,
      y: ((i * 47 + 15) % 95) + 12,
      phase: i * 0.7,
    }));

    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      time += dt;

      const w = canvas.width;
      const h = canvas.height;
      ctx.imageSmoothingEnabled = false;

      // Pastel twilight-berry gradient sky
      const skyBands = ['#241638', '#33204f', '#4c2c69', '#6d3c7a'];
      const bandH = Math.ceil((h * 0.68) / skyBands.length);
      skyBands.forEach((col, i) => {
        ctx.fillStyle = col;
        ctx.fillRect(0, i * bandH, w, bandH + 2);
      });

      // Soft pink crescent moon
      ctx.fillStyle = '#fde047';
      ctx.fillRect(46, 22, 24, 24);
      ctx.fillStyle = '#241638';
      ctx.fillRect(54, 22, 16, 16);

      // Twinkling pixel stars
      for (const s of stars) {
        const bright = Math.sin(time * 3.2 + s.phase) > 0;
        ctx.fillStyle = bright ? '#fef08a' : '#f9a8d4';
        ctx.fillRect(s.x, s.y, bright ? 4 : 3, bright ? 4 : 3);
      }

      // Pastel flower meadow ground
      ctx.fillStyle = '#366858';
      ctx.fillRect(0, Math.round(h * 0.64), w, 16);
      ctx.fillStyle = '#4f8c6c';
      ctx.fillRect(0, Math.round(h * 0.7), w, h);

      for (let fx = 16; fx < w; fx += 44) {
        ctx.fillStyle = fx % 88 === 16 ? '#f9a8d4' : '#fef08a';
        ctx.fillRect(fx, Math.round(h * 0.74) + ((fx * 3) % 24), 6, 6);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(fx + 2, Math.round(h * 0.74) + ((fx * 3) % 24) + 2, 2, 2);
      }

      // Draw Chiikawa, Hachiware & Usagi bouncing happily
      const frame = Math.floor(time * 3) % 2;
      const trio = [
        { id: 'chiikawa', x: w * 0.25, phase: 0, label: 'Chiikawa', color: '#f9a8d4' },
        { id: 'hachiware', x: w * 0.5, phase: 1.6, label: 'Hachiware', color: '#38bdf8' },
        { id: 'usagi', x: w * 0.75, phase: 3.1, label: 'Usagi', color: '#fde047' },
      ];

      for (const char of trio) {
        const bounce = Math.abs(Math.sin(time * 3.4 + char.phase)) * 10;
        const cx = Math.round(char.x);
        const cy = Math.round(h * 0.62 - bounce);

        // Ground shadow
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.fillRect(cx - 22, Math.round(h * 0.75), 44, 8);

        const sprite = getPixelSpriteCanvas(char.id, frame, 4, false);
        if (sprite) {
          ctx.drawImage(sprite, cx - sprite.width / 2, cy - sprite.height / 2);
        }

        // Crisp floating label
        ctx.font = 'bold 13px "Chakra Petch", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
        ctx.fillRect(cx - 46, h - 26, 92, 20);
        ctx.fillStyle = char.color;
        ctx.fillText(char.label, cx, h - 12);
      }

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [subTab]);

  const tickets = progress.eventTickets ?? 0;
  const junkScrap = progress.junkScrap ?? 0;
  const biscuitLv = progress.petBiscuitLevel ?? 0;
  const biscuitCost = getBiscuitCost(biscuitLv);

  const celestialDef = getAnimalDef(LIMITED_EVENT_PET_ID);
  const celestialOwned = Boolean(progress.owned[celestialDef.id]);

  const handleChiikawaRoll = (count: 1 | 10 | 50) => {
    const res = onChiikawaEventPull(count);
    if (res.error) {
      onShowToast(res.error);
      return;
    }
    setChiikawaResults(res.results);
    const hits = res.results.filter((r) => r.kind === 'pet');
    if (hits.length > 0) {
      onShowToast(`KỲ TÍCH CHIIKAWA!! Trúng ${hits.map((h) => h.animal?.name).join(', ')}!`);
    } else {
      onShowToast(
        `Đã quay ${count} lần Chiikawa (${res.usedTickets ? 'dùng Vé' : 'dùng Vàng'}). Đồ Dỏm có thể nướng Bánh Thú Cưng!`
      );
    }
  };

  const handleLimitedRoll = (count: 1 | 10 | 50) => {
    const res = onLimitedEventPull(count);
    if (res.error) {
      onShowToast(res.error);
      return;
    }
    setLimitedResults(res.results);
    const hitCount = res.results.filter((r) => r.kind === 'pet').length;
    if (hitCount > 0) {
      onShowToast(`KỲ TÍCH 0,01%!! Triệu hồi thành công ${celestialDef.name}!`);
    } else {
      onShowToast(
        `Đã quay ${count} lần Thần Long (${res.usedTickets ? 'dùng Vé' : 'dùng Vàng'}). Giữ Đồ Dỏm để nướng Bánh nhé!`
      );
    }
  };

  const handlePetRoll = (count: 1 | 5) => {
    const cost = count === 5 ? GACHA_MULTI_COST : GACHA_SINGLE_COST;
    if (progress.gold < cost) {
      onShowToast(`Cần ${cost} Vàng để quay Thú Thường!`);
      return;
    }
    const pulled = onGachaPull(count);
    setPetResults(pulled);
  };

  const handleCardRoll = (count: 1 | 5) => {
    const res = onCardGachaPull(count);
    if (res.error) {
      onShowToast(res.error);
      return;
    }
    setCardResults(res.results);
  };

  return (
    <section className="space-y-5">
      {/* Resource Overview + Sub-Tabs */}
      <div className="pixel-panel rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-900 border border-slate-700">
          {(
            [
              { id: 'chiikawa', label: 'Sự Kiện Chiikawa', icon: HeartIcon },
              { id: 'limited', label: 'Thần Long 0,01%', icon: Crown },
              { id: 'pets', label: 'Gacha Thú', icon: Sparkles },
              { id: 'cards', label: 'Gacha Thẻ Bài', icon: Layers },
              { id: 'biscuit', label: 'Tiệm Bánh Thú', icon: Cookie },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = subTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                data-testid={`gacha-subtab-${item.id}`}
                onClick={() => setSubTab(item.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-display font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  active
                    ? item.id === 'chiikawa'
                      ? 'bg-pink-400 text-slate-950'
                      : 'bg-amber-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs font-mono-num">
          <span className="inline-flex items-center gap-1 text-pink-300 font-bold" data-testid="gacha-tickets">
            <Ticket className="w-3.5 h-3.5" />
            {tickets} Vé Sự Kiện
          </span>
          <span className="text-slate-600" aria-hidden="true">·</span>
          <span className="text-amber-200 font-bold" data-testid="gacha-scrap">
            {junkScrap} Đồ Dỏm
          </span>
          <span className="text-slate-600" aria-hidden="true">·</span>
          <span className="text-emerald-300 font-bold">
            Bánh Lv.{biscuitLv} (+{biscuitLv * 3}% HP & ATK)
          </span>
        </div>
      </div>

      {/* SUBTAB 1: CHIIKAWA LIMITED EVENT */}
      {subTab === 'chiikawa' && (
        <div className="space-y-5">
          <div className="pixel-panel rounded-xl overflow-hidden border-2 border-pink-400/60 bg-[#21182f]">
            <canvas
              ref={chiikawaCanvasRef}
              width={960}
              height={216}
              data-testid="chiikawa-banner-canvas"
              className="w-full h-auto block pixelated border-b-2 border-pink-400/40"
            />

            <div className="p-5 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-5">
              <div className="space-y-2 max-w-2xl">
                <div className="text-xs font-mono-num font-bold text-pink-300">
                  SỰ KIỆN GIỚI HẠN CHIIKAWA · TỶ LỆ 0,3% (0,1% MỖI BÉ) · 99,7% ĐỒ DỎM
                </div>
                <h1 className="font-display text-2xl font-bold text-white">
                  Lễ Hội Ngôi Sao Chiikawa · Hachiware · Usagi
                </h1>
                <p className="text-sm text-slate-200 leading-relaxed">
                  Ba nhân vật Chiikawa Limited cực hiếm — không mở bán trong Cửa Hàng! Khi quay không trúng sẽ nhận Đồ Dỏm Chiikawa dễ thương dùng để nướng Bánh Thú Cưng tăng sức mạnh vĩnh viễn.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
                  {CHIIKAWA_EVENT_PET_IDS.map((pid) => {
                    const p = getAnimalDef(pid);
                    const owned = progress.owned[pid];
                    return (
                      <div
                        key={pid}
                        className="flex items-center gap-2.5 p-2.5 rounded-lg bg-slate-950/70 border border-pink-400/35"
                      >
                        <PixelSpriteImg spriteId={pid} alt={p.name} size={40} />
                        <div className="min-w-0">
                          <div className="text-xs font-display font-bold text-white truncate">{p.name}</div>
                          <div className="text-[11px] font-mono-num text-pink-300">
                            {owned ? `Đã sở hữu · Lv.${owned.level}` : '0,1% Limited'}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  data-testid="chiikawa-pull-1"
                  onClick={() => handleChiikawaRoll(1)}
                  className="pixel-btn px-4 py-3 rounded-xl bg-pink-400 text-slate-950 font-display font-bold text-xs border-2 border-pink-100 cursor-pointer whitespace-nowrap"
                >
                  Quay x1 · {tickets >= 1 ? '1 Vé' : `${CHIIKAWA_EVENT_SINGLE_COST}V`}
                </button>
                <button
                  type="button"
                  data-testid="chiikawa-pull-10"
                  onClick={() => handleChiikawaRoll(10)}
                  className="pixel-btn px-4 py-3 rounded-xl bg-sky-400 text-slate-950 font-display font-bold text-xs border-2 border-sky-100 cursor-pointer whitespace-nowrap"
                >
                  Quay x10 · {tickets >= 10 ? '10 Vé' : `${CHIIKAWA_EVENT_TEN_COST}V`}
                </button>
                <button
                  type="button"
                  data-testid="chiikawa-pull-50"
                  onClick={() => handleChiikawaRoll(50)}
                  className="pixel-btn px-4 py-3 rounded-xl bg-amber-400 text-slate-950 font-display font-bold text-xs border-2 border-amber-100 cursor-pointer whitespace-nowrap"
                >
                  Quay x50 · {tickets >= 50 ? '50 Vé' : `${CHIIKAWA_EVENT_FIFTY_COST}V`}
                </button>
              </div>
            </div>
          </div>

          {chiikawaResults.length > 0 && (
            <EventResultsGrid
              title={`Kết Quả Quay Chiikawa (${chiikawaResults.length} lượt)`}
              results={chiikawaResults}
              accentBorder="border-pink-400/50"
            />
          )}
        </div>
      )}

      {/* SUBTAB 2: LIMITED 0.01% CELESTIAL DRAGON */}
      {subTab === 'limited' && (
        <div className="space-y-5">
          <div className="pixel-panel rounded-xl p-6 border-2 border-teal-400/60 bg-gradient-to-r from-[#0e202b] via-[#131e33] to-[#231538] flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
            <div className="flex items-start gap-4 max-w-2xl">
              <div className="w-20 h-20 rounded-xl bg-slate-950/80 border-2 border-teal-400 flex items-center justify-center shrink-0">
                <PixelSpriteImg spriteId={celestialDef.id} alt={celestialDef.name} size={66} />
              </div>
              <div className="space-y-1.5">
                <div className="text-xs font-mono-num font-bold text-teal-300">
                  SỰ KIỆN SIÊU HIẾM · TỶ LỆ ĐÚNG 0,01% · 99,99% ĐỒ DỎM
                </div>
                <h1 className="font-display text-2xl font-bold text-white">
                  {celestialDef.name} ({celestialOwned ? 'Đã sở hữu!' : 'Chưa sở hữu'})
                </h1>
                <p className="text-sm text-slate-300 leading-relaxed">
                  {celestialDef.skillName}: {celestialDef.skillDesc} Quay bằng Vé Sự Kiện (nhận khi vượt ải & Mini-Game) hoặc Vàng.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                data-testid="limited-pull-1"
                onClick={() => handleLimitedRoll(1)}
                className="pixel-btn px-4 py-3 rounded-xl bg-teal-400 text-slate-950 font-display font-bold text-xs border-2 border-teal-100 cursor-pointer whitespace-nowrap"
              >
                Quay x1 · {tickets >= 1 ? '1 Vé' : `${LIMITED_EVENT_SINGLE_COST}V`}
              </button>
              <button
                type="button"
                data-testid="limited-pull-10"
                onClick={() => handleLimitedRoll(10)}
                className="pixel-btn px-4 py-3 rounded-xl bg-sky-400 text-slate-950 font-display font-bold text-xs border-2 border-sky-100 cursor-pointer whitespace-nowrap"
              >
                Quay x10 · {tickets >= 10 ? '10 Vé' : `${LIMITED_EVENT_TEN_COST}V`}
              </button>
              <button
                type="button"
                data-testid="limited-pull-50"
                onClick={() => handleLimitedRoll(50)}
                className="pixel-btn px-4 py-3 rounded-xl bg-amber-400 text-slate-950 font-display font-bold text-xs border-2 border-amber-100 cursor-pointer whitespace-nowrap"
              >
                Quay x50 · {tickets >= 50 ? '50 Vé' : `${LIMITED_EVENT_FIFTY_COST}V`}
              </button>
            </div>
          </div>

          {limitedResults.length > 0 && (
            <EventResultsGrid
              title={`Kết Quả Sự Kiện 0,01% (${limitedResults.length} lượt)`}
              results={limitedResults}
              accentBorder="border-teal-400/50"
            />
          )}
        </div>
      )}

      {/* SUBTAB 3: STANDARD PET GACHA */}
      {subTab === 'pets' && (
        <div className="space-y-5">
          <div className="pixel-panel rounded-xl p-6 flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="space-y-2 max-w-xl">
              <h1 className="font-display text-2xl font-bold text-amber-300">
                Cổng Triệu Hồi Gacha Thú Cưng
              </h1>
              <p className="text-sm text-slate-300 leading-relaxed">
                Triệu hồi 18 Thú Cưng Thường, Hiếm, Sử Thi và Huyền Thoại! Quay trùng nhận Mảnh Linh Hồn để tăng cấp.
              </p>
              <div className="text-xs text-slate-400 font-mono-num">
                Tỷ lệ: Thường 58% · Hiếm 28% · Sử Thi 11% · Huyền Thoại 3% · Bảo hiểm Sử Thi+: {progress.pityCounter}/10
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => handlePetRoll(1)}
                data-testid="gacha-pull-1"
                className="pixel-btn px-5 py-3.5 rounded-xl bg-sky-500 text-slate-950 font-display font-bold text-sm border-2 border-sky-200 cursor-pointer whitespace-nowrap"
              >
                Quay 1 Lần · {GACHA_SINGLE_COST} Vàng
              </button>
              <button
                type="button"
                onClick={() => handlePetRoll(5)}
                data-testid="gacha-pull-5"
                className="pixel-btn px-5 py-3.5 rounded-xl bg-amber-500 text-slate-950 font-display font-bold text-sm border-2 border-amber-200 cursor-pointer whitespace-nowrap"
              >
                Quay 5 Lần · {GACHA_MULTI_COST} Vàng
              </button>
            </div>
          </div>

          {petResults.length > 0 && (
            <div className="pixel-panel rounded-xl p-5 space-y-4">
              <h2 className="font-display text-lg font-bold text-emerald-300">
                Kết Quả Triệu Hồi Vừa Rồi
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-4">
                {petResults.map((item, idx) => {
                  const rc = RARITY_CONFIG[item.animal.rarity];
                  return (
                    <div
                      key={`${item.animal.id}-${idx}`}
                      className="rounded-xl p-3 flex flex-col items-center text-center gap-2 border-2"
                      style={{ backgroundColor: rc.bg, borderColor: rc.border }}
                    >
                      <div className="text-xs font-bold" style={{ color: rc.color }}>
                        {rc.label}
                      </div>
                      <PixelSpriteImg spriteId={item.animal.id} alt={item.animal.name} size={72} />
                      <div className="font-display font-bold text-sm text-white">
                        {item.animal.name}
                      </div>
                      <div className="text-xs text-slate-300">{item.animal.roleLabel}</div>
                      <div className="text-xs font-mono-num font-bold text-amber-300 mt-auto">
                        {item.isNew ? 'THÚ MỚI!' : `+${item.shardsGained} Mảnh`}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* SUBTAB 4: POWER CARD GACHA */}
      {subTab === 'cards' && (
        <div className="space-y-5">
          <div className="pixel-panel rounded-xl p-6 flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="space-y-2 max-w-xl">
              <h1 className="font-display text-2xl font-bold text-sky-300">
                Gacha Mở Khóa Thẻ Bài Chiến Thuật
              </h1>
              <p className="text-sm text-slate-300 leading-relaxed">
                Chỉ những Thẻ Bài bạn đã mở khóa (từ vượt màn hoặc Gacha Thẻ) mới xuất hiện trong trận đấu! Thẻ trùng được hoàn Vàng & +2 Đồ Dỏm.
              </p>
              <div className="text-xs text-slate-400 font-mono-num">
                Thẻ đã sở hữu: {(progress.unlockedCards ?? []).length}/18 thẻ
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => handleCardRoll(1)}
                data-testid="card-gacha-1"
                className="pixel-btn px-5 py-3.5 rounded-xl bg-sky-500 text-slate-950 font-display font-bold text-sm border-2 border-sky-200 cursor-pointer whitespace-nowrap"
              >
                Quay 1 Thẻ · {CARD_GACHA_SINGLE_COST} Vàng
              </button>
              <button
                type="button"
                onClick={() => handleCardRoll(5)}
                data-testid="card-gacha-5"
                className="pixel-btn px-5 py-3.5 rounded-xl bg-purple-500 text-white font-display font-bold text-sm border-2 border-purple-200 cursor-pointer whitespace-nowrap"
              >
                Quay 5 Thẻ · {CARD_GACHA_MULTI_COST} Vàng
              </button>
            </div>
          </div>

          {cardResults.length > 0 && (
            <div className="pixel-panel rounded-xl p-5 space-y-4">
              <h2 className="font-display text-lg font-bold text-sky-300">Kết Quả Quay Thẻ Bài</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-4">
                {cardResults.map((item, idx) => {
                  const rc = RARITY_CONFIG[item.card.rarity];
                  const artUrl = getCardPixelSpriteDataUrl(item.card.iconKind, 4);
                  return (
                    <div
                      key={`${item.card.id}-${idx}`}
                      className="rounded-xl p-3 flex flex-col items-center text-center gap-2 border-2"
                      style={{ backgroundColor: rc.bg, borderColor: rc.border }}
                    >
                      <div className="text-xs font-bold" style={{ color: rc.color }}>
                        {rc.label}
                      </div>
                      {artUrl && (
                        <img src={artUrl} alt={item.card.name} className="w-12 h-12 pixelated" />
                      )}
                      <div className="font-display font-bold text-sm text-white">{item.card.name}</div>
                      <p className="text-[11px] text-slate-200 leading-snug">{item.card.description}</p>
                      <div className="text-xs font-mono-num font-bold text-amber-300 mt-auto">
                        {item.isNew
                          ? 'THẺ MỚI!'
                          : `Trùng: +${item.bonusGold}V · +${item.bonusScrap} Đồ Dỏm`}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* SUBTAB 5: PET BISCUIT CRAFTING */}
      {subTab === 'biscuit' && (
        <div className="pixel-panel rounded-xl p-6 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <h1 className="font-display text-2xl font-bold text-amber-300">
              Tiệm Bánh Thú Cưng · Tái Chế Đồ Dỏm
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              Biến toàn bộ Đồ Dỏm quay trượt từ Sự Kiện Chiikawa & Thần Long 0,01% thành Bánh Quy Thú Cưng thơm ngon! Mỗi cấp tăng vĩnh viễn <strong className="text-emerald-300">+3% HP và +3% ATK</strong> cho mọi thú cưng trong đội (tối đa Lv.{MAX_BISCUIT_LEVEL}).
            </p>
            <div className="text-xs font-mono-num text-amber-200">
              Cấp Bánh Hiện Tại: Lv.{biscuitLv}/{MAX_BISCUIT_LEVEL} · Hiệu ứng toàn đội: +{biscuitLv * 3}% HP & ATK
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-900 border border-slate-700 space-y-3 shrink-0 min-w-[240px] text-center">
            {biscuitLv >= MAX_BISCUIT_LEVEL ? (
              <div className="font-display font-bold text-emerald-300">
                Đã đạt cấp Lò Bánh tối đa (Lv.{MAX_BISCUIT_LEVEL})!
              </div>
            ) : (
              <>
                <div className="text-xs font-mono-num text-slate-300">
                  Chi phí lên Lv.{biscuitLv + 1}: <strong className="text-pink-300">{biscuitCost.scrapCost} Đồ Dỏm</strong> · <strong className="text-amber-300">{biscuitCost.goldCost} Vàng</strong>
                </div>
                <button
                  type="button"
                  data-testid="craft-biscuit-btn"
                  disabled={junkScrap < biscuitCost.scrapCost || progress.gold < biscuitCost.goldCost}
                  onClick={() => {
                    const res = onCraftBiscuit();
                    if (res.error) onShowToast(res.error);
                    else onShowToast(`Nướng Bánh Thú Cưng thành công lên Lv.${biscuitLv + 1}!`);
                  }}
                  className="pixel-btn w-full px-5 py-3 rounded-xl bg-amber-500 text-slate-950 font-display font-bold text-sm border-2 border-amber-200 cursor-pointer"
                >
                  Nướng Bánh (+3% HP & ATK)
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

function HeartIcon({ className }: { className?: string }) {
  return <Star className={className} />;
}

function EventResultsGrid({
  title,
  results,
  accentBorder,
}: {
  title: string;
  results: LimitedEventPullItem[];
  accentBorder: string;
}) {
  const petHits = results.filter((r) => r.kind === 'pet');
  const junkList = results.filter((r) => r.kind === 'junk');
  const totalGold = junkList.reduce((s, r) => s + (r.junk?.gold ?? 0), 0);
  const totalScrap = junkList.reduce((s, r) => s + (r.junk?.scrap ?? 0), 0);

  return (
    <div className={`pixel-panel rounded-xl p-5 space-y-4 border ${accentBorder}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-lg font-bold text-white">{title}</h2>
        <div className="text-xs font-mono-num text-amber-300">
          Trúng Limited: {petHits.length} · Đồ Dỏm: {junkList.length} (+{totalGold}V · +{totalScrap} Đồ Dỏm)
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 max-h-[340px] overflow-y-auto pr-1">
        {results.map((item, idx) =>
          item.kind === 'pet' && item.animal ? (
            <div
              key={`hit-${item.animal.id}-${idx}`}
              className="rounded-xl p-3 border-2 border-pink-300 bg-pink-950/60 flex flex-col items-center text-center gap-1.5"
            >
              <span className="text-[11px] font-bold text-pink-200">THÚ GIỚI HẠN!</span>
              <PixelSpriteImg spriteId={item.animal.id} alt={item.animal.name} size={56} />
              <div className="font-display font-bold text-xs text-white">{item.animal.name}</div>
              <div className="text-[11px] font-mono-num text-amber-300">
                {item.isNewPet ? 'MỞ KHÓA MỚI!' : `+${item.shardsGained} Mảnh`}
              </div>
            </div>
          ) : (
            <div
              key={`junk-${idx}`}
              className="rounded-lg p-2.5 border border-slate-700 bg-slate-900/90 flex flex-col justify-between gap-1 text-left"
            >
              <div className="text-xs font-display font-bold text-slate-200 truncate">
                {item.junk?.name ?? 'Đồ Dỏm'}
              </div>
              <div className="text-[11px] text-slate-400 leading-snug">{item.junk?.desc}</div>
              <div className="text-[11px] font-mono-num text-amber-300">
                +{item.junk?.gold ?? 1}V · +{item.junk?.scrap ?? 1} Đồ Dỏm
              </div>
            </div>
          )
        )}
      </div>
    </div>
  );
}
