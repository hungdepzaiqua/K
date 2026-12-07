import { useState } from 'react';
import {
  AlertTriangle,
  Award,
  Check,
  Coins,
  Cookie,
  Flame,
  Layers,
  Shield,
  ShieldAlert,
  Sparkles,
  Swords,
  Ticket,
  Trash2,
  Users,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import {
  ADMIN_OWNER_EMAIL,
  PlayerProgress,
  adminAddGold,
  adminAddScrap,
  adminAddTickets,
  adminMaxSquad,
  adminToggleGodMode,
  adminToggleMode,
  adminToggleOneHit,
  adminUnlockAllCards,
  adminUnlockAllPets,
  adminUnlockAllStages,
} from '../game/rules';
import { ANIMALS, POWER_CARDS, STAGES } from '../game/data';
import { audioEngine } from '../game/audioEngine';

interface AdminModalProps {
  open: boolean;
  isOwner: boolean;
  onClose: () => void;
  progress: PlayerProgress;
  playerId: string;
  onUpdateProgress: (next: PlayerProgress) => void;
  onShowToast: (msg: string) => void;
}

export function AdminModal({
  open,
  isOwner,
  onClose,
  progress,
  playerId,
  onUpdateProgress,
  onShowToast,
}: AdminModalProps) {
  const [purging, setPurging] = useState(false);
  const [activeTab, setActiveTab] = useState<'resources' | 'squad' | 'combat' | 'safety'>('resources');

  if (!open || !isOwner) return null;

  const isAdmin = Boolean(progress.adminMode);
  const isGod = Boolean(progress.adminGodMode);
  const isOneHit = Boolean(progress.adminOneHit);

  const handlePurgeLeaderboard = async () => {
    setPurging(true);
    try {
      await fetch(`/api/leaderboard/${playerId}`, { method: 'DELETE' });
      onShowToast('Đã xóa dữ liệu tài khoản khỏi Bảng Xếp Hạng thành công!');
    } catch {
      onShowToast('Lỗi kết nối khi xóa dữ liệu xếp hạng.');
    } finally {
      setPurging(false);
    }
  };

  const grantSpecificPet = (petId: string, petName: string) => {
    audioEngine.playSfx('gacha_win');
    const nextOwned = { ...progress.owned };
    if (!nextOwned[petId]) {
      nextOwned[petId] = { id: petId, level: 5, shards: 20, awakening: 1 };
    } else {
      nextOwned[petId] = {
        ...nextOwned[petId],
        shards: (nextOwned[petId].shards ?? 0) + 30,
      };
    }
    const next: PlayerProgress = {
      ...progress,
      adminMode: true,
      owned: nextOwned,
    };
    onUpdateProgress(next);
    onShowToast(`[Admin] Đã mở khóa & cấp mảnh cho ${petName}!`);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-sm"
    >
      <div className="relative w-full max-w-2xl rounded-2xl bg-[#151a28] border-2 border-amber-500/80 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-[#1a2133] border-b border-amber-500/30 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-amber-500/20 border border-amber-400 flex items-center justify-center text-amber-300">
              <Wrench className="w-5 h-5" />
            </div>
            <div>
              <h2 id="admin-modal-title" className="font-display text-lg font-bold text-white flex items-center gap-2">
                Bảng Điều Khiển Admin · Chủ Sở Hữu
                {isAdmin ? (
                  <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-400/60 font-mono-num">
                    ĐANG BẬT
                  </span>
                ) : (
                  <span className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-400 border border-slate-700 font-mono-num">
                    ĐANG TẮT
                  </span>
                )}
              </h2>
              <p className="text-xs text-amber-200/80">
                Độc quyền tài khoản xác minh: <span className="font-mono-num text-emerald-300">{ADMIN_OWNER_EMAIL}</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng bảng admin"
            className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-300 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Protection Notice Banner (CRITICAL: Guarantees no leaderboard impact) */}
        <div className="px-6 py-3 bg-emerald-950/70 border-b border-emerald-500/40 flex items-start gap-3 shrink-0">
          <Shield className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
          <div className="text-xs text-emerald-200 leading-relaxed">
            <strong className="text-emerald-300 font-bold">Bảo Vệ Xếp Hạng Tuyệt Đối:</strong> Khi sử dụng chế độ Admin, điểm số Tháp Vô Tận, Lực Chiến và Săn Boss của bạn sẽ <strong className="text-white underline">hoàn toàn không được gửi lên Bảng Xếp Hạng</strong> công khai, giữ trọn vẹn sự công bằng cho người chơi khác!
          </div>
        </div>

        {/* Sub-tabs */}
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 px-4 sm:px-6 pt-2.5 border-b border-slate-800 bg-[#121622] shrink-0">
          {[
            { id: 'resources', label: 'Tài Nguyên & Vàng', icon: Coins },
            { id: 'squad', label: 'Thú Cưng & Đội Hình', icon: Users },
            { id: 'combat', label: 'Chiến Đấu & Màn Chơi', icon: Swords },
            { id: 'safety', label: 'Bảo Vệ & Cài Đặt', icon: ShieldAlert },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as typeof activeTab)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-2 border-b-2 text-xs font-display font-bold whitespace-nowrap cursor-pointer transition-colors ${
                  active
                    ? 'border-amber-400 text-amber-300'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-4 flex-1">
          {/* TAB 1: RESOURCES */}
          {activeTab === 'resources' && (
            <div className="space-y-4">
              <div className="pixel-panel rounded-xl p-4 space-y-3">
                <div className="text-xs font-display font-bold text-amber-300 flex items-center gap-1.5">
                  <Coins className="w-4 h-4 text-amber-400" />
                  Cộng Tiền Vàng (Hiện có: {progress.gold}V)
                </div>
                <div className="grid grid-cols-3 gap-2.5">
                  {[5000, 50000, 500000].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => {
                        audioEngine.playSfx('coin');
                        onUpdateProgress(adminAddGold(progress, amt));
                        onShowToast(`[Admin] Đã cộng +${amt.toLocaleString()} Vàng!`);
                      }}
                      className="pixel-btn px-3 py-2.5 rounded-lg bg-amber-500 text-slate-950 font-display font-bold text-xs cursor-pointer text-center"
                    >
                      +{amt >= 1000 ? `${amt / 1000}k` : amt} Vàng
                    </button>
                  ))}
                </div>
              </div>

              <div className="pixel-panel rounded-xl p-4 space-y-3">
                <div className="text-xs font-display font-bold text-pink-300 flex items-center gap-1.5">
                  <Ticket className="w-4 h-4 text-pink-400" />
                  Cộng Vé Sự Kiện & Đồ Dỏm
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.playSfx('click');
                      onUpdateProgress(adminAddTickets(progress, 10));
                      onShowToast('[Admin] +10 Vé Sự Kiện!');
                    }}
                    className="pixel-btn px-3 py-2.5 rounded-lg bg-pink-500 text-slate-950 font-display font-bold text-xs cursor-pointer text-center"
                  >
                    +10 Vé
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.playSfx('click');
                      onUpdateProgress(adminAddTickets(progress, 50));
                      onShowToast('[Admin] +50 Vé Sự Kiện!');
                    }}
                    className="pixel-btn px-3 py-2.5 rounded-lg bg-pink-400 text-slate-950 font-display font-bold text-xs cursor-pointer text-center"
                  >
                    +50 Vé
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.playSfx('click');
                      onUpdateProgress(adminAddScrap(progress, 50));
                      onShowToast('[Admin] +50 Đồ Dỏm!');
                    }}
                    className="pixel-btn px-3 py-2.5 rounded-lg bg-amber-700 text-white font-display font-bold text-xs cursor-pointer text-center"
                  >
                    +50 Đồ Dỏm
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.playSfx('level_up');
                      onUpdateProgress({
                        ...progress,
                        adminMode: true,
                        petBiscuitLevel: 10,
                      });
                      onShowToast('[Admin] Lò Bánh đã đạt Max Lv.10 (+30% HP & ATK)!');
                    }}
                    className="pixel-btn px-3 py-2.5 rounded-lg bg-emerald-600 text-white font-display font-bold text-xs cursor-pointer text-center"
                  >
                    Max Bánh Lv.10
                  </button>
                </div>
              </div>

              <div className="pixel-panel rounded-xl p-4 space-y-3">
                <div className="text-xs font-display font-bold text-sky-300 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-sky-400" />
                  Vòng Quay & Quà Hàng Ngày
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.playSfx('coin');
                      onUpdateProgress({
                        ...progress,
                        adminMode: true,
                        freeWheelSpins: (progress.freeWheelSpins ?? 0) + 10,
                      });
                      onShowToast('[Admin] Đã cộng +10 lượt quay Vòng Quay!');
                    }}
                    className="pixel-btn px-4 py-2.5 rounded-lg bg-sky-500 text-slate-950 font-display font-bold text-xs cursor-pointer"
                  >
                    +10 Lượt Quay Vòng Quay
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.playSfx('click');
                      onUpdateProgress({
                        ...progress,
                        adminMode: true,
                        lastDailyCheckIn: '',
                      });
                      onShowToast('[Admin] Đã reset điểm danh hàng ngày!');
                    }}
                    className="pixel-btn px-4 py-2.5 rounded-lg bg-slate-800 border border-slate-700 text-slate-200 font-display font-bold text-xs cursor-pointer"
                  >
                    Reset Điểm Danh
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: SQUAD & PETS */}
          {activeTab === 'squad' && (
            <div className="space-y-4">
              <div className="pixel-panel rounded-xl p-4 space-y-3">
                <div className="text-xs font-display font-bold text-amber-300">
                  Nâng Cấp Nhanh Toàn Đội Hình
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.playSfx('gacha_win');
                      onUpdateProgress(adminUnlockAllPets(progress));
                      onShowToast(`[Admin] Đã mở khóa trọn bộ ${ANIMALS.length} Thú Cưng + 50 Mảnh!`);
                    }}
                    className="pixel-btn p-3 rounded-lg bg-purple-600 text-white font-display font-bold text-xs cursor-pointer text-left flex items-center gap-2"
                  >
                    <Users className="w-4 h-4 shrink-0" />
                    <div>
                      <div>Mở Khóa {ANIMALS.length} Thú Cưng</div>
                      <div className="text-[11px] text-purple-200 font-normal">
                        Bao gồm cả Chiikawa, Usagi & Thần Long
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.playSfx('level_up');
                      onUpdateProgress(adminMaxSquad(progress));
                      onShowToast('[Admin] Đã nâng đội hình lên Lv.10 & Thức Tỉnh ★5!');
                    }}
                    className="pixel-btn p-3 rounded-lg bg-amber-500 text-slate-950 font-display font-bold text-xs cursor-pointer text-left flex items-center gap-2"
                  >
                    <Zap className="w-4 h-4 shrink-0" />
                    <div>
                      <div>Tối Đa Lực Chiến Đội Hình</div>
                      <div className="text-[11px] text-slate-900 font-normal">
                        Đội hình lên Lv.10, Thức Tỉnh ★5, Bánh Lv.10
                      </div>
                    </div>
                  </button>
                </div>
              </div>

              <div className="pixel-panel rounded-xl p-4 space-y-2.5">
                <div className="text-xs font-display font-bold text-slate-300">
                  Mở Khóa Nhanh Từng Thú Cưng Đặc Biệt:
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <button
                    type="button"
                    onClick={() => grantSpecificPet('chiikawa', 'Chiikawa')}
                    className="px-2.5 py-2 rounded bg-pink-950/70 border border-pink-500/50 text-pink-200 text-xs font-display font-bold hover:bg-pink-900 cursor-pointer text-center"
                  >
                    + Chiikawa
                  </button>
                  <button
                    type="button"
                    onClick={() => grantSpecificPet('hachiware', 'Hachiware')}
                    className="px-2.5 py-2 rounded bg-sky-950/70 border border-sky-500/50 text-sky-200 text-xs font-display font-bold hover:bg-sky-900 cursor-pointer text-center"
                  >
                    + Hachiware
                  </button>
                  <button
                    type="button"
                    onClick={() => grantSpecificPet('usagi', 'Usagi')}
                    className="px-2.5 py-2 rounded bg-yellow-950/70 border border-yellow-500/50 text-yellow-200 text-xs font-display font-bold hover:bg-yellow-900 cursor-pointer text-center"
                  >
                    + Usagi
                  </button>
                  <button
                    type="button"
                    onClick={() => grantSpecificPet('celestial_dragon', 'Thần Long Tinh Tú')}
                    className="px-2.5 py-2 rounded bg-teal-950/70 border border-teal-500/50 text-teal-200 text-xs font-display font-bold hover:bg-teal-900 cursor-pointer text-center"
                  >
                    + Thần Long 0,01%
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: COMBAT & CARDS */}
          {activeTab === 'combat' && (
            <div className="space-y-4">
              <div className="pixel-panel rounded-xl p-4 space-y-3">
                <div className="text-xs font-display font-bold text-rose-300">
                  Gian Lận Chiến Đấu Trực Tiếp (Dành Cho Quay Video & Thử Nghiệm)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="flex items-center justify-between p-3 rounded-lg bg-slate-900 border border-slate-700">
                    <div>
                      <div className="text-xs font-display font-bold text-white">Chế Độ Bất Tử (God Mode)</div>
                      <div className="text-[11px] text-slate-400">Đội hình thú không bị mất máu</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        audioEngine.playSfx('click');
                        onUpdateProgress(adminToggleGodMode(progress));
                        onShowToast(`[Admin] Bất Tử: ${!isGod ? 'ĐÃ BẬT' : 'ĐÃ TẮT'}`);
                      }}
                      className={`px-3 py-1.5 rounded text-xs font-bold font-mono-num cursor-pointer ${
                        isGod ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {isGod ? 'BẬT' : 'TẮT'}
                    </button>
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-lg bg-slate-900 border border-slate-700">
                    <div>
                      <div className="text-xs font-display font-bold text-white">1-Hit Kill Quái Vật</div>
                      <div className="text-[11px] text-slate-400">Sát thương x100 để diệt quái tức thì</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        audioEngine.playSfx('click');
                        onUpdateProgress(adminToggleOneHit(progress));
                        onShowToast(`[Admin] 1-Hit Kill: ${!isOneHit ? 'ĐÃ BẬT' : 'ĐÃ TẮT'}`);
                      }}
                      className={`px-3 py-1.5 rounded text-xs font-bold font-mono-num cursor-pointer ${
                        isOneHit ? 'bg-rose-500 text-white' : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {isOneHit ? 'BẬT' : 'TẮT'}
                    </button>
                  </div>
                </div>
              </div>

              <div className="pixel-panel rounded-xl p-4 space-y-3">
                <div className="text-xs font-display font-bold text-sky-300">
                  Thẻ Bài & Mở Khóa Màn Chơi
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.playSfx('level_up');
                      onUpdateProgress(adminUnlockAllCards(progress));
                      onShowToast(`[Admin] Đã mở khóa trọn bộ ${POWER_CARDS.length} Thẻ Bài Chiến Thuật!`);
                    }}
                    className="pixel-btn p-3 rounded-lg bg-sky-600 text-white font-display font-bold text-xs cursor-pointer text-left flex items-center gap-2"
                  >
                    <Layers className="w-4 h-4 shrink-0" />
                    <div>
                      <div>Mở Khóa Toàn Bộ {POWER_CARDS.length} Thẻ Bài</div>
                      <div className="text-[11px] text-sky-200 font-normal">
                        Tất cả thẻ bài sẵn sàng rút trong trận
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.playSfx('level_up');
                      onUpdateProgress(adminUnlockAllStages(progress));
                      onShowToast(`[Admin] Đã mở khóa toàn bộ ${STAGES.length} Màn Cốt Truyện!`);
                    }}
                    className="pixel-btn p-3 rounded-lg bg-emerald-600 text-white font-display font-bold text-xs cursor-pointer text-left flex items-center gap-2"
                  >
                    <Swords className="w-4 h-4 shrink-0" />
                    <div>
                      <div>Mở Khóa Cả {STAGES.length} Màn Chơi</div>
                      <div className="text-[11px] text-emerald-200 font-normal">
                        Có thể tự do vào bất kỳ màn nào
                      </div>
                    </div>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: SAFETY & LEADERBOARD CONTROLS */}
          {activeTab === 'safety' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-slate-900 border border-slate-700 space-y-3">
                <div className="text-xs font-display font-bold text-amber-300 flex items-center gap-2">
                  <Shield className="w-4 h-4 text-emerald-400" />
                  Trạng Thái Bảo Vệ Bảng Xếp Hạng
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Hệ thống tự động phát hiện cờ Admin Mode và chặn mọi lượt cập nhật điểm số (Leo Tháp Vô Tận, Lực Chiến, Săn Boss). Bảng Xếp Hạng của người chơi bình thường hoàn toàn an toàn.
                </p>

                <div className="pt-2 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    disabled={purging}
                    onClick={handlePurgeLeaderboard}
                    className="pixel-btn px-4 py-2.5 rounded-lg bg-rose-600 text-white font-display font-bold text-xs cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    {purging ? 'Đang xóa...' : 'Xóa Điểm Của Tôi Khỏi BXH Ngay'}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onUpdateProgress(adminToggleMode(progress, false));
                      onShowToast('Đã tắt chế độ Admin! Chơi bình thường.');
                    }}
                    className="pixel-btn px-4 py-2.5 rounded-lg bg-slate-800 border border-slate-600 text-slate-200 font-display font-bold text-xs cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <X className="w-3.5 h-3.5 text-rose-400" />
                    Tắt Admin Mode
                  </button>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-amber-950/40 border border-amber-500/40 space-y-2">
                <div className="text-xs font-display font-bold text-amber-300 flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-amber-400" />
                  Mẹo Quay Video Giới Thiệu Game
                </div>
                <ul className="text-xs text-slate-300 space-y-1 list-disc list-inside leading-relaxed">
                  <li>Bật <strong>Bất Tử</strong> & <strong>1-Hit Kill</strong> khi muốn quay nhanh các màn Boss mà không sợ thua.</li>
                  <li>Cộng 50,000 Vàng & 50 Vé để quay Gacha Chiikawa & Thần Long minh họa hiệu ứng âm thanh và đồ dỏm tái chế.</li>
                  <li>Dùng nút <strong>Mở Khóa 22 Thú Cưng</strong> để giới thiệu toàn bộ giao diện Codex và đội hình đầy đủ.</li>
                </ul>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-3.5 bg-[#1a2133] border-t border-slate-800 shrink-0">
          <div className="text-xs font-mono-num text-amber-300">
            {isAdmin ? '🛡️ Admin Sandbox: ĐÃ KÍCH HOẠT (BXH đã cách ly)' : 'Admin Sandbox: Đang tắt'}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="pixel-btn px-5 py-2 rounded-lg bg-amber-500 text-slate-950 font-display font-bold text-xs cursor-pointer"
          >
            Đóng Bảng Admin
          </button>
        </div>
      </div>
    </div>
  );
}
