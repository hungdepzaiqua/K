import { useCallback, useEffect, useRef, useState } from 'react';
import { DifficultyId, STAGES, STARTER_CARD_IDS, getStageDef } from './game/data';
import {
  CardGachaPullItem,
  GachaPullItem,
  LimitedEventPullItem,
  PlayerProgress,
  applyAwakenAnimal,
  applyLevelUpAnimal,
  applyMiniGameReward,
  buyAnimalFromShop,
  claimDailyCheckIn,
  claimQuestReward,
  computeSquadPower,
  computeStageClearRewards,
  craftPetBiscuit,
  createInitialProgress,
  performCardGachaPull,
  performChiikawaEventPull,
  performGachaPull,
  performLimitedEventPull,
  recordEndlessProgress,
  spinLuckyWheel,
  toggleSquadMember,
} from './game/rules';
import { audioEngine } from './game/audioEngine';
import { useAuth } from './contexts/AuthContext';
import {
  ensureUserProfile,
  loadCloudSave,
  saveProgressToCloud,
} from './game/cloudSync';
import { sanitizeDisplayName } from './game/cloudSaveHelpers';
import { TitleScreen } from './components/TitleScreen';
import { CampHub } from './components/CampHub';
import {
  BattleArena,
  EndlessFinishSummary,
  StageVictorySummary,
} from './components/BattleArena';
import { GuideModal } from './components/GuideModal';
import { AuthModal } from './components/AuthModal';

const SAVE_KEY = 'pixel_critter_squad_save_v1';
const SCREEN_SESSION_KEY = 'pixel_critter_screen_v1';
const CAMP_TAB_SESSION_KEY = 'pixel_critter_camp_tab';

type AppScreen = 'title' | 'camp' | 'battle';

function storageKeyForUser(uid?: string | null): string {
  return uid ? `${SAVE_KEY}_${uid}` : SAVE_KEY;
}

function loadLocalProgress(uid?: string | null): PlayerProgress {
  const fresh = createInitialProgress();
  if (typeof window === 'undefined') return fresh;
  try {
    const raw = window.localStorage.getItem(storageKeyForUser(uid));
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PlayerProgress>;
      if (parsed && parsed.owned && Array.isArray(parsed.squad) && parsed.squad.length > 0) {
        const savedCards = Array.isArray(parsed.unlockedCards) ? parsed.unlockedCards : [];
        const mergedCards = Array.from(new Set([...STARTER_CARD_IDS, ...savedCards]));
        return {
          ...fresh,
          ...parsed,
          playerName: parsed.playerName || fresh.playerName,
          freeWheelSpins: parsed.freeWheelSpins ?? 1,
          claimedQuests: Array.isArray(parsed.claimedQuests) ? parsed.claimedQuests : [],
          clubBossKills: parsed.clubBossKills ?? 0,
          bestEndlessFloor: parsed.bestEndlessFloor ?? 0,
          lastDailyCheckIn: typeof parsed.lastDailyCheckIn === 'string' ? parsed.lastDailyCheckIn : '',
          dailyStreak: parsed.dailyStreak ?? 0,
          difficulty: parsed.difficulty ?? 'normal',
          unlockedCards: mergedCards,
          eventRolls: parsed.eventRolls ?? 0,
          eventTickets: parsed.eventTickets ?? fresh.eventTickets,
          junkScrap: parsed.junkScrap ?? 0,
          petBiscuitLevel: parsed.petBiscuitLevel ?? 0,
        };
      }
    }
  } catch {
    // Ignore corrupt localStorage
  }
  if (!uid) {
    try {
      window.localStorage.setItem(SAVE_KEY, JSON.stringify(fresh));
    } catch {
      // Ignore quota errors
    }
  }
  return fresh;
}

function getPersistentLeaderboardPlayerId(uid?: string | null): string {
  if (uid) return uid;
  if (typeof window === 'undefined') return 'guest-ssr';
  const key = 'pixel_critter_rank_id';
  let id = window.localStorage.getItem(key);
  if (!id) {
    id = `guest-${Math.random().toString(36).slice(2, 10)}`;
    window.localStorage.setItem(key, id);
  }
  return id;
}

export default function App() {
  const { user, authReady, cloudStatus, setCloudStatus } = useAuth();
  const [progress, setProgress] = useState<PlayerProgress>(() => loadLocalProgress(null));
  const [urlFlags] = useState(() => {
    if (typeof window === 'undefined') return { autostart: false, clubCode: '' };
    const params = new URLSearchParams(window.location.search);
    return {
      autostart: params.get('autostart') === '1',
      clubCode: (params.get('club') || '').toUpperCase().replace(/[^A-Z0-9]/g, ''),
    };
  });
  const [screen, setScreen] = useState<AppScreen>(() => {
    if (urlFlags.autostart) return 'battle';
    if (urlFlags.clubCode) return 'camp';
    if (typeof window !== 'undefined') {
      try {
        if (window.sessionStorage.getItem(SCREEN_SESSION_KEY) === 'camp') {
          return 'camp';
        }
      } catch {
        // Ignore sessionStorage errors
      }
    }
    return 'title';
  });
  const [activeStageId, setActiveStageId] = useState<number>(1);
  const [battleMode, setBattleMode] = useState<'story' | 'endless'>('story');
  const [guideOpen, setGuideOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [muted, setMuted] = useState(false);

  const cloudLoadedForUidRef = useRef<string | null>(null);
  const cloudDocExistsRef = useRef<boolean>(false);
  const progressRef = useRef<PlayerProgress>(progress);
  progressRef.current = progress;

  // Hydrate cloud save when authenticated & verified
  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      cloudLoadedForUidRef.current = null;
      cloudDocExistsRef.current = false;
      return;
    }
    if (!user.emailVerified) {
      setCloudStatus('unverified');
      return;
    }
    if (cloudLoadedForUidRef.current === user.uid) return;

    let cancelled = false;
    const syncInitial = async () => {
      setCloudStatus('syncing');
      try {
        await ensureUserProfile(user, progressRef.current.playerName);
        const guestOrLocal = loadLocalProgress(null);
        const cachedForUser = loadLocalProgress(user.uid);
        const preferredSeed =
          window.localStorage.getItem(storageKeyForUser(user.uid)) != null
            ? cachedForUser
            : guestOrLocal;

        const cloudRes = await loadCloudSave(user.uid, preferredSeed);
        if (cancelled) return;

        if (cloudRes.exists) {
          cloudDocExistsRef.current = true;
          cloudLoadedForUidRef.current = user.uid;
          setProgress(cloudRes.progress);
          setCloudStatus('synced');
        } else {
          const emailPrefix = user.email ? user.email.split('@')[0] : '';
          const accountName = sanitizeDisplayName(
            user.displayName || emailPrefix,
            preferredSeed.playerName
          );
          const seedToUpload: PlayerProgress = {
            ...preferredSeed,
            playerName: preferredSeed.playerName.startsWith('Chỉ Huy #')
              ? accountName
              : preferredSeed.playerName,
          };
          await saveProgressToCloud(user.uid, seedToUpload, false);
          if (cancelled) return;
          cloudDocExistsRef.current = true;
          cloudLoadedForUidRef.current = user.uid;
          setProgress(seedToUpload);
          setCloudStatus('synced');
        }
      } catch (err) {
        if (!cancelled) {
          console.error('Cloud initial sync failed:', err);
          setCloudStatus('error');
        }
      }
    };

    void syncInitial();
    return () => {
      cancelled = true;
    };
  }, [authReady, user, setCloudStatus]);

  // Persist save progress to localStorage (and debounced to Firestore when verified)
  useEffect(() => {
    try {
      window.localStorage.setItem(storageKeyForUser(user?.uid), JSON.stringify(progress));
      if (!user) {
        window.localStorage.setItem(SAVE_KEY, JSON.stringify(progress));
      }
    } catch {
      // Ignore storage errors
    }

    if (!user || !user.emailVerified || cloudLoadedForUidRef.current !== user.uid) {
      return;
    }

    setCloudStatus('syncing');
    const timer = window.setTimeout(() => {
      saveProgressToCloud(user.uid, progress, cloudDocExistsRef.current)
        .then(() => {
          cloudDocExistsRef.current = true;
          setCloudStatus('synced');
        })
        .catch((err) => {
          console.error('Cloud autosave failed:', err);
          setCloudStatus('error');
        });
    }, 650);

    return () => window.clearTimeout(timer);
  }, [progress, user, setCloudStatus]);

  const handleForceSync = useCallback(async () => {
    if (!user || !user.emailVerified) return;
    setCloudStatus('syncing');
    try {
      await ensureUserProfile(user, progressRef.current.playerName);
      await saveProgressToCloud(user.uid, progressRef.current, cloudDocExistsRef.current);
      cloudDocExistsRef.current = true;
      cloudLoadedForUidRef.current = user.uid;
      setCloudStatus('synced');
    } catch (err) {
      setCloudStatus('error');
      throw err;
    }
  }, [user, setCloudStatus]);

  const leaderboardPlayerId = getPersistentLeaderboardPlayerId(user?.uid);

  // Sync player's real stats to global leaderboard on camp entry or progress milestones
  useEffect(() => {
    if (screen === 'title') return;
    const timer = window.setTimeout(() => {
      fetch('/api/leaderboard', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          playerId: leaderboardPlayerId,
          playerName: progress.playerName,
          avatarId: progress.squad[0] ?? 'shiba',
          bestEndlessFloor: progress.bestEndlessFloor ?? 0,
          squadPower: computeSquadPower(progress),
          clubBossKills: progress.clubBossKills ?? 0,
          totalKills: progress.totalKills ?? 0,
        }),
      }).catch(() => {});
    }, 500);
    return () => window.clearTimeout(timer);
  }, [
    leaderboardPlayerId,
    progress,
    screen,
  ]);

  // Sync body dataset state, session screen persistence, and BGM
  useEffect(() => {
    if (screen === 'title') {
      document.body.dataset.state = 'title';
      audioEngine.playTheme('title');
    } else if (screen === 'camp') {
      document.body.dataset.state = 'playing';
      audioEngine.playTheme('camp');
      try {
        window.sessionStorage.setItem(SCREEN_SESSION_KEY, 'camp');
      } catch {
        // Ignore sessionStorage errors
      }
    }
  }, [screen]);

  const handleToggleMute = useCallback(() => {
    audioEngine.unlock();
    setMuted((prev) => {
      const next = !prev;
      audioEngine.setMuted(next);
      return next;
    });
  }, []);

  const handleStartFromTitle = useCallback(() => {
    audioEngine.unlock();
    audioEngine.playSfx('click');
    setScreen('camp');
  }, []);

  const handleStartStage = useCallback((stageId: number) => {
    audioEngine.unlock();
    audioEngine.playSfx('click');
    setBattleMode('story');
    setActiveStageId(stageId);
    setScreen('battle');
  }, []);

  const handleStartEndless = useCallback(() => {
    audioEngine.unlock();
    audioEngine.playSfx('click');
    setBattleMode('endless');
    setActiveStageId(1);
    setScreen('battle');
  }, []);

  const handleGachaPull = useCallback(
    (count: 1 | 5): GachaPullItem[] => {
      audioEngine.unlock();
      audioEngine.playSfx('gacha_roll');
      const res = performGachaPull(progress, count);
      if (res.results.length > 0) {
        if (res.results.some((r) => r.animal.rarity === 'epic' || r.animal.rarity === 'legendary' || r.isNew)) {
          window.setTimeout(() => audioEngine.playSfx('gacha_win'), 220);
        }
        setProgress(res.nextProgress);
      }
      return res.results;
    },
    [progress]
  );

  const handleBuyAnimal = useCallback((animalId: string) => {
    audioEngine.unlock();
    audioEngine.playSfx('coin');
    setProgress((prev) => buyAnimalFromShop(prev, animalId).nextProgress);
  }, []);

  const handleLevelUpAnimal = useCallback((animalId: string) => {
    audioEngine.unlock();
    audioEngine.playSfx('level_up');
    setProgress((prev) => applyLevelUpAnimal(prev, animalId));
  }, []);

  const handleAwakenAnimal = useCallback((animalId: string) => {
    audioEngine.unlock();
    audioEngine.playSfx('gacha_win');
    setProgress((prev) => applyAwakenAnimal(prev, animalId));
  }, []);

  const handleToggleSquad = useCallback((animalId: string) => {
    audioEngine.unlock();
    audioEngine.playSfx('click');
    setProgress((prev) => toggleSquadMember(prev, animalId));
  }, []);

  const handleSpinWheel = useCallback(() => {
    const res = spinLuckyWheel(progress);
    if (!res.error) {
      setProgress(res.nextProgress);
    }
    return res;
  }, [progress]);

  const handleClaimQuest = useCallback((questId: string) => {
    setProgress((prev) => claimQuestReward(prev, questId));
  }, []);

  const handleClaimDailyCheckIn = useCallback(() => {
    const res = claimDailyCheckIn(progressRef.current);
    if (!res.error) {
      setProgress(res.nextProgress);
    }
    return {
      rewardGold: res.rewardGold,
      rewardSpins: res.rewardSpins,
      streak: res.streak,
      error: res.error,
    };
  }, []);

  const handlePetBonus = useCallback((gold: number) => {
    setProgress((prev) => ({ ...prev, gold: prev.gold + gold }));
  }, []);

  const handleUpdatePlayerName = useCallback((name: string) => {
    setProgress((prev) => ({ ...prev, playerName: name }));
  }, []);

  const handleRaidVictoryReward = useCallback((gold: number) => {
    setProgress((prev) => ({
      ...prev,
      gold: prev.gold + gold,
      clubBossKills: (prev.clubBossKills ?? 0) + 1,
    }));
  }, []);

  const handleResetSave = useCallback(() => {
    audioEngine.unlock();
    audioEngine.playSfx('click');
    const fresh = createInitialProgress();
    setProgress(fresh);
  }, []);

  const handleChangeDifficulty = useCallback((difficulty: DifficultyId) => {
    setProgress((prev) => ({ ...prev, difficulty }));
  }, []);

  const handleCardGachaPull = useCallback(
    (count: 1 | 5): { results: CardGachaPullItem[]; error?: string } => {
      audioEngine.unlock();
      audioEngine.playSfx('gacha_roll');
      const res = performCardGachaPull(progressRef.current, count);
      if (!res.error) {
        if (res.results.some((r) => r.isNew)) {
          window.setTimeout(() => audioEngine.playSfx('gacha_win'), 220);
        }
        setProgress(res.nextProgress);
      }
      return { results: res.results, error: res.error };
    },
    []
  );

  const handleLimitedEventPull = useCallback(
    (count: 1 | 10 | 50): {
      results: LimitedEventPullItem[];
      usedTickets: boolean;
      error?: string;
    } => {
      audioEngine.unlock();
      audioEngine.playSfx('gacha_roll');
      const res = performLimitedEventPull(progressRef.current, count);
      if (!res.error) {
        if (res.results.some((r) => r.kind === 'pet')) {
          window.setTimeout(() => audioEngine.playSfx('gacha_win'), 220);
        }
        setProgress(res.nextProgress);
      }
      return { results: res.results, usedTickets: res.usedTickets, error: res.error };
    },
    []
  );

  const handleChiikawaEventPull = useCallback(
    (count: 1 | 10 | 50): {
      results: LimitedEventPullItem[];
      usedTickets: boolean;
      error?: string;
    } => {
      audioEngine.unlock();
      audioEngine.playSfx('gacha_roll');
      const res = performChiikawaEventPull(progressRef.current, count);
      if (!res.error) {
        if (res.results.some((r) => r.kind === 'pet')) {
          window.setTimeout(() => audioEngine.playSfx('gacha_win'), 220);
        }
        setProgress(res.nextProgress);
      }
      return { results: res.results, usedTickets: res.usedTickets, error: res.error };
    },
    []
  );

  const handleCraftBiscuit = useCallback((): { error?: string } => {
    audioEngine.unlock();
    const res = craftPetBiscuit(progressRef.current);
    if (!res.error) {
      audioEngine.playSfx('level_up');
      setProgress(res.nextProgress);
    }
    return { error: res.error };
  }, []);

  const handleMiniGameReward = useCallback((gold: number, tickets: number) => {
    setProgress((prev) => applyMiniGameReward(prev, gold, tickets));
  }, []);

  const handleStageVictory = useCallback((summary: StageVictorySummary) => {
    const res = computeStageClearRewards(
      progressRef.current,
      summary.stageId,
      summary.battleGoldCollected,
      summary.goldPctBonus
    );
    setProgress({
      ...res.nextProgress,
      totalKills: res.nextProgress.totalKills + summary.kills,
    });
    return {
      totalGoldEarned: res.totalGoldEarned,
      firstClearBonus: res.firstClearBonus,
      unlockedAnimal: res.unlockedAnimal,
      unlockedCard: res.unlockedCard,
      ticketsEarned: res.ticketsEarned,
    };
  }, []);

  const handleEndlessFinish = useCallback((summary: EndlessFinishSummary) => {
    const res = recordEndlessProgress(
      progressRef.current,
      summary.floorReached,
      summary.battleGoldCollected,
      summary.goldPctBonus,
      summary.kills
    );
    setProgress(res.nextProgress);
    return {
      totalGoldEarned: res.totalGoldEarned,
      isNewRecord: res.isNewRecord,
      bonusSpinEarned: res.bonusSpinEarned,
    };
  }, []);

  const activeStage = getStageDef(activeStageId);
  const accountLabel = user
    ? sanitizeDisplayName(user.displayName || user.email?.split('@')[0], progress.playerName)
    : null;

  return (
    <>
      {screen === 'title' && (
        <TitleScreen
          onStart={handleStartFromTitle}
          onOpenGuide={() => {
            audioEngine.unlock();
            audioEngine.playSfx('click');
            setGuideOpen(true);
          }}
          onOpenAuth={() => {
            audioEngine.unlock();
            audioEngine.playSfx('click');
            setAuthModalOpen(true);
          }}
          accountLabel={accountLabel}
          muted={muted}
          onToggleMute={handleToggleMute}
          disableShortcuts={authModalOpen || guideOpen}
        />
      )}

      {screen === 'camp' && (
        <CampHub
          progress={progress}
          playerId={leaderboardPlayerId}
          initialTab={urlFlags.clubCode ? 'club' : 'stages'}
          initialClubCode={urlFlags.clubCode || undefined}
          muted={muted}
          onToggleMute={handleToggleMute}
          onOpenGuide={() => {
            audioEngine.unlock();
            audioEngine.playSfx('click');
            setGuideOpen(true);
          }}
          onOpenAuth={() => {
            audioEngine.unlock();
            audioEngine.playSfx('click');
            setAuthModalOpen(true);
          }}
          accountLabel={accountLabel}
          cloudStatus={cloudStatus}
          onExitToTitle={() => {
            audioEngine.playSfx('click');
            try {
              window.sessionStorage.removeItem(SCREEN_SESSION_KEY);
              window.sessionStorage.removeItem(CAMP_TAB_SESSION_KEY);
            } catch {
              // Ignore sessionStorage errors
            }
            setScreen('title');
          }}
          onStartStage={handleStartStage}
          onStartEndless={handleStartEndless}
          onChangeDifficulty={handleChangeDifficulty}
          onGachaPull={handleGachaPull}
          onCardGachaPull={handleCardGachaPull}
          onLimitedEventPull={handleLimitedEventPull}
          onChiikawaEventPull={handleChiikawaEventPull}
          onCraftBiscuit={handleCraftBiscuit}
          onMiniGameReward={handleMiniGameReward}
          onBuyAnimal={handleBuyAnimal}
          onLevelUpAnimal={handleLevelUpAnimal}
          onAwakenAnimal={handleAwakenAnimal}
          onToggleSquad={handleToggleSquad}
          onSpinWheel={handleSpinWheel}
          onClaimQuest={handleClaimQuest}
          onClaimDailyCheckIn={handleClaimDailyCheckIn}
          onPetBonus={handlePetBonus}
          onUpdatePlayerName={handleUpdatePlayerName}
          onRaidVictoryReward={handleRaidVictoryReward}
          onResetSave={handleResetSave}
        />
      )}

      {screen === 'battle' && (
        <BattleArena
          key={`${battleMode}-${activeStage.id}`}
          stage={activeStage}
          progress={progress}
          mode={battleMode}
          skipIntro={urlFlags.autostart}
          muted={muted}
          onToggleMute={handleToggleMute}
          onExitToCamp={() => {
            audioEngine.playSfx('click');
            setScreen('camp');
          }}
          onStageVictory={handleStageVictory}
          onEndlessFinish={handleEndlessFinish}
          onNextStage={(nextId) => {
            audioEngine.playSfx('click');
            setActiveStageId(nextId);
          }}
          hasNextStage={battleMode === 'story' && activeStage.id < STAGES.length}
        />
      )}

      <GuideModal
        open={guideOpen}
        onClose={() => {
          audioEngine.playSfx('click');
          setGuideOpen(false);
        }}
      />

      <AuthModal
        open={authModalOpen}
        onClose={() => {
          audioEngine.playSfx('click');
          setAuthModalOpen(false);
        }}
        progress={progress}
        onForceSync={handleForceSync}
        onResetToGuestAfterLogout={() => {
          setProgress(loadLocalProgress(null));
        }}
      />
    </>
  );
}
