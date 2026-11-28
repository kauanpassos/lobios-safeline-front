import React, { useRef } from 'react';
import {
  BookOpenText,
  ClipboardList,
  EyeOff,
  FileText,
  MessageCircleWarning,
  ShieldCheck,
} from 'lucide-react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export const GuidelinesPage: React.FC = () => {
  const containerRef = useRef<HTMLElement>(null);

  useGSAP(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    const scroller = containerRef.current?.closest('.dashboard-main');
    const cards = gsap.utils.toArray<HTMLElement>('.guideline-card');

    gsap.fromTo(
      cards,
      { y: 24, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        duration: 0.45,
        stagger: 0.1,
        ease: 'power2.out',
        scrollTrigger: {
          trigger: containerRef.current,
          ...(scroller ? { scroller } : {}),
          start: 'top 90%',
          once: true,
        },
      }
    );
  }, { scope: containerRef });

  return (
    <section
      ref={containerRef}
      className="guidelines-page fade-in"
      aria-labelledby="guidelines-title"
    >
      <header id="tour-step-1" className="guidelines-heading">
        <div className="guidelines-heading-icon" aria-hidden="true">
          <BookOpenText size={26} />
        </div>
        <div>
          <h1 id="guidelines-title">Orientações para registrar um relato</h1>
          <p>
            Veja como descrever uma situação e acompanhar o registro pelo SafeLine.
          </p>
        </div>
      </header>

      <div className="guidelines-grid">
        <section id="tour-step-2" className="glass-card guideline-card">
          <div className="guideline-card-heading">
            <span className="guideline-card-icon" aria-hidden="true">
              <EyeOff size={20} />
            </span>
            <h2>Privacidade e acesso</h2>
          </div>
          <p>
            Ao enviar um relato autenticado, o registro fica associado à sua conta
            para que você possa acompanhá-lo. As informações são disponibilizadas
            conforme as permissões do sistema; evite incluir dados pessoais que
            não sejam necessários para entender o ocorrido.
          </p>
        </section>

        <section id="tour-step-3" className="glass-card guideline-card">
          <div className="guideline-card-heading">
            <span className="guideline-card-icon" aria-hidden="true">
              <MessageCircleWarning size={20} />
            </span>
            <h2>O que relatar</h2>
          </div>
          <ul className="guideline-card-list">
            <li>Assédio, discriminação ou desrespeito no ambiente de trabalho.</li>
            <li>Fraude, desvio de recursos ou conflito de interesses.</li>
            <li>Outras condutas que possam contrariar políticas da organização.</li>
          </ul>
        </section>

        <section id="tour-step-4" className="glass-card guideline-card">
          <div className="guideline-card-heading">
            <span className="guideline-card-icon" aria-hidden="true">
              <FileText size={20} />
            </span>
            <h2>Como descrever</h2>
          </div>
          <ul className="guideline-card-list">
            <li>Explique o que aconteceu com suas próprias palavras.</li>
            <li>Informe quando e onde ocorreu, mesmo que seja uma estimativa.</li>
            <li>Diferencie o que presenciou do que foi relatado por terceiros.</li>
            <li>Inclua evidências relevantes, se estiverem disponíveis.</li>
          </ul>
        </section>

        <section id="tour-step-5" className="glass-card guideline-card">
          <div className="guideline-card-heading">
            <span className="guideline-card-icon" aria-hidden="true">
              <ClipboardList size={20} />
            </span>
            <h2>Após o envio</h2>
          </div>
          <p>
            Guarde o protocolo exibido ao concluir o envio e consulte a área
            <strong> Minhas denúncias</strong> para acompanhar as atualizações
            disponíveis para sua conta.
          </p>
        </section>
      </div>

      <aside className="guidelines-note">
        <ShieldCheck size={20} aria-hidden="true" />
        <p>
          Use o canal de boa-fé e relate informações verdadeiras. Não é necessário
          ter provas para registrar uma preocupação; descreva os fatos com clareza.
        </p>
      </aside>
    </section>
  );
};
