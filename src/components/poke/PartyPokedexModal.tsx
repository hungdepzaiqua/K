import { useState } from 'react';
import { pokeAudio } from '../../poke/audio';
import { ELEMENT_LABELS, POKEMON_SPECIES, getPetEffectStyle, getSpecies } from '../../poke/pokemonData';
import type { PlayerSave } from '../../poke/types';
import { PokemonPixelImg } from './PokemonPixelImg';

interface PartyPokedexModalProps {
  save: PlayerSave;
  onToggleParty: (uid: string) => void;
  onLevelUp: (uid: string, useCandy: boolean) => { ok: boolean; message: string };
  onEvolve: (uid: string) => { ok: boolean; message: string };
  onClose: () => void;
}

export function PartyPokedexModal({
  save,
  onToggleParty,
  onLevelUp,
  onEvolve,
  onClose,
}: PartyPokedexModalProps) {
  const [tab, setTab] = useState<'party' | 'pokedex'>('party');
  const [msg, setMsg] = useState('');

  const ownedSpeciesSet = new Set(save.collection.map((c) => c.speciesId));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#080c17]/90 p-3">
      <div className="poke-panel flex max-h-[92dvh] w-full max-w-3xl flex-col rounded-2xl p-4 sm:p-5">
        <div className="flex items-center justify-between border-b border-slate-700 pb-3">
          <div>
            <p className="text-xs font-semibold text-emerald-300">Đội Hình &amp; Tiến Hóa</p>
            <h2 className="font-display text-xl font-bold text-white">
              Kho Pokémon ({save.collection.length}) · Pokédex ({ownedSpeciesSet.size}/{POKEMON_SPECIES.length})
            </h2>
          </div>
          <div className="flex items-center gap-3">
            <span className="font-mono-num text-xs font-bold text-amber-300">
              {save.gold} Vàng · Kẹo EXP: {save.bag.exp_candy ?? 0}
            </span>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] rounded-lg border border-slate-600 bg-slate-800 px-3 text-xs font-bold text-slate-200"
            >
              Đóng
            </button>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setTab('party')}
            className={`min-h-[42px] rounded-xl border font-display text-sm font-bold ${
              tab === 'party'
                ? 'border-emerald-300 bg-emerald-400 text-slate-950'
                : 'border-slate-700 bg-slate-800 text-slate-200'
            }`}
          >
            Đội Hình &amp; Nâng Cấp ({save.partyUids.length}/4 Ra Trận)
          </button>
          <button
            type="button"
            onClick={() => setTab('pokedex')}
            className={`min-h-[42px] rounded-xl border font-display text-sm font-bold ${
              tab === 'pokedex'
                ? 'border-sky-300 bg-sky-400 text-slate-950'
                : 'border-slate-700 bg-slate-800 text-slate-200'
            }`}
          >
            Từ Điển Pokédex (20 Loài)
          </button>
        </div>

        {msg && (
          <div className="mt-2 rounded-lg border border-amber-400/40 bg-amber-950/40 px-3 py-1.5 text-xs font-semibold text-amber-200">
            {msg}
          </div>
        )}

        <div className="mt-3 flex-1 overflow-y-auto">
          {tab === 'party' ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {save.collection.map((poke) => {
                const sp = getSpecies(poke.speciesId);
                const elem = ELEMENT_LABELS[sp.type];
                const fx = getPetEffectStyle(sp.id);
                const inParty = save.partyUids.includes(poke.uid);
                const levelCost = 70 + poke.level * 35;
                const canEvo =
                  Boolean(sp.evolvesTo && sp.evolveLevel && sp.evolveGold) &&
                  poke.level >= (sp.evolveLevel ?? 99) &&
                  save.gold >= (sp.evolveGold ?? 99999);

                return (
                  <div
                    key={poke.uid}
                    className={`rounded-xl border p-3 ${
                      inParty ? 'border-emerald-400/70 bg-emerald-950/25' : 'border-slate-700 bg-slate-900/90'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <PokemonPixelImg
                        speciesId={sp.id}
                        size={56}
                        isShiny={Boolean(poke.isShiny)}
                        showAura
                        alt={sp.name}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display truncate text-base font-bold text-white">
                            {poke.isShiny ? '★ ' : ''}{sp.name} {poke.awakening > 0 ? `★${poke.awakening}` : ''}
                          </span>
                          <span className="font-mono-num text-xs font-bold text-amber-300">Lv.{poke.level}</span>
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs">
                          <span style={{ color: elem.color }}>Hệ {elem.name}</span>
                          <span className="font-mono-num text-slate-300">
                            HP {poke.hp}/{poke.maxHp} · ATK {poke.atk}
                          </span>
                        </div>
                        <div className="mt-0.5 text-[10px] font-medium" style={{ color: fx.sparkColor }}>
                          Hiệu ứng: {fx.label}
                        </div>
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            onClick={() => onToggleParty(poke.uid)}
                            className={`min-h-[34px] rounded-lg border px-2.5 text-xs font-bold ${
                              inParty
                                ? 'border-emerald-300 bg-emerald-500 text-slate-950'
                                : 'border-slate-600 bg-slate-800 text-slate-200'
                            }`}
                          >
                            {inParty ? 'Đang Ra Trận' : 'Chọn Ra Trận'}
                          </button>
                          <button
                            type="button"
                            disabled={save.gold < levelCost}
                            onClick={() => {
                              const r = onLevelUp(poke.uid, false);
                              if (r.ok) pokeAudio.play('level_up');
                              setMsg(r.message);
                            }}
                            className="min-h-[34px] rounded-lg border border-amber-400/70 bg-amber-950/60 px-2.5 text-xs font-bold text-amber-200 disabled:opacity-45"
                          >
                            +Lv ({levelCost}V)
                          </button>
                          <button
                            type="button"
                            disabled={(save.bag.exp_candy ?? 0) <= 0}
                            onClick={() => {
                              const r = onLevelUp(poke.uid, true);
                              if (r.ok) pokeAudio.play('level_up');
                              setMsg(r.message);
                            }}
                            className="min-h-[34px] rounded-lg border border-fuchsia-400/70 bg-fuchsia-950/60 px-2.5 text-xs font-bold text-fuchsia-200 disabled:opacity-45"
                          >
                            Kẹo EXP
                          </button>
                          {sp.evolvesTo && (
                            <button
                              type="button"
                              disabled={!canEvo}
                              onClick={() => {
                                const r = onEvolve(poke.uid);
                                if (r.ok) pokeAudio.play('victory');
                                setMsg(r.message);
                              }}
                              className="min-h-[34px] rounded-lg border border-sky-300 bg-sky-500 px-2.5 text-xs font-bold text-slate-950 disabled:opacity-45"
                            >
                              Tiến Hóa ({getSpecies(sp.evolvesTo).name} Lv.{sp.evolveLevel} · {sp.evolveGold}V)
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {POKEMON_SPECIES.map((sp) => {
                const owned = ownedSpeciesSet.has(sp.id);
                const el = ELEMENT_LABELS[sp.type];
                const fx = getPetEffectStyle(sp.id);
                return (
                  <div
                    key={sp.id}
                    className={`flex items-start gap-3 rounded-xl border p-3 ${
                      owned ? 'border-slate-600 bg-slate-900' : 'border-slate-800 bg-slate-950/70 opacity-75'
                    }`}
                  >
                    <PokemonPixelImg speciesId={sp.id} size={52} showAura={owned} alt={sp.name} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between">
                        <span className="font-display text-sm font-bold text-white">
                          #{sp.dexNumber} {sp.name}
                        </span>
                        <span className="text-[11px] font-bold" style={{ color: el.color }}>
                          {el.name} · {owned ? 'Đã Sở Hữu' : 'Chưa Có'}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-300">{sp.lore}</p>
                      <p className="mt-0.5 text-[10px] font-medium" style={{ color: fx.sparkColor }}>
                        Hào quang: {fx.label}
                      </p>
                      <div className="mt-1.5 flex flex-wrap gap-x-2 text-[11px] text-amber-300">
                        {sp.skills.map((sk) => (
                          <span key={sk.id}>• {sk.name}</span>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
