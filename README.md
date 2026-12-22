# CERTALOOM — Credentials. Connected.

> **Rebranding note:** Previously developed during Phase 01 under the working name **CERTIFY**. All product branding and internal workspace packages (`@certify/*`) have been migrated to **CERTALOOM** (`@certaloom/*`). Database schemas, storage buckets, and Supabase project configuration remain unchanged.

A secure, modular certificate vault and credential management platform built with React, TypeScript, Tailwind CSS, Supabase (PostgreSQL + Auth + Storage + RLS + Edge Functions), and a Tauri 2 desktop shell.

## Structure

```text
apps/
  web/        React + Vite + Tailwind + TanStack Query + Recharts web app
  desktop/    Tauri 2 desktop shell sharing apps/web UI
packages/
  shared/     Types, Zod schemas, constants, and file/date validation helpers
  services/   Supabase client, auth, profiles, certificates, storage, and AI service layer
  ui/         Reusable UI primitives (Button, Card, Input, Select, Textarea, Badge)
supabase/
  migrations/ PostgreSQL schema, indexes, triggers, RLS, and private storage policies
  seed/       Initial certificate categories
  functions/  Provider-independent extract-certificate Edge Function
tests/
  unit/       Validation, file signature, and AI heuristic extraction tests
  integration/ Service boundary & cross-user isolation tests
docs/         ARCHITECTURE.md, DATABASE.md, SECURITY.md, API.md, TESTING.md
```

## Quick Start

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure environment**
   Copy `.env.example` to `apps/web/.env` and set your Supabase URL and publishable/anon key.
   Never place AI provider API keys or the Supabase `service_role` key in `VITE_*` variables.

3. **Apply Supabase migrations & seed**
   ```bash
   npx supabase login
   npx supabase link --project-ref secdqrqshfjfadtutafm
   npx supabase db push
   ```
   Also deploy the Edge Function if using server-side AI extraction:
   ```bash
   npx supabase functions deploy extract-certificate
   ```

4. **Run the web app**
   ```bash
   npm run dev
   ```

5. **Run automated checks**
   ```bash
   npm run typecheck
   npm test
   npm run build
   ```

6. **Desktop app (Tauri 2)**
   Requires Rust (`rustup`) and platform webview prerequisites.
   ```bash
   npm run desktop:dev
   ```
