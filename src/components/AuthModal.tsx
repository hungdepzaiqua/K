import { FormEvent, useState } from 'react';
import {
  CheckCircle2,
  Cloud,
  CloudOff,
  LogIn,
  LogOut,
  Mail,
  RefreshCw,
  ShieldCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { PlayerProgress } from '../game/rules';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  progress: PlayerProgress;
  onForceSync: () => Promise<void>;
  onResetToGuestAfterLogout?: () => void;
}

export function AuthModal({
  open,
  onClose,
  progress,
  onForceSync,
  onResetToGuestAfterLogout,
}: AuthModalProps) {
  const {
    user,
    cloudStatus,
    signInWithGoogle,
    signInWithEmail,
    registerWithEmail,
    resendVerification,
    reloadUser,
    logout,
  } = useAuth();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  if (!open) return null;

  const handleGoogle = async () => {
    setBusy(true);
    setErrorMsg(null);
    setInfoMsg(null);
    try {
      await signInWithGoogle();
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Đăng nhập Google thất bại.');
    } finally {
      setBusy(false);
    }
  };

  const handleSubmitEmail = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErrorMsg(null);
    setInfoMsg(null);
    try {
      if (mode === 'register') {
        if (password.length < 6) {
          throw new Error('Mật khẩu cần ít nhất 6 ký tự.');
        }
        await registerWithEmail(email, password, displayName || progress.playerName);
        setInfoMsg(
          'Đăng ký thành công! Vui lòng mở email để nhấn link xác minh (hoặc dùng Google để lưu Cloud ngay).'
        );
      } else {
        await signInWithEmail(email, password);
        onClose();
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể thực hiện yêu cầu.');
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyCheck = async () => {
    setBusy(true);
    setErrorMsg(null);
    setInfoMsg(null);
    try {
      const verified = await reloadUser();
      if (verified) {
        setInfoMsg('Đã xác minh email thành công! Dữ liệu của bạn đang được lưu lên Đám Mây.');
      } else {
        setErrorMsg('Email vẫn chưa được xác minh. Hãy kiểm tra hộp thư (cả mục Spam).');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleResend = async () => {
    setBusy(true);
    setErrorMsg(null);
    setInfoMsg(null);
    try {
      await resendVerification();
      setInfoMsg('Đã gửi lại email xác minh. Vui lòng kiểm tra hộp thư của bạn.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không gửi lại được email.');
    } finally {
      setBusy(false);
    }
  };

  const handleLogout = async () => {
    setBusy(true);
    setErrorMsg(null);
    setInfoMsg(null);
    try {
      await logout();
      onResetToGuestAfterLogout?.();
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      data-testid="auth-modal"
    >
      <div className="pixel-panel w-full max-w-md max-h-[90vh] overflow-y-auto rounded-2xl p-6 space-y-5 border-2 border-amber-400/60 relative">
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng cửa sổ tài khoản"
          className="absolute top-4 right-4 w-9 h-9 rounded-lg bg-slate-800 border border-slate-600 flex items-center justify-center text-slate-300 hover:text-white cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="space-y-1.5 pr-8">
          <div className="inline-flex items-center gap-2 text-amber-300 font-display font-bold text-xl">
            <Cloud className="w-5 h-5" />
            <h2 id="auth-modal-title">
              {user ? 'Tài Khoản & Lưu Đám Mây' : 'Đăng Nhập / Đăng Ký'}
            </h2>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            Lưu toàn bộ Vàng, Thú Cưng, Màn Chơi và Nhiệm Vụ lên tài khoản riêng — cập nhật game hay đổi máy vẫn còn nguyên dữ liệu.
          </p>
        </div>

        {errorMsg && (
          <div
            data-testid="auth-error"
            className="rounded-xl bg-rose-950/80 border border-rose-500/70 px-3.5 py-2.5 text-xs text-rose-200 leading-relaxed"
          >
            {errorMsg}
          </div>
        )}

        {infoMsg && (
          <div className="rounded-xl bg-emerald-950/80 border border-emerald-500/70 px-3.5 py-2.5 text-xs text-emerald-200 leading-relaxed">
            {infoMsg}
          </div>
        )}

        {user ? (
          <div className="space-y-4">
            <div className="rounded-xl bg-slate-900 border border-slate-700 p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="font-display font-bold text-white text-base">
                    {user.displayName || progress.playerName}
                  </div>
                  <div className="text-xs text-slate-400 font-mono-num">{user.email}</div>
                </div>
                {user.emailVerified ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/20 border border-emerald-500/50 text-emerald-300 text-xs font-bold">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Đã xác minh
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/20 border border-amber-500/50 text-amber-300 text-xs font-bold">
                    <CloudOff className="w-3.5 h-3.5" />
                    Chờ xác minh
                  </span>
                )}
              </div>

              <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-xs text-slate-300 font-mono-num">
                <span>Vàng: {progress.gold}</span>
                <span className="text-rose-300">Ruby: {progress.ruby ?? 0}</span>
                <span>Thú: {Object.keys(progress.owned).length}</span>
                <span>Màn: {progress.highestUnlockedStage}</span>
              </div>
            </div>

            {!user.emailVerified ? (
              <div className="rounded-xl bg-amber-950/50 border border-amber-500/50 p-3.5 space-y-3 text-xs text-amber-200">
                <p>
                  Email của bạn chưa được xác minh. Hãy mở hộp thư bấm vào đường dẫn xác minh để kích hoạt lưu Đám Mây an toàn.
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleVerifyCheck}
                    className="pixel-btn inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-500 text-slate-950 font-bold text-xs cursor-pointer"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Tôi đã xác minh
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleResend}
                    className="pixel-btn inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800 border border-slate-600 text-slate-200 font-semibold text-xs cursor-pointer"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    Gửi lại email
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  try {
                    await onForceSync();
                    setInfoMsg('Đã sao lưu tiến trình mới nhất lên Đám Mây!');
                  } finally {
                    setBusy(false);
                  }
                }}
                className="pixel-btn w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-display font-bold text-sm cursor-pointer"
              >
                <RefreshCw className={`w-4 h-4 ${cloudStatus === 'syncing' ? 'animate-spin' : ''}`} />
                Đồng Bộ Lên Đám Mây Ngay
              </button>
            )}

            <button
              type="button"
              disabled={busy}
              onClick={handleLogout}
              data-testid="logout-btn"
              className="pixel-btn w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 border border-rose-500/50 text-rose-200 font-display font-semibold text-sm cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              Đăng Xuất Tài Khoản
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {/* 1-tap Google Login/Register */}
            <button
              type="button"
              disabled={busy}
              onClick={handleGoogle}
              data-testid="google-signin-btn"
              className="pixel-btn w-full inline-flex items-center justify-center gap-2.5 px-4 py-3 rounded-xl bg-white text-slate-900 font-display font-bold text-sm border-2 border-slate-200 cursor-pointer"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                />
              </svg>
              Đăng nhập / Đăng ký nhanh bằng Google
            </button>

            <div className="flex items-center gap-3 text-[11px] text-slate-400 uppercase tracking-wider">
              <div className="flex-1 h-px bg-slate-700" />
              <span>Hoặc bằng Email</span>
              <div className="flex-1 h-px bg-slate-700" />
            </div>

            {/* Login / Register Mode Switch */}
            <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-900 border border-slate-700">
              <button
                type="button"
                data-testid="auth-tab-login"
                onClick={() => {
                  setMode('login');
                  setErrorMsg(null);
                }}
                className={`py-2 rounded-lg text-xs font-display font-bold cursor-pointer transition-colors ${
                  mode === 'login' ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                Đăng Nhập
              </button>
              <button
                type="button"
                data-testid="auth-tab-register"
                onClick={() => {
                  setMode('register');
                  setErrorMsg(null);
                }}
                className={`py-2 rounded-lg text-xs font-display font-bold cursor-pointer transition-colors ${
                  mode === 'register'
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Đăng Ký Mới
              </button>
            </div>

            <form onSubmit={handleSubmitEmail} className="space-y-3">
              {mode === 'register' && (
                <div>
                  <label htmlFor="auth-display-name" className="block text-xs text-slate-300 mb-1">
                    Tên Chỉ Huy hiển thị
                  </label>
                  <input
                    id="auth-display-name"
                    type="text"
                    maxLength={40}
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Ví dụ: Shiba Vô Địch"
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-600 text-sm text-white"
                  />
                </div>
              )}

              <div>
                <label htmlFor="auth-email" className="block text-xs text-slate-300 mb-1">
                  Email
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="ten@example.com"
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-600 text-sm text-white"
                />
              </div>

              <div>
                <label htmlFor="auth-password" className="block text-xs text-slate-300 mb-1">
                  Mật khẩu (tối thiểu 6 ký tự)
                </label>
                <input
                  id="auth-password"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••"
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-600 text-sm text-white"
                />
              </div>

              <button
                type="submit"
                disabled={busy}
                data-testid="auth-submit-btn"
                className="pixel-btn w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 text-slate-950 font-display font-bold text-sm border-2 border-amber-200 cursor-pointer"
              >
                {mode === 'register' ? (
                  <>
                    <UserPlus className="w-4 h-4" />
                    {busy ? 'Đang tạo tài khoản...' : 'Tạo Tài Khoản & Lưu Game'}
                  </>
                ) : (
                  <>
                    <LogIn className="w-4 h-4" />
                    {busy ? 'Đang đăng nhập...' : 'Đăng Nhập Tài Khoản'}
                  </>
                )}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
