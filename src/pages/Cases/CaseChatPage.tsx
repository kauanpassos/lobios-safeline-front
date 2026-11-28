import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, MessageSquare, Shield, AlertCircle } from 'lucide-react';
import { useChatConnection, type CaseMessage } from '../../hooks/useChatConnection';
import { api } from '../../services/api';

export function CaseChatPage() {
  const { caseId } = useParams<{ caseId: string }>();
  const navigate = useNavigate();

  // Estados do Chat
  const [messages, setMessages] = useState<CaseMessage[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const token = localStorage.getItem('@SafeLine:token');

  // Rola para a mensagem mais recente
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  // Callback de recebimento do SignalR
  const handleMessageReceived = useCallback((incomingMessage: CaseMessage) => {
    setMessages((prev) => {
      const exists = prev.some(
        (m) =>
          m.id === incomingMessage.id ||
          (m.content === incomingMessage.content &&
            m.senderUserId === incomingMessage.senderUserId &&
            Math.abs(new Date(m.createdAt).getTime() - new Date(incomingMessage.createdAt).getTime()) < 2000)
      );
      if (exists) return prev;
      return [...prev, incomingMessage].sort((a, b) =>
        Date.parse(a.createdAt) - Date.parse(b.createdAt) ||
        (a.id ?? '').localeCompare(b.id ?? '')
      );
    });
  }, []);

  // Inicializa o Hook de tempo real
  const { isConnected, isReconnecting, connectionError } = useChatConnection({
    caseId,
    token,
    onMessageReceived: handleMessageReceived,
  });

  // Carrega o histórico de mensagens da API
  useEffect(() => {
    let isMounted = true;

    async function loadHistory() {
      if (!caseId) return;

      try {
        setIsLoadingHistory(true);
        setError(null);
        const response = await api.get<CaseMessage[]>(`/api/cases/${caseId}/messages`);
        if (isMounted) {
          setMessages(response.data);
        }
      } catch {
        if (isMounted) {
          setError('Não foi possível carregar o histórico de mensagens.');
        }
      } finally {
        if (isMounted) {
          setIsLoadingHistory(false);
        }
      }
    }

    loadHistory();

    return () => {
      isMounted = false;
    };
  }, [caseId]);

  // Mantém a rolagem no fim
  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  if (!caseId) {
    return (
      <div className="cases-page fade-in">
        <section className="cases-heading">
          <div>
            <h1>MENSAGENS E ATENDIMENTO</h1>
            <p>Você acompanha aqui as mensagens recebidas da equipe de RH. Para responder, abra o protocolo em Minhas Denúncias.</p>
          </div>
        </section>

        <div className="cases-panel" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '360px', gap: '16px', textAlign: 'center', padding: '32px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '64px', height: '64px', borderRadius: '50%', background: 'rgba(37,99,235,0.1)', border: '1px solid rgba(147,197,253,0.2)' }}>
            <MessageSquare size={32} style={{ color: '#60A5FA' }} />
          </div>
          <strong style={{ color: '#F1F5F9', fontSize: '1.1rem' }}>Selecione uma denúncia para abrir o chat</strong>
          <p style={{ color: '#9AAEC9', fontSize: '0.9rem', maxWidth: '480px' }}>
          Acesse <strong style={{ color: '#F1F5F9' }}>"Minhas Denúncias"</strong> e abra o protocolo desejado para ver as mensagens do RH e responder diretamente na conversa.
          </p>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#3B82F6', fontSize: '0.82rem', marginTop: '8px' }}>
            <Shield size={16} />
            <span>Canal protegido por autorização de acesso (BOLA/IDOR Guard).</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="cases-page fade-in">
      <section className="cases-heading">
        <div>
          <h1>MENSAGENS DO PROTOCOLO #{caseId.substring(0, 8)}</h1>
          <p>Consulte as mensagens recebidas da equipe de RH. Responda na tela de detalhes do protocolo.</p>
        </div>
      </section>

      <div className="cases-panel" style={{ display: 'flex', flexDirection: 'column', height: '600px', padding: 0, overflow: 'hidden' }}>

        {/* Header de Status */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 24px', borderBottom: '1px solid rgba(255,255,255,0.05)', backgroundColor: 'rgba(0,0,0,0.2)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#9AAEC9', fontSize: '0.85rem' }}>
            <Shield size={16} style={{ color: '#3B82F6' }} />
            Conexão segura estabelecida
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.85rem' }}>
            <span style={{
                width: '10px', height: '10px', borderRadius: '50%',
                backgroundColor: isConnected ? '#10B981' : isReconnecting ? '#F59E0B' : '#EF4444',
                animation: isReconnecting ? 'pulse 1.5s infinite' : 'none'
              }} 
            />
            <span style={{ color: '#F1F5F9' }}>
              {isConnected ? 'Em tempo real' : isReconnecting ? 'Reconectando...' : 'Off-line'}
            </span>
          </div>
        </div>

        {/* Alertas */}
        {(error || connectionError) && (
          <div style={{ backgroundColor: 'rgba(239,68,68,0.1)', color: '#FCA5A5', padding: '12px 24px', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '8px', borderBottom: '1px solid rgba(239,68,68,0.2)' }}>
            <AlertCircle size={16} />
            {error || connectionError}
          </div>
        )}

        {/* Histórico de Mensagens */}
        <div style={{ flex: 1, padding: '24px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {isLoadingHistory ? (
            <div style={{ margin: 'auto', color: '#9AAEC9', fontSize: '0.9rem' }}>Sincronizando histórico...</div>
          ) : messages.length === 0 ? (
            <div style={{ margin: 'auto', color: '#9AAEC9', fontSize: '0.9rem', textAlign: 'center' }}>
              Nenhuma mensagem registrada até o momento.
            </div>
          ) : (
            messages.map((msg, index) => {
              const senderRole = (msg.senderRole ?? '').toLowerCase();
              const isHr = senderRole === 'hr' || senderRole === 'hr_admin' || senderRole === 'admin';
              return (
                <div key={msg.id || index} style={{ display: 'flex', flexDirection: 'column', alignItems: isHr ? 'flex-start' : 'flex-end', width: '100%' }}>
                  <div style={{
                      maxWidth: '75%', padding: '12px 16px', fontSize: '0.9rem', lineHeight: '1.4', color: '#F1F5F9',
                      backgroundColor: isHr ? 'rgba(255,255,255,0.05)' : '#2563EB',
                      borderRadius: isHr ? '0 12px 12px 12px' : '12px 0 12px 12px',
                      border: isHr ? '1px solid rgba(255,255,255,0.1)' : 'none'
                    }}>
                    <div style={{ fontSize: '0.75rem', color: isHr ? '#9AAEC9' : '#BFDBFE', marginBottom: '4px', fontWeight: 600 }}>
                      {isHr ? 'Equipe de Análise' : 'Você'}
                    </div>
                    <div style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{msg.content}</div>
                    <div style={{ fontSize: '0.7rem', color: isHr ? '#64748B' : '#93C5FD', marginTop: '8px', textAlign: 'right' }}>
                      {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>
                </div>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        <div className="case-chat-protocol-link">
          <p>Para enviar uma resposta ou informação, acesse a conversa diretamente no protocolo.</p>
          <button type="button" className="rh-button rh-button--primary" onClick={() => navigate(`/my-cases/${encodeURIComponent(caseId)}`)}>
            <ArrowLeft size={16} aria-hidden="true" /> Ver protocolo e responder
          </button>
        </div>
      </div>
    </div>
  );
}
