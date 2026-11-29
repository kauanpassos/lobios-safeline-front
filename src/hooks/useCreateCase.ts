import { useCallback, useRef, useState, type FormEventHandler } from 'react';
import { apiFetch } from '../services/api';
import { uploadCaseAttachment } from '../services/rhService';
import {
  parseCreateCaseResponse,
  normalizeCaseDescription,
  normalizeCaseTitle,
  type CaseCategoryId,
  type CreateCasePayload,
} from '../types/case';
import { validateCaseAttachments } from '../utils/attachmentValidation';

interface UseCreateCaseResult {
  title: string;
  description: string;
  categoryId: CaseCategoryId | '';
  attachments: File[];
  turnstileToken: string;
  protocol: string | null;
  error: string | null;
  attachmentError: string | null;
  isRetryingAttachments: boolean;
  isLoading: boolean;
  setTitle: (title: string) => void;
  setDescription: (description: string) => void;
  setCategoryId: (categoryId: CaseCategoryId) => void;
  setAttachments: (attachments: File[]) => void;
  setTurnstileToken: (token: string) => void;
  handleTurnstileError: () => void;
  retryFailedAttachments: () => Promise<void>;
  handleSubmit: FormEventHandler<HTMLFormElement>;
  reset: () => void;
}

export const useCreateCase = (): UseCreateCaseResult => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState<CaseCategoryId | ''>('');
  const [attachments, setAttachments] = useState<File[]>([]);
  const [turnstileToken, setTurnstileToken] = useState('');
  const [protocol, setProtocol] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attachmentError, setAttachmentError] = useState<string | null>(null);
  const [failedAttachments, setFailedAttachments] = useState<File[]>([]);
  const [createdCaseId, setCreatedCaseId] = useState<string | null>(null);
  const [isRetryingAttachments, setIsRetryingAttachments] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const retryInProgress = useRef(false);

  const uploadAttachments = useCallback(async (caseId: string, files: File[]) => {
    const failed: File[] = [];
    const failures: string[] = [];

    for (const file of files) {
      try {
        await uploadCaseAttachment(caseId, file);
      } catch (uploadError: unknown) {
        failed.push(file);
        failures.push(
          `${file.name}: ${uploadError instanceof Error ? uploadError.message : 'falha no envio.'}`
        );
      }
    }

    setFailedAttachments(failed);
    setAttachmentError(failures.length > 0
      ? `A denúncia foi registrada, mas alguns anexos não foram enviados: ${failures.join('; ')}`
      : null);
  }, []);

  const retryFailedAttachments = useCallback(async () => {
    if (!createdCaseId || failedAttachments.length === 0 || retryInProgress.current) return;

    retryInProgress.current = true;
    setIsRetryingAttachments(true);
    try {
      await uploadAttachments(createdCaseId, failedAttachments);
    } finally {
      retryInProgress.current = false;
      setIsRetryingAttachments(false);
    }
  }, [createdCaseId, failedAttachments, uploadAttachments]);

  const handleTurnstileError = useCallback(() => {
    setTurnstileToken('');
  }, []);

  const handleSubmit: FormEventHandler<HTMLFormElement> = useCallback(async (event) => {
    event.preventDefault();

    if (!categoryId) {
      setError('Selecione uma categoria antes de enviar.');
      return;
    }

    const attachmentValidationError = validateCaseAttachments(attachments);
    if (attachmentValidationError) {
      setError(attachmentValidationError);
      return;
    }

    const normalizedTitle = normalizeCaseTitle(title);
    const normalizedDescription = normalizeCaseDescription(description);
    setTitle(normalizedTitle);
    setDescription(normalizedDescription);

    if (!normalizedTitle) {
      setError('Informe um assunto para a denúncia.');
      return;
    }

    if (normalizedTitle.length > 150) {
      setError('O assunto deve ter no máximo 150 caracteres.');
      return;
    }

    if (normalizedDescription.length < 10) {
      setError('Descreva o ocorrido com pelo menos 10 caracteres.');
      return;
    }

    if (normalizedDescription.length > 5000) {
      setError('O relato deve ter no máximo 5.000 caracteres.');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const payload: CreateCasePayload = {
        categoryId,
        title: normalizedTitle,
        description: normalizedDescription,
        turnstileToken,
      };

      const data = await apiFetch('/api/v1/cases', {
        method: 'POST',
        body: JSON.stringify(payload),
      }, parseCreateCaseResponse);

      setCreatedCaseId(data.caseId);
      await uploadAttachments(data.caseId, attachments);
      setProtocol(data.protocol);
      setTitle('');
      setDescription('');
      setCategoryId('');
      setAttachments([]);
      setTurnstileToken('');
    } catch (submissionError: unknown) {
      setError(submissionError instanceof Error
        ? submissionError.message
        : 'Ocorreu um erro desconhecido ao registrar o caso.');
    } finally {
      setTurnstileToken('');
      setIsLoading(false);
    }
  }, [categoryId, title, description, turnstileToken, attachments, uploadAttachments]);

  const reset = useCallback(() => {
    setProtocol(null);
    setError(null);
    setAttachmentError(null);
    setFailedAttachments([]);
    setCreatedCaseId(null);
    setTitle('');
    setDescription('');
    setCategoryId('');
    setAttachments([]);
    setTurnstileToken('');
  }, []);

  return {
    title,
    description,
    categoryId,
    attachments,
    turnstileToken,
    protocol,
    error,
    attachmentError,
    isRetryingAttachments,
    isLoading,
    setTitle,
    setDescription,
    setCategoryId,
    setAttachments,
    setTurnstileToken,
    handleTurnstileError,
    retryFailedAttachments,
    handleSubmit,
    reset,
  };
};
