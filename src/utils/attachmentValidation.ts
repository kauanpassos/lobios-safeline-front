const MAX_ATTACHMENT_SIZE_BYTES = 10 * 1024 * 1024;
const ALLOWED_ATTACHMENT_EXTENSIONS = new Set([
  '.pdf', '.jpg', '.jpeg', '.png', '.gif', '.webp',
  '.doc', '.docx', '.xls', '.xlsx', '.txt', '.mp3', '.mp4',
]);

export const validateCaseAttachments = (files: File[]): string | null => {
  for (const file of files) {
    const extension = file.name.slice(file.name.lastIndexOf('.')).toLowerCase();
    if (!ALLOWED_ATTACHMENT_EXTENSIONS.has(extension)) {
      return `O formato do arquivo "${file.name}" não é permitido.`;
    }

    if (file.size === 0) {
      return `O arquivo "${file.name}" está vazio.`;
    }

    if (file.size > MAX_ATTACHMENT_SIZE_BYTES) {
      return `O arquivo "${file.name}" excede o limite máximo de 10 MB.`;
    }
  }

  return null;
};
