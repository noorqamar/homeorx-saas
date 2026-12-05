import { NextRequest, NextResponse } from "next/server";
import {
  bootstrapInitialSuperAdmin,
  getSuperAdminBootstrapStatus,
} from "@/lib/auth-service";
import {
  assertSameOriginRequest,
  checkEndpointRateLimit,
  getClientIp,
} from "@/lib/rbac";

export async function GET() {
  try {
    const status = await getSuperAdminBootstrapStatus();
    return NextResponse.json(status, { status: 200 });
  } catch {
    return NextResponse.json(
      { initialized: true, error: "Unable to read bootstrap status." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  if (!assertSameOriginRequest(request)) {
    return NextResponse.json(
      { error: "Forbidden: Invalid request origin." },
      { status: 403 }
    );
  }

  const ip = getClientIp(request);
  const rate = checkEndpointRateLimit(`bootstrap:${ip}`, 5, 15 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many bootstrap attempts. Temporarily locked." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSec) } }
    );
  }

  try {
    const body = await request.json();
    const result = await bootstrapInitialSuperAdmin(
      {
        idToken: body?.idToken || "",
        bootstrapSecret: body?.bootstrapSecret || "",
        fullName: body?.fullName,
      },
      ip
    );

    if (!result.ok) {
      return NextResponse.json(
        { code: result.code, error: result.error },
        { status: result.status }
      );
    }

    return NextResponse.json(
      {
        success: true,
        code: result.code,
        message: result.message,
        redirectTo: result.redirectTo,
      },
      { status: 201 }
    );
  } catch (err: any) {
    console.error("[API /auth/bootstrap-super-admin] Error:", err?.message || err);
    return NextResponse.json(
      { error: "Bootstrap initialization error." },
      { status: 500 }
    );
  }
}
