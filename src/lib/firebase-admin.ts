import { initializeApp, getApps, getApp, cert, type App, type ServiceAccount } from "firebase-admin/app";
import { getAuth, type Auth, type DecodedIdToken } from "firebase-admin/auth";
import { getFirestore, type Firestore, FieldValue } from "firebase-admin/firestore";

export interface VerifiedFirebaseIdentity {
  uid: string;
  email: string;
  emailVerified: boolean;
  name?: string;
  picture?: string;
  signInProvider?: string;
  googleEmail?: string;
  authTime: number;
  claims: Record<string, any>;
}

export interface FirebaseCustomClaims {
  role: "SUPER_ADMIN" | "ADMIN" | "DOCTOR";
  accountStatus: "pending_approval" | "active" | "rejected" | "suspended";
  tenantId: string;
}

// Test harness injection (strictly inert outside explicit automated test runner)
export interface FirebaseAdminTestVerifier {
  verifyIdToken: (idToken: string, checkRevoked?: boolean) => Promise<VerifiedFirebaseIdentity>;
  setCustomUserClaims?: (uid: string, claims: FirebaseCustomClaims) => Promise<void>;
  revokeRefreshTokens?: (uid: string) => Promise<void>;
  firestore?: Firestore;
}

let testVerifierOverride: FirebaseAdminTestVerifier | null = null;

export function __setFirebaseAdminTestVerifier(verifier: FirebaseAdminTestVerifier | null) {
  if (process.env.NODE_ENV !== "test" && process.env.HOMEORX_TEST_HARNESS !== "1") {
    throw new Error("SECURITY VIOLATION: Test verifier injection is strictly forbidden outside test runner.");
  }
  testVerifierOverride = verifier;
}

function getServiceAccountConfig(): ServiceAccount | null {
  const rawJson = (process.env.FIREBASE_SERVICE_ACCOUNT_KEY || "").trim();
  if (rawJson) {
    try {
      const parsed = rawJson.startsWith("{")
        ? JSON.parse(rawJson)
        : JSON.parse(Buffer.from(rawJson, "base64").toString("utf8"));
      if (parsed.project_id && parsed.client_email && parsed.private_key) {
        return {
          projectId: parsed.project_id,
          clientEmail: parsed.client_email,
          privateKey: String(parsed.private_key).replace(/\\n/g, "\n"),
        };
      }
    } catch (err) {
      console.error("[FirebaseAdmin] Failed to parse FIREBASE_SERVICE_ACCOUNT_KEY:", err);
    }
  }

  const projectId = (process.env.FIREBASE_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "").trim();
  const clientEmail = (process.env.FIREBASE_CLIENT_EMAIL || "").trim();
  const privateKey = (process.env.FIREBASE_PRIVATE_KEY || "").replace(/\\n/g, "\n").trim();

  if (projectId && clientEmail && privateKey) {
    return { projectId, clientEmail, privateKey };
  }

  return null;
}

export function isFirebaseAdminConfigured(): boolean {
  return Boolean(getServiceAccountConfig());
}

export function getFirebaseProjectId(): string {
  const sa = getServiceAccountConfig();
  return (
    sa?.projectId ||
    (process.env.FIREBASE_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "").trim()
  );
}

let adminAppSingleton: App | null = null;

function getOrInitAdminApp(): App {
  if (adminAppSingleton) return adminAppSingleton;

  const existing = getApps().find((a) => a.name === "homeorx-admin");
  if (existing) {
    adminAppSingleton = existing;
    return existing;
  }

  const serviceAccount = getServiceAccountConfig();
  const projectId = getFirebaseProjectId();

  if (serviceAccount) {
    adminAppSingleton = initializeApp(
      {
        credential: cert(serviceAccount),
        projectId: serviceAccount.projectId,
      },
      "homeorx-admin"
    );
    return adminAppSingleton;
  }

  if (projectId) {
    // Public-key ID token verification only (privileged Admin claims/Firestore writes require Service Account)
    adminAppSingleton = initializeApp({ projectId }, "homeorx-admin");
    return adminAppSingleton;
  }

  throw new Error("FIREBASE_ADMIN_UNCONFIGURED: Firebase project ID or service account credentials missing.");
}

export function getAdminAuth(): Auth {
  return getAuth(getOrInitAdminApp());
}

export function getAdminFirestore(): Firestore | null {
  if (
    testVerifierOverride?.firestore &&
    (process.env.NODE_ENV === "test" || process.env.HOMEORX_TEST_HARNESS === "1")
  ) {
    return testVerifierOverride.firestore;
  }
  if (!isFirebaseAdminConfigured()) return null;
  return getFirestore(getOrInitAdminApp());
}

function mapDecodedToken(decoded: DecodedIdToken): VerifiedFirebaseIdentity {
  const email = (decoded.email || "").trim().toLowerCase();
  const identities = decoded.firebase?.identities || {};
  const googleEmails = Array.isArray(identities["google.com"]) ? identities["google.com"] : [];
  const signInProvider = decoded.firebase?.sign_in_provider;

  return {
    uid: decoded.uid,
    email,
    emailVerified: Boolean(decoded.email_verified),
    name: typeof decoded.name === "string" ? decoded.name : undefined,
    picture: typeof decoded.picture === "string" ? decoded.picture : undefined,
    signInProvider,
    googleEmail:
      signInProvider === "google.com"
        ? email
        : googleEmails.length > 0 && email
        ? email
        : undefined,
    authTime: (decoded.auth_time || 0) * 1000,
    claims: {
      role: decoded.role,
      accountStatus: decoded.accountStatus,
      tenantId: decoded.tenantId,
    },
  };
}

/**
 * Cryptographically verifies a Firebase ID token on the server.
 * When Service Account credentials are configured, checkRevoked=true also enforces refresh-token revocation.
 */
export async function verifyFirebaseIdToken(
  idToken: string,
  checkRevoked = true
): Promise<VerifiedFirebaseIdentity> {
  if (!idToken || typeof idToken !== "string" || idToken.length < 20) {
    throw new Error("INVALID_ID_TOKEN: Missing or malformed Firebase ID token.");
  }

  if (testVerifierOverride && (process.env.NODE_ENV === "test" || process.env.HOMEORX_TEST_HARNESS === "1")) {
    return testVerifierOverride.verifyIdToken(idToken, checkRevoked);
  }

  const adminAuth = getAdminAuth();
  const canCheckRevoked = isFirebaseAdminConfigured() && checkRevoked;
  const decoded = await adminAuth.verifyIdToken(idToken, canCheckRevoked);

  if (!decoded.uid || !decoded.email) {
    throw new Error("INVALID_ID_TOKEN: Token missing required uid or email claim.");
  }

  return mapDecodedToken(decoded);
}

/**
 * Assigns authoritative RBAC Custom Claims via Firebase Admin SDK.
 */
export async function setDoctorCustomClaims(
  uid: string,
  claims: FirebaseCustomClaims
): Promise<{ synced: boolean }> {
  if (testVerifierOverride?.setCustomUserClaims && (process.env.NODE_ENV === "test" || process.env.HOMEORX_TEST_HARNESS === "1")) {
    await testVerifierOverride.setCustomUserClaims(uid, claims);
    return { synced: true };
  }

  if (!isFirebaseAdminConfigured()) {
    return { synced: false };
  }

  const adminAuth = getAdminAuth();
  await adminAuth.setCustomUserClaims(uid, {
    role: claims.role,
    accountStatus: claims.accountStatus,
    tenantId: claims.tenantId,
  });
  return { synced: true };
}

/**
 * Revokes all active Firebase refresh tokens and optionally toggles account disabled status.
 */
export async function revokeDoctorFirebaseAccess(
  uid: string,
  disabled?: boolean
): Promise<{ synced: boolean }> {
  if (testVerifierOverride?.revokeRefreshTokens && (process.env.NODE_ENV === "test" || process.env.HOMEORX_TEST_HARNESS === "1")) {
    await testVerifierOverride.revokeRefreshTokens(uid);
    return { synced: true };
  }

  if (!isFirebaseAdminConfigured()) {
    return { synced: false };
  }

  const adminAuth = getAdminAuth();
  await adminAuth.revokeRefreshTokens(uid);
  if (typeof disabled === "boolean") {
    await adminAuth.updateUser(uid, { disabled });
  }
  return { synced: true };
}

/**
 * Syncs authoritative registration & lifecycle records to Firestore (when Admin SDK service account is configured).
 */
export async function syncDoctorLifecycleToFirestore(params: {
  uid: string;
  email: string;
  displayName: string;
  role: "SUPER_ADMIN" | "ADMIN" | "DOCTOR";
  accountStatus: "pending_approval" | "active" | "rejected" | "suspended";
  status: "PENDING" | "APPROVED" | "REJECTED" | "SUSPENDED";
  emailVerified: boolean;
  tenantId: string;
  clinicName: string;
  clinicAddress?: string | null;
  country?: string | null;
  phone?: string | null;
  qualifications?: string | null;
  registrationNumber?: string | null;
  googleEmail?: string | null;
  requestId?: string;
  reviewedBy?: string | null;
  rejectionReason?: string | null;
}): Promise<{ synced: boolean }> {
  const firestore = getAdminFirestore();
  if (!firestore) return { synced: false };

  const now = FieldValue.serverTimestamp();
  await firestore.runTransaction(async (tx) => {
    const userRef = firestore.collection("users").doc(params.uid);
    const profileRef = firestore.collection("doctorProfiles").doc(params.uid);
    const tenantRef = firestore.collection("tenants").doc(params.tenantId);
    const reqRef = params.requestId
      ? firestore.collection("registrationRequests").doc(params.requestId)
      : null;

    // Firestore transactions require all reads before any writes
    const reqSnap = reqRef ? await tx.get(reqRef) : null;

    tx.set(
      userRef,
      {
        uid: params.uid,
        email: params.email,
        displayName: params.displayName,
        role: params.role,
        accountStatus: params.accountStatus,
        emailVerified: params.emailVerified,
        tenantId: params.tenantId,
        updatedAt: now,
      },
      { merge: true }
    );

    tx.set(
      profileRef,
      {
        uid: params.uid,
        fullName: params.displayName,
        phone: params.phone || null,
        qualifications: params.qualifications || null,
        registrationNumber: params.registrationNumber || null,
        clinicName: params.clinicName,
        clinicAddress: params.clinicAddress || null,
        country: params.country || null,
        googleEmail: params.googleEmail || null,
        tenantId: params.tenantId,
        updatedAt: now,
      },
      { merge: true }
    );

    tx.set(
      tenantRef,
      {
        tenantId: params.tenantId,
        clinicName: params.clinicName,
        ownerUid: params.uid,
        status: params.accountStatus,
        country: params.country || null,
        updatedAt: now,
      },
      { merge: true }
    );

    if (reqRef) {
      const reqPayload: Record<string, any> = {
        requestId: params.requestId,
        uid: params.uid,
        status: params.status,
        reviewedBy: params.reviewedBy || null,
        reviewedAt: params.reviewedBy ? now : null,
        rejectionReason: params.rejectionReason || null,
        updatedAt: now,
      };
      if (!reqSnap?.exists || !reqSnap.data()?.submittedAt) {
        reqPayload.submittedAt = now;
      }
      tx.set(reqRef, reqPayload, { merge: true });
    }
  });

  return { synced: true };
}

/**
 * Atomically executes first-time Super Admin bootstrap lock in Firestore.
 * Rejects concurrent or repeat bootstrap attempts (with optional same-UID reconciliation for first-login sync).
 */
export async function executeAtomicFirestoreBootstrap(
  params: {
    uid: string;
    email: string;
    displayName: string;
    tenantId: string;
    clinicName?: string;
  },
  options?: { allowSameUidReconcile?: boolean }
): Promise<{ synced: boolean }> {
  const firestore = getAdminFirestore();
  if (!firestore) return { synced: false };

  const allowReconcile = Boolean(options?.allowSameUidReconcile);

  await firestore.runTransaction(async (tx) => {
    const bootstrapRef = firestore.collection("systemConfig").doc("bootstrap");
    const userRef = firestore.collection("users").doc(params.uid);
    const tenantRef = firestore.collection("tenants").doc(params.tenantId);

    const [bootstrapSnap, existingSuperAdmins, userSnap, tenantSnap] = await Promise.all([
      tx.get(bootstrapRef),
      tx.get(firestore.collection("users").where("role", "==", "SUPER_ADMIN").limit(2)),
      tx.get(userRef),
      tx.get(tenantRef),
    ]);

    if (bootstrapSnap.exists && bootstrapSnap.data()?.initialized === true) {
      const boundUid = bootstrapSnap.data()?.superAdminUid;
      if (!allowReconcile || boundUid !== params.uid) {
        throw new Error("BOOTSTRAP_ALREADY_INITIALIZED");
      }
    }

    if (!existingSuperAdmins.empty) {
      const hasOtherSuperAdmin = existingSuperAdmins.docs.some((d) => d.id !== params.uid);
      if (!allowReconcile || hasOtherSuperAdmin) {
        throw new Error("BOOTSTRAP_ALREADY_INITIALIZED");
      }
    }

    const now = FieldValue.serverTimestamp();
    const bootstrapData: Record<string, any> = {
      initialized: true,
      superAdminUid: params.uid,
      updatedAt: now,
    };
    if (!bootstrapSnap.exists || !bootstrapSnap.data()?.initializedAt) {
      bootstrapData.initializedAt = now;
    }
    tx.set(bootstrapRef, bootstrapData, { merge: true });

    const userData: Record<string, any> = {
      uid: params.uid,
      email: params.email,
      displayName: params.displayName,
      role: "SUPER_ADMIN",
      accountStatus: "active",
      emailVerified: true,
      tenantId: params.tenantId,
      updatedAt: now,
    };
    if (!userSnap.exists || !userSnap.data()?.createdAt) {
      userData.createdAt = now;
    }
    tx.set(userRef, userData, { merge: true });

    const tenantData: Record<string, any> = {
      tenantId: params.tenantId,
      clinicName: params.clinicName || "HomeoRx Central Administration",
      ownerUid: params.uid,
      status: "active",
      updatedAt: now,
    };
    if (!tenantSnap.exists || !tenantSnap.data()?.createdAt) {
      tenantData.createdAt = now;
    }
    tx.set(tenantRef, tenantData, { merge: true });
  });

  return { synced: true };
}

export async function isFirestoreBootstrapInitialized(): Promise<boolean | null> {
  const firestore = getAdminFirestore();
  if (!firestore) return null;
  const doc = await firestore.collection("systemConfig").doc("bootstrap").get();
  if (doc.exists && doc.data()?.initialized === true) {
    return true;
  }
  const existing = await firestore.collection("users").where("role", "==", "SUPER_ADMIN").limit(1).get();
  return !existing.empty;
}

export async function writeFirestoreAuditLog(entry: {
  id: string;
  actorUid: string;
  targetUid?: string | null;
  eventType: string;
  outcome: string;
  metadata?: Record<string, any>;
}): Promise<void> {
  const firestore = getAdminFirestore();
  if (!firestore) return;
  const now = FieldValue.serverTimestamp();
  await firestore.collection("auditLogs").doc(entry.id).set({
    eventId: entry.id,
    actorUid: entry.actorUid,
    targetUid: entry.targetUid || null,
    eventType: entry.eventType,
    outcome: entry.outcome,
    metadata: entry.metadata || {},
    createdAt: now,
    timestamp: now,
  });
}
