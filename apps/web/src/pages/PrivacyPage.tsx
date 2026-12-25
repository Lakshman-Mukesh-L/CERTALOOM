import { Link } from 'react-router-dom';
import { Logo } from '../components/Logo';
import { ThemeToggle } from '../components/ThemeToggle';
import { IS_DESKTOP } from '../platform';

// Each statement describes how CERTALOOM is built today. Keep it in step with
// docs/SECURITY.md and docs/PHASE_03_1_DESKTOP_SECURITY.md; do not add claims the code does not back.
const sections: { title: string; body: string[] }[] = [
  {
    title: 'What we store',
    body: [
      'Your account: email address, name and the profile details you choose to add.',
      'Your records: the certificate files you upload and the details you save with them, such as title, issuer, dates and credential ID.',
      'Activity on your records, such as adding, editing or downloading a certificate, so you can see what changed.',
    ],
  },
  {
    title: 'Who can see your records',
    body: [
      'Only your account. Every table enforces row-level security in the database, so one account cannot read another account’s records even through the API.',
      'Certificate files sit in private storage. Opening one creates a download link that expires after a few minutes.',
      'A record becomes visible to others only when you add it to your public showcase, and you can remove it again at any time.',
      'Reviewers see a credential only when you send it for verification.',
    ],
  },
  {
    title: 'Reading details from your files',
    body: [
      'When you ask CERTALOOM to fill in details from a file, it reads the text of that file to suggest the title, issuer, dates and credential ID.',
      'Nothing is saved until you review the suggestions and approve them. Fields it cannot find stay empty rather than being guessed.',
    ],
  },
  {
    title: 'Website and desktop app',
    body: [
      'Both use the same account and the same database. There is no separate desktop copy of your records.',
      'On the website, your sign-in session is kept in your browser’s storage. In the desktop app it is kept in your operating system’s credential store, such as Windows Credential Manager.',
      'Signing out removes the session from the device you are using.',
      'The desktop installer can only be downloaded after signing in, but an installer file can be shared once downloaded. That is why the desktop app always asks you to sign in before showing any records.',
    ],
  },
  {
    title: 'Passwords',
    body: [
      'Passwords are handled by our authentication provider, Supabase Auth, and are never stored by CERTALOOM in readable form.',
      'Password reset links work once and only for a short time.',
    ],
  },
];

export function PrivacyPage() {
  return (
    <div className="min-h-screen bg-paper text-ink">
      <header className="border-b border-rule">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between px-4 sm:px-6">
          <Link to="/" aria-label="CERTALOOM home">
            <Logo />
          </Link>
          <ThemeToggle />
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-14 sm:px-6 lg:py-20">
        <h1 className="font-serif text-4xl leading-tight tracking-display sm:text-5xl">Privacy and security</h1>
        <p className="mt-4 text-lg leading-relaxed text-muted">
          How CERTALOOM handles your account and your credentials, in plain terms.
        </p>
        <div className="mt-12 divide-y divide-rule border-y border-rule">
          {sections.map((section) => (
            <section key={section.title} className="grid gap-3 py-8 sm:grid-cols-[12rem_1fr] sm:gap-8">
              <h2 className="font-medium">{section.title}</h2>
              <ul className="space-y-3 leading-relaxed text-muted">
                {section.body.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </section>
          ))}
        </div>
        <p className="mt-10 text-sm text-muted">
          This page explains how the product works. It is not a legal privacy policy.{' '}
          <Link to={IS_DESKTOP ? '/dashboard' : '/'} className="text-ink underline decoration-ink/30 underline-offset-4 hover:decoration-ink">
            {IS_DESKTOP ? 'Back to your vault' : 'Back to the home page'}
          </Link>
        </p>
      </main>
    </div>
  );
}
