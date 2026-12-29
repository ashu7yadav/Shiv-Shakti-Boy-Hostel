import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  public componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Uncaught application error:', error, info);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#140E0C] text-white flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#231815] border border-white/10 rounded-2xl p-8 text-center">
            <AlertTriangle className="w-10 h-10 text-[#DE7E52] mx-auto mb-4" aria-hidden="true" />
            <h1 className="font-serif text-2xl font-bold mb-2">Something went wrong</h1>
            <p className="text-sm text-[#C9BEB3] mb-6 leading-relaxed">
              We hit an unexpected issue while rendering this page. Please refresh to continue.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#B8512A] hover:bg-[#C96036] text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" aria-hidden="true" />
              Reload Page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
