import { useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import shieldLogo from '../../../img/safe-line_shield.png';
import './NotFoundPage.css';

interface NotFoundPageProps {
  homePath: string;
  isAuthenticated?: boolean;
}

export function NotFoundPage({ homePath, isAuthenticated = false }: NotFoundPageProps) {
  const navigate = useNavigate();

  const handleBack = () => {
    const historyState = window.history.state as { idx?: unknown } | null;
    if (typeof historyState?.idx === 'number' && historyState.idx > 0) {
      navigate(-1);
      return;
    }

    navigate(homePath, { replace: true });
  };

  return (
    <main className="not-found-page" lang="pt-BR" aria-labelledby="not-found-title">
      <header className="not-found-header">
        <Link
          className="not-found-brand"
          to={homePath}
          aria-label={isAuthenticated ? 'SafeLine — ir para o painel' : 'SafeLine — voltar ao início'}
        >
          <img src={shieldLogo} alt="" width="34" height="34" />
          <span>SafeLine</span>
        </Link>
        <span className="not-found-header-label">CANAL SEGURO DE COMUNICAÇÃO</span>
      </header>

      <div className="not-found-content">
        <div className="not-found-visual" aria-hidden="true">
          <div className="not-found-visual-grid" />
          <div className="not-found-orbit not-found-orbit-outer" />
          <div className="not-found-orbit not-found-orbit-inner" />
          <div className="not-found-code-lockup">
            <p className="not-found-code">
              4<span>0</span>4
            </p>
          </div>
          <span className="not-found-code-caption">ENDEREÇO INDISPONÍVEL</span>
        </div>

        <section className="not-found-message">
          <p className="not-found-eyebrow">
            <span className="not-found-eyebrow-mark" aria-hidden="true" />
            NAVEGAÇÃO SEGURA
          </p>
          <h1 id="not-found-title">Página não encontrada</h1>
          <p className="not-found-description">
            O endereço acessado não existe ou não está mais disponível. Confira o link ou retorne
            a uma área conhecida do SafeLine.
          </p>
          <div className="not-found-actions">
            <Link className="not-found-primary-action" to={homePath}>
              {isAuthenticated ? 'Ir para o painel' : 'Voltar ao início'}
              <ArrowRight size={18} aria-hidden="true" />
            </Link>
            <button className="not-found-secondary-action" type="button" onClick={handleBack}>
              <ArrowLeft size={17} aria-hidden="true" />
              Voltar à página anterior
            </button>
          </div>
          <p className="not-found-footnote">
            <span aria-hidden="true" />
            Seus dados e chamados permanecem protegidos.
          </p>
        </section>
      </div>
    </main>
  );
}
