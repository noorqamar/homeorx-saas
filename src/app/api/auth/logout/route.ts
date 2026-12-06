import { after, NextRequest, NextResponse } from "next/server";
import { getVerifiedSession, SESSION_COOKIE_NAME } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import { assertSameOriginRequest, getClientIp } from "@/lib/rbac";

export async function POST(request: NextRequest) {
  if (!assertSameOriginRequest(request)) {
    return NextResponse.json(
      { error: "Forbidden: Invalid request origin." },
      { status: 403 }
    );
  }

  const ipAddress = getClientIp(request);
  const hasSessionCookie = Boolean(request.cookies.get(SESSION_COOKIE_NAME)?.value);

  // Immediately revoke session & MFA cookies so client logout completes without DB/Firestore latency
  const response = NextResponse.json({ success: true }, { status: 200 });
  response.cookies.delete(SESSION_COOKIE_NAME);
  response.cookies.delete("homeorx_mfa_pending");

  if (hasSessionCookie) {
    after(async () => {
      try {
        const session = await getVerifiedSession().catch(() => null);
        if (session?.doctor) {
          await recordAuditLog({
            actorUid: session.doctor.firebaseUid || session.doctor.id,
            targetUid: session.doctor.firebaseUid || session.doctor.id,
            eventType: "LOGOUT",
            outcome: "SUCCESS",
            ipAddress,
          });
        }
      } catch {
        // Non-blocking audit log on logout
      }
    });
  }

  return response;
}
