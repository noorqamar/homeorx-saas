import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { assertSameOriginRequest, requireSuperAdmin } from "@/lib/rbac";
import {
  DEFAULT_MAX_PAGE_COUNT,
  DEFAULT_MAX_UPLOAD_MB,
  MAX_KNOWLEDGE_PAGE_LIMIT,
  MAX_KNOWLEDGE_UPLOAD_BYTES,
  MAX_KNOWLEDGE_UPLOAD_MB,
  MULTIPART_OVERHEAD_BYTES,
  type KnowledgeUploadErrorCode,
  type KnowledgeUploadStage,
} from "@/lib/knowledge-constants";
import {
  computeFileSha256,
  extractDocumentPages,
  runKnowledgeDocumentIngestionJob,
  validateKnowledgeFileMagicBytes,
  validateKnowledgeUploadFile,
} from "@/lib/knowledge-ingestion";
import {
  cleanupTempFile,
  deletePersistentKnowledgeFile,
  KnowledgeUploadError,
  promoteTempToPersistent,
  sanitizeStorageSegment,
  stageKnowledgeTempFile,
} from "@/lib/knowledge-storage";

export const dynamic = "force-dynamic";

function errorJson(params: {
  code: KnowledgeUploadErrorCode;
  error: string;
  stage: KnowledgeUploadStage;
  status: number;
  retryable: boolean;
}) {
  return NextResponse.json(
    {
      success: false,
      code: params.code,
      error: params.error,
      stage: params.stage,
      retryable: params.retryable,
    },
    { status: params.status }
  );
}

export async function POST(request: NextRequest) {
  let tempFilePath: string | null = null;
  let promotedStoragePath: string | null = null;
  let createdVersionId: string | null = null;

  try {
    if (!assertSameOriginRequest(request)) {
      return errorJson({
        code: "AUTHORIZATION_FAILED",
        error: "You do not have permission to upload this document.",
        stage: "AUTHORIZATION",
        status: 403,
        retryable: false,
      });
    }

    await requireSuperAdmin().then(async (session) => {
      const contentLengthHeader = request.headers.get("content-length");
      const declaredBytes = contentLengthHeader ? Number(contentLengthHeader) : 0;
      if (
        Number.isFinite(declaredBytes) &&
        declaredBytes > MAX_KNOWLEDGE_UPLOAD_BYTES + MULTIPART_OVERHEAD_BYTES
      ) {
        throw new KnowledgeUploadError({
          code: "FILE_TOO_LARGE",
          message: `Maximum allowed file size is ${MAX_KNOWLEDGE_UPLOAD_MB} MB.`,
          stage: "VALIDATION",
          httpStatus: 413,
          retryable: false,
        });
      }

      let formData: FormData;
      try {
        formData = await request.formData();
      } catch {
        throw new KnowledgeUploadError({
          code: "VALIDATION_ERROR",
          message: "Unable to read uploaded multipart form data.",
          stage: "UPLOADING",
          httpStatus: 400,
          retryable: true,
        });
      }

      const sourceId = String(formData.get("sourceId") || "").trim();
      const edition = String(formData.get("edition") || "").trim() || null;
      const changeSummary = String(formData.get("changeSummary") || "").trim() || null;
      const requestedMaxMb = Number(formData.get("maxSizeMb") || DEFAULT_MAX_UPLOAD_MB);
      const maxSizeMb = Number.isFinite(requestedMaxMb)
        ? Math.min(Math.max(requestedMaxMb, 1), MAX_KNOWLEDGE_UPLOAD_MB)
        : DEFAULT_MAX_UPLOAD_MB;
      const requestedMaxPages = Number(
        formData.get("maxPages") || DEFAULT_MAX_PAGE_COUNT
      );
      const maxPages = Number.isFinite(requestedMaxPages)
        ? Math.min(Math.max(requestedMaxPages, 1), MAX_KNOWLEDGE_PAGE_LIMIT)
        : DEFAULT_MAX_PAGE_COUNT;
      const file = formData.get("file");

      if (!sourceId) {
        throw new KnowledgeUploadError({
          code: "VALIDATION_ERROR",
          message: "sourceId is required.",
          stage: "VALIDATION",
          httpStatus: 400,
          retryable: false,
        });
      }

      const source = await db.knowledgeSource.findUnique({
        where: { id: sourceId },
        include: { versions: { orderBy: { versionNumber: "desc" }, take: 1 } },
      });
      if (!source) {
        throw new KnowledgeUploadError({
          code: "NOT_FOUND",
          message: "Knowledge source not found.",
          stage: "VALIDATION",
          httpStatus: 404,
          retryable: false,
        });
      }

      if (source.status === "ARCHIVED") {
        throw new KnowledgeUploadError({
          code: "SOURCE_ARCHIVED",
          message:
            "This knowledge source is archived. Please unarchive it before uploading a new document or edition.",
          stage: "VALIDATION",
          httpStatus: 409,
          retryable: false,
        });
      }

      if (!file || typeof file === "string") {
        throw new KnowledgeUploadError({
          code: "VALIDATION_ERROR",
          message: "Document file is required.",
          stage: "VALIDATION",
          httpStatus: 400,
          retryable: false,
        });
      }

      const maxBytes = maxSizeMb * 1024 * 1024;
      const preCheck = validateKnowledgeUploadFile(
        file.name,
        file.type,
        file.size,
        maxBytes
      );
      if (!preCheck.valid) {
        throw new KnowledgeUploadError({
          code: preCheck.code,
          message: preCheck.error,
          stage: "VALIDATION",
          httpStatus: preCheck.code === "FILE_TOO_LARGE" ? 413 : 400,
          retryable: false,
        });
      }

      const arrayBuffer = await file.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);

      const postCheck = validateKnowledgeUploadFile(
        file.name,
        file.type,
        buffer.byteLength,
        maxBytes
      );
      if (!postCheck.valid) {
        throw new KnowledgeUploadError({
          code: postCheck.code,
          message: postCheck.error,
          stage: "VALIDATION",
          httpStatus: postCheck.code === "FILE_TOO_LARGE" ? 413 : 400,
          retryable: false,
        });
      }

      const magicCheck = validateKnowledgeFileMagicBytes(buffer, postCheck.normalizedMime);
      if (!magicCheck.valid) {
        throw new KnowledgeUploadError({
          code: magicCheck.code,
          message: magicCheck.error,
          stage: "VALIDATION",
          httpStatus: 400,
          retryable: false,
        });
      }

      let fileHash: string;
      try {
        fileHash = computeFileSha256(buffer);
      } catch (hashErr: any) {
        console.error("[API /admin/knowledge-library/upload] Hashing failed:", hashErr?.message || hashErr);
        throw new KnowledgeUploadError({
          code: "FILE_HASH_FAILED",
          message: "Unable to verify document integrity hash.",
          stage: "VALIDATION",
          httpStatus: 500,
          retryable: true,
        });
      }
      tempFilePath = await stageKnowledgeTempFile(buffer, postCheck.extension);

      // Extract & validate document readability before creating persistent records
      const preExtracted = await extractDocumentPages(
        buffer,
        postCheck.normalizedMime,
        maxPages
      );

      // Clean up any prior FAILED draft of this exact file hash on this source so retries never duplicate
      await db.knowledgeSourceVersion.deleteMany({
        where: {
          sourceId,
          fileHash,
          status: "FAILED",
        },
      });

      const duplicateDoc = await db.knowledgeDocument.findFirst({
        where: { fileHash },
        include: { source: { select: { id: true, name: true } } },
      });

      const latestVersion = await db.knowledgeSourceVersion.findFirst({
        where: { sourceId },
        orderBy: { versionNumber: "desc" },
        select: { versionNumber: true },
      });
      const nextVersionNumber = (latestVersion?.versionNumber || 0) + 1;
      const safeFileName = sanitizeStorageSegment(file.name, `document${postCheck.extension}`);
      const safeSlug = sanitizeStorageSegment(source.slug || source.id, "source");
      const relativeStoragePath = `private/knowledge/${safeSlug}/v${nextVersionNumber}/${safeFileName}`;

      await promoteTempToPersistent(tempFilePath, relativeStoragePath);
      tempFilePath = null;
      promotedStoragePath = relativeStoragePath;

      let version: { id: string };
      let document: { id: string };
      try {
        version = await db.knowledgeSourceVersion.create({
          data: {
            sourceId,
            versionNumber: nextVersionNumber,
            edition: edition || source.edition,
            fileHash,
            changeSummary:
              changeSummary || `Uploaded ${safeFileName} (v${nextVersionNumber})`,
            status: "UPLOADED",
            uploadedBy: session.doctor.id,
          },
        });
        createdVersionId = version.id;

        document = await db.knowledgeDocument.create({
          data: {
            sourceId,
            versionId: version.id,
            originalFileName: file.name,
            storagePath: relativeStoragePath,
            fileDataBase64: null,
            mimeType: postCheck.normalizedMime,
            fileSize: buffer.byteLength,
            fileHash,
            extractionStatus: "UPLOADED",
          },
        });

        await db.knowledgeAuditLog.create({
          data: {
            sourceId,
            userId: session.doctor.id,
            action: "UPLOAD_DOCUMENT",
            newValue: JSON.stringify({
              versionNumber: nextVersionNumber,
              fileName: file.name,
              fileHash,
              fileSize: buffer.byteLength,
              duplicateOfSource: duplicateDoc?.source?.name || null,
            }),
          },
        });
      } catch (dbErr: any) {
        if (dbErr instanceof KnowledgeUploadError) throw dbErr;
        console.error("[API /admin/knowledge-library/upload] DB persistence error:", dbErr?.message || dbErr);
        throw new KnowledgeUploadError({
          code: "DATABASE_PERSISTENCE_FAILED",
          message: "Failed to save document metadata to the database.",
          stage: "STORAGE",
          httpStatus: 500,
          retryable: true,
        });
      }

      let job: any;
      try {
        job = await runKnowledgeDocumentIngestionJob({
          sourceId,
          versionId: version.id,
          documentId: document.id,
          buffer,
          mimeType: postCheck.normalizedMime,
          maxPages,
          actorUserId: session.doctor.id,
          preExtracted,
        });
      } catch (ingestErr: any) {
        if (ingestErr instanceof KnowledgeUploadError) throw ingestErr;
        console.error("[API /admin/knowledge-library/upload] Ingestion persistence error:", ingestErr?.message || ingestErr);
        throw new KnowledgeUploadError({
          code: "DATABASE_PERSISTENCE_FAILED",
          message: "Failed to persist extracted document pages to the database.",
          stage: "PROCESSING",
          httpStatus: 500,
          retryable: true,
        });
      }

      promotedStoragePath = null; // Persisted successfully
      createdVersionId = null;

      throw {
        __uploadSuccessResponse: NextResponse.json({
          success: true,
          sourceId,
          versionId: version.id,
          versionNumber: nextVersionNumber,
          documentId: document.id,
          job,
          duplicateWarning: duplicateDoc
            ? `Identical file hash already exists in source "${duplicateDoc.source.name}".`
            : null,
        }),
      };
    });

    return errorJson({
      code: "INTERNAL_UPLOAD_ERROR",
      error: "Upload failed due to a server-side error.",
      stage: "PROCESSING",
      status: 500,
      retryable: true,
    });
  } catch (err: any) {
    if (err?.__uploadSuccessResponse) {
      return err.__uploadSuccessResponse;
    }

    if (promotedStoragePath) {
      await deletePersistentKnowledgeFile(promotedStoragePath);
    }
    if (createdVersionId) {
      await db.knowledgeSourceVersion
        .updateMany({
          where: { id: createdVersionId, status: { in: ["UPLOADED", "PROCESSING"] } },
          data: { status: "FAILED" },
        })
        .catch(() => {});
    }

    if (err instanceof KnowledgeUploadError) {
      console.error("[API /admin/knowledge-library/upload] Controlled Error:", {
        code: err.code,
        stage: err.stage,
        status: err.httpStatus,
      });
      return errorJson({
        code: err.code,
        error: err.message,
        stage: err.stage,
        status: err.httpStatus,
        retryable: err.retryable,
      });
    }

    const msg = String(err?.message || "");
    if (msg.startsWith("UNAUTHORIZED") || msg.startsWith("FORBIDDEN")) {
      return errorJson({
        code: "AUTHORIZATION_FAILED",
        error: "You do not have permission to upload this document.",
        stage: "AUTHORIZATION",
        status: msg.startsWith("UNAUTHORIZED") ? 401 : 403,
        retryable: false,
      });
    }

    console.error("[API /admin/knowledge-library/upload] Unexpected Error:", msg);
    return errorJson({
      code: "INTERNAL_UPLOAD_ERROR",
      error: "Upload failed due to a server-side error.",
      stage: "PROCESSING",
      status: 500,
      retryable: true,
    });
  } finally {
    await cleanupTempFile(tempFilePath);
  }
}
