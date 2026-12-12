import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireSuperAdmin } from "@/lib/rbac";
import { readKnowledgeDocumentBytes } from "@/lib/knowledge-storage";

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
        storagePath: true,
        fileDataBase64: true,
      },
    });

    if (!doc) {
      return NextResponse.json({ error: "Document not found." }, { status: 404 });
    }

    const bytes = await readKnowledgeDocumentBytes(doc);
    if (!bytes) {
      return NextResponse.json({ error: "Document not found." }, { status: 404 });
    }

    const safeFileName = doc.originalFileName.replace(/[\r\n"\\]/g, "_");
    return new NextResponse(new Uint8Array(bytes), {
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
