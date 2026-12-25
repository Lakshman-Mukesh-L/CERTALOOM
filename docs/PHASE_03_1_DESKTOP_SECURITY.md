# Phase 03.1 — Desktop Security

## Summary

| Area | Setting | Where |
|---|---|---|
| Permissions | `core:app:allow-version`, three secure-store commands, `opener:allow-open-url` for `https://*` and `mailto:*` only | `src-tauri/capabilities/main.json` |
| App commands | Denied unless granted; declared in the app manifest | `src-tauri/build.rs` |
| Shell / process / filesystem / HTTP / updater | **Not enabled** | — |
| Global Tauri object | `withGlobalTauri: false` | `tauri.conf.json` |
| Prototype freezing | `freezePrototype: false`: a bundled dependency assigns `toString` on load and the app rendered blank with it on (found by launching the build). `script-src 'self'` still blocks injected scripts | `tauri.conf.json` |
| CSP | `script-src 'self'`, `object-src 'none'`, network limited to this Supabase project, no `unsafe-eval` | `tauri.conf.json` |
| Navigation | Only the bundled app origin (and the dev server in debug builds); https links go to the system browser | `src-tauri/src/navigation.rs`, `lib.rs` |
| External links | `DesktopLinkGuard` opens off-site links with the opener plugin | `apps/web/src/components/DesktopLinkGuard.tsx` |
| Session tokens | OS credential store; key allow-list; chunked under Windows limits | `src-tauri/src/secure_store.rs` |
| Secrets in the binary | None. Only the publishable Supabase key, which is public by design | build environment |
| Logging | No token or user data is logged; the error boundary does not log | `AppErrorBoundary.tsx`, `secure_store.rs` |
| Deep links | Not used | — |

## Content Security Policy

```text
default-src 'self'; script-src 'self';
connect-src 'self' ipc: http://ipc.localhost https://secdqrqshfjfadtutafm.supabase.co wss://secdqrqshfjfadtutafm.supabase.co;
img-src 'self' data: blob: https://secdqrqshfjfadtutafm.supabase.co;
style-src 'self' 'unsafe-inline'; font-src 'self' data:;
frame-src 'self' blob: https://secdqrqshfjfadtutafm.supabase.co;
object-src 'none'; base-uri 'self'; form-action 'self'
```

`style-src 'unsafe-inline'` is needed for React inline styles (tilt and progress bars). Scripts stay `'self'` only. Changing the Supabase project requires updating these hosts.

## Navigation rules (tested in Rust)

Allowed: `tauri://localhost/*`, `http(s)://tauri.localhost/*` (no port), `about:blank`, and `http://localhost:1420` in debug builds only.
Refused: every other origin, including look-alikes such as `tauri.localhost.evil.example`, `file:` and `javascript:`.

## Download authorization

- Installers sit in the private `installers` bucket, with **no storage policies**, so clients can neither list nor read it.
- `desktop-download` (gateway JWT check plus `auth.getUser()`) lists the bucket with the service role on the server and returns a **60-second** signed URL and, when present, the published SHA-256.
- CORS is limited to `https://certaloom.vercel.app` and `http://localhost:5173` (override with `DOWNLOAD_ALLOWED_ORIGINS`).
- **This does not prevent redistribution.** Anyone can share a downloaded installer. Protection of user data comes from the app requiring sign-in and from RLS, not from the download gate.

## Supabase hardening in this phase

The additive migration `20261225000001_phase031_desktop_distribution.sql`:

- revokes API access to the trigger function `handle_new_user` from `public`, `anon` and `authenticated`
- revokes `has_role` and `is_moderator_or_admin` from `anon` and `public` (signed-in users keep them for RLS); verified that no anon policy calls them
- pins `handle_updated_at`'s `search_path`

No policy is dropped or loosened, and RLS stays on for all 20 tables.

**Still open:** `pg_trgm` in the `public` schema (moving it can break trigram indexes; plan it separately), and leaked password protection (dashboard toggle).

## Code signing

Builds are unsigned. Windows shows a SmartScreen warning, and users cannot verify the publisher. The download page says so and shows the SHA-256. Before calling a release production-ready, sign it: an OV or EV certificate, or Azure Trusted Signing (see the build and release doc).
