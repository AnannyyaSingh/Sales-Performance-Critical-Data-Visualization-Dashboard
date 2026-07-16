import { Component } from 'react';
import type { ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error:', error, errorInfo);
  }

  private handleReset = () => {
    this.setState({ hasError: false, error: null });
    window.location.reload();
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center min-h-[400px] p-6 text-center bg-gray-50 dark:bg-gray-900 border border-red-200 dark:border-red-900 rounded-2xl shadow-xl transition-all duration-300">
          <div className="p-4 bg-red-100 dark:bg-red-950/50 rounded-full text-red-500 mb-4 animate-bounce">
            <AlertTriangle size={48} />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-2">
            Something went wrong
          </h2>
          <p className="text-gray-600 dark:text-gray-400 max-w-md mb-6 text-sm">
            {this.state.error?.message || 'An unexpected rendering error occurred inside this dashboard section.'}
          </p>
          <button
            onClick={this.handleReset}
            className="flex items-center gap-2 px-6 py-2.5 bg-primary dark:bg-primary-dark hover:opacity-90 text-white font-medium rounded-xl shadow-md transition-all active:scale-95 cursor-pointer"
          >
            <RefreshCw size={16} />
            Reset Application
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
