import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import App from './App';

function renderApp(path: string, storage: Record<string, string>) {
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage[key] ?? null,
    setItem: (key: string, value: string) => {
      storage[key] = value;
    },
    removeItem: (key: string) => {
      delete storage[key];
    },
  });

  return renderToStaticMarkup(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>
  );
}

describe('App route fallback', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('renders the not-found page for an unknown public route', () => {
    const markup = renderApp('/rota-inexistente', {});

    expect(markup).toContain('Página não encontrada');
    expect(markup).toContain('href="/"');
    expect(markup).not.toContain('Criar Conta');
  });

  it('renders the existing public login route', () => {
    const markup = renderApp('/', {});

    expect(markup).toContain('Entrar no Portal');
    expect(markup).not.toContain('Página não encontrada');
  });

  it('renders an authenticated case route directly', () => {
    const markup = renderApp('/my-cases/case-123', {
      '@SafeLine:token': 'test-token',
      '@SafeLine:role': 'COLLABORATOR',
    });

    expect(markup).toContain('Detalhes da Denúncia');
    expect(markup).not.toContain('Página não encontrada');
  });

  it('uses the authenticated user home as the primary destination', () => {
    const markup = renderApp('/rota-inexistente', {
      '@SafeLine:token': 'test-token',
      '@SafeLine:role': 'COLLABORATOR',
    });

    expect(markup).toContain('Ir para o painel');
    expect(markup).toContain('href="/my-cases"');
    expect(markup).toContain('<main class="not-found-page" lang="pt-BR"');
  });

  it('uses the management home for authenticated management users', () => {
    const markup = renderApp('/rota-inexistente', {
      '@SafeLine:token': 'test-token',
      '@SafeLine:role': 'HR',
    });

    expect(markup).toContain('href="/rh/cases"');
  });
});
