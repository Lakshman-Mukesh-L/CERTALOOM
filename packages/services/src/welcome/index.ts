import type { SupabaseClient } from '@supabase/supabase-js';
import {
  ACHIEVEMENT_GROUPS,
  ACHIEVEMENT_GROUP_TYPES,
  AppError,
  WELCOME_RECENT_LIMIT,
  uniqueById,
  type AchievementCounts,
  type AchievementGroup,
  type Certificate,
} from '@certaloom/shared';
import { normalizeError } from '../client.js';

/** The fields the welcome screen shows for a recent achievement. Nothing else is fetched. */
export type RecentAchievement = Pick<
  Certificate,
  'id' | 'title' | 'issuer' | 'category' | 'credential_type' | 'issue_date' | 'created_at' | 'verification_status'
>;

export interface AchievementSummary {
  counts: AchievementCounts;
  total: number;
  recent: RecentAchievement[];
}

const RECENT_COLUMNS = 'id,title,issuer,category,credential_type,issue_date,created_at,verification_status';

/**
 * The welcome screen's data: one count per group and the few most recent records.
 * Counts are head-only queries (no rows transferred), so the screen stays fast however big
 * the Vault is. Every query is filtered by the signed-in user's id on top of RLS, so a
 * policy change elsewhere can never leak another person's records into these numbers.
 * Fails rather than returning zeros, so the screen never shows a number it did not read.
 */
export async function getAchievementSummary(
  client: SupabaseClient,
  userId: string,
  recentLimit: number = WELCOME_RECENT_LIMIT
): Promise<AchievementSummary> {
  if (!userId) throw new AppError('Sign in to see your achievements.', 'AUTH_REQUIRED', 401);
  const limit = Math.max(1, Math.min(Math.floor(recentLimit) || WELCOME_RECENT_LIMIT, 12));

  const countFor = async (group: AchievementGroup): Promise<number> => {
    const { count, error } = await client
      .from('certificates')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId)
      .in('credential_type', [...ACHIEVEMENT_GROUP_TYPES[group]]);
    if (error) throw normalizeError(error, 'Your achievements could not be counted.');
    if (typeof count !== 'number') {
      throw new AppError('Your achievements could not be counted.', 'COUNT_UNAVAILABLE', 502);
    }
    return count;
  };

  const recentQuery = async (): Promise<RecentAchievement[]> => {
    const { data, error } = await client
      .from('certificates')
      .select(RECENT_COLUMNS)
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(limit);
    if (error) throw normalizeError(error, 'Your recent achievements could not be loaded.');
    return uniqueById((data ?? []) as RecentAchievement[]).slice(0, limit);
  };

  const [certificates, badges, credentials, recent] = await Promise.all([
    countFor('certificates'),
    countFor('badges'),
    countFor('credentials'),
    recentQuery(),
  ]);

  const counts: AchievementCounts = { certificates, badges, credentials };
  return { counts, total: ACHIEVEMENT_GROUPS.reduce((sum, g) => sum + counts[g], 0), recent };
}
