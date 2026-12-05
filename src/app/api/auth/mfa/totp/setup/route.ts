import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { isAuthorizedSuperAdminIdentity } from "@/lib/auth";
import {
  buildTotpOtpAuthUri,
  encryptMfaSecret,
  generateTotpSecret,
} from "@/lib/mfa";
import { assertSameOriginRequest, requireApprovedDoctor } from "@/lib/rbac";

export async function POST(request: NextRequest) {
  if (!assertSameOriginRequest(request)) {
    return NextResponse.json({ error: "Forbidden: Invalid request origin." }, { status: 403 });
  }

  try {
    const session = await requireApprovedDoctor();
    if (session.role === "SUPER_ADMIN" && !isAuthorizedSuperAdminIdentity(session.doctor.email)) {
      return NextResponse.json({ error: "Forbidden: Super Admin identity lock." }, { status: 403 });
    }

    const secret = generateTotpSecret();
    const otpauthUri = buildTotpOtpAuthUri(session.doctor.email, secret);

    await db.authChallenge.create({
      data: {
        doctorId: session.doctor.id,
        purpose: "totp_setup",
        challenge: encryptMfaSecret(secret),
        expiresAt: new Date(Date.now() + 10 * 60 * 1000),
      },
    });

    return NextResponse.json({
      secret,
      otpauthUri,
    });
  } catch (err: any) {
    const status = String(err?.message || "").startsWith("UNAUTHORIZED") ? 401 : 403;
    return NextResponse.json({ error: err?.message || "Failed to initialize TOTP setup." }, { status });
  }
}
