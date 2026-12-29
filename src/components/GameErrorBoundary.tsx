import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface Props {
  children: ReactNode;
  gameTitle: string;
  onReset?: () => void;
}

interface State {
  hasError: boolean;
  message: string;
}

export default class GameErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'An unexpected runtime error occurred inside the game.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('GameErrorBoundary caught error:', error, info);
  }

  handleRetry = () => {
    this.setState({ hasError: false, message: '' });
    this.props.onReset?.();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full w-full flex-col items-center justify-center bg-[#090C12] px-6 text-center">
          <AlertTriangle className="h-10 w-10 text-[#FACC15]" aria-hidden="true" />
          <h2 className="mt-4 font-display text-2xl font-bold text-[#F8FAFC]">
            Could not load {this.props.gameTitle}
          </h2>
          <p className="mt-2 max-w-md text-sm text-[#94A3B8]">{this.state.message}</p>
          <button
            type="button"
            onClick={this.handleRetry}
            className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#22C55E] px-5 py-2.5 text-sm font-bold text-[#052E16] hover:bg-[#4ADE80] transition-colors cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Reload Game</span>
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
