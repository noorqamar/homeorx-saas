import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { db } from "./db";
import { slugifyKnowledgeText } from "./knowledge-library-migration";
import {
  DEFAULT_MAX_PAGE_COUNT,
  DEFAULT_MAX_UPLOAD_BYTES,
  MAX_KNOWLEDGE_UPLOAD_BYTES,
  MAX_KNOWLEDGE_UPLOAD_MB,
  PDF_EXTRACTION_TIMEOUT_MS,
  SUPPORTED_SOURCE_TYPES,
  type KnowledgeUploadErrorCode,
} from "./knowledge-constants";
import { KnowledgeUploadError } from "./knowledge-storage";

export {
  DEFAULT_MAX_PAGE_COUNT,
  DEFAULT_MAX_UPLOAD_BYTES,
  MAX_KNOWLEDGE_UPLOAD_BYTES,
  MAX_KNOWLEDGE_UPLOAD_MB,
  PDF_EXTRACTION_TIMEOUT_MS,
  SUPPORTED_SOURCE_TYPES,
};

export const ALLOWED_INGESTION_MIMES = new Set([
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "text/plain",
]);

const EXTENSION_TO_MIME: Record<string, string> = {
  ".pdf": "application/pdf",
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".txt": "text/plain",
};

export function validateKnowledgeUploadFile(
  fileName: string,
  mimeType: string,
  byteLength: number,
  maxBytes = DEFAULT_MAX_UPLOAD_BYTES
):
  | { valid: true; normalizedMime: string; extension: string }
  | { valid: false; error: string; code: KnowledgeUploadErrorCode } {
  const lowerName = (fileName || "").trim().toLowerCase();
  const extMatch = /\.[a-z0-9]+$/i.exec(lowerName);
  const ext = extMatch ? extMatch[0].toLowerCase() : "";
  const expectedMimeForExt = EXTENSION_TO_MIME[ext];

  if (!expectedMimeForExt) {
    return {
      valid: false,
      code: "INVALID_FILE_TYPE",
      error: "Only supported PDF, DOCX and TXT documents are allowed.",
    };
  }

  let normalizedMime = (mimeType || "").trim().toLowerCase();
  if (!normalizedMime || normalizedMime === "application/octet-stream") {
    normalizedMime = expectedMimeForExt;
  }

  if (!ALLOWED_INGESTION_MIMES.has(normalizedMime) || normalizedMime !== expectedMimeForExt) {
    return {
      valid: false,
      code: "INVALID_FILE_TYPE",
      error: "Only supported PDF, DOCX and TXT documents are allowed.",
    };
  }

  if (!Number.isFinite(byteLength) || byteLength <= 0) {
    return {
      valid: false,
      code: "EMPTY_FILE",
      error: "Uploaded file is empty.",
    };
  }

  if (byteLength > maxBytes) {
    const maxMb = Math.round((maxBytes / (1024 * 1024)) * 10) / 10;
    return {
      valid: false,
      code: "FILE_TOO_LARGE",
      error: `File exceeds the maximum allowed size of ${maxMb} MB.`,
    };
  }

  return { valid: true, normalizedMime, extension: ext };
}

export function validateKnowledgeFileMagicBytes(
  buffer: Buffer,
  normalizedMime: string
): { valid: true } | { valid: false; error: string; code: KnowledgeUploadErrorCode } {
  if (!buffer || buffer.byteLength === 0) {
    return {
      valid: false,
      code: "EMPTY_FILE",
      error: "Uploaded file is empty.",
    };
  }

  if (normalizedMime === "application/pdf") {
    const hasPdfHeader =
      buffer.byteLength >= 5 &&
      buffer[0] === 0x25 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x44 &&
      buffer[3] === 0x46 &&
      buffer[4] === 0x2d;
    if (!hasPdfHeader) {
      return {
        valid: false,
        code: "INVALID_FILE_TYPE",
        error: "Invalid PDF signature. Only valid PDF, DOCX and TXT documents are allowed.",
      };
    }
    return { valid: true };
  }

  if (
    normalizedMime ===
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  ) {
    const hasZipHeader =
      buffer.byteLength >= 4 &&
      buffer[0] === 0x50 &&
      buffer[1] === 0x4b &&
      buffer[2] === 0x03 &&
      buffer[3] === 0x04;
    if (!hasZipHeader) {
      return {
        valid: false,
        code: "INVALID_FILE_TYPE",
        error: "Invalid DOCX signature. Only valid PDF, DOCX and TXT documents are allowed.",
      };
    }
    return { valid: true };
  }

  if (normalizedMime === "text/plain") {
    const sample = buffer.subarray(0, Math.min(buffer.byteLength, 8192));
    if (sample.includes(0x00)) {
      return {
        valid: false,
        code: "INVALID_FILE_TYPE",
        error: "Binary content is not allowed in TXT documents.",
      };
    }
    try {
      new TextDecoder("utf-8", { fatal: true }).decode(sample);
    } catch {
      return {
        valid: false,
        code: "INVALID_FILE_TYPE",
        error: "TXT document must be valid UTF-8 text.",
      };
    }
    return { valid: true };
  }

  return {
    valid: false,
    code: "INVALID_FILE_TYPE",
    error: "Only supported PDF, DOCX and TXT documents are allowed.",
  };
}

export function computeFileSha256(buffer: Buffer): string {
  return crypto.createHash("sha256").update(buffer).digest("hex");
}

export interface ExtractedPageContent {
  pageNumber: number;
  text: string;
  ocrStatus: "NONE" | "OCR_REQUIRED" | "OCR_COMPLETED" | "FAILED";
  errorMessage?: string;
}

async function withBoundedTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<T>((_resolve, reject) => {
        timer = setTimeout(() => {
          reject(
            new KnowledgeUploadError({
              code: "PDF_TIMEOUT",
              message: "Document processing took too long.",
              stage: "EXTRACTION",
              httpStatus: 504,
              retryable: true,
            })
          );
        }, timeoutMs);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export function ensurePdfJsPolyfills() {
  const applyTo = (target: any) => {
    if (!target) return;
    if (typeof target.DOMMatrix === "undefined") {
      class DOMMatrixPolyfill {
        a = 1;
        b = 0;
        c = 0;
        d = 1;
        e = 0;
        f = 0;
        is2D = true;
        isIdentity = true;
        constructor(init?: any) {
          if (Array.isArray(init) && init.length >= 6) {
            [this.a, this.b, this.c, this.d, this.e, this.f] = init;
          } else if (init && typeof init === "object") {
            this.a = Number(init.a ?? 1);
            this.b = Number(init.b ?? 0);
            this.c = Number(init.c ?? 0);
            this.d = Number(init.d ?? 1);
            this.e = Number(init.e ?? 0);
            this.f = Number(init.f ?? 0);
          }
          this.isIdentity =
            this.a === 1 && this.b === 0 && this.c === 0 && this.d === 1 && this.e === 0 && this.f === 0;
        }
        static fromMatrix(other?: any) {
          return new DOMMatrixPolyfill(other);
        }
        static fromFloat32Array(arr: Float32Array) {
          return new DOMMatrixPolyfill(Array.from(arr));
        }
        static fromFloat64Array(arr: Float64Array) {
          return new DOMMatrixPolyfill(Array.from(arr));
        }
        multiply(other: any) {
          const m = other || { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
          return new DOMMatrixPolyfill([
            this.a * m.a + this.c * m.b,
            this.b * m.a + this.d * m.b,
            this.a * m.c + this.c * m.d,
            this.b * m.c + this.d * m.d,
            this.a * m.e + this.c * m.f + this.e,
            this.b * m.e + this.d * m.f + this.f,
          ]);
        }
        multiplySelf(other: any) {
          const next = this.multiply(other);
          this.a = next.a; this.b = next.b; this.c = next.c; this.d = next.d; this.e = next.e; this.f = next.f;
          return this;
        }
        preMultiplySelf(other: any) {
          const m = new DOMMatrixPolyfill(other);
          const next = m.multiply(this);
          this.a = next.a; this.b = next.b; this.c = next.c; this.d = next.d; this.e = next.e; this.f = next.f;
          return this;
        }
        translate(tx = 0, ty = 0) {
          return this.multiply({ a: 1, b: 0, c: 0, d: 1, e: tx, f: ty });
        }
        translateSelf(tx = 0, ty = 0) {
          return this.multiplySelf({ a: 1, b: 0, c: 0, d: 1, e: tx, f: ty });
        }
        scale(sx = 1, sy = sx) {
          return this.multiply({ a: sx, b: 0, c: 0, d: sy, e: 0, f: 0 });
        }
        scaleSelf(sx = 1, sy = sx) {
          return this.multiplySelf({ a: sx, b: 0, c: 0, d: sy, e: 0, f: 0 });
        }
        invertSelf() {
          const det = this.a * this.d - this.b * this.c;
          if (!det) return this;
          const a = this.d / det;
          const b = -this.b / det;
          const c = -this.c / det;
          const d = this.a / det;
          const e = (this.c * this.f - this.d * this.e) / det;
          const f = (this.b * this.e - this.a * this.f) / det;
          this.a = a; this.b = b; this.c = c; this.d = d; this.e = e; this.f = f;
          return this;
        }
      }
      target.DOMMatrix = DOMMatrixPolyfill;
    }
    if (typeof target.ImageData === "undefined") {
      target.ImageData = class ImageDataPolyfill {
        data: Uint8ClampedArray;
        width: number;
        height: number;
        constructor(width: number, height: number) {
          this.width = width;
          this.height = height;
          this.data = new Uint8ClampedArray(width * height * 4);
        }
      };
    }
    if (typeof target.Path2D === "undefined") {
      target.Path2D = class Path2DPolyfill {
        addPath() {}
        closePath() {}
        moveTo() {}
        lineTo() {}
        bezierCurveTo() {}
        quadraticCurveTo() {}
        arc() {}
        rect() {}
      };
    }
  };
  applyTo(globalThis);
  if (typeof global !== "undefined" && global !== globalThis) {
    applyTo(global);
  }
}

// Initialize PDF.js polyfills immediately on module load
ensurePdfJsPolyfills();

async function loadPdfParseModule(): Promise<any> {
  const getBuiltinModule = (process as any).getBuiltinModule;
  if (typeof getBuiltinModule === "function") {
    const mod = getBuiltinModule("module");
    if (mod && typeof mod.createRequire === "function") {
      const req = mod.createRequire(path.join(process.cwd(), "package.json"));
      return req("pdf-parse");
    }
  }
  return await import("pdf-parse");
}

export function verifyExtractionCompleteness(
  pages: ExtractedPageContent[],
  expectedTotalPages: number
): {
  complete: boolean;
  ocrRequiredPages: number;
  extractedTextPages: number;
} {
  if (expectedTotalPages <= 0 || pages.length !== expectedTotalPages) {
    throw new KnowledgeUploadError({
      code: "PDF_TEXT_EXTRACTION_FAILED",
      message: `Incomplete extraction: expected ${expectedTotalPages} page(s), got ${pages.length}.`,
      stage: "EXTRACTION",
      httpStatus: 422,
      retryable: true,
    });
  }
  const seen = new Set<number>();
  let ocrRequiredPages = 0;
  let extractedTextPages = 0;
  for (let i = 0; i < pages.length; i++) {
    const p = pages[i];
    if (p.pageNumber !== i + 1 || seen.has(p.pageNumber)) {
      throw new KnowledgeUploadError({
        code: "PDF_TEXT_EXTRACTION_FAILED",
        message: "Extracted pages failed sequential ordering integrity check.",
        stage: "EXTRACTION",
        httpStatus: 422,
        retryable: true,
      });
    }
    seen.add(p.pageNumber);
    if (p.ocrStatus === "OCR_REQUIRED") {
      ocrRequiredPages++;
    } else {
      extractedTextPages++;
    }
  }
  return {
    complete: ocrRequiredPages === 0,
    ocrRequiredPages,
    extractedTextPages,
  };
}

export function resolvePdfWorkerHref(simulateMissing = false): string {
  if (!simulateMissing) {
    const candidates = [
      path.join(process.cwd(), "node_modules/pdf-parse/dist/pdf-parse/cjs/pdf.worker.mjs"),
      path.join(process.cwd(), "node_modules/pdf-parse/dist/pdf-parse/esm/pdf.worker.mjs"),
      path.join(process.cwd(), "node_modules/pdf-parse/node_modules/pdfjs-dist/legacy/build/pdf.worker.mjs"),
    ];
    for (const candidate of candidates) {
      if (fs.existsSync(candidate)) {
        return pathToFileURL(candidate).href;
      }
    }
  }
  throw new KnowledgeUploadError({
    code: "PDF_WORKER_MISSING",
    message: "PDF processing worker is unavailable on the server.",
    stage: "EXTRACTION",
    httpStatus: 500,
    retryable: true,
  });
}

export async function extractDocumentPages(
  buffer: Buffer,
  mimeType: string,
  maxPages = DEFAULT_MAX_PAGE_COUNT,
  options?: { timeoutMs?: number; simulateWorkerMissing?: boolean; simulateRuntimeError?: boolean }
): Promise<{ pages: ExtractedPageContent[]; totalPages: number }> {
  const timeoutMs = options?.timeoutMs ?? PDF_EXTRACTION_TIMEOUT_MS;

  if (mimeType === "application/pdf") {
    let parser: any = null;
    let res: any = null;
    try {
      if (options?.simulateRuntimeError) {
        throw new ReferenceError("DOMMatrix is not defined");
      }
      ensurePdfJsPolyfills();
      const workerHref = resolvePdfWorkerHref(Boolean(options?.simulateWorkerMissing));

      const pdfParseMod = await loadPdfParseModule();
      const PDFParseCtor = (pdfParseMod as any).PDFParse || (pdfParseMod as any).default?.PDFParse;

      if (typeof PDFParseCtor === "function") {
        if (typeof PDFParseCtor.setWorker === "function") {
          PDFParseCtor.setWorker(workerHref);
        }
        parser = new PDFParseCtor({ data: new Uint8Array(buffer) });
        res = await withBoundedTimeout(
          parser.getText({ first: 1, last: maxPages }),
          timeoutMs
        );
      } else {
        const legacyPdfParse = (pdfParseMod as any).default || pdfParseMod;
        if (typeof legacyPdfParse !== "function") {
          throw new Error("PDF parser module did not export PDFParse or a parser function.");
        }
        const pageTexts: string[] = [];
        const data: any = await withBoundedTimeout(
          legacyPdfParse(buffer, {
            max: maxPages,
            pagerender: async (pageData: any) => {
              const textContent = await pageData.getTextContent();
              const strings = (textContent.items || []).map((item: any) => item.str || "");
              const joined = strings.join(" ").replace(/\s+/g, " ").trim();
              pageTexts.push(joined);
              return joined;
            },
          }),
          timeoutMs
        );
        res = {
          total: Number(data?.numpages || pageTexts.length),
          pages: pageTexts.map((text, idx) => ({ num: idx + 1, text })),
        };
      }
    } catch (err: any) {
      if (err instanceof KnowledgeUploadError) throw err;
      const errName = String(err?.name || "");
      const errMsg = String(err?.message || "");
      console.error("[KnowledgeIngestion] PDF extraction failed:", errName, errMsg);

      if (errName === "PasswordException" || /password|encrypted/i.test(errMsg)) {
        throw new KnowledgeUploadError({
          code: "ENCRYPTED_PDF",
          message: "The PDF is password-protected or encrypted. Please upload an unlocked PDF.",
          stage: "EXTRACTION",
          httpStatus: 422,
          retryable: false,
        });
      }
      if (errName === "InvalidPDFException" || errName === "FormatError" || /invalid pdf|corrupt/i.test(errMsg)) {
        throw new KnowledgeUploadError({
          code: "INVALID_PDF",
          message: "The PDF file appears invalid or corrupted. Please verify the document.",
          stage: "EXTRACTION",
          httpStatus: 422,
          retryable: false,
        });
      }
      if (/worker/i.test(errMsg)) {
        throw new KnowledgeUploadError({
          code: "PDF_WORKER_MISSING",
          message: "PDF processing worker failed to initialize on the server.",
          stage: "EXTRACTION",
          httpStatus: 500,
          retryable: true,
        });
      }
      if (errName === "ReferenceError" || /DOMMatrix|ImageData|Path2D/i.test(errMsg)) {
        throw new KnowledgeUploadError({
          code: "PDF_RUNTIME_ERROR",
          message: "PDF runtime initialization error occurred on the server.",
          stage: "EXTRACTION",
          httpStatus: 500,
          retryable: true,
        });
      }
      throw new KnowledgeUploadError({
        code: "PDF_TEXT_EXTRACTION_FAILED",
        message: "The PDF text could not be extracted. Please verify the document.",
        stage: "EXTRACTION",
        httpStatus: 422,
        retryable: false,
      });
    } finally {
      if (parser && typeof parser.destroy === "function") {
        await parser.destroy().catch(() => {});
      }
    }

    const rawPages: Array<{ num?: number; text?: string }> = Array.isArray(res?.pages)
      ? res.pages
      : [];
    const sortedPages = [...rawPages].sort((a, b) => Number(a.num || 0) - Number(b.num || 0));
    const totalPages = Math.min(
      maxPages,
      Math.max(sortedPages.length, Number(res?.total || 0))
    );
    const pages: ExtractedPageContent[] = [];

    for (let i = 0; i < totalPages; i++) {
      const pageObj = sortedPages[i];
      const text = String(pageObj?.text || "").replace(/\s+/g, " ").trim();
      const isScanned = text.length < 15;
      pages.push({
        pageNumber: i + 1,
        text,
        ocrStatus: isScanned ? "OCR_REQUIRED" : "NONE",
        errorMessage: isScanned
          ? "Minimal or no selectable text detected on this page (scanned PDF page requires OCR or manual text review)."
          : undefined,
      });
    }

    verifyExtractionCompleteness(pages, totalPages);
    return { pages, totalPages };
  }

  if (
    mimeType ===
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  ) {
    let result: any;
    try {
      const mammoth = await import("mammoth");
      result = await withBoundedTimeout(
        mammoth.extractRawText({ buffer }),
        timeoutMs
      );
    } catch (err: any) {
      if (err instanceof KnowledgeUploadError) throw err;
      throw new KnowledgeUploadError({
        code: "PDF_EXTRACTION_FAILED",
        message: "The DOCX document could not be processed. Please verify the file.",
        stage: "EXTRACTION",
        httpStatus: 422,
        retryable: false,
      });
    }
    const raw = (result.value || "").replace(/\r\n/g, "\n").trim();
    const chunks = splitTextIntoPages(raw, maxPages);
    return {
      pages: chunks.map((text, idx) => ({
        pageNumber: idx + 1,
        text,
        ocrStatus: "NONE",
      })),
      totalPages: chunks.length,
    };
  }

  // text/plain
  const rawTxt = buffer.toString("utf8").replace(/\r\n/g, "\n").trim();
  const chunks = splitTextIntoPages(rawTxt, maxPages);
  return {
    pages: chunks.map((text, idx) => ({
      pageNumber: idx + 1,
      text,
      ocrStatus: "NONE",
    })),
    totalPages: chunks.length,
  };
}

function splitTextIntoPages(rawText: string, maxPages: number): string[] {
  if (!rawText) return [""];
  if (rawText.includes("\f")) {
    return rawText
      .split("\f")
      .map((p) => p.trim())
      .filter((p) => p.length > 0)
      .slice(0, maxPages);
  }
  const pageMarkerParts = rawText.split(/\n?---+\s*PAGE\s+\d+\s*---+\n?/i);
  if (pageMarkerParts.length > 1) {
    return pageMarkerParts
      .map((p) => p.trim())
      .filter((p) => p.length > 0)
      .slice(0, maxPages);
  }
  // Chunk into ~3000-character logical pages at line boundaries
  const lines = rawText.split("\n");
  const pages: string[] = [];
  let current = "";
  for (const line of lines) {
    if (current.length + line.length + 1 > 3000 && current.length > 0) {
      pages.push(current.trim());
      current = line;
      if (pages.length >= maxPages) break;
    } else {
      current = current ? `${current}\n${line}` : line;
    }
  }
  if (current.trim() && pages.length < maxPages) {
    pages.push(current.trim());
  }
  return pages.length > 0 ? pages : [""];
}

export interface ParsedKnowledgeRemedy {
  remedyName: string;
  potency: string | null;
  combinationGroup: number;
  relationshipType: string;
  sequence: number;
  administrationNotes: string | null;
  frequency: string | null;
  duration: string | null;
  needsManualReview: boolean;
  reviewNotes: string | null;
}

export interface ParsedKnowledgeEntry {
  categoryName: string;
  subcategory: string | null;
  symptom: string;
  originalText: string;
  sourcePage: number;
  needsManualReview: boolean;
  reviewNotes: string | null;
  remedies: ParsedKnowledgeRemedy[];
}

const POTENCY_REGEX =
  /\b(CM|DM|MM|LM\d+|10M|50M|1M|200C?|30C?|12X|6X|3X|12C|6C|3C|Q|MT|6)\b/i;

function parseRemedyToken(
  token: string,
  combinationGroup: number,
  sequence: number,
  relationshipType: string
): ParsedKnowledgeRemedy | null {
  const clean = token.trim();
  if (!clean || clean.length < 2) return null;

  // Extract parenthetical notes e.g. "(twice a day)" or "(1 dose)"
  const notesMatches = clean.match(/\(([^)]+)\)/g) || [];
  const adminNote =
    notesMatches
      .map((m) => m.slice(1, -1).trim())
      .filter((n) => !/^alternate$/i.test(n))
      .join("; ") || null;

  const withoutParens = clean.replace(/\([^)]*\)/g, " ").replace(/\s+/g, " ").trim();
  const potMatch = withoutParens.match(POTENCY_REGEX);
  const potency = potMatch ? potMatch[1].toUpperCase() : null;
  const remedyName = potMatch
    ? withoutParens
        .slice(0, potMatch.index)
        .trim()
        .replace(/[-:.,]+$/, "")
        .trim()
    : withoutParens.replace(/[-:.,]+$/, "").trim();

  if (!remedyName || remedyName.length < 2 || /^\d+$/.test(remedyName)) {
    return null;
  }

  return {
    remedyName,
    potency,
    combinationGroup,
    relationshipType,
    sequence,
    administrationNotes: adminNote,
    frequency: adminNote && /(hourly|daily|twice|morning|noon|evening|dose|week)/i.test(adminNote)
      ? adminNote
      : null,
    duration: adminNote && /(days?|weeks?|months?)/i.test(adminNote) ? adminNote : null,
    needsManualReview: !potency,
    reviewNotes: !potency ? "Potency not explicitly detected during extraction" : null,
  };
}

/**
 * Extracts structured Symptom -> Remedy entries from raw page text.
 * Supports "Symptom - Remedy1 30, Remedy2 30 (alternate) or Remedy3 200" patterns
 * as well as "Symptom: Remedy" lines.
 */
export function parseKnowledgePageEntries(
  pageText: string,
  pageNumber: number,
  initialCategory = "General Reference"
): { entries: ParsedKnowledgeEntry[]; lastCategory: string } {
  const lines = pageText
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !/^\d+$/.test(l));

  let currentCategory = initialCategory;
  const entries: ParsedKnowledgeEntry[] = [];

  for (const line of lines) {
    // Heading detection: short ALL-CAPS lines without separator
    if (
      line.length >= 3 &&
      line.length <= 55 &&
      !line.includes(" - ") &&
      !line.includes(" – ") &&
      !line.includes(":") &&
      /^[A-Z0-9\s/&,-]+$/.test(line)
    ) {
      currentCategory = line
        .toLowerCase()
        .replace(/\b\w/g, (c) => c.toUpperCase());
      continue;
    }

    // Symptom - Remedies separator
    const sepMatch = line.match(/^(.{2,90}?)\s+[-–:]\s+(.+)$/);
    if (!sepMatch) continue;

    const symptom = sepMatch[1].trim();
    const rhs = sepMatch[2].trim();
    if (!symptom || !rhs || symptom.length < 2) continue;

    const optionChunks = rhs.split(/\s+\bor\b\s+|\s*\/\s*/i);
    const remedies: ParsedKnowledgeRemedy[] = [];

    optionChunks.forEach((chunk, optIdx) => {
      const groupNum = optIdx + 1;
      const isAlternate = /\(alternate\)/i.test(chunk);
      const isSequential = /\bthen\b|after/i.test(chunk);
      const parts = chunk
        .split(",")
        .map((p) => p.trim())
        .filter(Boolean);

      const relType =
        parts.length > 1
          ? isAlternate
            ? "alternate"
            : isSequential
            ? "sequential"
            : "alternate"
          : optionChunks.length > 1
          ? "alternative_choice"
          : "single";

      parts.forEach((part, pIdx) => {
        const parsed = parseRemedyToken(part, groupNum, pIdx + 1, relType);
        if (parsed) remedies.push(parsed);
      });
    });

    if (remedies.length === 0) continue;

    const anyReview = remedies.some((r) => r.needsManualReview);
    entries.push({
      categoryName: currentCategory,
      subcategory: null,
      symptom,
      originalText: line,
      sourcePage: pageNumber,
      needsManualReview: anyReview,
      reviewNotes: anyReview
        ? "One or more extracted remedies require human verification."
        : null,
      remedies,
    });
  }

  return { entries, lastCategory: currentCategory };
}

export async function runKnowledgeDocumentIngestionJob(params: {
  sourceId: string;
  versionId: string;
  documentId: string;
  buffer: Buffer;
  mimeType: string;
  maxPages?: number;
  actorUserId: string;
  preExtracted?: { pages: ExtractedPageContent[]; totalPages: number };
}) {
  const {
    sourceId,
    versionId,
    documentId,
    buffer,
    mimeType,
    maxPages,
    actorUserId,
    preExtracted,
  } = params;

  const existingSource = await db.knowledgeSource.findUnique({
    where: { id: sourceId },
    select: { status: true, activeVersionId: true },
  });
  const preservePublishedSource =
    existingSource?.status === "PUBLISHED" ||
    existingSource?.status === "ARCHIVED" ||
    Boolean(existingSource?.activeVersionId);

  const job = await db.knowledgeImportJob.create({
    data: {
      sourceId,
      versionId,
      documentId,
      status: "PROCESSING",
      startedAt: new Date(),
    },
  });

  try {
    if (!preservePublishedSource) {
      await db.knowledgeSource.update({
        where: { id: sourceId },
        data: { status: "PROCESSING" },
      });
    }
    await db.knowledgeSourceVersion.update({
      where: { id: versionId },
      data: { status: "PROCESSING" },
    });

    const { pages, totalPages } =
      preExtracted ??
      (await extractDocumentPages(
        buffer,
        mimeType,
        maxPages ?? DEFAULT_MAX_PAGE_COUNT
      ));

    await db.knowledgeDocument.update({
      where: { id: documentId },
      data: { totalPages, extractionStatus: "PROCESSING" },
    });
    await db.knowledgeImportJob.update({
      where: { id: job.id },
      data: { totalPages },
    });

    let currentCategory = "General Reference";
    let processedPages = 0;
    let extractedEntries = 0;
    let importedEntries = 0;
    let duplicateEntries = 0;
    let failedEntries = 0;

    // Load existing entries in this source (from prior versions) for duplicate detection
    const priorEntries = await db.knowledgeEntry.findMany({
      where: { sourceId },
      select: { id: true, symptom: true, sourcePage: true },
    });

    const categoryCache = new Map<string, string>();
    const remedyCache = new Map<string, string>();

    for (const page of pages) {
      await db.knowledgePage.upsert({
        where: {
          documentId_pageNumber: {
            documentId,
            pageNumber: page.pageNumber,
          },
        },
        update: {
          extractedText: page.text,
          ocrStatus: page.ocrStatus,
          verificationStatus:
            page.ocrStatus === "OCR_REQUIRED" ? "NEEDS_OCR" : "EXTRACTED",
          errorMessage: page.errorMessage ?? null,
        },
        create: {
          documentId,
          pageNumber: page.pageNumber,
          extractedText: page.text,
          ocrStatus: page.ocrStatus,
          verificationStatus:
            page.ocrStatus === "OCR_REQUIRED" ? "NEEDS_OCR" : "EXTRACTED",
          errorMessage: page.errorMessage ?? null,
        },
      });

      if (page.ocrStatus !== "OCR_REQUIRED" && page.text.trim().length > 0) {
        const parsed = parseKnowledgePageEntries(
          page.text,
          page.pageNumber,
          currentCategory
        );
        currentCategory = parsed.lastCategory;
        extractedEntries += parsed.entries.length;

        for (let idx = 0; idx < parsed.entries.length; idx++) {
          const item = parsed.entries[idx];
          try {
            const catSlug = slugifyKnowledgeText(item.categoryName) || "general";
            let categoryId = categoryCache.get(catSlug);
            if (!categoryId) {
              const cat = await db.knowledgeCategory.upsert({
                where: { sourceId_slug: { sourceId, slug: catSlug } },
                update: { name: item.categoryName },
                create: { sourceId, name: item.categoryName, slug: catSlug },
              });
              categoryId = cat.id;
              categoryCache.set(catSlug, categoryId);
            }

            const dupMatch = priorEntries.find(
              (pe) =>
                pe.symptom.trim().toLowerCase() === item.symptom.trim().toLowerCase() &&
                pe.sourcePage === item.sourcePage
            );
            if (dupMatch) duplicateEntries++;

            const entryKey = `kl-${sourceId.slice(-6)}-${versionId.slice(-6)}-p${item.sourcePage}-i${idx}-${slugifyKnowledgeText(item.symptom).slice(0, 32)}`;

            const createdEntry = await db.knowledgeEntry.upsert({
              where: { entryKey },
              update: {
                categoryId,
                categoryName: item.categoryName,
                symptom: item.symptom,
                title: item.symptom,
                originalText: item.originalText,
                sourcePage: item.sourcePage,
                needsManualReview: item.needsManualReview || Boolean(dupMatch),
                duplicateOfEntryId: dupMatch?.id ?? null,
                reviewNotes: dupMatch
                  ? `Potential duplicate of existing entry (${dupMatch.symptom}, p.${dupMatch.sourcePage}). ${item.reviewNotes || ""}`.trim()
                  : item.reviewNotes,
              },
              create: {
                entryKey,
                sourceId,
                versionId,
                categoryId,
                categoryName: item.categoryName,
                subcategory: item.subcategory,
                entryType: "SYMPTOM_REMEDY",
                title: item.symptom,
                symptom: item.symptom,
                originalText: item.originalText,
                sourcePage: item.sourcePage,
                verificationStatus: "REVIEW_REQUIRED",
                needsManualReview: item.needsManualReview || Boolean(dupMatch),
                duplicateOfEntryId: dupMatch?.id ?? null,
                reviewNotes: dupMatch
                  ? `Potential duplicate of existing entry (${dupMatch.symptom}, p.${dupMatch.sourcePage}). ${item.reviewNotes || ""}`.trim()
                  : item.reviewNotes,
              },
            });

            // Replace remedies for this draft/review entry idempotently
            await db.knowledgeEntryRemedy.deleteMany({
              where: { entryId: createdEntry.id },
            });

            for (const rem of item.remedies) {
              const normName = rem.remedyName.trim().toLowerCase();
              let remedyId = remedyCache.get(normName);
              if (!remedyId) {
                const kr = await db.knowledgeRemedy.upsert({
                  where: { normalizedName: normName },
                  update: {},
                  create: {
                    normalizedName: normName,
                    originalName: rem.remedyName.trim(),
                  },
                });
                remedyId = kr.id;
                remedyCache.set(normName, remedyId);
              }

              await db.knowledgeEntryRemedy.create({
                data: {
                  entryId: createdEntry.id,
                  remedyId,
                  potency: rem.potency,
                  combinationGroup: rem.combinationGroup,
                  relationshipType: rem.relationshipType,
                  sequence: rem.sequence,
                  administrationNotes: rem.administrationNotes,
                  frequency: rem.frequency,
                  duration: rem.duration,
                  needsManualReview: rem.needsManualReview,
                  reviewNotes: rem.reviewNotes,
                },
              });
            }

            importedEntries++;
          } catch {
            failedEntries++;
          }
        }
      }

      processedPages++;
    }

    const finalStatus = "REVIEW_REQUIRED";
    const ocrRequiredPages = pages.filter((p) => p.ocrStatus === "OCR_REQUIRED").length;
    const extractedTextPages = pages.length - ocrRequiredPages;
    const persistedPageCount = await db.knowledgePage.count({ where: { documentId } });
    if (persistedPageCount !== pages.length) {
      throw new KnowledgeUploadError({
        code: "DATABASE_PERSISTENCE_FAILED",
        message: `Page persistence verification failed (${persistedPageCount}/${pages.length} saved).`,
        stage: "PROCESSING",
        httpStatus: 500,
        retryable: true,
      });
    }
    const documentStatus =
      ocrRequiredPages === pages.length
        ? "OCR_REQUIRED"
        : ocrRequiredPages > 0
          ? "PARTIAL_OCR_REQUIRED"
          : finalStatus;

    await db.knowledgeDocument.update({
      where: { id: documentId },
      data: { extractionStatus: documentStatus },
    });
    await db.knowledgeSourceVersion.update({
      where: { id: versionId },
      data: { status: finalStatus },
    });
    if (!preservePublishedSource) {
      await db.knowledgeSource.update({
        where: { id: sourceId },
        data: { status: finalStatus },
      });
    }
    const completedJob = await db.knowledgeImportJob.update({
      where: { id: job.id },
      data: {
        status: "COMPLETED",
        processedPages,
        extractedEntries,
        importedEntries,
        failedEntries,
        duplicateEntries,
        completedAt: new Date(),
      },
    });

    await db.knowledgeAuditLog.create({
      data: {
        sourceId,
        userId: actorUserId,
        action: "INGEST_DOCUMENT_COMPLETED",
        newValue: JSON.stringify({
          versionId,
          documentId,
          totalPages,
          importedEntries,
          duplicateEntries,
          failedEntries,
        }),
      },
    });

    // Stage 8: Automatically discover new Chief Complaint & Clinical Symptom candidates after document processing
    try {
      const { discoverComplaintsFromKnowledgeSource } = await import(
        "./complaint-discovery"
      );
      await discoverComplaintsFromKnowledgeSource({
        sourceId,
        versionId,
        documentId,
      });
    } catch (discoveryErr: any) {
      console.warn(
        "[KnowledgeIngestion] Complaint discovery note:",
        discoveryErr?.message || discoveryErr
      );
    }

    try {
      const { discoverClinicalSymptomsFromKnowledgeSource } = await import(
        "./clinical-symptom-discovery"
      );
      await discoverClinicalSymptomsFromKnowledgeSource({
        sourceId,
        versionId,
        documentId,
      });
    } catch (symErr: any) {
      console.warn(
        "[KnowledgeIngestion] Clinical symptom discovery note:",
        symErr?.message || symErr
      );
    }

    return completedJob;
  } catch (err: any) {
    await db.knowledgeDocument.update({
      where: { id: documentId },
      data: { extractionStatus: "FAILED" },
    });
    await db.knowledgeSourceVersion.update({
      where: { id: versionId },
      data: { status: "FAILED" },
    });
    if (!preservePublishedSource) {
      await db.knowledgeSource.update({
        where: { id: sourceId },
        data: { status: "FAILED" },
      });
    }
    await db.knowledgeImportJob.update({
      where: { id: job.id },
      data: {
        status: "FAILED",
        completedAt: new Date(),
        errorSummary: err?.message || "Document ingestion failed.",
      },
    });
    throw err;
  }
}

export async function compareKnowledgeSourceVersions(
  versionAId: string,
  versionBId: string
) {
  const [entriesA, entriesB] = await Promise.all([
    db.knowledgeEntry.findMany({
      where: { versionId: versionAId },
      include: { remedies: { include: { remedy: true } } },
    }),
    db.knowledgeEntry.findMany({
      where: { versionId: versionBId },
      include: { remedies: { include: { remedy: true } } },
    }),
  ]);

  const mapA = new Map(entriesA.map((e) => [e.symptom.trim().toLowerCase(), e]));
  const mapB = new Map(entriesB.map((e) => [e.symptom.trim().toLowerCase(), e]));

  const added: typeof entriesB = [];
  const modified: Array<{ before: (typeof entriesA)[number]; after: (typeof entriesB)[number] }> =
    [];
  const removed: typeof entriesA = [];
  let unchangedCount = 0;

  for (const [key, entryB] of mapB.entries()) {
    const entryA = mapA.get(key);
    if (!entryA) {
      added.push(entryB);
    } else if (entryA.originalText !== entryB.originalText) {
      modified.push({ before: entryA, after: entryB });
    } else {
      unchangedCount++;
    }
  }

  for (const [key, entryA] of mapA.entries()) {
    if (!mapB.has(key)) {
      removed.push(entryA);
    }
  }

  return { added, modified, removed, unchangedCount };
}
