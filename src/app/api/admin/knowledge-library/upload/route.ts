import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { assertSameOriginRequest, requireSuperAdmin } from "@/lib/rbac";
import {
  computeFileSha256,
  DEFAULT_MAX_PAGE_COUNT,
  DEFAULT_MAX_UPLOAD_BYTES,
  runKnowledgeDocumentIngestionJob,
  validateKnowledgeUploadFile,
} from "@/lib/knowledge-ingestion";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    if (!assertSameOriginRequest(request)) {
      return NextResponse.json({ error: "Cross-origin upload rejected." }, { status: 403 });
    }

    const session = await requireSuperAdmin();
    const formData = await request.formData();

    const sourceId = String(formData.get("sourceId") || "").trim();
    const edition = String(formData.get("edition") || "").trim() || null;
    const changeSummary = String(formData.get("changeSummary") || "").trim() || null;
    const maxSizeMb = Number(formData.get("maxSizeMb") || 15);
    const maxPages = Math.min(Math.max(Number(formData.get("maxPages") || DEFAULT_MAX_PAGE_COUNT), 1), 1000);
    const file = formData.get("file");

    if (!sourceId) {
      return NextResponse.json({ error: "sourceId is required." }, { status: 400 });
    }

    const source = await db.knowledgeSource.findUnique({
      where: { id: sourceId },
      include: { versions: { orderBy: { versionNumber: "desc" }, take: 1 } },
    });
    if (!source) {
      return NextResponse.json({ error: "Knowledge source not found." }, { status: 404 });
    }

    if (!file || typeof file === "string") {
      return NextResponse.json({ error: "Document file is required." }, { status: 400 });
    }

    const maxBytes = Math.min(Math.max(maxSizeMb, 1), 25) * 1024 * 1024 || DEFAULT_MAX_UPLOAD_BYTES;
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const validation = validateKnowledgeUploadFile(
      file.name,
      file.type,
      buffer.byteLength,
      maxBytes
    );
    if (!validation.valid) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const fileHash = computeFileSha256(buffer);
    const duplicateDoc = await db.knowledgeDocument.findFirst({
      where: { fileHash },
      include: { source: { select: { id: true, name: true } } },
    });

    const nextVersionNumber = (source.versions[0]?.versionNumber || 0) + 1;
    const version = await db.knowledgeSourceVersion.create({
      data: {
        sourceId,
        versionNumber: nextVersionNumber,
        edition: edition || source.edition,
        fileHash,
        changeSummary:
          changeSummary || `Uploaded ${file.name} (v${nextVersionNumber})`,
        status: "UPLOADED",
        uploadedBy: session.doctor.id,
      },
    });

    const document = await db.knowledgeDocument.create({
      data: {
        sourceId,
        versionId: version.id,
        originalFileName: file.name,
        storagePath: `private/knowledge/${source.slug}/v${nextVersionNumber}/${file.name}`,
        fileDataBase64: buffer.toString("base64"),
        mimeType: validation.normalizedMime,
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
          duplicateOfSource: duplicateDoc?.source?.name || null,
        }),
      },
    });

    const job = await runKnowledgeDocumentIngestionJob({
      sourceId,
      versionId: version.id,
      documentId: document.id,
      buffer,
      mimeType: validation.normalizedMime,
      maxPages,
      actorUserId: session.doctor.id,
    });

    return NextResponse.json({
      success: true,
      sourceId,
      versionId: version.id,
      versionNumber: nextVersionNumber,
      documentId: document.id,
      job,
      duplicateWarning: duplicateDoc
        ? `Identical file hash already exists in source "${duplicateDoc.source.name}".`
        : null,
    });
  } catch (err: any) {
    const msg = err?.message || "";
    const status = msg.startsWith("UNAUTHORIZED")
      ? 401
      : msg.startsWith("FORBIDDEN")
      ? 403
      : 500;
    if (status === 500) {
      console.error("[API /admin/knowledge-library/upload] Error:", msg);
    }
    return NextResponse.json(
      { error: status === 500 ? "Document upload failed." : msg },
      { status }
    );
  }
}
