import { describe, expect, it } from 'vitest';
import {
  ACHIEVEMENT_GROUP_TYPES,
  BIO_FALLBACK,
  CAREER_FALLBACK,
  CREDENTIAL_TYPES,
  WELCOME_MESSAGES,
  achievementGroupOf,
  achievementGroupsArePartition,
  countAchievements,
  displayName,
  greetingName,
  initialsFor,
  listMissingFields,
  nextWelcomeMessageIndex,
  profileCompletion,
  safeAvatarUrl,
  shouldClearUserCache,
  totalAchievements,
  uniqueById,
  welcomeGreeting,
} from '@certaloom/shared';

const full = {
  full_name: 'Lakshman Mukesh',
  username: 'lakshman',
  avatar_url: 'https://example.com/me.png',
  bio: 'Cloud learner.',
  career_interest: 'Cloud engineering',
};

describe('Phase 03.2 personalisation', () => {
  it('greets by first name', () => {
    expect(greetingName(full)).toBe('Lakshman');
    expect(welcomeGreeting(full)).toBe('Welcome back, Lakshman!');
  });

  it('falls back to the username, then to a generic greeting', () => {
    expect(welcomeGreeting({ ...full, full_name: null })).toBe('Welcome back, lakshman!');
    expect(welcomeGreeting({ ...full, full_name: '   ', username: null })).toBe('Welcome back!');
    expect(welcomeGreeting(null)).toBe('Welcome back!');
  });

  it('builds display name and initials, with empty initials when nothing is known', () => {
    expect(displayName(full)).toBe('Lakshman Mukesh');
    expect(initialsFor(full)).toBe('LM');
    expect(initialsFor({ ...full, full_name: null, username: 'john_doe' })).toBe('JD');
    expect(initialsFor(null)).toBe('');
  });

  it('shows only https avatar URLs', () => {
    expect(safeAvatarUrl('https://cdn.example.com/a.png')).toBe('https://cdn.example.com/a.png');
    expect(safeAvatarUrl('http://cdn.example.com/a.png')).toBeNull();
    expect(safeAvatarUrl('javascript:alert(1)')).toBeNull();
    expect(safeAvatarUrl('data:image/png;base64,AAAA')).toBeNull();
    expect(safeAvatarUrl('not a url')).toBeNull();
    expect(safeAvatarUrl(null)).toBeNull();
  });

  it('reports profile completion and missing fields', () => {
    expect(profileCompletion(full)).toEqual({ missing: [], complete: true, percent: 100 });
    const partial = profileCompletion({ ...full, avatar_url: null, bio: '' });
    expect(partial.complete).toBe(false);
    expect(partial.missing).toEqual(['avatar_url', 'bio']);
    expect(partial.percent).toBe(60);
    expect(listMissingFields(partial.missing)).toBe('photo and bio');
    expect(profileCompletion(null).percent).toBe(0);
    expect(listMissingFields(['full_name', 'username', 'bio'])).toBe('name, username and bio');
  });

  it('has friendly fallback copy for missing fields', () => {
    expect(CAREER_FALLBACK).toBe('Explore your next career direction.');
    expect(BIO_FALLBACK.length).toBeGreaterThan(10);
  });

  it('never repeats the previous welcome message', () => {
    for (let last = 0; last < WELCOME_MESSAGES.length; last++) {
      for (const r of [0, 0.2, 0.5, 0.99]) {
        const next = nextWelcomeMessageIndex(last, WELCOME_MESSAGES.length, () => r);
        expect(next).not.toBe(last);
        expect(next).toBeGreaterThanOrEqual(0);
        expect(next).toBeLessThan(WELCOME_MESSAGES.length);
      }
    }
    expect(nextWelcomeMessageIndex(null, 6, () => 0.5)).toBe(3);
    expect(nextWelcomeMessageIndex(99, 6, () => 0)).toBe(0);
    expect(nextWelcomeMessageIndex(0, 1)).toBe(0);
  });
});

describe('Phase 03.2 achievement counting', () => {
  it('maps every credential type to exactly one group', () => {
    expect(achievementGroupsArePartition()).toBe(true);
    const all = Object.values(ACHIEVEMENT_GROUP_TYPES).flat();
    expect(all.sort()).toEqual([...CREDENTIAL_TYPES].sort());
  });

  it('assigns groups by credential type', () => {
    expect(achievementGroupOf('certification')).toBe('certificates');
    expect(achievementGroupOf('course_completion')).toBe('certificates');
    expect(achievementGroupOf('bootcamp')).toBe('certificates');
    expect(achievementGroupOf('workshop')).toBe('certificates');
    expect(achievementGroupOf('badge')).toBe('badges');
    expect(achievementGroupOf('license')).toBe('credentials');
    expect(achievementGroupOf('diploma')).toBe('credentials');
    expect(achievementGroupOf('other')).toBe('credentials');
    expect(achievementGroupOf(null)).toBe('credentials');
  });

  it('counts certificates, badges and credentials separately', () => {
    const counts = countAchievements([
      { id: '1', credential_type: 'certification' },
      { id: '2', credential_type: 'badge' },
      { id: '3', credential_type: 'badge' },
      { id: '4', credential_type: 'license' },
      { id: '5', credential_type: 'workshop' },
    ]);
    expect(counts).toEqual({ certificates: 2, badges: 2, credentials: 1 });
    expect(totalAchievements(counts)).toBe(5);
  });

  it('counts each record once even if a list repeats it', () => {
    const counts = countAchievements([
      { id: 'a', credential_type: 'badge' },
      { id: 'a', credential_type: 'badge' },
      { id: 'b', credential_type: 'diploma' },
    ]);
    expect(counts).toEqual({ certificates: 0, badges: 1, credentials: 1 });
    expect(uniqueById([{ id: 'x' }, { id: 'y' }, { id: 'x' }])).toEqual([{ id: 'x' }, { id: 'y' }]);
  });

  it('handles an empty vault', () => {
    expect(countAchievements([])).toEqual({ certificates: 0, badges: 0, credentials: 0 });
  });
});

describe('Phase 03.2 account isolation', () => {
  it('clears cached data on sign-out and on account switch only', () => {
    expect(shouldClearUserCache(null, 'a')).toBe(false); // first sign-in after launch
    expect(shouldClearUserCache('a', 'a')).toBe(false); // token refresh
    expect(shouldClearUserCache('a', null)).toBe(true); // sign-out
    expect(shouldClearUserCache('a', 'b')).toBe(true); // switch
    expect(shouldClearUserCache(undefined, undefined)).toBe(false);
  });
});
