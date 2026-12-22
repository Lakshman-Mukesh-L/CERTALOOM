import { describe, expect, it } from 'vitest';
import {
  buildCertificateStoragePath,
  certificateInputSchema,
  profileUpdateSchema,
  signUpSchema,
  validateFileMetadata,
  validateFileSignature,
} from '@certaloom/shared';
import { parseCertificateTextLocally } from '@certaloom/services';

describe('Schema validation', () => {
  it('accepts valid signup input', () => {
    const result = signUpSchema.safeParse({
      fullName: 'Jordan Patel',
      email: 'jordan@example.com',
      password: 'Password123',
    });
    expect(result.success).toBe(true);
  });

  it('rejects weak password without number', () => {
    const result = signUpSchema.safeParse({
      fullName: 'Jordan Patel',
      email: 'jordan@example.com',
      password: 'PasswordOnly',
    });
    expect(result.success).toBe(false);
  });

  it('rejects expiry date earlier than issue date', () => {
    const result = certificateInputSchema.safeParse({
      title: 'Cloud Architect',
      issuer: 'AWS',
      category: 'Cloud Computing',
      issue_date: '2026-06-01',
      expiry_date: '2025-06-01',
    });
    expect(result.success).toBe(false);
  });

  it('rejects non-http credential URLs', () => {
    const result = certificateInputSchema.safeParse({
      title: 'Cloud Architect',
      issuer: 'AWS',
      category: 'Cloud Computing',
      credential_url: 'javascript:alert(1)',
    });
    expect(result.success).toBe(false);
  });

  it('validates profile usernames', () => {
    expect(profileUpdateSchema.safeParse({ full_name: 'Jordan', username: 'jordan_01' }).success).toBe(true);
    expect(profileUpdateSchema.safeParse({ full_name: 'Jordan', username: 'bad user!' }).success).toBe(false);
  });
});

describe('File validation and storage paths', () => {
  it('accepts valid PDF metadata', () => {
    const check = validateFileMetadata({
      name: 'certificate.pdf',
      size: 512_000,
      type: 'application/pdf',
    });
    expect(check.valid).toBe(true);
    expect(check.fileType).toBe('PDF');
  });

  it('rejects oversized files', () => {
    const check = validateFileMetadata({
      name: 'huge.pdf',
      size: 11 * 1024 * 1024,
      type: 'application/pdf',
    });
    expect(check.valid).toBe(false);
  });

  it('validates magic-byte signatures accurately', () => {
    const pdfBytes = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31]);
    const fakePdf = new Uint8Array([0x00, 0x01, 0x02, 0x03]);
    expect(validateFileSignature(pdfBytes, 'application/pdf')).toBe(true);
    expect(validateFileSignature(fakePdf, 'application/pdf')).toBe(false);
  });

  it('builds safe per-user storage paths and normalizes jpeg', () => {
    const path = buildCertificateStoragePath('../user-1', 'cert-99', 'jpeg');
    expect(path).toBe('user-1/cert-99/original.jpg');
  });
});

describe('Local AI metadata extraction prototype', () => {
  it('extracts structured fields without inventing missing values', () => {
    const sample = `
      Certificate of Completion: AWS Certified Solutions Architect
      Issued by: Amazon Web Services
      Awarded to: Jordan Patel
      Credential ID: AWS-ASA-99881
      Issue Date: 2026-03-15
      Verify at https://aws.amazon.com/verification/99881
    `;

    const meta = parseCertificateTextLocally(sample);
    expect(meta.title).toContain('AWS Certified Solutions Architect');
    expect(meta.issuer).toBe('Amazon Web Services');
    expect(meta.credentialId).toBe('AWS-ASA-99881');
    expect(meta.issueDate).toBe('2026-03-15');
    expect(meta.expiryDate).toBeNull();
    expect(meta.credentialUrl).toBe('https://aws.amazon.com/verification/99881');
    expect(meta.suggestedCategory).toBe('Cloud Computing');
    expect(meta.confidence).toBeGreaterThan(0.5);
  });

  it('returns null fields for empty input', () => {
    const meta = parseCertificateTextLocally('   ');
    expect(meta.title).toBeNull();
    expect(meta.issuer).toBeNull();
    expect(meta.confidence).toBe(0);
  });
});
