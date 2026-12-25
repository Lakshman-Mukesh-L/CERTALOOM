import { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { shouldClearUserCache } from '@certaloom/shared';
import { useAuth } from '../hooks/useAuth';

/**
 * Drops every cached query when the signed-in user signs out or a different user signs in,
 * so one person's profile, counts or records are never kept in memory for the next.
 */
export function UserCacheGuard() {
  const { user, loading } = useAuth();
  const queryClient = useQueryClient();
  const previous = useRef<string | null>(null);

  useEffect(() => {
    if (loading) return;
    const next = user?.id ?? null;
    if (shouldClearUserCache(previous.current, next)) queryClient.clear();
    previous.current = next;
  }, [user?.id, loading, queryClient]);

  return null;
}
