import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { createSession } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import {
  consumeMfaLoginChallenge,
  consumeRecoveryCode,
  decryptMfaSecret,
  resolveMfaPendingSession,
  verifyAndConsumeTotpCode,
} from "@/lib/mfa";
import { assertSameOriginRequest, checkEndpointRateLimit, getClientIp } from "@/lib/rbac";

export async function POST(request: NextRequest) {
  if (!assertSameOriginRequest(request)) {
    return NextResponse.json({ error: "Forbidden: Invalid request origin." }, { status: 403 });
  }

  const ip = getClientIp(request);
  const rate = checkEndpointRateLimit(`mfa-totp-ver:${ip}`, 10, 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many verification attempts. Please wait a minute." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSec) } }
    );
  }

  try {
    const pending = await resolveMfaPendingSession();
    if (!pending) {
      return NextResponse.json(
        { error: "MFA verification session expired. Please sign in with Google again." },
        { status: 401 }
      );
    }

    const actorUid = pending.doctor.firebaseUid || pending.doctor.id;
    const recentFailures = await db.auditLog.count({
      where: {
        actorUid,
        eventType: { in: ["MFA_TOTP_DENIED", "MFA_PASSKEY_DENIED"] },
        createdAt: { gte: new Date(Date.now() - 10 * 60 * 1000) },
      },
    });
    if (recentFailures >= 5) {
      await consumeMfaLoginChallenge(pending.challenge.id);
      return NextResponse.json(
        { error: "Too many failed verification attempts. Please sign in again after 10 minutes." },
        { status: 429 }
      );
    }

    const body = await request.json();
    const code = typeof body?.code === "string" ? body.code.trim() : "";
    const mode = body?.mode === "recovery" ? "recovery" : "totp";

    if (!code) {
      return NextResponse.json({ error: "Verification code is required." }, { status: 400 });
    }

    let verified = false;
    if (mode === "recovery") {
      verified = await consumeRecoveryCode(pending.doctor.id, code);
    } else if (pending.doctor.totpEnabled && pending.doctor.totpSecretEncrypted) {
      const secret = decryptMfaSecret(pending.doctor.totpSecretEncrypted);
      verified = await verifyAndConsumeTotpCode(pending.doctor.id, secret, code);
    }

    if (!verified) {
      await recordAuditLog({
        actorUid: pending.doctor.firebaseUid || pending.doctor.id,
        eventType: "MFA_TOTP_DENIED",
        outcome: "DENIED",
        metadata: { mode },
        ipAddress: ip,
      });
      return NextResponse.json(
        {
          error:
            mode === "recovery"
              ? "Invalid or already used recovery code."
              : "Invalid 6-digit authenticator code.",
        },
        { status: 403 }
      );
    }

    const consumed = await consumeMfaLoginChallenge(pending.challenge.id);
    if (!consumed) {
      return NextResponse.json(
        { error: "MFA challenge was already used. Please sign in again." },
        { status: 401 }
      );
    }

    await db.doctor.update({
      where: { id: pending.doctor.id },
      data: { mfaLastVerifiedAt: new Date() },
    });

    await createSession(pending.doctor.id, { mfaVerified: true });

    await recordAuditLog({
      actorUid: pending.doctor.firebaseUid || pending.doctor.id,
      targetUid: pending.doctor.firebaseUid || pending.doctor.id,
      eventType: mode === "recovery" ? "MFA_RECOVERY_LOGIN_SUCCESS" : "MFA_TOTP_LOGIN_SUCCESS",
      outcome: "SUCCESS",
      ipAddress: ip,
    });

    return NextResponse.json({
      success: true,
      role: pending.doctor.role,
      isSuperAdmin: pending.doctor.role === "SUPER_ADMIN",
      redirectTo: pending.doctor.role === "SUPER_ADMIN" ? "/admin" : "/dashboard",
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "MFA verification failed." },
      { status: 500 }
    );
  }
}
