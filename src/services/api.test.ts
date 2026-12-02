import { describe, expect, it } from 'vitest';
import { ApiError, getApiErrorMessage } from './api';

describe('API error messages', () => {
  it('does not expose server details or trace identifiers for server errors', () => {
    const error = new ApiError('Erro interno genérico.', 500, {
      detail: 'Internal database connection string',
      traceId: 'internal-trace-id',
    });

    expect(getApiErrorMessage(error, 'Fallback')).toBe('Erro interno genérico.');
  });

  it('preserves client-facing API error messages', () => {
    const error = new ApiError('Dados inválidos.', 400, { message: 'Dados inválidos.' });

    expect(getApiErrorMessage(error, 'Fallback')).toBe('Dados inválidos.');
  });
});
