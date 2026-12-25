import { BrowserRouter, HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from './hooks/useAuth';
import { ThemeProvider } from './hooks/useTheme';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AppLayout } from './layouts/AppLayout';
import { LandingPage } from './pages/LandingPage';
import { ForgotPasswordPage, LoginPage, RegisterPage } from './pages/AuthPages';
import { ResetPasswordPage } from './pages/ResetPasswordPage';
import { DownloadPage } from './pages/DownloadPage';
import { PrivacyPage } from './pages/PrivacyPage';
import { DesktopEntry } from './pages/DesktopEntry';
import { WelcomePage } from './pages/WelcomePage';
import { UserCacheGuard } from './components/UserCacheGuard';
import { AppErrorBoundary } from './components/AppErrorBoundary';
import { DesktopLinkGuard } from './components/DesktopLinkGuard';
import { APP_TARGET } from './platform';
import { routeAvailability } from './routing';
import { DashboardPage } from './pages/DashboardPage';
import { VaultPage } from './pages/VaultPage';
import { CertificateDetailPage } from './pages/CertificateDetailPage';
import { ExplorePage } from './pages/ExplorePage';
import { CertificationProgrammeDetailPage } from './pages/CertificationProgrammeDetailPage';
import { OrganizationDetailPage, OrganizationsPage } from './pages/OrganizationsPage';
import { ComparePage } from './pages/ComparePage';
import { LearningPage } from './pages/LearningPage';
import { AIAssistantPage } from './pages/AIAssistantPage';
import { SubmitCertificationPage } from './pages/SubmitCertificationPage';
import { VerificationPage } from './pages/VerificationPage';
import { VerificationDetailPage } from './pages/VerificationDetailPage';
import { ReviewerPage } from './pages/ReviewerPage';
import { PublicShowcaseViewPage, ShowcaseManagerPage } from './pages/ShowcasePage';
import { AdminPage } from './pages/AdminPage';
import { ProfilePage } from './pages/ProfilePage';
import { SettingsPage } from './pages/SettingsPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
      // Desktop and web read the same records: refresh when the window regains focus or the
      // network returns, so a change made on one shows up on the other.
      refetchOnWindowFocus: true,
      refetchOnReconnect: true,
    },
  },
});

const routes = routeAvailability(APP_TARGET);
const Router = routes.router === 'hash' ? HashRouter : BrowserRouter;

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AuthProvider>
          <UserCacheGuard />
          <Router>
            <DesktopLinkGuard />
            <AppErrorBoundary>
            <Routes>
              <Route path="/" element={routes.marketingLanding ? <LandingPage /> : <DesktopEntry />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              {routes.passwordResetLink && <Route path="/reset-password" element={<ResetPasswordPage />} />}
              {routes.privacy && <Route path="/privacy" element={<PrivacyPage />} />}
              {routes.publicShowcase && <Route path="/showcase/:slug" element={<PublicShowcaseViewPage />} />}

              <Route element={<ProtectedRoute />}>
                {routes.desktopDownload && <Route path="/download" element={<DownloadPage />} />}
                {routes.welcome && <Route path="/welcome" element={<WelcomePage />} />}
                <Route element={<AppLayout />}>
                  <Route path="/dashboard" element={<DashboardPage />} />
                  <Route path="/vault" element={<VaultPage />} />
                  <Route path="/vault/:id" element={<CertificateDetailPage />} />
                  <Route path="/explore" element={<ExplorePage />} />
                  <Route path="/explore/:slug" element={<CertificationProgrammeDetailPage />} />
                  <Route path="/organizations" element={<OrganizationsPage />} />
                  <Route path="/organizations/:slug" element={<OrganizationDetailPage />} />
                  <Route path="/compare" element={<ComparePage />} />
                  <Route path="/learning" element={<LearningPage />} />
                  <Route path="/verification" element={<VerificationPage />} />
                  <Route path="/verification/:id" element={<VerificationDetailPage />} />
                  <Route path="/reviewer" element={<ReviewerPage />} />
                  <Route path="/showcase" element={<ShowcaseManagerPage />} />
                  <Route path="/assistant" element={<AIAssistantPage />} />
                  <Route path="/submit" element={<SubmitCertificationPage />} />
                  <Route path="/admin" element={<AdminPage />} />
                  <Route path="/profile" element={<ProfilePage />} />
                  <Route path="/settings" element={<SettingsPage />} />
                </Route>
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
            </AppErrorBoundary>
          </Router>
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
