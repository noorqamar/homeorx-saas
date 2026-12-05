import { NextRequest, NextResponse } from "next/server";
import { isAuthorizedSuperAdminIdentity } from "@/lib/auth";
import { beginPasskeyRegistration, resolveWebAuthnRp } from "@/lib/mfa";
import { assertSameOriginRequest, checkEndpointRateLimit, getClientIp, requireApprovedDoctor } from "@/lib/rbac";

export async function POST(request: NextRequest) {
  if (!assertSameOriginRequest(request)) {
    return NextResponse.json({ error: "Forbidden: Invalid request origin." }, { status: 403 });
  }

  const ip = getClientIp(request);
  const rate = checkEndpointRateLimit(`mfa-reg-opt:${ip}`, 20, 15 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json({ error: "Too many passkey registration attempts." }, { status: 429 });
  }

  try {
    const session = await requireApprovedDoctor();
    if (session.role === "SUPER_ADMIN" && !isAuthorizedSuperAdminIdentity(session.doctor.email)) {
      return NextResponse.json({ error: "Forbidden: Super Admin identity lock." }, { status: 403 });
    }

    const rp = resolveWebAuthnRp(request);
    const options = await beginPasskeyRegistration(
      {
        id: session.doctor.id,
        email: session.doctor.email,
        name: session.doctor.name,
      },
      rp
    );

    return NextResponse.json(options, { status: 200 });
  } catch (err: any) {
    const status = String(err?.message || "").startsWith("UNAUTHORIZED") ? 401 : 403;
    return NextResponse.json({ error: err?.message || "Failed to generate passkey options." }, { status });
  }
}
