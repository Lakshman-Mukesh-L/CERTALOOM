# Service & API Reference

All services are exported from `@certaloom/services`:

> **Migration note:** Previously exported under `@certify/services` (with `createCertifyClient` renamed to `createCertaloomClient`).

- **Auth (`src/auth`)**: `signUp`, `signIn`, `signOut`, `resetPassword`, `updatePassword`, `getCurrentUser`, `getSession`
- **Profiles (`src/profiles`)**: `getProfile`, `updateProfile`, `updateAvatar`, `getUserPreferences`, `upsertUserPreferences`
- **Certificates (`src/certificates`)**: `getCertificateCategories`, `createCertificate`, `getCertificates`, `searchCertificates`, `getCertificateById`, `updateCertificate`, `deleteCertificate`, `getAuditLogs`, `getDashboardStats`, `logAuditEvent`
- **Storage (`src/storage`)**: `uploadCertificate`, `downloadCertificate`, `deleteCertificateFile` (with retry), `getSignedFileUrl`
- **AI (`src/ai`)**: `extractMetadata`, `categorizeCertificate`, `parseCertificateTextLocally`, `LocalHeuristicAIService`, `EdgeFunctionAIService`
- **Discovery (`src/discovery`)**: `getOrganizations`, `getOrganizationBySlug`, `searchCertificationProgrammes`, `getCertificationProgrammeBySlug`, `getCertificationsByIds`, `createOrganization`, `createCertificationProgramme`, `updatePublicationStatus`, `upsertCertificationPricing`, `addCertificationSource`
- **Learning & Moderation (`src/learning`)**: `getUserRoles`, `getSavedCertifications`, `saveCertification`, `unsaveCertification`, `getLearningPlans`, `addToLearningPlan`, `updateLearningPlan`, `deleteLearningPlan`, `getUserSkills`, `upsertUserSkill`, `createSubmission`, `getSubmissions`, `reviewSubmission`
- **AI Recommendations (`src/recommendations`)**: `generateGroundedRecommendations`
- **Verification & Showcase (`src/verification`)**: `createVerificationRequest`, `getVerificationRequests`, `getVerificationRequestById`, `attachEvidenceFile`, `attachEvidenceLink`, `resubmitVerificationRequest`, `submitReviewerDecision`, `getReviewsForRequest`, `getIssuerVerificationMethod`, `publishToShowcase`, `removeFromShowcase`, `getMyShowcaseEntries`, `getPublicShowcaseBySlug`
