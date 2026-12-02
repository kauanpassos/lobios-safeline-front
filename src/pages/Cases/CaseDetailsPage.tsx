import { useCallback, useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Download,
  FileText,
  ShieldAlert,
  AlertCircle,
  RefreshCw,
  Calendar,
  Tag,
  Shield,
  Send,
  Paperclip,
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { apiFetch } from '../../services/api';
import { fetchCaseAttachments, fetchCaseMessages, sendCaseMessage } from '../../services/rhService';
import {
  parseCaseDetailsResponse,
  parseCaseMessageItems,
  mergeCaseMessages,
  CASE_MESSAGES_PAGE_SIZE,
  type CaseAttachmentItem,
  type CaseDetails,
  type CaseMessageItem,
} from '../../types/case';
import { useChatConnection, type CaseMessage as IncomingCaseMessage } from '../../hooks/useChatConnection';
import { formatProtocolCode } from '../../utils/protocol';
import { decodeHtmlEntities } from '../../utils/htmlEntities';
import { useProfile } from '../../hooks/useProfile';
import { createMessageSignature, ensureMessageSignature } from '../../utils/messageSignature';

export function CaseDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [caseDetails, setCaseDetails] = useState<CaseDetails | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorStatus, setErrorStatus] = useState<number | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [messages, setMessages] = useState<CaseMessageItem[]>([]);
  const [messagesCaseId, setMessagesCaseId] = useState<string | null>(null);
  const [hasMoreMessages, setHasMoreMessages] = useState(false);
  const [isLoadingOlderMessages, setIsLoadingOlderMessages] = useState(false);
  const [olderMessagesError, setOlderMessagesError] = useState<string | null>(null);
  const [attachments, setAttachments] = useState<CaseAttachmentItem[]>([]);
  const [conversationError, setConversationError] = useState<string | null>(null);
  const [attachmentsError, setAttachmentsError] = useState<string | null>(null);
  const [reply, setReply] = useState('');
  const [hasEditedReply, setHasEditedReply] = useState(false);
  const [isLoadingConversation, setIsLoadingConversation] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLLIElement>(null);
  const shouldScrollToBottomRef = useRef(true);
  const activeCaseIdRef = useRef(id);
  const messagesCaseIdRef = useRef<string | null>(null);
  const token = localStorage.getItem('@SafeLine:token');
  const { profile, isLoading: isLoadingProfile, error: profileError } = useProfile();
  const signature = createMessageSignature(profile?.name);
  const displayedReply = hasEditedReply ? reply : signature;
  const caseMessages = messagesCaseId === id ? messages : [];

  const addMessage = useCallback((message: CaseMessageItem) => {
    if (activeCaseIdRef.current !== message.caseId) return;
    const isSameCase = messagesCaseIdRef.current === message.caseId;
    messagesCaseIdRef.current = message.caseId;
    setMessagesCaseId(message.caseId);
    setMessages((current) => {
      if (isSameCase && current.some((item) => item.id === message.id)) return current;
      return isSameCase ? mergeCaseMessages(current, [message]) : [message];
    });
  }, []);

  useEffect(() => {
    activeCaseIdRef.current = id;
  }, [id]);

  const handleIncomingMessage = useCallback((message: IncomingCaseMessage) => {
    if (!id || message.caseId !== id) return;
    try {
      const [parsed] = parseCaseMessageItems([message], id);
      if (parsed) addMessage(parsed);
    } catch (error: unknown) {
      console.error('Mensagem recebida em formato inválido.', error);
    }
  }, [addMessage, id]);

  useChatConnection({
    caseId: id,
    token,
    onMessageReceived: handleIncomingMessage,
  });

  const handleRetry = useCallback(() => {
    setIsLoading(true);
    setErrorMessage(null);
    setErrorStatus(null);
    setReloadKey((prev) => prev + 1);
  }, []);

  useEffect(() => {
    if (!id) return;

    let isMounted = true;

    async function loadDetails() {
      try {
        const data = await apiFetch(`/api/v1/cases/${id}`, {}, parseCaseDetailsResponse);
        if (!isMounted) return;

        setCaseDetails(data);
      } catch (err: unknown) {
        if (!isMounted) return;

        if (err instanceof Error && 'status' in err && typeof (err as { status: unknown }).status === 'number') {
          const status = (err as { status: number }).status;
          setErrorStatus(status);
        }
        setErrorMessage(err instanceof Error ? err.message : 'Erro ao carregar detalhes da denúncia.');
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    void loadDetails();

    return () => {
      isMounted = false;
    };
  }, [id, reloadKey]);

  const loadOlderMessages = async () => {
    if (!id || !hasMoreMessages || isLoadingOlderMessages || caseMessages.length === 0) return;

    const requestCaseId = id;
    setIsLoadingOlderMessages(true);
    setOlderMessagesError(null);
    try {
      const olderMessages = await fetchCaseMessages(requestCaseId, undefined, caseMessages[0]);
      if (activeCaseIdRef.current !== requestCaseId) return;
      if (olderMessages.length > 0) {
        shouldScrollToBottomRef.current = false;
        setMessages((current) => mergeCaseMessages(olderMessages, current));
      }
      setHasMoreMessages(olderMessages.length === CASE_MESSAGES_PAGE_SIZE);
    } catch (error: unknown) {
      if (activeCaseIdRef.current === requestCaseId) {
        setOlderMessagesError(error instanceof Error
          ? error.message
          : 'Não foi possível carregar mensagens anteriores.');
      }
    } finally {
      setIsLoadingOlderMessages(false);
    }
  };

  useEffect(() => {
    if (!id) return;
    const controller = new AbortController();

    Promise.allSettled([
      fetchCaseMessages(id, controller.signal),
      fetchCaseAttachments(id, controller.signal),
    ]).then(([messagesResult, attachmentsResult]) => {
      if (controller.signal.aborted) return;
      if (messagesResult.status === 'fulfilled') {
        const isSameCase = messagesCaseIdRef.current === id;
        messagesCaseIdRef.current = id;
        setMessagesCaseId(id);
        setMessages((current) => isSameCase
          ? mergeCaseMessages(current, messagesResult.value)
          : messagesResult.value);
        setHasMoreMessages(messagesResult.value.length === CASE_MESSAGES_PAGE_SIZE);
        setOlderMessagesError(null);
        setConversationError(null);
      } else {
        messagesCaseIdRef.current = id;
        setMessagesCaseId(id);
        setMessages([]);
        setHasMoreMessages(false);
        setConversationError(messagesResult.reason instanceof Error
          ? messagesResult.reason.message
          : 'Não foi possível carregar o histórico da conversa.');
      }
      if (attachmentsResult.status === 'fulfilled') {
        setAttachments(attachmentsResult.value);
        setAttachmentsError(null);
      } else {
        setAttachments([]);
        setAttachmentsError(attachmentsResult.reason instanceof Error
          ? attachmentsResult.reason.message
          : 'Não foi possível carregar os anexos do relato.');
      }
    }).finally(() => {
      if (!controller.signal.aborted) setIsLoadingConversation(false);
    });

    return () => controller.abort();
  }, [id, reloadKey]);

  useEffect(() => {
    if (shouldScrollToBottomRef.current) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
    shouldScrollToBottomRef.current = true;
  }, [messages]);

  const handleSendReply = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const content = ensureMessageSignature(displayedReply, signature);
    if (!id || !signature || !content || content === signature || isSending || content.length > 5000) return;

    setIsSending(true);
    setSendError(null);
    try {
      const message = await sendCaseMessage(id, content);
      addMessage(message);
      setReply('');
      setHasEditedReply(false);
    } catch (error: unknown) {
      setSendError(error instanceof Error ? error.message : 'Não foi possível enviar sua resposta.');
    } finally {
      setIsSending(false);
    }
  };

  const displayProtocol = formatProtocolCode(caseDetails?.protocol || id);
  const formattedDate = caseDetails?.createdAt
    ? new Date(caseDetails.createdAt).toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      })
    : '';

  const decodedTitle = decodeHtmlEntities(caseDetails?.title);
  const decodedDescription = decodeHtmlEntities(caseDetails?.description);

  return (
    <div className="cases-page fade-in case-details-view">
      <section className="case-details-header">
        <Button
          variant="outline"
          onClick={() => navigate('/my-cases')}
          icon={<ArrowLeft size={16} />}
          className="case-details-back-btn"
        >
          Voltar
        </Button>
        <div className="case-details-header-info">
          <h1>Detalhes da Denúncia</h1>
          <p className="case-details-protocol-badge">
            Protocolo: <strong className="case-protocol-code">{displayProtocol}</strong>
          </p>
        </div>
      </section>

      {isLoading ? (
        <div className="cases-panel case-details-panel" aria-busy="true" aria-label="Carregando denúncia">
          <div className="safeline-skeleton safeline-skeleton-toolbar" />
          <div className="safeline-skeleton safeline-skeleton-table" style={{ marginTop: '16px' }} />
        </div>
      ) : errorStatus === 403 ? (
        <div className="cases-panel case-details-panel case-details-status-message">
          <ShieldAlert size={48} className="case-details-error-icon" />
          <h2>Acesso Negado (403)</h2>
          <p>
            Você não possui permissão para visualizar esta denúncia.
          </p>
          <Button variant="outline" onClick={() => navigate('/my-cases')} icon={<ArrowLeft size={16} />}>
            Voltar para Minhas Denúncias
          </Button>
        </div>
      ) : errorMessage ? (
        <div className="cases-panel case-details-panel case-details-status-message">
          <AlertCircle size={48} className="case-details-error-icon" />
          <h2>Erro ao carregar denúncia</h2>
          <p>{errorMessage}</p>
          <Button variant="outline" icon={<RefreshCw size={16} />} onClick={handleRetry}>
            Tentar Novamente
          </Button>
        </div>
      ) : caseDetails ? (
        <div className="cases-panel case-details-panel">
          <div className="case-details-main-info">
            <div className="case-details-icon-wrap" aria-hidden="true">
              <FileText size={22} />
            </div>
            <div className="case-details-title-group">
              <h2 className="case-details-title">{decodedTitle}</h2>
              <div className="case-details-chips">
                <span className="case-detail-chip">
                  <Tag size={13} aria-hidden="true" />
                  <span>Categoria: <strong>{caseDetails.category}</strong></span>
                </span>
                {caseDetails.priority && (
                  <span className="case-detail-chip">
                    <Shield size={13} aria-hidden="true" />
                    <span>Prioridade: <strong>{caseDetails.priority}</strong></span>
                  </span>
                )}
                {formattedDate && (
                  <span className="case-detail-chip">
                    <Calendar size={13} aria-hidden="true" />
                    <span>Registrado em: <strong>{formattedDate}</strong></span>
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="case-details-status-display">
            <span className={`case-status-badge status-${caseDetails.status.toLowerCase().replace(/\s+/g, '-')}`}>
              {caseDetails.status}
            </span>
          </div>

          <section className="case-email-thread" aria-labelledby="case-original-heading">
            <header className="case-email-thread__subject">
              <span>Assunto</span>
              <h2 id="case-original-heading">{decodedTitle}</h2>
            </header>

            {conversationError && (
              <div className="cases-error" role="alert">
                <AlertCircle size={18} />
                <span>{conversationError}</span>
                <Button variant="outline" icon={<RefreshCw size={16} />} onClick={handleRetry}>Tentar novamente</Button>
              </div>
            )}

            {isLoadingConversation ? (
              <p className="case-conversation-state" role="status">Carregando conversa e anexos…</p>
            ) : (
              <>
                <article className="case-email-message case-email-message--original">
                  <header className="case-email-message__meta">
                    <strong>Você</strong>
                    <time dateTime={caseDetails.createdAt}>{new Date(caseDetails.createdAt).toLocaleString('pt-BR')}</time>
                  </header>
                  <div className="case-email-message__body">{decodedDescription}</div>
                  {attachmentsError ? (
                    <p className="case-conversation-state" role="alert">{attachmentsError}</p>
                  ) : attachments.length > 0 && (
                    <section className="case-email-attachments" aria-label="Anexos do relato original">
                      <h3><Paperclip size={15} aria-hidden="true" /> Anexos</h3>
                      <ul>
                        {attachments.map((attachment) => (
                          <li key={attachment.id}>
                            <a href={attachment.fileUrl} target="_blank" rel="noopener noreferrer">
                              <Download size={15} aria-hidden="true" />
                              {attachment.fileName}
                            </a>
                          </li>
                        ))}
                      </ul>
                    </section>
                  )}
                </article>

                <section className="case-conversation" aria-labelledby="case-conversation-heading">
                  <h3 id="case-conversation-heading">Histórico da conversa</h3>
                  {caseMessages.length === 0 ? (
                    <p className="case-conversation-state">Ainda não há respostas. As atualizações do RH aparecerão aqui.</p>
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
                    <ol className="case-conversation__messages" aria-live="polite">
                      {caseMessages.map((message) => (
                        <li
                          key={message.id}
                          className={`case-email-message${message.isFromAdmin ? ' case-email-message--staff' : ''}`}
                        >
                          <header className="case-email-message__meta">
                            <strong>{message.senderName || (message.isFromAdmin ? 'Equipe de RH' : 'Você')}</strong>
                            <time dateTime={message.createdAt}>{new Date(message.createdAt).toLocaleString('pt-BR')}</time>
                          </header>
                          <div className="case-email-message__body">{message.content}</div>
                        </li>
                      ))}
                      <li ref={messagesEndRef} aria-hidden="true" />
                    </ol>
                    </>
                  )}

                  <form className="case-reply-composer" onSubmit={(event) => void handleSendReply(event)}>
                    <label htmlFor="case-reply">Responder pelo protocolo</label>
                    <textarea
                      id="case-reply"
                      value={displayedReply}
                      onChange={(event) => {
                        setReply(event.target.value);
                        setHasEditedReply(true);
                      }}
                      maxLength={5000}
                      rows={4}
                      placeholder="Escreva sua resposta para a equipe de RH…"
                      disabled={isSending || isLoadingProfile || !signature}
                    />
                    {profileError && <p className="case-reply-composer__error" role="alert">Não foi possível carregar sua identificação para a assinatura. Recarregue a página e tente novamente.</p>}
                    {sendError && <p className="case-reply-composer__error" role="alert">{sendError}</p>}
                    <div className="case-reply-composer__footer">
                      <span>{displayedReply.length}/5000</span>
                      <Button
                        type="submit"
                        variant="primary"
                        disabled={isSending || isLoadingProfile || !signature || !displayedReply.trim() || displayedReply.trim() === signature}
                      >
                        <Send size={16} aria-hidden="true" />
                        {isSending ? 'Enviando…' : 'Enviar resposta'}
                      </Button>
                    </div>
                  </form>
                </section>
              </>
            )}
          </section>
        </div>
      ) : null}
    </div>
  );
}
