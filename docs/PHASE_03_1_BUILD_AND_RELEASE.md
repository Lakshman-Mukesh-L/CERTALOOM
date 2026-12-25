# Phase 03.1 — Build and Release

## Commands

| Command | What it does |
|---|---|
| `npm run typecheck` | Type-checks shared, services, ui and web |
| `npm test` | Vitest: unit and integration tests |
| `npm run build` | Public website → `apps/web/dist` (deployed by Vercel) |
| `npm run build:desktop-frontend` | Desktop frontend → `apps/web/dist-desktop` |
| `npm run desktop:dev` | Tauri dev window against the Vite dev server on port 1420 |
| `npm run desktop:build` | Desktop frontend + Rust release build + installers for the current OS |
| `npm run desktop:test` | Rust unit tests (`cargo test`) |
| `npm run sync:edge` | Copies `packages/shared/src/phase031.ts` into the `desktop-download` function |

## Supported platforms

| Platform | Status | Output |
|---|---|---|
| Windows 10/11 x64 | **Configured, not yet built.** Built by GitHub Actions (`.github/workflows/desktop-build.yml`) on `windows-latest`. Not verified until the first workflow run succeeds and the installer is tested on a real PC. | `nsis/CERTALOOM_<v>_x64-setup.exe`, `msi/CERTALOOM_<v>_x64_en-US.msi` |
| Linux x64 | **Locally verified** in Claude's Linux workspace: release build succeeded and the app launched to the sign-in screen. Not advertised: no Linux download is offered. | `deb/CERTALOOM_<v>_amd64.deb` (3.0 MB), `appimage/CERTALOOM_<v>_amd64.AppImage` (78 MB) |
| macOS | Not built. Needs a Mac or a `macos-latest` runner plus Apple signing and notarisation. | — |

Only Windows is offered on the download page.

## Windows build on GitHub Actions

1. In GitHub, go to **Settings → Secrets and variables → Actions → Variables** and add:
   - `VITE_SUPABASE_URL` = `https://secdqrqshfjfadtutafm.supabase.co`
   - `VITE_SUPABASE_ANON_KEY` = the **publishable** key (never the service-role key)
2. Push to `main`, or run **Actions → Desktop build → Run workflow**.
3. The `verify` job runs typecheck, tests, the web build and the Rust tests. The `windows` job then builds the installers and writes a `.sha256` next to each.
4. Download the `certaloom-windows-unsigned` artifact from the run.

## Building on your own Windows PC (optional)

1. Move the repository out of OneDrive (for example to `C:\dev\certaloom`). OneDrive rewrites the links npm creates in `node_modules`.
2. Install the Visual Studio 2022 Build Tools with the **Desktop development with C++** workload.
3. Install Rust from https://rustup.rs (stable, `x86_64-pc-windows-msvc`).
4. WebView2 ships with Windows 10/11; the installer bootstraps it if missing.
5. Create `apps/web/.env` with `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
6. Run `npm ci` and then `npm run desktop:build`.

## Publishing a build to the download page

1. Take the `-setup.exe` (preferred) and its `.sha256` from the artifact.
2. In Supabase, go to **Storage → installers**, create the folder `windows`, and upload both files unchanged. The names must keep the Tauri pattern `CERTALOOM_<version>_x64-setup.exe`.
3. Sign in on the website and open `/download`. It shows the newest version, its size and its SHA-256.

The function picks the highest version number; for the same version it prefers the `.exe` over the `.msi`.

## Code signing (required before a production release)

Unsigned builds trigger Windows SmartScreen and cannot prove who published them. Options:

- **Azure Trusted Signing**: monthly subscription; integrates with Tauri's `signCommand`.
- **OV or EV code-signing certificate** from a CA. EV certificates build SmartScreen reputation immediately.

Then set `bundle.windows.certificateThumbprint` (or `signCommand`) in `tauri.conf.json` and store the secret in GitHub Actions secrets, never in the repository. Until then the download page labels builds as test builds and shows the checksum.

## Release checklist

- [ ] Version bumped in `apps/desktop/src-tauri/tauri.conf.json` and `Cargo.toml`
- [ ] `verify` job green
- [ ] Windows installer installed and launched on a clean Windows 10 and 11 PC
- [ ] Sign in, session restore after restart, sign out, and offline banner checked on Windows
- [ ] Installer and `.sha256` uploaded to `installers/windows/`
- [ ] `/download` shows the new version
- [ ] Signed (once a certificate exists)
