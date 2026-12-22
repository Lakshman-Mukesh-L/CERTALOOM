import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { submissionSchema } from '@certaloom/shared';
import { createSubmission, getSubmissions } from '@certaloom/services';
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Input, Textarea } from '@certaloom/ui';
import { supabase } from '../lib/supabase';
import { useAuth } from '../hooks/useAuth';
import type { z } from 'zod';

type SubmissionForm = z.input<typeof submissionSchema>;

export function SubmitCertificationPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const { data: mySubmissions = [] } = useQuery({
    queryKey: ['submissions', user?.id],
    queryFn: () => getSubmissions(supabase),
    enabled: Boolean(user),
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<SubmissionForm>({ resolver: zodResolver(submissionSchema) });

  const onSubmit = async (values: SubmissionForm) => {
    if (!user) return;
    setStatusMsg(null);
    try {
      await createSubmission(supabase, user.id, values);
      reset();
      setStatusMsg('Submission received and queued for moderator review.');
      void queryClient.invalidateQueries({ queryKey: ['submissions'] });
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Unable to submit certification.');
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Suggest a Certification
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Submit an official certification URL. Listings are published only after review and pricing verification.
        </p>
      </div>

      {statusMsg && (
        <div className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
          {statusMsg}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Submission Form</CardTitle>
          <CardDescription>Provide official documentation links only.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <Input
              label="Organization name"
              placeholder="e.g. Microsoft"
              error={errors.organization_name?.message}
              {...register('organization_name')}
            />
            <Input
              label="Certification title"
              placeholder="e.g. Azure Fundamentals (AZ-900)"
              error={errors.certification_title?.message}
              {...register('certification_title')}
            />
            <Input
              label="Official URL"
              type="url"
              placeholder="https://learn.microsoft.com/..."
              error={errors.official_url?.message}
              {...register('official_url')}
            />
            <Textarea
              label="Supporting information (optional)"
              placeholder="Share pricing links, exam guide references, or notes for reviewers..."
              error={errors.supporting_information?.message}
              {...register('supporting_information')}
            />
            <div className="flex justify-end">
              <Button type="submit" loading={isSubmitting}>
                Submit for Review
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {mySubmissions.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Your Submissions</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="divide-y divide-slate-200 dark:divide-slate-800">
              {mySubmissions.map((sub) => (
                <li key={sub.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <div>
                    <p className="font-medium text-slate-900 dark:text-white">{sub.certification_title}</p>
                    <p className="text-xs text-slate-500">{sub.organization_name}</p>
                  </div>
                  <Badge
                    variant={
                      sub.review_status === 'approved'
                        ? 'success'
                        : sub.review_status === 'rejected'
                        ? 'danger'
                        : 'warning'
                    }
                  >
                    {sub.review_status}
                  </Badge>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
