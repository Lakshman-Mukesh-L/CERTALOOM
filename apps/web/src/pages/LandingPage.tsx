import { Link } from 'react-router-dom';
import { ArrowRight, BadgeCheck, Monitor } from 'lucide-react';
import { Button } from '@certaloom/ui';
import { useAuth } from '../hooks/useAuth';
import { Logo } from '../components/Logo';
import { ThemeToggle } from '../components/ThemeToggle';
import { HeroRecord } from '../components/landing/HeroRecord';

// What CERTALOOM does today. Each line maps to a shipped page; planned items say so.
const capabilities: { title: string; body: string; planned?: boolean }[] = [
  {
    title: 'Certificates and licences',
    body: 'Upload certificates, licences and course completions as PDF, PNG or JPG. Each one becomes a record you can search, sort and open in its original form.',
  },
  {
    title: 'Digital badges',
    body: 'Keep badges beside your certificates, with the issuer, dates and credential ID in the same record.',
  },
  {
    title: 'Organised your way',
    body: 'Filter by category, issuer, credential type and verification status, and see what expires in the next 60 days.',
  },
  {
    title: 'Details filled in for you',
    body: 'The document assistant reads the title, issuer, dates and credential ID from your file. Nothing is saved until you review and approve it.',
  },
  {
    title: 'Certification discovery',
    body: 'Browse certification programmes by issuer and field, and compare them side by side before you commit.',
  },
  {
    title: 'Learning plan',
    body: 'Save the certifications you are working towards and track your progress next to what you already hold.',
  },
  {
    title: 'Achievement tracking',
    body: 'Send a credential for verification, follow its review, and share the records you choose on a public page.',
  },
  {
    title: 'Career roadmaps',
    body: 'Suggested paths from one certification to the next, based on your field.',
    planned: true,
  },
];

export function LandingPage() {
  const { user } = useAuth();
  const primaryHref = user ? '/dashboard' : '/register';

  return (
    <div className="min-h-screen bg-paper text-ink">
      <header className="border-b border-rule">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to="/" aria-label="CERTALOOM home">
            <Logo />
          </Link>
          <nav className="flex items-center gap-1 sm:gap-2" aria-label="Main">
            <a href="#features" className="hidden h-9 items-center rounded px-3 text-[13px] font-medium text-ink/80 hover:bg-wash hover:text-ink md:inline-flex">
              Features
            </a>
            <a href="#desktop" className="hidden h-9 items-center rounded px-3 text-[13px] font-medium text-ink/80 hover:bg-wash hover:text-ink md:inline-flex">
              Desktop app
            </a>
            <Link to="/privacy" className="hidden h-9 items-center rounded px-3 text-[13px] font-medium text-ink/80 hover:bg-wash hover:text-ink lg:inline-flex">
              Privacy
            </Link>
            <ThemeToggle />
            {user ? (
              <Link to="/dashboard">
                <Button size="sm">Open your vault</Button>
              </Link>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="ghost" size="sm">
                    Sign in
                  </Button>
                </Link>
                <Link to="/register" className="hidden sm:block">
                  <Button size="sm">Create account</Button>
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      <main>
        {/* Hero: the certificate face (Caslon) beside the record the product keeps. */}
        <section className="mx-auto grid max-w-6xl items-center gap-16 overflow-x-clip px-4 pb-20 pt-14 sm:px-6 lg:grid-cols-[1.15fr_0.85fr] lg:gap-16 lg:pb-28 lg:pt-24">
          <div>
            <h1 className="font-serif text-[2.75rem] leading-[1.08] tracking-display sm:text-6xl lg:text-[4.5rem]">
              Your achievements deserve a place.
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted">
              Discover, organise and manage your professional credentials in one connected workspace. CERTALOOM keeps
              your certificates, licences and badges in a private vault and tells you before anything expires.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-3">
              <Link to={primaryHref}>
                <Button size="lg">
                  {user ? 'Open your vault' : 'Get started'}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </Link>
              <a href="#features">
                <Button variant="outline" size="lg">
                  Explore CERTALOOM
                </Button>
              </a>
            </div>
            <p className="mt-5 text-sm text-muted">
              Free to use. Your files stay private to your account.
              {!user && (
                <>
                  {' '}
                  Already have an account?{' '}
                  <Link to="/login" className="font-medium text-ink underline decoration-ink/30 underline-offset-4 hover:decoration-ink">
                    Sign in
                  </Link>
                </>
              )}
            </p>
          </div>

          <HeroRecord />
        </section>

        {/* Capabilities as a ruled list rather than a card grid: it reads like a document. */}
        <section id="features" className="scroll-mt-6 border-t border-rule">
          <div className="mx-auto grid max-w-6xl gap-10 px-4 py-20 sm:px-6 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16 lg:py-24">
            <div className="lg:sticky lg:top-10 lg:self-start">
              <h2 className="font-serif text-3xl leading-tight tracking-display sm:text-4xl">
                Built around the papers you already have.
              </h2>
              <p className="mt-4 max-w-sm leading-relaxed text-muted">
                No new format to learn. Add the file your issuer gave you and CERTALOOM keeps the rest in order.
              </p>
            </div>
            <dl className="divide-y divide-rule border-y border-rule">
              {capabilities.map((item) => (
                <div key={item.title} className="grid gap-2 py-7 sm:grid-cols-[13rem_1fr] sm:gap-8">
                  <dt className="font-medium">
                    {item.title}
                    {item.planned && (
                      <span className="ml-2 rounded-full border border-ink/20 px-2 py-0.5 align-middle text-xs font-normal text-muted">
                        Planned
                      </span>
                    )}
                  </dt>
                  <dd className="leading-relaxed text-muted">{item.body}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {/* The one inverted band: proving a credential to someone else. */}
        <section className="bg-ink text-paper">
          <div className="mx-auto grid max-w-6xl gap-12 px-4 py-20 sm:px-6 lg:grid-cols-2 lg:gap-20 lg:py-24">
            <div>
              <h2 className="font-serif text-3xl leading-tight tracking-display sm:text-4xl">
                Ready when someone asks for proof.
              </h2>
              <p className="mt-4 max-w-md leading-relaxed text-paper/70">
                Send a credential for verification and track its review. Then choose which records appear on a public
                page you can share with an employer or client, and switch it off whenever you like.
              </p>
            </div>
            <div className="space-y-4 self-end">
              <div className="rounded-lg border border-paper/20 p-5">
                <p className="text-sm text-paper/60">Your public showcase</p>
                <p className="mt-1 break-all font-mono text-[15px]">certaloom.vercel.app/showcase/your-name</p>
              </div>
              <div className="flex items-start gap-3 rounded-lg border border-paper/20 p-5">
                <BadgeCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" aria-hidden="true" />
                <p className="text-[15px] leading-relaxed text-paper/80">
                  Verified records carry a mark that shows they were checked against the issuer.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Desktop: the authenticated workspace. The download sits behind sign-in (/download). */}
        <section id="desktop" className="scroll-mt-6 border-b border-rule">
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-20 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:gap-20 lg:py-24">
            <div>
              <h2 className="font-serif text-3xl leading-tight tracking-display sm:text-4xl">Experience CERTALOOM Desktop</h2>
              <p className="mt-4 max-w-lg text-lg leading-relaxed text-muted">
                A focused workspace for managing your credentials, discovering opportunities and celebrating your
                achievements.
              </p>
              <p className="mt-4 max-w-lg leading-relaxed text-muted">
                Access your personalised credential workspace through the desktop app. It uses the same account and the
                same records as this website, so nothing needs to be moved.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Link to="/download">
                  <Button size="lg">
                    <Monitor className="h-4 w-4" aria-hidden="true" />
                    Get CERTALOOM Desktop
                  </Button>
                </Link>
                <span className="text-sm text-muted">Windows 10 and 11. Sign in to download.</span>
              </div>
            </div>
            <div className="rounded-lg border border-rule p-6 sm:p-8">
              <p className="leading-relaxed">
                For a focused desktop experience and convenient credential management, we recommend using CERTALOOM as a
                desktop application.
              </p>
              <ul className="mt-6 space-y-3 border-t border-rule pt-6 text-sm leading-relaxed text-muted">
                <li>Opens straight to your vault, without the website around it.</li>
                <li>Keeps you signed in using your operating system’s credential store.</li>
                <li>Shows the same records as the website, kept in step automatically.</li>
              </ul>
              <Link to="/privacy" className="mt-6 inline-block text-sm font-medium underline decoration-ink/30 underline-offset-4 hover:decoration-ink">
                How your data is handled
              </Link>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:py-24">
          <div className="flex flex-col items-start justify-between gap-8 border-t-2 border-ink pt-10 md:flex-row md:items-end">
            <h2 className="max-w-2xl font-serif text-3xl leading-tight tracking-display sm:text-[2.5rem]">
              Start with the certificate on your desk today.
            </h2>
            <Link to={primaryHref}>
              <Button size="lg">{user ? 'Open your vault' : 'Get started'}</Button>
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-rule">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-8 text-sm text-muted sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <span>CERTALOOM. Credentials, connected.</span>
          <span className="flex flex-wrap gap-5">
            <Link to="/privacy" className="hover:text-ink">
              Privacy and security
            </Link>
            <Link to="/download" className="hover:text-ink">
              Desktop app
            </Link>
            <Link to="/login" className="hover:text-ink">
              Sign in
            </Link>
            <Link to="/register" className="hover:text-ink">
              Create account
            </Link>
          </span>
        </div>
      </footer>
    </div>
  );
}
