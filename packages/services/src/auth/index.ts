import type { SupabaseClient, User, Session } from '@supabase/supabase-js';
import {
  resetPasswordSchema,
  signInSchema,
  signUpSchema,
  type ResetPasswordInput,
  type SignInInput,
  type SignUpInput,
} from '@certaloom/shared';
import { normalizeError } from '../client.js';

export interface AuthResponse {
  user: User | null;
  session: Session | null;
}

export async function signUp(
  client: SupabaseClient,
  input: SignUpInput,
  emailRedirectTo?: string
): Promise<AuthResponse> {
  const parsed = signUpSchema.parse(input);

  const { data, error } = await client.auth.signUp({
    email: parsed.email,
    password: parsed.password,
    options: {
      data: {
        full_name: parsed.fullName,
      },
      ...(emailRedirectTo ? { emailRedirectTo } : {}),
    },
  });

  if (error) throw normalizeError(error, 'Unable to create account.');
  return { user: data.user, session: data.session };
}

export async function signIn(client: SupabaseClient, input: SignInInput): Promise<AuthResponse> {
  const parsed = signInSchema.parse(input);

  const { data, error } = await client.auth.signInWithPassword({
    email: parsed.email,
    password: parsed.password,
  });

  if (error) throw normalizeError(error, 'Invalid email or password.');
  return { user: data.user, session: data.session };
}

export async function signOut(client: SupabaseClient): Promise<void> {
  const { error } = await client.auth.signOut();
  if (error) throw normalizeError(error, 'Unable to sign out.');
}

export async function resetPassword(
  client: SupabaseClient,
  input: ResetPasswordInput,
  redirectTo?: string
): Promise<void> {
  const parsed = resetPasswordSchema.parse(input);

  const { error } = await client.auth.resetPasswordForEmail(
    parsed.email,
    redirectTo ? { redirectTo } : undefined
  );

  if (error) throw normalizeError(error, 'Unable to send password reset email.');
}

export async function updatePassword(client: SupabaseClient, newPassword: string): Promise<void> {
  if (newPassword.length < 8) {
    throw normalizeError('Password must be at least 8 characters long.');
  }
  const { error } = await client.auth.updateUser({ password: newPassword });
  if (error) throw normalizeError(error, 'Unable to update password.');
}

export async function getCurrentUser(client: SupabaseClient): Promise<User | null> {
  const { data, error } = await client.auth.getUser();
  if (error) return null;
  return data.user;
}

export async function getSession(client: SupabaseClient): Promise<Session | null> {
  const { data, error } = await client.auth.getSession();
  if (error) return null;
  return data.session;
}
