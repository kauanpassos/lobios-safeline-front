import { describe, expect, it } from 'vitest';
import { createMessageSignature, ensureMessageSignature } from './messageSignature';

describe('message signatures', () => {
  it('uses the authenticated name and preserves editable message content', () => {
    const signature = createMessageSignature('  Ana Silva  ');

    expect(signature).toBe('Atenciosamente, Ana Silva');
    expect(ensureMessageSignature('Olá, recebemos seu relato.', signature))
      .toBe('Olá, recebemos seu relato.\n\nAtenciosamente, Ana Silva');
  });

  it('does not create a signature without an authenticated name or duplicate an existing one', () => {
    expect(createMessageSignature(undefined)).toBe('');
    expect(ensureMessageSignature('Mensagem\nAtenciosamente, Ana Silva', 'Atenciosamente, Ana Silva'))
      .toBe('Mensagem\nAtenciosamente, Ana Silva');
    expect(ensureMessageSignature('Mensagem\nAtenciosamente, Nome editado', 'Atenciosamente, Ana Silva'))
      .toBe('Mensagem\nAtenciosamente, Nome editado');
  });
});
