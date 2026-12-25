import { Component, type ErrorInfo, type ReactNode } from 'react';
import { LogoMark } from './Logo';

interface State {
  error: Error | null;
}

/**
 * Last line of defence for rendering errors. Shows a calm recovery screen instead of a blank
 * window, which matters most in the desktop app where there is no address bar to reload from.
 * Error details are not logged, so no user data ends up in logs.
 */
export class AppErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Intentionally empty: no telemetry is configured, and console output can carry user data.
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="flex min-h-screen items-center justify-center bg-paper px-6 text-ink" role="alert">
        <div className="max-w-md text-center">
          <LogoMark className="mx-auto h-10 w-10" />
          <h1 className="mt-6 font-serif text-3xl tracking-display">Something went wrong</h1>
          <p className="mt-3 text-muted">
            This screen failed to load. Your records are safe. Reload to try again.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-8 inline-flex h-11 items-center rounded bg-ink px-5 text-sm font-medium text-paper hover:bg-ink/85"
          >
            Reload
          </button>
        </div>
      </div>
    );
  }
}
