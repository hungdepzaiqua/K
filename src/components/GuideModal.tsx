import { X, Sparkles, Swords, Layers, Coins, ShieldAlert } from 'lucide-react';

interface GuideModalProps {
  open: boolean;
  onClose: () => void;
}

export function GuideModal({ open, onClose }: GuideModalProps) {
  if (!open) return null;

  const sections = [
    {
      icon: Sparkles,
      color: 'text-amber-400',
      title: '1. Quay Gacha, Sự Kiện Chiikawa & Bánh Thú Cưng',
      desc: 'Khởi đầu với 100–150 Vàng và 2 Vé Sự Kiện. Bạn có thể quay Gacha Thú Thường, Gacha Thẻ Bài, hoặc săn thú giới hạn siêu hiếm ở Sự Kiện Chiikawa (0,3%) và Thần Long (0,01%). Đồ Dỏm quay trượt có thể nướng thành Bánh Thú Cưng tăng +3% HP & ATK mỗi cấp!',
    },
    {
      icon: Swords,
      color: 'text-emerald-400',
      title: '2. Chiến Đấu & Bấm Tuyệt Chiêu Riêng (Hồi Chiêu Độc Lập)',
      desc: 'Trong màn chơi, thú cưng tự động tấn công và di chuyển. Mỗi con có 1 Tuyệt Chiêu riêng (khiên, hồi máu, buff tốc đánh, giảm giáp, làm choáng, thiên thạch...) và đồng hồ hồi chiêu riêng. Nhấn ô chiêu hoặc phím 1–5 khi hồi chiêu xong!',
    },
    {
      icon: Layers,
      color: 'text-sky-400',
      title: '3. Mở Khóa Thẻ Bài & Khóa Chống Bấm Nhầm',
      desc: 'Chỉ Thẻ Bài đã mở khóa (từ vượt ải hoặc Gacha Thẻ) mới xuất hiện khi rút thẻ giữa mỗi đợt. Bảng thẻ có khóa an toàn 0.85 giây — chạm chọn thẻ rồi nhấn Xác Nhận Chọn Thẻ!',
    },
    {
      icon: Coins,
      color: 'text-yellow-300',
      title: '4. 12 Màn Cốt Truyện, 4 Độ Khó, Club & Mini-Game 1–4 Người',
      desc: 'Tùy chỉnh 4 cấp độ khó (Thường -> Địa Ngục) để tăng sức mạnh Boss và tiền thưởng, leo Tháp Vô Tận, săn Boss Club Co-op cứng cáp, tra cứu Thư Mục Đã có / Chưa có và thi đấu Mini-Game Hứng Sao 1–4 người!',
    },
    {
      icon: ShieldAlert,
      color: 'text-rose-400',
      title: '5. Mẹo Sắp Xếp Đội Hình (Tối Đa 5 Thú)',
      desc: 'Kết hợp Đỡ Đòn (Shiba, Rùa Đá, Cá Nóc, Gấu Trúc Kungfu, Hachiware), Hồi Máu (Ếch Xanh, Cá Chép, Capybara, Chiikawa), Khống Chế (Mèo Độc, Bạch Tuộc, Cánh Cụt) và Sát Thủ/Pháp Sư (Thỏ, Cáo, Hồ Ly, Usagi).',
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="guide-title"
    >
      <div className="pixel-panel w-full max-w-2xl max-h-[88vh] flex flex-col rounded-xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b-2 border-slate-700 bg-slate-900/90">
          <h2 id="guide-title" className="font-display text-xl font-bold text-amber-300">
            Hướng Dẫn Gameplay 2D Pixel
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hướng dẫn"
            className="pixel-btn flex items-center justify-center w-9 h-9 rounded-lg bg-slate-800 border border-slate-600 text-slate-200 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-4">
          {sections.map((s) => {
            const Icon = s.icon;
            return (
              <div key={s.title} className="p-4 rounded-lg bg-slate-900/80 border border-slate-700/80">
                <div className="flex items-center gap-2.5 mb-1.5">
                  <Icon className={`w-5 h-5 shrink-0 ${s.color}`} />
                  <h3 className="font-display font-bold text-base text-slate-100">{s.title}</h3>
                </div>
                <p className="text-sm text-slate-300 leading-relaxed">{s.desc}</p>
              </div>
            );
          })}
        </div>

        <div className="px-6 py-4 border-t-2 border-slate-700 bg-slate-900/90 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="pixel-btn px-6 py-2.5 rounded-lg bg-amber-500 text-slate-950 font-display font-bold text-sm cursor-pointer"
          >
            Đã hiểu, chiến thôi!
          </button>
        </div>
      </div>
    </div>
  );
}
