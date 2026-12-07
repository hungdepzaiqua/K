import { ANIMALS, DifficultyId, POWER_CARDS, STAGES, STARTER_CARD_IDS } from './data';
import { OwnedAnimalState, PlayerProgress, createInitialProgress } from './rules';

export const CLOUD_SAVE_SCHEMA_VERSION = 1;

const VALID_ANIMAL_IDS = new Set(ANIMALS.map((a) => a.id));
const VALID_CARD_IDS = new Set(POWER_CARDS.map((c) => c.id));
const VALID_DIFFICULTIES = new Set<DifficultyId>(['normal', 'hard', 'nightmare', 'hell']);

export interface CloudPlayerSaveFields {
  ownerId: string;
  playerName: string;
  gold: number;
  ruby: number;
  startingLuckyGold: number;
  pityCounter: number;
  highestUnlockedStage: number;
  clearedStages: number[];
  owned: Record<string, OwnedAnimalState>;
  squad: string[];
  totalKills: number;
  totalGachaRolls: number;
  freeWheelSpins: number;
  claimedQuests: string[];
  clubBossKills: number;
  bestEndlessFloor: number;
  lastDailyCheckIn: string;
  dailyStreak: number;
  difficulty: DifficultyId;
  unlockedCards: string[];
  eventRolls: number;
  eventTickets: number;
  junkScrap: number;
  petBiscuitLevel: number;
  rankPoints: number;
  pvpWins: number;
  pvpLosses: number;
  schemaVersion: number;
}

function clampInt(val: unknown, min: number, max: number, fallback: number): number {
  const num = typeof val === 'number' && Number.isFinite(val) ? Math.floor(val) : fallback;
  return Math.max(min, Math.min(max, num));
}

export function sanitizeDisplayName(raw: string | null | undefined, fallback = 'Chỉ Huy Pixel'): string {
  const cleaned = (raw ?? '').trim().replace(/\s+/g, ' ').slice(0, 40);
  return cleaned.length >= 1 ? cleaned : fallback;
}

export function sanitizeProgressForCloud(
  progress: PlayerProgress,
  ownerId: string
): CloudPlayerSaveFields {
  const owned: Record<string, OwnedAnimalState> = {};
  const ownedEntries = Object.entries(progress.owned ?? {}).slice(0, 50);
  for (const [id, state] of ownedEntries) {
    if (!VALID_ANIMAL_IDS.has(id) || !state) continue;
    owned[id] = {
      id,
      level: clampInt(state.level, 1, 99, 1),
      shards: clampInt(state.shards, 0, 99999, 0),
      awakening: clampInt(state.awakening, 0, 5, 0),
    };
  }
  if (Object.keys(owned).length === 0) {
    owned.shiba = { id: 'shiba', level: 1, shards: 0 };
  }

  const squad = (progress.squad ?? [])
    .filter((id) => typeof id === 'string' && Boolean(owned[id]))
    .slice(0, 5);
  if (squad.length === 0) {
    squad.push(Object.keys(owned)[0]);
  }

  const clearedStages = Array.from(
    new Set(
      (progress.clearedStages ?? [])
        .map((n) => clampInt(n, 1, STAGES.length, 0))
        .filter((n) => n >= 1)
    )
  ).slice(0, 50);

  const claimedQuests = Array.from(
    new Set(
      (progress.claimedQuests ?? [])
        .filter((q): q is string => typeof q === 'string' && q.trim().length > 0)
        .map((q) => q.trim().slice(0, 64))
    )
  ).slice(0, 50);

  const rawDifficulty = progress.difficulty;
  const difficulty: DifficultyId = VALID_DIFFICULTIES.has(rawDifficulty) ? rawDifficulty : 'normal';

  const unlockedCards = Array.from(
    new Set([
      ...STARTER_CARD_IDS,
      ...(progress.unlockedCards ?? [])
        .filter((id): id is string => typeof id === 'string' && VALID_CARD_IDS.has(id))
        .map((id) => id.slice(0, 48)),
    ])
  ).slice(0, 50);

  return {
    ownerId,
    playerName: sanitizeDisplayName(progress.playerName, 'Chỉ Huy Pixel'),
    gold: clampInt(progress.gold, 0, 100_000_000, 0),
    ruby: clampInt(progress.ruby, 0, 1_000_000, 0),
    startingLuckyGold: clampInt(progress.startingLuckyGold, 0, 10_000, 150),
    pityCounter: clampInt(progress.pityCounter, 0, 1_000, 0),
    highestUnlockedStage: clampInt(progress.highestUnlockedStage, 1, 50, 1),
    clearedStages,
    owned,
    squad,
    totalKills: clampInt(progress.totalKills, 0, 100_000_000, 0),
    totalGachaRolls: clampInt(progress.totalGachaRolls, 0, 10_000_000, 0),
    freeWheelSpins: clampInt(progress.freeWheelSpins, 0, 10_000, 0),
    claimedQuests,
    clubBossKills: clampInt(progress.clubBossKills, 0, 10_000_000, 0),
    bestEndlessFloor: clampInt(progress.bestEndlessFloor, 0, 999, 0),
    lastDailyCheckIn:
      typeof progress.lastDailyCheckIn === 'string'
        ? progress.lastDailyCheckIn.trim().slice(0, 16)
        : '',
    dailyStreak: clampInt(progress.dailyStreak, 0, 365, 0),
    difficulty,
    unlockedCards,
    eventRolls: clampInt(progress.eventRolls, 0, 10_000_000, 0),
    eventTickets: clampInt(progress.eventTickets, 0, 100_000, 0),
    junkScrap: clampInt(progress.junkScrap, 0, 1_000_000, 0),
    petBiscuitLevel: clampInt(progress.petBiscuitLevel, 0, 100, 0),
    rankPoints: clampInt(progress.rankPoints, 0, 99_999, 1000),
    pvpWins: clampInt(progress.pvpWins, 0, 1_000_000, 0),
    pvpLosses: clampInt(progress.pvpLosses, 0, 1_000_000, 0),
    schemaVersion: CLOUD_SAVE_SCHEMA_VERSION,
  };
}

export function hydrateProgressFromCloud(
  raw: Record<string, unknown>,
  fallback: PlayerProgress = createInitialProgress()
): PlayerProgress {
  const sanitized = sanitizeProgressForCloud(
    {
      ...fallback,
      playerName: typeof raw.playerName === 'string' ? raw.playerName : fallback.playerName,
      gold: typeof raw.gold === 'number' ? raw.gold : fallback.gold,
      ruby: typeof raw.ruby === 'number' ? raw.ruby : fallback.ruby,
      startingLuckyGold:
        typeof raw.startingLuckyGold === 'number' ? raw.startingLuckyGold : fallback.startingLuckyGold,
      pityCounter: typeof raw.pityCounter === 'number' ? raw.pityCounter : fallback.pityCounter,
      highestUnlockedStage:
        typeof raw.highestUnlockedStage === 'number'
          ? raw.highestUnlockedStage
          : fallback.highestUnlockedStage,
      clearedStages: Array.isArray(raw.clearedStages)
        ? (raw.clearedStages as number[])
        : fallback.clearedStages,
      owned:
        raw.owned && typeof raw.owned === 'object' && !Array.isArray(raw.owned)
          ? (raw.owned as Record<string, OwnedAnimalState>)
          : fallback.owned,
      squad: Array.isArray(raw.squad) ? (raw.squad as string[]) : fallback.squad,
      totalKills: typeof raw.totalKills === 'number' ? raw.totalKills : fallback.totalKills,
      totalGachaRolls:
        typeof raw.totalGachaRolls === 'number' ? raw.totalGachaRolls : fallback.totalGachaRolls,
      freeWheelSpins:
        typeof raw.freeWheelSpins === 'number' ? raw.freeWheelSpins : fallback.freeWheelSpins,
      claimedQuests: Array.isArray(raw.claimedQuests)
        ? (raw.claimedQuests as string[])
        : fallback.claimedQuests,
      clubBossKills:
        typeof raw.clubBossKills === 'number' ? raw.clubBossKills : fallback.clubBossKills,
      bestEndlessFloor:
        typeof raw.bestEndlessFloor === 'number' ? raw.bestEndlessFloor : fallback.bestEndlessFloor,
      lastDailyCheckIn:
        typeof raw.lastDailyCheckIn === 'string' ? raw.lastDailyCheckIn : fallback.lastDailyCheckIn,
      dailyStreak:
        typeof raw.dailyStreak === 'number' ? raw.dailyStreak : fallback.dailyStreak,
      difficulty:
        typeof raw.difficulty === 'string' ? (raw.difficulty as DifficultyId) : fallback.difficulty,
      unlockedCards: Array.isArray(raw.unlockedCards)
        ? (raw.unlockedCards as string[])
        : fallback.unlockedCards,
      eventRolls: typeof raw.eventRolls === 'number' ? raw.eventRolls : fallback.eventRolls,
      eventTickets:
        typeof raw.eventTickets === 'number' ? raw.eventTickets : fallback.eventTickets,
      junkScrap: typeof raw.junkScrap === 'number' ? raw.junkScrap : fallback.junkScrap,
      petBiscuitLevel:
        typeof raw.petBiscuitLevel === 'number' ? raw.petBiscuitLevel : fallback.petBiscuitLevel,
      rankPoints:
        typeof raw.rankPoints === 'number' ? raw.rankPoints : (fallback.rankPoints ?? 1000),
      pvpWins: typeof raw.pvpWins === 'number' ? raw.pvpWins : (fallback.pvpWins ?? 0),
      pvpLosses: typeof raw.pvpLosses === 'number' ? raw.pvpLosses : (fallback.pvpLosses ?? 0),
    },
    'hydrated'
  );

  return {
    playerName: sanitized.playerName,
    gold: sanitized.gold,
    ruby: sanitized.ruby,
    startingLuckyGold: sanitized.startingLuckyGold,
    pityCounter: sanitized.pityCounter,
    highestUnlockedStage: sanitized.highestUnlockedStage,
    clearedStages: sanitized.clearedStages,
    owned: sanitized.owned,
    squad: sanitized.squad,
    totalKills: sanitized.totalKills,
    totalGachaRolls: sanitized.totalGachaRolls,
    freeWheelSpins: sanitized.freeWheelSpins,
    claimedQuests: sanitized.claimedQuests,
    clubBossKills: sanitized.clubBossKills,
    bestEndlessFloor: sanitized.bestEndlessFloor,
    lastDailyCheckIn: sanitized.lastDailyCheckIn,
    dailyStreak: sanitized.dailyStreak,
    difficulty: sanitized.difficulty,
    unlockedCards: sanitized.unlockedCards,
    eventRolls: sanitized.eventRolls,
    eventTickets: sanitized.eventTickets,
    junkScrap: sanitized.junkScrap,
    petBiscuitLevel: sanitized.petBiscuitLevel,
    rankPoints: sanitized.rankPoints,
    pvpWins: sanitized.pvpWins,
    pvpLosses: sanitized.pvpLosses,
  };
}

export function mapAuthErrorMessage(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code)
      : '';
  const host =
    typeof window !== 'undefined' && window.location?.hostname
      ? window.location.hostname
      : 'tên miền hiện tại';
  switch (code) {
    case 'auth/email-already-in-use':
      return 'Email này đã có tài khoản rồi. Hãy chuyển sang tab Đăng Nhập!';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Email hoặc mật khẩu chưa đúng. Vui lòng kiểm tra lại.';
    case 'auth/weak-password':
      return 'Mật khẩu quá ngắn, cần ít nhất 6 ký tự.';
    case 'auth/invalid-email':
      return 'Định dạng email không hợp lệ.';
    case 'auth/unauthorized-domain':
      return `Tên miền "${host}" chưa được cấp phép trong Firebase Console (Authentication → Settings → Authorized domains). Hãy thêm "${host}" vào danh sách đó để đăng nhập được!`;
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'Bạn đã đóng cửa sổ đăng nhập Google trước khi hoàn tất.';
    case 'auth/popup-blocked':
      return 'Trình duyệt đã chặn cửa sổ bật lên. Vui lòng cho phép popup để đăng nhập Google.';
    case 'auth/operation-not-allowed':
    case 'auth/admin-restricted-operation':
    case 'auth/configuration-not-found':
      return 'Đăng nhập Email/Mật khẩu chưa được bật trong Firebase Console. Bạn có thể bấm nút "Đăng nhập bằng Google" bên trên hoặc bật Email/Password trong Firebase Console!';
    case 'auth/too-many-requests':
      return 'Bạn thao tác hơi nhanh. Vui lòng đợi một chút rồi thử lại.';
    case 'auth/network-request-failed':
      return 'Lỗi kết nối mạng. Vui lòng kiểm tra Internet.';
    default:
      return error instanceof Error ? error.message : 'Đăng nhập thất bại. Vui lòng thử lại.';
  }
}
