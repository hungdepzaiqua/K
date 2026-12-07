import { useState } from 'react';
import { pokeAudio } from '../../poke/audio';
import { SHOP_ITEMS } from '../../poke/pokemonData';
import type { ItemId, NpcMood, PlayerSave } from '../../poke/types';
import { NpcDialogueBox } from './NpcDialogueBox';

interface ShopModalProps {
  save: PlayerSave;
  onBuyItem: (itemId: ItemId, qty: number) => { ok: boolean; message: string };
  onClose: () => void;
}

export function ShopModal({ save, onBuyItem, onClose }: ShopModalProps) {
  const [cat, setCat] = useState<'all' | 'heal' | 'revive' | 'ball' | 'upgrade'>('all');
  const [mood, setMood] = useState<NpcMood>('happy');
  const [dialogueText, setDialogueText] = useState(
    'Chào mừng Huấn Luyện Viên! Thuốc Hồi Máu, Đá Hồi Sinh và Ultra Ball luôn sẵn sàng phục vụ chuyến phiêu lưu!'
  );

  const filtered = SHOP_ITEMS.filter((i) => cat === 'all' || i.category === cat);

  const handleBuy = (id: ItemId, qty: number) => {
    const res = onBuyItem(id, qty);
    pokeAudio.play(res.ok ? 'coin' : 'catch_fail');
    if (res.ok) {
      setMood('excited');
      setDialogueText(`Cảm ơn bạn đã ủng hộ! ${res.message} Chúc bạn thu phục thật nhiều Pokémon xịn!`);
    } else {
      setMood('worried');
      setDialogueText(`${res.message} Bạn có thể săn Boss hoặc mở Rương Kho Báu để kiếm thêm Vàng nhé.`);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#080c17]/90 p-3">
      <div className="poke-panel flex max-h-[92dvh] w-full max-w-2xl flex-col rounded-2xl p-4 sm:p-5">
        <div className="flex items-center justify-between border-b border-slate-700 pb-3">
          <div>
            <p className="text-xs font-semibold text-sky-300">Cửa Hàng Trainer</p>
            <h2 className="font-display text-xl font-bold text-white">Mua Thuốc, Đá Hồi Sinh &amp; Bóng</h2>
          </div>
          <div className="flex items-center gap-3">
            <span className="font-mono-num text-sm font-bold text-amber-300">{save.gold} Vàng</span>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] rounded-lg border border-slate-600 bg-slate-800 px-3 text-xs font-bold text-slate-200"
            >
              Đóng
            </button>
          </div>
        </div>

        <div className="mt-3">
          <NpcDialogueBox
            character="shopkeeper"
            speakerName="Chủ Tiệm Kai"
            speakerTitle="Cửa Hàng Trang Bị"
            mood={mood}
            text={dialogueText}
            accentColor="#38bdf8"
          />
        </div>

        {/* Category Filter */}
        <div className="mt-3 flex flex-wrap gap-1.5">
          {[
            { id: 'all', label: 'Tất cả' },
            { id: 'heal', label: 'Thuốc Hồi Máu' },
            { id: 'revive', label: 'Đá Hồi Sinh' },
            { id: 'ball', label: 'Bóng Thu Phục' },
            { id: 'upgrade', label: 'Kẹo EXP' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setCat(t.id as typeof cat);
                setMood('caring');
              }}
              className={`min-h-[38px] rounded-lg border px-3 text-xs font-bold whitespace-nowrap ${
                cat === t.id
                  ? 'border-sky-300 bg-sky-400 text-slate-950'
                  : 'border-slate-700 bg-slate-800 text-slate-300'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="mt-3 grid flex-1 grid-cols-1 gap-2.5 overflow-y-auto sm:grid-cols-2">
          {filtered.map((item) => {
            const owned = save.bag[item.id] ?? 0;
            return (
              <div
                key={item.id}
                className="flex flex-col justify-between rounded-xl border border-slate-700 bg-slate-900/90 p-3"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-display text-sm font-bold" style={{ color: item.color }}>
                      {item.name}
                    </span>
                    <span className="font-mono-num text-xs text-slate-300">Đang có: {owned}</span>
                  </div>
                  <p className="mt-1 text-xs text-slate-300">{item.description}</p>
                </div>

                <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-800 pt-2">
                  <span className="font-mono-num text-xs font-bold text-amber-300">{item.price} Vàng</span>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      disabled={save.gold < item.price}
                      onClick={() => handleBuy(item.id, 1)}
                      className="poke-btn min-h-[38px] rounded-lg border border-emerald-300 bg-emerald-500 px-3 text-xs font-bold text-slate-950"
                    >
                      Mua x1
                    </button>
                    <button
                      type="button"
                      disabled={save.gold < item.price * 5}
                      onClick={() => handleBuy(item.id, 5)}
                      className="poke-btn min-h-[38px] rounded-lg border border-sky-300 bg-sky-400 px-3 text-xs font-bold text-slate-950"
                    >
                      x5
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
