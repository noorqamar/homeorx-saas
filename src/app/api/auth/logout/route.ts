import { NextRequest, NextResponse } from "next/server";
import { destroySession, getVerifiedSession } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import { assertSameOriginRequest, getClientIp } from "@/lib/rbac";

export async function POST(request: NextRequest) {
  if (!assertSameOriginRequest(request)) {
    return NextResponse.json(
      { error: "Forbidden: Invalid request origin." },
      { status: 403 }
    );
  }

  const session = await getVerifiedSession().catch(() => null);
  await destroySession();
  const response = NextResponse.json({ success: true }, { status: 200 });
  response.cookies.delete("homeorx_mfa_pending");

  if (session?.doctor) {
    await recordAuditLog({
      actorUid: session.doctor.firebaseUid || session.doctor.id,
      targetUid: session.doctor.firebaseUid || session.doctor.id,
      eventType: "LOGOUT",
      outcome: "SUCCESS",
      ipAddress: getClientIp(request),
    });
  }

  return response;
}
