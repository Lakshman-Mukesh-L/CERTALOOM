import { z } from 'zod';
import {
  ALLOWED_MIME_TYPES,
  CREDENTIAL_TYPES,
  MAX_FILE_SIZE_BYTES,
  METADATA_SOURCES,
  THEME_OPTIONS,
  VERIFICATION_STATUSES,
  VISIBILITY_OPTIONS,
} from '../constants/index.js';

const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/;

export const optionalDateSchema = z
  .union([z.string().regex(isoDateRegex, 'Use YYYY-MM-DD format'), z.literal(''), z.null()])
  .optional()
  .transform((v) => (v === '' || v === undefined ? null : v));

export const optionalUrlSchema = z
  .union([
    z.string().url('Enter a valid URL starting with https:// or http://').refine(
      (u) => u.startsWith('https://') || u.startsWith('http://'),
      'Only http:// and https:// URLs are allowed'
    ),
    z.literal(''),
    z.null(),
  ])
  .optional()
  .transform((v) => (v === '' || v === undefined ? null : v));

export const signUpSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').max(120),
  email: z.string().trim().email('Enter a valid email address'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128)
    .regex(/[A-Za-z]/, 'Password must contain at least one letter')
    .regex(/[0-9]/, 'Password must contain at least one number'),
});

export const signInSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const resetPasswordSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
});

export const profileUpdateSchema = z.object({
  username: z
    .union([
      z
        .string()
        .trim()
        .min(3, 'Username must be at least 3 characters')
        .max(40, 'Username must be at most 40 characters')
        .regex(/^[a-zA-Z0-9_-]+$/, 'Username may only contain letters, numbers, underscores, and hyphens'),
      z.literal(''),
      z.null(),
    ])
    .optional()
    .transform((v) => (v === '' || v === undefined ? null : v)),
  full_name: z.string().trim().min(2, 'Full name must be at least 2 characters').max(120),
  bio: z
    .union([z.string().trim().max(500, 'Bio must be 500 characters or fewer'), z.null()])
    .optional()
    .transform((v) => (v === '' || v === undefined ? null : v)),
  career_interest: z
    .union([z.string().trim().max(160, 'Career interest must be 160 characters or fewer'), z.null()])
    .optional()
    .transform((v) => (v === '' || v === undefined ? null : v)),
});

export const certificateInputSchema = z
  .object({
    title: z.string().trim().min(2, 'Title must be at least 2 characters').max(200),
    issuer: z.string().trim().min(2, 'Issuer must be at least 2 characters').max(160),
    description: z
      .union([z.string().trim().max(2000), z.null()])
      .optional()
      .transform((v) => (v === '' || v === undefined ? null : v)),
    category: z.string().trim().min(1, 'Select a category').max(100),
    credential_type: z.enum(CREDENTIAL_TYPES).default('certification'),
    credential_id: z
      .union([z.string().trim().max(120), z.null()])
      .optional()
      .transform((v) => (v === '' || v === undefined ? null : v)),
    issue_date: optionalDateSchema,
    expiry_date: optionalDateSchema,
    credential_url: optionalUrlSchema,
    visibility: z.enum(VISIBILITY_OPTIONS).default('private'),
    verification_status: z.enum(VERIFICATION_STATUSES).default('unverified'),
    metadata_source: z.enum(METADATA_SOURCES).default('manual'),
  })
  .refine(
    (data) => {
      if (data.issue_date && data.expiry_date) {
        return data.expiry_date >= data.issue_date;
      }
      return true;
    },
    {
      message: 'Expiry date cannot be earlier than issue date',
      path: ['expiry_date'],
    }
  );

export const certificateUpdateSchema = z
  .object({
    title: z.string().trim().min(2).max(200).optional(),
    issuer: z.string().trim().min(2).max(160).optional(),
    description: z.union([z.string().trim().max(2000), z.null()]).optional(),
    category: z.string().trim().min(1).max(100).optional(),
    credential_type: z.enum(CREDENTIAL_TYPES).optional(),
    credential_id: z.union([z.string().trim().max(120), z.null()]).optional(),
    issue_date: optionalDateSchema,
    expiry_date: optionalDateSchema,
    credential_url: optionalUrlSchema,
    visibility: z.enum(VISIBILITY_OPTIONS).optional(),
    verification_status: z.enum(VERIFICATION_STATUSES).optional(),
    metadata_source: z.enum(METADATA_SOURCES).optional(),
  })
  .refine(
    (data) => {
      if (data.issue_date && data.expiry_date) {
        return data.expiry_date >= data.issue_date;
      }
      return true;
    },
    {
      message: 'Expiry date cannot be earlier than issue date',
      path: ['expiry_date'],
    }
  );

export const certificateMetadataSchema = z.object({
  title: z.string().trim().min(1).max(200).nullable(),
  issuer: z.string().trim().min(1).max(160).nullable(),
  recipientName: z.string().trim().min(1).max(160).nullable(),
  credentialId: z.string().trim().min(1).max(120).nullable(),
  issueDate: z.string().regex(isoDateRegex).nullable(),
  expiryDate: z.string().regex(isoDateRegex).nullable(),
  credentialUrl: z
    .string()
    .url()
    .refine((u) => u.startsWith('https://') || u.startsWith('http://'))
    .nullable(),
  suggestedCategory: z.string().trim().min(1).max(100).nullable(),
  confidence: z.number().min(0).max(1),
});

export const userPreferencesSchema = z.object({
  theme: z.enum(THEME_OPTIONS).default('system'),
  notifications_enabled: z.boolean().default(true),
  expiry_reminders_enabled: z.boolean().default(true),
  default_visibility: z.enum(VISIBILITY_OPTIONS).default('private'),
  preferred_language: z.string().trim().min(2).max(16).default('en'),
  dashboard_config: z.record(z.unknown()).default({}),
});

export const fileUploadMetaSchema = z.object({
  name: z.string().trim().min(1).max(255),
  size: z
    .number()
    .int()
    .positive('File cannot be empty')
    .max(MAX_FILE_SIZE_BYTES, 'File size must not exceed 10 MB'),
  type: z.enum(ALLOWED_MIME_TYPES, {
    errorMap: () => ({ message: 'Allowed file formats are PDF, PNG, and JPG/JPEG' }),
  }),
});

export type SignUpInput = z.infer<typeof signUpSchema>;
export type SignInInput = z.infer<typeof signInSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
export type ProfileUpdateInput = z.infer<typeof profileUpdateSchema>;
export type CertificateInput = z.input<typeof certificateInputSchema>;
export type CertificateOutput = z.output<typeof certificateInputSchema>;
export type CertificateUpdateInput = z.input<typeof certificateUpdateSchema>;
export type UserPreferencesInput = z.infer<typeof userPreferencesSchema>;
