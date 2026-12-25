import { Navigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { LogoMark } from '../components/Logo';

/**
 * The desktop app's start screen. It never shows the marketing page: while the saved session
 * is restored from the OS credential store it shows the mark, then opens the workspace or
 * the sign-in screen. Signed-in users land on the personalised welcome screen (Phase 03.2).
 */
export function DesktopEntry() {
  const { user, loading, sessionEnded } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-paper" role="status">
        <div className="flex flex-col items-center gap-4">
          <LogoMark className="h-12 w-12" />
          <p className="text-sm text-muted">Opening CERTALOOM…</p>
        </div>
      </div>
    );
  }

  if (user) return <Navigate to="/welcome" replace />;
  return <Navigate to="/login" replace state={{ from: '/welcome', reason: sessionEnded ? 'expired' : undefined }} />;
}
