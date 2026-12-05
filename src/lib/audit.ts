import { db, ensureDbSchema } from "@/lib/db";
import { writeFirestoreAuditLog } from "@/lib/firebase-admin";

export type AuditEventType =
  | "INITIAL_SUPER_ADMIN_CREATED"
  | "BOOTSTRAP_REJECTED"
  | "DOCTOR_REGISTRATION_SUBMITTED"
  | "DOCTOR_APPROVED"
  | "DOCTOR_REJECTED"
  | "DOCTOR_SUSPENDED"
  | "DOCTOR_REACTIVATED"
  | "DOCTOR_DELETED"
  | "ROLE_CHANGED"
  | "LOGIN_SUCCESS"
  | "LOGIN_DENIED"
  | "LOGOUT"
  | "GOOGLE_ACCOUNT_LINKED"
  | "SESSION_REVOKED"
  | "UNAUTHORIZED_ACCESS_ATTEMPT";

const SENSITIVE_KEYS = new Set([
  "password",
  "passwordhash",
  "token",
  "idtoken",
  "accesstoken",
  "refreshtoken",
  "secret",
  "bootstrapsecret",
  "privatekey",
  "apikey",
  "cookie",
]);

function sanitizeMetadata(input: any): Record<string, any> | undefined {
  if (!input || typeof input !== "object") return undefined;
  const clean: Record<string, any> = {};
  for (const [k, v] of Object.entries(input)) {
    if (SENSITIVE_KEYS.has(k.toLowerCase())) {
      clean[k] = "[REDACTED]";
    } else if (v && typeof v === "object" && !Array.isArray(v)) {
      clean[k] = sanitizeMetadata(v);
    } else {
      clean[k] = v;
    }
  }
  return clean;
}

/**
 * Records an immutable security audit event across SQLite and Firestore (when Admin SDK is active).
 * Never stores passwords, ID tokens, session tokens, or bootstrap secrets.
 */
export async function recordAuditLog(params: {
  actorUid: string;
  targetUid?: string | null;
  eventType: AuditEventType | string;
  outcome?: "SUCCESS" | "DENIED" | "FAILURE";
  metadata?: Record<string, any>;
  ipAddress?: string | null;
}) {
  try {
    await ensureDbSchema();
    const safeMetadata = sanitizeMetadata(params.metadata);
    const created = await db.auditLog.create({
      data: {
        actorUid: params.actorUid || "anonymous",
        targetUid: params.targetUid || null,
        eventType: params.eventType,
        outcome: params.outcome || "SUCCESS",
        metadata: safeMetadata ? JSON.stringify(safeMetadata) : null,
        ipAddress: params.ipAddress || null,
      },
    });

    await writeFirestoreAuditLog({
      id: created.id,
      actorUid: created.actorUid,
      targetUid: created.targetUid,
      eventType: created.eventType,
      outcome: created.outcome,
      metadata: safeMetadata,
    }).catch((err) => {
      console.warn("[AuditLog] Firestore mirror note:", err?.message || err);
    });

    return created;
  } catch (err) {
    console.error("[AuditLog] Failed to persist audit record:", err);
    return null;
  }
}
