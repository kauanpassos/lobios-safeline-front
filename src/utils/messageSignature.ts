export const createMessageSignature = (name: string | undefined): string =>
  name?.trim() ? `Atenciosamente, ${name.trim()}` : '';

export const ensureMessageSignature = (content: string, signature: string): string => {
  const trimmedContent = content.trim();
  const hasClosingSignature = trimmedContent
    .split(/\r?\n/)
    .some((line) => /^Atenciosamente,\s*/i.test(line.trim()));

  if (!signature || trimmedContent.includes(signature) || hasClosingSignature) {
    return trimmedContent;
  }

  return trimmedContent ? `${trimmedContent}\n\n${signature}` : signature;
};
