import { NextRequest, NextResponse } from "next/server";
import QRCode from "qrcode";
import { isAuthorizedSuperAdminIdentity } from "@/lib/auth";
import { createPendingTotpEnrollment } from "@/lib/mfa";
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
  const rate = checkEndpointRateLimit(`totp-setup:${ip}`, 15, 15 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many authenticator setup attempts. Please wait a few minutes." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSec) } }
    );
  }

  try {
    const session = await requireApprovedDoctor();
    if (session.role === "SUPER_ADMIN" && !isAuthorizedSuperAdminIdentity(session.doctor.email)) {
      return NextResponse.json({ error: "Forbidden: Super Admin identity lock." }, { status: 403 });
    }

    const { secret, otpauthUri } = await createPendingTotpEnrollment({
      id: session.doctor.id,
      email: session.doctor.email,
    });

    // Generate QR code locally in-memory without any third-party API call
    const qrCodeDataUrl = await QRCode.toDataURL(otpauthUri, {
      width: 220,
      margin: 2,
      errorCorrectionLevel: "M",
      color: {
        dark: "#0f172a",
        light: "#ffffff",
      },
    });

    return NextResponse.json({
      secret,
      otpauthUri,
      qrCodeDataUrl,
    });
  } catch (err: any) {
    const status = String(err?.message || "").startsWith("UNAUTHORIZED") ? 401 : 403;
    return NextResponse.json(
      { error: status === 401 ? "Authentication required." : "Failed to initialize TOTP setup." },
      { status }
    );
  }
}
