import {
  db,
  ensureDbSchema,
  isDatabaseQuotaExceededError,
  withDbRetry,
} from "./db";
import { cookies } from "next/headers";
import { cache } from "react";
import crypto from "crypto";

export const SESSION_COOKIE_NAME = "homeorx_session_token";
const SESSION_EXPIRY_HOURS = 24;
const DEFAULT_SUPER_ADMIN_EMAIL = "ch.noorulqamar@gmail.com";

/**
 * Returns the single authoritative Super Admin email (normalized lowercase, trimmed).
 */
export function getAuthorizedSuperAdminEmail(): string {
  return (process.env.SUPER_ADMIN_EMAIL || DEFAULT_SUPER_ADMIN_EMAIL).trim().toLowerCase();
}

/**
 * Case-insensitive, whitespace-trimmed check against the configured Super Admin identity.
 */
export function isAuthorizedSuperAdminIdentity(email?: string | null): boolean {
  if (!email) return false;
  return email.trim().toLowerCase() === getAuthorizedSuperAdminEmail();
}
const KNOWN_PLACEHOLDER_SECRETS = new Set([
  "your-32-character-secret-key-placeholder",
  "homeorx-secret-key-production-2026-secure-auth-jwt",
  "changeme",
  "secret",
]);

function getSessionSecret(): string {
  const raw = (process.env.SESSION_SECRET || process.env.AUTH_SECRET || "").trim();
  if (!raw || raw.length < 32 || KNOWN_PLACEHOLDER_SECRETS.has(raw)) {
    throw new Error(
      "SECURITY CONFIGURATION ERROR: AUTH_SECRET or SESSION_SECRET must be set to a cryptographically strong secret (32+ characters)."
    );
  }
  return raw;
}

export interface SessionPayload {
  doctorId: string;
  tenantId: string;
  firebaseUid?: string;
  role: "SUPER_ADMIN" | "ADMIN" | "DOCTOR";
  email: string;
  name: string;
  tokenVersion: number;
  mfaVerified?: boolean;
  iat: number;
  exp: number;
}

/**
 * Secure password hashing using native scrypt with a 16-byte random salt.
 */
export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derivedKey = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derivedKey}`;
}

/**
 * Verifies a plain text password against the stored salt:hash string using timingSafeEqual.
 */
export function verifyPassword(password: string, storedHash: string): boolean {
  if (!storedHash || !storedHash.includes(":")) return false;
  const [salt, key] = storedHash.split(":");
  if (!salt || !key) return false;
  try {
    const keyBuffer = Buffer.from(key, "hex");
    const derivedBuffer = crypto.scryptSync(password, salt, 64);
    if (keyBuffer.length !== derivedBuffer.length) return false;
    return crypto.timingSafeEqual(keyBuffer, derivedBuffer);
  } catch {
    return false;
  }
}

/**
 * Cryptographically sign a session token using HMAC SHA-256
 */
export function signSessionToken(payload: SessionPayload): string {
  const secret = getSessionSecret();
  const data = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const signature = crypto
    .createHmac("sha256", secret)
    .update(data)
    .digest("base64url");
  return `${data}.${signature}`;
}

/**
 * Verify and decode an HMAC SHA-256 session token with constant-time signature validation.
 */
export function verifySessionToken(token: string): SessionPayload | null {
  if (!token || !token.includes(".")) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [data, signature] = parts;
  if (!data || !signature) return null;

  let secret: string;
  try {
    secret = getSessionSecret();
  } catch {
    return null;
  }

  const expectedSignature = crypto
    .createHmac("sha256", secret)
    .update(data)
    .digest("base64url");

  const sigBuffer = Buffer.from(signature, "utf8");
  const expectedBuffer = Buffer.from(expectedSignature, "utf8");
  if (
    sigBuffer.length !== expectedBuffer.length ||
    !crypto.timingSafeEqual(sigBuffer, expectedBuffer)
  ) {
    return null;
  }

  try {
    const payload: SessionPayload = JSON.parse(
      Buffer.from(data, "base64url").toString("utf8")
    );
    if (!payload.doctorId || !payload.tenantId || !payload.role || !payload.exp) {
      return null;
    }
    if (payload.exp < Date.now()) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

/**
 * Verifies authoritative DB doctor record against signed session payload.
 * Extracted as pure verifier for deterministic security unit testing and server validation.
 */
export async function resolveVerifiedDoctorFromToken(token: string) {
  const payload = verifySessionToken(token);
  if (!payload) return null;

  await ensureDbSchema();

  let doctor;
  try {
    doctor = await withDbRetry(() =>
      db.doctor.findUnique({
        where: { id: payload.doctorId },
        include: {
          tenant: true,
          _count: { select: { webAuthnCredentials: true } },
        },
      })
    );
  } catch (err) {
    if (isDatabaseQuotaExceededError(err)) {
      console.error("[HomeoRx Auth] Neon PostgreSQL quota exceeded (SQLSTATE 53000) during session verification.");
    }
    throw err;
  }

  // Authoritative lookup required; never hydrate missing DB records into privileged roles
  if (!doctor || !doctor.tenant) {
    return null;
  }

  // Strictly reject deactivated, unapproved, pending, rejected, or suspended doctors, or inactive tenants
  // Also enforce temporary loginDisabledUntil lock
  if (
    !doctor.active ||
    doctor.status !== "APPROVED" ||
    doctor.accountStatus !== "active" ||
    doctor.tenant.accountStatus !== "active" ||
    (doctor.loginDisabledUntil && doctor.loginDisabledUntil > new Date())
  ) {
    return null;
  }

  // Enforce Super Admin Identity Lock: only the configured Super Admin email may hold SUPER_ADMIN
  if (
    doctor.role === "SUPER_ADMIN" &&
    (!isAuthorizedSuperAdminIdentity(doctor.email) || doctor.tenantId !== "tenant-superadmin")
  ) {
    return null;
  }

  // Enforce authoritative role & tenant binding (prevents tampered/stale role tokens)
  if (doctor.role !== payload.role || doctor.tenantId !== payload.tenantId) {
    return null;
  }

  // Enforce token revocation via tokenVersion and revokedAt timestamp
  const currentVersion = doctor.tokenVersion ?? 1;
  if (payload.tokenVersion !== currentVersion) {
    return null;
  }

  if (doctor.revokedAt && payload.iat < doctor.revokedAt.getTime()) {
    return null;
  }

  // Enforce MFA session binding: once MFA (Passkey or TOTP) is enrolled,
  // pre-MFA or unverified session tokens are permanently rejected.
  const hasMfaEnrolled =
    Boolean(doctor.totpEnabled) || (doctor._count?.webAuthnCredentials ?? 0) > 0;
  if (hasMfaEnrolled && payload.mfaVerified !== true) {
    return null;
  }

  return {
    doctor,
    tenantId: doctor.tenantId,
    token,
    payload,
  };
}

/**
 * Creates a cryptographically signed HttpOnly session cookie for an APPROVED & ACTIVE practitioner.
 * Refuses to issue workspace cookies for PENDING, REJECTED, or SUSPENDED accounts.
 */
export async function createSession(
  doctorId: string,
  options?: { mfaVerified?: boolean }
) {
  await ensureDbSchema();

  let doctor;
  try {
    doctor = await withDbRetry(() =>
      db.doctor.findUnique({
        where: { id: doctorId },
        include: {
          tenant: true,
          _count: { select: { webAuthnCredentials: true } },
        },
      })
    );
  } catch (err) {
    if (isDatabaseQuotaExceededError(err)) {
      console.error("[HomeoRx Auth] Neon PostgreSQL quota exceeded (SQLSTATE 53000) during session creation.");
    }
    throw err;
  }

  if (!doctor) {
    throw new Error("UNAUTHORIZED: Authoritative doctor record not found.");
  }

  if (
    !doctor.active ||
    doctor.status !== "APPROVED" ||
    doctor.accountStatus !== "active" ||
    doctor.tenant?.accountStatus !== "active"
  ) {
    throw new Error("FORBIDDEN: Only APPROVED and ACTIVE accounts with an active clinic can receive a workspace session.");
  }

  if (
    doctor.role === "SUPER_ADMIN" &&
    (!isAuthorizedSuperAdminIdentity(doctor.email) || doctor.tenantId !== "tenant-superadmin")
  ) {
    throw new Error("FORBIDDEN: Super Admin identity lock violation.");
  }

  const hasMfaEnrolled =
    Boolean(doctor.totpEnabled) || (doctor._count?.webAuthnCredentials ?? 0) > 0;
  if (hasMfaEnrolled && options?.mfaVerified !== true) {
    throw new Error("FORBIDDEN: MFA verification is required to establish a workspace session.");
  }

  const now = Date.now();
  const expiresAt = new Date(now + SESSION_EXPIRY_HOURS * 60 * 60 * 1000);

  const payload: SessionPayload = {
    doctorId: doctor.id,
    tenantId: doctor.tenantId,
    firebaseUid: doctor.firebaseUid || undefined,
    role: doctor.role as "SUPER_ADMIN" | "ADMIN" | "DOCTOR",
    email: doctor.email,
    name: doctor.name,
    tokenVersion: doctor.tokenVersion ?? 1,
    mfaVerified: Boolean(options?.mfaVerified),
    iat: now,
    exp: expiresAt.getTime(),
  };

  const token = signSessionToken(payload);

  try {
    const cookieStore = await cookies();
    cookieStore.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      expires: expiresAt,
      path: "/",
    });
  } catch (err) {
    if (process.env.NODE_ENV !== "test" || process.env.HOMEORX_TEST_HARNESS !== "1") {
      throw err;
    }
  }

  return {
    token,
    doctorId: doctor.id,
    tenantId: doctor.tenantId,
    role: doctor.role,
  };
}

let testSessionTokenOverride: string | null = null;

export function __setTestSessionToken(token: string | null) {
  if (process.env.NODE_ENV !== "test" || process.env.HOMEORX_TEST_HARNESS !== "1") {
    throw new Error("SECURITY VIOLATION: Test session override is forbidden outside test harness.");
  }
  testSessionTokenOverride = token;
}

const resolveVerifiedDoctorCached = cache(resolveVerifiedDoctorFromToken);

/**
 * Verifies current session from HttpOnly cookie across any serverless invocation.
 * Deduplicated per-request via React.cache() outside test harness.
 */
export async function getVerifiedSession() {
  let token: string | undefined;
  try {
    const cookieStore = await cookies();
    token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  } catch (err) {
    if (process.env.NODE_ENV === "test" && process.env.HOMEORX_TEST_HARNESS === "1") {
      token = testSessionTokenOverride || undefined;
    } else {
      throw err;
    }
  }
  if (!token) return null;
  if (process.env.NODE_ENV === "test" && process.env.HOMEORX_TEST_HARNESS === "1") {
    return resolveVerifiedDoctorFromToken(token);
  }
  return resolveVerifiedDoctorCached(token);
}

/**
 * Revokes current session cookie on logout.
 */
export async function destroySession() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
  return { success: true };
}

/**
 * Compares two secrets in constant time.
 */
export function constantTimeCompare(a: string, b: string): boolean {
  if (!a || !b) return false;
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}
