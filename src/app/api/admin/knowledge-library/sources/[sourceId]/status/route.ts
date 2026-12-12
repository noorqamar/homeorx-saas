import { NextRequest, NextResponse } from "next/server";
import { assertSameOriginRequest, requireSuperAdmin } from "@/lib/rbac";
import {
  archiveKnowledgeSource,
  unarchiveKnowledgeSource,
} from "@/app/actions/knowledge-library";

export const dynamic = "force-dynamic";

type StatusErrorCode =
  | "SOURCE_NOT_FOUND"
  | "SOURCE_ALREADY_ACTIVE"
  | "SOURCE_ALREADY_ARCHIVED"
  | "AUTHORIZATION_FAILED"
  | "DATABASE_UPDATE_FAILED"
  | "INTERNAL_ERROR";

function statusError(code: StatusErrorCode, error: string, status: number) {
  return NextResponse.json({ success: false, code, error }, { status });
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ sourceId: string }> }
) {
  try {
    if (!assertSameOriginRequest(request)) {
      return statusError(
        "AUTHORIZATION_FAILED",
        "You do not have permission to update this knowledge source.",
        403
      );
    }

    await requireSuperAdmin();
    const { sourceId } = await context.params;
    const body = await request.json().catch(() => ({}));
    const action = String(body?.action || "").toUpperCase();

    if (action !== "ARCHIVE" && action !== "UNARCHIVE") {
      return statusError("INTERNAL_ERROR", "Invalid status action.", 400);
    }

    const result =
      action === "ARCHIVE"
        ? await archiveKnowledgeSource(sourceId)
        : await unarchiveKnowledgeSource(sourceId);

    return NextResponse.json({
      success: true,
      code: (result as any).code || null,
      status: result.status,
      source: result.source,
    });
  } catch (err: any) {
    const msg = String(err?.message || "");
    if (msg.startsWith("SOURCE_NOT_FOUND")) {
      return statusError("SOURCE_NOT_FOUND", "Knowledge source not found.", 404);
    }
    if (msg.startsWith("AUTHORIZATION_FAILED") || msg.startsWith("UNAUTHORIZED") || msg.startsWith("FORBIDDEN")) {
      return statusError(
        "AUTHORIZATION_FAILED",
        "You do not have permission to update this knowledge source.",
        msg.includes("UNAUTHORIZED") ? 401 : 403
      );
    }
    if (msg.startsWith("DATABASE_UPDATE_FAILED")) {
      return statusError(
        "DATABASE_UPDATE_FAILED",
        "Unable to update knowledge source status in the database.",
        500
      );
    }
    console.error("[API /admin/knowledge-library/sources/[sourceId]/status] Error:", msg);
    return statusError(
      "INTERNAL_ERROR",
      "An unexpected error occurred while updating source status.",
      500
    );
  }
}
