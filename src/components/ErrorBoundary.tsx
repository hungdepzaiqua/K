import { Component, ErrorInfo, ReactNode } from 'react';
import { RefreshCw, ShieldAlert } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'Lỗi không xác định' };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('App ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#0f131f] text-slate-100 p-6">
          <div className="pixel-panel max-w-md w-full rounded-2xl p-6 text-center space-y-4 border-2 border-rose-500/60">
            <div className="mx-auto w-12 h-12 rounded-xl bg-rose-500/20 flex items-center justify-center text-rose-300">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <h1 className="font-display text-xl font-bold text-white">
              Đã xảy ra sự cố kết nối
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              Tiến trình trên máy vẫn được giữ an toàn. Bạn hãy tải lại trò chơi để tiếp tục nhé.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="pixel-btn inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500 text-slate-950 font-display font-bold text-sm cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              Tải Lại Game
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
