import type { SupabaseClient } from '@supabase/supabase-js';
import {
  profileUpdateSchema,
  userPreferencesSchema,
  type Profile,
  type ProfileUpdateInput,
  type UserPreferences,
  type UserPreferencesInput,
} from '@certaloom/shared';
import { normalizeError } from '../client.js';

export async function getProfile(client: SupabaseClient, userId: string): Promise<Profile | null> {
  const { data, error } = await client
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();

  if (error) throw normalizeError(error, 'Failed to load profile.');
  return data as Profile | null;
}

export async function updateProfile(
  client: SupabaseClient,
  userId: string,
  input: ProfileUpdateInput
): Promise<Profile> {
  const parsed = profileUpdateSchema.parse(input);

  const { data, error } = await client
    .from('profiles')
    .update({
      ...parsed,
      updated_at: new Date().toISOString(),
    })
    .eq('id', userId)
    .select()
    .single();

  if (error) throw normalizeError(error, 'Failed to update profile.');
  return data as Profile;
}

export async function updateAvatar(
  client: SupabaseClient,
  userId: string,
  avatarUrl: string | null
): Promise<Profile> {
  const { data, error } = await client
    .from('profiles')
    .update({
      avatar_url: avatarUrl,
      updated_at: new Date().toISOString(),
    })
    .eq('id', userId)
    .select()
    .single();

  if (error) throw normalizeError(error, 'Failed to update avatar.');
  return data as Profile;
}

export async function getUserPreferences(
  client: SupabaseClient,
  userId: string
): Promise<UserPreferences | null> {
  const { data, error } = await client
    .from('user_preferences')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) throw normalizeError(error, 'Failed to load preferences.');
  return data as UserPreferences | null;
}

export async function upsertUserPreferences(
  client: SupabaseClient,
  userId: string,
  input: Partial<UserPreferencesInput>
): Promise<UserPreferences> {
  const parsed = userPreferencesSchema.partial().parse(input);

  const { data, error } = await client
    .from('user_preferences')
    .upsert(
      {
        user_id: userId,
        ...parsed,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id' }
    )
    .select()
    .single();

  if (error) throw normalizeError(error, 'Failed to save preferences.');
  return data as UserPreferences;
}
