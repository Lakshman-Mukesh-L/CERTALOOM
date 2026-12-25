import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { updatePassword } from '@certaloom/services';
import { Button, Input } from '@certaloom/ui';
import { supabase } from '../lib/supabase';
import { AuthShell, ErrorBanner } from './AuthPages';

// Same rule as sign-up: at least 8 characters with a letter and a number.
const newPasswordSchema = z
  .object({
    password: z
      .string()
      .min(8, 'Use at least 8 characters.')
      .regex(/[A-Za-z]/, 'Include at least one letter.')
      .regex(/\d/, 'Include at least one number.'),
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, { message: 'The passwords do not match.', path: ['confirm'] });

type NewPasswordInput = z.infer<typeof newPasswordSchema>;

type LinkState = 'checking' | 'ready' | 'invalid' | 'done';

/**
 * Landing page for the password reset email. Supabase signs the user in with a short-lived
 * recovery session from the link; this page then lets them choose a new password.
 * Previously the link went to /login and no page called updatePassword.
 */
export function ResetPasswordPage() {
  const navigate = useNavigate();
  const [state, setState] = useState<LinkState>('checking');
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<NewPasswordInput>({ resolver: zodResolver(newPasswordSchema) });

  useEffect(() => {
    let settled = false;
    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY' || (session && !settled)) {
        settled = true;
        setState('ready');
      }
    });
    // The recovery session is read from the URL on load; give it a moment, then decide.
    const timer = window.setTimeout(async () => {
      if (settled) return;
      const { data } = await supabase.auth.getSession();
      settled = true;
      setState(data.session ? 'ready' : 'invalid');
    }, 1200);
    return () => {
      listener.subscription.unsubscribe();
      window.clearTimeout(timer);
    };
  }, []);

  const onSubmit = async (values: NewPasswordInput) => {
    setServerError(null);
    try {
      await updatePassword(supabase, values.password);
      setState('done');
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Your password could not be changed.');
    }
  };

  if (state === 'checking') {
    return (
      <AuthShell title="Reset your password" description="Checking your reset link…">
        <p role="status" className="text-sm text-muted">
          This takes a second.
        </p>
      </AuthShell>
    );
  }

  if (state === 'invalid') {
    return (
      <AuthShell title="This link has expired" description="Reset links work once and only for a short time.">
        <Link to="/forgot-password" className="block">
          <Button className="w-full">Send a new reset link</Button>
        </Link>
      </AuthShell>
    );
  }

  if (state === 'done') {
    return (
      <AuthShell title="Password changed" description="Use your new password next time you sign in, including in the desktop app.">
        <Button className="w-full" onClick={() => navigate('/dashboard', { replace: true })}>
          Open your vault
        </Button>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Choose a new password" description="You will use it on the website and in the desktop app.">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        {serverError && <ErrorBanner message={serverError} />}
        <Input
          label="New password"
          type="password"
          autoComplete="new-password"
          hint="At least 8 characters, with a letter and a number"
          error={errors.password?.message}
          {...register('password')}
        />
        <Input
          label="Confirm new password"
          type="password"
          autoComplete="new-password"
          error={errors.confirm?.message}
          {...register('confirm')}
        />
        <Button type="submit" className="w-full" loading={isSubmitting}>
          Save new password
        </Button>
      </form>
    </AuthShell>
  );
}
