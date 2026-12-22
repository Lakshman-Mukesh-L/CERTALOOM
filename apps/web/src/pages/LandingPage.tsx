import { Link } from 'react-router-dom';
import { ArrowRight, BadgeCheck, FileText } from 'lucide-react';
import { Button } from '@certaloom/ui';
import { useAuth } from '../hooks/useAuth';
import { Logo } from '../components/Logo';
import { ThemeToggle } from '../components/ThemeToggle';

// What the vault actually does today. Each line maps to a shipped page.
const capabilities = [
  {
    title: 'One place for every file',
    body: 'Upload certificates, licences and badges as PDF, PNG or JPG. Each one becomes a record you can search, sort and open in its original form.',
  },
  {
    title: 'Details filled in for you',
    body: 'The assistant reads the title, issuer, dates and credential ID from your file. Nothing is saved until you review and approve it.',
  },
  {
    title: 'Renewals you will not miss',
    body: 'Your overview lists every credential that expires in the next 60 days, so a lapsed licence never catches you out.',
  },
  {
    title: 'Find the next one to earn',
    body: 'Browse certification programmes by issuer and field, compare them side by side, and keep a learning plan next to what you already hold.',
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
          <nav className="flex items-center gap-1 sm:gap-2" aria-label="Account">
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
                <Link to="/register">
                  <Button size="sm">Create account</Button>
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      <main>
        {/* Hero: the certificate face (Caslon) beside the record the product keeps. */}
        <section className="mx-auto grid max-w-6xl items-center gap-14 px-4 pb-20 pt-14 sm:px-6 lg:grid-cols-[1.15fr_0.85fr] lg:gap-16 lg:pb-28 lg:pt-24">
          <div>
            <h1 className="font-serif text-[2.75rem] leading-[1.08] tracking-display sm:text-6xl lg:text-[4.5rem]">
              Every certificate you have earned, kept as one clear record.
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted">
              CERTALOOM stores your certifications, licences and course completions in a private vault,
              keeps their details in order, and tells you before anything expires.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-3">
              <Link to={primaryHref}>
                <Button size="lg">
                  {user ? 'Open your vault' : 'Create your vault'}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </Link>
              {!user && (
                <Link to="/login">
                  <Button variant="outline" size="lg">
                    Sign in
                  </Button>
                </Link>
              )}
            </div>
            <p className="mt-5 text-sm text-muted">Free to use. Your files stay private to your account.</p>
          </div>

          <ExampleRecord />
        </section>

        {/* Capabilities as a ruled list rather than a card grid: it reads like a document. */}
        <section className="border-t border-rule">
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
                  <dt className="font-medium">{item.title}</dt>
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

        <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:py-24">
          <div className="flex flex-col items-start justify-between gap-8 border-t-2 border-ink pt-10 md:flex-row md:items-end">
            <h2 className="max-w-2xl font-serif text-3xl leading-tight tracking-display sm:text-[2.5rem]">
              Start with the certificate on your desk today.
            </h2>
            <Link to={primaryHref}>
              <Button size="lg">{user ? 'Open your vault' : 'Create your vault'}</Button>
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-rule">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-8 text-sm text-muted sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <span>CERTALOOM. Credentials, connected.</span>
          <span className="flex gap-5">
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

/** A specimen of the record CERTALOOM keeps for each certificate, framed by the double-rule motif. */
function ExampleRecord() {
  return (
    <figure className="mx-auto w-full max-w-md lg:mx-0">
      <div className="frame-double rounded-[2px] bg-paper p-6 sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded border border-rule">
            <FileText className="h-5 w-5" aria-hidden="true" />
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-400">
            <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Verified
          </span>
        </div>
        <p className="mt-6 font-serif text-[1.375rem] leading-snug">AWS Certified Solutions Architect – Associate</p>
        <p className="mt-1 text-sm text-muted">Amazon Web Services</p>

        <dl className="figures mt-6 grid grid-cols-2 gap-x-6 gap-y-4 border-t border-rule pt-5 text-sm">
          <div>
            <dt className="text-muted">Issued</dt>
            <dd className="mt-0.5 font-medium">14 Mar 2025</dd>
          </div>
          <div>
            <dt className="text-muted">Expires</dt>
            <dd className="mt-0.5 font-medium">14 Mar 2028</dd>
          </div>
          <div className="col-span-2">
            <dt className="text-muted">Credential ID</dt>
            <dd className="mt-0.5 font-mono text-[13px]">AWS-SAA-C03-7F2K9QX1</dd>
          </div>
          <div className="col-span-2">
            <dt className="text-muted">Original file</dt>
            <dd className="mt-0.5">aws-saa-certificate.pdf, 412 KB</dd>
          </div>
        </dl>
      </div>
      <figcaption className="mt-5 text-center text-sm text-muted lg:text-left">
        An example record. Yours are visible only to you.
      </figcaption>
    </figure>
  );
}
