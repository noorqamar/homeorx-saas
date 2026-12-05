import { NextRequest, NextResponse } from "next/server";
import {
  beginPasskeyAuthentication,
  resolveMfaPendingSession,
  resolveWebAuthnRp,
} from "@/lib/mfa";
import { assertSameOriginRequest, checkEndpointRateLimit, getClientIp } from "@/lib/rbac";

export async function POST(request: NextRequest) {
  if (!assertSameOriginRequest(request)) {
    return NextResponse.json({ error: "Forbidden: Invalid request origin." }, { status: 403 });
  }

  const ip = getClientIp(request);
  const rate = checkEndpointRateLimit(`mfa-auth-opt:${ip}`, 20, 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json({ error: "Too many verification attempts." }, { status: 429 });
  }

  try {
    const pending = await resolveMfaPendingSession();
    if (!pending) {
      return NextResponse.json(
        { error: "MFA verification session expired. Please sign in with Google again." },
        { status: 401 }
      );
    }

    const rp = resolveWebAuthnRp(request);
    const options = await beginPasskeyAuthentication(pending.doctor.id, rp);
    return NextResponse.json(options, { status: 200 });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Unable to prepare passkey verification." },
      { status: 400 }
    );
  }
}
