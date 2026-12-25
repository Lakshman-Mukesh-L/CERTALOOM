# Phase 03.1 — Authentication

## Methods

CERTALOOM uses Supabase Auth with **email and password** only. The live project has no OAuth identities, so no OAuth flow was added for desktop. If a provider is enabled later, use Supabase's PKCE flow with a registered deep link (`tauri-plugin-deep-link`), validate `state`, and allow-list the redirect. Do not pass tokens through arbitrary URLs.

## Flows

| Flow | Website | Desktop |
|---|---|---|
| Sign in | `/login`, `signIn()` | Same page and service |
| Create account | `/register`, `signUp()` with `emailRedirectTo` = website `/dashboard` | Same; the confirmation link opens the **website** |
| Forgot password | `/forgot-password`, `resetPassword()` with `redirectTo` = website `/reset-password` | Same; the desktop notes that the link opens in the browser |
| Set new password | `/reset-password` (new): waits for the recovery session, then `updatePassword()` | Not included: done on the website, then sign in on desktop |
| Session restore | `localStorage` | OS credential store, read at start-up by `DesktopEntry` |
| Expired session | `SIGNED_OUT` without a user action → sign-in with "Your session ended" | Same |
| Sign out | `signOut()`; if offline, local sign-out still clears the session | Same; the keychain entry is deleted |
| Protected routes | `ProtectedRoute` | Same |

**Fixed in this phase:** reset links used to land on `/login`, and no page let the user set a new password. `/reset-password` now completes the flow.

## Post-sign-in redirects

`sanitizeReturnPath()` accepts only same-site paths (`/download`, `/vault/…`). Absolute URLs, `//host`, backslashes, `javascript:` and control characters fall back to `/dashboard`. This prevents open redirects through the `from` state.

## Desktop session storage

```text
supabase-js ──storage adapter──▶ platform/index.ts ──invoke──▶ lib.rs secure_store_* ──▶ keyring
                                                                                        ├─ Windows Credential Manager
                                                                                        ├─ macOS Keychain
                                                                                        └─ Linux Secret Service
```

- Service name `com.certaloom.vault`; account name = the Supabase storage key.
- Only `sb-<project>-auth-token` and `sb-<project>-auth-token-code-verifier` are accepted, both in TypeScript and in Rust. Any other key is refused.
- Values over 1,800 bytes are split into numbered entries (Windows allows 2,560 bytes per credential) and joined on read. A missing chunk is treated as signed out.
- Nothing is written to plain files, logs or `localStorage` on desktop. The theme preference still uses `localStorage`; it is not sensitive.
- Linux needs a running Secret Service (GNOME Keyring or KWallet). Without one, sign-in still works but the session cannot be saved, so the user signs in each launch.

## Supabase dashboard settings (must be set by the project owner)

- **Site URL:** `https://certaloom.vercel.app`
- **Redirect URLs:** `https://certaloom.vercel.app/**` and `http://localhost:5173/**`
- **Leaked password protection:** turn on (advisor warning).

These cannot be changed from the repository; `supabase/config.toml` only affects local development.
