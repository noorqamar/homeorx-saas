import crypto from "crypto";
import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import {
  generateRegistrationOptions,
  verifyRegistrationResponse,
  generateAuthenticationOptions,
  verifyAuthenticationResponse,
  type RegistrationResponseJSON,
  type AuthenticationResponseJSON,
  type AuthenticatorTransport,
} from "@simplewebauthn/server";
import { db } from "./db";
import { hashPassword, verifyPassword, isAuthorizedSuperAdminIdentity } from "./auth";

export const MFA_PENDING_COOKIE_NAME = "homeorx_mfa_pending";
const MFA_CHALLENGE_TTL_MS = 5 * 60 * 1000;
const BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

function getMfaSigningKey(): Buffer {
  const raw = (process.env.SESSION_SECRET || process.env.AUTH_SECRET || "").trim();
  if (!raw || raw.length < 32) {
    throw new Error("SECURITY CONFIGURATION ERROR: AUTH_SECRET or SESSION_SECRET must be configured.");
  }
  return crypto.createHash("sha256").update(`homeorx-mfa-v1:${raw}`).digest();
}

export function encryptMfaSecret(plaintext: string): string {
  const key = getMfaSigningKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString("base64url")}.${tag.toString("base64url")}.${encrypted.toString("base64url")}`;
}

export function decryptMfaSecret(encoded: string): string {
  const parts = encoded.split(".");
  if (parts.length !== 3) throw new Error("Invalid encrypted MFA secret.");
  const [ivB64, tagB64, dataB64] = parts;
  const key = getMfaSigningKey();
  const decipher = crypto.createDecipheriv(
    "aes-256-gcm",
    key,
    Buffer.from(ivB64, "base64url")
  );
  decipher.setAuthTag(Buffer.from(tagB64, "base64url"));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(dataB64, "base64url")),
    decipher.final(),
  ]);
  return decrypted.toString("utf8");
}

function base32Encode(buf: Buffer): string {
  let bits = 0;
  let value = 0;
  let out = "";
  for (const byte of buf) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      out += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) {
    out += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }
  return out;
}

function base32Decode(input: string): Buffer {
  const clean = input.toUpperCase().replace(/=+$/, "").replace(/\s+/g, "");
  let bits = 0;
  let value = 0;
  const out: number[] = [];
  for (const ch of clean) {
    const idx = BASE32_ALPHABET.indexOf(ch);
    if (idx === -1) throw new Error("Invalid Base32 character in TOTP secret.");
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Buffer.from(out);
}

export function generateTotpSecret(): string {
  return base32Encode(crypto.randomBytes(20));
}

export function buildTotpOtpAuthUri(email: string, secret: string): string {
  const issuer = "HomeoRX";
  const label = encodeURIComponent(`${issuer}:${email}`);
  return `otpauth://totp/${label}?secret=${secret}&issuer=${encodeURIComponent(issuer)}&algorithm=SHA1&digits=6&period=30`;
}

/**
 * Creates a fresh pending TOTP enrollment challenge while invalidating any prior
 * unconsumed totp_setup challenges for the same doctor.
 * Never stores the plaintext secret or provisioning URI in the database.
 */
export async function createPendingTotpEnrollment(doctor: {
  id: string;
  email: string;
}) {
  const secret = generateTotpSecret();
  const otpauthUri = buildTotpOtpAuthUri(doctor.email, secret);
  const encryptedSecret = encryptMfaSecret(secret);
  const now = new Date();

  await db.$transaction(async (tx) => {
    await tx.authChallenge.updateMany({
      where: {
        doctorId: doctor.id,
        purpose: "totp_setup",
        consumedAt: null,
      },
      data: { consumedAt: now },
    });

    await tx.authChallenge.create({
      data: {
        doctorId: doctor.id,
        purpose: "totp_setup",
        challenge: encryptedSecret,
        expiresAt: new Date(now.getTime() + 10 * 60 * 1000),
      },
    });
  });

  return { secret, otpauthUri };
}

export function generateTotpCode(secret: string, timeMs = Date.now()): string {
  const key = base32Decode(secret);
  const counter = Math.floor(timeMs / 1000 / 30);
  const buf = Buffer.alloc(8);
  buf.writeBigUInt64BE(BigInt(counter), 0);
  const hmac = crypto.createHmac("sha1", key).update(buf).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const code =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);
  return String(code % 1_000_000).padStart(6, "0");
}

export function verifyTotpCode(secret: string, inputCode: string, timeMs = Date.now()): boolean {
  const clean = inputCode.replace(/\s+/g, "");
  if (!/^\d{6}$/.test(clean)) return false;

  const inputBuf = Buffer.from(clean, "utf8");
  for (const stepOffset of [-1, 0, 1]) {
    const candidate = generateTotpCode(secret, timeMs + stepOffset * 30_000);
    const candBuf = Buffer.from(candidate, "utf8");
    if (crypto.timingSafeEqual(inputBuf, candBuf)) {
      return true;
    }
  }
  return false;
}

/**
 * Verifies a 6-digit TOTP code and blocks replay of the exact same 30-second
 * time step for the given doctor using an atomic AuthChallenge record.
 */
export async function verifyAndConsumeTotpCode(
  doctorId: string,
  secret: string,
  inputCode: string,
  timeMs = Date.now()
): Promise<boolean> {
  const clean = inputCode.replace(/\s+/g, "");
  if (!/^\d{6}$/.test(clean)) return false;

  const inputBuf = Buffer.from(clean, "utf8");
  let matchedStep: number | null = null;
  const baseStep = Math.floor(timeMs / 1000 / 30);

  for (const stepOffset of [-1, 0, 1]) {
    const step = baseStep + stepOffset;
    const candidate = generateTotpCode(secret, step * 30_000);
    const candBuf = Buffer.from(candidate, "utf8");
    if (crypto.timingSafeEqual(inputBuf, candBuf)) {
      matchedStep = step;
      break;
    }
  }

  if (matchedStep === null) return false;

  const stepKey = String(matchedStep);
  const alreadyUsed = await db.authChallenge.findFirst({
    where: {
      doctorId,
      purpose: "totp_used_step",
      challenge: stepKey,
    },
  });
  if (alreadyUsed) {
    return false;
  }

  await db.authChallenge.create({
    data: {
      doctorId,
      purpose: "totp_used_step",
      challenge: stepKey,
      expiresAt: new Date(timeMs + 2 * 60 * 1000),
      consumedAt: new Date(),
    },
  });

  return true;
}

export function generateRecoveryCodes(count = 8): string[] {
  const codes: string[] = [];
  for (let i = 0; i < count; i++) {
    const raw = crypto.randomBytes(5).toString("hex").toUpperCase();
    codes.push(`${raw.slice(0, 5)}-${raw.slice(5, 10)}`);
  }
  return codes;
}

export function hashRecoveryCodes(codes: string[]): string[] {
  return codes.map((c) => hashPassword(c.trim().toUpperCase()));
}

export async function consumeRecoveryCode(doctorId: string, submittedCode: string): Promise<boolean> {
  const clean = submittedCode.trim().toUpperCase();
  if (!clean || clean.length < 8) return false;

  const doctor = await db.doctor.findUnique({
    where: { id: doctorId },
    select: { recoveryCodesHashed: true },
  });
  if (!doctor?.recoveryCodesHashed) return false;

  let hashes: string[] = [];
  try {
    hashes = JSON.parse(doctor.recoveryCodesHashed);
  } catch {
    return false;
  }

  const matchedIndex = hashes.findIndex((h) => verifyPassword(clean, h));
  if (matchedIndex === -1) return false;

  hashes.splice(matchedIndex, 1);
  await db.doctor.update({
    where: { id: doctorId },
    data: { recoveryCodesHashed: JSON.stringify(hashes) },
  });
  return true;
}

export interface MfaPendingPayload {
  doctorId: string;
  challengeId: string;
  role: string;
  email: string;
  exp: number;
}

export function signMfaPendingToken(payload: MfaPendingPayload): string {
  const key = getMfaSigningKey();
  const data = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto.createHmac("sha256", key).update(data).digest("base64url");
  return `${data}.${sig}`;
}

export function verifyMfaPendingToken(token: string): MfaPendingPayload | null {
  if (!token || !token.includes(".")) return null;
  const [data, sig] = token.split(".");
  if (!data || !sig) return null;
  const key = getMfaSigningKey();
  const expected = crypto.createHmac("sha256", key).update(data).digest("base64url");
  const a = Buffer.from(sig, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  try {
    const parsed: MfaPendingPayload = JSON.parse(Buffer.from(data, "base64url").toString("utf8"));
    if (!parsed.doctorId || !parsed.challengeId || !parsed.exp || parsed.exp < Date.now()) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function createMfaLoginChallenge(doctor: {
  id: string;
  role: string;
  email: string;
}) {
  const expiresAt = new Date(Date.now() + MFA_CHALLENGE_TTL_MS);
  const challenge = await db.authChallenge.create({
    data: {
      doctorId: doctor.id,
      purpose: "mfa_login",
      challenge: crypto.randomBytes(32).toString("base64url"),
      expiresAt,
    },
  });

  const token = signMfaPendingToken({
    doctorId: doctor.id,
    challengeId: challenge.id,
    role: doctor.role,
    email: doctor.email,
    exp: expiresAt.getTime(),
  });

  try {
    const cookieStore = await cookies();
    cookieStore.set(MFA_PENDING_COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      expires: expiresAt,
      path: "/",
    });
  } catch {
    // Allow unit test invocation outside Next.js request context
  }

  return { token, challengeId: challenge.id };
}

export async function resolveMfaPendingSession(overrideToken?: string) {
  let token = overrideToken;
  if (!token) {
    try {
      const cookieStore = await cookies();
      token = cookieStore.get(MFA_PENDING_COOKIE_NAME)?.value;
    } catch {
      token = undefined;
    }
  }
  if (!token) return null;

  const payload = verifyMfaPendingToken(token);
  if (!payload) return null;

  const challenge = await db.authChallenge.findUnique({
    where: { id: payload.challengeId },
    include: { doctor: { include: { tenant: true } } },
  });

  if (
    !challenge ||
    challenge.doctorId !== payload.doctorId ||
    challenge.purpose !== "mfa_login" ||
    challenge.consumedAt !== null ||
    challenge.expiresAt.getTime() < Date.now()
  ) {
    return null;
  }

  const doc = challenge.doctor;
  if (
    !doc ||
    !doc.active ||
    doc.status !== "APPROVED" ||
    doc.accountStatus !== "active" ||
    doc.tenant?.accountStatus !== "active"
  ) {
    return null;
  }

  if (doc.role === "SUPER_ADMIN" && !isAuthorizedSuperAdminIdentity(doc.email)) {
    return null;
  }

  return { challenge, doctor: doc };
}

export async function consumeMfaLoginChallenge(challengeId: string) {
  const claimed = await db.authChallenge.updateMany({
    where: { id: challengeId, consumedAt: null },
    data: { consumedAt: new Date() },
  });
  try {
    const cookieStore = await cookies();
    cookieStore.delete(MFA_PENDING_COOKIE_NAME);
  } catch {
    // Ignore outside request context
  }
  return claimed.count === 1;
}

export function resolveWebAuthnRp(request: NextRequest) {
  const allowedHosts = new Set<string>([
    "dr.noorulqamar.com",
    "clinic.noorulqamar.com",
    "homeorx.vercel.app",
  ]);
  if (process.env.NODE_ENV !== "production") {
    allowedHosts.add("localhost");
    allowedHosts.add("127.0.0.1");
  }
  if (process.env.NEXT_PUBLIC_APP_URL) {
    try {
      allowedHosts.add(new URL(process.env.NEXT_PUBLIC_APP_URL).hostname.toLowerCase());
    } catch {
      // ignore malformed env url
    }
  }

  const rawHost = (request.headers.get("host") || "").trim();
  const hostName = rawHost.split(":")[0].toLowerCase();
  const originHeader = request.headers.get("origin")?.trim() || "";

  let rpID = hostName;
  let expectedOrigin = "";

  if (originHeader) {
    try {
      const originUrl = new URL(originHeader);
      const originHost = originUrl.hostname.toLowerCase();
      if (!allowedHosts.has(originHost)) {
        throw new Error("FORBIDDEN: Untrusted WebAuthn origin.");
      }
      rpID = originHost;
      expectedOrigin = originUrl.origin;
    } catch (err: any) {
      if (String(err?.message || "").startsWith("FORBIDDEN")) throw err;
      throw new Error("FORBIDDEN: Malformed WebAuthn origin.");
    }
  } else {
    if (!allowedHosts.has(hostName)) {
      throw new Error("FORBIDDEN: Untrusted WebAuthn host.");
    }
    const proto =
      request.headers.get("x-forwarded-proto") ||
      (hostName === "localhost" || hostName === "127.0.0.1" ? "http" : "https");
    expectedOrigin = `${proto}://${rawHost}`;
  }

  return {
    rpName: "HomeoRx Clinical Suite",
    rpID,
    expectedOrigin,
  };
}

export async function beginPasskeyRegistration(
  doctor: { id: string; email: string; name: string },
  rp: { rpName: string; rpID: string }
) {
  const existing = await db.webAuthnCredential.findMany({
    where: { doctorId: doctor.id },
    select: { credentialId: true, transports: true },
  });

  const options = await generateRegistrationOptions({
    rpName: rp.rpName,
    rpID: rp.rpID,
    userName: doctor.email,
    userDisplayName: doctor.name,
    attestationType: "none",
    authenticatorSelection: {
      residentKey: "preferred",
      userVerification: "required",
    },
    excludeCredentials: existing.map((c) => ({
      id: c.credentialId,
      transports: c.transports ? (JSON.parse(c.transports) as AuthenticatorTransport[]) : undefined,
    })),
  });

  await db.authChallenge.create({
    data: {
      doctorId: doctor.id,
      purpose: "passkey_registration",
      challenge: options.challenge,
      expiresAt: new Date(Date.now() + MFA_CHALLENGE_TTL_MS),
    },
  });

  return options;
}

export async function finishPasskeyRegistration(
  doctorId: string,
  response: RegistrationResponseJSON,
  rp: { rpID: string; expectedOrigin: string },
  label?: string
) {
  const latest = await db.authChallenge.findFirst({
    where: {
      doctorId,
      purpose: "passkey_registration",
      consumedAt: null,
      expiresAt: { gt: new Date() },
    },
    orderBy: { createdAt: "desc" },
  });

  if (!latest) {
    throw new Error("Passkey registration challenge expired or not found.");
  }

  const verification = await verifyRegistrationResponse({
    response,
    expectedChallenge: latest.challenge,
    expectedOrigin: rp.expectedOrigin,
    expectedRPID: rp.rpID,
    requireUserVerification: true,
  });

  if (!verification.verified || !verification.registrationInfo) {
    throw new Error("Passkey registration verification failed.");
  }

  const claimed = await db.authChallenge.updateMany({
    where: { id: latest.id, consumedAt: null },
    data: { consumedAt: new Date() },
  });
  if (claimed.count !== 1) {
    throw new Error("Passkey registration challenge was already used.");
  }

  const { credential, credentialDeviceType, credentialBackedUp } = verification.registrationInfo;

  const saved = await db.webAuthnCredential.create({
    data: {
      doctorId,
      credentialId: credential.id,
      publicKey: Buffer.from(credential.publicKey),
      counter: BigInt(credential.counter),
      transports: response.response.transports
        ? JSON.stringify(response.response.transports)
        : null,
      deviceType: credentialDeviceType,
      backedUp: credentialBackedUp,
      label: label?.trim() || "Device Passkey",
    },
  });

  return saved;
}

export async function beginPasskeyAuthentication(
  doctorId: string,
  rp: { rpID: string }
) {
  const creds = await db.webAuthnCredential.findMany({
    where: { doctorId },
    select: { credentialId: true, transports: true },
  });

  if (creds.length === 0) {
    throw new Error("No Passkey is enrolled for this account.");
  }

  const options = await generateAuthenticationOptions({
    rpID: rp.rpID,
    userVerification: "required",
    allowCredentials: creds.map((c) => ({
      id: c.credentialId,
      transports: c.transports ? (JSON.parse(c.transports) as AuthenticatorTransport[]) : undefined,
    })),
  });

  await db.authChallenge.create({
    data: {
      doctorId,
      purpose: "passkey_auth",
      challenge: options.challenge,
      expiresAt: new Date(Date.now() + MFA_CHALLENGE_TTL_MS),
    },
  });

  return options;
}

export async function finishPasskeyAuthentication(
  doctorId: string,
  response: AuthenticationResponseJSON,
  rp: { rpID: string; expectedOrigin: string }
) {
  const latest = await db.authChallenge.findFirst({
    where: {
      doctorId,
      purpose: "passkey_auth",
      consumedAt: null,
      expiresAt: { gt: new Date() },
    },
    orderBy: { createdAt: "desc" },
  });

  if (!latest) {
    throw new Error("Passkey authentication challenge expired or not found.");
  }

  const cred = await db.webAuthnCredential.findUnique({
    where: { credentialId: response.id },
  });

  if (!cred || cred.doctorId !== doctorId) {
    throw new Error("Unrecognized Passkey credential for this account.");
  }

  const verification = await verifyAuthenticationResponse({
    response,
    expectedChallenge: latest.challenge,
    expectedOrigin: rp.expectedOrigin,
    expectedRPID: rp.rpID,
    requireUserVerification: true,
    credential: {
      id: cred.credentialId,
      publicKey: new Uint8Array(cred.publicKey),
      counter: Number(cred.counter),
      transports: cred.transports
        ? (JSON.parse(cred.transports) as AuthenticatorTransport[])
        : undefined,
    },
  });

  if (!verification.verified) {
    throw new Error("Passkey signature verification failed.");
  }

  const claimed = await db.authChallenge.updateMany({
    where: { id: latest.id, consumedAt: null },
    data: { consumedAt: new Date() },
  });
  if (claimed.count !== 1) {
    throw new Error("Passkey authentication challenge was already consumed.");
  }

  await db.webAuthnCredential.update({
    where: { id: cred.id },
    data: {
      counter: BigInt(verification.authenticationInfo.newCounter),
      lastUsedAt: new Date(),
    },
  });

  return verification;
}
