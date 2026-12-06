import { getVerifiedSession, isAuthorizedSuperAdminIdentity } from "./auth";
import { recordAuditLog } from "./audit";
import { headers } from "next/headers";
import type { NextRequest } from "next/server";

export type AppRole = "SUPER_ADMIN" | "ADMIN" | "DOCTOR";

export interface AuthorizedSession {
  doctor: any;
  tenantId: string;
  role: AppRole;
  actorUid: string;
}

/**
 * Enforces an authenticated, verified, active, and approved clinical session.
 * Never trusts client-submitted roles, IDs, or localStorage state.
 */
export async function requireApprovedDoctor(): Promise<AuthorizedSession> {
  const session = await getVerifiedSession();
  if (!session || !session.doctor) {
    throw new Error("UNAUTHORIZED: Valid authenticated session required.");
  }

  const doc = session.doctor;
  if (
    !doc.active ||
    doc.status !== "APPROVED" ||
    doc.accountStatus !== "active" ||
    doc.tenant?.accountStatus !== "active"
  ) {
    throw new Error("FORBIDDEN: Your account or clinic is not active.");
  }

  const role = doc.role as AppRole;
  if (role !== "SUPER_ADMIN" && role !== "ADMIN" && role !== "DOCTOR") {
    throw new Error("FORBIDDEN: Unrecognized role.");
  }

  return {
    doctor: doc,
    tenantId: doc.tenantId,
    role,
    actorUid: doc.firebaseUid || doc.id,
  };
}

/**
 * Enforces strict Super Admin role verified authoritatively on the server.
 */
export async function requireSuperAdmin(): Promise<AuthorizedSession> {
  const session = await requireApprovedDoctor();
  if (
    session.role !== "SUPER_ADMIN" ||
    !isAuthorizedSuperAdminIdentity(session.doctor.email) ||
    session.tenantId !== "tenant-superadmin"
  ) {
    await recordAuditLog({
      actorUid: session.actorUid,
      eventType: "UNAUTHORIZED_ACCESS_ATTEMPT",
      outcome: "DENIED",
      metadata: {
        requiredRole: "SUPER_ADMIN",
        actualRole: session.role,
        email: session.doctor.email,
      },
    });
    throw new Error("FORBIDDEN: Super Admin authorization required.");
  }
  return session;
}

/**
 * Enforces strict tenant isolation for clinical data access.
 * Super Admin administrative privileges never grant cross-tenant clinical access.
 */
export function assertTenantAccess(session: AuthorizedSession, targetTenantId: string) {
  if (!targetTenantId || session.tenantId !== targetTenantId) {
    throw new Error("FORBIDDEN: Cross-tenant clinical data access denied.");
  }
}

function checkAllowedOriginHeaders(
  origin: string | null,
  referer: string | null,
  host: string | null
): boolean {
  const allowedHosts = new Set<string>();

  if (host) allowedHosts.add(host.toLowerCase());

  const configuredUrl = process.env.NEXT_PUBLIC_APP_URL;
  if (configuredUrl) {
    try {
      allowedHosts.add(new URL(configuredUrl).host.toLowerCase());
    } catch {
      // Ignore malformed env url
    }
  }

  // Always allow canonical production domains configured for HomeoRX
  allowedHosts.add("clinic.noorulqamar.com");
  allowedHosts.add("dr.noorulqamar.com");
  allowedHosts.add("homeorx.vercel.app");

  if (origin) {
    try {
      const originHost = new URL(origin).host.toLowerCase();
      return allowedHosts.has(originHost);
    } catch {
      return false;
    }
  }

  if (referer) {
    try {
      const refHost = new URL(referer).host.toLowerCase();
      return allowedHosts.has(refHost);
    } catch {
      return false;
    }
  }

  // Reject state-changing browser calls with neither Origin nor Referer in production
  return process.env.NODE_ENV !== "production";
}

/**
 * Validates Origin/Referer against Host/APP_URL to prevent CSRF attacks on state-changing routes.
 */
export function assertSameOriginRequest(request: NextRequest): boolean {
  return checkAllowedOriginHeaders(
    request.headers.get("origin"),
    request.headers.get("referer"),
    request.headers.get("host")
  );
}

/**
 * Validates Origin/Referer from Next.js Server Action request headers.
 */
export async function assertSameOriginFromHeaders(): Promise<boolean> {
  try {
    const hdrs = await headers();
    return checkAllowedOriginHeaders(
      hdrs.get("origin"),
      hdrs.get("referer"),
      hdrs.get("host")
    );
  } catch {
    // Allow direct server-action invocations inside the isolated test harness
    return (
      process.env.NODE_ENV === "test" &&
      process.env.HOMEORX_TEST_HARNESS === "1"
    );
  }
}

// Endpoint-scoped in-memory sliding window rate limiter
const endpointLimiterMap = new Map<string, { count: number; resetAt: number }>();

export function checkEndpointRateLimit(
  bucketKey: string,
  maxRequests: number,
  windowMs: number
): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const rec = endpointLimiterMap.get(bucketKey);

  if (!rec || now > rec.resetAt) {
    endpointLimiterMap.set(bucketKey, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterSec: 0 };
  }

  rec.count += 1;
  if (rec.count > maxRequests) {
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((rec.resetAt - now) / 1000)),
    };
  }

  return { allowed: true, retryAfterSec: 0 };
}

export function getClientIp(request: NextRequest): string {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown"
  );
}
