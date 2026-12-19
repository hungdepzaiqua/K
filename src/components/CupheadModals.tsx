import {
  BOSSES,
  CHARM_ORDER,
  CHARMS,
  WEAPON_ORDER,
  WEAPONS,
  type BossId,
  type CharmId,
  type DifficultyMode,
  type RankGrade,
  type WeaponId,
} from '../game/cupheadData';
import { computeBossProgressRatio } from '../game/cupheadRules';

export interface RunResultSnapshot {
  outcome: 'victory' | 'defeat';
  bossId: BossId;
  elapsedSec: number;
  hpRemaining: number;
  maxHp: number;
  parries: number;
  exUsed: number;
  bossHpRemaining: number;
  bossMaxHp: number;
  grade?: RankGrade;
  coinsEarned: number;
  difficulty: DifficultyMode;
}

interface PauseModalProps {
  onResume: () => void;
  onRestart: () => void;
  onExitToTitle: () => void;
}

export function PauseModal({ onResume, onRestart, onExitToTitle }: PauseModalProps) {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#140d09]/75 p-4">
      <div className="w-full max-w-sm bg-[#f7ebd2] text-[#1c140f] border-[3px] border-[#1c140f] rounded-2xl p-6 shadow-[0_8px_0_#1c140f] text-center space-y-5">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#9f1239]">Nghỉ Giải Lao</p>
          <h2 className="font-display text-3xl font-black mt-0.5">TẠM DỪNG</h2>
        </div>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="ink-btn w-full h-11 rounded-xl bg-[#dc2626] text-[#fff8e7] border-2 border-[#1c140f] font-display font-black text-base cursor-pointer"
          >
            Tiếp Tục Chiến Đấu
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="ink-btn w-full h-11 rounded-xl bg-[#facc15] text-[#1c140f] border-2 border-[#1c140f] font-display font-black text-base cursor-pointer"
          >
            Đánh Lại Từ Đầu
          </button>
          <button
            type="button"
            onClick={onExitToTitle}
            className="ink-btn w-full h-11 rounded-xl bg-[#fff8e7] text-[#1c140f] border-2 border-[#1c140f] font-bold text-sm cursor-pointer"
          >
            Về Bảng Chọn Boss
          </button>
        </div>
      </div>
    </div>
  );
}

interface ResultModalProps {
  result: RunResultSnapshot;
  hasNextBoss: boolean;
  onRetry: () => void;
  onNextBoss: () => void;
  onOpenShop: () => void;
  onExitToTitle: () => void;
}

export function ResultModal({
  result,
  hasNextBoss,
  onRetry,
  onNextBoss,
  onOpenShop,
  onExitToTitle,
}: ResultModalProps) {
  const boss = BOSSES[result.bossId];
  const progressRatio = computeBossProgressRatio(result.bossHpRemaining, result.bossMaxHp);
  const progressPct = Math.round(progressRatio * 100);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#140d09]/80 p-4">
      <div className="w-full max-w-md bg-[#f7ebd2] text-[#1c140f] border-[3px] border-[#1c140f] rounded-2xl p-6 shadow-[0_10px_0_#1c140f] space-y-5">
        {result.outcome === 'victory' ? (
          <>
            <div className="text-center space-y-1">
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#b45309]">
                {boss.name} Đã Bị Hạ
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-black text-[#b91c1c]">
                HẠ ĐO VÁN!
              </h2>
            </div>

            {/* Vintage Scoreboard Card */}
            <div className="bg-[#fff8e7] border-2 border-[#1c140f] rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between border-b-2 border-dashed border-[#1c140f]/20 pb-3">
                <div>
                  <div className="text-xs font-bold text-[#6b4f3a]">Xếp Hạng Trận Đấu</div>
                  <div className="font-display text-4xl font-black text-[#b91c1c] leading-none mt-1">
                    Hạng {result.grade}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs font-bold text-[#6b4f3a]">Phần Thưởng</div>
                  <div className="font-num text-xl font-black text-[#b45309] mt-1">
                    +{result.coinsEarned} Xu
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center pt-1">
                <div className="bg-[#f3e4c3] rounded-lg py-2 px-1 border border-[#1c140f]/25">
                  <div className="text-[11px] font-bold text-[#6b4f3a]">Thời Gian</div>
                  <div className="font-num text-base font-black">{Math.round(result.elapsedSec)}s</div>
                </div>
                <div className="bg-[#f3e4c3] rounded-lg py-2 px-1 border border-[#1c140f]/25">
                  <div className="text-[11px] font-bold text-[#6b4f3a]">Máu Còn</div>
                  <div className="font-num text-base font-black">
                    {result.hpRemaining}/{result.maxHp}
                  </div>
                </div>
                <div className="bg-[#f3e4c3] rounded-lg py-2 px-1 border border-[#1c140f]/25">
                  <div className="text-[11px] font-bold text-[#6b4f3a]">Parry Hồng</div>
                  <div className="font-num text-base font-black text-[#be185d]">{result.parries}</div>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                data-start={!hasNextBoss ? 'true' : undefined}
                onClick={onRetry}
                className="ink-btn flex-1 h-11 rounded-xl bg-[#fff8e7] text-[#1c140f] border-2 border-[#1c140f] font-display font-black text-sm cursor-pointer"
              >
                Đánh Lại
              </button>
              {hasNextBoss ? (
                <button
                  type="button"
                  data-start="true"
                  onClick={onNextBoss}
                  className="ink-btn flex-1 h-11 rounded-xl bg-[#dc2626] text-[#fff8e7] border-2 border-[#1c140f] font-display font-black text-sm cursor-pointer"
                >
                  Đấu Boss Tiếp Theo
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onExitToTitle}
                  className="ink-btn flex-1 h-11 rounded-xl bg-[#facc15] text-[#1c140f] border-2 border-[#1c140f] font-display font-black text-sm cursor-pointer"
                >
                  Về Trang Chính
                </button>
              )}
            </div>
          </>
        ) : (
          <>
            <div className="text-center space-y-1">
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#6b4f3a]">
                {boss.name} ({boss.title})
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-black text-[#1c140f]">
                BẠN ĐÃ GỤC!
              </h2>
            </div>

            {/* Authentic Cuphead Boss Progress Track */}
            <div className="bg-[#fff8e7] border-2 border-[#1c140f] rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between text-xs font-bold text-[#6b4f3a]">
                <span>Tiến Độ Đánh Boss</span>
                <span className="font-num text-sm font-black text-[#b91c1c]">{progressPct}%</span>
              </div>

              <div className="relative h-5 bg-[#e5d5b3] border-2 border-[#1c140f] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#dc2626]"
                  style={{ width: `${progressPct}%` }}
                />
                {/* Phase milestone ticks */}
                <span className="absolute top-0 bottom-0 left-[34%] w-[2px] bg-[#1c140f]/50" />
                <span className="absolute top-0 bottom-0 left-[67%] w-[2px] bg-[#1c140f]/50" />
              </div>

              <div className="flex justify-between text-[11px] font-bold text-[#6b4f3a] font-num">
                <span>Xuất phát</span>
                <span>Pha 2</span>
                <span>Pha 3</span>
                <span>K.O.</span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                data-start="true"
                onClick={onRetry}
                className="ink-btn flex-1 h-11 rounded-xl bg-[#dc2626] text-[#fff8e7] border-2 border-[#1c140f] font-display font-black text-sm cursor-pointer"
              >
                Thử Lại Ngay
              </button>
              <button
                type="button"
                onClick={onOpenShop}
                className="ink-btn flex-1 h-11 rounded-xl bg-[#facc15] text-[#1c140f] border-2 border-[#1c140f] font-display font-black text-sm cursor-pointer"
              >
                Cửa Hàng Trang Bị
              </button>
            </div>
            <button
              type="button"
              onClick={onExitToTitle}
              className="w-full py-1.5 text-xs font-bold text-[#6b4f3a] hover:text-[#1c140f] cursor-pointer"
            >
              Quay về Màn Hình Chính
            </button>
          </>
        )}
      </div>
    </div>
  );
}

interface ShopModalProps {
  coins: number;
  unlockedWeapons: WeaponId[];
  unlockedCharms: CharmId[];
  equippedPrimary: WeaponId;
  equippedSecondary: WeaponId;
  equippedCharm: CharmId;
  onBuyOrEquipWeapon: (id: WeaponId, slot: 'primary' | 'secondary') => void;
  onBuyOrEquipCharm: (id: CharmId) => void;
  onClose: () => void;
}

export function ShopModal({
  coins,
  unlockedWeapons,
  unlockedCharms,
  equippedPrimary,
  equippedSecondary,
  equippedCharm,
  onBuyOrEquipWeapon,
  onBuyOrEquipCharm,
  onClose,
}: ShopModalProps) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#140d09]/80 p-3 sm:p-5">
      <div className="w-full max-w-2xl max-h-[90dvh] flex flex-col bg-[#f7ebd2] text-[#1c140f] border-[3px] border-[#1c140f] rounded-2xl shadow-[0_10px_0_#1c140f] overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3 border-b-2 border-[#1c140f] bg-[#efe0bf]">
          <div>
            <h2 className="font-display text-2xl font-black leading-tight">
              Cửa Hàng Tạp Hóa Porkrind
            </h2>
            <p className="text-xs font-semibold text-[#6b4f3a]">
              Mua súng & bùa phép bằng Xu Vàng kiếm được từ các trận đấu Boss
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <div className="px-3 py-1.5 rounded-lg bg-[#facc15] border-2 border-[#1c140f] font-num font-black text-sm">
              {coins} Xu
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng cửa hàng"
              className="ink-btn w-9 h-9 rounded-lg bg-[#fff8e7] border-2 border-[#1c140f] font-black text-base cursor-pointer"
            >
              ✕
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto ink-scroll p-3.5 space-y-3">
          {/* Weapons */}
          <section className="space-y-2">
            <h3 className="font-display text-base font-black text-[#9f1239]">
              Vũ Khí Ngón Tay (Đổi nhanh bằng phím Tab)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {WEAPON_ORDER.map((wId) => {
                const w = WEAPONS[wId];
                const owned = unlockedWeapons.includes(wId);
                const isPrimary = equippedPrimary === wId;
                const isSecondary = equippedSecondary === wId;
                return (
                  <div
                    key={wId}
                    className="bg-[#fff8e7] border-2 border-[#1c140f] rounded-xl p-3 flex flex-col justify-between gap-2"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-3.5 h-3.5 rounded-full border-2 border-[#1c140f] shrink-0"
                            style={{ backgroundColor: w.color }}
                          />
                          <span className="font-display font-black text-base truncate">
                            {w.name}
                          </span>
                        </div>
                        {!owned && (
                          <span className="font-num text-xs font-black text-[#b45309] shrink-0">
                            {w.cost} Xu
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] font-bold text-[#9f1239] mt-0.5">{w.shortTag}</p>
                      <p className="text-xs text-[#4a3525] mt-1 leading-snug">{w.description}</p>
                    </div>

                    {owned ? (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onBuyOrEquipWeapon(wId, 'primary')}
                          className={`ink-btn flex-1 h-9 rounded-lg border-2 border-[#1c140f] text-xs font-extrabold cursor-pointer ${
                            isPrimary
                              ? 'bg-[#dc2626] text-[#fff8e7]'
                              : 'bg-[#f3e4c3] text-[#1c140f]'
                          }`}
                        >
                          {isPrimary ? 'Đang dùng: Súng 1' : 'Gắn Súng 1'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onBuyOrEquipWeapon(wId, 'secondary')}
                          className={`ink-btn flex-1 h-9 rounded-lg border-2 border-[#1c140f] text-xs font-extrabold cursor-pointer ${
                            isSecondary
                              ? 'bg-[#0284c7] text-[#fff8e7]'
                              : 'bg-[#f3e4c3] text-[#1c140f]'
                          }`}
                        >
                          {isSecondary ? 'Đang dùng: Súng 2' : 'Gắn Súng 2'}
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={coins < w.cost}
                        onClick={() => onBuyOrEquipWeapon(wId, 'primary')}
                        className="ink-btn w-full h-9 rounded-lg bg-[#facc15] text-[#1c140f] border-2 border-[#1c140f] text-xs font-black cursor-pointer"
                      >
                        {coins >= w.cost ? `Mở Khóa (${w.cost} Xu)` : `Thiếu ${w.cost - coins} Xu`}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Charms */}
          <section className="space-y-2">
            <h3 className="font-display text-base font-black text-[#9f1239]">
              Bùa Hộ Mệnh (Chọn 1 Bùa)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {CHARM_ORDER.map((cId) => {
                const c = CHARMS[cId];
                const owned = unlockedCharms.includes(cId);
                const equipped = equippedCharm === cId;
                return (
                  <div
                    key={cId}
                    className="bg-[#fff8e7] border-2 border-[#1c140f] rounded-xl p-3 flex flex-col justify-between gap-2"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-3.5 h-3.5 rounded-sm border-2 border-[#1c140f] shrink-0"
                            style={{ backgroundColor: c.accent }}
                          />
                          <span className="font-display font-black text-base truncate">
                            {c.name}
                          </span>
                        </div>
                        {!owned && (
                          <span className="font-num text-xs font-black text-[#b45309] shrink-0">
                            {c.cost} Xu
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] font-bold text-[#9f1239] mt-0.5">{c.shortTag}</p>
                      <p className="text-xs text-[#4a3525] mt-1 leading-relaxed">{c.description}</p>
                    </div>

                    {owned ? (
                      <button
                        type="button"
                        onClick={() => onBuyOrEquipCharm(cId)}
                        className={`ink-btn w-full h-9 rounded-lg border-2 border-[#1c140f] text-xs font-extrabold cursor-pointer ${
                          equipped
                            ? 'bg-[#dc2626] text-[#fff8e7]'
                            : 'bg-[#f3e4c3] text-[#1c140f]'
                        }`}
                      >
                        {equipped ? 'Đang Trang Bị' : 'Trang Bị Bùa Này'}
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={coins < c.cost}
                        onClick={() => onBuyOrEquipCharm(cId)}
                        className="ink-btn w-full h-9 rounded-lg bg-[#facc15] text-[#1c140f] border-2 border-[#1c140f] text-xs font-black cursor-pointer"
                      >
                        {coins >= c.cost ? `Mua Bùa (${c.cost} Xu)` : `Thiếu ${c.cost - coins} Xu`}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
