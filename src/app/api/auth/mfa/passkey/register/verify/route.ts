import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { createSession, isAuthorizedSuperAdminIdentity } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import { finishPasskeyRegistration, resolveWebAuthnRp } from "@/lib/mfa";
import { assertSameOriginRequest, checkEndpointRateLimit, getClientIp, requireApprovedDoctor } from "@/lib/rbac";

export async function POST(request: NextRequest) {
  if (!assertSameOriginRequest(request)) {
    return NextResponse.json({ error: "Forbidden: Invalid request origin." }, { status: 403 });
  }

  const ip = getClientIp(request);
  const rate = checkEndpointRateLimit(`mfa-reg-ver:${ip}`, 20, 15 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json({ error: "Too many passkey verification attempts." }, { status: 429 });
  }

  try {
    const session = await requireApprovedDoctor();
    if (session.role === "SUPER_ADMIN" && !isAuthorizedSuperAdminIdentity(session.doctor.email)) {
      return NextResponse.json({ error: "Forbidden: Super Admin identity lock." }, { status: 403 });
    }

    const body = await request.json();
    const rp = resolveWebAuthnRp(request);
    const saved = await finishPasskeyRegistration(
      session.doctor.id,
      body?.credential,
      rp,
      body?.label
    );

    const now = new Date();
    await db.doctor.update({
      where: { id: session.doctor.id },
      data: {
        tokenVersion: { increment: 1 },
        revokedAt: now,
        mfaLastVerifiedAt: now,
      },
    });
    await createSession(session.doctor.id, { mfaVerified: true });

    await recordAuditLog({
      actorUid: session.actorUid,
      targetUid: session.actorUid,
      eventType: "MFA_PASSKEY_ENROLLED",
      outcome: "SUCCESS",
      metadata: { passkeyId: saved.id, label: saved.label },
      ipAddress: ip,
    });

    return NextResponse.json(
      {
        success: true,
        passkey: {
          id: saved.id,
          label: saved.label,
          deviceType: saved.deviceType,
          backedUp: saved.backedUp,
          createdAt: saved.createdAt,
        },
      },
      { status: 201 }
    );
  } catch (err: any) {
    const msg = err?.message || "Failed to verify passkey registration.";
    const status = msg.startsWith("UNAUTHORIZED") ? 401 : 400;
    return NextResponse.json({ error: msg }, { status });
  }
}
