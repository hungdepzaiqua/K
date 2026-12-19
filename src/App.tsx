import { useCallback, useEffect, useRef, useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import {
  loadAllTycoonAssets,
  type CropKind,
  type DishSpriteId,
  type TycoonAssets,
} from './game/assets/assetLoader';
import { soundEngine, type SfxId } from './game/audio/soundEngine';
import type { RecipeDef, UpgradeId } from './game/tycoonData';
import { renderTycoonFrame, FxParticlePool, type FxParticle } from './game/tycoonRenderer';
import {
  STATIONS,
  advanceToNextDay,
  buyShopItem,
  collectProducerStation,
  createInitialGameState,
  deliverSurplusCrop,
  detectContextAction,
  evaluateSkyAndLighting,
  getActiveOrderTickets,
  performPlotAction,
  pickupDirtyPlates,
  serveCustomerAtTable,
  startCookingDish,
  stepPlayerMovement,
  stepTycoonSimulation,
  washCarriedPlates,
  type ContextAction,
  type GameEvent,
  type TycoonGameState,
} from './game/tycoonRules';
import {
  applySavedTycoon,
  loadSavedTycoon,
  saveTycoonProgress,
} from './game/tycoonStorage';
import { CookingModal } from './game/ui/CookingModal';
import { DaySummaryModal } from './game/ui/DaySummaryModal';
import { SeedPickerModal } from './game/ui/SeedPickerModal';
import { SettingsModal } from './game/ui/SettingsModal';
import { ShopModal } from './game/ui/ShopModal';
import { TitleScreen } from './game/ui/TitleScreen';
import { TycoonHud } from './game/ui/TycoonHud';

type ScreenMode = 'title' | 'playing';
type ActiveModal = 'none' | 'cook' | 'seed' | 'shop' | 'settings';

export function App() {
  const [assets, setAssets] = useState<TycoonAssets | null>(null);
  const [loadProgress, setLoadProgress] = useState({ loaded: 0, total: 15 });
  const [loadError, setLoadError] = useState<string | null>(null);

  const [screen, setScreen] = useState<ScreenMode>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') return 'playing';
    }
    return 'title';
  });
  const [modal, setModal] = useState<ActiveModal>('none');
  const [seedPlotId, setSeedPlotId] = useState<string | null>(null);
  const [hasSave, setHasSave] = useState(() => Boolean(loadSavedTycoon()));
  const [muted, setMuted] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [, setHudRevision] = useState(0);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const viewSizeRef = useRef({ width: 960, height: 640 });

  const assetsRef = useRef<TycoonAssets | null>(null);
  const stateRef = useRef<TycoonGameState>(createInitialGameState());
  const cameraRef = useRef({ x: stateRef.current.player.x, y: stateRef.current.player.y });
  const fxPoolRef = useRef<FxParticlePool>(new FxParticlePool(96));
  const clockRef = useRef(0);

  const screenRef = useRef<ScreenMode>(screen);
  const modalRef = useRef<ActiveModal>(modal);
  const toastTimerRef = useRef<number | null>(null);
  const keysHeldRef = useRef<Set<string>>(new Set());
  const touchHeldRef = useRef({ joyX: 0, joyY: 0, sprint: false });

  const syncHud = useCallback(() => {
    setHudRevision((v) => v + 1);
  }, []);

  const showToast = useCallback((msg: string) => {
    if (!msg) return;
    setToastMsg(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMsg(null);
    }, 2400);
  }, []);

  const dispatchEvents = useCallback(
    (events: GameEvent[]) => {
      const st = stateRef.current;
      for (const ev of events) {
        if (ev.type === 'sfx') {
          soundEngine.playSfx(ev.id as SfxId);
        } else if (ev.type === 'fx') {
          fxPoolRef.current.spawnBurst(
            ev.id as FxParticle['kind'],
            ev.x ?? st.player.x,
            ev.y ?? st.player.y,
            6
          );
        } else if (ev.type === 'toast' && ev.text) {
          showToast(ev.text);
        }
      }
    },
    [showToast]
  );

  // Đồng bộ trạng thái DOM cho accessibility & kiểm thử tự động
  const state = stateRef.current;
  useEffect(() => {
    screenRef.current = screen;
    modalRef.current = modal;

    if (screen === 'title') {
      document.body.dataset.state = 'title';
    } else if (stateRef.current.dayEnded) {
      document.body.dataset.state = 'gameover';
    } else if (modal === 'settings') {
      document.body.dataset.state = 'paused';
    } else {
      document.body.dataset.state = 'playing';
    }
  }, [screen, modal, state.dayEnded]);

  useEffect(() => {
    const sky = evaluateSkyAndLighting(state.timeMinutes, state.weather);
    document.body.dataset.phase = sky.phase;
    document.body.dataset.weather = state.weather;
    document.body.dataset.day = String(state.day);
  }, [state.timeMinutes, state.weather, state.day]);

  // Nạp và tách nền toàn bộ sprite sheets
  useEffect(() => {
    let cancelled = false;
    loadAllTycoonAssets((loaded, total) => {
      if (!cancelled) setLoadProgress({ loaded, total });
    })
      .then((loadedAssets) => {
        if (cancelled) return;
        assetsRef.current = loadedAssets;
        setAssets(loadedAssets);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setLoadError(err instanceof Error ? err.message : 'Lỗi tải tài nguyên game');
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Tự động co giãn Canvas theo khung nhìn thực tế (Portrait Mobile & Desktop)
  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const updateSize = () => {
      const rect = container.getBoundingClientRect();
      const w = Math.max(320, Math.round(rect.width));
      const h = Math.max(320, Math.round(rect.height));
      viewSizeRef.current = { width: w, height: h };
      if (canvas.width !== w) canvas.width = w;
      if (canvas.height !== h) canvas.height = h;
    };

    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(container);
    return () => ro.disconnect();
  }, []);

  // Nhạc nền và âm thanh môi trường theo màn hình
  useEffect(() => {
    if (screen === 'playing') {
      soundEngine.startBgm();
      soundEngine.setRainAmbience(stateRef.current.weather === 'rain');
    } else {
      soundEngine.stopBgm();
    }
  }, [screen]);

  useEffect(() => {
    return () => {
      soundEngine.stopBgm();
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const persistNow = useCallback(() => {
    const ok = saveTycoonProgress(stateRef.current);
    if (ok) setHasSave(true);
    return ok;
  }, []);

  const startFreshGame = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playSfx('ui_click');
    soundEngine.startBgm();

    const fresh = createInitialGameState();
    stateRef.current = fresh;
    cameraRef.current = { x: fresh.player.x, y: fresh.player.y };
    keysHeldRef.current.clear();
    touchHeldRef.current = { joyX: 0, joyY: 0, sprint: false };
    soundEngine.setRainAmbience(false);

    setSeedPlotId(null);
    setModal('none');
    setToastMsg(null);
    setScreen('playing');
    syncHud();

    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    canvasRef.current?.focus();
  }, [syncHud]);

  const handleContinueGame = useCallback(() => {
    const saved = loadSavedTycoon();
    if (!saved) {
      startFreshGame();
      return;
    }

    soundEngine.unlock();
    soundEngine.playSfx('ui_click');
    soundEngine.startBgm();

    const loaded = createInitialGameState();
    applySavedTycoon(loaded, saved);
    stateRef.current = loaded;
    cameraRef.current = { x: loaded.player.x, y: loaded.player.y };
    keysHeldRef.current.clear();
    touchHeldRef.current = { joyX: 0, joyY: 0, sprint: false };
    soundEngine.setRainAmbience(loaded.weather === 'rain');

    setSeedPlotId(null);
    setModal('none');
    setToastMsg(null);
    setScreen('playing');
    syncHud();

    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    canvasRef.current?.focus();
  }, [startFreshGame, syncHud]);

  const handleToggleAudio = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playSfx('ui_click');
    setMuted((prev) => {
      const next = !prev;
      soundEngine.setMuted(next);
      return next;
    });
  }, []);

  const handleToggleWeather = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playSfx('ui_click');
    const st = stateRef.current;
    st.weather = st.weather === 'sunny' ? 'rain' : 'sunny';
    st.weatherTimer = st.weather === 'rain' ? 24 : 40;
    soundEngine.setRainAmbience(st.weather === 'rain' && screenRef.current === 'playing');
    showToast(
      st.weather === 'rain'
        ? 'Thời tiết: Mưa phùn nhẹ (tự động tưới cây)!'
        : 'Thời tiết: Trời nắng ấm áp!'
    );
    syncHud();
  }, [showToast, syncHud]);

  const handlePrimaryAction = useCallback(() => {
    if (screenRef.current !== 'playing') return;
    const st = stateRef.current;
    if (st.dayEnded || modalRef.current !== 'none') return;

    const action = detectContextAction(st);
    if (!action) return;

    soundEngine.unlock();

    switch (action.kind) {
      case 'till': {
        if (!action.targetId) return;
        const res = performPlotAction(st, action.targetId, 'till');
        dispatchEvents(res.events);
        break;
      }
      case 'plant': {
        if (!action.targetId) return;
        soundEngine.playSfx('ui_click');
        setSeedPlotId(action.targetId);
        setModal('seed');
        break;
      }
      case 'water': {
        if (!action.targetId) return;
        const plot = st.plots.find((p) => p.id === action.targetId);
        if (!plot) return;
        const mode = plot.state === 'dry' ? 'water' : 'fertilize';
        const res = performPlotAction(st, action.targetId, mode);
        dispatchEvents(res.events);
        break;
      }
      case 'harvest': {
        if (!action.targetId) return;
        const res = performPlotAction(st, action.targetId, 'harvest');
        dispatchEvents(res.events);
        if (res.ok) persistNow();
        break;
      }
      case 'collect_producer': {
        if (!action.targetId) return;
        const res = collectProducerStation(st, action.targetId);
        dispatchEvents(res.events);
        if (res.ok) persistNow();
        break;
      }
      case 'cook': {
        soundEngine.playSfx('ui_click');
        setModal('cook');
        break;
      }
      case 'serve': {
        if (!action.targetId) return;
        const res = serveCustomerAtTable(st, action.targetId);
        dispatchEvents(res.events);
        if (res.ok) persistNow();
        break;
      }
      case 'pickup_plate': {
        if (!action.targetId) return;
        const res = pickupDirtyPlates(st, action.targetId);
        dispatchEvents(res.events);
        break;
      }
      case 'wash': {
        const res = washCarriedPlates(st);
        dispatchEvents(res.events);
        if (res.ok) persistNow();
        break;
      }
      case 'deliver_crate': {
        const res = deliverSurplusCrop(st);
        dispatchEvents(res.events);
        if (res.ok) persistNow();
        break;
      }
      case 'compost': {
        if ((st.inventory.wheat ?? 0) > 0) {
          st.inventory.wheat -= 1;
          st.inventory.fertilizer = (st.inventory.fertilizer ?? 0) + 1;
          soundEngine.playSfx('harvest_pop');
          fxPoolRef.current.spawnBurst('sparkle', STATIONS.compostBin.x, STATIONS.compostBin.y - 24, 5);
          showToast('Đã ủ 1 Lúa mì thành +1 Bao phân bón!');
          persistNow();
        } else {
          showToast('Cần ít nhất 1 Lúa mì trong kho để ủ phân bón!');
        }
        break;
      }
      case 'pet': {
        soundEngine.playSfx('ui_click');
        fxPoolRef.current.spawnBurst('heart', STATIONS.catCushion.x, STATIONS.catCushion.y - 24, 5);
        showToast('Meo meo~ Bé mèo đang rất vui!');
        break;
      }
    }

    syncHud();
  }, [dispatchEvents, persistNow, showToast, syncHud]);

  const handleSelectSeed = useCallback(
    (crop: CropKind) => {
      if (!seedPlotId) return;
      const st = stateRef.current;
      st.selectedSeed = crop;
      const res = performPlotAction(st, seedPlotId, 'plant', crop);
      dispatchEvents(res.events);
      if (res.ok) {
        setModal('none');
        setSeedPlotId(null);
        persistNow();
      }
      syncHud();
    },
    [dispatchEvents, persistNow, seedPlotId, syncHud]
  );

  const handleQuickBuySeed = useCallback(
    (crop: CropKind) => {
      const res = buyShopItem(stateRef.current, { kind: 'seed', crop, qty: 1 });
      dispatchEvents(res.events);
      if (res.ok) persistNow();
      syncHud();
    },
    [dispatchEvents, persistNow, syncHud]
  );

  const handleCookDish = useCallback(
    (recipe: RecipeDef) => {
      const res = startCookingDish(stateRef.current, recipe.id);
      dispatchEvents(res.events);
      if (res.ok) {
        setModal('none');
      }
      syncHud();
    },
    [dispatchEvents, syncHud]
  );

  const handleBuySeed = useCallback(
    (crop: CropKind, qty: number) => {
      const res = buyShopItem(stateRef.current, { kind: 'seed', crop, qty });
      dispatchEvents(res.events);
      if (res.ok) persistNow();
      syncHud();
    },
    [dispatchEvents, persistNow, syncHud]
  );

  const handleBuyFertilizer = useCallback(
    (qty: number) => {
      const res = buyShopItem(stateRef.current, { kind: 'fertilizer', qty });
      dispatchEvents(res.events);
      if (res.ok) persistNow();
      syncHud();
    },
    [dispatchEvents, persistNow, syncHud]
  );

  const handleUnlockRecipe = useCallback(
    (recipeId: DishSpriteId) => {
      const res = buyShopItem(stateRef.current, { kind: 'recipe', recipeId });
      dispatchEvents(res.events);
      if (res.ok) persistNow();
      syncHud();
    },
    [dispatchEvents, persistNow, syncHud]
  );

  const handleBuyUpgrade = useCallback(
    (upgradeId: UpgradeId) => {
      const res = buyShopItem(stateRef.current, { kind: 'upgrade', upgradeId });
      dispatchEvents(res.events);
      if (res.ok) persistNow();
      syncHud();
    },
    [dispatchEvents, persistNow, syncHud]
  );

  const handleEndDayNow = useCallback(() => {
    const st = stateRef.current;
    st.dayEnded = true;
    setModal('none');
    soundEngine.playSfx('quest_chime');
    persistNow();
    syncHud();
  }, [persistNow, syncHud]);

  const handleNextDay = useCallback(() => {
    soundEngine.playSfx('ui_click');
    advanceToNextDay(stateRef.current);
    persistNow();
    syncHud();
    canvasRef.current?.focus();
  }, [persistNow, syncHud]);

  const handleJoystickMove = useCallback((jx: number, jy: number) => {
    touchHeldRef.current.joyX = jx;
    touchHeldRef.current.joyY = jy;
  }, []);

  const handleTouchSprint = useCallback((pressed: boolean) => {
    touchHeldRef.current.sprint = pressed;
  }, []);

  // Bàn phím & dọn input khi mất focus
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (screenRef.current === 'title') {
        if (e.code === 'Enter' || e.code === 'Space') {
          e.preventDefault();
          startFreshGame();
        }
        return;
      }

      if (e.code === 'KeyM') {
        e.preventDefault();
        handleToggleAudio();
        return;
      }

      if (e.code === 'Escape' || e.code === 'KeyP') {
        e.preventDefault();
        if (stateRef.current.dayEnded) return;
        if (modalRef.current !== 'none') {
          soundEngine.playSfx('ui_click');
          setModal('none');
          setSeedPlotId(null);
        } else {
          soundEngine.playSfx('ui_click');
          setModal('settings');
        }
        return;
      }

      if (screenRef.current !== 'playing' || stateRef.current.dayEnded) return;
      if (modalRef.current !== 'none') return;

      if (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyE') {
        e.preventDefault();
        handlePrimaryAction();
        return;
      }

      if (
        e.code === 'ArrowUp' ||
        e.code === 'ArrowDown' ||
        e.code === 'ArrowLeft' ||
        e.code === 'ArrowRight'
      ) {
        e.preventDefault();
      }

      keysHeldRef.current.add(e.code);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysHeldRef.current.delete(e.code);
    };

    const clearInputs = () => {
      keysHeldRef.current.clear();
      touchHeldRef.current = { joyX: 0, joyY: 0, sprint: false };
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearInputs);
    document.addEventListener('visibilitychange', clearInputs);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearInputs);
      document.removeEventListener('visibilitychange', clearInputs);
    };
  }, [handlePrimaryAction, handleToggleAudio, startFreshGame]);

  // Vòng lặp game 60 FPS ổn định (dt <= 0.05)
  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();
    let hudAccumulator = 0;
    let lastDayEnded = stateRef.current.dayEnded;
    let lastWeather = stateRef.current.weather;
    let lastActionSig = '';
    let lastTicketsSig = '';

    const tick = (now: number) => {
      const dt = Math.min((now - lastTs) / 1000, 0.05);
      lastTs = now;
      clockRef.current += dt;

      const loadedAssets = assetsRef.current;
      const st = stateRef.current;
      const mode = screenRef.current;
      const currentModal = modalRef.current;

      if (loadedAssets) {
        let activeAction: ContextAction | null = null;

        if (mode === 'playing') {
          if (!st.dayEnded && currentModal === 'none') {
            const held = keysHeldRef.current;
            const touch = touchHeldRef.current;
            const moveRes = stepPlayerMovement(
              st.player,
              {
                up: held.has('KeyW') || held.has('ArrowUp'),
                down: held.has('KeyS') || held.has('ArrowDown'),
                left: held.has('KeyA') || held.has('ArrowLeft'),
                right: held.has('KeyD') || held.has('ArrowRight'),
                sprint: held.has('ShiftLeft') || held.has('ShiftRight') || touch.sprint,
                joyX: touch.joyX,
                joyY: touch.joyY,
              },
              dt
            );
            if (moveRes.footstepTriggered) {
              soundEngine.playSfx('footstep', 0.08, 0.45);
            }

            const events = stepTycoonSimulation(st, dt);
            if (events.length > 0) {
              dispatchEvents(events);
            }

            if (st.weather !== lastWeather) {
              lastWeather = st.weather;
              soundEngine.setRainAmbience(st.weather === 'rain');
            }

            if (st.dayEnded && !lastDayEnded) {
              lastDayEnded = true;
              persistNow();
              syncHud();
            } else if (!st.dayEnded) {
              lastDayEnded = false;
            }
          } else {
            st.player.moving = false;
            st.player.animTime += dt;
          }

          fxPoolRef.current.update(dt);

          cameraRef.current.x += (st.player.x - cameraRef.current.x) * Math.min(1, dt * 8);
          cameraRef.current.y += (st.player.y - cameraRef.current.y) * Math.min(1, dt * 8);

          activeAction = detectContextAction(st);
          const tickets = getActiveOrderTickets(st);
          const actionSig = activeAction
            ? `${activeAction.kind}:${activeAction.label}:${activeAction.targetId ?? ''}`
            : '';
          const ticketsSig = tickets
            .map((t) => `${t.customerId}:${t.mood}`)
            .join('|');

          hudAccumulator += dt;
          if (
            actionSig !== lastActionSig ||
            ticketsSig !== lastTicketsSig ||
            hudAccumulator >= 0.14
          ) {
            lastActionSig = actionSig;
            lastTicketsSig = ticketsSig;
            hudAccumulator = 0;
            syncHud();
          }
        }

        const canvas = canvasRef.current;
        const shouldRender = mode === 'title' || (currentModal === 'none' && !st.dayEnded);
        if (canvas && shouldRender) {
          const ctx = canvas.getContext('2d');
          if (ctx) {
            const { width, height } = viewSizeRef.current;
            renderTycoonFrame(ctx, {
              assets: loadedAssets,
              state: st,
              camera: cameraRef.current,
              viewW: width,
              viewH: height,
              clock: clockRef.current,
              fxPool: fxPoolRef.current,
              activeAction,
              isTitleDemo: mode === 'title',
            });
          }
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [dispatchEvents, persistNow, syncHud]);

  const tickets = screen === 'playing' ? getActiveOrderTickets(state) : [];
  const activeAction = screen === 'playing' ? detectContextAction(state) : null;
  const modalOpen = modal !== 'none' || state.dayEnded;

  return (
    <ErrorBoundary>
      <main
        ref={containerRef}
        className="relative w-screen h-[100dvh] overflow-hidden bg-[#1b1411] select-none"
      >
        <canvas
          ref={canvasRef}
          tabIndex={0}
          data-testid="game-canvas"
          aria-label="Game nông trại và mở quán ăn Bếp Quê Mùa Vụ"
          className="pixel-canvas block w-full h-full outline-none"
        />

        {/* Màn hình tải sprite sheet */}
        {!assets && (
          <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#23150c] text-[#f6e8cb] px-6 text-center">
            <h1
              className="text-2xl sm:text-3xl font-bold mb-3"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Bếp Quê Mùa Vụ
            </h1>
            {loadError ? (
              <p className="text-sm text-[#fca5a5]">{loadError}</p>
            ) : (
              <>
                <div className="w-64 h-3 rounded-full bg-[#3e281a] border border-[#8a5b32] overflow-hidden mb-2">
                  <div
                    className="h-full bg-[#e3862f] transition-all duration-150"
                    style={{
                      width: `${Math.round((loadProgress.loaded / Math.max(1, loadProgress.total)) * 100)}%`,
                    }}
                  />
                </div>
                <p className="text-xs text-[#d6be9c] tabular-nums">
                  Đang chuẩn bị nông trại &amp; bếp quán ({loadProgress.loaded}/{loadProgress.total})...
                </p>
              </>
            )}
          </div>
        )}

        {/* Màn hình Title Screen */}
        {assets && screen === 'title' && (
          <TitleScreen
            hasSave={hasSave}
            muted={muted}
            onNewGame={startFreshGame}
            onContinueGame={handleContinueGame}
            onToggleAudio={handleToggleAudio}
          />
        )}

        {/* HUD chơi game tối ưu Mobile Portrait */}
        {assets && screen === 'playing' && (
          <TycoonHud
            assets={assets}
            state={state}
            tickets={tickets}
            activeAction={activeAction}
            cookingJob={state.cookingJob}
            muted={muted}
            modalOpen={modalOpen}
            onPrimaryAction={handlePrimaryAction}
            onJoystickMove={handleJoystickMove}
            onTouchSprint={handleTouchSprint}
            onOpenShop={() => {
              soundEngine.playSfx('ui_click');
              setModal('shop');
            }}
            onOpenSettings={() => {
              soundEngine.playSfx('ui_click');
              setModal('settings');
            }}
            onToggleAudio={handleToggleAudio}
            onToggleWeather={handleToggleWeather}
          />
        )}

        {/* Thông báo ngắn không che HUD trên/dưới */}
        {toastMsg && screen === 'playing' && !state.dayEnded && (
          <div
            role="status"
            className="fixed bottom-[148px] sm:bottom-[132px] left-1/2 -translate-x-1/2 z-30 px-3.5 py-1.5 rounded-lg bg-[#fbf0d7] border-2 border-[#6e4220] shadow-[0_3px_0_#3f230e] text-[#41230f] text-xs sm:text-sm font-extrabold max-w-[90vw] truncate pointer-events-none"
          >
            {toastMsg}
          </div>
        )}

        {/* Modal Chọn hạt giống */}
        {assets && screen === 'playing' && modal === 'seed' && (
          <SeedPickerModal
            assets={assets}
            state={state}
            onSelectSeed={handleSelectSeed}
            onQuickBuySeed={handleQuickBuySeed}
            onClose={() => {
              soundEngine.playSfx('ui_click');
              setModal('none');
              setSeedPlotId(null);
            }}
          />
        )}

        {/* Modal Bảng nấu ăn 18 món */}
        {assets && screen === 'playing' && modal === 'cook' && (
          <CookingModal
            assets={assets}
            state={state}
            onCook={handleCookDish}
            onClose={() => {
              soundEngine.playSfx('ui_click');
              setModal('none');
            }}
          />
        )}

        {/* Modal Cửa hàng */}
        {assets && screen === 'playing' && modal === 'shop' && (
          <ShopModal
            assets={assets}
            state={state}
            onBuySeed={handleBuySeed}
            onBuyFertilizer={handleBuyFertilizer}
            onUnlockRecipe={handleUnlockRecipe}
            onBuyUpgrade={handleBuyUpgrade}
            onClose={() => {
              soundEngine.playSfx('ui_click');
              setModal('none');
            }}
          />
        )}

        {/* Modal Cài đặt */}
        {assets && screen === 'playing' && modal === 'settings' && (
          <SettingsModal
            muted={muted}
            weather={state.weather}
            onToggleAudio={handleToggleAudio}
            onToggleWeather={handleToggleWeather}
            onEndDayNow={handleEndDayNow}
            onSaveNow={() => {
              soundEngine.playSfx('ui_click');
              const ok = persistNow();
              showToast(ok ? 'Đã lưu tiến trình vào trình duyệt!' : 'Không thể lưu tiến trình.');
              setModal('none');
            }}
            onReturnTitle={() => {
              soundEngine.playSfx('ui_click');
              persistNow();
              setModal('none');
              setSeedPlotId(null);
              setScreen('title');
            }}
            onClose={() => {
              soundEngine.playSfx('ui_click');
              setModal('none');
            }}
          />
        )}

        {/* Bảng Tổng kết cuối ngày */}
        {assets && screen === 'playing' && state.dayEnded && (
          <DaySummaryModal
            assets={assets}
            state={state}
            onNextDay={handleNextDay}
          />
        )}
      </main>
    </ErrorBoundary>
  );
}

export default App;
