import { CREDENTIAL_TYPES } from './constants/index.js';
import type { CredentialType, Profile } from './types/index.js';

/**
 * Phase 03.2 — personalised welcome screen and Hall of Achievement entry.
 * Pure rules only: no network, no storage, so they can be tested directly.
 */

// ---------------------------------------------------------------------------
// Achievement groups
// ---------------------------------------------------------------------------

export type AchievementGroup = 'certificates' | 'badges' | 'credentials';

export const ACHIEVEMENT_GROUPS: readonly AchievementGroup[] = ['certificates', 'badges', 'credentials'];

/**
 * Every credential type belongs to exactly one group, so no record is counted twice and the
 * three welcome numbers always add up to the Vault total.
 */
export const ACHIEVEMENT_GROUP_TYPES: Record<AchievementGroup, readonly CredentialType[]> = {
  certificates: ['certification', 'course_completion', 'bootcamp', 'workshop'],
  badges: ['badge'],
  credentials: ['license', 'diploma', 'other'],
};

export const ACHIEVEMENT_GROUP_LABELS: Record<AchievementGroup, { one: string; many: string }> = {
  certificates: { one: 'Certificate', many: 'Certificates' },
  badges: { one: 'Badge', many: 'Badges' },
  credentials: { one: 'Credential', many: 'Credentials' },
};

export function achievementGroupOf(type: string | null | undefined): AchievementGroup {
  for (const group of ACHIEVEMENT_GROUPS) {
    if ((ACHIEVEMENT_GROUP_TYPES[group] as readonly string[]).includes(type ?? '')) return group;
  }
  // Unknown or missing types are treated like `other`, which is a credential.
  return 'credentials';
}

export type AchievementCounts = Record<AchievementGroup, number>;

/** Counts records by group, counting each id once even if a list repeats it. */
export function countAchievements(rows: ReadonlyArray<{ id: string; credential_type: string | null }>): AchievementCounts {
  const seen = new Set<string>();
  const counts: AchievementCounts = { certificates: 0, badges: 0, credentials: 0 };
  for (const row of rows) {
    if (seen.has(row.id)) continue;
    seen.add(row.id);
    counts[achievementGroupOf(row.credential_type)] += 1;
  }
  return counts;
}

export function totalAchievements(counts: AchievementCounts): number {
  return counts.certificates + counts.badges + counts.credentials;
}

/** Keeps the first occurrence of each id, in order. */
export function uniqueById<T extends { id: string }>(rows: readonly T[]): T[] {
  const seen = new Set<string>();
  return rows.filter((row) => (seen.has(row.id) ? false : (seen.add(row.id), true)));
}

/** Self-check used by tests: the groups cover every credential type exactly once. */
export function achievementGroupsArePartition(): boolean {
  const all = ACHIEVEMENT_GROUPS.flatMap((g) => ACHIEVEMENT_GROUP_TYPES[g] as readonly string[]);
  return all.length === CREDENTIAL_TYPES.length && new Set(all).size === all.length && CREDENTIAL_TYPES.every((t) => all.includes(t));
}

export const WELCOME_RECENT_LIMIT = 4;

// ---------------------------------------------------------------------------
// Identity
// ---------------------------------------------------------------------------

type ProfileLike = Pick<Profile, 'full_name' | 'username' | 'avatar_url' | 'bio' | 'career_interest'> | null | undefined;

const clean = (value: string | null | undefined) => (typeof value === 'string' ? value.trim() : '');

/** The name used in the greeting: first word of the full name, else the username, else none. */
export function greetingName(profile: ProfileLike): string | null {
  const full = clean(profile?.full_name);
  if (full) return full.split(/\s+/)[0] ?? null;
  const username = clean(profile?.username);
  return username || null;
}

export function welcomeGreeting(profile: ProfileLike): string {
  const name = greetingName(profile);
  return name ? `Welcome back, ${name}!` : 'Welcome back!';
}

export function displayName(profile: ProfileLike): string | null {
  return clean(profile?.full_name) || clean(profile?.username) || null;
}

export function initialsFor(profile: ProfileLike): string {
  const source = displayName(profile);
  if (!source) return '';
  return source
    .split(/[\s._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join('');
}

/** Only https image URLs are shown; anything else falls back to initials. */
export function safeAvatarUrl(url: string | null | undefined): string | null {
  const value = clean(url);
  if (!value) return null;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' ? parsed.toString() : null;
  } catch {
    return null;
  }
}

export const CAREER_FALLBACK = 'Explore your next career direction.';
export const BIO_FALLBACK = 'Add a short bio so this space sounds like you.';

// ---------------------------------------------------------------------------
// Profile completion
// ---------------------------------------------------------------------------

export type ProfileField = 'full_name' | 'username' | 'avatar_url' | 'bio' | 'career_interest';

export const PROFILE_FIELD_LABELS: Record<ProfileField, string> = {
  full_name: 'name',
  username: 'username',
  avatar_url: 'photo',
  bio: 'bio',
  career_interest: 'career interest',
};

const PROFILE_FIELDS: ProfileField[] = ['full_name', 'username', 'avatar_url', 'bio', 'career_interest'];

export interface ProfileCompletion {
  missing: ProfileField[];
  complete: boolean;
  /** 0–100, whole numbers. */
  percent: number;
}

export function profileCompletion(profile: ProfileLike): ProfileCompletion {
  const missing = PROFILE_FIELDS.filter((field) => !clean(profile?.[field]));
  return {
    missing,
    complete: missing.length === 0,
    percent: Math.round(((PROFILE_FIELDS.length - missing.length) / PROFILE_FIELDS.length) * 100),
  };
}

/** "photo, bio and career interest" */
export function listMissingFields(missing: readonly ProfileField[]): string {
  const words = missing.map((f) => PROFILE_FIELD_LABELS[f]);
  if (words.length <= 1) return words.join('');
  return `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}`;
}

// ---------------------------------------------------------------------------
// Welcome messages
// ---------------------------------------------------------------------------

export const WELCOME_MESSAGES: readonly string[] = [
  "Your journey is made of the achievements you've earned and the goals you're working towards.",
  'Every record here is proof of time you invested in yourself.',
  'What you have learned stays with you. This is where it is kept.',
  'Small steps add up. Here is how far yours have taken you.',
  'Your next milestone starts from everything already behind you.',
  'Skills earned, kept in one place, ready when you need them.',
];

/**
 * Picks the message for this launch: never the same one twice in a row.
 * `random` is injectable for tests.
 */
export function nextWelcomeMessageIndex(lastIndex: number | null, count = WELCOME_MESSAGES.length, random: () => number = Math.random): number {
  if (count <= 1) return 0;
  const valid = lastIndex !== null && Number.isInteger(lastIndex) && lastIndex >= 0 && lastIndex < count;
  if (!valid) return Math.floor(random() * count) % count;
  const step = 1 + (Math.floor(random() * (count - 1)) % (count - 1));
  return (lastIndex + step) % count;
}

// ---------------------------------------------------------------------------
// Account isolation
// ---------------------------------------------------------------------------

/**
 * True when cached user data must be dropped: a signed-in user signed out, or a different
 * user signed in. The first sign-in after launch (no previous user) keeps the cache.
 */
export function shouldClearUserCache(previousUserId: string | null | undefined, nextUserId: string | null | undefined): boolean {
  if (!previousUserId) return false;
  return previousUserId !== (nextUserId ?? null);
}
