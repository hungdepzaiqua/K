import { useEffect, useRef, useState } from 'react';
import { pokeAudio } from '../../poke/audio';
import { BOSSES, ELEMENT_LABELS, STAGES, getSpecies } from '../../poke/pokemonData';
import { getActivePartyPokemon, getCoopSlotQuota } from '../../poke/rules';
import type { CoopRoomState, ItemId, PlayerSave, PvpDuelState } from '../../poke/types';
import { NpcDialogueBox } from './NpcDialogueBox';
import { PokemonPixelImg } from './PokemonPixelImg';

interface StageBossCoopModalProps {
  initialTab: 'stages' | 'bosses' | 'coop' | 'arena';
  save: PlayerSave;
  coopRoom: CoopRoomState | null;
  coopConnected: boolean;
  onJoinCoop: (code: string) => void;
  onLeaveCoop: () => void;
  onSendCoopWs: (payload: Record<string, unknown>) => void;
  onStartSoloStage: (stageId: number) => void;
  onStartSoloBoss: (bossId: string) => void;
  onStartArenaAi: (challengerIdx: number) => void;
  onClaimCoopVictory: (gold: number, tickets: number, isBoss: boolean) => void;
  onConsumeSaveItem: (itemId: ItemId) => void;
  onClose: () => void;
}

export function StageBossCoopModal({
  initialTab,
  save,
  coopRoom,
  coopConnected,
  onJoinCoop,
  onLeaveCoop,
  onSendCoopWs,
  onStartSoloStage,
  onStartSoloBoss,
  onStartArenaAi,
  onClaimCoopVictory,
  onConsumeSaveItem,
  onClose,
}: StageBossCoopModalProps) {
  const [tab, setTab] = useState<'stages' | 'bosses' | 'coop' | 'arena'>(initialTab);
  const [roomCodeInput, setRoomCodeInput] = useState('PKM88');
  const [chatText, setChatText] = useState('');
  const [selectedEnemyIdx, setSelectedEnemyIdx] = useState(0);
  const rewardedBattleRef = useRef<string | null>(null);

  // Friend 1v1 PvP WebSocket state
  const [pvpCodeInput, setPvpCodeInput] = useState('DUEL88');
  const [pvpState, setPvpState] = useState<PvpDuelState | null>(null);
  const [pvpError, setPvpError] = useState('');
  const pvpWsRef = useRef<WebSocket | null>(null);

  // Claim Co-op Victory reward once per battle finish
  useEffect(() => {
    const b = coopRoom?.battle;
    if (b && b.status === 'victory') {
      const sig = `${coopRoom?.code}-${b.mode}-${b.stageId ?? b.bossId}-${b.rewardGold}`;
      if (rewardedBattleRef.current !== sig) {
        rewardedBattleRef.current = sig;
        pokeAudio.play('victory');
        onClaimCoopVictory(b.rewardGold, b.rewardTickets, b.mode === 'boss');
      }
    } else if (!b) {
      rewardedBattleRef.current = null;
    }
  }, [coopRoom, onClaimCoopVictory]);

  useEffect(() => {
    return () => {
      pvpWsRef.current?.close();
    };
  }, []);

  const connectPvp = (code: string) => {
    pvpWsRef.current?.close();
    setPvpError('');
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${proto}//${window.location.host}/ws/poke-pvp`);
    pvpWsRef.current = ws;
    ws.onopen = () => {
      ws.send(
        JSON.stringify({
          type: 'pvp:join',
          code,
          playerId: save.playerId,
          name: save.playerName,
          squad: getActivePartyPokemon(save),
        })
      );
    };
    ws.onmessage = (ev) => {
      try {
        const data = JSON.parse(ev.data) as { type: string; state?: PvpDuelState; error?: string };
        if (data.type === 'pvp:state' && data.state) setPvpState(data.state);
        if (data.type === 'pvp:error' && data.error) setPvpError(data.error);
      } catch {
        // ignore
      }
    };
  };

  const leavePvp = () => {
    pvpWsRef.current?.send(JSON.stringify({ type: 'pvp:leave' }));
    pvpWsRef.current?.close();
    pvpWsRef.current = null;
    setPvpState(null);
  };

  const memberCount = coopRoom?.members.length ?? 1;
  const isCoopHost = coopRoom ? coopRoom.hostId === save.playerId : true;

  // If Co-op room is actively in a battle, render the live Co-op Battle view!
  if (coopRoom && coopRoom.status === 'battle' && coopRoom.battle) {
    const battle = coopRoom.battle;
    const activeAlly = battle.allies[battle.activeAllyIndex];
    const isMyTurn = activeAlly?.ownerId === save.playerId && battle.status === 'fighting';
    const allySp = activeAlly ? getSpecies(activeAlly.speciesId) : getSpecies('pikachu');

    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#070b14]/95 p-2 sm:p-4">
        <div className="poke-panel flex max-h-[95dvh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl p-4">
          <div className="flex items-center justify-between border-b border-slate-700 pb-2.5">
            <div>
              <span className="text-xs font-bold text-amber-300">
                CO-OP {coopRoom.members.length} NGƯỜI · PHÒNG {coopRoom.code}
              </span>
              <h2 className="font-display text-lg font-bold text-white">
                {battle.mode === 'boss' ? 'Đánh Boss Tổ Đội' : `Ải ${battle.stageId} (Đợt ${battle.waveIndex + 1}/${battle.totalWaves})`}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onSendCoopWs({ type: 'coop:exit_battle' })}
              className="min-h-[38px] rounded-lg border border-slate-600 bg-slate-800 px-3 text-xs font-bold text-slate-200"
            >
              Rời Trận
            </button>
          </div>

          {/* Face-to-Face Co-op Battlefield: Allies (Left facing Right) vs Enemies (Right facing Left) */}
          <div className="mt-3 grid grid-cols-1 gap-3 rounded-xl border border-slate-700 bg-gradient-to-r from-[#132920] via-[#13223b] to-[#2c1522] p-3 sm:grid-cols-2">
            {/* Allies Left */}
            <div className="grid grid-cols-2 gap-2">
              {battle.allies.map((a, idx) => {
                const pct = Math.max(0, Math.round((a.hp / Math.max(1, a.maxHp)) * 100));
                const isCurrent = idx === battle.activeAllyIndex && battle.status === 'fighting';
                return (
                  <div
                    key={`${a.uid}-${idx}`}
                    className={`rounded-xl border p-2 ${
                      isCurrent ? 'border-amber-300 bg-amber-950/40' : 'border-slate-700 bg-slate-900/80'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <PokemonPixelImg speciesId={a.speciesId} size={38} flipX showAura alt={a.name} />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-xs font-bold text-white">{a.name}</div>
                        <div className="truncate text-[10px] text-sky-300">{a.ownerName}</div>
                      </div>
                    </div>
                    <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                      <div className="h-full bg-emerald-400" style={{ width: `${pct}%` }} />
                    </div>
                    <div className="font-mono-num mt-0.5 text-[10px] text-slate-300">
                      {a.hp > 0 ? `${a.hp}/${a.maxHp}` : 'Gục ngã'}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Enemies Right */}
            <div className="flex flex-col justify-center gap-2">
              {battle.enemies.map((e, idx) => {
                const pct = Math.max(0, Math.round((e.hp / Math.max(1, e.maxHp)) * 100));
                return (
                  <button
                    key={e.uid}
                    type="button"
                    onClick={() => setSelectedEnemyIdx(idx)}
                    className={`flex items-center justify-between gap-3 rounded-xl border p-2.5 text-left ${
                      selectedEnemyIdx === idx ? 'border-rose-400 bg-rose-950/45' : 'border-slate-700 bg-slate-900/85'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex justify-between text-xs font-bold text-white">
                        <span className="truncate">{e.name}</span>
                        <span className="font-mono-num text-amber-300">Lv.{e.level}</span>
                      </div>
                      <div className="mt-1 h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
                        <div className="h-full bg-rose-500" style={{ width: `${pct}%` }} />
                      </div>
                      <div className="font-mono-num mt-0.5 text-[11px] text-slate-300">HP {e.hp}/{e.maxHp}</div>
                    </div>
                    <PokemonPixelImg speciesId={e.speciesId} size={58} flipX={false} showAura alt={e.name} />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-2 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-200">
            {battle.logs[battle.logs.length - 1]}
          </div>

          {battle.status !== 'fighting' ? (
            <div className="mt-4 flex flex-col items-center gap-2 text-center">
              <h3 className="font-display text-xl font-bold text-amber-300">
                {battle.status === 'victory'
                  ? `CHIẾN THẮNG! +${battle.rewardGold} Vàng & +${battle.rewardTickets} Vé Gacha`
                  : 'Cả Đội Đã Thất Bại!'}
              </h3>
              <button
                type="button"
                onClick={() => onSendCoopWs({ type: 'coop:exit_battle' })}
                className="poke-btn min-h-[46px] rounded-xl border-2 border-emerald-200 bg-emerald-500 px-6 font-display text-sm font-bold text-slate-950"
              >
                Quay Lại Thế Giới Mở
              </button>
            </div>
          ) : (
            <div className="mt-3 space-y-2">
              <p className="text-xs font-semibold text-slate-300">
                {isMyTurn
                  ? `Lượt của bạn (${activeAlly.name}) — Chọn tuyệt chiêu hoặc dùng Thuốc/Đá:`
                  : `Đang chờ lượt của ${activeAlly?.ownerName} (${activeAlly?.name})...`}
              </p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {allySp.skills.map((sk) => {
                  const cd = activeAlly?.cooldowns[sk.id] ?? 0;
                  return (
                    <button
                      key={sk.id}
                      type="button"
                      disabled={!isMyTurn || cd > 0}
                      onClick={() =>
                        onSendCoopWs({
                          type: 'coop:cast_skill',
                          skillId: sk.id,
                          targetEnemyIdx: selectedEnemyIdx,
                        })
                      }
                      className="poke-btn min-h-[48px] rounded-xl border border-slate-600 bg-slate-800 p-2.5 text-left"
                    >
                      <div className="flex justify-between text-xs font-bold text-white">
                        <span>{sk.name}</span>
                        <span className="text-amber-300">{cd > 0 ? `Hồi ${cd}L` : ELEMENT_LABELS[sk.type].name}</span>
                      </div>
                      <div className="truncate text-[11px] text-slate-300">{sk.description}</div>
                    </button>
                  );
                })}
              </div>

              {isMyTurn && (
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    disabled={(save.bag.potion ?? 0) <= 0}
                    onClick={() => {
                      onConsumeSaveItem('potion');
                      onSendCoopWs({
                        type: 'coop:use_item',
                        itemId: 'potion',
                        targetAllyIdx: battle.activeAllyIndex,
                      });
                    }}
                    className="min-h-[38px] rounded-lg border border-emerald-400/60 bg-emerald-950/60 px-3 text-xs font-bold text-emerald-200 disabled:opacity-40"
                  >
                    Dùng Thuốc Hồi Máu ({save.bag.potion ?? 0})
                  </button>
                  {battle.allies.some((a) => a.hp <= 0) && (
                    <button
                      type="button"
                      disabled={(save.bag.revive_stone ?? 0) <= 0}
                      onClick={() => {
                        const deadIdx = battle.allies.findIndex((a) => a.hp <= 0);
                        if (deadIdx >= 0) {
                          onConsumeSaveItem('revive_stone');
                          onSendCoopWs({
                            type: 'coop:use_item',
                            itemId: 'revive_stone',
                            targetAllyIdx: deadIdx,
                          });
                        }
                      }}
                      className="min-h-[38px] rounded-lg border border-amber-400/60 bg-amber-950/60 px-3 text-xs font-bold text-amber-200 disabled:opacity-40"
                    >
                      Dùng Đá Hồi Sinh ({save.bag.revive_stone ?? 0})
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#080c17]/90 p-3">
      <div className="poke-panel flex max-h-[92dvh] w-full max-w-3xl flex-col rounded-2xl p-4 sm:p-5">
        <div className="flex items-center justify-between border-b border-slate-700 pb-3">
          <div>
            <p className="text-xs font-semibold text-purple-300">Chiến Trường &amp; Tổ Đội</p>
            <h2 className="font-display text-xl font-bold text-white">Ải · Săn Boss · Co-op 1–4 · Solo Bạn Bè</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] rounded-lg border border-slate-600 bg-slate-800 px-3 text-xs font-bold text-slate-200"
          >
            Đóng
          </button>
        </div>

        <div className="mt-3">
          <NpcDialogueBox
            character="coach"
            speakerName="Đội Trưởng Leon"
            speakerTitle="Đấu Trường & Co-op"
            mood={tab === 'bosses' || tab === 'arena' ? 'battle' : 'proud'}
            text={
              tab === 'coop'
                ? 'Bạn đang ở Thế Giới Chung hoặc có thể lập phòng Co-op riêng 1-4 người để cùng nhau săn Boss!'
                : tab === 'bosses'
                  ? 'Các Boss hung dữ mang rất nhiều Vàng và Vé Gacha. Hãy chuẩn bị Thuốc và Đá Hồi Sinh!'
                  : tab === 'arena'
                    ? 'Đấu Trường Solo là nơi kiểm chứng sức mạnh thực thụ giữa bạn bè!'
                    : 'Chọn Ải phiêu lưu để rèn luyện đội hình và mở khóa phần thưởng!'
            }
            accentColor="#c084fc"
          />
        </div>

        {/* Navigation Tabs */}
        <div className="mt-3 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
          {[
            { id: 'stages', label: 'Ải Phiêu Lưu' },
            { id: 'bosses', label: 'Boss Farm Tiền' },
            { id: 'coop', label: 'Co-op 1–4 Người' },
            { id: 'arena', label: 'Đấu Trường Solo' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as typeof tab)}
              className={`min-h-[40px] rounded-xl border text-xs font-bold whitespace-nowrap ${
                tab === t.id
                  ? 'border-amber-300 bg-amber-400 text-slate-950'
                  : 'border-slate-700 bg-slate-800 text-slate-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="mt-3 flex-1 overflow-y-auto">
          {tab === 'stages' && (
            <div className="space-y-2.5">
              {STAGES.map((st) => {
                const cleared = save.clearedStageIds.includes(st.id);
                return (
                  <div
                    key={st.id}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-slate-700 bg-slate-900 p-3 sm:flex-row sm:items-center"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-display text-base font-bold text-white">{st.name}</span>
                        {cleared && <span className="text-xs font-bold text-emerald-400">· Đã Qua</span>}
                      </div>
                      <p className="mt-0.5 text-xs text-slate-300">{st.description}</p>
                      <p className="mt-1 text-xs font-semibold text-amber-300">
                        Khuyên dùng Lv.{st.recommendedLevel}+ · +{st.rewardGold} Vàng · +{st.rewardTickets} Vé Gacha
                      </p>
                    </div>
                    <div className="flex shrink-0 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onStartSoloStage(st.id);
                        }}
                        className="poke-btn min-h-[42px] rounded-xl border border-emerald-300 bg-emerald-500 px-4 text-xs font-bold text-slate-950"
                      >
                        Đánh Solo (4 Con)
                      </button>
                      {coopConnected && isCoopHost && (
                        <button
                          type="button"
                          onClick={() =>
                            onSendCoopWs({ type: 'coop:start_battle', mode: 'stage', stageId: st.id })
                          }
                          className="poke-btn min-h-[42px] rounded-xl border border-sky-300 bg-sky-400 px-3 text-xs font-bold text-slate-950"
                        >
                          Co-op ({memberCount}P)
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'bosses' && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {BOSSES.map((b) => (
                <div key={b.id} className="flex flex-col justify-between rounded-xl border border-orange-500/40 bg-slate-900 p-3">
                  <div className="flex items-start gap-3">
                    <PokemonPixelImg speciesId={b.speciesId} size={58} alt={b.name} />
                    <div>
                      <div className="font-display text-sm font-bold text-amber-300">{b.name}</div>
                      <div className="font-mono-num text-xs text-slate-300">Lv.{b.level} · HP {b.maxHp}</div>
                      <p className="mt-1 text-xs text-slate-300">{b.description}</p>
                      <p className="mt-1 text-xs font-bold text-emerald-300">
                        +{b.rewardGold} Vàng · +{b.rewardTickets} Vé · +{b.rewardPotions} Thuốc
                      </p>
                    </div>
                  </div>
                  <div className="mt-3 flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onStartSoloBoss(b.id);
                      }}
                      className="poke-btn min-h-[42px] flex-1 rounded-xl border border-orange-300 bg-orange-500 px-3 text-xs font-bold text-slate-950"
                    >
                      Săn Solo
                    </button>
                    {coopConnected && isCoopHost && (
                      <button
                        type="button"
                        onClick={() =>
                          onSendCoopWs({ type: 'coop:start_battle', mode: 'boss', bossId: b.id })
                        }
                        className="poke-btn min-h-[42px] rounded-xl border border-sky-300 bg-sky-400 px-3 text-xs font-bold text-slate-950"
                      >
                        Săn Co-op ({memberCount}P)
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'coop' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-slate-700 bg-slate-900 p-3.5">
                <h3 className="font-display text-sm font-bold text-amber-300">
                  Quy Tắc Chia Slot Pokémon Tổ Đội (1–4 Người)
                </h3>
                <ul className="mt-1.5 grid grid-cols-1 gap-1 text-xs text-slate-300 sm:grid-cols-2">
                  <li>• 1 Người (Chủ phòng): <strong className="text-white">4 con</strong></li>
                  <li>• 2 Người: Chủ phòng <strong className="text-white">2 con</strong> · Bạn <strong className="text-white">2 con</strong></li>
                  <li>• 3 Người: Chủ phòng <strong className="text-white">2 con</strong> · 2 Bạn <strong className="text-white">mỗi người 1 con</strong></li>
                  <li>• 4 Người: Mỗi người <strong className="text-white">1 con</strong></li>
                </ul>
              </div>

              {!coopConnected || !coopRoom ? (
                <div className="flex flex-col gap-3 rounded-xl border border-slate-700 bg-slate-900 p-4 sm:flex-row sm:items-end">
                  <div className="flex-1">
                    <label htmlFor="coop-room-code" className="block text-xs font-semibold text-slate-300">
                      Mã Phòng Co-op (Nhập chung mã với bạn bè)
                    </label>
                    <input
                      id="coop-room-code"
                      value={roomCodeInput}
                      onChange={(e) => setRoomCodeInput(e.target.value.toUpperCase())}
                      placeholder="VD: PKM88"
                      className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-600 bg-slate-950 px-3 font-mono-num text-sm font-bold text-white"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => onJoinCoop(roomCodeInput || 'PKM88')}
                    className="poke-btn min-h-[44px] rounded-xl border-2 border-emerald-200 bg-emerald-500 px-5 font-display text-sm font-bold text-slate-950 whitespace-nowrap"
                  >
                    Tạo / Vào Phòng Co-op
                  </button>
                </div>
              ) : (
                <div className="space-y-3 rounded-xl border border-emerald-500/40 bg-slate-900 p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-xs text-emerald-300">Đang ở phòng</span>
                      <div className="font-mono-num text-lg font-bold text-white">
                        {coopRoom.code} ({coopRoom.members.length}/4 Người)
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={onLeaveCoop}
                      className="min-h-[38px] rounded-lg border border-rose-400/60 bg-rose-950/60 px-3 text-xs font-bold text-rose-200"
                    >
                      Rời Phòng
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {coopRoom.members.map((m, idx) => {
                      const quota = getCoopSlotQuota(coopRoom.members.length, m.isHost, idx);
                      return (
                        <div key={m.playerId} className="flex items-center justify-between rounded-xl border border-slate-700 bg-slate-950 p-2.5">
                          <div className="flex items-center gap-2.5">
                            <PokemonPixelImg speciesId={m.avatarSpecies} size={40} alt={m.name} />
                            <div>
                              <div className="text-xs font-bold text-white">
                                {m.name} {m.isHost ? '(Chủ Phòng)' : ''}
                              </div>
                              <div className="text-[11px] text-amber-300">Được mang: {quota} Pokémon</div>
                            </div>
                          </div>
                          <div className="flex -space-x-1">
                            {m.squad.slice(0, quota).map((pk) => (
                              <PokemonPixelImg key={pk.uid} speciesId={pk.speciesId} size={28} alt={pk.speciesId} />
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {isCoopHost && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => onSendCoopWs({ type: 'coop:start_battle', mode: 'boss', bossId: 'boss_snorlax' })}
                        className="poke-btn min-h-[42px] rounded-xl border border-orange-300 bg-orange-500 px-4 text-xs font-bold text-slate-950"
                      >
                        Đánh Boss Snorlax Co-op
                      </button>
                      <button
                        type="button"
                        onClick={() => onSendCoopWs({ type: 'coop:start_battle', mode: 'stage', stageId: 1 })}
                        className="poke-btn min-h-[42px] rounded-xl border border-emerald-300 bg-emerald-500 px-4 text-xs font-bold text-slate-950"
                      >
                        Đi Ải 1 Co-op
                      </button>
                    </div>
                  )}

                  {/* Quick Chat */}
                  <div className="border-t border-slate-800 pt-2">
                    <div className="max-h-24 space-y-1 overflow-y-auto text-xs text-slate-300">
                      {coopRoom.chat.slice(-6).map((c) => (
                        <div key={c.id}>
                          <strong className={c.isSystem ? 'text-amber-300' : 'text-sky-300'}>{c.sender}:</strong> {c.text}
                        </div>
                      ))}
                    </div>
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!chatText.trim()) return;
                        onSendCoopWs({ type: 'coop:chat', text: chatText });
                        setChatText('');
                      }}
                      className="mt-2 flex gap-2"
                    >
                      <input
                        value={chatText}
                        onChange={(e) => setChatText(e.target.value)}
                        placeholder="Nhắn với đồng đội..."
                        className="min-h-[40px] flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 text-xs text-white"
                      />
                      <button
                        type="submit"
                        className="min-h-[40px] rounded-lg bg-sky-500 px-4 text-xs font-bold text-slate-950"
                      >
                        Gửi
                      </button>
                    </form>
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === 'arena' && (
            <div className="space-y-4">
              <div>
                <h3 className="font-display text-sm font-bold text-white">Thách Đấu Võ Đài (Kiếm Vàng &amp; Vé)</h3>
                <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {[
                    { idx: 0, title: 'Tân Binh Pikachu', reward: '+360 Vàng · +1 Vé' },
                    { idx: 1, title: 'Võ Sư Charizard', reward: '+540 Vàng · +1 Vé' },
                    { idx: 2, title: 'Đại Sư Lucario', reward: '+720 Vàng · +1 Vé' },
                    { idx: 3, title: 'Quán Quân Dragonite', reward: '+900 Vàng · +1 Vé' },
                  ].map((ch) => (
                    <button
                      key={ch.idx}
                      type="button"
                      onClick={() => {
                        onClose();
                        onStartArenaAi(ch.idx);
                      }}
                      className="poke-btn flex min-h-[54px] items-center justify-between rounded-xl border border-purple-400/50 bg-purple-950/35 px-3.5 py-2.5 text-left"
                    >
                      <div>
                        <div className="font-display text-sm font-bold text-white">{ch.title}</div>
                        <div className="text-xs text-amber-300">{ch.reward}</div>
                      </div>
                      <span className="text-xs font-bold text-purple-200">Solo</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Friend 1v1 PvP Arena */}
              <div className="rounded-xl border border-slate-700 bg-slate-900 p-4">
                <h3 className="font-display text-sm font-bold text-sky-300">
                  Solo PvP Với Bạn Bè (Thời Gian Thực)
                </h3>
                {pvpError && <p className="mt-1 text-xs font-semibold text-rose-400">{pvpError}</p>}

                {!pvpState ? (
                  <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                    <input
                      value={pvpCodeInput}
                      onChange={(e) => setPvpCodeInput(e.target.value.toUpperCase())}
                      placeholder="Mã phòng Solo (VD: DUEL88)"
                      className="min-h-[42px] flex-1 rounded-xl border border-slate-600 bg-slate-950 px-3 font-mono-num text-sm font-bold text-white"
                    />
                    <button
                      type="button"
                      onClick={() => connectPvp(pvpCodeInput || 'DUEL88')}
                      className="poke-btn min-h-[42px] rounded-xl border border-purple-300 bg-purple-500 px-5 text-xs font-bold text-white"
                    >
                      Vào Phòng Solo Bạn Bè
                    </button>
                  </div>
                ) : (
                  <div className="mt-3 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-mono-num text-xs font-bold text-amber-300">
                        Phòng {pvpState.code} · {pvpState.players.length}/2 Người
                      </span>
                      <div className="flex gap-2">
                        {pvpState.status === 'lobby' &&
                          pvpState.hostId === save.playerId &&
                          pvpState.players.length === 2 && (
                            <button
                              type="button"
                              onClick={() => pvpWsRef.current?.send(JSON.stringify({ type: 'pvp:start' }))}
                              className="min-h-[36px] rounded-lg bg-emerald-500 px-3 text-xs font-bold text-slate-950"
                            >
                              Bắt Đầu Solo!
                            </button>
                          )}
                        <button
                          type="button"
                          onClick={leavePvp}
                          className="min-h-[36px] rounded-lg bg-slate-800 px-3 text-xs font-bold text-slate-200"
                        >
                          Rời
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      {pvpState.players.map((pl) => {
                        const activeU = pl.team[pl.activeIdx];
                        return (
                          <div key={pl.playerId} className="rounded-xl border border-slate-700 bg-slate-950 p-2.5">
                            <div className="text-xs font-bold text-white">
                              {pl.name} {pvpState.turnSide === pl.side && pvpState.status === 'fighting' ? '· Đang Đánh' : ''}
                            </div>
                            {activeU && (
                              <div className="mt-1 flex items-center gap-2">
                                <PokemonPixelImg speciesId={activeU.speciesId} size={36} alt={activeU.name} />
                                <div className="text-xs text-slate-300">
                                  <div>{activeU.name}</div>
                                  <div className="font-mono-num text-[11px] text-emerald-300">
                                    HP {activeU.hp}/{activeU.maxHp}
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {pvpState.status === 'fighting' && (() => {
                      const me = pvpState.players.find((p) => p.playerId === save.playerId);
                      const myTurn = me && pvpState.turnSide === me.side;
                      const myUnit = me?.team[me.activeIdx];
                      const sp = myUnit ? getSpecies(myUnit.speciesId) : null;
                      return (
                        <div className="space-y-2">
                          <div className="text-xs text-slate-300">{pvpState.logs[pvpState.logs.length - 1]}</div>
                          {myTurn && sp && (
                            <div className="grid grid-cols-3 gap-2">
                              {sp.skills.map((sk) => (
                                <button
                                  key={sk.id}
                                  type="button"
                                  onClick={() =>
                                    pvpWsRef.current?.send(JSON.stringify({ type: 'pvp:cast_skill', skillId: sk.id }))
                                  }
                                  className="min-h-[44px] rounded-xl border border-amber-400/60 bg-slate-800 px-2 py-1.5 text-xs font-bold text-white"
                                >
                                  {sk.name}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })()}

                    {pvpState.status === 'finished' && (
                      <div className="text-center font-display text-base font-bold text-amber-300">
                        {pvpState.logs[pvpState.logs.length - 1]}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
