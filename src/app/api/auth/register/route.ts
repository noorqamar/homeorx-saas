import { NextRequest, NextResponse } from "next/server";
import { registerDoctorFromFirebase } from "@/lib/auth-service";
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
  const rate = checkEndpointRateLimit(`register:${ip}`, 8, 15 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many registration attempts. Please try again later." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSec) } }
    );
  }

  try {
    const body = await request.json();
    const result = await registerDoctorFromFirebase(body, ip);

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
      },
      { status: 201 }
    );
  } catch (err: any) {
    console.error("[API /auth/register] Error:", err?.message || err);
    return NextResponse.json(
      { error: "Registration service error. Please try again." },
      { status: 500 }
    );
  }
}
