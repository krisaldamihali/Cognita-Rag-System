/** Shared upload limits — keep in sync with .env.example and python_rag/config.py */

export const MAX_UPLOAD_MB = Number(process.env.MAX_UPLOAD_MB || 50);
export const MAX_UPLOAD_BYTES = MAX_UPLOAD_MB * 1024 * 1024;

/** Max extracted text characters (~500 pages at ~3k chars/page). */
export const MAX_EXTRACTED_CHARS = Number(process.env.MAX_EXTRACTED_CHARS || 1_500_000);

export function formatUploadLimitMessage(): string {
  return `File must be ${MAX_UPLOAD_MB} MB or smaller.`;
}

export function formatExtractedTextLimitMessage(charCount: number): string {
  const pages = Math.round(MAX_EXTRACTED_CHARS / 3000);
  return (
    `Document is too large after text extraction (${Math.round(charCount / 1000)}k characters). ` +
    `Maximum is ~${pages} pages (${Math.round(MAX_EXTRACTED_CHARS / 1000)}k characters). ` +
    `Try splitting the file into smaller parts.`
  );
}

export function isFileTooLarge(file: File): boolean {
  return file.size > MAX_UPLOAD_BYTES;
}
