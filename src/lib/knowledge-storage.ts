import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { KnowledgeUploadErrorCode, KnowledgeUploadStage } from "./knowledge-constants";

export class KnowledgeUploadError extends Error {
  readonly code: KnowledgeUploadErrorCode;
  readonly stage: KnowledgeUploadStage;
  readonly httpStatus: number;
  readonly retryable: boolean;

  constructor(params: {
    code: KnowledgeUploadErrorCode;
    message: string;
    stage: KnowledgeUploadStage;
    httpStatus?: number;
    retryable?: boolean;
  }) {
    super(params.message);
    this.name = "KnowledgeUploadError";
    this.code = params.code;
    this.stage = params.stage;
    this.httpStatus = params.httpStatus ?? 500;
    this.retryable = params.retryable ?? false;
  }
}

export function getKnowledgeStorageRoot(): string {
  const configured = (process.env.KNOWLEDGE_STORAGE_DIR || "").trim();
  return configured
    ? path.resolve(configured)
    : path.resolve(process.cwd(), "storage", "knowledge");
}

export function sanitizeStorageSegment(raw: string, fallback = "file"): string {
  const cleaned = raw
    .replace(/[\0<>:"/\\|?*]+/g, "_")
    .replace(/\.\.+/g, "_")
    .replace(/^\.+/, "")
    .trim();
  return cleaned.slice(0, 120) || fallback;
}

export function resolveSafeKnowledgePath(relativePath: string): string {
  const root = getKnowledgeStorageRoot();
  const normalized = relativePath.replace(/^private\/knowledge\//i, "");
  const rawSegments = normalized.split(/[/\\]+/).filter(Boolean);
  if (rawSegments.some((s) => s === ".." || s.includes("\0"))) {
    throw new KnowledgeUploadError({
      code: "VALIDATION_ERROR",
      message: "Invalid storage path.",
      stage: "STORAGE",
      httpStatus: 400,
      retryable: false,
    });
  }
  const segments = rawSegments
    .filter((s) => s !== ".")
    .map((s) => sanitizeStorageSegment(s));

  const resolved = path.resolve(root, ...segments);
  const rootWithSep = root.endsWith(path.sep) ? root : `${root}${path.sep}`;
  if (resolved !== root && !resolved.startsWith(rootWithSep)) {
    throw new KnowledgeUploadError({
      code: "VALIDATION_ERROR",
      message: "Invalid storage path.",
      stage: "STORAGE",
      httpStatus: 400,
      retryable: false,
    });
  }
  return resolved;
}

function mapFsErrorToUploadError(err: any, stage: KnowledgeUploadStage): KnowledgeUploadError {
  const code = String(err?.code || "").toUpperCase();
  if (code === "EACCES" || code === "EPERM" || code === "EROFS") {
    return new KnowledgeUploadError({
      code: "STORAGE_PERMISSION_DENIED",
      message: "Document storage is temporarily unavailable.",
      stage,
      httpStatus: 500,
      retryable: true,
    });
  }
  if (code === "ENOSPC" || code === "EDQUOT") {
    return new KnowledgeUploadError({
      code: "STORAGE_QUOTA_EXCEEDED",
      message: "Available document storage is insufficient.",
      stage,
      httpStatus: 507,
      retryable: false,
    });
  }
  return new KnowledgeUploadError({
    code: "INTERNAL_UPLOAD_ERROR",
    message: "Upload failed due to a server-side storage error.",
    stage,
    httpStatus: 500,
    retryable: true,
  });
}

export async function stageKnowledgeTempFile(
  buffer: Buffer,
  ext: string
): Promise<string> {
  const root = getKnowledgeStorageRoot();
  const tmpDir = path.join(root, ".tmp");
  const safeExt = ext.startsWith(".") ? sanitizeStorageSegment(ext) : ".bin";
  const tmpFile = path.join(tmpDir, `${crypto.randomUUID()}${safeExt}`);
  try {
    await fs.mkdir(tmpDir, { recursive: true, mode: 0o750 });
    await fs.writeFile(tmpFile, buffer, { mode: 0o600 });
    return tmpFile;
  } catch (err) {
    throw mapFsErrorToUploadError(err, "STORAGE");
  }
}

export async function promoteTempToPersistent(
  tempFilePath: string,
  relativePath: string
): Promise<string> {
  const targetPath = resolveSafeKnowledgePath(relativePath);
  const targetDir = path.dirname(targetPath);
  try {
    await fs.mkdir(targetDir, { recursive: true, mode: 0o750 });
    try {
      await fs.rename(tempFilePath, targetPath);
    } catch (renameErr: any) {
      if (renameErr?.code === "EXDEV") {
        await fs.copyFile(tempFilePath, targetPath);
        await fs.unlink(tempFilePath).catch(() => {});
      } else {
        throw renameErr;
      }
    }
    await fs.chmod(targetPath, 0o600).catch(() => {});
    return targetPath;
  } catch (err) {
    throw mapFsErrorToUploadError(err, "STORAGE");
  }
}

export async function cleanupTempFile(tempFilePath?: string | null): Promise<void> {
  if (!tempFilePath) return;
  await fs.unlink(tempFilePath).catch(() => {});
}

export async function deletePersistentKnowledgeFile(
  relativePath?: string | null
): Promise<void> {
  if (!relativePath) return;
  try {
    const abs = resolveSafeKnowledgePath(relativePath);
    await fs.unlink(abs).catch(() => {});
  } catch {
    // Ignore invalid path on cleanup
  }
}

export async function readKnowledgeDocumentBytes(doc: {
  storagePath?: string | null;
  fileDataBase64?: string | null;
}): Promise<Buffer | null> {
  if (doc.storagePath) {
    try {
      const abs = resolveSafeKnowledgePath(doc.storagePath);
      return await fs.readFile(abs);
    } catch {
      // Fall back to legacy base64 column if present
    }
  }
  if (doc.fileDataBase64) {
    return Buffer.from(doc.fileDataBase64, "base64");
  }
  return null;
}
