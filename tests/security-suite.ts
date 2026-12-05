/**
 * HomeoRX Security & Authorization Verification Suite (20 Mandatory Security Scenarios)
 * Runs against an isolated ephemeral PostgreSQL server (PGlite wire protocol + Prisma Migrations).
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { startEphemeralPostgres } from "./helpers/pg-test-server";
import { createMockFirestore } from "./helpers/mock-firestore";

// Configure isolated test environment BEFORE importing application modules
(process.env as Record<string, string | undefined>).NODE_ENV = "test";
process.env.HOMEORX_TEST_HARNESS = "1";
process.env.AUTH_SECRET = "test-suite-cryptographic-auth-secret-key-at-least-64-characters-long";
process.env.SESSION_SECRET = process.env.AUTH_SECRET;
process.env.SUPER_ADMIN_BOOTSTRAP_SECRET = "bootstrap-one-time-test-secret-9988776655";
process.env.NEXT_PUBLIC_APP_URL = "https://clinic.noorulqamar.com";

interface MockIdentity {
  uid: string;
  email: string;
  emailVerified: boolean;
  name?: string;
  signInProvider?: string;
  googleEmail?: string;
}

const mockTokenMap = new Map<string, MockIdentity>();
const customClaimsRegistry = new Map<string, any>();
const revokedUids = new Set<string>();

async function main() {
  const pgServer = await startEphemeralPostgres();
  process.env.DATABASE_URL = pgServer.databaseUrl;
  process.env.DIRECT_URL = pgServer.databaseUrl;

  const { db } = await import("../src/lib/db");
  const {
    signSessionToken,
    verifySessionToken,
    resolveVerifiedDoctorFromToken,
    createSession,
    __setTestSessionToken,
  } = await import("../src/lib/auth");
  const {
    __setFirebaseAdminTestVerifier,
    writeFirestoreAuditLog,
    syncDoctorLifecycleToFirestore,
    executeAtomicFirestoreBootstrap,
  } = await import("../src/lib/firebase-admin");
  const {
    bootstrapInitialSuperAdmin,
    registerDoctorFromFirebase,
    authenticateWithFirebaseToken,
  } = await import("../src/lib/auth-service");
  const { assertSameOriginRequest, requireSuperAdmin } = await import("../src/lib/rbac");
  const { getTenantContext } = await import("../src/lib/tenant");
  const { getPatientById } = await import("../src/app/actions/patients");
  const { approveDoctorUpgrade } = await import("../src/app/actions/admin");
  const { middleware } = await import("../src/middleware");
  const { NextRequest } = await import("next/server");

  const mockFirestore = createMockFirestore();

  // Register deterministic test verifier for Firebase Admin SDK
  __setFirebaseAdminTestVerifier({
    verifyIdToken: async (idToken: string, checkRevoked = true) => {
      const identity = mockTokenMap.get(idToken);
      if (!identity) {
        throw new Error("auth/argument-error: Invalid test token");
      }
      if (checkRevoked && revokedUids.has(identity.uid)) {
        const err: any = new Error("auth/id-token-revoked: Token revoked");
        err.code = "auth/id-token-revoked";
        throw err;
      }
      return {
        ...identity,
        authTime: Date.now(),
        claims: customClaimsRegistry.get(identity.uid) || {},
      };
    },
    setCustomUserClaims: async (uid, claims) => {
      customClaimsRegistry.set(uid, claims);
    },
    revokeRefreshTokens: async (uid) => {
      revokedUids.add(uid);
    },
    firestore: mockFirestore,
  });

  // Token fixtures (24+ char realistic ID tokens)
  mockTokenMap.set("mock-id-token-super-unverified-0001", {
    uid: "uid-super-1",
    email: "super@noorulqamar.com",
    emailVerified: false,
    name: "Dr. Super Admin",
    signInProvider: "password",
  });
  mockTokenMap.set("mock-id-token-super-verified-0002", {
    uid: "uid-super-1",
    email: "super@noorulqamar.com",
    emailVerified: true,
    name: "Dr. Super Admin",
    signInProvider: "google.com",
    googleEmail: "super@noorulqamar.com",
  });
  mockTokenMap.set("mock-id-token-super-second-0003", {
    uid: "uid-super-2",
    email: "attacker@gmail.com",
    emailVerified: true,
    name: "Attacker",
    signInProvider: "google.com",
    googleEmail: "attacker@gmail.com",
  });
  mockTokenMap.set("mock-id-token-doc-pending-0004", {
    uid: "uid-doc-pending",
    email: "pending.doc@gmail.com",
    emailVerified: true,
    name: "Dr. Pending",
    signInProvider: "google.com",
    googleEmail: "pending.doc@gmail.com",
  });
  mockTokenMap.set("mock-id-token-doc-rejected-0005", {
    uid: "uid-doc-rejected",
    email: "rejected.doc@clinic.com",
    emailVerified: true,
    name: "Dr. Rejected",
    signInProvider: "password",
  });
  mockTokenMap.set("mock-id-token-doc-approved-google-0006", {
    uid: "uid-doc-a",
    email: "doctor.a@gmail.com",
    emailVerified: true,
    name: "Dr. Ayesha Khan",
    signInProvider: "google.com",
    googleEmail: "doctor.a@gmail.com",
  });
  mockTokenMap.set("mock-id-token-doc-approved-email-0007", {
    uid: "uid-doc-b",
    email: "doctor.b@clinic.com",
    emailVerified: true,
    name: "Dr. Bilal Ahmed",
    signInProvider: "password",
  });
  mockTokenMap.set("mock-id-token-doc-unverified-0008", {
    uid: "uid-doc-unverified",
    email: "unverified@clinic.com",
    emailVerified: false,
    name: "Dr. Unverified",
    signInProvider: "password",
  });
  mockTokenMap.set("mock-id-token-doc-dup-uid-0009", {
    uid: "uid-doc-a-imposter",
    email: "doctor.a@gmail.com",
    emailVerified: true,
    name: "Imposter",
    signInProvider: "password",
  });

  let passed = 0;
  const runTest = async (num: number, title: string, fn: () => Promise<void> | void) => {
    try {
      await fn();
      passed++;
      console.log(`✅ TEST ${num}: ${title}`);
    } catch (err: any) {
      console.error(`❌ TEST ${num} FAILED: ${title}`);
      console.error("   ->", err?.stack || err?.message || err);
      throw err;
    }
  };

  // TEST 1: Unauthenticated visitor cannot access the clinical workspace
  await runTest(1, "Unauthenticated visitor cannot access clinical workspace", async () => {
    const req = new NextRequest("https://clinic.noorulqamar.com/dashboard");
    const res = await middleware(req);
    assert.equal(res.status, 307);
    assert.ok(res.headers.get("location")?.includes("/login"));
    await assert.rejects(() => getTenantContext(), /UNAUTHORIZED/);
  });

  // TEST 2: Public visitor cannot access Super Admin dashboard
  await runTest(2, "Public visitor cannot access Super Admin dashboard", async () => {
    const req = new NextRequest("https://clinic.noorulqamar.com/admin");
    const res = await middleware(req);
    assert.equal(res.status, 307);
    assert.ok(res.headers.get("location")?.includes("/login"));
  });

  // TEST 16 (run bootstrap early to set up Super Admin for downstream tests)
  process.env.SUPER_ADMIN_EMAIL = "super@noorulqamar.com";
  await runTest(16, "Only authorized initial bootstrap creates first Super Admin", async () => {
    // Reject wrong bootstrap secret
    const wrongSecretRes = await bootstrapInitialSuperAdmin({
      idToken: "mock-id-token-super-verified-0002",
      bootstrapSecret: "wrong-secret-0000000000000000",
    });
    assert.equal(wrongSecretRes.ok, false);
    assert.equal(wrongSecretRes.status, 403);

    // Reject unverified email even with right secret
    const unverifiedRes = await bootstrapInitialSuperAdmin({
      idToken: "mock-id-token-super-unverified-0001",
      bootstrapSecret: process.env.SUPER_ADMIN_BOOTSTRAP_SECRET!,
    });
    assert.equal(unverifiedRes.ok, false);
    assert.equal(unverifiedRes.status, 403);

    // Succeed with valid secret + verified Google account, while simultaneous race attempt fails atomically
    const [r1, r2] = await Promise.all([
      bootstrapInitialSuperAdmin({
        idToken: "mock-id-token-super-verified-0002",
        bootstrapSecret: process.env.SUPER_ADMIN_BOOTSTRAP_SECRET!,
        fullName: "Ch. Noor Ul Qamar",
      }),
      bootstrapInitialSuperAdmin({
        idToken: "mock-id-token-super-verified-0002",
        bootstrapSecret: process.env.SUPER_ADMIN_BOOTSTRAP_SECRET!,
        fullName: "Ch. Noor Ul Qamar (Concurrent)",
      }),
    ]);

    const okList = [r1, r2].filter((r) => r.ok);
    const rejectedList = [r1, r2].filter((r) => !r.ok);
    assert.equal(okList.length, 1);
    assert.equal(rejectedList.length, 1);
    assert.equal(okList[0].role, "SUPER_ADMIN");
    assert.equal(rejectedList[0].status, 409);
    assert.equal(customClaimsRegistry.get("uid-super-1")?.role, "SUPER_ADMIN");
  });

  // TEST 17: A second unauthorized Super Admin bootstrap attempt is rejected (including concurrent race)
  await runTest(17, "Second Super Admin bootstrap attempt is permanently rejected", async () => {
    const secondRes = await bootstrapInitialSuperAdmin({
      idToken: "mock-id-token-super-second-0003",
      bootstrapSecret: process.env.SUPER_ADMIN_BOOTSTRAP_SECRET!,
    });
    assert.equal(secondRes.ok, false);
    assert.equal(secondRes.status, 409);
    assert.equal(secondRes.code, "ALREADY_INITIALIZED");
  });

  // TEST 3 & TEST 5: Doctor cannot assign themselves SUPER_ADMIN or approve their own registration
  await runTest(3, "Doctor cannot self-assign SUPER_ADMIN during registration", async () => {
    const res = await registerDoctorFromFirebase({
      idToken: "mock-id-token-doc-pending-0004",
      fullName: "Dr. Pending",
      professionalEmail: "pending.doc@gmail.com",
      phone: "+923001112233",
      qualification: "BHMS",
      registrationNumber: "REG-PENDING-1",
      clinicName: "Pending Clinic",
      clinicAddress: "123 Clinic St, Lahore",
      country: "Pakistan",
      // Malicious client payload injection:
      role: "SUPER_ADMIN",
      isSuperAdmin: true,
      status: "APPROVED",
      accountStatus: "active",
      active: true,
    });
    assert.equal(res.ok, true);
    assert.equal(res.code, "PENDING_APPROVAL");

    const doc = await db.doctor.findUnique({ where: { firebaseUid: "uid-doc-pending" } });
    assert.ok(doc);
    assert.equal(doc.role, "DOCTOR");
    assert.equal(doc.status, "PENDING");
    assert.equal(doc.accountStatus, "pending_approval");
    assert.equal(doc.active, false);
  });

  await runTest(5, "Doctor cannot approve their own registration", async () => {
    const doc = await db.doctor.findUnique({ where: { firebaseUid: "uid-doc-pending" } });
    assert.ok(doc);
    await assert.rejects(() => createSession(doc.id), /FORBIDDEN/);
  });

  // TEST 6: Pending doctor cannot access clinical modules
  await runTest(6, "Pending doctor cannot access clinical modules", async () => {
    const loginRes = await authenticateWithFirebaseToken("mock-id-token-doc-pending-0004");
    assert.equal(loginRes.ok, false);
    assert.equal(loginRes.status, 403);
    assert.equal(loginRes.code, "PENDING_APPROVAL");
  });

  // TEST 7: Rejected doctor cannot access clinical modules
  await runTest(7, "Rejected doctor cannot access clinical modules", async () => {
    await registerDoctorFromFirebase({
      idToken: "mock-id-token-doc-rejected-0005",
      fullName: "Dr. Rejected",
      professionalEmail: "rejected.doc@clinic.com",
      phone: "+923009998877",
      qualification: "DHMS",
      registrationNumber: "REG-REJ-1",
      clinicName: "Rejected Clinic",
      clinicAddress: "456 Test Rd",
      country: "Pakistan",
    });
    const doc = await db.doctor.findUnique({ where: { firebaseUid: "uid-doc-rejected" } });
    assert.ok(doc);
    await db.doctor.update({
      where: { id: doc.id },
      data: {
        status: "REJECTED",
        accountStatus: "rejected",
        active: false,
        rejectionReason: "Unverifiable license",
      },
    });
    const res = await authenticateWithFirebaseToken("mock-id-token-doc-rejected-0005");
    assert.equal(res.ok, false);
    assert.equal(res.status, 403);
    assert.equal(res.code, "REJECTED");
  });

  // Register & approve Doctor A (Google) and Doctor B (Email/Password)
  await registerDoctorFromFirebase({
    idToken: "mock-id-token-doc-approved-google-0006",
    fullName: "Dr. Ayesha Khan",
    professionalEmail: "doctor.a@gmail.com",
    phone: "+923001234001",
    qualification: "DHMS, RHMP",
    registrationNumber: "NCH-A-1001",
    clinicName: "Clinic A",
    clinicAddress: "Gulberg III, Lahore",
    country: "Pakistan",
  });
  const docA = await db.doctor.findUnique({ where: { firebaseUid: "uid-doc-a" } });
  assert.ok(docA);
  await db.doctor.update({
    where: { id: docA.id },
    data: { status: "APPROVED", accountStatus: "active", active: true, emailVerified: true },
  });
  await db.tenant.update({
    where: { id: docA.tenantId },
    data: { accountStatus: "active" },
  });

  await registerDoctorFromFirebase({
    idToken: "mock-id-token-doc-approved-email-0007",
    fullName: "Dr. Bilal Ahmed",
    professionalEmail: "doctor.b@clinic.com",
    phone: "+923001234002",
    qualification: "BHMS",
    registrationNumber: "NCH-B-2002",
    clinicName: "Clinic B",
    clinicAddress: "Clifton, Karachi",
    country: "Pakistan",
  });
  const docB = await db.doctor.findUnique({ where: { firebaseUid: "uid-doc-b" } });
  assert.ok(docB);
  await db.doctor.update({
    where: { id: docB.id },
    data: { status: "APPROVED", accountStatus: "active", active: true, emailVerified: true },
  });
  await db.tenant.update({
    where: { id: docB.tenantId },
    data: { accountStatus: "active" },
  });

  // TEST 9: Approved doctor can log in with verified Google account
  let docASessionToken = "";
  await runTest(9, "Approved doctor logs in with verified Google account", async () => {
    const res = await authenticateWithFirebaseToken("mock-id-token-doc-approved-google-0006");
    assert.equal(res.ok, true);
    assert.equal(res.role, "DOCTOR");
    const sess = await createSession(docA.id);
    docASessionToken = sess.token;
    const resolved = await resolveVerifiedDoctorFromToken(docASessionToken);
    assert.ok(resolved);
    assert.equal(resolved.doctor.id, docA.id);
  });

  // TEST 10: Approved doctor can log in with verified email/password (unverified blocked)
  await runTest(10, "Approved doctor logs in with verified email/password; unverified blocked", async () => {
    const unverifiedRes = await authenticateWithFirebaseToken("mock-id-token-doc-unverified-0008");
    assert.equal(unverifiedRes.ok, false);
    assert.equal(unverifiedRes.code, "EMAIL_NOT_VERIFIED");

    const okRes = await authenticateWithFirebaseToken("mock-id-token-doc-approved-email-0007");
    assert.equal(okRes.ok, true);
    assert.equal(okRes.doctorId, docB.id);
  });

  // TEST 4: Doctor cannot change their own role via cookie tampering
  await runTest(4, "Doctor cannot escalate role via token manipulation", async () => {
    const forgedToken = signSessionToken({
      doctorId: docA.id,
      tenantId: docA.tenantId,
      firebaseUid: docA.firebaseUid!,
      role: "SUPER_ADMIN",
      email: docA.email,
      name: docA.name,
      tokenVersion: docA.tokenVersion,
      iat: Date.now(),
      exp: Date.now() + 3600_000,
    });
    const resolved = await resolveVerifiedDoctorFromToken(forgedToken);
    assert.equal(resolved, null);
  });

  // TEST 8 & TEST 19: Suspended doctor cannot access modules & revoked sessions immediately fail
  await runTest(8, "Suspended doctor is blocked on login", async () => {
    await db.doctor.update({
      where: { id: docA.id },
      data: {
        status: "SUSPENDED",
        accountStatus: "suspended",
        active: false,
        revokedAt: new Date(Date.now() + 10),
        tokenVersion: { increment: 1 },
      },
    });
    const res = await authenticateWithFirebaseToken("mock-id-token-doc-approved-google-0006");
    assert.equal(res.ok, false);
    assert.equal(res.code, "SUSPENDED");
  });

  await runTest(19, "Revoked sessions cannot continue accessing protected operations", async () => {
    const resolved = await resolveVerifiedDoctorFromToken(docASessionToken);
    assert.equal(resolved, null);
  });

  // Restore Doctor A for remaining tests
  await db.doctor.update({
    where: { id: docA.id },
    data: { status: "APPROVED", accountStatus: "active", active: true },
  });

  // TEST 11: Duplicate accounts and UID hijacking prevented
  await runTest(11, "Google & email/password cannot create unauthorized duplicate accounts", async () => {
    const dupReg = await registerDoctorFromFirebase({
      idToken: "mock-id-token-doc-dup-uid-0009",
      fullName: "Duplicate Imposter",
      professionalEmail: "doctor.a@gmail.com",
      phone: "+923009999999",
      qualification: "DHMS",
      registrationNumber: "DUP-1",
      clinicName: "Dup Clinic",
      clinicAddress: "Addr",
      country: "Pakistan",
    });
    assert.equal(dupReg.ok, false);
    assert.equal(dupReg.status, 409);

    const hijackLogin = await authenticateWithFirebaseToken("mock-id-token-doc-dup-uid-0009");
    assert.equal(hijackLogin.ok, false);
    assert.equal(hijackLogin.code, "UID_MISMATCH");
  });

  // TEST 12: Doctor A cannot access Doctor B's patients or prescriptions
  await runTest(12, "Tenant isolation: Doctor A cannot access Doctor B patients/prescriptions", async () => {
    const patB = await db.patient.create({
      data: {
        tenantId: docB.tenantId,
        patientNumber: "PAT-B-001",
        name: "Patient Belongs To B",
        gender: "Female",
      },
    });
    await db.prescription.create({
      data: {
        tenantId: docB.tenantId,
        patientId: patB.id,
        doctorId: docB.id,
        prescriptionNumber: "RX-B-001",
      },
    });

    const aSess = await createSession(docA.id);
    __setTestSessionToken(aSess.token);
    const patSeenByA = await getPatientById(patB.id);
    assert.equal(patSeenByA, null);

    const aQueryRx = await db.prescription.findMany({ where: { patientId: patB.id, tenantId: docA.tenantId } });
    assert.equal(aQueryRx.length, 0);
    __setTestSessionToken(null);
  });

  // TEST 13: Ordinary doctor cannot approve another doctor (middleware & RBAC server action gate)
  await runTest(13, "Ordinary doctor cannot access admin route or approve another doctor", async () => {
    const doctorCookieToken = (await createSession(docA.id)).token;
    const req = new NextRequest("https://clinic.noorulqamar.com/admin");
    req.cookies.set("homeorx_session_token", doctorCookieToken);
    const res = await middleware(req);
    assert.equal(res.status, 307);
    assert.ok(res.headers.get("location")?.includes("/dashboard"));

    __setTestSessionToken(doctorCookieToken);
    const pendingDoc = await db.doctor.findUnique({ where: { firebaseUid: "uid-doc-pending" } });
    assert.ok(pendingDoc);
    await assert.rejects(() => requireSuperAdmin(), /FORBIDDEN/);
    await assert.rejects(() => approveDoctorUpgrade(pendingDoc.id), /FORBIDDEN/);
    __setTestSessionToken(null);
  });

  // TEST 14: Ordinary doctor cannot modify audit logs (immutable ledger + Firestore rules check)
  await runTest(14, "Audit log entries recorded & immutable by Firestore rules", async () => {
    const logs = await db.auditLog.findMany();
    assert.ok(logs.some((l) => l.eventType === "INITIAL_SUPER_ADMIN_CREATED"));
    assert.ok(logs.some((l) => l.eventType === "DOCTOR_REGISTRATION_SUBMITTED"));
    const rulesTxt = fs.readFileSync(path.join(process.cwd(), "firestore.rules"), "utf8");
    assert.match(rulesTxt, /match \/auditLogs\/\{eventId\}[\s\S]*allow read:\s*if isSuperAdmin\(\)[\s\S]*allow create, update, delete:\s*if false;/);
  });

  // TEST 15: Demo Mode completely unavailable
  await runTest(15, "Demo mode is completely removed from login, actions, and seed", async () => {
    const loginSrc = fs.readFileSync(path.join(process.cwd(), "src/app/login/page.tsx"), "utf8");
    const authActionsSrc = fs.readFileSync(path.join(process.cwd(), "src/app/actions/auth.ts"), "utf8");
    assert.ok(!loginSrc.includes("Quick Demo Mode"));
    assert.ok(!loginSrc.includes("admin123456"));
    assert.ok(!loginSrc.includes("demo12345"));
    assert.ok(!authActionsSrc.includes("loginAsDemoDoctor"));
    assert.ok(!authActionsSrc.includes("quickLoginAsSuperAdmin"));
  });

  // TEST 18: Manipulating frontend state, API payload, forged signatures, or invalid Origin CSRF fails
  await runTest(18, "Tampered cookies and cross-origin CSRF payloads are rejected", async () => {
    assert.equal(verifySessionToken("invalid.token.payload"), null);
    assert.equal(verifySessionToken(`${docASessionToken}tampered`), null);

    const forgedReq = new NextRequest("https://clinic.noorulqamar.com/api/auth/session", {
      method: "POST",
      headers: {
        origin: "https://evil-attacker.com",
        host: "clinic.noorulqamar.com",
      },
    });
    assert.equal(assertSameOriginRequest(forgedReq), false);
  });

  // TEST 20: Firestore and Storage rules deny unauthorized access
  await runTest(20, "Firestore & Storage security rules enforce strict least-privilege", async () => {
    const fsRules = fs.readFileSync(path.join(process.cwd(), "firestore.rules"), "utf8");
    const stRules = fs.readFileSync(path.join(process.cwd(), "storage.rules"), "utf8");

    assert.match(fsRules, /match \/users\/\{uid\}[\s\S]*allow create, update, delete:\s*if false;/);
    assert.match(fsRules, /match \/registrationRequests\/\{requestId\}[\s\S]*allow create, update, delete:\s*if false;/);
    assert.match(fsRules, /match \/systemConfig\/\{docId\}[\s\S]*allow read, write:\s*if false;/);
    assert.match(fsRules, /match \/\{document=\*\*\}[\s\S]*allow read, write:\s*if false;/);

    assert.match(stRules, /match \/clinics\/\{tenantId\}\/\{allPaths=\*\*\}/);
    assert.match(stRules, /request\.auth\.token\.email_verified == true/);
    assert.match(stRules, /request\.auth\.token\.accountStatus == 'active'/);
    assert.match(stRules, /match \/\{allPaths=\*\*\}[\s\S]*allow read, write:\s*if false;/);
  });

  // TEST 21: Audit log writes preserve timestamp and include createdAt for Firestore index
  await runTest(21, "Firestore audit log writes include both createdAt and timestamp fields", async () => {
    await writeFirestoreAuditLog({
      id: "audit-index-test-21",
      actorUid: "uid-super-1",
      targetUid: "uid-doc-a",
      eventType: "DOCTOR_APPROVED",
      outcome: "SUCCESS",
      metadata: { source: "test-21" },
    });

    const snap = await mockFirestore.collection("auditLogs").doc("audit-index-test-21").get();
    assert.equal(snap.exists, true);
    const data = snap.data()!;
    assert.ok(data.createdAt instanceof Date, "auditLogs doc must contain createdAt timestamp");
    assert.ok(data.timestamp instanceof Date, "auditLogs doc must preserve timestamp field");
    assert.equal(data.actorUid, "uid-super-1");
  });

  // TEST 22: Registration request submittedAt is set on creation and preserved on subsequent updates
  await runTest(22, "Registration request sync sets submittedAt on create and preserves it on review update", async () => {
    await syncDoctorLifecycleToFirestore({
      uid: "uid-sync-22",
      email: "sync22@clinic.com",
      displayName: "Dr. Sync",
      role: "DOCTOR",
      accountStatus: "pending_approval",
      status: "PENDING",
      emailVerified: true,
      tenantId: "tenant-sync-22",
      clinicName: "Sync Clinic",
      requestId: "req-sync-22",
    });

    const firstSnap = await mockFirestore.collection("registrationRequests").doc("req-sync-22").get();
    assert.equal(firstSnap.exists, true);
    const firstSubmittedAt = firstSnap.data()!.submittedAt as Date;
    assert.ok(firstSubmittedAt instanceof Date, "Initial sync must set submittedAt");

    await syncDoctorLifecycleToFirestore({
      uid: "uid-sync-22",
      email: "sync22@clinic.com",
      displayName: "Dr. Sync",
      role: "DOCTOR",
      accountStatus: "active",
      status: "APPROVED",
      emailVerified: true,
      tenantId: "tenant-sync-22",
      clinicName: "Sync Clinic",
      requestId: "req-sync-22",
      reviewedBy: "uid-super-1",
    });

    const secondSnap = await mockFirestore.collection("registrationRequests").doc("req-sync-22").get();
    const secondData = secondSnap.data()!;
    assert.equal(secondData.status, "APPROVED");
    assert.equal(secondData.reviewedBy, "uid-super-1");
    assert.ok(secondData.reviewedAt instanceof Date);
    assert.equal(
      (secondData.submittedAt as Date).getTime(),
      firstSubmittedAt.getTime(),
      "Existing submittedAt must NOT be overwritten during status update"
    );
  });

  // TEST 23: Pre-seeded Super Admin first verified /login binds UID & executes Firestore bootstrap atomically
  delete process.env.SUPER_ADMIN_EMAIL;
  await runTest(23, "Pre-seeded Super Admin first /login binds UID, claims, and Firestore bootstrap", async () => {
    // Reset to clean pre-seeded state (simulating clean Neon + empty Firestore before first login)
    await db.prescriptionItem.deleteMany({});
    await db.prescription.deleteMany({});
    await db.visit.deleteMany({});
    await db.patient.deleteMany({});
    await db.registrationRequest.deleteMany({});
    await db.session.deleteMany({});
    await db.doctor.deleteMany({});
    await db.tenant.deleteMany({});
    await db.systemBootstrap.deleteMany({});
    mockFirestore.__reset();
    customClaimsRegistry.clear();

    await db.tenant.create({
      data: {
        id: "tenant-superadmin",
        name: "Fazal e Noor Homeopahic clinic",
        clinicName: "Fazal e Noor Homeopahic clinic",
        email: "ch.noorulqamar@gmail.com",
        accountStatus: "active",
      },
    });
    const preseededSuper = await db.doctor.create({
      data: {
        id: "doc-superadmin-ch_noorulqamar_gmail_com",
        tenantId: "tenant-superadmin",
        name: "Dr. Noor Ul Qamar (Super Admin)",
        email: "ch.noorulqamar@gmail.com",
        googleEmail: "ch.noorulqamar@gmail.com",
        emailVerified: true,
        role: "SUPER_ADMIN",
        status: "APPROVED",
        accountStatus: "active",
        active: true,
        firebaseUid: null,
      },
    });
    await db.systemBootstrap.create({
      data: {
        id: "bootstrap_singleton",
        initialized: false,
        superAdminUid: null,
        superAdminDoctorId: preseededSuper.id,
      },
    });

    // Attacker must NOT be able to hijack /setup-super-admin while ch.noorulqamar@gmail.com exists
    const hijackRes = await bootstrapInitialSuperAdmin({
      idToken: "mock-id-token-super-second-0003",
      bootstrapSecret: process.env.SUPER_ADMIN_BOOTSTRAP_SECRET!,
      fullName: "Attacker",
    });
    assert.equal(hijackRes.ok, false);
    assert.ok(hijackRes.status === 403 || hijackRes.status === 409);

    mockTokenMap.set("mock-id-token-owner-login-0023", {
      uid: "uid-owner-ch-noor",
      email: "ch.noorulqamar@gmail.com",
      emailVerified: true,
      name: "Dr. Noor Ul Qamar",
      signInProvider: "google.com",
      googleEmail: "ch.noorulqamar@gmail.com",
    });

    const loginRes = await authenticateWithFirebaseToken("mock-id-token-owner-login-0023", "127.0.0.1");
    assert.equal(loginRes.ok, true);
    assert.equal(loginRes.role, "SUPER_ADMIN");

    const updatedDoc = await db.doctor.findUniqueOrThrow({ where: { id: preseededSuper.id } });
    const updatedTenant = await db.tenant.findUniqueOrThrow({ where: { id: "tenant-superadmin" } });
    const bootRow = await db.systemBootstrap.findUniqueOrThrow({ where: { id: "bootstrap_singleton" } });
    assert.equal(updatedDoc.firebaseUid, "uid-owner-ch-noor");
    assert.equal(updatedTenant.ownerUid, "uid-owner-ch-noor");
    assert.equal(bootRow.initialized, true);
    assert.equal(bootRow.superAdminUid, "uid-owner-ch-noor");
    assert.equal(customClaimsRegistry.get("uid-owner-ch-noor")?.role, "SUPER_ADMIN");

    const fsBoot = (await mockFirestore.collection("systemConfig").doc("bootstrap").get()).data();
    const fsUser = (await mockFirestore.collection("users").doc("uid-owner-ch-noor").get()).data();
    const fsTenant = (await mockFirestore.collection("tenants").doc("tenant-superadmin").get()).data();
    assert.equal(fsBoot?.initialized, true);
    assert.equal(fsBoot?.superAdminUid, "uid-owner-ch-noor");
    assert.equal(fsUser?.role, "SUPER_ADMIN");
    assert.equal(fsUser?.accountStatus, "active");
    assert.equal(fsTenant?.ownerUid, "uid-owner-ch-noor");
  });

  // TEST 24: Super Admin Firestore bootstrap is idempotent for same UID and blocks duplicate Super Admin
  await runTest(24, "Super Admin bootstrap/reconcile is idempotent and prevents duplicate Super Admins", async () => {
    const beforeBoot = (await mockFirestore.collection("systemConfig").doc("bootstrap").get()).data()!;

    // Re-running reconcile for same UID succeeds idempotently and preserves initializedAt
    await executeAtomicFirestoreBootstrap(
      {
        uid: "uid-owner-ch-noor",
        email: "ch.noorulqamar@gmail.com",
        displayName: "Dr. Noor Ul Qamar",
        tenantId: "tenant-superadmin",
        clinicName: "Fazal e Noor Homeopahic clinic",
      },
      { allowSameUidReconcile: true }
    );
    const repeatLogin = await authenticateWithFirebaseToken("mock-id-token-owner-login-0023", "127.0.0.1");
    assert.equal(repeatLogin.ok, true);

    const afterBoot = (await mockFirestore.collection("systemConfig").doc("bootstrap").get()).data()!;
    assert.equal((afterBoot.initializedAt as Date).getTime(), (beforeBoot.initializedAt as Date).getTime());

    // Another UID must NEVER succeed with or without reconcile flag
    await assert.rejects(
      executeAtomicFirestoreBootstrap(
        {
          uid: "uid-super-2",
          email: "attacker@gmail.com",
          displayName: "Attacker",
          tenantId: "tenant-superadmin",
        },
        { allowSameUidReconcile: true }
      ),
      /BOOTSTRAP_ALREADY_INITIALIZED/
    );

    const secondBootstrapRes = await bootstrapInitialSuperAdmin({
      idToken: "mock-id-token-super-second-0003",
      bootstrapSecret: process.env.SUPER_ADMIN_BOOTSTRAP_SECRET!,
    });
    assert.equal(secondBootstrapRes.ok, false);
    assert.equal(secondBootstrapRes.status, 409);

    const superUsers = await mockFirestore.collection("users").where("role", "==", "SUPER_ADMIN").get();
    assert.equal(superUsers.size, 1);
    assert.equal(superUsers.docs[0].id, "uid-owner-ch-noor");
  });

  // TEST 25: Unregistered Google account is denied with Access Denied and creates zero records/claims
  await runTest(25, "Unregistered Google account is denied with Access Denied and creates no Doctor/Tenant/claims", async () => {
    const beforeDoctors = await db.doctor.count();
    const beforeTenants = await db.tenant.count();
    mockTokenMap.set("mock-id-token-unrelated-gmail-0025", {
      uid: "uid-unrelated-gmail",
      email: "unrelated.user@gmail.com",
      emailVerified: true,
      name: "Unrelated User",
      signInProvider: "google.com",
      googleEmail: "unrelated.user@gmail.com",
    });

    const res = await authenticateWithFirebaseToken("mock-id-token-unrelated-gmail-0025");
    assert.equal(res.ok, false);
    assert.equal(res.status, 403);
    assert.equal(res.code, "NO_PROFILE");
    assert.ok(res.error?.includes("Access Denied: This Google account is not registered or authorized to access HomeoRx."));
    assert.equal(await db.doctor.count(), beforeDoctors);
    assert.equal(await db.tenant.count(), beforeTenants);
    assert.equal(customClaimsRegistry.has("uid-unrelated-gmail"), false);
  });

  // TEST 26: Unauthorized Google account attempting Super Admin bootstrap is denied by identity lock
  await runTest(26, "Unauthorized Google account cannot bootstrap Super Admin even before initialization", async () => {
    await db.systemBootstrap.deleteMany({});
    await db.doctor.deleteMany({ where: { role: "SUPER_ADMIN" } });
    mockFirestore.__reset();
    mockTokenMap.set("mock-id-token-rogue-bootstrap-0026", {
      uid: "uid-rogue-bootstrap",
      email: "rogue.admin@gmail.com",
      emailVerified: true,
      name: "Rogue Admin",
      signInProvider: "google.com",
      googleEmail: "rogue.admin@gmail.com",
    });

    const res = await bootstrapInitialSuperAdmin({
      idToken: "mock-id-token-rogue-bootstrap-0026",
      bootstrapSecret: process.env.SUPER_ADMIN_BOOTSTRAP_SECRET!,
    });
    assert.equal(res.ok, false);
    assert.equal(res.status, 403);
    assert.equal(res.code, "SUPER_ADMIN_IDENTITY_MISMATCH");
  });

  // TEST 27: Non-authorized email with SUPER_ADMIN DB role is blocked at login and session verification
  await runTest(27, "Doctor row with SUPER_ADMIN role for non-authorized email is blocked at login & session", async () => {
    const rogueTenant = await db.tenant.create({
      data: {
        id: "tenant-rogue-super",
        name: "Rogue Clinic",
        email: "rogue.super@gmail.com",
        accountStatus: "active",
      },
    });
    const rogueDoc = await db.doctor.create({
      data: {
        firebaseUid: "uid-rogue-super",
        tenantId: rogueTenant.id,
        name: "Rogue Super",
        email: "rogue.super@gmail.com",
        googleEmail: "rogue.super@gmail.com",
        emailVerified: true,
        role: "SUPER_ADMIN",
        status: "APPROVED",
        accountStatus: "active",
        active: true,
      },
    });
    mockTokenMap.set("mock-id-token-rogue-super-0027", {
      uid: "uid-rogue-super",
      email: "rogue.super@gmail.com",
      emailVerified: true,
      name: "Rogue Super",
      signInProvider: "google.com",
      googleEmail: "rogue.super@gmail.com",
    });

    const loginRes = await authenticateWithFirebaseToken("mock-id-token-rogue-super-0027");
    assert.equal(loginRes.ok, false);
    assert.equal(loginRes.status, 403);
    assert.equal(loginRes.code, "SUPER_ADMIN_IDENTITY_MISMATCH");

    const forgedToken = signSessionToken({
      doctorId: rogueDoc.id,
      tenantId: rogueTenant.id,
      firebaseUid: "uid-rogue-super",
      role: "SUPER_ADMIN",
      email: rogueDoc.email,
      name: rogueDoc.name,
      tokenVersion: 1,
      iat: Date.now(),
      exp: Date.now() + 3600 * 1000,
    });
    assert.equal(await resolveVerifiedDoctorFromToken(forgedToken), null);
  });

  // TEST 28: Inactive/suspended Tenant blocks login and invalidates existing sessions
  await runTest(28, "Inactive/suspended Tenant denies login and invalidates existing session", async () => {
    const suspendedTenant = await db.tenant.create({
      data: {
        id: "tenant-suspended-28",
        name: "Suspended Clinic",
        email: "suspended.clinic@gmail.com",
        accountStatus: "suspended",
      },
    });
    const doc = await db.doctor.create({
      data: {
        firebaseUid: "uid-suspended-tenant-doc",
        tenantId: suspendedTenant.id,
        name: "Dr. Suspended Tenant",
        email: "suspended.clinic@gmail.com",
        googleEmail: "suspended.clinic@gmail.com",
        emailVerified: true,
        role: "DOCTOR",
        status: "APPROVED",
        accountStatus: "active",
        active: true,
      },
    });
    mockTokenMap.set("mock-id-token-suspended-tenant-0028", {
      uid: "uid-suspended-tenant-doc",
      email: "suspended.clinic@gmail.com",
      emailVerified: true,
      name: "Dr. Suspended Tenant",
      signInProvider: "google.com",
      googleEmail: "suspended.clinic@gmail.com",
    });

    const loginRes = await authenticateWithFirebaseToken("mock-id-token-suspended-tenant-0028");
    assert.equal(loginRes.ok, false);
    assert.equal(loginRes.status, 403);
    assert.equal(loginRes.code, "SUSPENDED");

    const staleToken = signSessionToken({
      doctorId: doc.id,
      tenantId: suspendedTenant.id,
      firebaseUid: "uid-suspended-tenant-doc",
      role: "DOCTOR",
      email: doc.email,
      name: doc.name,
      tokenVersion: 1,
      iat: Date.now(),
      exp: Date.now() + 3600 * 1000,
    });
    assert.equal(await resolveVerifiedDoctorFromToken(staleToken), null);
  });

  // TEST 29: Case-insensitive + whitespace-trimmed ch.noorulqamar@gmail.com succeeds as SUPER_ADMIN
  await runTest(29, "Case-insensitive + whitespace-trimmed authorized Super Admin Google account succeeds", async () => {
    await db.doctor.create({
      data: {
        firebaseUid: "uid-owner-ch-noor-29",
        tenantId: "tenant-superadmin",
        name: "Dr. Noor Ul Qamar",
        email: "ch.noorulqamar@gmail.com",
        googleEmail: "ch.noorulqamar@gmail.com",
        emailVerified: true,
        role: "SUPER_ADMIN",
        status: "APPROVED",
        accountStatus: "active",
        active: true,
      },
    });
    mockTokenMap.set("mock-id-token-ch-noor-case-0029", {
      uid: "uid-owner-ch-noor-29",
      email: "  CH.NoorUlQamar@gmail.com ",
      emailVerified: true,
      name: "Dr. Noor Ul Qamar",
      signInProvider: "google.com",
      googleEmail: "CH.NoorUlQamar@gmail.com",
    });

    const res = await authenticateWithFirebaseToken("mock-id-token-ch-noor-case-0029");
    assert.equal(res.ok, true);
    assert.equal(res.role, "SUPER_ADMIN");
    assert.equal(res.isSuperAdmin, true);
  });

  const {
    encryptMfaSecret,
    decryptMfaSecret,
    generateTotpSecret,
    generateTotpCode,
    verifyTotpCode,
    generateRecoveryCodes,
    hashRecoveryCodes,
    consumeRecoveryCode,
    createMfaLoginChallenge,
    resolveMfaPendingSession,
    consumeMfaLoginChallenge,
    beginPasskeyRegistration,
    beginPasskeyAuthentication,
    verifyAndConsumeTotpCode,
    resolveWebAuthnRp,
    createPendingTotpEnrollment,
  } = await import("../src/lib/mfa");
  const QRCode = (await import("qrcode")).default;

  // TEST 30: Free TOTP secret encryption/decryption & RFC 6238 code verification
  await runTest(30, "Free TOTP secret encryption, 6-digit code verification, and invalid OTP rejection", async () => {
    const secret = generateTotpSecret();
    const encrypted = encryptMfaSecret(secret);
    assert.notEqual(encrypted, secret);
    assert.equal(decryptMfaSecret(encrypted), secret);

    const validCode = generateTotpCode(secret);
    assert.equal(verifyTotpCode(secret, validCode), true);
    assert.equal(verifyTotpCode(secret, "000000" === validCode ? "111111" : "000000"), false);
    assert.equal(verifyTotpCode(secret, "abcdef"), false);
  });

  // TEST 31: One-time Recovery Codes are hashed and single-use
  await runTest(31, "One-time recovery codes are scrypt-hashed and rejected on replay", async () => {
    const superDoc = await db.doctor.findUnique({ where: { email: "ch.noorulqamar@gmail.com" } });
    assert.ok(superDoc);
    const codes = generateRecoveryCodes(4);
    await db.doctor.update({
      where: { id: superDoc.id },
      data: { recoveryCodesHashed: JSON.stringify(hashRecoveryCodes(codes)) },
    });

    assert.equal(await consumeRecoveryCode(superDoc.id, codes[0]), true);
    // Replay of the exact same recovery code must fail
    assert.equal(await consumeRecoveryCode(superDoc.id, codes[0]), false);
    // Random invalid recovery code must fail
    assert.equal(await consumeRecoveryCode(superDoc.id, "ZZZZZ-99999"), false);
  });

  // TEST 32: Enrolled TOTP triggers MFA_REQUIRED gate and single-use challenge consumption
  await runTest(32, "Enrolled MFA triggers MFA_REQUIRED gate without issuing workspace session early", async () => {
    const superDoc = await db.doctor.findUnique({ where: { email: "ch.noorulqamar@gmail.com" } });
    assert.ok(superDoc);
    const secret = generateTotpSecret();
    await db.doctor.update({
      where: { id: superDoc.id },
      data: {
        totpEnabled: true,
        totpSecretEncrypted: encryptMfaSecret(secret),
      },
    });

    const loginRes = await authenticateWithFirebaseToken("mock-id-token-ch-noor-case-0029");
    assert.equal(loginRes.ok, true);
    assert.equal(loginRes.code, "MFA_REQUIRED");
    assert.equal(loginRes.mfaRequired, true);
    assert.equal(loginRes.mfaMethods?.totp, true);
    assert.equal(loginRes.redirectTo, undefined);

    const { token, challengeId } = await createMfaLoginChallenge({
      id: superDoc.id,
      role: superDoc.role,
      email: superDoc.email,
    });
    const resolved = await resolveMfaPendingSession(token);
    assert.ok(resolved);
    assert.equal(resolved.doctor.id, superDoc.id);

    assert.equal(await consumeMfaLoginChallenge(challengeId), true);
    // Replay of consumed MFA challenge must fail
    assert.equal(await resolveMfaPendingSession(token), null);
  });

  // TEST 33: WebAuthn Passkey registration options and un-enrolled authentication guard
  await runTest(33, "WebAuthn Passkey registration creates server challenge & blocks un-enrolled auth", async () => {
    const superDoc = await db.doctor.findUnique({ where: { email: "ch.noorulqamar@gmail.com" } });
    assert.ok(superDoc);

    await assert.rejects(
      () => beginPasskeyAuthentication(superDoc.id, { rpID: "dr.noorulqamar.com" }),
      /No Passkey is enrolled/
    );

    const regOpts = await beginPasskeyRegistration(
      { id: superDoc.id, email: superDoc.email, name: superDoc.name },
      { rpName: "HomeoRx Clinical Suite", rpID: "dr.noorulqamar.com" }
    );
    assert.ok(regOpts.challenge && regOpts.challenge.length > 20);
    assert.equal(regOpts.rp.id, "dr.noorulqamar.com");
  });

  // TEST 34: Pre-MFA session cookie is immediately invalidated once MFA is enabled
  await runTest(34, "Pre-MFA session cookie is rejected after MFA enrollment", async () => {
    const superDoc = await db.doctor.findUnique({ where: { email: "ch.noorulqamar@gmail.com" } });
    assert.ok(superDoc);

    const preMfaToken = signSessionToken({
      doctorId: superDoc.id,
      tenantId: superDoc.tenantId,
      firebaseUid: superDoc.firebaseUid || undefined,
      role: "SUPER_ADMIN",
      email: superDoc.email,
      name: superDoc.name,
      tokenVersion: superDoc.tokenVersion,
      mfaVerified: false,
      iat: Date.now(),
      exp: Date.now() + 3600 * 1000,
    });
    // Because TOTP was enabled in Test 32, mfaVerified=false cookie must be rejected
    assert.equal(await resolveVerifiedDoctorFromToken(preMfaToken), null);
  });

  // TEST 35: createSession refuses unverified session when MFA is enrolled, allows mfaVerified=true
  await runTest(35, "createSession refuses unverified session when MFA is enrolled & allows mfaVerified=true", async () => {
    const superDoc = await db.doctor.findUnique({ where: { email: "ch.noorulqamar@gmail.com" } });
    assert.ok(superDoc);

    await assert.rejects(
      () => createSession(superDoc.id),
      /MFA verification is required/
    );

    const verifiedSess = await createSession(superDoc.id, { mfaVerified: true });
    const resolved = await resolveVerifiedDoctorFromToken(verifiedSess.token);
    assert.ok(resolved);
    assert.equal(resolved.doctor.id, superDoc.id);
    assert.equal(resolved.payload.mfaVerified, true);
  });

  // TEST 36: TOTP replay within the same 30-second window is blocked
  await runTest(36, "TOTP code replay within the same 30s time step is blocked", async () => {
    const superDoc = await db.doctor.findUnique({ where: { email: "ch.noorulqamar@gmail.com" } });
    assert.ok(superDoc);
    const secret = generateTotpSecret();
    const fixedTime = Date.now();
    const code = generateTotpCode(secret, fixedTime);

    assert.equal(await verifyAndConsumeTotpCode(superDoc.id, secret, code, fixedTime), true);
    // Exact same 30s step replayed immediately must be rejected
    assert.equal(await verifyAndConsumeTotpCode(superDoc.id, secret, code, fixedTime), false);
  });

  // TEST 37: Spoofed WebAuthn Origin / Host header is rejected
  await runTest(37, "Untrusted WebAuthn Origin or Host header is rejected", async () => {
    const evilReq = {
      headers: new Headers({
        host: "evil.attacker.com",
        origin: "https://evil.attacker.com",
      }),
    } as any;
    assert.throws(() => resolveWebAuthnRp(evilReq), /FORBIDDEN: Untrusted WebAuthn origin/);

    const goodReq = {
      headers: new Headers({
        host: "dr.noorulqamar.com",
        origin: "https://dr.noorulqamar.com",
      }),
    } as any;
    const rp = resolveWebAuthnRp(goodReq);
    assert.equal(rp.rpID, "dr.noorulqamar.com");
    assert.equal(rp.expectedOrigin, "https://dr.noorulqamar.com");
  });

  // TEST 38: Local QR Code & standard otpauth://totp/HomeoRX URI generation + regenerate invalidation
  await runTest(38, "TOTP QR setup generates standards-compliant HomeoRX URI, local QR PNG, and invalidates prior secret", async () => {
    const superDoc = await db.doctor.findUnique({ where: { email: "ch.noorulqamar@gmail.com" } });
    assert.ok(superDoc);
    await db.doctor.update({
      where: { id: superDoc.id },
      data: { totpEnabled: false, totpSecretEncrypted: null },
    });

    const first = await createPendingTotpEnrollment({ id: superDoc.id, email: superDoc.email });
    assert.ok(first.otpauthUri.startsWith("otpauth://totp/HomeoRX%3Ach.noorulqamar%40gmail.com?"));
    assert.ok(first.otpauthUri.includes("issuer=HomeoRX"));
    assert.ok(first.otpauthUri.includes("algorithm=SHA1"));
    assert.ok(first.otpauthUri.includes("digits=6"));
    assert.ok(first.otpauthUri.includes("period=30"));

    const qrDataUrl = await QRCode.toDataURL(first.otpauthUri, { width: 220, margin: 2 });
    assert.ok(qrDataUrl.startsWith("data:image/png;base64,"));

    // Verify totpEnabled is NOT activated just from generating the QR code
    const docAfterQr = await db.doctor.findUnique({ where: { id: superDoc.id } });
    assert.equal(docAfterQr?.totpEnabled, false);

    // Regenerating must invalidate the first pending totp_setup challenge
    const second = await createPendingTotpEnrollment({ id: superDoc.id, email: superDoc.email });
    assert.notEqual(second.secret, first.secret);
    const activeSetups = await db.authChallenge.findMany({
      where: { doctorId: superDoc.id, purpose: "totp_setup", consumedAt: null },
    });
    assert.equal(activeSetups.length, 1);
    assert.equal(decryptMfaSecret(activeSetups[0].challenge), second.secret);
    assert.equal(activeSetups[0].challenge.includes("otpauth://"), false);
  });

  console.log(`\n==================================================`);
  console.log(`🛡️  SECURITY TEST RESULTS: ${passed} / 38 TESTS PASSED`);
  console.log(`==================================================\n`);

  await db.$disconnect();
  await pgServer.stop();
}

main().catch(async (err) => {
  console.error("Security suite failed:", err);
  process.exit(1);
});
