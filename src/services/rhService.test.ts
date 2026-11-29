import { afterEach, describe, expect, it, vi } from 'vitest';
import { uploadCaseAttachment } from './rhService';

describe('case attachment upload', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('sends one file as multipart form data without overriding the browser boundary', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({
      id: 'attachment-1',
      caseId: 'case-1',
      fileName: 'evidence.pdf',
      contentType: 'application/pdf',
      fileSize: 7,
      uploadedAt: '2026-11-27T00:00:00Z',
      downloadUrl: 'https://storage.example/signed',
    }), { status: 201 }));

    vi.stubGlobal('localStorage', { getItem: () => 'auth-token' });
    vi.stubGlobal('fetch', fetchMock);

    const file = new File(['evidence'], 'evidence.pdf', { type: 'application/pdf' });
    await uploadCaseAttachment('case-1', file);

    const [url, options] = fetchMock.mock.calls[0] as [string, RequestInit];
    const uploadedFile = (options.body as FormData).get('file') as File;
    expect(url).toContain('/api/cases/case-1/attachments');
    expect(uploadedFile.name).toBe(file.name);
    expect(await uploadedFile.text()).toBe('evidence');
    expect((options.headers as Headers).get('Content-Type')).toBeNull();
    expect((options.headers as Headers).get('Authorization')).toBe('Bearer auth-token');
  });
});
