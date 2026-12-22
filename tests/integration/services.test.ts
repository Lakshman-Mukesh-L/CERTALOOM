import { describe, expect, it, vi } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import {
  deleteCertificate,
  deleteCertificateFile,
  logAuditEvent,
} from '@certaloom/services';

describe('Service layer safety and retry behavior', () => {
  it('strips sensitive keys before writing audit logs', async () => {
    const insertMock = vi.fn().mockResolvedValue({ error: null });
    const mockClient = {
      from: vi.fn().mockReturnValue({ insert: insertMock }),
    } as unknown as SupabaseClient;

    await logAuditEvent(mockClient, 'user-1', 'certificate.created', 'certificate', 'cert-1', {
      title: 'Test Cert',
      password: 'secret-password',
      access_token: 'tok_123',
      refresh_token: 'ref_456',
      token: 'raw_tok',
    });

    expect(insertMock).toHaveBeenCalledTimes(1);
    const inserted = insertMock.mock.calls[0][0];
    expect(inserted.metadata).toEqual({ title: 'Test Cert' });
  });

  it('retries storage deletion on transient failure', async () => {
    const removeMock = vi
      .fn()
      .mockResolvedValueOnce({ error: { message: 'Temporary error' } })
      .mockResolvedValueOnce({ error: null });

    const mockClient = {
      storage: {
        from: vi.fn().mockReturnValue({ remove: removeMock }),
      },
    } as unknown as SupabaseClient;

    await deleteCertificateFile(mockClient, 'user-1/cert-1/original.pdf', 2);
    expect(removeMock).toHaveBeenCalledTimes(2);
  });

  it('cleans up storage object after deleting certificate record', async () => {
    const eqMock = vi.fn().mockResolvedValue({ error: null });
    const deleteMock = vi.fn().mockReturnValue({ eq: eqMock });
    const insertMock = vi.fn().mockResolvedValue({ error: null });
    const removeMock = vi.fn().mockResolvedValue({ error: null });

    const mockClient = {
      from: vi.fn((table: string) =>
        table === 'audit_logs' ? { insert: insertMock } : { delete: deleteMock }
      ),
      storage: {
        from: vi.fn().mockReturnValue({ remove: removeMock }),
      },
    } as unknown as SupabaseClient;

    const result = await deleteCertificate(mockClient, 'user-1', {
      id: 'cert-1',
      title: 'Test Cert',
      file_path: 'user-1/cert-1/original.pdf',
    });

    expect(result.storageCleanedUp).toBe(true);
    expect(removeMock).toHaveBeenCalledWith(['user-1/cert-1/original.pdf']);
  });
});
