import { describe, expect, it } from 'vitest';
import { validateCaseAttachments } from './attachmentValidation';

describe('case attachment validation', () => {
  it('accepts supported, non-empty files up to 10 MB', () => {
    expect(validateCaseAttachments([new File(['report'], 'report.pdf')])).toBeNull();
    expect(validateCaseAttachments([new File([new Uint8Array(10 * 1024 * 1024)], 'report.pdf')])).toBeNull();
  });

  it('rejects unsupported, empty, and oversized files', () => {
    expect(validateCaseAttachments([new File(['data'], 'report.exe')])).toContain('formato');
    expect(validateCaseAttachments([new File([], 'report.pdf')])).toContain('vazio');
    expect(validateCaseAttachments([
      new File([new Uint8Array(10 * 1024 * 1024 + 1)], 'report.pdf'),
    ])).toContain('10 MB');
  });
});
