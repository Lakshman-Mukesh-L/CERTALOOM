# Architecture

CERTIFY follows a modular monorepo layout with strict separation of concerns:

- **Shared domain (`@certify/shared`)**: Single source of truth for TypeScript interfaces, Zod validation schemas, constants, file signature checks, and date helpers.
- **Service layer (`@certify/services`)**: All Supabase calls, storage handling, audit logging, and the provider-independent AI interface live here—never inside React components.
- **UI primitives (`@certify/ui`)**: Accessible, theme-aware Tailwind components (`Button`, `Card`, `Input`, `Select`, `Textarea`, `Badge`).
- **Web application (`@certify/web`)**: React Router, TanStack Query, React Hook Form + Zod, and Recharts.
- **Desktop shell (`@certify/desktop`)**: Tauri 2 wraps `apps/web/dist` directly so business logic is never duplicated.

## Future Compatibility

The schema and service layer are structured to add public portfolios, issuer/certification discovery databases, learning roadmaps, notifications, and mobile clients without breaking Phase 01 tables or service signatures.
