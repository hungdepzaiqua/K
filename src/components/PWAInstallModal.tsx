import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Share2,
  Smartphone,
  X,
} from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
  onModalOpenChange?: (open: boolean) => void;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  compact = false,
  onModalOpenChange,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [modalOpen, setModalOpen] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [pwaCheck, setPwaCheck] = useState<'checking' | 'ready' | 'error'>('checking');
  const urlInputRef = React.useRef<HTMLInputElement | null>(null);

  const currentOrigin =
    typeof window !== 'undefined' ? window.location.origin : '';
  const isPrivateDevPreview =
    typeof window !== 'undefined' && window.location.hostname.includes('ais-dev-');

  useEffect(() => {
    if (!modalOpen) return;
    let cancelled = false;
    setPwaCheck('checking');
    fetch('/manifest.webmanifest')
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error('manifest'))))
      .then((data) => {
        if (!cancelled) {
          setPwaCheck(data?.name && Array.isArray(data?.icons) ? 'ready' : 'error');
        }
      })
      .catch(() => {
        if (!cancelled) setPwaCheck('error');
      });
    return () => {
      cancelled = true;
    };
  }, [modalOpen]);

  // Suppress button completely when already running in standalone installed mode
  if (isInstalled) {
    return null;
  }

  const openModal = (open: boolean) => {
    setModalOpen(open);
    onModalOpenChange?.(open);
  };

  const handleCopyUrl = async () => {
    if (!currentOrigin) return;
    let copied = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(currentOrigin);
        copied = true;
      }
    } catch {
      copied = false;
    }
    if (!copied && urlInputRef.current) {
      urlInputRef.current.focus();
      urlInputRef.current.select();
      urlInputRef.current.setSelectionRange(0, currentOrigin.length);
      try {
        copied = document.execCommand('copy');
      } catch {
        copied = false;
      }
    }
    if (copied) {
      setCopiedUrl(true);
      window.setTimeout(() => setCopiedUrl(false), 2200);
    }
  };

  const handlePrimaryInstall = async () => {
    if (isInstallable) {
      const ok = await install();
      if (ok) {
        openModal(false);
      }
      return;
    }
    openModal(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => openModal(true)}
        data-testid="pwa-install-btn"
        aria-label="Tải App và hướng dẫn xuất file APK"
        className={`pixel-btn inline-flex items-center gap-1.5 rounded-lg border font-display font-bold whitespace-nowrap shrink-0 cursor-pointer ${
          compact
            ? 'px-2.5 py-1.5 bg-emerald-950/90 border-emerald-500/70 text-emerald-300 text-xs'
            : 'h-11 px-4 bg-emerald-950/95 border-2 border-emerald-400/80 text-emerald-200 text-xs'
        }`}
      >
        <Download className={compact ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
        <span>Tải App / APK</span>
      </button>

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Tải Game Về Máy & Xuất File APK"
        >
          <div className="w-full max-w-lg rounded-2xl bg-[#161c2c] border-2 border-slate-600 shadow-2xl overflow-hidden text-slate-100">
            <div className="flex items-center justify-between px-5 py-3.5 bg-[#1e263b] border-b border-slate-700">
              <div className="flex items-center gap-2.5">
                <img
                  src="/pwa-192x192.png"
                  alt="Icon Biệt Đội Thú Cưng"
                  className="w-8 h-8 rounded-lg border border-amber-400/60"
                />
                <div>
                  <h3 className="font-display font-bold text-base text-amber-300">
                    Cài Game Về Máy &amp; Xuất File .APK (0đ)
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    {pwaCheck === 'ready'
                      ? 'Manifest & Icon chuẩn APK đã sẵn sàng!'
                      : pwaCheck === 'error'
                        ? 'Chưa đọc được manifest trên máy chủ hiện tại'
                        : 'Đang kiểm tra cấu hình PWA/APK...'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => openModal(false)}
                aria-label="Đóng cửa sổ tải app"
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 max-h-[78vh] overflow-y-auto text-sm">
              {/* Diagnostic banner for private AI Studio dev link */}
              {isPrivateDevPreview ? (
                <div className="rounded-xl bg-amber-950/60 border border-amber-500/60 p-3.5 flex items-start gap-2.5 text-xs text-amber-100 leading-relaxed">
                  <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-amber-300">Vì sao tạo APK bị lỗi?</strong> Link xem trước{' '}
                    <code className="text-amber-200">ais-dev-...</code> yêu cầu đăng nhập AI Studio nên{' '}
                    <strong>PWABuilder</strong> không thể truy cập được. Hãy đưa mã nguồn lên{' '}
                    <strong>GitHub → Render.com (Free, đã cấu hình sẵn file render.yaml)</strong> để lấy link công khai 0đ rồi mới tạo APK!
                  </div>
                </div>
              ) : (
                <div className="rounded-xl bg-emerald-950/50 border border-emerald-500/50 p-3 flex items-center gap-2 text-xs text-emerald-200">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>
                    Link công khai hiện tại đã có đủ Manifest, Icon, Screenshots &amp; Service Worker chuẩn tạo APK!
                  </span>
                </div>
              )}

              {/* Section 1: Instant Phone Install */}
              <div className="rounded-xl bg-slate-900/90 border border-emerald-500/40 p-4 space-y-2.5">
                <div className="flex items-center gap-2 font-display font-bold text-emerald-300">
                  <Smartphone className="w-4 h-4" />
                  Cách 1: Cài Trực Tiếp Lên Điện Thoại (Miễn Phí)
                </div>

                {isInstallable ? (
                  <button
                    type="button"
                    onClick={handlePrimaryInstall}
                    data-testid="pwa-trigger-native-install"
                    className="pixel-btn w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-emerald-500 text-slate-950 font-display font-bold text-sm cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    Cài Ngay Lên Màn Hình Chính
                  </button>
                ) : isIOS ? (
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Mở link công khai trên <strong className="text-white">Safari</strong> → chạm nút{' '}
                    <strong className="text-white">Chia sẻ</strong> ở thanh dưới → chọn{' '}
                    <strong className="text-amber-300">Thêm vào Màn hình chính</strong>.
                  </p>
                ) : (
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Mở link công khai bằng <strong className="text-white">Chrome trên Android</strong> → bấm{' '}
                    <strong className="text-white">⋮</strong> góc trên → chọn{' '}
                    <strong className="text-emerald-300">Cài đặt ứng dụng / Thêm vào Màn hình chính</strong> (không cần APK!).
                  </p>
                )}
              </div>

              {/* Section 2: Generate Shareable .APK for Friends */}
              <div className="rounded-xl bg-slate-900/90 border border-amber-500/40 p-4 space-y-3">
                <div className="flex items-center gap-2 font-display font-bold text-amber-300">
                  <Share2 className="w-4 h-4" />
                  Cách 2: Tạo File .APK Miễn Phí Trên Điện Thoại
                </div>

                {!isPrivateDevPreview && (
                  <div className="space-y-1.5">
                    <div className="text-xs text-slate-400">Link game công khai để dán vào PWABuilder:</div>
                    <div className="flex items-center gap-2">
                      <input
                        ref={urlInputRef}
                        type="text"
                        readOnly
                        value={currentOrigin}
                        onFocus={(e) => e.target.select()}
                        className="flex-1 px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono-num text-sky-300"
                      />
                      <button
                        type="button"
                        onClick={handleCopyUrl}
                        className="pixel-btn inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-sky-600 text-white text-xs font-bold shrink-0 cursor-pointer"
                      >
                        {copiedUrl ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        {copiedUrl ? 'Đã chép' : 'Sao chép'}
                      </button>
                    </div>
                  </div>
                )}

                <ol className="list-decimal list-inside space-y-1.5 text-xs text-slate-300 leading-relaxed">
                  <li>
                    Lưu mã nguồn lên <strong className="text-white">GitHub</strong> → vào{' '}
                    <strong className="text-emerald-300">render.com</strong> chọn{' '}
                    <strong className="text-white">New → Blueprint</strong> (nếu chọn Web Service thì nhớ đổi{' '}
                    <strong className="text-amber-300">Language sang Node</strong>, Build:{' '}
                    <code className="text-sky-300">npm install --include=dev &amp;&amp; npm run build</code>, Start:{' '}
                    <code className="text-sky-300">npm start</code>) để lấy link{' '}
                    <code className="text-sky-300">https://...onrender.com</code>.
                  </li>
                  <li>
                    Mở <strong className="text-sky-300">pwabuilder.com</strong> ngay trên điện thoại → dán link{' '}
                    <code className="text-sky-300">onrender.com</code> đó vào → bấm <strong className="text-white">Start</strong>.
                  </li>
                  <li>
                    Chọn <strong className="text-amber-300">Package for Stores → Android → Other Android / Generate Package</strong>{' '}
                    để tải file <strong className="text-emerald-300">.apk</strong> (0đ) gửi bạn bè!
                  </li>
                </ol>
              </div>
            </div>

            <div className="px-5 py-3 bg-[#1e263b] border-t border-slate-700 flex justify-end">
              <button
                type="button"
                onClick={() => openModal(false)}
                className="px-4 py-2 rounded-lg bg-slate-700 hover:bg-slate-600 text-xs font-bold text-white cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-slate-950 shadow-lg border border-amber-200"
    >
      <span className="h-2 w-2 rounded-full bg-slate-950 animate-pulse" />
      Ngoại tuyến — Đang dùng dữ liệu đã lưu trên máy.
    </div>
  );
};
