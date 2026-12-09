import { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle } from 'lucide-react';

/**
 * Catches a crash in any page and shows a friendly message instead of a blank screen.
 * Phase 4 also sends the error to Sentry from componentDidCatch.
 */
export class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[app] unhandled error', error, info.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div role="alert" className="min-h-[60vh] flex flex-col items-center justify-center text-center px-6">
        <AlertTriangle size={36} className="text-warning mb-3" aria-hidden="true" />
        <h1 className="text-2xl text-gradient mb-2">Something went wrong</h1>
        <p className="text-muted max-w-md mb-6">
          This page hit an unexpected error. Your virtual portfolio is safe. Reload to try again.
        </p>
        <button type="button" className="neon-button-filled" onClick={() => window.location.reload()}>
          Reload page
        </button>
      </div>
    );
  }
}
