import { useState } from 'react';
import { pokeAudio } from '../../poke/audio';
import { getSpecies } from '../../poke/pokemonData';
import { getActivePartyPokemon } from '../../poke/rules';
import type { PlayerSave } from '../../poke/types';
import { PokemonPixelImg } from './PokemonPixelImg';

interface NurseHouseModalProps {
  save: PlayerSave;
  onHealAll: () => void;
  onClose: () => void;
}

export function NurseHouseModal({ save, onHealAll, onClose }: NurseHouseModalProps) {
  const [healingDone, setHealingDone] = useState(false);
  const party = getActivePartyPokemon(save);
  const needsHeal = save.collection.some((p) => p.hp < p.maxHp);

  const handleHeal = () => {
    pokeAudio.play('heal');
    onHealAll();
    setHealingDone(true);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#080c17]/90 p-3">
      <div className="poke-panel w-full max-w-lg rounded-2xl p-5">
        <div className="flex items-center justify-between border-b border-slate-700 pb-3">
          <div>
            <p className="text-xs font-semibold text-rose-300">Nhà Riêng Chị Y Tá</p>
            <h2 className="font-display text-xl font-bold text-white">Phòng Chữa Lành Y Tá Joy</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] rounded-lg border border-slate-600 bg-slate-800 px-3 text-xs font-bold text-slate-200"
          >
            Đóng
          </button>
        </div>

        <div className="mt-4 flex items-center gap-4 rounded-xl border border-rose-500/40 bg-rose-950/30 p-3">
          <PokemonPixelImg speciesId="nurse_joy" size={68} alt="Y tá Joy" />
          <p className="text-sm text-slate-200">
            {healingDone
              ? 'Tất cả Pokémon của bạn đã hồi phục 100% sinh lực! Chúc bạn săn Boss và thu phục thật nhiều Pokémon nhé!'
              : 'Chào mừng đến nhà riêng của chị! Hãy đặt các Pokémon bị thương hoặc gục ngã lên máy hồi phục miễn phí nhé.'}
          </p>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2.5">
          {party.map((p) => {
            const sp = getSpecies(p.speciesId);
            const pct = Math.round((p.hp / Math.max(1, p.maxHp)) * 100);
            return (
              <div key={p.uid} className="flex items-center gap-2.5 rounded-xl border border-slate-700 bg-slate-900/90 p-2.5">
                <PokemonPixelImg speciesId={p.speciesId} size={44} alt={sp.name} />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-bold text-white">{sp.name} Lv.{p.level}</div>
                  <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className={`h-full ${pct > 50 ? 'bg-emerald-400' : pct > 0 ? 'bg-amber-400' : 'bg-rose-500'}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="font-mono-num mt-0.5 text-[11px] text-slate-300">
                    {p.hp <= 0 ? 'Gục ngã (0 HP)' : `${p.hp}/${p.maxHp} HP`}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={handleHeal}
            className="poke-btn min-h-[48px] w-full rounded-xl border-2 border-rose-200 bg-rose-500 px-5 py-3 font-display text-base font-bold text-white"
          >
            {needsHeal ? 'Chữa Lành Toàn Bộ Pokémon (Miễn Phí)' : 'Hồi Phục Lại Toàn Đội (100%)'}
          </button>
        </div>
      </div>
    </div>
  );
}
