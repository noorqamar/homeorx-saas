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
  const response = NextResponse.json(
    { success: true },
    {
      status: 200,
      headers: {
        "Cache-Control": "private, no-store, max-age=0",
      },
    }
  );
  const clearOpts = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: 0,
    expires: new Date(0),
  };
  response.cookies.set(SESSION_COOKIE_NAME, "", clearOpts);
  response.cookies.set("homeorx_mfa_pending", "", clearOpts);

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
