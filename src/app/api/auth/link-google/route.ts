import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { recordAuditLog } from "@/lib/audit";
import { isAuthorizedSuperAdminIdentity } from "@/lib/auth";
import { verifyFirebaseIdToken } from "@/lib/firebase-admin";
import {
  assertSameOriginRequest,
  checkEndpointRateLimit,
  getClientIp,
  requireApprovedDoctor,
} from "@/lib/rbac";

export async function POST(request: NextRequest) {
  if (!assertSameOriginRequest(request)) {
    return NextResponse.json({ error: "Forbidden: Invalid request origin." }, { status: 403 });
  }

  const ip = getClientIp(request);
  const rate = checkEndpointRateLimit(`link-google:${ip}`, 10, 15 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many account-linking attempts." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSec) } }
    );
  }

  try {
    const session = await requireApprovedDoctor();
    const body = await request.json();
    const idToken = typeof body?.idToken === "string" ? body.idToken.trim() : "";

    if (!idToken) {
      return NextResponse.json({ error: "Firebase ID token is required." }, { status: 400 });
    }

    const identity = await verifyFirebaseIdToken(idToken, true);
    if (!identity.emailVerified || !identity.googleEmail) {
      return NextResponse.json(
        { error: "Verified Google identity is required to complete linking." },
        { status: 403 }
      );
    }

    if (
      session.doctor.role === "SUPER_ADMIN" &&
      (!isAuthorizedSuperAdminIdentity(identity.email) ||
        !isAuthorizedSuperAdminIdentity(identity.googleEmail))
    ) {
      return NextResponse.json(
        { error: "Access Denied: Only the authorized Super Admin Google account can be linked to this profile." },
        { status: 403 }
      );
    }

    if (session.doctor.firebaseUid && session.doctor.firebaseUid !== identity.uid) {
      return NextResponse.json(
        { error: "Linked Google identity UID does not match the signed-in user." },
        { status: 403 }
      );
    }

    await db.doctor.update({
      where: { id: session.doctor.id },
      data: {
        firebaseUid: identity.uid,
        googleEmail: identity.googleEmail,
        emailVerified: true,
      },
    });

    await recordAuditLog({
      actorUid: identity.uid,
      targetUid: identity.uid,
      eventType: "GOOGLE_ACCOUNT_LINKED",
      outcome: "SUCCESS",
      metadata: { googleEmail: identity.googleEmail },
      ipAddress: ip,
    });

    return NextResponse.json({ success: true, googleEmail: identity.googleEmail }, { status: 200 });
  } catch (err: any) {
    const status = String(err?.message || "").startsWith("UNAUTHORIZED") ? 401 : 403;
    return NextResponse.json(
      { error: err?.message || "Failed to link Google account." },
      { status }
    );
  }
}
