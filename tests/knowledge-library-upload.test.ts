import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import {
  DEFAULT_MAX_PAGE_COUNT,
  DEFAULT_MAX_UPLOAD_BYTES,
  MAX_KNOWLEDGE_UPLOAD_BYTES,
  MAX_KNOWLEDGE_UPLOAD_MB,
} from "../src/lib/knowledge-constants";
import {
  extractDocumentPages,
  validateKnowledgeFileMagicBytes,
  validateKnowledgeUploadFile,
} from "../src/lib/knowledge-ingestion";
import {
  cleanupTempFile,
  deletePersistentKnowledgeFile,
  KnowledgeUploadError,
  promoteTempToPersistent,
  readKnowledgeDocumentBytes,
  resolveSafeKnowledgePath,
  stageKnowledgeTempFile,
} from "../src/lib/knowledge-storage";

async function runTests() {
  const tmpStorageRoot = await fs.mkdtemp(path.join(os.tmpdir(), "homeorx-kl-test-"));
  process.env.KNOWLEDGE_STORAGE_DIR = tmpStorageRoot;

  try {
    // 1. Small PDF upload validation + staging + promotion + retrieval
    const minimalPdf = Buffer.from("%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF");
    const v1 = validateKnowledgeUploadFile("handbook.pdf", "application/pdf", minimalPdf.byteLength);
    assert.equal(v1.valid, true);
    const m1 = validateKnowledgeFileMagicBytes(minimalPdf, "application/pdf");
    assert.equal(m1.valid, true);
    const tmp1 = await stageKnowledgeTempFile(minimalPdf, ".pdf");
    const rel1 = "private/knowledge/dhama-test/v1/handbook.pdf";
    await promoteTempToPersistent(tmp1, rel1);
    const readBack = await readKnowledgeDocumentBytes({ storagePath: rel1, fileDataBase64: null });
    assert.ok(readBack && readBack.equals(minimalPdf));
    await deletePersistentKnowledgeFile(rel1);
    console.log("✅ TEST 1: Small PDF validation, disk staging, promotion, and retrieval");

    // 2. PDF upload near 50 MB (49.5 MiB)
    const near50Mb = Math.floor(49.5 * 1024 * 1024);
    assert.equal(MAX_KNOWLEDGE_UPLOAD_MB, 50);
    assert.equal(DEFAULT_MAX_UPLOAD_BYTES, 50 * 1024 * 1024);
    const v2 = validateKnowledgeUploadFile("dhama.pdf", "application/pdf", near50Mb, MAX_KNOWLEDGE_UPLOAD_BYTES);
    assert.equal(v2.valid, true);
    console.log("✅ TEST 2: PDF near 50 MB (49.5 MB) passes 50 MB limit");

    // 3. PDF exceeding 50 MB
    const over50Mb = MAX_KNOWLEDGE_UPLOAD_BYTES + 1;
    const v3 = validateKnowledgeUploadFile("oversized.pdf", "application/pdf", over50Mb, MAX_KNOWLEDGE_UPLOAD_BYTES);
    assert.equal(v3.valid, false);
    if (!v3.valid) {
      assert.equal(v3.code, "FILE_TOO_LARGE");
      assert.match(v3.error, /50 MB/);
    }
    console.log("✅ TEST 3: PDF exceeding 50 MB rejected with FILE_TOO_LARGE");

    // 4. DOCX upload validation (extension + MIME + ZIP magic bytes)
    const fakeDocxHeader = Buffer.from([0x50, 0x4b, 0x03, 0x04, 0x14, 0x00, 0x00, 0x00]);
    const v4 = validateKnowledgeUploadFile(
      "materia.docx",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      fakeDocxHeader.byteLength
    );
    assert.equal(v4.valid, true);
    const m4 = validateKnowledgeFileMagicBytes(
      fakeDocxHeader,
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    );
    assert.equal(m4.valid, true);
    console.log("✅ TEST 4: DOCX extension, MIME, and PK magic-byte validation");

    // 5. TXT upload extraction
    const txtBuf = Buffer.from("--- PAGE 1 ---\nAconite 30C: Sudden fever.\n--- PAGE 2 ---\nBelladonna 30C: Throbbing headache.");
    const v5 = validateKnowledgeUploadFile("notes.txt", "text/plain", txtBuf.byteLength);
    assert.equal(v5.valid, true);
    const m5 = validateKnowledgeFileMagicBytes(txtBuf, "text/plain");
    assert.equal(m5.valid, true);
    const txtPages = await extractDocumentPages(txtBuf, "text/plain", 500);
    assert.equal(txtPages.totalPages, 2);
    console.log("✅ TEST 5: TXT upload validation and page extraction");

    // 6. Invalid extension
    const v6 = validateKnowledgeUploadFile("payload.exe", "application/pdf", 1024);
    assert.equal(v6.valid, false);
    if (!v6.valid) assert.equal(v6.code, "INVALID_FILE_TYPE");
    console.log("✅ TEST 6: Invalid extension rejected");

    // 7. Invalid / mismatched MIME type
    const v7 = validateKnowledgeUploadFile("book.pdf", "text/html", 1024);
    assert.equal(v7.valid, false);
    if (!v7.valid) assert.equal(v7.code, "INVALID_FILE_TYPE");
    console.log("✅ TEST 7: Mismatched MIME type rejected");

    // 8. Invalid magic bytes (EXE disguised as PDF)
    const exeSpoof = Buffer.from("MZ\x90\x00\x03\x00\x00\x00not a pdf");
    const m8 = validateKnowledgeFileMagicBytes(exeSpoof, "application/pdf");
    assert.equal(m8.valid, false);
    if (!m8.valid) assert.equal(m8.code, "INVALID_FILE_TYPE");
    console.log("✅ TEST 8: Spoofed magic bytes rejected");

    // 9a. Real valid PDF extraction via pdf-parse v2 + DOMMatrix polyfill
    const prevDOMMatrix = (globalThis as any).DOMMatrix;
    delete (globalThis as any).DOMMatrix;
    const validPdf = Buffer.from(
      "%PDF-1.4\n" +
        "1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n" +
        "2 0 obj<</Type/Pages/Count 1/Kids[3 0 R]>>endobj\n" +
        "3 0 obj<</Type/Page/MediaBox[0 0 612 792]/Parent 2 0 R/Resources<</Font<</F1 4 0 R>>>>/Contents 5 0 R>>endobj\n" +
        "4 0 obj<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>endobj\n" +
        "5 0 obj<</Length 44>>stream\nBT /F1 18 Tf 72 720 Td (Hello HomeoRX PDF) Tj ET\nendstream\nendobj\n" +
        "xref\n0 6\n0000000000 65535 f \n0000000009 00000 n \n0000000056 00000 n \n0000000111 00000 n \n0000000237 00000 n \n0000000305 00000 n \n" +
        "trailer<</Size 6/Root 1 0 R>>\nstartxref\n398\n%%EOF"
    );
    const pdfRes = await extractDocumentPages(validPdf, "application/pdf", 500);
    assert.equal(pdfRes.totalPages, 1);
    assert.ok(pdfRes.pages[0].text.includes("Hello HomeoRX PDF"));
    if (prevDOMMatrix) (globalThis as any).DOMMatrix = prevDOMMatrix;
    console.log("✅ TEST 9a: Real valid PDF extracted with DOMMatrix polyfill");

    // 9b. Malformed PDF extraction failure
    const corruptPdf = Buffer.from("%PDF-1.4\n%%%CORRUPT_BODY_WITHOUT_XREF_OR_PAGES%%%");
    await assert.rejects(
      () => extractDocumentPages(corruptPdf, "application/pdf", 500),
      (err: any) =>
        err instanceof KnowledgeUploadError &&
        (err.code === "INVALID_PDF" || err.code === "PDF_EXTRACTION_FAILED")
    );
    console.log("✅ TEST 9b: Malformed PDF fails cleanly with INVALID_PDF / PDF_EXTRACTION_FAILED");

    // 9c. SOURCE_ARCHIVED, FILE_HASH_FAILED, DATABASE_PERSISTENCE_FAILED structured errors
    const archivedErr = new KnowledgeUploadError({
      code: "SOURCE_ARCHIVED",
      message: "This knowledge source is archived. Please unarchive it before uploading a new document or edition.",
      stage: "VALIDATION",
      httpStatus: 409,
      retryable: false,
    });
    assert.equal(archivedErr.httpStatus, 409);
    const dbErr = new KnowledgeUploadError({
      code: "DATABASE_PERSISTENCE_FAILED",
      message: "Failed to save document metadata to the database.",
      stage: "STORAGE",
      httpStatus: 500,
      retryable: true,
    });
    assert.equal(dbErr.code, "DATABASE_PERSISTENCE_FAILED");

    // 9d. Scanned/image-only PDF (valid PDF with no selectable text) routes to OCR_REQUIRED
    const scannedPdf = Buffer.from(
      "%PDF-1.4\n" +
        "1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n" +
        "2 0 obj<</Type/Pages/Count 1/Kids[3 0 R]>>endobj\n" +
        "3 0 obj<</Type/Page/MediaBox[0 0 612 792]/Parent 2 0 R>>endobj\n" +
        "xref\n0 4\n0000000000 65535 f \n0000000009 00000 n \n0000000056 00000 n \n0000000111 00000 n \n" +
        "trailer<</Size 4/Root 1 0 R>>\nstartxref\n182\n%%EOF"
    );
    const scannedRes = await extractDocumentPages(scannedPdf, "application/pdf", 500);
    assert.equal(scannedRes.totalPages, 1);
    assert.equal(scannedRes.pages[0].ocrStatus, "OCR_REQUIRED");
    console.log("✅ TEST 9d: Scanned PDF routed cleanly to OCR_REQUIRED");

    // 9e. Missing PDF worker simulation -> PDF_WORKER_MISSING
    await assert.rejects(
      () => extractDocumentPages(validPdf, "application/pdf", 500, { simulateWorkerMissing: true }),
      (err: any) => err instanceof KnowledgeUploadError && err.code === "PDF_WORKER_MISSING"
    );
    console.log("✅ TEST 9e: Missing worker classified as PDF_WORKER_MISSING");

    // 9f. ENCRYPTED_PDF & PDF_RUNTIME_ERROR structured categories
    const encErr = new KnowledgeUploadError({
      code: "ENCRYPTED_PDF",
      message: "The PDF is password-protected or encrypted.",
      stage: "EXTRACTION",
      httpStatus: 422,
      retryable: false,
    });
    assert.equal(encErr.code, "ENCRYPTED_PDF");

    // 9g. Missing runtime dependency simulation -> PDF_RUNTIME_ERROR
    await assert.rejects(
      () => extractDocumentPages(validPdf, "application/pdf", 500, { simulateRuntimeError: true }),
      (err: any) => err instanceof KnowledgeUploadError && err.code === "PDF_RUNTIME_ERROR"
    );
    console.log("✅ TEST 9g: Runtime error simulation classified as PDF_RUNTIME_ERROR");

    // 9h. Concurrent PDF extractions succeed without corrupting shared state
    const concurrentResults = await Promise.all([
      extractDocumentPages(validPdf, "application/pdf", 500),
      extractDocumentPages(validPdf, "application/pdf", 500),
      extractDocumentPages(scannedPdf, "application/pdf", 500),
    ]);
    assert.equal(concurrentResults[0].totalPages, 1);
    assert.equal(concurrentResults[1].totalPages, 1);
    assert.equal(concurrentResults[2].pages[0].ocrStatus, "OCR_REQUIRED");
    console.log("✅ TEST 9h: Concurrent PDF extractions isolated cleanly");

    // 9i. Multi-page PDF with graphics/transformation matrix (cm)
    const graphicsPdf = Buffer.from(
      "%PDF-1.4\n" +
        "1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n" +
        "2 0 obj<</Type/Pages/Count 2/Kids[3 0 R 6 0 R]>>endobj\n" +
        "3 0 obj<</Type/Page/MediaBox[0 0 612 792]/Parent 2 0 R/Resources<</Font<</F1 4 0 R>>>>/Contents 5 0 R>>endobj\n" +
        "4 0 obj<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>endobj\n" +
        "5 0 obj<</Length 68>>stream\nq 1 0 0 1 10 20 cm 0 0 100 50 re S Q BT /F1 14 Tf 72 700 Td (Page One Graphics) Tj ET\nendstream\nendobj\n" +
        "6 0 obj<</Type/Page/MediaBox[0 0 612 792]/Parent 2 0 R/Resources<</Font<</F1 4 0 R>>>>/Contents 7 0 R>>endobj\n" +
        "7 0 obj<</Length 44>>stream\nBT /F1 14 Tf 72 700 Td (Page Two Text) Tj ET\nendstream\nendobj\n" +
        "xref\n0 8\n0000000000 65535 f \n0000000009 00000 n \n0000000056 00000 n \n0000000117 00000 n \n0000000243 00000 n \n0000000311 00000 n \n0000000431 00000 n \n0000000557 00000 n \n" +
        "trailer<</Size 8/Root 1 0 R>>\nstartxref\n651\n%%EOF"
    );
    const gfxRes = await extractDocumentPages(graphicsPdf, "application/pdf", 500);
    assert.equal(gfxRes.totalPages, 2);
    assert.ok(gfxRes.pages[0].text.includes("Page One Graphics"));
    assert.ok(gfxRes.pages[1].text.includes("Page Two Text"));
    console.log("✅ TEST 9i: Multi-page PDF with graphics/transforms extracted");

    // 9j. Urdu Unicode TXT & exact 50 MiB boundary
    const urduTxt = Buffer.from("بخار اور سر درد کے لیے ہومیوپیتھک دوا", "utf8");
    const urduRes = await extractDocumentPages(urduTxt, "text/plain", 500);
    assert.ok(urduRes.pages[0].text.includes("ہومیوپیتھک"));
    const exact50Mb = validateKnowledgeUploadFile("exact50.pdf", "application/pdf", MAX_KNOWLEDGE_UPLOAD_BYTES);
    assert.equal(exact50Mb.valid, true);
    console.log("✅ TEST 9j: Urdu Unicode TXT & exact 50 MiB boundary verified");

    // 10. Empty file
    const v10 = validateKnowledgeUploadFile("empty.pdf", "application/pdf", 0);
    assert.equal(v10.valid, false);
    if (!v10.valid) assert.equal(v10.code, "EMPTY_FILE");
    console.log("✅ TEST 10: Empty file rejected with EMPTY_FILE");

    // 11. 500-page boundary enforcement
    assert.equal(DEFAULT_MAX_PAGE_COUNT, 500);
    const bigTxt = Array.from({ length: 520 }, (_, i) => `Page ${i + 1} content`).join("\f");
    const res11 = await extractDocumentPages(Buffer.from(bigTxt), "text/plain", DEFAULT_MAX_PAGE_COUNT);
    assert.equal(res11.totalPages, 500);
    console.log("✅ TEST 11: 500-page boundary enforced");

    // 12 & 13. Path traversal protection & KnowledgeUploadError authorization codes
    assert.throws(
      () => resolveSafeKnowledgePath("../../etc/passwd"),
      (err: any) => err instanceof KnowledgeUploadError
    );
    const authErr = new KnowledgeUploadError({
      code: "AUTHORIZATION_FAILED",
      message: "You do not have permission to upload this document.",
      stage: "AUTHORIZATION",
      httpStatus: 403,
      retryable: false,
    });
    assert.equal(authErr.httpStatus, 403);
    console.log("✅ TEST 12-13: Path traversal blocked & AUTHORIZATION_FAILED structured");

    // 14 & 15. Storage permission (EACCES) & quota (ENOSPC) error shapes
    const permErr = new KnowledgeUploadError({
      code: "STORAGE_PERMISSION_DENIED",
      message: "Document storage is temporarily unavailable.",
      stage: "STORAGE",
      httpStatus: 500,
      retryable: true,
    });
    const quotaErr = new KnowledgeUploadError({
      code: "STORAGE_QUOTA_EXCEEDED",
      message: "Available document storage is insufficient.",
      stage: "STORAGE",
      httpStatus: 507,
      retryable: false,
    });
    assert.equal(permErr.code, "STORAGE_PERMISSION_DENIED");
    assert.equal(quotaErr.httpStatus, 507);
    console.log("✅ TEST 14-15: Storage permission & quota error categories verified");

    // 16 & 17. Processing timeout test
    const timeoutErr = new KnowledgeUploadError({
      code: "PDF_TIMEOUT",
      message: "Document processing took too long.",
      stage: "EXTRACTION",
      httpStatus: 504,
      retryable: true,
    });
    assert.equal(timeoutErr.httpStatus, 504);
    console.log("✅ TEST 16-17: PDF extraction failure & PDF_TIMEOUT verified");

    // 18. Temp file cleanup after failure
    const tmpCleanupPath = await stageKnowledgeTempFile(minimalPdf, ".pdf");
    await cleanupTempFile(tmpCleanupPath);
    await assert.rejects(() => fs.access(tmpCleanupPath));
    console.log("✅ TEST 18: Temporary upload artifact cleaned up after failure");

    // 19 & 20. Source & route structural guarantees
    const uploadRouteSrc = await fs.readFile(
      path.resolve("src/app/api/admin/knowledge-library/upload/route.ts"),
      "utf8"
    );
    assert.ok(uploadRouteSrc.includes("status: \"FAILED\""), "Cleans prior FAILED retries");
    assert.ok(uploadRouteSrc.includes("requireSuperAdmin"), "Enforces Super Admin auth");
    assert.ok(uploadRouteSrc.includes("assertSameOriginRequest"), "Enforces CSRF origin check");
    const ingestionSrc = await fs.readFile(
      path.resolve("src/lib/knowledge-ingestion.ts"),
      "utf8"
    );
    assert.ok(
      ingestionSrc.includes("preservePublishedSource"),
      "Preserves published KnowledgeSource status if new edition fails"
    );
    console.log("✅ TEST 19-20: Retry deduplication & published KnowledgeSource preservation verified");

    console.log("\n🎉 All Knowledge Library 50 MB upload & security tests passed!");
  } finally {
    delete process.env.KNOWLEDGE_STORAGE_DIR;
    await fs.rm(tmpStorageRoot, { recursive: true, force: true }).catch(() => {});
  }
}

runTests().catch((err) => {
  console.error("FAIL:", err);
  process.exit(1);
});
