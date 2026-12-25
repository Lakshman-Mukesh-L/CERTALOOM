import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { LogoMark } from './Logo';

export function ProtectedRoute() {
  const { user, loading, sessionEnded } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-paper" role="status">
        <div className="flex flex-col items-center gap-4">
          <LogoMark className="h-10 w-10 animate-pulse" />
          <p className="text-sm text-muted">Opening your vault…</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location.pathname + location.search, reason: sessionEnded ? 'expired' : undefined }}
      />
    );
  }

  return <Outlet />;
}
