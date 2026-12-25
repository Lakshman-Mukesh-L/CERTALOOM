import { describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import type { SupabaseClient } from '@supabase/supabase-js';
import { getAchievementSummary } from '@certaloom/services';

type Row = { id: string; user_id: string; credential_type: string; created_at: string; title: string };

/**
 * A minimal PostgREST stand-in: records every filter, enforces RLS-like ownership for the
 * signed-in user, and supports head counts, .in(), .order() and .limit().
 */
function fakeClient(rows: Row[], signedInUser: string, opts: { failOn?: 'count' | 'list'; nullCount?: boolean } = {}) {
  const calls: Array<{ head: boolean; filters: Record<string, unknown>; limit?: number }> = [];
  const client = {
    from: vi.fn((table: string) => {
      expect(table).toBe('certificates');
      const state: { head: boolean; filters: Record<string, unknown>; limit?: number; asc?: boolean } = { head: false, filters: {} };
      const run = () => {
        calls.push({ head: state.head, filters: { ...state.filters }, limit: state.limit });
        if (opts.failOn === (state.head ? 'count' : 'list')) return { data: null, count: null, error: { message: 'network down', status: 503 } };
        let out = rows.filter((r) => r.user_id === signedInUser); // RLS
        if (state.filters.user_id) out = out.filter((r) => r.user_id === state.filters.user_id);
        if (state.filters.credential_type) out = out.filter((r) => (state.filters.credential_type as string[]).includes(r.credential_type));
        out = [...out].sort((a, b) => b.created_at.localeCompare(a.created_at));
        if (state.head) return { data: null, count: opts.nullCount ? null : out.length, error: null };
        return { data: out.slice(0, state.limit ?? out.length), count: null, error: null };
      };
      const q: Record<string, unknown> = {
        select: (_cols: string, o?: { head?: boolean }) => ((state.head = Boolean(o?.head)), q),
        eq: (col: string, v: unknown) => ((state.filters[col] = v), q),
        in: (col: string, v: unknown) => ((state.filters[col] = v), q),
        order: () => q,
        limit: (n: number) => ((state.limit = n), q),
        then: (res: (v: unknown) => unknown, rej: (e: unknown) => unknown) => Promise.resolve(run()).then(res, rej),
      };
      return q;
    }),
  } as unknown as SupabaseClient;
  return { client, calls };
}

const row = (id: string, user: string, type: string, hoursAgo: number): Row => ({
  id,
  user_id: user,
  credential_type: type,
  title: `Record ${id}`,
  created_at: new Date(Date.UTC(2026, 11, 25) - hoursAgo * 3_600_000).toISOString(),
});

const A = 'user-a';
const B = 'user-b';
const vault = [
  row('a1', A, 'certification', 1),
  row('a2', A, 'course_completion', 2),
  row('a3', A, 'badge', 3),
  row('a4', A, 'license', 4),
  row('a5', A, 'diploma', 5),
  row('a6', A, 'workshop', 6),
  row('b1', B, 'badge', 0),
  row('b2', B, 'certification', 0),
];

describe('getAchievementSummary', () => {
  it('returns separate counts that add up to the vault total', async () => {
    const { client } = fakeClient(vault, A);
    const s = await getAchievementSummary(client, A);
    expect(s.counts).toEqual({ certificates: 3, badges: 1, credentials: 2 });
    expect(s.total).toBe(6);
  });

  it('only ever reads the signed-in user’s records', async () => {
    const { client, calls } = fakeClient(vault, A);
    const s = await getAchievementSummary(client, A);
    expect(calls.every((c) => c.filters.user_id === A)).toBe(true);
    expect(s.recent.some((r) => r.id.startsWith('b'))).toBe(false);
    const { client: clientB } = fakeClient(vault, B);
    const sb = await getAchievementSummary(clientB, B);
    expect(sb.counts).toEqual({ certificates: 1, badges: 1, credentials: 0 });
    expect(sb.recent.map((r) => r.id).sort()).toEqual(['b1', 'b2']);
  });

  it('uses head-only counts and a limited recent query (never the whole vault)', async () => {
    const { client, calls } = fakeClient(vault, A);
    const s = await getAchievementSummary(client, A);
    expect(calls.filter((c) => c.head)).toHaveLength(3);
    const list = calls.filter((c) => !c.head);
    expect(list).toHaveLength(1);
    expect(list[0]!.limit).toBe(4);
    expect(s.recent.map((r) => r.id)).toEqual(['a1', 'a2', 'a3', 'a4']);
  });

  it('caps the recent limit', async () => {
    const { client, calls } = fakeClient(vault, A);
    await getAchievementSummary(client, A, 500);
    expect(calls.find((c) => !c.head)!.limit).toBe(12);
  });

  it('handles an empty vault with real zeros', async () => {
    const { client } = fakeClient([], A);
    const s = await getAchievementSummary(client, A);
    expect(s).toEqual({ counts: { certificates: 0, badges: 0, credentials: 0 }, total: 0, recent: [] });
  });

  it('reflects updated and deleted records on the next call', async () => {
    const rows = [...vault];
    const { client } = fakeClient(rows, A);
    expect((await getAchievementSummary(client, A)).counts.badges).toBe(1);
    rows.push(row('a7', A, 'badge', 0));
    expect((await getAchievementSummary(client, A)).counts.badges).toBe(2);
    rows.find((r) => r.id === 'a7')!.credential_type = 'license'; // re-typed elsewhere
    const after = await getAchievementSummary(client, A);
    expect(after.counts).toEqual({ certificates: 3, badges: 1, credentials: 3 });
    rows.splice(rows.findIndex((r) => r.id === 'a7'), 1);
    expect((await getAchievementSummary(client, A)).total).toBe(6);
  });

  it('removes duplicate rows from the recent list', async () => {
    const { client } = fakeClient([row('d1', A, 'badge', 1), row('d1', A, 'badge', 1), row('d2', A, 'badge', 2)], A);
    const s = await getAchievementSummary(client, A);
    expect(s.recent.map((r) => r.id)).toEqual(['d1', 'd2']);
  });

  it('fails instead of inventing numbers', async () => {
    await expect(getAchievementSummary(fakeClient(vault, A, { failOn: 'count' }).client, A)).rejects.toThrow('network down');
    await expect(getAchievementSummary(fakeClient(vault, A, { failOn: 'list' }).client, A)).rejects.toThrow('network down');
    await expect(getAchievementSummary(fakeClient(vault, A, { nullCount: true }).client, A)).rejects.toThrow(/could not be counted/);
  });

  it('refuses to run without a user', async () => {
    await expect(getAchievementSummary(fakeClient(vault, A).client, '')).rejects.toThrow(/Sign in/);
  });
});

describe('Welcome screen wiring', () => {
  const root = path.resolve(__dirname, '../..');
  const read = (p: string) => readFileSync(path.join(root, p), 'utf8');

  it('desktop has the welcome route and lands there; the website does not', () => {
    const routing = read('apps/web/src/routing.ts');
    expect(routing).toMatch(/welcome: true,\s*signedInHome: '\/welcome',\s*router: 'hash'/);
    expect(routing).toMatch(/welcome: false,\s*signedInHome: '\/dashboard',\s*router: 'browser'/);
    expect(read('apps/web/src/pages/DesktopEntry.tsx')).toContain('<Navigate to="/welcome" replace />');
  });

  it('welcome route sits inside ProtectedRoute and the cache guard is mounted', () => {
    const app = read('apps/web/src/App.tsx');
    const protectedStart = app.indexOf('<Route element={<ProtectedRoute />}>');
    const welcome = app.indexOf('path="/welcome"');
    expect(protectedStart).toBeGreaterThan(-1);
    expect(welcome).toBeGreaterThan(protectedStart);
    expect(app).toContain('<UserCacheGuard />');
  });

  it('welcome query keys are scoped by user and live under the certificates prefix', () => {
    const hooks = read('apps/web/src/hooks/useWelcome.ts');
    expect(hooks).toContain("['certificates', userId, 'welcome-summary']");
    expect(hooks).toContain("['profile', userId]");
    expect(hooks).toContain('profile.id === userId');
  });

  it('main action opens the workspace and respects reduced motion', () => {
    const page = read('apps/web/src/pages/WelcomePage.tsx');
    expect(page).toContain('Reach Your Hall of Achievement');
    expect(page).toContain("navigate('/dashboard')");
    expect(page).toContain('prefers-reduced-motion');
    expect(page).not.toMatch(/service_role|SERVICE_ROLE/);
  });
});
