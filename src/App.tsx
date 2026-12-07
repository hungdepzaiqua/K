import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { pokeAudio } from './poke/audio';
import { WORLD_ZONES, getSpecies } from './poke/pokemonData';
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
import type {
  CoopRoomState,
  ItemId,
  MapBuilding,
  PlayerSave,
  RareSpawnAlert,
  TreasureChestSpawn,
  WildSpawn,
  ZoneDef,
} from './poke/types';
import {
  buildRareSpawnAlert,
  createInitialWildSpawns,
  generateRandomWildSpawn,
  generateTreasureChest,
  isRareBroadcastCandidate,
  pruneExpiredWildSpawns,
} from './poke/worldMap';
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

  const [localWildSpawns, setLocalWildSpawns] = useState<WildSpawn[]>(() => createInitialWildSpawns());
  const [localChests, setLocalChests] = useState<TreasureChestSpawn[]>(() => [
    generateTreasureChest(Date.now(), 1),
    generateTreasureChest(Date.now(), 2),
  ]);
  const [localRareAlerts, setLocalRareAlerts] = useState<RareSpawnAlert[]>(() => {
    const now = Date.now();
    return createInitialWildSpawns(now)
      .filter((w) => isRareBroadcastCandidate(w))
      .map((w) => buildRareSpawnAlert(w, now))
      .slice(0, 3);
  });

  const [currentZone, setCurrentZone] = useState<ZoneDef>(WORLD_ZONES.town);
  const [compassTarget, setCompassTarget] = useState<{
    x: number;
    y: number;
    label: string;
    autoWalkSeq?: number;
  } | null>(null);
  const [localEmote, setLocalEmote] = useState<{ text: string; ts: number } | null>(null);
  const [worldToast, setWorldToast] = useState<string>('');

  const [activeBattle, setActiveBattle] = useState<SoloBattleConfig | null>(null);
  const [activeModal, setActiveModal] = useState<
    null | 'nurse' | 'shop' | 'gacha' | 'party' | 'stages' | 'bosses' | 'coop' | 'arena'
  >(null);

  // Real-time WebSocket Shared World & Co-op state
  const coopWsRef = useRef<WebSocket | null>(null);
  const [coopRoom, setCoopRoom] = useState<CoopRoomState | null>(null);
  const [coopConnected, setCoopConnected] = useState(false);
  const seenAlertIdsRef = useRef<Set<string>>(new Set());
  const localSeqRef = useRef(200);
  const walkSeqRef = useRef(0);

  // Sync BGM mood with game state
  useEffect(() => {
    if (screen === 'title') {
      pokeAudio.setBgmMood('title');
    } else if (activeBattle || coopRoom?.status === 'battle') {
      pokeAudio.setBgmMood('battle');
    } else if (activeModal === 'nurse') {
      pokeAudio.setBgmMood('nurse');
    } else {
      pokeAudio.setBgmMood('explore');
    }
  }, [screen, activeBattle, activeModal, coopRoom?.status]);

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

  // Auto-join Shared Global Open World when entering gameplay
  const autoJoinedRef = useRef(false);
  useEffect(() => {
    if (screen === 'playing' && save.starterChosen && !autoJoinedRef.current) {
      autoJoinedRef.current = true;
      joinCoopRoom('GLOBAL');
    }
  }, [screen, save.starterChosen, joinCoopRoom]);

  const leaveCoopRoom = useCallback(() => {
    coopWsRef.current?.send(JSON.stringify({ type: 'coop:leave' }));
    coopWsRef.current?.close();
    coopWsRef.current = null;
    setCoopConnected(false);
    setCoopRoom(null);
    // Rejoin GLOBAL shared map after leaving custom Co-op room
    setTimeout(() => joinCoopRoom('GLOBAL'), 250);
  }, [joinCoopRoom]);

  const sendCoopWs = useCallback((payload: Record<string, unknown>) => {
    if (coopWsRef.current?.readyState === WebSocket.OPEN) {
      coopWsRef.current.send(JSON.stringify(payload));
    }
  }, []);

  // Sync updated party to shared world / co-op room if connected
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

  // Offline/solo fallback dynamic spawner + auto-despawn loop when WS not connected
  useEffect(() => {
    if (screen !== 'playing' || !save.starterChosen || coopConnected) return;
    const timer = window.setInterval(() => {
      const now = Date.now();
      setLocalWildSpawns((prev) => {
        const pruned = pruneExpiredWildSpawns(prev, now);
        if (pruned.length < 16) {
          const rareCount = pruned.filter((w) => isRareBroadcastCandidate(w)).length;
          const nextSpawn = generateRandomWildSpawn(now, ++localSeqRef.current, {
            forceRare: rareCount < 2 && Math.random() < 0.35,
          });
          if (isRareBroadcastCandidate(nextSpawn)) {
            const alert = buildRareSpawnAlert(nextSpawn, now);
            setLocalRareAlerts((prevA) => [...prevA.filter((a) => a.expiresAt > now), alert].slice(-4));
          }
          return [...pruned, nextSpawn];
        }
        return pruned;
      });

      setLocalChests((prev) => {
        const pruned = prev.filter((c) => c.expiresAt > now);
        if (pruned.length < 4 && Math.random() < 0.5) {
          return [...pruned, generateTreasureChest(now, ++localSeqRef.current)];
        }
        return pruned;
      });
    }, 6500);
    return () => window.clearInterval(timer);
  }, [screen, save.starterChosen, coopConnected]);

  const activeWildSpawns = useMemo(
    () => (coopRoom?.wildSpawns && coopRoom.wildSpawns.length > 0 ? coopRoom.wildSpawns : localWildSpawns),
    [coopRoom?.wildSpawns, localWildSpawns]
  );

  const activeChests = useMemo(
    () => (coopRoom?.chests ? coopRoom.chests : localChests),
    [coopRoom?.chests, localChests]
  );

  const activeRareAlerts = useMemo(() => {
    const raw = coopRoom?.rareAlerts ?? localRareAlerts;
    const now = Date.now();
    return raw.filter((a) => a.expiresAt > now);
  }, [coopRoom?.rareAlerts, localRareAlerts]);

  const latestRareAlert = activeRareAlerts[activeRareAlerts.length - 1] ?? null;

  // Play herald chime when a brand new rare alert appears
  useEffect(() => {
    if (latestRareAlert && !seenAlertIdsRef.current.has(latestRareAlert.id)) {
      seenAlertIdsRef.current.add(latestRareAlert.id);
      if (seenAlertIdsRef.current.size > 1 && screen === 'playing') {
        pokeAudio.play('alert_rare');
      }
    }
  }, [latestRareAlert, screen]);

  const showToast = useCallback((text: string) => {
    setWorldToast(text);
    window.setTimeout(() => {
      setWorldToast((curr) => (curr === text ? '' : curr));
    }, 3200);
  }, []);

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

  const handleCollectChest = useCallback(
    (chest: TreasureChestSpawn) => {
      pokeAudio.unlock();
      pokeAudio.play('treasure');
      setLocalChests((prev) => prev.filter((c) => c.uid !== chest.uid));
      if (coopConnected) sendCoopWs({ type: 'coop:claim_chest', chestUid: chest.uid });

      if (chest.kind === 'ticket') {
        setSave((prev) => ({ ...prev, tickets: prev.tickets + 1, gold: prev.gold + 120 }));
        showToast(`Mở Rương tại ${chest.zoneName}: +1 Vé Gacha & +120 Vàng!`);
      } else if (chest.kind === 'supply') {
        setSave((prev) => ({
          ...prev,
          bag: {
            ...prev.bag,
            greatball: (prev.bag.greatball ?? 0) + 2,
            potion: (prev.bag.potion ?? 0) + 1,
          },
        }));
        showToast(`Mở Rương tại ${chest.zoneName}: +2 Great Ball & +1 Thuốc Hồi Máu!`);
      } else {
        const gold = 220 + Math.floor(Math.random() * 140);
        setSave((prev) => ({ ...prev, gold: prev.gold + gold }));
        showToast(`Mở Rương tại ${chest.zoneName}: +${gold} Vàng!`);
      }
    },
    [coopConnected, sendCoopWs, showToast]
  );

  const handleSendEmote = useCallback(
    (text: string) => {
      pokeAudio.unlock();
      pokeAudio.play('emote');
      setLocalEmote({ text, ts: Date.now() });
      if (coopConnected) sendCoopWs({ type: 'coop:emote', text });
    },
    [coopConnected, sendCoopWs]
  );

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
        leadIsShiny={Boolean(leadPokemon?.isShiny)}
        wildSpawns={activeWildSpawns}
        chests={activeChests}
        coopMembers={coopRoom?.members ?? []}
        localPlayerId={save.playerId}
        localEmote={localEmote}
        compassTarget={compassTarget}
        paused={paused || Boolean(activeModal) || Boolean(activeBattle)}
        onMoveBroadcast={(x, y, dir) => {
          if (coopConnected) sendCoopWs({ type: 'coop:move', x, y, dir });
        }}
        onZoneChange={(zone) => setCurrentZone(zone)}
        onEngageWild={handleEngageWild}
        onCollectChest={handleCollectChest}
        onEnterBuilding={handleEnterBuilding}
      />

      {/* Compact Top Perimeter HUD */}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-30 flex flex-col gap-2 p-2.5 sm:p-3">
        <div className="flex items-start justify-between gap-2">
          <div className="pointer-events-auto flex flex-wrap items-center gap-2.5 rounded-xl border-2 border-slate-700 bg-[#0d1321]/92 px-3 py-2 shadow-lg">
            <div>
              <div className="font-display text-sm font-bold text-white">
                {leadPokemon?.isShiny ? '★ ' : ''}{leadSpecies.name}
              </div>
              <div className="font-mono-num text-[11px] text-emerald-300">
                HP {leadPokemon?.hp ?? 0}/{leadPokemon?.maxHp ?? 0} · Lv.{leadPokemon?.level ?? 1}
              </div>
            </div>
            <div className="hidden h-6 w-px bg-slate-700 sm:block" />
            <div className="font-mono-num text-xs font-bold text-amber-300">
              {save.gold} Vàng · {save.tickets} Vé
            </div>
            <div className="hidden h-6 w-px bg-slate-700 sm:block" />
            <div data-testid="zone-banner" className="text-xs font-bold" style={{ color: currentZone.accent }}>
              {currentZone.name}
            </div>
            {coopRoom && (
              <>
                <div className="hidden h-6 w-px bg-slate-700 sm:block" />
                <div className="font-mono-num text-xs font-bold text-sky-300">
                  {coopRoom.code === 'GLOBAL' ? `Chung (${coopRoom.members.length}P)` : `Co-op ${coopRoom.code} (${coopRoom.members.length}/4)`}
                </div>
              </>
            )}
          </div>

          <div className="pointer-events-auto flex items-center gap-1.5">
            <button
              type="button"
              onClick={toggleMute}
              aria-label={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
              className="poke-btn min-h-[42px] rounded-xl border-2 border-slate-600 bg-[#0d1321]/92 px-3 text-xs font-bold text-slate-200 whitespace-nowrap"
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

        {/* Global Rare Pokémon Alert Broadcast Banner */}
        {latestRareAlert && (
          <div
            data-testid="rare-alert-banner"
            className="pointer-events-auto flex max-w-[calc(100%-96px)] items-center justify-between gap-2 rounded-xl border border-amber-400/80 bg-[#1a1205]/92 px-2.5 py-1.5 shadow-lg sm:max-w-md sm:px-3"
          >
            <div className="min-w-0 text-xs">
              <span className="font-bold text-amber-300">★ HIẾM: {latestRareAlert.speciesName}</span>{' '}
              <span className="text-slate-200">
                tại <strong className="text-white">{latestRareAlert.zoneName}</strong> ({latestRareAlert.directionHint})
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                walkSeqRef.current += 1;
                setCompassTarget({
                  x: latestRareAlert.x,
                  y: latestRareAlert.y,
                  label: latestRareAlert.speciesName,
                  autoWalkSeq: walkSeqRef.current,
                });
                showToast(`Đang dẫn đường tới ${latestRareAlert.speciesName} ở ${latestRareAlert.zoneName}!`);
              }}
              className="shrink-0 rounded-lg bg-amber-400 px-2.5 py-1 text-[11px] font-extrabold text-slate-950 whitespace-nowrap"
            >
              Định Vị
            </button>
          </div>
        )}

        {worldToast && (
          <div className="pointer-events-none self-start rounded-xl border border-emerald-400/70 bg-emerald-950/90 px-3 py-1.5 text-xs font-bold text-emerald-200 shadow-lg">
            {worldToast}
          </div>
        )}
      </div>

      {/* Quick Emote Strip (Shared World Map Fun) */}
      <div className="fixed bottom-20 right-3 z-20 flex gap-1 rounded-xl border border-slate-700/80 bg-[#0d1321]/85 p-1 sm:bottom-20 sm:right-6">
        {['👋', '⚡', '🔥', '❤️', '🆘'].map((em) => (
          <button
            key={em}
            type="button"
            onClick={() => handleSendEmote(em)}
            aria-label={`Biểu cảm ${em}`}
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-800/80 text-sm hover:bg-slate-700"
          >
            {em}
          </button>
        ))}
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
          onWildResolved={(spawnUid) => {
            setLocalWildSpawns((prev) => prev.filter((s) => s.uid !== spawnUid));
            setLocalRareAlerts((prev) => prev.filter((a) => a.spawnUid !== spawnUid));
            if (compassTarget) setCompassTarget(null);
            if (coopConnected) sendCoopWs({ type: 'coop:claim_spawn', spawnUid });
          }}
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
            const r = buyShopItem(save, itemId, qty);
            if (r.ok) setSave(r.nextSave);
            return { ok: r.ok, message: r.message };
          }}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'gacha' && (
        <GachaQuestModal
          save={save}
          onSummon={(count) => {
            const res = performGachaSummon(save, count);
            if (res.ok) setSave(res.nextSave);
            return res;
          }}
          onClaimQuest={(qid) => {
            const res = claimQuestReward(save, qid);
            if (res.ok) setSave(res.nextSave);
            return res;
          }}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'party' && (
        <PartyPokedexModal
          save={save}
          onToggleParty={(uid) => setSave((prev) => togglePartyMember(prev, uid))}
          onLevelUp={(uid, useCandy) => {
            const r = levelUpPokemon(save, uid, useCandy);
            if (r.ok) setSave(r.nextSave);
            return { ok: r.ok, message: r.message };
          }}
          onEvolve={(uid) => {
            const r = evolvePokemon(save, uid);
            if (r.ok) setSave(r.nextSave);
            return { ok: r.ok, message: r.message };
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
              Khu vực hiện tại: <strong className="text-white">{currentZone.name}</strong> · Tiến trình tự động lưu.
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
