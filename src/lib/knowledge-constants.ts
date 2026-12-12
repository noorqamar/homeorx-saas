export const MAX_KNOWLEDGE_UPLOAD_MB = 50;
export const DEFAULT_MAX_UPLOAD_MB = 50;
export const MAX_KNOWLEDGE_UPLOAD_BYTES = MAX_KNOWLEDGE_UPLOAD_MB * 1024 * 1024;
export const DEFAULT_MAX_UPLOAD_BYTES = DEFAULT_MAX_UPLOAD_MB * 1024 * 1024;
export const DEFAULT_MAX_PAGE_COUNT = 500;
export const MAX_KNOWLEDGE_PAGE_LIMIT = 1000;
export const PDF_EXTRACTION_TIMEOUT_MS = 90_000;
export const MULTIPART_OVERHEAD_BYTES = 2 * 1024 * 1024;

export type KnowledgeUploadErrorCode =
  | "FILE_TOO_LARGE"
  | "EMPTY_FILE"
  | "INVALID_FILE_TYPE"
  | "STORAGE_PERMISSION_DENIED"
  | "STORAGE_QUOTA_EXCEEDED"
  | "STORAGE_READ_FAILED"
  | "PDF_EXTRACTION_FAILED"
  | "INVALID_PDF"
  | "ENCRYPTED_PDF"
  | "PDF_WORKER_MISSING"
  | "PDF_RUNTIME_ERROR"
  | "PDF_TEXT_EXTRACTION_FAILED"
  | "PDF_OCR_REQUIRED"
  | "PDF_PAGE_LIMIT_EXCEEDED"
  | "PDF_TIMEOUT"
  | "FILE_HASH_FAILED"
  | "DATABASE_PERSISTENCE_FAILED"
  | "SOURCE_ARCHIVED"
  | "AUTHORIZATION_FAILED"
  | "VALIDATION_ERROR"
  | "NOT_FOUND"
  | "INTERNAL_UPLOAD_ERROR";

export type KnowledgeUploadStage =
  | "AUTHORIZATION"
  | "VALIDATION"
  | "UPLOADING"
  | "STORAGE"
  | "EXTRACTION"
  | "PROCESSING";

export const SUPPORTED_SOURCE_TYPES = [
  "QUICK_PRESCRIBER",
  "REPERTORY",
  "HOMOEOPATHIC_MATERIA_MEDICA",
  "CLINICAL_REFERENCE",
  "BOOK",
  "STUDY_NOTES",
  "OTHER",
] as const;

/**
 * Returns true if the KnowledgeSource is a protected core clinical reference
 * (e.g., Quick Prescriber or Kent Repertory) that must never be permanently deleted.
 */
export function isProtectedKnowledgeSource(source: {
  slug?: string | null;
  sourceType?: string | null;
  name?: string | null;
}): boolean {
  const slug = (source.slug || "").trim().toLowerCase();
  const sourceType = (source.sourceType || "").trim().toUpperCase();
  const name = (source.name || "").trim().toLowerCase();

  return (
    slug === "quick-prescriber" ||
    slug === "kent-repertory" ||
    sourceType === "QUICK_PRESCRIBER" ||
    sourceType === "BUILTIN_QUICK_PRESCRIBER" ||
    name === "quick prescriber" ||
    name === "kent repertory"
  );
}
