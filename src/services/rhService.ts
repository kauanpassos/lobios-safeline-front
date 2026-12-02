import { apiFetch, parseEmptyResponse } from './api';
import {
  type AdminCaseItem,
  parseAdminCaseItems,
  parseAdminCaseDetailResponse,
  parseCaseMessageItems,
  parseCaseStatusHistoryItems,
  CASE_MESSAGES_PAGE_SIZE,
  type CasePriority,
  type CaseStatusHistoryItem,
  type CaseStatus,
  type CaseMessageItem,
  type CaseAttachmentItem,
} from '../types/case';
import { parseHrAssigneeOptions, type HrAssignee } from '../types/user';

export async function fetchAdminCases(limit = 50, signal?: AbortSignal): Promise<AdminCaseItem[]> {
  return apiFetch<AdminCaseItem[]>(
    `api/v1/admin/cases?limit=${limit}`,
    { method: 'GET', signal },
    parseAdminCaseItems
  );
}

export async function fetchCaseById(caseId: string, signal?: AbortSignal): Promise<AdminCaseItem> {
  return apiFetch<AdminCaseItem>(
    `api/v1/cases/${encodeURIComponent(caseId)}`,
    { method: 'GET', signal },
    parseAdminCaseDetailResponse
  );
}

export async function fetchCaseStatusHistory(
  caseId: string,
  signal?: AbortSignal
): Promise<CaseStatusHistoryItem[]> {
  return apiFetch<CaseStatusHistoryItem[]>(
    `api/v1/admin/cases/${encodeURIComponent(caseId)}/status-history`,
    { method: 'GET', signal },
    parseCaseStatusHistoryItems
  );
}

export async function updateCaseStatus(caseId: string, newStatus: CaseStatus): Promise<void> {
  return apiFetch<void>(
    `api/v1/admin/cases/${encodeURIComponent(caseId)}/status`,
    {
      method: 'PATCH',
      body: JSON.stringify({ newStatus }),
    },
    parseEmptyResponse
  );
}

export async function updateCasePriority(caseId: string, priority: CasePriority): Promise<void> {
  return apiFetch<void>(
    `api/v1/admin/cases/${encodeURIComponent(caseId)}/priority`,
    {
      method: 'PATCH',
      body: JSON.stringify({ priority }),
    },
    parseEmptyResponse
  );
}

export async function assignCase(caseId: string, userId: string): Promise<void> {
  return apiFetch<void>(
    `api/cases/${encodeURIComponent(caseId)}/assign`,
    {
      method: 'POST',
      body: JSON.stringify({ userId }),
    },
    parseEmptyResponse
  );
}

export async function searchHrAssignees(search: string, signal?: AbortSignal): Promise<HrAssignee[]> {
  return apiFetch<HrAssignee[]>(
    `api/v1/admin/users?search=${encodeURIComponent(search)}`,
    { method: 'GET', signal },
    parseHrAssigneeOptions
  );
}

export async function fetchCaseMessages(
  caseId: string,
  signal?: AbortSignal,
  before?: Pick<CaseMessageItem, 'createdAt' | 'id'>
): Promise<CaseMessageItem[]> {
  const query = new URLSearchParams({ limit: String(CASE_MESSAGES_PAGE_SIZE) });
  if (before) {
    query.set('beforeCreatedAt', before.createdAt);
    query.set('beforeId', before.id);
  }

  return apiFetch<CaseMessageItem[]>(
    `api/cases/${encodeURIComponent(caseId)}/messages?${query.toString()}`,
    { method: 'GET', signal },
    (payload) => parseCaseMessageItems(payload, caseId)
  );
}

export async function sendCaseMessage(caseId: string, content: string): Promise<CaseMessageItem> {
  const payload = await apiFetch<unknown>(
    `api/cases/${encodeURIComponent(caseId)}/messages`,
    {
      method: 'POST',
      body: JSON.stringify({ content }),
    },
    (response) => response
  );

  const [createdMessage] = parseCaseMessageItems([payload], caseId);
  if (!createdMessage) {
    throw new Error('Resposta inválida ao enviar mensagem.');
  }

  return createdMessage;
}

export async function uploadCaseAttachment(caseId: string, file: File): Promise<void> {
  const formData = new FormData();
  formData.append('file', file, file.name);

  await apiFetch<unknown>(
    `api/cases/${encodeURIComponent(caseId)}/attachments`,
    {
      method: 'POST',
      body: formData,
    },
    (payload) => {
      parseCaseAttachment(payload, caseId);
      return undefined;
    }
  );
}

export async function fetchCaseAttachments(caseId: string, signal?: AbortSignal): Promise<CaseAttachmentItem[]> {
  return apiFetch<CaseAttachmentItem[]>(
    `api/cases/${encodeURIComponent(caseId)}/attachments`,
    { method: 'GET', signal },
    (payload: unknown) => {
      if (!Array.isArray(payload)) {
        throw new Error('Invalid case attachments response.');
      }

      return payload.map((attachment) => parseCaseAttachment(attachment, caseId));
    }
  );
}

function parseCaseAttachment(payload: unknown, expectedCaseId: string): CaseAttachmentItem {
  if (
    typeof payload !== 'object' ||
    payload === null ||
    !('id' in payload) ||
    typeof payload.id !== 'string' ||
    !('caseId' in payload) ||
    payload.caseId !== expectedCaseId ||
    !('fileName' in payload) ||
    typeof payload.fileName !== 'string' ||
    !('downloadUrl' in payload) ||
    typeof payload.downloadUrl !== 'string' ||
    !('uploadedAt' in payload) ||
    typeof payload.uploadedAt !== 'string'
  ) {
    throw new Error('Resposta inválida do anexo.');
  }

  return {
    id: payload.id,
    caseId: expectedCaseId,
    fileName: payload.fileName,
    fileUrl: payload.downloadUrl,
    fileSize: 'fileSize' in payload && typeof payload.fileSize === 'number'
      ? payload.fileSize
      : undefined,
    contentType: 'contentType' in payload && typeof payload.contentType === 'string'
      ? payload.contentType
      : undefined,
    createdAt: payload.uploadedAt,
  };
}
