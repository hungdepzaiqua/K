import { useEffect, useState } from 'react';
import {
  BookOpen,
  Check,
  Coins,
  Lock,
  Play,
  RotateCcw,
  ShoppingBag,
  Sparkles,
  Star,
  Swords,
  Users,
  Volume2,
  VolumeX,
  ArrowUpCircle,
  Gift,
  Heart,
  Home,
  Flame,
  Cloud,
  UserCheck,
  Trophy,
  Compass,
  Library,
  Gamepad2,
  Ticket,
} from 'lucide-react';
import {
  ANIMALS,
  BiomeTheme,
  DIFFICULTIES,
  DifficultyId,
  RARITY_CONFIG,
  STAGES,
  StageDef,
  getAnimalDef,
  getDifficultyDef,
  getFactionDef,
} from '../game/data';
import {
  CardGachaPullItem,
  GachaPullItem,
  LimitedEventPullItem,
  MAX_AWAKENING,
  PlayerProgress,
  WheelPrize,
  canAwakenAnimal,
  canLevelUpAnimal,
  computeAnimalStats,
  computeSquadPower,
  computeSquadSynergies,
} from '../game/rules';
import { audioEngine } from '../game/audioEngine';
import { PixelSpriteImg } from './PixelSpriteImg';
import { ClubRaidHub } from './ClubRaidHub';
import { FunFeaturesPanel } from './FunFeaturesPanel';
import { LeaderboardPanel } from './LeaderboardPanel';
import { WorldChatPanel } from './WorldChatPanel';
import { CollectionCodexPanel } from './CollectionCodexPanel';
import { GachaHubPanel, GachaSubTab } from './GachaHubPanel';
import { MiniGameArena } from './MiniGameArena';

export type CampTab =
  | 'stages'
  | 'codex'
  | 'club'
  | 'minigame'
  | 'rank'
  | 'gacha'
  | 'squad'
  | 'shop'
  | 'fun';

interface CampHubProps {
  progress: PlayerProgress;
  playerId: string;
  initialTab?: CampTab;
  initialClubCode?: string;
  muted: boolean;
  onToggleMute: () => void;
  onOpenGuide: () => void;
  onExitToTitle: () => void;
  onStartStage: (stageId: number) => void;
  onStartEndless: () => void;
  onChangeDifficulty: (difficulty: DifficultyId) => void;
  onGachaPull: (count: 1 | 5) => GachaPullItem[];
  onCardGachaPull: (count: 1 | 5) => { results: CardGachaPullItem[]; error?: string };
  onLimitedEventPull: (count: 1 | 10 | 50) => {
    results: LimitedEventPullItem[];
    usedTickets: boolean;
    error?: string;
  };
  onChiikawaEventPull: (count: 1 | 10 | 50) => {
    results: LimitedEventPullItem[];
    usedTickets: boolean;
    error?: string;
  };
  onCraftBiscuit: () => { error?: string };
  onMiniGameReward: (gold: number, tickets: number) => void;
  onBuyAnimal: (animalId: string) => void;
  onLevelUpAnimal: (animalId: string) => void;
  onAwakenAnimal: (animalId: string) => void;
  onToggleSquad: (animalId: string) => void;
  onSpinWheel: () => { prizeIndex: number; prize: WheelPrize; detailText: string; error?: string };
  onClaimQuest: (questId: string) => void;
  onClaimDailyCheckIn: () => {
    rewardGold: number;
    rewardSpins: number;
    streak: number;
    error?: string;
  };
  onPetBonus: (gold: number) => void;
  onUpdatePlayerName: (name: string) => void;
  onRaidVictoryReward: (gold: number) => void;
  onOpenAuth: () => void;
  accountLabel?: string | null;
  cloudStatus: 'guest' | 'syncing' | 'synced' | 'unverified' | 'error';
  onResetSave: () => void;
}

const BIOME_PALETTE: Record<BiomeTheme, { sky: string; hill: string; ground: string; accent: string }> = {
  meadow: { sky: '#3d5a80', hill: '#2e6f40', ground: '#4ade80', accent: '#fde047' },
  forest: { sky: '#182436', hill: '#164e63', ground: '#2dd4bf', accent: '#c084fc' },
  snow: { sky: '#334155', hill: '#64748b', ground: '#e2e8f0', accent: '#38bdf8' },
  ocean: { sky: '#0e7490', hill: '#0f766e', ground: '#14b8a6', accent: '#bae6fd' },
  volcano: { sky: '#2a0f18', hill: '#5c1a1b', ground: '#ea580c', accent: '#fde047' },
  citadel: { sky: '#19102b', hill: '#311b54', ground: '#4c1d95', accent: '#f43f5e' },
  sky: { sky: '#0284c7', hill: '#7dd3fc', ground: '#e0f2fe', accent: '#fde047' },
  abyss: { sky: '#090418', hill: '#241340', ground: '#3b1d66', accent: '#e879f9' },
};

const BOSS_IDS = new Set(['slime_king', 'mushroom_king', 'dragon_boss', 'abyss_kraken', 'titan_boss', 'void_emperor']);

function StageBiomePreview({ stage }: { stage: StageDef }) {
  const pal = BIOME_PALETTE[stage.biome] ?? BIOME_PALETTE.meadow;
  const finalWaveEnemies = stage.waves[stage.waves.length - 1]?.enemies ?? [];
  const escortSprite = finalWaveEnemies.find((e) => !BOSS_IDS.has(e.monsterId))?.monsterId ?? finalWaveEnemies[0]?.monsterId ?? 'slime';
  const bossSprite = finalWaveEnemies.find((e) => BOSS_IDS.has(e.monsterId))?.monsterId ?? 'dragon_boss';
  const unlockAnimal = stage.unlockAnimalId ? getAnimalDef(stage.unlockAnimalId) : null;

  return (
    <div
      className="relative h-28 w-full overflow-hidden rounded-lg border border-slate-700"
      style={{ backgroundColor: pal.sky }}
    >
      <div
        className="absolute inset-x-0 bottom-6 h-10"
        style={{ backgroundColor: pal.hill }}
      />
      <div
        className="absolute inset-x-0 bottom-0 h-7"
        style={{ backgroundColor: pal.ground, opacity: 0.85 }}
      />
      {/* Pixel decorative stars/sun */}
      <div
        className="absolute top-3 left-4 w-5 h-5"
        style={{ backgroundColor: pal.accent, boxShadow: `0 0 0 4px ${pal.accent}33` }}
      />
      <div className="relative z-10 flex items-end justify-between h-full px-4 pb-2">
        <div className="flex items-center gap-2">
          <PixelSpriteImg spriteId={escortSprite} alt="Quái vật màn" size={44} />
          <PixelSpriteImg spriteId={bossSprite} alt="Trùm cuối màn" size={56} />
        </div>
        {unlockAnimal && (
          <div className="flex items-center gap-1.5 bg-slate-950/85 px-2.5 py-1 rounded border border-slate-600">
            <PixelSpriteImg spriteId={unlockAnimal.id} alt={unlockAnimal.name} size={28} />
            <span className="text-xs text-amber-300 font-medium">Thưởng ải</span>
          </div>
        )}
      </div>
    </div>
  );
}

export function CampHub({
  progress,
  playerId,
  initialTab = 'stages',
  initialClubCode,
  muted,
  onToggleMute,
  onOpenGuide,
  onExitToTitle,
  onStartStage,
  onStartEndless,
  onChangeDifficulty,
  onGachaPull,
  onCardGachaPull,
  onLimitedEventPull,
  onChiikawaEventPull,
  onCraftBiscuit,
  onMiniGameReward,
  onBuyAnimal,
  onLevelUpAnimal,
  onAwakenAnimal,
  onToggleSquad,
  onSpinWheel,
  onClaimQuest,
  onClaimDailyCheckIn,
  onPetBonus,
  onUpdatePlayerName,
  onRaidVictoryReward,
  onOpenAuth,
  accountLabel,
  cloudStatus,
  onResetSave,
}: CampHubProps) {
  const [tab, setTab] = useState<CampTab>(() => {
    if (initialClubCode) return 'club';
    if (typeof window !== 'undefined') {
      try {
        const saved = window.sessionStorage.getItem('pixel_critter_camp_tab') as CampTab | null;
        if (
          saved === 'stages' ||
          saved === 'codex' ||
          saved === 'club' ||
          saved === 'minigame' ||
          saved === 'rank' ||
          saved === 'gacha' ||
          saved === 'squad' ||
          saved === 'shop' ||
          saved === 'fun'
        ) {
          return saved;
        }
      } catch {
        // Ignore sessionStorage errors
      }
    }
    return initialTab;
  });

  useEffect(() => {
    try {
      window.sessionStorage.setItem('pixel_critter_camp_tab', tab);
    } catch {
      // Ignore sessionStorage errors
    }
  }, [tab]);

  const [gachaSubTab, setGachaSubTab] = useState<GachaSubTab>('chiikawa');
  const [selectedClubCode, setSelectedClubCode] = useState<string | undefined>(initialClubCode);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [pettedSet, setPettedSet] = useState<Record<string, boolean>>({});

  const squadPower = computeSquadPower(progress);
  const squadSynergies = computeSquadSynergies(progress.squad);
  const ownedCount = Object.keys(progress.owned).length;
  const activeDiff = getDifficultyDef(progress.difficulty);

  const showToast = (msg: string) => {
    setFeedbackMsg(msg);
    window.setTimeout(() => {
      setFeedbackMsg((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  const handlePetAnimal = (id: string) => {
    audioEngine.unlock();
    audioEngine.playSfx('emote');
    const def = getAnimalDef(id);
    if (!pettedSet[id]) {
      setPettedSet((prev) => ({ ...prev, [id]: true }));
      onPetBonus(2);
      showToast(`${def.name}: "${def.quote}" (+2 Vàng vui vẻ!)`);
    } else {
      showToast(`${def.name}: "${def.quote}"`);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#131722] text-slate-100">
      {/* Clean Top Navigation Bar */}
      <header className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-[#191f2e] border-b-2 border-[#2d374e]">
        <div className="font-display font-bold text-base text-amber-300 whitespace-nowrap shrink-0">
          Biệt Đội Thú Cưng
        </div>

        <nav className="flex items-center gap-1 overflow-x-auto max-w-full" aria-label="Menu sảnh chính">
          {(
            [
              { id: 'stages', label: 'Màn Chơi', icon: Swords },
              { id: 'codex', label: 'Thư Mục', icon: Library },
              { id: 'gacha', label: 'Sự Kiện & Gacha', icon: Sparkles },
              { id: 'club', label: 'Club', icon: Flame },
              { id: 'minigame', label: 'Mini-Game', icon: Gamepad2 },
              { id: 'squad', label: 'Đội Hình', icon: Users },
              { id: 'shop', label: 'Cửa Hàng', icon: ShoppingBag },
              { id: 'rank', label: 'Xếp Hạng', icon: Trophy },
              { id: 'fun', label: 'Giải Trí', icon: Gift },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                data-testid={`nav-tab-${item.id}`}
                onClick={() => {
                  audioEngine.playSfx('click');
                  setTab(item.id);
                }}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-display font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex flex-wrap items-center gap-1.5 max-w-full">
          <div
            className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono-num whitespace-nowrap"
            aria-label="Tài nguyên hiện có"
          >
            <span className="inline-flex items-center gap-1 text-amber-300 font-bold" data-testid="camp-gold">
              <Coins className="w-3.5 h-3.5 text-amber-400" />
              {progress.gold}V
            </span>
            <span className="text-slate-600" aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 text-pink-300 font-bold" data-testid="camp-tickets">
              <Ticket className="w-3.5 h-3.5" />
              {progress.eventTickets ?? 0} Vé
            </span>
            <span className="text-slate-600" aria-hidden="true">·</span>
            <span className="text-emerald-300 font-semibold">
              LC {squadPower}
            </span>
          </div>

          <button
            type="button"
            onClick={onOpenAuth}
            data-testid="camp-auth-btn"
            aria-label="Tài khoản và lưu đám mây"
            className={`pixel-btn inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
              cloudStatus === 'synced'
                ? 'bg-emerald-950/90 border-emerald-500/60 text-emerald-300'
                : cloudStatus === 'unverified'
                  ? 'bg-amber-950/90 border-amber-500/60 text-amber-200'
                  : 'bg-slate-800 border-amber-400/60 text-amber-200'
            }`}
          >
            {accountLabel ? (
              <>
                <UserCheck className="w-3.5 h-3.5" />
                <span>{cloudStatus === 'synced' ? 'Cloud OK' : accountLabel}</span>
              </>
            ) : (
              <>
                <Cloud className="w-3.5 h-3.5 text-sky-400" />
                <span>Đăng nhập</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenGuide}
            aria-label="Hướng dẫn gameplay"
            className="pixel-btn inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 border border-slate-600 text-xs font-semibold text-sky-300 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5" />
            Hướng dẫn
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
            className="pixel-btn flex items-center justify-center w-8 h-8 rounded-lg bg-slate-800 border border-slate-600 text-amber-300 shrink-0 cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onExitToTitle}
            aria-label="Về màn hình tiêu đề"
            className="pixel-btn flex items-center justify-center w-8 h-8 rounded-lg bg-slate-800 border border-slate-600 text-slate-200 shrink-0 cursor-pointer"
          >
            <Home className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Feedback Banner */}
      {feedbackMsg && (
        <div className="bg-amber-500/15 border-b border-amber-500/40 px-6 py-2 text-center text-sm text-amber-200 font-medium">
          {feedbackMsg}
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-6 py-6 pb-20 space-y-6">
        {/* Active Squad Summary Strip (Clickable Cute Petting + Faction Synergies!) */}
        <section className="pixel-panel rounded-xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3 flex-wrap">
              <span className="font-display font-bold text-sm text-slate-300 mr-1">
                Đội hình ({progress.squad.length}/5):
              </span>
              {progress.squad.map((id, idx) => {
                const def = getAnimalDef(id);
                const owned = progress.owned[id];
                const stars = owned?.awakening ?? 0;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handlePetAnimal(id)}
                    title={`Nhấn để cưng nựng ${def.name}`}
                    className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 hover:border-amber-400 transition-colors cursor-pointer text-left"
                  >
                    <PixelSpriteImg spriteId={id} alt={def.name} size={34} />
                    <div className="leading-tight">
                      <div className="text-xs font-semibold text-slate-100 flex items-center gap-1">
                        {def.name}
                        {stars > 0 && (
                          <span className="text-[10px] text-amber-300 font-mono-num">★{stars}</span>
                        )}
                        {pettedSet[id] && <Heart className="w-3 h-3 text-rose-400 fill-rose-400" />}
                      </div>
                      <div className="text-[11px] text-amber-300 font-mono-num">
                        Phím [{idx + 1}] · Lv.{owned?.level ?? 1}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
            <div className="text-xs text-slate-400 font-mono-num">
              {ownedCount}/{ANIMALS.length} thú · Bánh Lv.{progress.petBiscuitLevel ?? 0} · Chạm thú cưng nựng (+2V)
            </div>
          </div>

          {squadSynergies.activeSynergies.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-800" data-testid="squad-synergies-strip">
              <span className="text-[11px] font-display font-bold text-slate-400">
                Cộng Hưởng Phe:
              </span>
              {squadSynergies.activeSynergies.map((syn) => (
                <span
                  key={syn.id}
                  style={{ borderColor: syn.accentColor, color: syn.accentColor }}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-900/90 border text-[11px] font-mono-num font-bold"
                >
                  {syn.name} ({syn.count}) · {syn.bonusText}
                </span>
              ))}
            </div>
          )}
        </section>

        {/* TAB 1: STAGES & ENDLESS TOWER */}
        {tab === 'stages' && (
          <section className="space-y-5">
            {/* Endless Tower Mode Highlight Card */}
            <div className="pixel-panel rounded-xl p-5 border-2 border-purple-500/60 bg-gradient-to-r from-[#1f1638] via-[#192038] to-[#13293d] flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-xl bg-slate-950/75 border-2 border-purple-400/60 flex items-center justify-center shrink-0">
                  <PixelSpriteImg spriteId="koi" alt="Tháp Vô Tận" size={52} />
                </div>
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-1.5 text-xs font-mono-num text-purple-300 font-bold">
                    <Compass className="w-3.5 h-3.5" />
                    CHẾ ĐỘ LEO THÁP · BẢNG XẾP HẠNG
                  </div>
                  <h2 className="font-display text-xl font-bold text-white">
                    Tháp Thử Thách Vô Tận
                  </h2>
                  <p className="text-xs text-slate-300 max-w-2xl">
                    Chinh phục liên tiếp vô hạn tầng quái vật & Boss đổi bản đồ ngẫu nhiên, nhận thêm Vàng theo từng tầng và ghi danh lên Bảng Xếp Hạng!
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0 w-full md:w-auto justify-between md:justify-end">
                <div className="text-right font-mono-num">
                  <div className="text-[11px] text-slate-400">Kỷ lục hiện tại</div>
                  <div className="text-base font-bold text-amber-300">
                    Tầng {progress.bestEndlessFloor ?? 0}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onStartEndless}
                  data-testid="start-endless-btn"
                  className="pixel-btn inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-purple-500 text-white font-display font-bold text-sm border-2 border-purple-200 cursor-pointer whitespace-nowrap"
                >
                  <Swords className="w-4 h-4" />
                  Leo Tháp Ngay
                </button>
              </div>
            </div>

            {/* Difficulty Selector Bar */}
            <div className="pixel-panel rounded-xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-base font-bold text-white">
                    Chế Độ Độ Khó Trận Đấu
                  </h2>
                  <p className="text-xs text-slate-300">{activeDiff.description}</p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {DIFFICULTIES.map((d) => {
                    const selected = d.id === activeDiff.id;
                    return (
                      <button
                        key={d.id}
                        type="button"
                        data-testid={`difficulty-${d.id}`}
                        onClick={() => {
                          audioEngine.playSfx('click');
                          onChangeDifficulty(d.id);
                          showToast(`Đã chuyển độ khó sang: ${d.name} (Thưởng ${d.rewardGoldMult}x Vàng)`);
                        }}
                        style={{
                          backgroundColor: selected ? d.bgColor : '#0f172a',
                          borderColor: selected ? d.borderColor : '#334155',
                          color: selected ? d.badgeColor : '#cbd5e1',
                        }}
                        className="px-3.5 py-2 rounded-lg border-2 text-xs font-display font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                      >
                        {d.name} · {d.rewardGoldMult}x Vàng
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <h1 className="font-display text-2xl font-bold text-amber-300">
                  Bản Đồ {STAGES.length} Màn Cốt Truyện
                </h1>
                <p className="text-sm text-slate-300 mt-0.5">
                  Mỗi màn có địa hình, Boss riêng và thưởng mở khóa Thẻ Bài + Vé Sự Kiện!
                </p>
              </div>
              <div className="text-xs text-slate-400 font-mono-num">
                Đã vượt {progress.clearedStages.length}/{STAGES.length} màn · Độ khó: {activeDiff.name}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {STAGES.map((stage) => {
                const unlocked = stage.id <= progress.highestUnlockedStage;
                const cleared = progress.clearedStages.includes(stage.id);
                const scaledReward = Math.round(stage.rewardGold * activeDiff.rewardGoldMult);
                return (
                  <article
                    key={stage.id}
                    className={`pixel-panel rounded-xl p-4 flex flex-col justify-between gap-4 ${
                      !unlocked ? 'opacity-65' : ''
                    }`}
                  >
                    <div className="space-y-3">
                      <StageBiomePreview stage={stage} />
                      <div>
                        <div className="text-xs text-slate-400 font-mono-num">
                          {stage.subtitle} · Đề nghị {stage.recommendedPower}
                        </div>
                        <h2 className="font-display text-lg font-bold text-slate-100 mt-0.5">
                          {stage.name}
                        </h2>
                        <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                          {stage.description}
                        </p>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-700/80 flex items-center justify-between gap-3">
                      <div className="text-xs font-mono-num text-amber-300">
                        <div>+{scaledReward} Vàng · +1 Vé</div>
                        {!cleared && (
                          <div className="text-emerald-300">Lần đầu +{stage.firstClearBonusGold} Vàng</div>
                        )}
                        {cleared && <div className="text-emerald-400">Đã chinh phục</div>}
                      </div>

                      <button
                        type="button"
                        disabled={!unlocked}
                        onClick={() => onStartStage(stage.id)}
                        data-testid={`start-stage-${stage.id}`}
                        className={`pixel-btn inline-flex items-center gap-2 px-4 py-2.5 rounded-lg font-display font-bold text-sm whitespace-nowrap shrink-0 cursor-pointer ${
                          unlocked
                            ? 'bg-emerald-500 text-slate-950 border border-emerald-200'
                            : 'bg-slate-800 text-slate-500 border border-slate-700'
                        }`}
                      >
                        {unlocked ? <Play className="w-4 h-4 fill-slate-950" /> : <Lock className="w-4 h-4" />}
                        {unlocked ? 'Vào Màn' : 'Chưa mở'}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {/* TAB 2: COLLECTION CODEX */}
        {tab === 'codex' && (
          <CollectionCodexPanel
            progress={progress}
            onGoToGacha={(sub) => {
              setGachaSubTab(sub);
              setTab('gacha');
            }}
          />
        )}

        {/* TAB 3: GACHA & LIMITED EVENTS */}
        {tab === 'gacha' && (
          <GachaHubPanel
            progress={progress}
            initialSubTab={gachaSubTab}
            onGachaPull={onGachaPull}
            onCardGachaPull={onCardGachaPull}
            onLimitedEventPull={onLimitedEventPull}
            onChiikawaEventPull={onChiikawaEventPull}
            onCraftBiscuit={onCraftBiscuit}
            onShowToast={showToast}
          />
        )}

        {/* TAB 4: SQUAD, FACTION SYNERGY & AWAKENING */}
        {tab === 'squad' && (
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="font-display text-2xl font-bold text-amber-300">
                  Quản Lý Đội Hình, Phe & Thức Tỉnh Sao
                </h1>
                <p className="text-sm text-slate-300">
                  Chọn tối đa 5 thú cùng Phe hoặc Đa Hệ để kích hoạt buff, dùng Vàng + Mảnh nâng cấp hoặc Thức Tỉnh ★1–★5 (Bánh Lv.{progress.petBiscuitLevel ?? 0}: +{(progress.petBiscuitLevel ?? 0) * 3}%).
                </p>
              </div>
              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-xs text-slate-400 hover:text-rose-300 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Chơi lại từ đầu
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-rose-300">Xóa tiến trình & nhận tiền ngẫu nhiên mới?</span>
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmReset(false);
                      onResetSave();
                    }}
                    className="px-3 py-1.5 rounded bg-rose-600 text-white text-xs font-bold cursor-pointer"
                  >
                    Xác nhận
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="px-3 py-1.5 rounded bg-slate-700 text-slate-200 text-xs cursor-pointer"
                  >
                    Hủy
                  </button>
                </div>
              )}
            </div>

            {squadSynergies.activeSynergies.length > 0 && (
              <div className="pixel-panel rounded-xl p-4 space-y-2 border border-emerald-500/40">
                <div className="font-display font-bold text-sm text-emerald-300">
                  Cộng Hưởng Phe Đang Kích Hoạt Trong Đội Hình
                </div>
                <div className="flex flex-wrap gap-2">
                  {squadSynergies.activeSynergies.map((syn) => (
                    <div
                      key={syn.id}
                      style={{ borderColor: syn.accentColor }}
                      className="px-3 py-1.5 rounded-lg bg-slate-900 border text-xs font-mono-num"
                    >
                      <span className="font-bold" style={{ color: syn.accentColor }}>
                        {syn.name} ({syn.count}):
                      </span>{' '}
                      <span className="text-slate-200">{syn.bonusText}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {ANIMALS.map((def) => {
                const owned = progress.owned[def.id];
                const inSquad = progress.squad.includes(def.id);
                const rc = RARITY_CONFIG[def.rarity];
                const faction = getFactionDef(def.factionId);

                if (!owned) {
                  return (
                    <div
                      key={def.id}
                      className="pixel-panel rounded-xl p-4 flex items-center gap-4 opacity-55"
                    >
                      <div className="w-16 h-16 rounded-lg bg-slate-900 border border-slate-700 flex items-center justify-center shrink-0">
                        <PixelSpriteImg spriteId={def.id} alt={def.name} size={52} animate={false} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-semibold flex flex-wrap items-center gap-1.5">
                          <span style={{ color: rc.color }}>{rc.label} · {def.roleLabel}</span>
                          <span className="text-[11px]" style={{ color: faction.accentColor }}>
                            · {faction.name}
                          </span>
                        </div>
                        <div className="font-display font-bold text-base text-slate-200">
                          {def.name}
                        </div>
                        <div className="text-xs text-slate-400 mt-1">
                          {def.unlockHint ??
                            `Chưa sở hữu — Quay Gacha hoặc mua tại Cửa Hàng (${def.shopPrice} Vàng).`}
                        </div>
                      </div>
                    </div>
                  );
                }

                const stars = owned.awakening ?? 0;
                const stats = computeAnimalStats(def, owned.level, progress.petBiscuitLevel ?? 0, stars);
                const lvCheck = canLevelUpAnimal(progress, def.id);
                const awakenCheck = canAwakenAnimal(progress, def.id);

                return (
                  <div
                    key={def.id}
                    className="pixel-panel rounded-xl p-4 flex flex-col justify-between gap-3"
                  >
                    <div className="flex items-start gap-4">
                      <div
                        className="w-18 h-18 rounded-xl border-2 flex items-center justify-center shrink-0"
                        style={{ backgroundColor: rc.bg, borderColor: rc.border }}
                      >
                        <PixelSpriteImg spriteId={def.id} alt={def.name} size={60} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <span className="text-xs font-semibold" style={{ color: rc.color }}>
                            {rc.label} · {def.roleLabel}
                          </span>
                          <span className="text-xs font-mono-num text-amber-300 font-bold">
                            Lv.{owned.level} · {owned.shards} Mảnh
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2 mt-0.5 flex-wrap">
                          <h3 className="font-display font-bold text-lg text-white flex items-center gap-2">
                            {def.name}
                            <span
                              className="text-[11px] font-mono-num px-2 py-0.5 rounded bg-slate-900 border"
                              style={{ borderColor: faction.borderColor, color: faction.accentColor }}
                            >
                              {faction.name}
                            </span>
                          </h3>
                          <div className="flex items-center gap-0.5 text-amber-300" aria-label={`Thức tỉnh ${stars} sao`}>
                            {Array.from({ length: MAX_AWAKENING }).map((_, sIdx) => (
                              <Star
                                key={sIdx}
                                className={`w-3.5 h-3.5 ${
                                  sIdx < stars ? 'fill-amber-400 text-amber-300' : 'text-slate-600'
                                }`}
                              />
                            ))}
                          </div>
                        </div>
                        <p className="text-xs text-slate-300 mt-1">
                          <span className="text-amber-300 font-semibold">{def.skillName}:</span> {def.skillDesc}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-5 gap-2 text-center bg-slate-900/90 rounded-lg p-2 text-xs font-mono-num border border-slate-800">
                      <div>
                        <div className="text-slate-400">HP</div>
                        <div className="text-emerald-300 font-bold">{stats.maxHp}</div>
                      </div>
                      <div>
                        <div className="text-slate-400">ATK</div>
                        <div className="text-rose-300 font-bold">{stats.atk}</div>
                      </div>
                      <div>
                        <div className="text-slate-400">DEF</div>
                        <div className="text-sky-300 font-bold">{stats.def}</div>
                      </div>
                      <div>
                        <div className="text-slate-400">Tốc</div>
                        <div className="text-amber-200 font-bold">{stats.attackSpeed}</div>
                      </div>
                      <div>
                        <div className="text-slate-400">Hồi chiêu</div>
                        <div className="text-purple-300 font-bold">{stats.skillCooldown}s</div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => onToggleSquad(def.id)}
                        disabled={!inSquad && progress.squad.length >= 5}
                        className={`pixel-btn inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-display font-bold cursor-pointer ${
                          inSquad
                            ? 'bg-emerald-600 text-white border border-emerald-300'
                            : 'bg-slate-700 text-slate-100 border border-slate-500'
                        }`}
                      >
                        {inSquad && <Check className="w-3.5 h-3.5" />}
                        {inSquad ? 'Đang ra trận' : 'Đưa vào đội'}
                      </button>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            onAwakenAnimal(def.id);
                            showToast(`Thức Tỉnh ${def.name} lên ${stars + 1}★ thành công!`);
                          }}
                          disabled={!awakenCheck.ok}
                          data-testid={`awaken-${def.id}`}
                          title={awakenCheck.reason ?? `Thức Tỉnh tăng mạnh HP, ATK, Chí mạng & Giảm hồi chiêu`}
                          className={`pixel-btn inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-display font-bold border cursor-pointer ${
                            stars >= MAX_AWAKENING
                              ? 'bg-purple-950/60 border-purple-400 text-purple-200'
                              : awakenCheck.ok
                                ? 'bg-fuchsia-500 text-slate-950 border-fuchsia-200'
                                : 'bg-slate-800 text-slate-400 border-slate-600'
                          }`}
                        >
                          <Star className="w-3.5 h-3.5 fill-current" />
                          {stars >= MAX_AWAKENING
                            ? `Tối đa ${MAX_AWAKENING}★`
                            : `Thức Tỉnh ★${stars + 1} (${awakenCheck.shardCost}M + ${awakenCheck.goldCost}V)`}
                        </button>

                        <button
                          type="button"
                          onClick={() => onLevelUpAnimal(def.id)}
                          disabled={!lvCheck.ok}
                          data-testid={`levelup-${def.id}`}
                          className="pixel-btn inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-amber-500 text-slate-950 text-xs font-display font-bold border border-amber-200 cursor-pointer"
                        >
                          <ArrowUpCircle className="w-4 h-4" />
                          Lv.{owned.level + 1} ({lvCheck.goldCost}V
                          {lvCheck.shardCost > 0 ? `+${lvCheck.shardCost}M` : ''})
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* TAB 5: SHOP */}
        {tab === 'shop' && (
          <section className="space-y-4">
            <div>
              <h1 className="font-display text-2xl font-bold text-amber-300">
                Cửa Hàng Chiêu Mộ Thú Cưng
              </h1>
              <p className="text-sm text-slate-300">
                Dùng Vàng kiếm được từ các màn chơi để chiêu mộ thú cưng thường/hiếm hoặc mua thêm Mảnh nâng cấp. Thú Giới Hạn chỉ mở tại Sự Kiện!
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {ANIMALS.map((def) => {
                const owned = progress.owned[def.id];
                const rc = RARITY_CONFIG[def.rarity];
                const isLimited = def.rarity === 'limited' || def.shopPrice <= 0;
                const isChiikawa = def.id === 'chiikawa' || def.id === 'hachiware' || def.id === 'usagi';
                const canAfford = !isLimited && progress.gold >= def.shopPrice;

                return (
                  <div
                    key={def.id}
                    className="pixel-panel rounded-xl p-4 flex flex-col justify-between gap-3"
                  >
                    <div className="flex items-center gap-3.5">
                      <div
                        className="w-16 h-16 rounded-xl border-2 flex items-center justify-center shrink-0"
                        style={{ backgroundColor: rc.bg, borderColor: rc.border }}
                      >
                        <PixelSpriteImg spriteId={def.id} alt={def.name} size={56} />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold" style={{ color: rc.color }}>
                          {rc.label} · {def.roleLabel}
                        </div>
                        <h3 className="font-display font-bold text-base text-white truncate">
                          {def.name}
                        </h3>
                        <div className="text-xs text-slate-400 italic mt-0.5">"{def.quote}"</div>
                      </div>
                    </div>

                    <div className="text-xs text-slate-300 bg-slate-900/75 rounded-lg p-2.5 border border-slate-800">
                      <span className="text-amber-300 font-semibold">{def.skillName}:</span> {def.skillDesc}
                    </div>

                    <div className="flex items-center justify-between pt-1 gap-2">
                      <span className="text-xs font-mono-num text-slate-300">
                        {owned ? `Đã có Lv.${owned.level} (${owned.shards} Mảnh)` : 'Chưa mở khóa'}
                      </span>
                      {isLimited ? (
                        <button
                          type="button"
                          onClick={() => {
                            setGachaSubTab(isChiikawa ? 'chiikawa' : 'limited');
                            setTab('gacha');
                          }}
                          className="pixel-btn inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-pink-400 text-slate-950 text-xs font-display font-bold cursor-pointer whitespace-nowrap"
                        >
                          Chỉ từ Sự Kiện
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={!canAfford}
                          onClick={() => {
                            onBuyAnimal(def.id);
                            showToast(
                              owned
                                ? `Đã mua thêm Mảnh cho ${def.name}!`
                                : `Chiêu mộ thành công ${def.name}!`
                            );
                          }}
                          data-testid={`shop-buy-${def.id}`}
                          className="pixel-btn inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-500 text-slate-950 text-xs font-display font-bold cursor-pointer whitespace-nowrap"
                        >
                          <Coins className="w-3.5 h-3.5" />
                          {owned ? 'Mua Mảnh' : 'Mua'} · {def.shopPrice} Vàng
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* TAB 6: CLUB CO-OP BOSS RAID */}
        {tab === 'club' && (
          <ClubRaidHub
            progress={progress}
            initialClubCode={selectedClubCode}
            onConsumeClubCode={() => setSelectedClubCode(undefined)}
            onUpdatePlayerName={onUpdatePlayerName}
            onRaidVictoryReward={onRaidVictoryReward}
            onExitToLobby={() => setTab('stages')}
          />
        )}

        {/* TAB 7: 1-4P MINI-GAME */}
        {tab === 'minigame' && (
          <MiniGameArena
            progress={progress}
            onClaimMiniGameReward={onMiniGameReward}
            onShowToast={showToast}
          />
        )}

        {/* TAB 8: LEADERBOARD */}
        {tab === 'rank' && <LeaderboardPanel currentPlayerId={playerId} />}

        {/* TAB 9: FUN WHEEL, DAILY CHECK-IN, QUESTS & CARDS */}
        {tab === 'fun' && (
          <FunFeaturesPanel
            progress={progress}
            onSpinWheel={onSpinWheel}
            onClaimQuest={onClaimQuest}
            onClaimDailyCheckIn={onClaimDailyCheckIn}
          />
        )}
      </main>

      {/* Real-time World Chat Floating Drawer */}
      <WorldChatPanel
        playerName={progress.playerName}
        avatarId={progress.squad[0] ?? 'shiba'}
        onJoinClubFromWorld={(code) => {
          setSelectedClubCode(code);
          setTab('club');
        }}
      />
    </div>
  );
}

