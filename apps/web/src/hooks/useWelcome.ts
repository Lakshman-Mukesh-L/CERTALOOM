import { useQuery } from '@tanstack/react-query';
import { getAchievementSummary, getProfile } from '@certaloom/services';
import { supabase } from '../lib/supabase';
import { useAuth } from './useAuth';

/**
 * Query keys for the welcome screen. Both include the user id, and the summary sits under the
 * existing `['certificates', userId]` prefix, so every add, edit or delete that already
 * invalidates `['certificates']` refreshes the welcome numbers too.
 */
export const welcomeKeys = {
  profile: (userId: string | undefined) => ['profile', userId] as const,
  summary: (userId: string | undefined) => ['certificates', userId, 'welcome-summary'] as const,
};

/**
 * The signed-in user's profile as a query, so it refreshes when the window regains focus
 * (an edit made on the website shows up in an open desktop app). The copy already held by
 * the auth context is shown while it loads, so the name never flashes empty.
 */
export function useWelcomeProfile() {
  const { user, profile } = useAuth();
  const userId = user?.id;
  return useQuery({
    queryKey: welcomeKeys.profile(userId),
    queryFn: () => getProfile(supabase, userId!),
    enabled: Boolean(userId),
    // Only reuse the context copy when it belongs to this same user.
    placeholderData: profile && profile.id === userId ? profile : undefined,
  });
}

export function useAchievementSummary() {
  const { user } = useAuth();
  const userId = user?.id;
  return useQuery({
    queryKey: welcomeKeys.summary(userId),
    queryFn: () => getAchievementSummary(supabase, userId!),
    enabled: Boolean(userId),
  });
}
