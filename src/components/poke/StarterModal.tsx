import { useState } from 'react';
import { ELEMENT_LABELS, getSpecies } from '../../poke/pokemonData';
import { PokemonPixelImg } from './PokemonPixelImg';

interface StarterModalProps {
  onSelectStarter: (starterId: 'pikachu' | 'charmander' | 'squirtle') => void;
}

const STARTERS: { id: 'pikachu' | 'charmander' | 'squirtle'; badge: string; accent: string }[] = [
  { id: 'pikachu', badge: 'Tốc Độ · Gây Choáng', accent: 'border-amber-400 bg-amber-950/50' },
  { id: 'charmander', badge: 'Hỏa Lực · Thiêu Đốt', accent: 'border-orange-400 bg-orange-950/50' },
  { id: 'squirtle', badge: 'Phòng Thủ · Tạo Khiên', accent: 'border-sky-400 bg-sky-950/50' },
];

export function StarterModal({ onSelectStarter }: StarterModalProps) {
  const [selected, setSelected] = useState<'pikachu' | 'charmander' | 'squirtle'>('pikachu');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#0b101d]/95 p-4">
      <div className="poke-panel w-full max-w-3xl rounded-2xl p-5 sm:p-7">
        <div className="text-center">
          <p className="text-xs font-semibold uppercase tracking-wider text-amber-300">
            Khởi Hành Thế Giới Mở
          </p>
          <h2 className="font-display mt-1 text-2xl font-bold text-white sm:text-3xl">
            Chọn Pokémon Đồng Hành Đầu Tiên
          </h2>
          <p className="mt-1 text-sm text-slate-300">
            Chọn Pikachu hoặc 2 người bạn khởi đầu để khám phá thế giới, làm nhiệm vụ kiếm vé Gacha và thu phục thêm Pokémon!
          </p>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {STARTERS.map((st) => {
            const sp = getSpecies(st.id);
            const elem = ELEMENT_LABELS[sp.type];
            const isActive = selected === st.id;
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => setSelected(st.id)}
                className={`flex flex-col items-center rounded-xl border-2 p-4 text-left transition-transform ${
                  isActive
                    ? `${st.accent} scale-[1.02]`
                    : 'border-slate-700 bg-slate-900/80 hover:border-slate-500'
                }`}
              >
                <PokemonPixelImg speciesId={sp.id} frame={isActive ? 1 : 0} size={84} alt={sp.name} />
                <div className="mt-2 flex w-full items-center justify-between">
                  <span className="font-display text-lg font-bold text-white">{sp.name}</span>
                  <span
                    className="text-xs font-semibold"
                    style={{ color: elem.color }}
                  >
                    Hệ {elem.name}
                  </span>
                </div>
                <p className="mt-1 w-full text-xs font-medium text-slate-300">{st.badge}</p>
                <div className="mt-2 w-full space-y-1.5 border-t border-slate-700/70 pt-2 text-xs leading-snug text-slate-300">
                  {sp.skills.slice(1).map((sk) => (
                    <div key={sk.id}>
                      <span className="font-semibold text-amber-300">{sk.name}:</span> {sk.description}
                    </div>
                  ))}
                </div>
              </button>
            );
          })}
        </div>

        <div className="mt-6 flex justify-center">
          <button
            type="button"
            data-start="true"
            onClick={() => onSelectStarter(selected)}
            className="poke-btn min-h-[48px] w-full max-w-xs rounded-xl border-2 border-emerald-200 bg-emerald-500 px-6 py-3 font-display text-base font-bold text-slate-950"
          >
            Chọn {getSpecies(selected).name} &amp; Vào Bản Đồ
          </button>
        </div>
      </div>
    </div>
  );
}
