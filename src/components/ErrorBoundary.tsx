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
        <div className="min-h-screen flex items-center justify-center bg-[#08060f] text-[#eae2ff] p-6">
          <div className="max-w-md w-full dream-hud-plate p-6 text-center space-y-4">
            <div className="mx-auto w-12 h-12 bg-[#2a1a3d] border border-[#7c6ab8] flex items-center justify-center text-[#9ff5e6]">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <h1 className="font-display text-2xl font-bold text-[#f1ecff]">
              Đã xảy ra sự cố hiển thị
            </h1>
            <p className="text-sm text-[#b5a9d9] leading-relaxed">
              Vui lòng tải lại trang để tiếp tục khám phá Thế Giới Viết Từ Ngữ.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#614b99] hover:bg-[#745bb3] border border-[#a994db] text-white font-bold text-sm cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              Tải lại trò chơi
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
