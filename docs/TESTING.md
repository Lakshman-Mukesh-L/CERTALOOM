# Testing Strategy

> **Migration note:** Test imports were updated from `@certify/*` to `@certaloom/*` during the CERTIFY → CERTALOOM rebrand. All existing test assertions remain intact.

- **Unit tests (`tests/unit/`)**: Zod schemas, file metadata & magic-byte signature validation, storage path generation, date helpers, and local AI metadata extraction.
- **Integration tests (`tests/integration/`)**: Service-layer contract verification and mocked Supabase authorization/CRUD checks.
- **Manual RLS verification**: Create two independent Supabase accounts (User A and User B), upload a certificate as User A, and confirm User B cannot SELECT, UPDATE, DELETE, or generate a signed URL for User A's record or file.

Run all automated tests with:

```bash
npm test
```
