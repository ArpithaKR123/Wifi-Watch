import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('WiFiWatch ErrorBoundary caught error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0B1220] text-[#F4F7FB] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#17233B] border border-[#263656] rounded-xl p-6 flex flex-col gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-[#351A28] text-[#FF5C70] flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <h1 className="text-lg font-bold text-[#F4F7FB]">
                  Session Interrupted
                </h1>
                <p className="text-xs text-[#98A7BD]">
                  WiFiWatch encountered an application error.
                </p>
              </div>
            </div>

            <p className="text-xs font-mono text-[#98A7BD] bg-[#111A2E] border border-[#263656] rounded-lg p-3 break-words">
              {this.state.message}
            </p>

            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#32D6FF] hover:bg-[#1EC2EB] text-[#0B1220] text-sm font-semibold transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>Reload WiFiWatch</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
