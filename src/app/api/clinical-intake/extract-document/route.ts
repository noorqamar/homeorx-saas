import { NextRequest, NextResponse } from "next/server";
import {
  assertSameOriginRequest,
  checkEndpointRateLimit,
  getClientIp,
  requireApprovedDoctor,
} from "@/lib/rbac";
import { recordAuditLog } from "@/lib/audit";
import {
  extractClinicalDocumentText,
  MAX_CLINICAL_DOCUMENT_BYTES,
} from "@/lib/clinical-document-extractor";

export async function POST(request: NextRequest) {
  if (!assertSameOriginRequest(request)) {
    return NextResponse.json(
      { error: "Forbidden: Invalid request origin." },
      { status: 403 }
    );
  }

  let session;
  try {
    session = await requireApprovedDoctor();
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Unauthorized" },
      { status: 401 }
    );
  }

  const ip = getClientIp(request);
  const rate = checkEndpointRateLimit(
    `clinical-doc-extract:${session.doctor.id}:${ip}`,
    30,
    5 * 60 * 1000
  );
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many document extraction requests. Please wait briefly." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSec) } }
    );
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { error: "No clinical document file was provided." },
        { status: 400 }
      );
    }

    if (file.size > MAX_CLINICAL_DOCUMENT_BYTES) {
      return NextResponse.json(
        { error: "File exceeds the 8 MB clinical document size limit." },
        { status: 413 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const result = await extractClinicalDocumentText({
      fileName: file.name,
      declaredMime: file.type,
      buffer,
    });

    // Audit metadata only (never log document contents or PHI)
    await recordAuditLog({
      actorUid: session.actorUid,
      eventType: "CLINICAL_DOCUMENT_EXTRACTED",
      outcome: result.status === "FAILED" ? "DENIED" : "SUCCESS",
      metadata: {
        tenantId: session.tenantId,
        doctorId: session.doctor.id,
        mimeType: result.mimeType,
        sizeBytes: result.sizeBytes,
        sha256: result.sha256,
        status: result.status,
      },
      ipAddress: ip,
    });

    if (result.status === "FAILED") {
      return NextResponse.json(
        { error: result.errorMessage || "Document extraction failed.", result },
        { status: 422 }
      );
    }

    return NextResponse.json({ result }, { status: 200 });
  } catch (err: any) {
    return NextResponse.json(
      { error: "Failed to process uploaded clinical document." },
      { status: 500 }
    );
  }
}
