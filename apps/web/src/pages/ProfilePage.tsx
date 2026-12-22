import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { profileUpdateSchema, type ProfileUpdateInput } from '@certaloom/shared';
import { updateAvatar, updateProfile } from '@certaloom/services';
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Input, Textarea } from '@certaloom/ui';
import { supabase } from '../lib/supabase';
import { useAuth } from '../hooks/useAuth';

export function ProfilePage() {
  const { user, profile, refreshProfile } = useAuth();
  const [status, setStatus] = useState<string | null>(null);
  const [avatarUrl, setAvatarUrl] = useState(profile?.avatar_url ?? '');

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ProfileUpdateInput>({
    resolver: zodResolver(profileUpdateSchema),
    defaultValues: {
      username: profile?.username ?? '',
      full_name: profile?.full_name ?? '',
      bio: profile?.bio ?? '',
      career_interest: profile?.career_interest ?? '',
    },
  });

  useEffect(() => {
    if (profile) {
      reset({
        username: profile.username ?? '',
        full_name: profile.full_name ?? '',
        bio: profile.bio ?? '',
        career_interest: profile.career_interest ?? '',
      });
      setAvatarUrl(profile.avatar_url ?? '');
    }
  }, [profile, reset]);

  const onSubmit = async (values: ProfileUpdateInput) => {
    if (!user) return;
    setStatus(null);
    try {
      await updateProfile(supabase, user.id, values);
      if (avatarUrl !== (profile?.avatar_url ?? '')) {
        await updateAvatar(supabase, user.id, avatarUrl.trim() || null);
      }
      await refreshProfile();
      setStatus('Profile updated successfully.');
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'Unable to update profile.');
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Profile
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Manage your personal details and career focus.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Personal Information</CardTitle>
          <CardDescription>Signed in as {user?.email}</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {status && (
              <div className="rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2 text-sm text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/10 dark:text-indigo-300">
                {status}
              </div>
            )}

            <Input
              label="Full name"
              error={errors.full_name?.message}
              {...register('full_name')}
            />
            <Input
              label="Username"
              placeholder="e.g. jordan_patel"
              hint="3–40 characters: letters, numbers, underscores, and hyphens."
              error={errors.username?.message}
              {...register('username')}
            />
            <Input
              label="Avatar URL"
              type="url"
              placeholder="https://..."
              value={avatarUrl}
              onChange={(e) => setAvatarUrl(e.target.value)}
            />
            <Input
              label="Career interest"
              placeholder="e.g. Cloud Architecture & AI Engineering"
              error={errors.career_interest?.message}
              {...register('career_interest')}
            />
            <Textarea
              label="Bio"
              placeholder="Tell others a bit about your learning journey..."
              error={errors.bio?.message}
              {...register('bio')}
            />

            <div className="flex justify-end pt-2">
              <Button type="submit" loading={isSubmitting}>
                Save profile
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
