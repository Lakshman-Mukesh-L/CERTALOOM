# Security

> **Migration note:** During the CERTIFY → CERTALOOM rebrand, all RLS policies, storage bucket rules, file signature validation, and secret boundaries were preserved without modification.

## Data & Storage Isolation

- Row Level Security (RLS) is enabled on every table.
- The `certificates` storage bucket is **private** (`public = false`) with a 10 MB limit and MIME allowlist (`application/pdf`, `image/png`, `image/jpeg`).
- Files are stored at `certificates/{user_id}/{certificate_id}/original.{ext}` and guarded by `storage.foldername(name)[1] = auth.uid()::text`.
- Both client-side and service-layer uploads validate file extension, MIME type, size, and magic-byte file signatures.
- Downloads use short-lived signed URLs (default 300 seconds).

## Secrets & AI Safety

- Only the Supabase publishable/anon key is exposed to frontend bundles.
- AI provider API keys live exclusively in Supabase Edge Function secrets (`supabase/functions/extract-certificate`).
- AI extraction requires explicit user consent, never invents unknown fields (missing values stay `null`), and fails safely without blocking manual entry.
- Audit logs strip sensitive keys (`password`, `token`, `access_token`, `refresh_token`) before insert.
