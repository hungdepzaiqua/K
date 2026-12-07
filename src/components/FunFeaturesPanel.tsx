import { useState } from 'react';
import { CalendarCheck, CheckCircle2, Coins, Gem, Gift, Layers, ShoppingBag, Sparkles, Trophy } from 'lucide-react';
import { POWER_CARDS, RARITY_CONFIG, STARTER_CARD_IDS } from '../game/data';
import {
  DAILY_CHECKIN_REWARDS,
  FUN_QUESTS,
  LUCKY_WHEEL_COST,
  LUCKY_WHEEL_PRIZES,
  PlayerProgress,
  WheelPrize,
  getLocalDateKey,
} from '../game/rules';
import { getCardPixelSpriteDataUrl } from '../game/pixelSprites';
import { audioEngine } from '../game/audioEngine';

interface FunFeaturesPanelProps {
  progress: PlayerProgress;
  onSpinWheel: () => { prizeIndex: number; prize: WheelPrize; detailText: string; error?: string };
  onClaimQuest: (questId: string) => void;
  onClaimDailyCheckIn: () => {
    rewardGold: number;
    rewardSpins: number;
    streak: number;
    error?: string;
  };
  onGoToShop?: () => void;
}

export function FunFeaturesPanel({
  progress,
  onSpinWheel,
  onClaimQuest,
  onClaimDailyCheckIn,
  onGoToShop,
}: FunFeaturesPanelProps) {
  const [subTab, setSubTab] = useState<'wheel_quests' | 'cards'>('wheel_quests');
  const [spinning, setSpinning] = useState(false);
  const [rotationDeg, setRotationDeg] = useState(0);
  const [prizeBanner, setPrizeBanner] = useState<string | null>(null);
  const [checkInNote, setCheckInNote] = useState<string | null>(null);

  const freeSpins = progress.freeWheelSpins ?? 0;
  const canSpin = !spinning && (freeSpins > 0 || progress.gold >= LUCKY_WHEEL_COST);

  const todayKey = getLocalDateKey();
  const checkedToday = (progress.lastDailyCheckIn ?? '') === todayKey;
  const streak = progress.dailyStreak ?? 0;

  const handleSpin = () => {
    if (!canSpin) return;
    audioEngine.unlock();
    const res = onSpinWheel();
    if (res.error) {
      setPrizeBanner(res.error);
      return;
    }

    setSpinning(true);
    setPrizeBanner(null);

    const sliceDeg = 360 / LUCKY_WHEEL_PRIZES.length;
    const targetSliceAngle = 360 - (res.prizeIndex * sliceDeg + sliceDeg / 2);
    const nextRot = rotationDeg + 1080 + ((targetSliceAngle - (rotationDeg % 360) + 360) % 360);
    setRotationDeg(nextRot);

    let ticks = 0;
    const tickTimer = window.setInterval(() => {
      ticks++;
      audioEngine.playSfx('wheel_tick');
      if (ticks >= 12) window.clearInterval(tickTimer);
    }, 170);

    window.setTimeout(() => {
      setSpinning(false);
      setPrizeBanner(res.detailText);
      audioEngine.playSfx('gacha_win');
    }, 2200);
  };

  const handleDailyCheckIn = () => {
    audioEngine.unlock();
    const res = onClaimDailyCheckIn();
    if (res.error) {
      setCheckInNote(res.error);
      return;
    }
    audioEngine.playSfx('quest_claim');
    setCheckInNote(
      `Điểm danh Ngày ${res.streak} thành công! Nhận +${res.rewardGold} Vàng${
        res.rewardSpins > 0 ? ` và +${res.rewardSpins} lượt Quay miễn phí!` : '!'
      }`
    );
  };

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-amber-300">
            Góc Giải Trí · Điểm Danh, Vòng Quay & Kho Thẻ
          </h1>
          <p className="text-sm text-slate-300">
            Điểm danh 7 ngày nhận quà, thử vận may Vòng Quay và xem hình minh họa {POWER_CARDS.length} Thẻ Bài chiến thuật 128-Bit.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-900 border border-slate-700">
          <button
            type="button"
            onClick={() => setSubTab('wheel_quests')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-display font-bold cursor-pointer ${
              subTab === 'wheel_quests' ? 'bg-amber-500 text-slate-950' : 'text-slate-300'
            }`}
          >
            <Gift className="w-3.5 h-3.5 inline mr-1.5" />
            Quà & Nhiệm Vụ
          </button>
          <button
            type="button"
            onClick={() => setSubTab('cards')}
            data-testid="cards-codex-tab"
            className={`px-3.5 py-1.5 rounded-md text-xs font-display font-bold cursor-pointer ${
              subTab === 'cards' ? 'bg-amber-500 text-slate-950' : 'text-slate-300'
            }`}
          >
            <Layers className="w-3.5 h-3.5 inline mr-1.5" />
            Kho Thẻ Bài ({POWER_CARDS.length})
          </button>
        </div>
      </div>

      {subTab === 'wheel_quests' ? (
        <div className="space-y-6">
          {/* 7-DAY DAILY CHECK-IN */}
          <div className="pixel-panel rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <CalendarCheck className="w-5 h-5 text-emerald-400" />
                <div>
                  <h2 className="font-display text-lg font-bold text-white">
                    Điểm Danh 7 Ngày Nhận Quà
                  </h2>
                  <p className="text-xs text-slate-300">
                    Chuỗi điểm danh hiện tại: <strong className="text-amber-300">{streak}/7 ngày</strong>
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={checkedToday}
                onClick={handleDailyCheckIn}
                data-testid="daily-checkin-btn"
                className={`pixel-btn inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-display font-bold text-xs border-2 ${
                  checkedToday
                    ? 'bg-slate-800 text-emerald-300 border-emerald-500/40 cursor-default'
                    : 'bg-emerald-500 text-slate-950 border-emerald-200 cursor-pointer'
                }`}
              >
                <CheckCircle2 className="w-4 h-4" />
                {checkedToday ? 'Đã Điểm Danh Hôm Nay' : 'Điểm Danh Nhận Quà'}
              </button>
            </div>

            {checkInNote && (
              <div className="px-3.5 py-2 rounded-lg bg-emerald-500/15 border border-emerald-500/50 text-xs text-emerald-200 font-medium">
                {checkInNote}
              </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
              {DAILY_CHECKIN_REWARDS.map((r) => {
                const claimedDay = streak >= r.day;
                const isNextDay = !checkedToday && (streak % 7) + 1 === r.day;
                return (
                  <div
                    key={r.day}
                    className={`rounded-lg p-3 border text-center space-y-1 ${
                      claimedDay
                        ? 'bg-emerald-950/60 border-emerald-500/60'
                        : isNextDay
                        ? 'bg-amber-500/15 border-amber-400'
                        : 'bg-slate-900 border-slate-700'
                    }`}
                  >
                    <div className="text-[11px] font-mono-num text-slate-300 font-bold">
                      Ngày {r.day}
                    </div>
                    <div className="font-display font-bold text-xs text-amber-300">{r.label}</div>
                    <div className="text-[10px] text-emerald-300 font-semibold">
                      {claimedDay ? 'Đã nhận' : isNextDay ? 'Hôm nay' : 'Sắp tới'}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* LUCKY WHEEL */}
            <div className="pixel-panel rounded-xl p-6 flex flex-col items-center gap-5">
              <div className="text-center">
                <h2 className="font-display text-xl font-bold text-white">
                  Vòng Quay May Mắn Thú Cưng
                </h2>
                <p className="text-xs text-slate-300 mt-1">
                  Mỗi lần qua màn nhận +1 lượt quay miễn phí!
                </p>
              </div>

              <div className="relative w-64 h-64 flex items-center justify-center">
                <div
                  className="absolute -top-2 z-20 w-0 h-0 border-l-[12px] border-r-[12px] border-t-[20px] border-l-transparent border-r-transparent border-t-amber-300 drop-shadow"
                  aria-hidden="true"
                />

                <svg
                  viewBox="0 0 200 200"
                  className="w-60 h-60 drop-shadow-[0_6px_0_rgba(0,0,0,0.6)]"
                  style={{
                    transform: `rotate(${rotationDeg}deg)`,
                    transition: spinning ? 'transform 2.2s cubic-bezier(0.16, 1, 0.3, 1)' : 'none',
                  }}
                >
                  {LUCKY_WHEEL_PRIZES.map((p, idx) => {
                    const n = LUCKY_WHEEL_PRIZES.length;
                    const a0 = ((idx * 360) / n - 90) * (Math.PI / 180);
                    const a1 = (((idx + 1) * 360) / n - 90) * (Math.PI / 180);
                    const x0 = 100 + 92 * Math.cos(a0);
                    const y0 = 100 + 92 * Math.sin(a0);
                    const x1 = 100 + 92 * Math.cos(a1);
                    const y1 = 100 + 92 * Math.sin(a1);
                    const midAngle = ((idx + 0.5) * 360) / n;
                    return (
                      <g key={p.id}>
                        <path
                          d={`M 100 100 L ${x0} ${y0} A 92 92 0 0 1 ${x1} ${y1} Z`}
                          fill={p.color}
                          stroke="#131722"
                          strokeWidth="2.5"
                        />
                        <text
                          x="100"
                          y="40"
                          fill="#0f172a"
                          fontSize="7.6"
                          fontWeight="800"
                          fontFamily="Bricolage Grotesque, sans-serif"
                          textAnchor="middle"
                          transform={`rotate(${midAngle} 100 100)`}
                        >
                          {p.label}
                        </text>
                      </g>
                    );
                  })}
                  <circle cx="100" cy="100" r="18" fill="#1e293b" stroke="#fbbf24" strokeWidth="4" />
                </svg>
              </div>

              {prizeBanner && (
                <div className="px-4 py-2 rounded-lg bg-amber-500/20 border border-amber-400 text-sm font-display font-bold text-amber-200">
                  {prizeBanner}
                </div>
              )}

              <button
                type="button"
                disabled={!canSpin}
                onClick={handleSpin}
                data-testid="spin-wheel-btn"
                className="pixel-btn inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-amber-500 text-slate-950 font-display font-bold text-sm border-2 border-amber-200 cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                {spinning
                  ? 'Đang quay...'
                  : freeSpins > 0
                  ? `Quay Miễn Phí (${freeSpins} lượt)`
                  : `Quay Ngay · ${LUCKY_WHEEL_COST} Vàng`}
              </button>
            </div>

            {/* FUN QUESTS (ONLY SOURCE OF RUBY!) */}
            <div className="pixel-panel rounded-xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <Trophy className="w-5 h-5 text-amber-400" />
                    <h2 className="font-display text-xl font-bold text-white">
                      Nhiệm Vụ Nhận Vàng & Ruby
                    </h2>
                  </div>
                  <p className="text-xs text-rose-300 mt-0.5">
                    Hoàn thành nhiệm vụ là cách duy nhất để kiếm <strong className="text-rose-200">Ruby</strong>!
                  </p>
                </div>

                {onGoToShop && (
                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.playSfx('click');
                      onGoToShop();
                    }}
                    className="pixel-btn inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-500/20 border border-rose-400/60 text-rose-200 text-xs font-display font-bold cursor-pointer"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    Đổi Quà Ruby
                  </button>
                )}
              </div>

              <div className="space-y-3 max-h-[460px] overflow-y-auto pr-1">
                {[...FUN_QUESTS]
                  .sort((a, b) => {
                    const claimedSet = new Set(progress.claimedQuests ?? []);
                    const aClaimed = claimedSet.has(a.id);
                    const bClaimed = claimedSet.has(b.id);
                    if (aClaimed !== bClaimed) return aClaimed ? 1 : -1;
                    const aDone = a.metric(progress) >= a.target;
                    const bDone = b.metric(progress) >= b.target;
                    if (aDone !== bDone) return aDone ? -1 : 1;
                    return 0;
                  })
                  .map((q) => {
                    const cur = Math.min(q.target, q.metric(progress));
                    const done = cur >= q.target;
                    const claimed = (progress.claimedQuests ?? []).includes(q.id);
                    return (
                      <div
                        key={q.id}
                        className={`p-3.5 rounded-xl bg-slate-900 border flex items-center justify-between gap-4 ${
                          done && !claimed ? 'border-emerald-400/70' : 'border-slate-700'
                        }`}
                      >
                        <div className="space-y-1 flex-1 min-w-0">
                          <div className="font-display font-bold text-sm text-white">{q.title}</div>
                          <div className="text-xs text-slate-300">{q.desc}</div>
                          <div className="text-xs font-mono-num flex flex-wrap items-center gap-x-2.5 gap-y-1">
                            <span className="text-sky-300">Tiến độ: {cur}/{q.target}</span>
                            <span className="text-amber-300 font-bold">+{q.rewardGold} Vàng</span>
                            <span className="inline-flex items-center gap-1 text-rose-300 font-bold">
                              <Gem className="w-3 h-3 text-rose-400" />+{q.rewardRuby} Ruby
                            </span>
                          </div>
                        </div>

                        {claimed ? (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-400 shrink-0">
                            <CheckCircle2 className="w-4 h-4" />
                            Đã nhận
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={!done}
                            onClick={() => {
                              audioEngine.playSfx('quest_claim');
                              onClaimQuest(q.id);
                            }}
                            data-testid={`claim-quest-${q.id}`}
                            className={`pixel-btn inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-display font-bold shrink-0 cursor-pointer ${
                              done
                                ? 'bg-emerald-500 text-slate-950 border border-emerald-200'
                                : 'bg-slate-800 text-slate-500 border border-slate-700'
                            }`}
                          >
                            <Coins className="w-3.5 h-3.5" />
                            Nhận
                          </button>
                        )}
                      </div>
                    );
                  })}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {POWER_CARDS.map((card) => {
            const rc = RARITY_CONFIG[card.rarity];
            const cardArtUrl = getCardPixelSpriteDataUrl(card.iconKind, 4);
            const isUnlocked = (progress.unlockedCards ?? STARTER_CARD_IDS).includes(card.id);
            const unlockHint = card.starter
              ? 'Thẻ khởi đầu'
              : card.unlockStageId
                ? `Vượt Màn ${card.unlockStageId} hoặc Gacha Thẻ`
                : 'Chỉ từ Gacha Thẻ Bài';
            return (
              <div
                key={card.id}
                className={`rounded-xl p-4 border-2 flex items-center gap-4 ${
                  isUnlocked ? '' : 'opacity-65'
                }`}
                style={{
                  backgroundColor: isUnlocked ? rc.bg : '#181e2c',
                  borderColor: isUnlocked ? rc.border : '#334155',
                }}
              >
                <div className="w-16 h-16 rounded-lg bg-slate-950/75 border border-white/15 flex items-center justify-center shrink-0">
                  {cardArtUrl && (
                    <img
                      src={cardArtUrl}
                      alt={card.name}
                      className={`w-14 h-14 object-contain ${isUnlocked ? '' : 'grayscale opacity-50'}`}
                    />
                  )}
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center justify-between text-[11px] font-mono-num">
                    <span className="font-bold" style={{ color: rc.color }}>
                      {rc.label} · {card.category}
                    </span>
                    <span className={isUnlocked ? 'text-emerald-300 font-bold' : 'text-slate-400 font-bold'}>
                      {isUnlocked ? 'Đã mở' : 'Chưa mở'}
                    </span>
                  </div>
                  <h3 className="font-display font-bold text-base text-white">{card.name}</h3>
                  <p className="text-xs text-slate-200 leading-relaxed">{card.description}</p>
                  {!isUnlocked && (
                    <div className="text-[11px] text-amber-300 font-mono-num">{unlockHint}</div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
