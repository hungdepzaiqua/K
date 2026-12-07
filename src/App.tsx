import { useCallback, useEffect, useRef, useState } from 'react';
import { pokeAudio } from './poke/audio';
import { getSpecies } from './poke/pokemonData';
import {
  buyShopItem,
  chooseStarterPokemon,
  claimQuestReward,
  createInitialSave,
  evolvePokemon,
  getActivePartyPokemon,
  healPartyAtNurseJoy,
  levelUpPokemon,
  performGachaSummon,
  togglePartyMember,
} from './poke/rules';
import type { CoopRoomState, ItemId, MapBuilding, PlayerSave, WildSpawn } from './poke/types';
import { createInitialWildSpawns } from './poke/worldMap';
import { BattleModal, type SoloBattleConfig } from './components/poke/BattleModal';
import { GachaQuestModal } from './components/poke/GachaQuestModal';
import { NurseHouseModal } from './components/poke/NurseHouseModal';
import { OpenWorldCanvas } from './components/poke/OpenWorldCanvas';
import { PartyPokedexModal } from './components/poke/PartyPokedexModal';
import { ShopModal } from './components/poke/ShopModal';
import { StageBossCoopModal } from './components/poke/StageBossCoopModal';
import { StarterModal } from './components/poke/StarterModal';
import { TitleScreen } from './components/poke/TitleScreen';

const STORAGE_KEY = 'poke_pixel_world_save_v1';

function loadSave(): PlayerSave {
  if (typeof window === 'undefined') return createInitialSave();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PlayerSave>;
      if (parsed && typeof parsed.gold === 'number' && Array.isArray(parsed.collection)) {
        const fresh = createInitialSave();
        return {
          ...fresh,
          ...parsed,
          bag: { ...fresh.bag, ...(parsed.bag ?? {}) },
          stats: { ...fresh.stats, ...(parsed.stats ?? {}) },
        };
      }
    }
  } catch {
    // ignore corrupt save
  }
  return createInitialSave();
}

export default function App() {
  const [save, setSave] = useState<PlayerSave>(() => loadSave());
  const [autostart] = useState(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('autostart') === '1';
  });

  const [screen, setScreen] = useState<'title' | 'playing'>(() =>
    autostart ? 'playing' : 'title'
  );
  const [muted, setMuted] = useState(false);
  const [paused, setPaused] = useState(false);

  const [wildSpawns] = useState<WildSpawn[]>(() => createInitialWildSpawns());
  const [activeBattle, setActiveBattle] = useState<SoloBattleConfig | null>(null);
  const [activeModal, setActiveModal] = useState<
    null | 'nurse' | 'shop' | 'gacha' | 'party' | 'stages' | 'bosses' | 'coop' | 'arena'
  >(null);

  // Real-time WebSocket Co-op state (1-4 players)
  const coopWsRef = useRef<WebSocket | null>(null);
  const [coopRoom, setCoopRoom] = useState<CoopRoomState | null>(null);
  const [coopConnected, setCoopConnected] = useState(false);

  // Handle ?autostart=1 starter auto-pick so automated checks land straight in playable open world
  useEffect(() => {
    if (autostart && !save.starterChosen) {
      setSave((prev) => chooseStarterPokemon(prev, 'pikachu'));
    }
  }, [autostart, save.starterChosen]);

  // Persist save
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
    } catch {
      // ignore
    }
  }, [save]);

  // Mirror state machine to document.body.dataset.state
  useEffect(() => {
    if (screen === 'title') {
      document.body.dataset.state = 'title';
    } else if (paused) {
      document.body.dataset.state = 'paused';
    } else {
      document.body.dataset.state = 'playing';
    }
  }, [screen, paused]);

  // Esc / P pause shortcut
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (screen !== 'playing') return;
      if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
        if (activeModal || activeBattle) return;
        setPaused((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [screen, activeModal, activeBattle]);

  useEffect(() => {
    return () => {
      coopWsRef.current?.close();
    };
  }, []);

  const joinCoopRoom = useCallback(
    (code: string) => {
      coopWsRef.current?.close();
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${proto}//${window.location.host}/ws/poke-coop`);
      coopWsRef.current = ws;
      const party = getActivePartyPokemon(save);
      ws.onopen = () => {
        setCoopConnected(true);
        ws.send(
          JSON.stringify({
            type: 'coop:join',
            code,
            playerId: save.playerId,
            name: save.playerName,
            avatarSpecies: party[0]?.speciesId ?? 'pikachu',
            squad: party,
          })
        );
      };
      ws.onmessage = (ev) => {
        try {
          const data = JSON.parse(ev.data) as { type: string; state?: CoopRoomState };
          if (data.type === 'coop:state' && data.state) {
            setCoopRoom(data.state);
          }
        } catch {
          // ignore
        }
      };
      ws.onclose = () => {
        setCoopConnected(false);
        setCoopRoom(null);
      };
    },
    [save]
  );

  const leaveCoopRoom = useCallback(() => {
    coopWsRef.current?.send(JSON.stringify({ type: 'coop:leave' }));
    coopWsRef.current?.close();
    coopWsRef.current = null;
    setCoopConnected(false);
    setCoopRoom(null);
  }, []);

  const sendCoopWs = useCallback((payload: Record<string, unknown>) => {
    if (coopWsRef.current?.readyState === WebSocket.OPEN) {
      coopWsRef.current.send(JSON.stringify(payload));
    }
  }, []);

  // Sync updated party to co-op room if connected
  useEffect(() => {
    if (coopConnected) {
      const party = getActivePartyPokemon(save);
      sendCoopWs({
        type: 'coop:update_squad',
        squad: party,
        avatarSpecies: party[0]?.speciesId ?? 'pikachu',
      });
    }
  }, [coopConnected, save.collection, save.partyUids, sendCoopWs, save]);

  const handleEnterBuilding = useCallback((id: MapBuilding['id']) => {
    pokeAudio.unlock();
    pokeAudio.play('click');
    if (id === 'nurse_house') setActiveModal('nurse');
    else if (id === 'shop') setActiveModal('shop');
    else if (id === 'gacha_shrine') setActiveModal('gacha');
    else if (id === 'stage_gate') setActiveModal('stages');
    else if (id === 'boss_lair') setActiveModal('bosses');
    else if (id === 'arena') setActiveModal('arena');
  }, []);

  const handleEngageWild = useCallback((spawn: WildSpawn) => {
    pokeAudio.unlock();
    pokeAudio.play('click');
    setActiveBattle({ kind: 'wild', spawn });
  }, []);

  const toggleMute = () => {
    pokeAudio.unlock();
    setMuted((prev) => {
      const next = !prev;
      pokeAudio.setMuted(next);
      return next;
    });
  };

  if (screen === 'title') {
    return (
      <TitleScreen
        hasSave={save.starterChosen}
        onStart={() => {
          pokeAudio.unlock();
          pokeAudio.play('click');
          setScreen('playing');
        }}
        onResetSave={() => {
          const fresh = createInitialSave();
          setSave(fresh);
          setScreen('playing');
        }}
        muted={muted}
        onToggleMute={toggleMute}
      />
    );
  }

  if (!save.starterChosen) {
    return (
      <div className="relative h-full w-full overflow-hidden bg-[#0d1321] text-slate-50">
        <StarterModal
          onSelectStarter={(starterId) => {
            pokeAudio.unlock();
            pokeAudio.play('catch_win');
            setSave((prev) => chooseStarterPokemon(prev, starterId));
          }}
        />
      </div>
    );
  }

  const party = getActivePartyPokemon(save);
  const leadPokemon = party[0];
  const leadSpecies = leadPokemon ? getSpecies(leadPokemon.speciesId) : getSpecies('pikachu');

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#0d1321] text-slate-50">
      {/* Open-World Pixel Canvas */}
      <OpenWorldCanvas
        playerName={save.playerName}
        leadSpeciesId={leadSpecies.id}
        wildSpawns={wildSpawns}
        coopMembers={coopRoom?.members ?? []}
        localPlayerId={save.playerId}
        paused={paused || Boolean(activeModal) || Boolean(activeBattle)}
        onMoveBroadcast={(x, y, dir) => {
          if (coopConnected) sendCoopWs({ type: 'coop:move', x, y, dir });
        }}
        onEngageWild={handleEngageWild}
        onEnterBuilding={handleEnterBuilding}
      />

      {/* Compact Top Perimeter HUD (Pointer-Events-None wrapper, Auto on buttons) */}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-30 flex items-start justify-between gap-2 p-3">
        <div className="pointer-events-auto flex flex-wrap items-center gap-3 rounded-xl border-2 border-slate-700 bg-[#0d1321]/92 px-3 py-2 shadow-lg">
          <div>
            <div className="font-display text-sm font-bold text-white">{leadSpecies.name}</div>
            <div className="font-mono-num text-[11px] text-emerald-300">
              HP {leadPokemon?.hp ?? 0}/{leadPokemon?.maxHp ?? 0} · Lv.{leadPokemon?.level ?? 1}
            </div>
          </div>
          <div className="hidden h-6 w-px bg-slate-700 sm:block" />
          <div className="font-mono-num text-xs font-bold text-amber-300">
            {save.gold} Vàng · {save.tickets} Vé
          </div>
          {coopRoom && (
            <>
              <div className="hidden h-6 w-px bg-slate-700 sm:block" />
              <div className="font-mono-num text-xs font-bold text-sky-300">
                Co-op {coopRoom.code} ({coopRoom.members.length}/4)
              </div>
            </>
          )}
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={toggleMute}
            aria-label={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
            className="poke-btn min-h-[42px] rounded-xl border-2 border-slate-600 bg-[#0d1321]/92 px-3 text-xs font-bold text-slate-200"
          >
            {muted ? 'Âm: Tắt' : 'Âm: Bật'}
          </button>
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            aria-label="Tạm dừng"
            className="poke-btn min-h-[42px] rounded-xl border-2 border-slate-600 bg-[#0d1321]/92 px-3 text-xs font-bold text-slate-200"
          >
            Menu
          </button>
        </div>
      </div>

      {/* Bottom Mobile-First Quick Action Dock (Thumb Ergonomic Bar) */}
      <nav
        aria-label="Thanh chức năng nhanh"
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 gap-1 border-t-2 border-slate-700 bg-[#0d1321]/95 px-2 py-1.5 sm:mx-auto sm:bottom-3 sm:max-w-xl sm:rounded-2xl sm:border-2"
      >
        <button
          type="button"
          onClick={() => setActiveModal('party')}
          className="min-h-[46px] rounded-xl bg-slate-800/90 px-1 text-[11px] font-bold text-emerald-300"
        >
          Đội Hình
        </button>
        <button
          type="button"
          onClick={() => setActiveModal('nurse')}
          className="min-h-[46px] rounded-xl bg-slate-800/90 px-1 text-[11px] font-bold text-rose-300"
        >
          Y Tá Joy
        </button>
        <button
          type="button"
          onClick={() => setActiveModal('shop')}
          className="min-h-[46px] rounded-xl bg-slate-800/90 px-1 text-[11px] font-bold text-sky-300"
        >
          Shop
        </button>
        <button
          type="button"
          onClick={() => setActiveModal('gacha')}
          className="min-h-[46px] rounded-xl bg-slate-800/90 px-1 text-[11px] font-bold text-amber-300"
        >
          Gacha/NV
        </button>
        <button
          type="button"
          onClick={() => setActiveModal('coop')}
          className="min-h-[46px] rounded-xl bg-slate-800/90 px-1 text-[11px] font-bold text-purple-300"
        >
          Ải/Co-op
        </button>
      </nav>

      {/* Modals */}
      {activeBattle && (
        <BattleModal
          config={activeBattle}
          save={save}
          onUpdateSave={(updater) => setSave((prev) => updater(prev))}
          onClose={() => setActiveBattle(null)}
          onGoNurseHouse={() => setActiveModal('nurse')}
        />
      )}

      {activeModal === 'nurse' && (
        <NurseHouseModal
          save={save}
          onHealAll={() => setSave((prev) => healPartyAtNurseJoy(prev))}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'shop' && (
        <ShopModal
          save={save}
          onBuyItem={(itemId, qty) => {
            let outcome = { ok: false, message: '' };
            setSave((prev) => {
              const r = buyShopItem(prev, itemId, qty);
              outcome = { ok: r.ok, message: r.message };
              return r.nextSave;
            });
            return outcome;
          }}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'gacha' && (
        <GachaQuestModal
          save={save}
          onSummon={(count) => {
            let res: ReturnType<typeof performGachaSummon> | null = null;
            setSave((prev) => {
              res = performGachaSummon(prev, count);
              return res.nextSave;
            });
            return res ?? { ok: false, pulls: [], message: 'Lỗi triệu hồi' };
          }}
          onClaimQuest={(qid) => {
            let res: ReturnType<typeof claimQuestReward> | null = null;
            setSave((prev) => {
              res = claimQuestReward(prev, qid);
              return res.nextSave;
            });
            return res ?? { ok: false, message: 'Lỗi nhận thưởng' };
          }}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'party' && (
        <PartyPokedexModal
          save={save}
          onToggleParty={(uid) => setSave((prev) => togglePartyMember(prev, uid))}
          onLevelUp={(uid, useCandy) => {
            let res = { ok: false, message: '' };
            setSave((prev) => {
              const r = levelUpPokemon(prev, uid, useCandy);
              res = { ok: r.ok, message: r.message };
              return r.nextSave;
            });
            return res;
          }}
          onEvolve={(uid) => {
            let res = { ok: false, message: '' };
            setSave((prev) => {
              const r = evolvePokemon(prev, uid);
              res = { ok: r.ok, message: r.message };
              return r.nextSave;
            });
            return res;
          }}
          onClose={() => setActiveModal(null)}
        />
      )}

      {(activeModal === 'stages' ||
        activeModal === 'bosses' ||
        activeModal === 'coop' ||
        activeModal === 'arena') && (
        <StageBossCoopModal
          initialTab={activeModal}
          save={save}
          coopRoom={coopRoom}
          coopConnected={coopConnected}
          onJoinCoop={joinCoopRoom}
          onLeaveCoop={leaveCoopRoom}
          onSendCoopWs={sendCoopWs}
          onStartSoloStage={(stageId) => setActiveBattle({ kind: 'stage', stageId })}
          onStartSoloBoss={(bossId) => setActiveBattle({ kind: 'boss', bossId })}
          onStartArenaAi={(challengerIdx) => setActiveBattle({ kind: 'arena_ai', challengerIdx })}
          onClaimCoopVictory={(gold, tickets, isBoss) =>
            setSave((prev) => ({
              ...prev,
              gold: prev.gold + gold,
              tickets: prev.tickets + tickets,
              stats: {
                ...prev.stats,
                bossKills: prev.stats.bossKills + (isBoss ? 1 : 0),
                stagesCleared: prev.stats.stagesCleared + (isBoss ? 0 : 1),
              },
            }))
          }
          onConsumeSaveItem={(itemId: ItemId) =>
            setSave((prev) => ({
              ...prev,
              bag: { ...prev.bag, [itemId]: Math.max(0, (prev.bag[itemId] ?? 0) - 1) },
            }))
          }
          onClose={() => setActiveModal(null)}
        />
      )}

      {/* Pause Modal */}
      {paused && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#080c17]/88 p-4">
          <div className="poke-panel w-full max-w-sm rounded-2xl p-5 text-center">
            <h2 className="font-display text-2xl font-bold text-amber-300">Tạm Dừng</h2>
            <p className="mt-1 text-xs text-slate-300">
              Tiến trình đã được lưu tự động trên thiết bị của bạn.
            </p>
            <div className="mt-5 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => setPaused(false)}
                className="poke-btn min-h-[46px] rounded-xl border-2 border-emerald-200 bg-emerald-500 font-display text-sm font-bold text-slate-950"
              >
                Tiếp Tục Chơi
              </button>
              <button
                type="button"
                onClick={() => {
                  setPaused(false);
                  setScreen('title');
                }}
                className="poke-btn min-h-[46px] rounded-xl border border-slate-600 bg-slate-800 font-display text-sm font-bold text-slate-200"
              >
                Về Màn Hình Chính
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
