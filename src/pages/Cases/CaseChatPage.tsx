import { useState, useEffect, useRef, useCallback, useLayoutEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, MessageSquare, Shield, AlertCircle } from 'lucide-react';
import { useChatConnection, type CaseMessage } from '../../hooks/useChatConnection';
import { fetchCaseMessages } from '../../services/rhService';
import {
  CASE_MESSAGES_PAGE_SIZE,
  mergeCaseMessages,
  type CaseMessageItem,
} from '../../types/case';

export function CaseChatPage() {
  const { caseId } = useParams<{ caseId: string }>();
  const navigate = useNavigate();

  // Estados do Chat
  const [messages, setMessages] = useState<CaseMessageItem[]>([]);
  const [loadedHistoryCaseId, setLoadedHistoryCaseId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [hasMoreMessages, setHasMoreMessages] = useState(false);
  const [isLoadingOlderMessages, setIsLoadingOlderMessages] = useState(false);
  const [olderMessagesError, setOlderMessagesError] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const historyContainerRef = useRef<HTMLDivElement>(null);
  const pendingScrollOffsetRef = useRef<{ height: number; top: number } | null>(null);
  const shouldScrollToBottomRef = useRef(true);
  const activeCaseIdRef = useRef(caseId);
  const messagesCaseIdRef = useRef<string | undefined>(caseId);
  const token = localStorage.getItem('@SafeLine:token');
  const isLoadingHistory = Boolean(caseId && loadedHistoryCaseId !== caseId);

  // Callback de recebimento do SignalR
  const handleMessageReceived = useCallback((incomingMessage: CaseMessage) => {
    if (activeCaseIdRef.current !== incomingMessage.caseId) return;
    setMessages((prev) => {
      const exists = prev.some(
        (m) =>
          m.id === incomingMessage.id ||
          (m.content === incomingMessage.content &&
            m.senderId === incomingMessage.senderUserId &&
            Math.abs(new Date(m.createdAt).getTime() - new Date(incomingMessage.createdAt).getTime()) < 2000)
      );
      if (exists) return prev;
      const senderRole = (incomingMessage.senderRole ?? '').toLowerCase();
      const isFromAdmin = ['admin', 'hr', 'hr_admin'].includes(senderRole);
      const newMessage: CaseMessageItem = {
        id: incomingMessage.id ?? `${incomingMessage.caseId}-${Date.now()}`,
        caseId: incomingMessage.caseId,
        senderId: incomingMessage.senderUserId ?? '',
        senderRole,
        senderName: isFromAdmin ? 'Equipe de Análise' : 'Você',
        isFromAdmin,
        content: incomingMessage.content,
        createdAt: incomingMessage.createdAt,
      };
      const isSameCase = messagesCaseIdRef.current === incomingMessage.caseId;
      messagesCaseIdRef.current = incomingMessage.caseId;
      return isSameCase ? mergeCaseMessages(prev, [newMessage]) : [newMessage];
    });
  }, []);

  // Inicializa o Hook de tempo real
  const { isConnected, isReconnecting, connectionError } = useChatConnection({
    caseId,
    token,
    onMessageReceived: handleMessageReceived,
  });

  useEffect(() => {
    activeCaseIdRef.current = caseId;
    if (!caseId) return;

    const controller = new AbortController();
    void fetchCaseMessages(caseId, controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return;
        const isSameCase = messagesCaseIdRef.current === caseId;
        messagesCaseIdRef.current = caseId;
        setMessages((current) => isSameCase ? mergeCaseMessages(current, result) : result);
        setHasMoreMessages(result.length === CASE_MESSAGES_PAGE_SIZE);
        setOlderMessagesError(null);
        setError(null);
        setLoadedHistoryCaseId(caseId);
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setError('Não foi possível carregar o histórico de mensagens.');
          setLoadedHistoryCaseId(caseId);
        }
      });

    return () => controller.abort();
  }, [caseId]);

  const loadOlderMessages = async () => {
    if (!caseId || !hasMoreMessages || isLoadingOlderMessages || messages.length === 0) return;

    const requestCaseId = caseId;
    setIsLoadingOlderMessages(true);
    setOlderMessagesError(null);
    try {
      const olderMessages = await fetchCaseMessages(requestCaseId, undefined, messages[0]);
      if (activeCaseIdRef.current !== requestCaseId) return;
      if (olderMessages.length > 0) {
        const container = historyContainerRef.current;
        if (container) {
          pendingScrollOffsetRef.current = {
            height: container.scrollHeight,
            top: container.scrollTop,
          };
        }
        shouldScrollToBottomRef.current = false;
        setMessages((current) => mergeCaseMessages(olderMessages, current));
      }
      setHasMoreMessages(olderMessages.length === CASE_MESSAGES_PAGE_SIZE);
    } catch (loadError: unknown) {
      if (activeCaseIdRef.current === requestCaseId) {
        setOlderMessagesError(loadError instanceof Error
          ? loadError.message
          : 'Não foi possível carregar mensagens anteriores.');
      }
    } finally {
      setIsLoadingOlderMessages(false);
    }
  };

  useLayoutEffect(() => {
    const pendingOffset = pendingScrollOffsetRef.current;
    const container = historyContainerRef.current;
    if (pendingOffset && container) {
      container.scrollTop = pendingOffset.top + container.scrollHeight - pendingOffset.height;
      pendingScrollOffsetRef.current = null;
    }
  }, [messages]);

  useEffect(() => {
    if (shouldScrollToBottomRef.current) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
    shouldScrollToBottomRef.current = true;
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

        <div className="cases-panel case-chat-empty-state" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '360px', gap: '16px', textAlign: 'center', padding: '32px' }}>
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

      <div className="cases-panel case-chat-panel">

        {/* Header de Status */}
        <div className="case-chat-statusbar">
          <div className="case-chat-statusbar__secure">
            <Shield size={16} aria-hidden="true" />
            Conexão segura estabelecida
          </div>
          <div className="case-chat-statusbar__connection">
            <span className={`case-chat-statusbar__indicator${isConnected ? ' is-connected' : isReconnecting ? ' is-reconnecting' : ' is-offline'}`} aria-hidden="true" />
            <span>
              {isConnected ? 'Em tempo real' : isReconnecting ? 'Reconectando...' : 'Off-line'}
            </span>
          </div>
        </div>

        {/* Alertas */}
        {(error || connectionError) && (
          <div className="case-chat-error" role="alert">
            <AlertCircle size={16} />
            {error || connectionError}
          </div>
        )}

        {/* Histórico de Mensagens */}
        <div ref={historyContainerRef} className="case-chat-history" aria-live="polite" aria-relevant="additions">
          {isLoadingHistory ? (
            <div className="case-chat-history__state">Sincronizando histórico...</div>
          ) : messages.length === 0 ? (
            <div className="case-chat-history__state">
              Nenhuma mensagem registrada até o momento.
            </div>
          ) : (
            <>
            {hasMoreMessages && (
              <button
                type="button"
                className="message-history-load-more"
                onClick={() => void loadOlderMessages()}
                disabled={isLoadingOlderMessages}
              >
                {isLoadingOlderMessages ? 'Carregando…' : 'Carregar mensagens anteriores'}
              </button>
            )}
            {olderMessagesError && <p className="message-history-error" role="alert">{olderMessagesError}</p>}
            {messages.map((msg) => {
              const isHr = msg.isFromAdmin;
              return (
                <div key={msg.id} className={`case-chat-message-row${isHr ? ' is-staff' : ' is-collaborator'}`}>
                  <div className={`case-chat-message-bubble${isHr ? ' is-staff' : ' is-collaborator'}`}>
                    <div className="case-chat-message-sender">
                      {isHr ? 'Equipe de Análise' : 'Você'}
                    </div>
                    <div className="case-chat-message-content">{msg.content}</div>
                    <div className="case-chat-message-time">
                      {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>
                </div>
              );
            })}
            </>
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
