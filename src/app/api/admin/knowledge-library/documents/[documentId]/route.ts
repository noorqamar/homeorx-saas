import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireSuperAdmin } from "@/lib/rbac";

export const dynamic = "force-dynamic";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ documentId: string }> }
) {
  try {
    await requireSuperAdmin();
    const { documentId } = await context.params;
    const doc = await db.knowledgeDocument.findUnique({
      where: { id: documentId },
      select: {
        originalFileName: true,
        mimeType: true,
        fileDataBase64: true,
      },
    });

    if (!doc || !doc.fileDataBase64) {
      return NextResponse.json({ error: "Document not found." }, { status: 404 });
    }

    const safeFileName = doc.originalFileName.replace(/[\r\n"\\]/g, "_");
    const bytes = Buffer.from(doc.fileDataBase64, "base64");
    return new NextResponse(bytes, {
      status: 200,
      headers: {
        "Content-Type": doc.mimeType,
        "Content-Disposition": `inline; filename="${safeFileName}"`,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, no-store",
      },
    });
  } catch (err: any) {
    const msg = err?.message || "";
    const status = msg.startsWith("UNAUTHORIZED")
      ? 401
      : msg.startsWith("FORBIDDEN")
      ? 403
      : 500;
    if (status === 500) {
      console.error("[API /admin/knowledge-library/documents] Error:", msg);
    }
    return NextResponse.json(
      { error: status === 500 ? "Unable to retrieve document." : msg },
      { status }
    );
  }
}
