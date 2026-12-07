import { useState } from 'react';
import { pokeAudio } from '../../poke/audio';
import { getSpecies } from '../../poke/pokemonData';
import { getActivePartyPokemon } from '../../poke/rules';
import type { NpcMood, PlayerSave } from '../../poke/types';
import { NpcDialogueBox } from './NpcDialogueBox';
import { PokemonPixelImg } from './PokemonPixelImg';

interface NurseHouseModalProps {
  save: PlayerSave;
  onHealAll: () => void;
  onClose: () => void;
}

export function NurseHouseModal({ save, onHealAll, onClose }: NurseHouseModalProps) {
  const [healingDone, setHealingDone] = useState(false);
  const party = getActivePartyPokemon(save);
  const lead = party[0];
  const leadSp = lead ? getSpecies(lead.speciesId) : getSpecies('pikachu');
  const hasFainted = save.collection.some((p) => p.hp <= 0);
  const needsHeal = save.collection.some((p) => p.hp < p.maxHp);

  const nurseMood: NpcMood = healingDone ? 'happy' : hasFainted ? 'worried' : needsHeal ? 'caring' : 'proud';
  const nurseText = healingDone
    ? 'Ting ting! Tất cả Pokémon đã hồi phục 100% sinh lực và tràn đầy năng lượng! Nhớ ghé thăm chị bất cứ lúc nào nhé!'
    : hasFainted
      ? 'Ôi không, có Pokémon bị thương nặng rồi! Mau đặt các bé lên máy hồi phục miễn phí để chị chăm sóc ngay nhé!'
      : needsHeal
        ? 'Chào mừng đến nhà riêng của chị! Để chị kiểm tra và chữa lành toàn bộ đội hình cho bạn nhé.'
        : 'Đội hình của bạn đang rất khỏe mạnh! Chị có thể làm mới lại thể lực 100% trước khi bạn lên đường.';

  const handleHeal = () => {
    pokeAudio.play('heal');
    onHealAll();
    setHealingDone(true);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#080c17]/90 p-3">
      <div className="poke-panel flex max-h-[92dvh] w-full max-w-lg flex-col rounded-2xl p-4 sm:p-5">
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

        <div className="mt-3 space-y-2.5 overflow-y-auto">
          <NpcDialogueBox
            character="nurse_joy"
            speakerName="Chị Y Tá Joy"
            speakerTitle="Chủ Nhà Chữa Lành"
            mood={nurseMood}
            text={nurseText}
            accentColor="#fb7185"
          />

          <NpcDialogueBox
            character="pet"
            speakerName={leadSp.name}
            speakerTitle="Bạn Đồng Hành"
            mood={healingDone ? 'excited' : hasFainted ? 'worried' : 'happy'}
            text={
              healingDone
                ? 'Pika~ Khỏe re 100% rồi! Cảm ơn chị Y Tá Joy nhiều lắm!'
                : needsHeal
                  ? 'Tụi mình hơi mệt sau trận vừa rồi... Hồi máu xong sẽ chiến tiếp!'
                  : 'Tụi mình sẵn sàng đồng hành cùng bạn đi săn Boss rồi!'
            }
            petSpeciesId={leadSp.id}
            petIsShiny={Boolean(lead?.isShiny)}
            accentColor="#4ade80"
          />

          <div className="grid grid-cols-2 gap-2.5 pt-1">
            {party.map((p) => {
              const sp = getSpecies(p.speciesId);
              const pct = Math.round((p.hp / Math.max(1, p.maxHp)) * 100);
              return (
                <div key={p.uid} className="flex items-center gap-2.5 rounded-xl border border-slate-700 bg-slate-900/90 p-2.5">
                  <PokemonPixelImg speciesId={p.speciesId} size={44} isShiny={Boolean(p.isShiny)} showAura alt={sp.name} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-xs font-bold text-white">{sp.name} Lv.{p.level}</div>
                    <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                      <div
                        className={`h-full transition-all duration-300 ${pct > 50 ? 'bg-emerald-400' : pct > 0 ? 'bg-amber-400' : 'bg-rose-500'}`}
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
        </div>

        <div className="mt-4 flex justify-end gap-2">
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
