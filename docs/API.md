# Service & API Reference

All services are exported from `@certify/services`:

- **Auth (`src/auth`)**: `signUp`, `signIn`, `signOut`, `resetPassword`, `updatePassword`, `getCurrentUser`, `getSession`
- **Profiles (`src/profiles`)**: `getProfile`, `updateProfile`, `updateAvatar`, `getUserPreferences`, `upsertUserPreferences`
- **Certificates (`src/certificates`)**: `getCertificateCategories`, `createCertificate`, `getCertificates`, `searchCertificates`, `getCertificateById`, `updateCertificate`, `deleteCertificate`, `getAuditLogs`, `getDashboardStats`, `logAuditEvent`
- **Storage (`src/storage`)**: `uploadCertificate`, `downloadCertificate`, `deleteCertificateFile` (with retry), `getSignedFileUrl`
- **AI (`src/ai`)**: `extractMetadata`, `categorizeCertificate`, `parseCertificateTextLocally`, `LocalHeuristicAIService`, `EdgeFunctionAIService`
