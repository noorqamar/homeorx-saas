import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";

async function main() {
  const projectId =
    process.env.GCLOUD_PROJECT ||
    process.env.FIREBASE_PROJECT_ID ||
    "homeorx-4d877";

  const firestoreRules = fs.readFileSync(
    path.resolve(process.cwd(), "firestore.rules"),
    "utf8"
  );
  const storageRules = fs.readFileSync(
    path.resolve(process.cwd(), "storage.rules"),
    "utf8"
  );

  const testEnv: RulesTestEnvironment = await initializeTestEnvironment({
    projectId,
    firestore: {
      rules: firestoreRules,
    },
    storage: {
      rules: storageRules,
    },
  });

  let passed = 0;
  const runCase = async (name: string, fn: () => Promise<void>) => {
    await fn();
    passed++;
    console.log(`✅ RULES TEST ${passed}: ${name}`);
  };

  try {
    // Seed baseline server-managed records bypassing client rules (simulates Firebase Admin SDK)
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      const adminFs = ctx.firestore();

      await adminFs.collection("users").doc("uid-super").set({
        uid: "uid-super",
        email: "super@noorulqamar.com",
        role: "SUPER_ADMIN",
        accountStatus: "active",
        tenantId: "tenant-superadmin",
      });

      await adminFs.collection("users").doc("uid-doc-a").set({
        uid: "uid-doc-a",
        email: "doc.a@clinic.com",
        role: "DOCTOR",
        accountStatus: "active",
        tenantId: "tenant-a",
      });

      await adminFs.collection("users").doc("uid-doc-b").set({
        uid: "uid-doc-b",
        email: "doc.b@clinic.com",
        role: "DOCTOR",
        accountStatus: "active",
        tenantId: "tenant-b",
      });

      await adminFs.collection("users").doc("uid-doc-pending").set({
        uid: "uid-doc-pending",
        email: "pending@clinic.com",
        role: "DOCTOR",
        accountStatus: "pending_approval",
        tenantId: "tenant-pending",
      });

      await adminFs.collection("doctorProfiles").doc("uid-doc-a").set({
        uid: "uid-doc-a",
        tenantId: "tenant-a",
        role: "DOCTOR",
        accountStatus: "active",
        status: "APPROVED",
        email: "doc.a@clinic.com",
        clinicAddress: "Lahore",
      });

      await adminFs.collection("registrationRequests").doc("req-pending").set({
        uid: "uid-doc-pending",
        status: "PENDING",
        clinicName: "Pending Clinic",
      });

      await adminFs.collection("tenants").doc("tenant-a").set({
        tenantId: "tenant-a",
        ownerUid: "uid-doc-a",
        accountStatus: "active",
        status: "APPROVED",
        clinicName: "Clinic A",
      });

      await adminFs.collection("tenants").doc("tenant-b").set({
        tenantId: "tenant-b",
        ownerUid: "uid-doc-b",
        accountStatus: "active",
        status: "APPROVED",
        clinicName: "Clinic B",
      });

      await adminFs
        .collection("tenants")
        .doc("tenant-a")
        .collection("patients")
        .doc("pat-a1")
        .set({ name: "Patient A1", tenantId: "tenant-a" });

      await adminFs
        .collection("tenants")
        .doc("tenant-b")
        .collection("patients")
        .doc("pat-b1")
        .set({ name: "Patient B1", tenantId: "tenant-b" });

      await adminFs.collection("patients").doc("top-pat-b1").set({
        name: "Top Patient B1",
        tenantId: "tenant-b",
      });

      await adminFs.collection("auditLogs").doc("log-1").set({
        actorUid: "uid-super",
        eventType: "APPROVE_DOCTOR",
        outcome: "SUCCESS",
      });

      await adminFs.collection("systemConfig").doc("bootstrap").set({
        initialized: true,
        superAdminUid: "uid-super",
      });
    });

    const unauthCtx = testEnv.unauthenticatedContext();
    const superCtx = testEnv.authenticatedContext("uid-super", {
      email: "super@noorulqamar.com",
      email_verified: true,
      role: "SUPER_ADMIN",
      accountStatus: "active",
      tenantId: "tenant-superadmin",
    });
    const docACtx = testEnv.authenticatedContext("uid-doc-a", {
      email: "doc.a@clinic.com",
      email_verified: true,
      role: "DOCTOR",
      accountStatus: "active",
      tenantId: "tenant-a",
    });
    const docBCtx = testEnv.authenticatedContext("uid-doc-b", {
      email: "doc.b@clinic.com",
      email_verified: true,
      role: "DOCTOR",
      accountStatus: "active",
      tenantId: "tenant-b",
    });
    const pendingCtx = testEnv.authenticatedContext("uid-doc-pending", {
      email: "pending@clinic.com",
      email_verified: true,
      role: "DOCTOR",
      accountStatus: "pending_approval",
      tenantId: "tenant-pending",
    });
    const unverifiedDocACtx = testEnv.authenticatedContext("uid-doc-a", {
      email: "doc.a@clinic.com",
      email_verified: false,
      role: "DOCTOR",
      accountStatus: "active",
      tenantId: "tenant-a",
    });

    await runCase("Unauthenticated requests are denied on all Firestore collections", async () => {
      const fsUnauth = unauthCtx.firestore();
      await assertFails(fsUnauth.collection("users").doc("uid-doc-a").get());
      await assertFails(fsUnauth.collection("tenants").doc("tenant-a").get());
      await assertFails(
        fsUnauth.collection("tenants").doc("tenant-a").collection("patients").doc("pat-a1").get()
      );
      await assertFails(fsUnauth.collection("auditLogs").doc("log-1").get());
      await assertFails(fsUnauth.collection("systemConfig").doc("bootstrap").get());
    });

    await runCase("Clients cannot write to users, registrationRequests, auditLogs, or systemConfig", async () => {
      for (const ctx of [docACtx, superCtx]) {
        const clientFs = ctx.firestore();
        await assertFails(
          clientFs.collection("users").doc("uid-doc-a").set({ role: "SUPER_ADMIN" })
        );
        await assertFails(
          clientFs.collection("registrationRequests").doc("req-pending").update({ status: "APPROVED" })
        );
        await assertFails(
          clientFs.collection("auditLogs").doc("forged").set({ eventType: "FORGED" })
        );
        await assertFails(clientFs.collection("systemConfig").doc("bootstrap").get());
        await assertFails(
          clientFs.collection("systemConfig").doc("bootstrap").set({ initialized: false })
        );
      }
    });

    await runCase("Pending and unverified doctors are denied clinical tenant access", async () => {
      await assertFails(
        pendingCtx
          .firestore()
          .collection("tenants")
          .doc("tenant-pending")
          .collection("patients")
          .doc("p1")
          .set({ name: "Test" })
      );
      await assertFails(
        unverifiedDocACtx
          .firestore()
          .collection("tenants")
          .doc("tenant-a")
          .collection("patients")
          .doc("pat-a1")
          .get()
      );
    });

    await runCase("Cross-tenant access between Doctor A and Doctor B is blocked", async () => {
      const fsA = docACtx.firestore();
      await assertFails(
        fsA.collection("tenants").doc("tenant-b").collection("patients").doc("pat-b1").get()
      );
      await assertFails(
        fsA
          .collection("tenants")
          .doc("tenant-b")
          .collection("patients")
          .doc("pat-b2")
          .set({ name: "Injected" })
      );
      await assertFails(fsA.collection("patients").doc("top-pat-b1").get());
      await assertFails(
        fsA.collection("patients").doc("top-pat-a-forged").set({ tenantId: "tenant-b" })
      );
    });

    await runCase("Approved Doctor can access own tenant records but cannot self-escalate protected fields", async () => {
      const fsA = docACtx.firestore();
      await assertSucceeds(
        fsA.collection("tenants").doc("tenant-a").collection("patients").doc("pat-a1").get()
      );
      await assertSucceeds(
        fsA
          .collection("tenants")
          .doc("tenant-a")
          .collection("patients")
          .doc("pat-a2")
          .set({ name: "Patient A2", tenantId: "tenant-a" })
      );
      await assertSucceeds(
        fsA.collection("doctorProfiles").doc("uid-doc-a").update({ clinicAddress: "Islamabad" })
      );
      await assertFails(
        fsA.collection("doctorProfiles").doc("uid-doc-a").update({ role: "SUPER_ADMIN" })
      );
      await assertFails(
        fsA.collection("tenants").doc("tenant-a").update({ accountStatus: "suspended" })
      );
    });

    await runCase("Super Admin can read users, registrationRequests, auditLogs, and manage tenant clinical data", async () => {
      const fsSuper = superCtx.firestore();
      await assertSucceeds(fsSuper.collection("users").doc("uid-doc-a").get());
      await assertSucceeds(fsSuper.collection("registrationRequests").doc("req-pending").get());
      await assertSucceeds(fsSuper.collection("auditLogs").doc("log-1").get());
      await assertSucceeds(
        fsSuper.collection("tenants").doc("tenant-b").collection("patients").doc("pat-b1").get()
      );
    });

    await runCase("Default catch-all denies arbitrary Firestore paths", async () => {
      await assertFails(superCtx.firestore().collection("unknownCollection").doc("x").get());
      await assertFails(docACtx.firestore().collection("unknownCollection").doc("x").set({ a: 1 }));
    });

    await runCase("Storage rules enforce tenant ownership, account status, size <= 2MB, and image content-type", async () => {
      const validPng = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
      const oversized = new Uint8Array(2 * 1024 * 1024 + 10);

      // Unauthenticated denied
      await assertFails(
        unauthCtx.storage().ref("clinics/tenant-a/logo.png").put(validPng, { contentType: "image/png" }).then()
      );

      // Pending doctor denied even on own path
      await assertFails(
        pendingCtx
          .storage()
          .ref("doctors/uid-doc-pending/avatar.png")
          .put(validPng, { contentType: "image/png" })
          .then()
      );

      // Doctor A allowed valid image on own tenant & doctor path
      await assertSucceeds(
        docACtx
          .storage()
          .ref("clinics/tenant-a/logo.png")
          .put(validPng, { contentType: "image/png" })
          .then()
      );
      await assertSucceeds(
        docACtx
          .storage()
          .ref("doctors/uid-doc-a/avatar.png")
          .put(validPng, { contentType: "image/png" })
          .then()
      );

      // Doctor A denied cross-tenant upload, invalid MIME, oversized upload, and unknown root path
      await assertFails(
        docACtx
          .storage()
          .ref("clinics/tenant-b/logo.png")
          .put(validPng, { contentType: "image/png" })
          .then()
      );
      await assertFails(
        docACtx
          .storage()
          .ref("clinics/tenant-a/evil.js")
          .put(validPng, { contentType: "application/javascript" })
          .then()
      );
      await assertFails(
        docACtx
          .storage()
          .ref("clinics/tenant-a/huge.png")
          .put(oversized, { contentType: "image/png" })
          .then()
      );
      await assertFails(
        docBCtx
          .storage()
          .ref("clinics/tenant-a/logo.png")
          .getDownloadURL()
      );
      await assertSucceeds(
        superCtx
          .storage()
          .ref("clinics/tenant-b/sig.png")
          .put(validPng, { contentType: "image/png" })
          .then()
      );
    });

    console.log(`\n🔥 FIREBASE EMULATOR RULES TEST RESULTS: ${passed} / 8 SCENARIOS PASSED`);
  } finally {
    await testEnv.cleanup();
  }
}

main().catch((err) => {
  console.error("Firebase Rules test failed:", err);
  process.exit(1);
});
