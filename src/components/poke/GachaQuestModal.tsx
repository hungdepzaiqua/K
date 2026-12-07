import { useState } from 'react';
import { pokeAudio } from '../../poke/audio';
import { ELEMENT_LABELS, QUESTS } from '../../poke/pokemonData';
import type { NpcMood, PlayerSave, PokemonSpecies } from '../../poke/types';
import { NpcDialogueBox } from './NpcDialogueBox';
import { PokemonPixelImg } from './PokemonPixelImg';

interface GachaQuestModalProps {
  save: PlayerSave;
  onSummon: (count: 1 | 10) => {
    ok: boolean;
    pulls: { species: PokemonSpecies; isNew: boolean; boostedAwakening: boolean; isShiny?: boolean }[];
    message: string;
  };
  onClaimQuest: (questId: string) => { ok: boolean; message: string };
  onClose: () => void;
}

export function GachaQuestModal({
  save,
  onSummon,
  onClaimQuest,
  onClose,
}: GachaQuestModalProps) {
  const [tab, setTab] = useState<'gacha' | 'quests'>('gacha');
  const [lastPulls, setLastPulls] = useState<
    { species: PokemonSpecies; isNew: boolean; boostedAwakening: boolean; isShiny?: boolean }[]
  >([]);
  const [mood, setMood] = useState<NpcMood>('happy');
  const [dialogue, setDialogue] = useState(
    'Ta là Tiên Tri Linh Thú! Hãy dùng Vé Gacha kiếm từ Nhiệm Vụ để triệu hồi Pokémon Huyền Thoại & Ánh Kim!'
  );

  const handlePull = (count: 1 | 10) => {
    const res = onSummon(count);
    if (res.ok) {
      pokeAudio.play('gacha');
      setLastPulls(res.pulls);
      const hasJackpot = res.pulls.some(
        (p) => p.isShiny || p.species.rarity === 'legendary' || p.species.rarity === 'epic'
      );
      setMood(hasJackpot ? 'excited' : 'proud');
      setDialogue(
        hasJackpot
          ? `Tuyệt diệu! Ánh sáng rực rỡ báo hiệu bạn đã triệu hồi được Pokémon cực hiếm!`
          : `${res.message} Hãy đưa các bạn mới vào đội hình chiến đấu nhé!`
      );
    } else {
      setMood('worried');
      setDialogue(res.message);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#080c17]/90 p-3">
      <div className="poke-panel flex max-h-[92dvh] w-full max-w-2xl flex-col rounded-2xl p-4 sm:p-5">
        <div className="flex items-center justify-between border-b border-slate-700 pb-3">
          <div>
            <p className="text-xs font-semibold text-amber-300">Đền Triệu Hồi &amp; Nhiệm Vụ</p>
            <h2 className="font-display text-xl font-bold text-white">Gacha Vé &amp; Săn Vé Nhiệm Vụ</h2>
          </div>
          <div className="flex items-center gap-3">
            <span className="font-mono-num text-sm font-bold text-amber-300">Vé: {save.tickets}</span>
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
            character="oracle"
            speakerName="Tiên Tri Aura"
            speakerTitle="Đền Triệu Hồi"
            mood={mood}
            text={dialogue}
            accentColor="#fbbf24"
          />
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              setTab('gacha');
              setMood('happy');
            }}
            className={`min-h-[44px] rounded-xl border font-display text-sm font-bold ${
              tab === 'gacha'
                ? 'border-amber-300 bg-amber-400 text-slate-950'
                : 'border-slate-700 bg-slate-800 text-slate-200'
            }`}
          >
            Triệu Hồi Gacha ({save.tickets} Vé)
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('quests');
              setMood('caring');
              setDialogue('Hoàn thành nhiệm vụ để nhận Vé Gacha, Vàng và Poké Ball miễn phí nhé!');
            }}
            className={`min-h-[44px] rounded-xl border font-display text-sm font-bold ${
              tab === 'quests'
                ? 'border-emerald-300 bg-emerald-400 text-slate-950'
                : 'border-slate-700 bg-slate-800 text-slate-200'
            }`}
          >
            Nhiệm Vụ Kiếm Vé
          </button>
        </div>

        <div className="mt-3 flex-1 overflow-y-auto">
          {tab === 'gacha' ? (
            <div className="space-y-4">
              <div className="rounded-xl border border-amber-500/40 bg-gradient-to-br from-amber-950/50 to-slate-900 p-4 text-center">
                <p className="text-xs font-semibold text-amber-300">
                  Bảo Hiểm Huyền Thoại / Sử Thi: {save.pityCount}/10 Lượt · Có cơ hội ra Ánh Kim (Shiny)!
                </p>
                <div className="mt-4 flex flex-wrap justify-center gap-3">
                  <button
                    type="button"
                    disabled={save.tickets < 1}
                    onClick={() => handlePull(1)}
                    className="poke-btn min-h-[48px] rounded-xl border-2 border-amber-200 bg-amber-400 px-6 py-2.5 font-display text-sm font-bold text-slate-950"
                  >
                    Triệu Hồi x1 (1 Vé)
                  </button>
                  <button
                    type="button"
                    disabled={save.tickets < 10}
                    onClick={() => handlePull(10)}
                    className="poke-btn min-h-[48px] rounded-xl border-2 border-fuchsia-200 bg-fuchsia-500 px-6 py-2.5 font-display text-sm font-bold text-white"
                  >
                    Triệu Hồi x10 (10 Vé)
                  </button>
                </div>
              </div>

              {lastPulls.length > 0 && (
                <div>
                  <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-300">
                    Kết Quả Triệu Hồi Vừa Rồi
                  </h3>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                    {lastPulls.map((item, idx) => {
                      const el = ELEMENT_LABELS[item.species.type];
                      return (
                        <div
                          key={`${item.species.id}-${idx}`}
                          className={`flex flex-col items-center rounded-xl border p-2.5 text-center ${
                            item.isShiny ? 'border-amber-300 bg-amber-950/35' : 'border-slate-700 bg-slate-900'
                          }`}
                        >
                          <PokemonPixelImg
                            speciesId={item.species.id}
                            frame={1}
                            size={52}
                            isShiny={Boolean(item.isShiny)}
                            showAura
                            alt={item.species.name}
                          />
                          <span className="mt-1 text-xs font-bold text-white">
                            {item.isShiny ? '★ ' : ''}{item.species.name}
                          </span>
                          <span className="text-[10px] font-semibold" style={{ color: el.color }}>
                            {item.species.rarity.toUpperCase()}
                          </span>
                          <span className="text-[10px] text-emerald-300">
                            {item.isNew ? 'Mới!' : item.boostedAwakening ? '+1 Sao' : 'Tối đa'}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-2.5">
              {QUESTS.map((q) => {
                const cur = save.stats[q.metric] ?? 0;
                const claimed = save.claimedQuestIds.includes(q.id);
                const ready = !claimed && cur >= q.target;
                return (
                  <div
                    key={q.id}
                    className="flex flex-col justify-between gap-2 rounded-xl border border-slate-700 bg-slate-900/90 p-3 sm:flex-row sm:items-center"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-display text-sm font-bold text-white">{q.title}</span>
                        <span className="font-mono-num text-xs text-slate-400">
                          {Math.min(cur, q.target)}/{q.target}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-300">{q.description}</p>
                      <p className="mt-1 text-xs font-semibold text-amber-300">
                        Thưởng: +{q.rewardTickets} Vé Gacha · +{q.rewardGold} Vàng · +{q.rewardBalls} Poké Ball
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={!ready}
                      onClick={() => {
                        const res = onClaimQuest(q.id);
                        if (res.ok) {
                          pokeAudio.play('victory');
                          setMood('proud');
                        } else {
                          setMood('worried');
                        }
                        setDialogue(res.message);
                      }}
                      className={`poke-btn min-h-[42px] shrink-0 rounded-xl px-4 text-xs font-bold whitespace-nowrap ${
                        claimed
                          ? 'border border-slate-700 bg-slate-800 text-slate-400'
                          : ready
                            ? 'border-2 border-emerald-200 bg-emerald-500 text-slate-950'
                            : 'border border-slate-700 bg-slate-800 text-slate-400'
                      }`}
                    >
                      {claimed ? 'Đã Nhận' : ready ? 'Nhận Vé' : 'Chưa Đủ'}
                    </button>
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
