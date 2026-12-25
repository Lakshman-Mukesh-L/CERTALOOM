import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2, Mail } from 'lucide-react';
import {
  resetPasswordSchema,
  signInSchema,
  signUpSchema,
  type ResetPasswordInput,
  type SignInInput,
  type SignUpInput,
} from '@certaloom/shared';
import { resetPassword, signIn, signUp } from '@certaloom/services';
import { Button, Input } from '@certaloom/ui';
import { sanitizeReturnPath } from '@certaloom/shared';
import { supabase } from '../lib/supabase';
import { authRedirectUrl, IS_DESKTOP } from '../platform';
import { Logo } from '../components/Logo';
import { ThemeToggle } from '../components/ThemeToggle';
import { routeAvailability } from '../routing';
import { APP_TARGET } from '../platform';

// Desktop opens the welcome screen after sign-in; the website opens the overview.
const SIGNED_IN_HOME = routeAvailability(APP_TARGET).signedInHome;

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const navState = location.state as { from?: unknown; reason?: string } | null;
  // Only same-site paths are accepted, so a crafted link cannot redirect off-site after sign-in.
  const returnTo = sanitizeReturnPath(navState?.from, SIGNED_IN_HOME);
  const sessionExpired = navState?.reason === 'expired';
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignInInput>({ resolver: zodResolver(signInSchema) });

  const onSubmit = async (values: SignInInput) => {
    setServerError(null);
    try {
      await signIn(supabase, values);
      navigate(returnTo, { replace: true });
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Unable to sign in.');
    }
  };

  return (
    <AuthShell
      title="Sign in"
      description="Open your certificate vault."
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        {sessionExpired && !serverError && (
          <p role="status" className="rounded border border-rule bg-wash px-3 py-2.5 text-sm text-ink">
            Your session ended. Sign in again to continue.
          </p>
        )}
        {returnTo === '/download' && !sessionExpired && !serverError && (
          <p role="status" className="rounded border border-rule bg-wash px-3 py-2.5 text-sm text-ink">
            Sign in to download CERTALOOM Desktop.
          </p>
        )}
        {serverError && <ErrorBanner message={serverError} />}
        <Input
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          error={errors.email?.message}
          {...register('email')}
        />
        <Input
          label="Password"
          type="password"
          autoComplete="current-password"
          error={errors.password?.message}
          {...register('password')}
        />
        <div className="flex items-center justify-end">
          <Link
            to="/forgot-password"
            className="text-xs font-medium text-ink underline decoration-ink/30 underline-offset-4 hover:decoration-ink"
          >
            Forgot password?
          </Link>
        </div>
        <Button type="submit" className="w-full" loading={isSubmitting}>
          Sign in
        </Button>
      </form>
      <p className="mt-8 text-sm text-muted">
        New to CERTALOOM?{' '}
        <Link
          to="/register"
          state={{ from: returnTo }}
          className="font-medium text-ink underline decoration-ink/30 underline-offset-4 hover:decoration-ink"
        >
          Create an account
        </Link>
      </p>
    </AuthShell>
  );
}

export function RegisterPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const returnTo = sanitizeReturnPath((location.state as { from?: unknown } | null)?.from, SIGNED_IN_HOME);
  const [serverError, setServerError] = useState<string | null>(null);
  const [verificationSent, setVerificationSent] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignUpInput>({ resolver: zodResolver(signUpSchema) });

  const onSubmit = async (values: SignUpInput) => {
    setServerError(null);
    try {
      // Confirmation links always open the website: the desktop app cannot receive them.
      const result = await signUp(supabase, values, authRedirectUrl('/dashboard'));
      if (result.session) {
        navigate(returnTo, { replace: true });
      } else {
        setVerificationSent(true);
      }
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Unable to create account.');
    }
  };

  if (verificationSent) {
    return (
      <AuthShell
        title="Verify your email"
        description="We sent you a link to confirm your address."
      >
        <div className="space-y-4 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-wash text-ink">
            <Mail className="h-6 w-6" />
          </div>
          <p className="text-sm text-muted">
            Open the link in that email, then sign in{returnTo === '/download' ? ' to download CERTALOOM Desktop' : ' to add your first certificate'}.
          </p>
          <Link to="/login" state={{ from: returnTo }} className="block">
            <Button variant="outline" className="w-full">
              Back to sign in
            </Button>
          </Link>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Create your account"
      description="Your vault is private to you from the first upload."
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        {serverError && <ErrorBanner message={serverError} />}
        <Input
          label="Full name"
          autoComplete="name"
          placeholder="Your full name"
          error={errors.fullName?.message}
          {...register('fullName')}
        />
        <Input
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          error={errors.email?.message}
          {...register('email')}
        />
        <Input
          label="Password"
          type="password"
          autoComplete="new-password"
          hint="At least 8 characters, with a letter and a number"
          error={errors.password?.message}
          {...register('password')}
        />
        <Button type="submit" className="w-full" loading={isSubmitting}>
          Create account
        </Button>
      </form>
      <p className="mt-8 text-sm text-muted">
        Already have an account?{' '}
        <Link to="/login" className="font-medium text-ink underline decoration-ink/30 underline-offset-4 hover:decoration-ink">
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
}

export function ForgotPasswordPage() {
  const [serverError, setServerError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordInput>({ resolver: zodResolver(resetPasswordSchema) });

  const onSubmit = async (values: ResetPasswordInput) => {
    setServerError(null);
    try {
      // The link opens the website's reset page, where the new password is set.
      await resetPassword(supabase, values, authRedirectUrl('/reset-password'));
      setSent(true);
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Unable to send reset email.');
    }
  };

  return (
    <AuthShell
      title="Reset your password"
      description="Enter your email and we will send you a reset link."
    >
      {sent ? (
        <div className="space-y-4 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-400">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <p className="text-sm text-muted">
            If an account exists for that email, a password reset link is on its way.
            {IS_DESKTOP && ' The link opens in your browser. Set your new password there, then sign in here.'}
          </p>
          <Link to="/login" className="block">
            <Button variant="outline" className="w-full">
              Back to sign in
            </Button>
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          {serverError && <ErrorBanner message={serverError} />}
          <Input
            label="Email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            error={errors.email?.message}
            {...register('email')}
          />
          <Button type="submit" className="w-full" loading={isSubmitting}>
            Send reset link
          </Button>
          <p className="text-center text-sm text-muted">
            <Link to="/login" className="font-medium text-ink underline decoration-ink/30 underline-offset-4 hover:decoration-ink">
              Back to sign in
            </Link>
          </p>
        </form>
      )}
    </AuthShell>
  );
}

export function AuthShell({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid min-h-screen bg-paper lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      {/* Black panel: the brand statement, shown beside the form on large screens. */}
      <aside className="surface-black relative hidden flex-col justify-between bg-ink p-12 text-paper dark:border-r dark:border-white/15 lg:flex">
        <Link to="/" aria-label="CERTALOOM home">
          <Logo tone="inverse" />
        </Link>
        <div>
          <p className="max-w-md font-serif text-[2.5rem] leading-[1.1] tracking-display">
            Your credentials, in one private record.
          </p>
          <ul className="mt-8 space-y-3 text-[15px] text-paper/70">
            <li>Store certificates as PDF, PNG or JPG.</li>
            <li>See what expires in the next 60 days.</li>
            <li>Share only the records you choose.</li>
          </ul>
        </div>
        <p className="text-sm text-paper/60">CERTALOOM. Credentials, connected.</p>
      </aside>

      <div className="flex flex-col px-4 py-8 sm:px-8">
        <div className="mb-12 flex items-center justify-between lg:mb-0 lg:justify-end">
          <Link to="/" className="lg:hidden" aria-label="CERTALOOM home">
            <Logo />
          </Link>
          <ThemeToggle withLabel />
        </div>
        <main className="mx-auto flex w-full max-w-[400px] flex-1 flex-col justify-center pb-12">
          <h1 className="font-serif text-[2.25rem] leading-tight tracking-display">{title}</h1>
          <p className="mb-8 mt-2 text-muted">{description}</p>
          {children}
        </main>
      </div>
    </div>
  );
}

export function ErrorBanner({ message }: { message: string }) {
  return (
    <div
      role="alert"
      className="rounded border border-[#C42B1C]/30 bg-[#FDECEA] px-3 py-2.5 text-sm text-[#A82417] dark:bg-[#FF7A6B]/10 dark:text-[#FF7A6B]"
    >
      {message}
    </div>
  );
}
