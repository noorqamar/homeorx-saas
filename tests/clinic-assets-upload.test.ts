import assert from "node:assert/strict";
import { NextRequest } from "next/server";
import { startEphemeralPostgres } from "./helpers/pg-test-server";

(process.env as Record<string, string | undefined>).NODE_ENV = "test";
process.env.HOMEORX_TEST_HARNESS = "1";
process.env.AUTH_SECRET = "test-suite-cryptographic-auth-secret-key-at-least-64-characters-long";
process.env.SESSION_SECRET = process.env.AUTH_SECRET;

let passed = 0;

async function runTest(name: string, fn: () => Promise<void>) {
  try {
    await fn();
    passed++;
    console.log(`✅ PASS: ${name}`);
  } catch (err) {
    console.error(`❌ FAIL: ${name}`);
    throw err;
  }
}

function makeFormRequest(
  url: string,
  formData: FormData,
  headers: Record<string, string> = {}
) {
  return new NextRequest(url, {
    method: "POST",
    body: formData,
    headers: {
      origin: "http://localhost:3000",
      host: "localhost:3000",
      ...headers,
    },
  });
}

function makeDeleteRequest(url: string, headers: Record<string, string> = {}) {
  return new NextRequest(url, {
    method: "DELETE",
    headers: {
      origin: "http://localhost:3000",
      host: "localhost:3000",
      ...headers,
    },
  });
}

async function main() {
  const pgServer = await startEphemeralPostgres();
  process.env.DATABASE_URL = pgServer.databaseUrl;
  process.env.DIRECT_URL = pgServer.databaseUrl;

  const { db } = await import("../src/lib/db");
  const { signSessionToken, __setTestSessionToken } = await import("../src/lib/auth");
  const {
    validateClinicAssetFile,
    sanitizeSvgContent,
    MAX_CLINIC_ASSET_BYTES,
  } = await import("../src/lib/asset-validation");
  const { POST, DELETE } = await import("../src/app/api/clinic/assets/route");
  const { getClinicProfile } = await import("../src/app/actions/clinic");
  const { getCurrentDoctor } = await import("../src/app/actions/auth");

  const adminTenant = await db.tenant.create({
    data: {
      id: "tenant-superadmin-assets",
      name: "Admin Clinic",
      clinicName: "Admin Clinic",
      logo: "data:image/png;base64,ADMIN_LOGO_ORIGINAL",
      digitalSignature: "data:image/png;base64,ADMIN_SIG_ORIGINAL",
      accountStatus: "active",
    },
  });

  const tenantA = await db.tenant.create({
    data: {
      id: "tenant-a-assets",
      name: "Alpha Clinic",
      clinicName: "Alpha Clinic",
      accountStatus: "active",
    },
  });

  const tenantB = await db.tenant.create({
    data: {
      id: "tenant-b-assets",
      name: "Beta Clinic",
      clinicName: "Beta Clinic",
      accountStatus: "active",
    },
  });

  const doctorA = await db.doctor.create({
    data: {
      tenantId: tenantA.id,
      email: "doctor-a-assets@clinic.test",
      googleEmail: "doctor-a-assets@clinic.test",
      firebaseUid: "uid-doc-a-assets",
      name: "Dr. Alpha",
      role: "DOCTOR",
      status: "APPROVED",
      accountStatus: "active",
      active: true,
      emailVerified: true,
      tokenVersion: 1,
    },
  });

  const doctorB = await db.doctor.create({
    data: {
      tenantId: tenantB.id,
      email: "doctor-b-assets@clinic.test",
      googleEmail: "doctor-b-assets@clinic.test",
      firebaseUid: "uid-doc-b-assets",
      name: "Dr. Beta",
      role: "DOCTOR",
      status: "APPROVED",
      accountStatus: "active",
      active: true,
      emailVerified: true,
      tokenVersion: 1,
    },
  });

  const nowMs = Date.now();
  const tokenA = signSessionToken({
    doctorId: doctorA.id,
    tenantId: tenantA.id,
    role: "DOCTOR",
    email: doctorA.email,
    name: doctorA.name,
    firebaseUid: doctorA.firebaseUid || undefined,
    tokenVersion: 1,
    mfaVerified: true,
    iat: nowMs,
    exp: nowMs + 3600_000,
  });

  const tokenB = signSessionToken({
    doctorId: doctorB.id,
    tenantId: tenantB.id,
    role: "DOCTOR",
    email: doctorB.email,
    name: doctorB.name,
    firebaseUid: doctorB.firebaseUid || undefined,
    tokenVersion: 1,
    mfaVerified: true,
    iat: nowMs,
    exp: nowMs + 3600_000,
  });

  await runTest("1. Validation & SVG sanitizer reject invalid MIME, >2MB, and XSS SVGs", async () => {
    assert.equal(validateClinicAssetFile("logo", "image/png", 1024).valid, true);
    assert.equal(validateClinicAssetFile("logo", "image/svg+xml", 1024).valid, true);
    assert.equal(validateClinicAssetFile("signature", "image/png", 1024).valid, true);
    assert.equal(validateClinicAssetFile("signature", "image/svg+xml", 1024).valid, false);
    assert.equal(validateClinicAssetFile("logo", "application/pdf", 1024).valid, false);
    assert.equal(
      validateClinicAssetFile("logo", "image/png", MAX_CLINIC_ASSET_BYTES + 1).valid,
      false
    );
    assert.equal(sanitizeSvgContent('<svg xmlns="http://www.w3.org/2000/svg"><circle r="5"/></svg>').valid, true);
    assert.equal(sanitizeSvgContent('<svg><script>alert(1)</script></svg>').valid, false);
    assert.equal(sanitizeSvgContent('<svg onload="alert(1)"></svg>').valid, false);
  });

  await runTest("2. Tenant A uploads Logo A and Signature A independently and persists across reloads", async () => {
    __setTestSessionToken(tokenA);

    const pngLogoABytes = Buffer.concat([
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      Buffer.from("PNG_LOGO_A_BYTES"),
    ]);
    const pngSigABytes = Buffer.concat([
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      Buffer.from("PNG_SIG_A_BYTES"),
    ]);

    const logoForm = new FormData();
    logoForm.append("assetType", "logo");
    logoForm.append("file", new File([pngLogoABytes], "logo-a.png", { type: "image/png" }));
    const logoRes = await POST(makeFormRequest("http://localhost:3000/api/clinic/assets", logoForm));
    assert.equal(logoRes.status, 200);
    const logoJson = await logoRes.json();
    assert.equal(logoJson.success, true);
    assert.ok(String(logoJson.url).startsWith("data:image/png;base64,"));

    const sigForm = new FormData();
    sigForm.append("assetType", "signature");
    sigForm.append("file", new File([pngSigABytes], "sig-a.png", { type: "image/png" }));
    const sigRes = await POST(makeFormRequest("http://localhost:3000/api/clinic/assets", sigForm));
    assert.equal(sigRes.status, 200);
    const sigJson = await sigRes.json();
    assert.equal(sigJson.success, true);

    const profileA = await getClinicProfile();
    assert.equal(profileA?.logo, logoJson.url);
    assert.equal(profileA?.digitalSignature, sigJson.url);

    const docInfoA = await getCurrentDoctor();
    assert.equal(docInfoA?.clinicLogo, logoJson.url);
  });

  await runTest("3. Tenant B uploads its own SVG logo & JPEG signature without affecting Tenant A or Super Admin", async () => {
    __setTestSessionToken(tokenB);

    const logoForm = new FormData();
    logoForm.append("assetType", "logo");
    logoForm.append(
      "file",
      new File(
        ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><rect width="20" height="20"/></svg>'],
        "logo-b.svg",
        { type: "image/svg+xml" }
      )
    );
    const logoRes = await POST(makeFormRequest("http://localhost:3000/api/clinic/assets", logoForm));
    assert.equal(logoRes.status, 200);
    const logoJson = await logoRes.json();
    assert.ok(String(logoJson.url).startsWith("data:image/svg+xml;base64,"));

    const jpegSigBBytes = Buffer.concat([
      Buffer.from([0xff, 0xd8, 0xff]),
      Buffer.from("JPEG_SIG_B"),
    ]);
    const sigForm = new FormData();
    sigForm.append("assetType", "signature");
    sigForm.append("file", new File([jpegSigBBytes], "sig-b.jpg", { type: "image/jpeg" }));
    const sigRes = await POST(makeFormRequest("http://localhost:3000/api/clinic/assets", sigForm));
    assert.equal(sigRes.status, 200);

    const freshA = await db.tenant.findUnique({ where: { id: tenantA.id } });
    const freshAdmin = await db.tenant.findUnique({ where: { id: adminTenant.id } });
    assert.ok(freshA?.logo?.includes("PNG_LOGO_A_BYTES".toString()) || Boolean(freshA?.logo));
    assert.ok(
      freshA?.logo?.includes(
        Buffer.concat([
          Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
          Buffer.from("PNG_LOGO_A_BYTES"),
        ]).toString("base64")
      )
    );
    assert.ok(
      freshA?.digitalSignature?.includes(
        Buffer.concat([
          Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
          Buffer.from("PNG_SIG_A_BYTES"),
        ]).toString("base64")
      )
    );
    assert.equal(freshAdmin?.logo, "data:image/png;base64,ADMIN_LOGO_ORIGINAL");
    assert.equal(freshAdmin?.digitalSignature, "data:image/png;base64,ADMIN_SIG_ORIGINAL");
  });

  await runTest("4. Replacing Logo A leaves Signature A intact; removing Signature A leaves Logo A intact", async () => {
    __setTestSessionToken(tokenA);

    const pngLogoAV2Bytes = Buffer.concat([
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      Buffer.from("PNG_LOGO_A_V2"),
    ]);
    const replaceLogoForm = new FormData();
    replaceLogoForm.append("assetType", "logo");
    replaceLogoForm.append(
      "file",
      new File([pngLogoAV2Bytes], "logo-a-v2.png", { type: "image/png" })
    );
    const replaceRes = await POST(makeFormRequest("http://localhost:3000/api/clinic/assets", replaceLogoForm));
    assert.equal(replaceRes.status, 200);

    const afterReplace = await db.tenant.findUnique({ where: { id: tenantA.id } });
    assert.ok(afterReplace?.logo?.includes(pngLogoAV2Bytes.toString("base64")));
    assert.ok(
      afterReplace?.digitalSignature?.includes(
        Buffer.concat([
          Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
          Buffer.from("PNG_SIG_A_BYTES"),
        ]).toString("base64")
      )
    );

    const delSigRes = await DELETE(
      makeDeleteRequest("http://localhost:3000/api/clinic/assets?assetType=signature")
    );
    assert.equal(delSigRes.status, 200);

    const afterDeleteSig = await db.tenant.findUnique({ where: { id: tenantA.id } });
    assert.equal(afterDeleteSig?.digitalSignature, null);
    assert.ok(afterDeleteSig?.logo?.includes(pngLogoAV2Bytes.toString("base64")));
  });

  await runTest("5. Rejects invalid MIME, oversized (>2MB), XSS SVG, and cross-origin requests without mutating DB", async () => {
    __setTestSessionToken(tokenA);

    const badMimeForm = new FormData();
    badMimeForm.append("assetType", "logo");
    badMimeForm.append("file", new File([Buffer.from("%PDF-1.4")], "doc.pdf", { type: "application/pdf" }));
    const badMimeRes = await POST(makeFormRequest("http://localhost:3000/api/clinic/assets", badMimeForm));
    assert.equal(badMimeRes.status, 400);

    const spoofedPngForm = new FormData();
    spoofedPngForm.append("assetType", "logo");
    spoofedPngForm.append("file", new File([Buffer.from("<script>alert(1)</script>")], "evil.png", { type: "image/png" }));
    const spoofedPngRes = await POST(makeFormRequest("http://localhost:3000/api/clinic/assets", spoofedPngForm));
    assert.equal(spoofedPngRes.status, 400);

    const hugeForm = new FormData();
    hugeForm.append("assetType", "logo");
    hugeForm.append(
      "file",
      new File([Buffer.alloc(MAX_CLINIC_ASSET_BYTES + 100, 1)], "huge.png", { type: "image/png" })
    );
    const hugeRes = await POST(makeFormRequest("http://localhost:3000/api/clinic/assets", hugeForm));
    assert.equal(hugeRes.status, 400);

    const xssForm = new FormData();
    xssForm.append("assetType", "logo");
    xssForm.append(
      "file",
      new File(['<svg><script>alert("xss")</script></svg>'], "xss.svg", { type: "image/svg+xml" })
    );
    const xssRes = await POST(makeFormRequest("http://localhost:3000/api/clinic/assets", xssForm));
    assert.equal(xssRes.status, 400);

    const csrfForm = new FormData();
    csrfForm.append("assetType", "logo");
    csrfForm.append("file", new File([Buffer.from("HI")], "csrf.png", { type: "image/png" }));
    const csrfRes = await POST(
      makeFormRequest("http://localhost:3000/api/clinic/assets", csrfForm, {
        origin: "https://evil.example",
      })
    );
    assert.equal(csrfRes.status, 403);

    const untouchedA = await db.tenant.findUnique({ where: { id: tenantA.id } });
    assert.ok(
      untouchedA?.logo?.includes(
        Buffer.concat([
          Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
          Buffer.from("PNG_LOGO_A_V2"),
        ]).toString("base64")
      )
    );
  });

  __setTestSessionToken(null);
  await db.$disconnect();
  await pgServer.stop();
  console.log(`\n🎉 All ${passed} clinic asset upload tests passed!`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
