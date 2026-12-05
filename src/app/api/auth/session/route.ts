import { NextRequest, NextResponse } from "next/server";
import { authenticateWithFirebaseToken } from "@/lib/auth-service";
import {
  assertSameOriginRequest,
  checkEndpointRateLimit,
  getClientIp,
} from "@/lib/rbac";

export async function POST(request: NextRequest) {
  if (!assertSameOriginRequest(request)) {
    return NextResponse.json(
      { error: "Forbidden: Invalid request origin." },
      { status: 403 }
    );
  }

  const ip = getClientIp(request);
  const rate = checkEndpointRateLimit(`session:${ip}`, 15, 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many login attempts. Please wait before trying again." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSec) } }
    );
  }

  try {
    const body = await request.json();
    const idToken = typeof body?.idToken === "string" ? body.idToken.trim() : "";

    if (!idToken) {
      return NextResponse.json(
        { code: "MISSING_TOKEN", error: "Firebase ID token is required." },
        { status: 400 }
      );
    }

    const result = await authenticateWithFirebaseToken(idToken, ip);
    if (!result.ok) {
      return NextResponse.json(
        {
          code: result.code,
          error: result.error,
          rejectionReason: result.rejectionReason,
        },
        { status: result.status }
      );
    }

    if (result.mfaRequired) {
      return NextResponse.json(
        {
          success: true,
          mfaRequired: true,
          mfaMethods: result.mfaMethods,
          role: result.role,
          isSuperAdmin: result.isSuperAdmin,
        },
        { status: 200 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        role: result.role,
        isSuperAdmin: result.isSuperAdmin,
        redirectTo: result.redirectTo,
      },
      { status: 200 }
    );
  } catch (err: any) {
    console.error("[API /auth/session] Error:", err?.message || err);
    return NextResponse.json(
      { error: "Authentication service error. Please try again." },
      { status: 500 }
    );
  }
}
