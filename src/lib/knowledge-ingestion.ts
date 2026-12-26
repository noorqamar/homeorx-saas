import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { db } from "./db";
import { mapSourceCategoryToMasterCategory } from "./complaint-discovery";
import { slugifyKnowledgeText } from "./knowledge-library-migration";
import { translateClinicalTermToUrdu, translateClinicalTermToUrduAsync } from "./urdu-medical-translator";
import {
  DEFAULT_MAX_PAGE_COUNT,
  DEFAULT_MAX_UPLOAD_BYTES,
  MAX_KNOWLEDGE_UPLOAD_BYTES,
  MAX_KNOWLEDGE_UPLOAD_MB,
  PDF_EXTRACTION_TIMEOUT_MS,
  SUPPORTED_SOURCE_TYPES,
  type KnowledgeUploadErrorCode,
} from "./knowledge-constants";
import { KnowledgeUploadError, readKnowledgeDocumentBytes } from "./knowledge-storage";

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
        if (typeof parser.load === "function") {
          const pdfDoc = await withBoundedTimeout(parser.load(), timeoutMs);
          const docTotal = Number((pdfDoc as any)?.numPages || 0);
          const pageLimit = Math.min(maxPages, docTotal || maxPages);
          const extractedPages: Array<{ num: number; text: string }> = [];
          let lastCols: { xRem: number; xFreq: number } = { xRem: 245, xFreq: 375 };

          const extractAllPages = async () => {
            for (let pNum = 1; pNum <= pageLimit; pNum++) {
              const page = await (pdfDoc as any).getPage(pNum);
              const tc = await page.getTextContent();
              const linesMap = new Map<number, Array<{ x: number; s: string }>>();
              for (const it of tc.items || []) {
                const s = String(it?.str || "").trim();
                if (!s) continue;
                const x = Number(it?.transform?.[4] ?? 0);
                const y = Math.round(Number(it?.transform?.[5] ?? 0) / 4) * 4;
                if (x < 18) continue; // ignore left-margin scan specks
                if (!linesMap.has(y)) linesMap.set(y, []);
                linesMap.get(y)!.push({ x, s });
              }
              const ys = Array.from(linesMap.keys()).sort((a, b) => b - a);
              let yHeader: number | null = null;
              for (const y of ys) {
                const row = linesMap.get(y)!.sort((a, b) => a.x - b.x);
                const symIt = row.find((i) => /^Symptoms$/i.test(i.s));
                const remIt = row.find((i) => /^Remedy$/i.test(i.s));
                const freqIt = row.find((i) => /^Frequency$/i.test(i.s));
                if (symIt && remIt) {
                  lastCols = {
                    xRem: Math.max(185, remIt.x - 24),
                    xFreq: freqIt ? freqIt.x - 14 : remIt.x + 120,
                  };
                  yHeader = y;
                  break;
                }
              }

              const pageLines: string[] = [];
              for (const y of ys) {
                const row = linesMap.get(y)!.sort((a, b) => a.x - b.x);
                const joinedAll = row.map((i) => i.s).join(" ");
                const isCenteredHeading =
                  (yHeader !== null && y > yHeader) ||
                  (row[0].x > 95 && /^[A-Z0-9\s/&,'()-]+$/.test(joinedAll));
                if (isCenteredHeading) {
                  pageLines.push(joinedAll);
                  continue;
                }
                const c1 = row.filter((i) => i.x < lastCols.xRem).map((i) => i.s).join(" ");
                const c2 = row
                  .filter((i) => i.x >= lastCols.xRem && i.x < lastCols.xFreq)
                  .map((i) => i.s)
                  .join(" ");
                const c3 = row.filter((i) => i.x >= lastCols.xFreq).map((i) => i.s).join(" ");
                if (c2 || c3) {
                  pageLines.push(`${c1}\t${c2}${c3 ? `\t${c3}` : ""}`);
                } else if (c1) {
                  pageLines.push(c1);
                }
              }
              extractedPages.push({ num: pNum, text: pageLines.join("\n") });
            }
          };

          await withBoundedTimeout(extractAllPages(), timeoutMs);
          res = { total: docTotal || extractedPages.length, pages: extractedPages };
        } else {
          res = await withBoundedTimeout(
            parser.getText({ first: 1, last: maxPages }),
            timeoutMs
          );
        }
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
      // Preserve newlines and tabs so multi-column tables and row boundaries stay intact
      const text = String(pageObj?.text || "")
        .replace(/\r\n/g, "\n")
        .split("\n")
        .map((line) => line.replace(/[^\S\t\n]+/g, " ").replace(/^ +| +$/g, ""))
        .filter((line, idx, arr) => line.length > 0 || (idx > 0 && arr[idx - 1].length > 0))
        .join("\n")
        .replace(/^\n+|\n+$/g, "");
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

export type PageQualityCategory =
  | "COVER_OR_NOISE"
  | "TABLE_OF_CONTENTS"
  | "DUPLICATE_CONTENT"
  | "CLINICAL_CONTENT"
  | "LOW_QUALITY_EXTRACTION"
  | "OCR_REQUIRED"
  | "MANUAL_REVIEW_REQUIRED";

export type CandidateMatchClassification =
  | "EXACT_EXISTING_MATCH"
  | "POSSIBLE_VARIANT"
  | "NEW_CANDIDATE"
  | "INSUFFICIENT_EVIDENCE"
  | "REJECTED_EXTRACTION";

export interface PageClassificationResult {
  category: PageQualityCategory;
  reason: string;
  normalizedHash: string;
  shouldExtractClinical: boolean;
}

export function classifyKnowledgePage(
  pageNumber: number,
  rawText: string,
  seenHashes?: Set<string>
): PageClassificationResult {
  const trimmed = (rawText || "").trim();
  const normalized = trimmed.toLowerCase().replace(/\s+/g, " ");
  const normalizedHash = crypto.createHash("sha1").update(normalized).digest("hex");

  if (trimmed.length < 15) {
    return {
      category: "OCR_REQUIRED",
      reason: "Minimal or no selectable text detected; requires OCR.",
      normalizedHash,
      shouldExtractClinical: false,
    };
  }

  if (seenHashes && normalized.length > 20) {
    if (seenHashes.has(normalizedHash)) {
      return {
        category: "DUPLICATE_CONTENT",
        reason: "Exact duplicate of an earlier page's extracted text.",
        normalizedHash,
        shouldExtractClinical: false,
      };
    }
    seenHashes.add(normalizedHash);
  }

  if (/^\s*\+?\s*CONTENTS\s*\+?/im.test(trimmed)) {
    return {
      category: "TABLE_OF_CONTENTS",
      reason: "Table of contents page.",
      normalizedHash,
      shouldExtractClinical: false,
    };
  }

  // Page 4-style TOC continuation: mostly uppercase index lines with few lowercase sentences
  const lines = trimmed.split("\n").map((l) => l.trim()).filter(Boolean);
  const tocLines = lines.filter(
    (l) => /^[A-Z][A-Z\s,'()-]{3,}(\s+\d+(,\s*\d+)*)?$/.test(l) && !/SYMPTOMS|REMEDY|FREQUENCY/i.test(l)
  );
  if (pageNumber <= 5 && tocLines.length >= 4 && !/Symptoms\s+Remedy/i.test(trimmed)) {
    return {
      category: "TABLE_OF_CONTENTS",
      reason: "Table of contents continuation.",
      normalizedHash,
      shouldExtractClinical: false,
    };
  }

  const explicitGuide = /^[^\n\t]{2,90}\s+[-–]\s+[A-Z][a-z].*?\b(?:200|30|3X|6X|Q|CM|1M|10M)\b/m.test(trimmed);
  const explicitLayout = explicitGuide || /^(?:Remedy:\s*\S|[^\t\n]+\t[^\t\n]+\t|[A-Z][A-Z ]+\s+[—–]\s+.+:\s+\S)/m.test(trimmed);
  if (!explicitLayout && pageNumber === 1 && (trimmed.length < 120 || !/Symptoms\s+Remedy/i.test(trimmed))) {
    return {
      category: "COVER_OR_NOISE",
      reason: "Title/cover page with OCR noise; excluded from clinical extraction.",
      normalizedHash,
      shouldExtractClinical: false,
    };
  }

  if (!explicitLayout && trimmed.length < 50) {
    return {
      category: "LOW_QUALITY_EXTRACTION",
      reason: "Extracted text too short for reliable clinical structuring.",
      normalizedHash,
      shouldExtractClinical: false,
    };
  }

  return {
    category: "CLINICAL_CONTENT",
    reason: "Valid clinical content page.",
    normalizedHash,
    shouldExtractClinical: true,
  };
}

export interface ExtractedModalities {
  aggravatingFactors: string[];
  relievingFactors: string[];
  timeModalities: string[];
  concomitants: string[];
}

const TIME_MODALITY_PATTERNS: Array<{ pattern: RegExp; label: string }> = [
  { pattern: /\bearly morning\b/i, label: "Early morning" },
  { pattern: /\bmorning\b/i, label: "Morning" },
  { pattern: /\bforenoon\b/i, label: "Forenoon" },
  { pattern: /\bnoon\b/i, label: "Noon" },
  { pattern: /\bafternoon\b/i, label: "Afternoon" },
  { pattern: /\bevening\b/i, label: "Evening" },
  { pattern: /\bafter midnight\b/i, label: "After midnight" },
  { pattern: /\bmidnight\b/i, label: "Midnight" },
  { pattern: /\bnight\b/i, label: "Night" },
  { pattern: /\b(\d{1,2}\s*(?:a\.?m\.?|p\.?m\.?))\b/i, label: "$1" },
];

export function extractClinicalModalities(symptomText: string): ExtractedModalities {
  const aggSet = new Set<string>();
  const relSet = new Set<string>();
  const timeSet = new Set<string>();
  const concSet = new Set<string>();

  // A new direction starts a new clause even when OCR loses punctuation.
  const clauses = symptomText.split(/(?=\b(?:worse|aggravated|agg\b|better|relieved|ameliorated|amel\b|associated with|accompanied by)\b)|(?=[<>])/i);
  for (const clause of clauses) {
    const direction = clause.match(/^(worse|aggravated|agg\.?|better|relieved|ameliorated|amel\.?|[<>])\s*/i);
    if (!direction) continue;
    const factors = /^(?:worse|aggravated|agg|<)/i.test(direction[1]) ? aggSet : relSet;
    const body = clause.slice(direction[0].length).split(/[.;]/, 1)[0].replace(/[,\s]+$/, "");
    for (const part of body.split(/\s+and\s+/i)) {
      const factor = part.trim().replace(/^(?:by|from)\s+/i, "");
      if (factor) factors.add(factor);
    }
  }

  for (const { pattern, label } of TIME_MODALITY_PATTERNS) {
    const m = symptomText.match(pattern);
    if (m) {
      timeSet.add(label === "$1" ? m[1] : label);
    }
  }

  const concMatches = symptomText.matchAll(
    /\b(?:associated with|accompanied by)\s+([^.;]+)/gi
  );
  for (const m of concMatches) {
    const cleaned = m[1].trim();
    if (cleaned.length >= 3 && cleaned.length <= 80) concSet.add(cleaned);
  }

  return {
    aggravatingFactors: Array.from(aggSet),
    relievingFactors: Array.from(relSet),
    timeModalities: Array.from(timeSet),
    concomitants: Array.from(concSet),
  };
}

const POTENCY_REGEX =
  /\b((?:CM|DM|MM|LM\d+|10M|50M|1M|200[CX]?|30[CX]?|12[CX]|6[CX]|3[CX]|Q|MT|6)(?:\s*(?:or|\/)\s*(?:CM|DM|MM|LM\d+|10M|50M|1M|200[CX]?|30[CX]?|12[CX]|6[CX]|3[CX]|Q|MT|6))?)\b/i;

function parseRemedyToken(
  token: string,
  combinationGroup: number,
  sequence: number,
  relationshipType: string,
  explicitDoseNote?: string | null
): ParsedKnowledgeRemedy | null {
  const clean = token.trim();
  if (!clean || clean.length < 2) return null;

  // Extract parenthetical notes e.g. "(twice a day)" or "(1 dose)"
  const notesMatches = clean.match(/\(([^)]+)\)/g) || [];
  const parenNote =
    notesMatches
      .map((m) => m.slice(1, -1).trim())
      .filter((n) => !/^alternate$/i.test(n))
      .join("; ") || null;

  const combinedNote = [parenNote, explicitDoseNote].filter(Boolean).join("; ") || null;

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

  const resolvedFrequency =
    explicitDoseNote?.trim() ||
    (combinedNote &&
    /(hourly|hours?|daily|twice|thrice|morning|noon|evening|night|dose|week|min\.?|drops)/i.test(
      combinedNote
    )
      ? combinedNote
      : null);

  return {
    remedyName,
    potency,
    combinationGroup,
    relationshipType,
    sequence,
    administrationNotes: combinedNote,
    frequency: resolvedFrequency,
    duration: combinedNote && /(days?|weeks?|months?)/i.test(combinedNote) ? combinedNote : null,
    needsManualReview: !potency && !resolvedFrequency,
    reviewNotes: !potency && !resolvedFrequency ? "Potency not explicitly detected during extraction" : null,
  };
}

function isRunningHeaderOrFooter(line: string): boolean {
  const l = line.trim();
  if (!l) return true;
  if (/^\+?\s*Hom[a-z]{3,14}:\s*THE COMPLETE HANDBOOK\s*\+?$/i.test(l)) return true;
  if (/^\+?\s*\d{1,3}\s*\+?$/.test(l)) return true;
  if (/^Symptoms\s+Remedy(\s+Frequency)?$/i.test(l)) return true;
  if (/^And\s+Doses$/i.test(l)) return true;
  if (/^Frequency\s+And\s+Doses$/i.test(l)) return true;
  return false;
}

function stripLeadingOcrBullet(symptomCol: string): string {
  // Only strip single-token OCR bullet artifacts at the VERY START of the symptom column.
  // Never strip Q/X/potency tokens inside remedy/potency columns.
  return symptomCol
    .replace(/^(?:[Q%wx@zxtx•■□☆○◆◇]|(?:oo|00|zx|tx|wx))\s+(?=[A-Z])/i, "")
    .replace(/^Ist\s+Stage\s+tx\s+/i, "1st Stage: ")
    .trim();
}

function isLikelyDoseOrFrequencyText(text: string): boolean {
  const clean = text.trim();
  if (!clean) return false;
  if (/^\d+(?:\s*-\s*\d+)?\s*(?:drops?|pills?|tabs?|tablets?|globules?|hourly|hours?|min\.?|times?|doses?)\b/i.test(clean)) {
    return true;
  }
  if (/^(?:once|twice|thrice|daily|every\s+\d+|bd|tds|qid|od|hs|sos)\b/i.test(clean)) {
    return true;
  }
  if (/\b(?:hourly|hours?|min\.?|drops?)\b/i.test(clean) && !/\b[A-Z][a-z]{2,}\b/.test(clean)) {
    return true;
  }
  return false;
}

function extractLeadingRemedyPrefix(symptom: string): { remedy: string; symptom: string } | null {
  const m = symptom.match(
    /^([A-Z][a-z]{2,}(?:\s+[a-z]{2,})?\s+(?:200[CX]?|30[CX]?|12[CX]|6[CX]|3[CX]|10M|1M|CM|Q|MT)(?:\s+or\s+(?:200[CX]?|30[CX]?|12[CX]|6[CX]|3[CX]|10M|1M|CM|Q|MT))?)\s+([A-Z].+)$/
  );
  if (!m) return null;
  return { remedy: m[1].trim(), symptom: m[2].trim() };
}

export interface StructuredEntryReviewMetadata {
  chiefComplaint: string;
  urduCategory?: string;
  urduSymptom?: string;
  aggravatingFactors: string[];
  relievingFactors: string[];
  timeModalities: string[];
  concomitants: string[];
  frequencyDose: string | null;
  extractionMethod: "TABLE_3COL" | "LINE_SEPARATOR" | "MATERIA_MEDICA_PROSE" | "REPERTORY_RUBRIC";
  confidence: number;
  existingMatchClassification: CandidateMatchClassification;
  matchedRecordName: string | null;
  warnings: string[];
}

/**
 * Extracts structured Symptom -> Remedy entries from raw page text.
 * Supports:
 * 1) 3-column tab-separated tables ("Symptoms \t Remedy \t Frequency And Doses")
 * 2) "Symptom - Remedy1 30, Remedy2 30" / "Symptom: Remedy" lines
 */
export function parseKnowledgePageEntries(
  pageText: string,
  pageNumber: number,
  initialCategory = "General Reference",
  options?: { skipPageClassification?: boolean }
): { entries: ParsedKnowledgeEntry[]; lastCategory: string; pageCategory: PageQualityCategory } {
  const classification = classifyKnowledgePage(pageNumber, pageText);
  if (!options?.skipPageClassification && !classification.shouldExtractClinical) {
    return { entries: [], lastCategory: initialCategory, pageCategory: classification.category };
  }

  const rawLines = pageText
    .replace(/\r\n/g, "\n")
    .split("\n")
    .filter((l) => l.length > 0 && !isRunningHeaderOrFooter(l));

  let currentCategory = initialCategory;
  const entries: ParsedKnowledgeEntry[] = [];

  // Explicit remedy headings and rubric paths delimit sections inside mixed pages.
  const remedyHeading = /^Remedy:\s*([A-Za-z][A-Za-z .'-]*)$/i;
  const rubricPath = /^([A-Z][A-Z ]+)\s+[—–]\s+([^:\t]+):\s+([^:\t]+)$/;
  if (rawLines.some(line => remedyHeading.test(line) || rubricPath.test(line))) {
    let pending: string[] = [];
    let heading = "";
    const flush = () => {
      if (!pending.length) return;
      const section = parseKnowledgePageEntries(pending.join("\n"), pageNumber, currentCategory, { skipPageClassification: true });
      entries.push(...section.entries);
      currentCategory = section.lastCategory;
      pending = [];
    };
    for (const line of rawLines) {
      const remedy = line.match(remedyHeading);
      if (remedy) {
        flush();
        heading = line;
        continue;
      }
      const rubric = line.match(rubricPath);
      const prose = heading && line.match(/^([A-Z][a-z ]{1,30})[.—:]\s*[—–]?\s+([^\t]+)$/);
      if (!rubric && !prose) {
        if (line.includes("\t") || /^[A-Z][A-Z ]+$/.test(line)) heading = "";
        pending.push(line);
        continue;
      }
      flush();
      if (rubric) heading = "";
      const category = (rubric || prose)![1].trim();
      const symptom = (rubric || prose)![2].trim();
      const remedyText = rubric ? rubric[3] : heading.match(remedyHeading)![1];
      const parsed = parseKnowledgePageEntries(symptom + "\t" + remedyText, pageNumber, category, { skipPageClassification: true });
      for (const entry of parsed.entries) {
        const metadata: StructuredEntryReviewMetadata = JSON.parse(entry.reviewNotes!);
        metadata.extractionMethod = rubric ? "REPERTORY_RUBRIC" : "MATERIA_MEDICA_PROSE";
        metadata.warnings.push("Verify section scope and source wording.");
        entry.originalText = rubric ? line : heading + "\n" + line;
        entry.needsManualReview = true;
        entry.reviewNotes = JSON.stringify(metadata);
        entries.push(entry);
      }
      currentCategory = category;
    }
    flush();
    return { entries, lastCategory: currentCategory, pageCategory: classification.category };
  }

  // Reconstruct multi-line 3-column table rows when tabs are present
  const hasTabs = rawLines.some((l) => l.includes("\t"));

  if (hasTabs) {
    type BufferedRow = {
      category: string;
      symptomParts: string[];
      remedyParts: string[];
      doseParts: string[];
      rawLines: string[];
    };
    let activeRow: BufferedRow | null = null;

    const flushRow = (row: BufferedRow | null) => {
      if (!row) return;
      const symptomJoined = row.symptomParts
        .join(" ")
        .replace(/(\w)-\s+(\w)/g, "$1$2")
        .replace(/\s+/g, " ")
        .trim();
      let symptomClean = stripLeadingOcrBullet(symptomJoined);
      let remedyJoined = row.remedyParts.join(" ").replace(/\s+/g, " ").trim();
      let doseJoined = row.doseParts.join(" ").replace(/\s+/g, " ").trim() || null;

      if (remedyJoined && isLikelyDoseOrFrequencyText(remedyJoined)) {
        doseJoined = doseJoined ? `${remedyJoined} ${doseJoined}` : remedyJoined;
        remedyJoined = "";
      }

      if (!remedyJoined) {
        const rescued = extractLeadingRemedyPrefix(symptomClean);
        if (rescued) {
          remedyJoined = rescued.remedy;
          symptomClean = rescued.symptom;
        }
      }

      if (!symptomClean || symptomClean.length < 4 || !remedyJoined) return;
      if (/^(?:Symptoms|Remedy|Frequency|And Doses)$/i.test(remedyJoined)) return;

      const remedyCombined = doseJoined ? `${remedyJoined} ${doseJoined}` : remedyJoined;
      // Split multiple remedies separated by comma or "or <RemedyName>", while preserving potency ranges like "Bryonia 30 or 200"
      const remedyTokens = remedyJoined
        .split(/\s*,\s*|\s+\bor\b\s+(?=[A-Z][a-z]{2,})/)
        .map((t) => t.trim())
        .filter((t) => t.length >= 2);

      const remedies: ParsedKnowledgeRemedy[] = [];
      remedyTokens.forEach((tok, idx) => {
        const parsed = parseRemedyToken(
          doseJoined && !POTENCY_REGEX.test(tok) && POTENCY_REGEX.test(doseJoined)
            ? `${tok} ${doseJoined}`
            : tok,
          1,
          idx + 1,
          remedyTokens.length > 1 ? "alternative_choice" : "single",
          doseJoined
        );
        if (parsed) remedies.push(parsed);
      });

      if (remedies.length === 0) return;

      const modalities = extractClinicalModalities(symptomClean);
      const warnings: string[] = [];
      if (remedies.some((r) => r.needsManualReview)) {
        warnings.push("Potency not explicitly detected on one or more remedies.");
      }

      const urduSym = translateClinicalTermToUrdu({
        englishName: symptomClean,
        rawCategory: row.category,
        pageNumber,
      });
      const urduCat = translateClinicalTermToUrdu({
        englishName: row.category,
        rawCategory: row.category,
        pageNumber,
      });

      if (urduSym.needsUrduReview || urduCat.needsUrduReview) {
        warnings.push("Urdu translation requires review.");
      }
      const meta: StructuredEntryReviewMetadata = {
        chiefComplaint: row.category,
        urduCategory: urduCat.urduName,
        urduSymptom: urduSym.urduName,
        aggravatingFactors: modalities.aggravatingFactors,
        relievingFactors: modalities.relievingFactors,
        timeModalities: modalities.timeModalities,
        concomitants: modalities.concomitants,
        frequencyDose: doseJoined,
        extractionMethod: "TABLE_3COL",
        confidence: warnings.length === 0 ? 0.92 : 0.78,
        existingMatchClassification: "NEW_CANDIDATE",
        matchedRecordName: null,
        warnings,
      };

      entries.push({
        categoryName: row.category,
        subcategory: null,
        symptom: symptomClean,
        originalText: row.rawLines.join("\n"),
        sourcePage: pageNumber,
        needsManualReview: warnings.length > 0,
        reviewNotes: JSON.stringify(meta),
        remedies,
      });
    };

    for (const line of rawLines) {
      const rawCols = line.split("\t").map((c) => c.trim());
      const nonEmptyCols = rawCols.filter(Boolean);
      const firstCol = rawCols[0] || "";

      // Detect ALL-CAPS Chief Complaint heading (no tabs or single column uppercase)
      if (
        nonEmptyCols.length === 1 &&
        firstCol.length >= 3 &&
        firstCol.length <= 65 &&
        /^[A-Z][A-Z0-9\s/&,'()-]+$/.test(firstCol) &&
        !/^(?:Q|X|MT)\b/.test(firstCol)
      ) {
        flushRow(activeRow);
        activeRow = null;
        const headingClean = firstCol.replace(/\s*\(See[^)]*\)/gi, "").trim();
        if (headingClean.length >= 3) {
          currentCategory = headingClean
            .toLowerCase()
            .replace(/\b\w/g, (c) => c.toUpperCase());
        }
        continue;
      }

      let c1 = "";
      let c2 = "";
      let c3 = "";
      if (rawCols.length >= 3) {
        c1 = rawCols[0];
        c2 = rawCols[1];
        c3 = rawCols.slice(2).join(" ").trim();
      } else if (rawCols.length === 2) {
        c1 = rawCols[0];
        c2 = rawCols[1];
      } else {
        c1 = rawCols[0] || "";
      }

      if (c2 && isLikelyDoseOrFrequencyText(c2) && !c3) {
        c3 = c2;
        c2 = "";
      }

      if (!c2) {
        const rescued = extractLeadingRemedyPrefix(stripLeadingOcrBullet(c1));
        if (rescued) {
          c1 = rescued.symptom;
          c2 = rescued.remedy;
        }
      }

      const startsWithBullet = /^(?:[Q%wx@zxtx•■□◆◇]|(?:oo|00))\s+[A-Z]/i.test(c1);
      const hasRemedyColumn = Boolean(c2);
      const isLowercaseContinuation = /^[a-z]/.test(c1) || !c1;
      const hasDoseOnlyContinuation = Boolean(
        !c2 &&
          c3 &&
          activeRow &&
          (activeRow.doseParts.length === 0 || isLowercaseContinuation)
      );

      if (hasDoseOnlyContinuation && activeRow) {
        activeRow.rawLines.push(line);
        if (c1) activeRow.symptomParts.push(c1);
        activeRow.doseParts.push(c3);
      } else if (hasRemedyColumn || startsWithBullet) {
        // If activeRow already has a remedy and this line ALSO has a remedy or bullet, flush activeRow
        if (activeRow && (activeRow.remedyParts.length > 0 || startsWithBullet)) {
          flushRow(activeRow);
          activeRow = null;
        }
        if (!activeRow) {
          activeRow = {
            category: currentCategory,
            symptomParts: [],
            remedyParts: [],
            doseParts: [],
            rawLines: [],
          };
        }
        activeRow.rawLines.push(line);
        if (c1) activeRow.symptomParts.push(c1);
        if (c2) activeRow.remedyParts.push(c2);
        if (c3) activeRow.doseParts.push(c3);
      } else if (activeRow) {
        activeRow.rawLines.push(line);
        if (c1) activeRow.symptomParts.push(c1);
        if (c3) activeRow.doseParts.push(c3);
      }
    }
    flushRow(activeRow);
    return { entries, lastCategory: currentCategory, pageCategory: classification.category };
  }

  for (const line of rawLines) {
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

    const symptom = stripLeadingOcrBullet(sepMatch[1].trim());
    const rhs = sepMatch[2].trim();
    if (!symptom || !rhs || symptom.length < 2) continue;

    const optionChunks = rhs.split(/(?:\s+or\s+|\s*\/\s*)(?=[A-Za-z])(?!Q\b|CM\b|MT\b|LM\d)/i);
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

    const modalities = extractClinicalModalities(symptom);
    const warnings: string[] = [];
    if (remedies.some((r) => r.needsManualReview)) warnings.push("Potency requires review.");
    const urduCategory = translateClinicalTermToUrdu({ englishName: currentCategory, pageNumber });
    const urduSymptom = translateClinicalTermToUrdu({ englishName: symptom, rawCategory: currentCategory, pageNumber });
    if (urduCategory.needsUrduReview || urduSymptom.needsUrduReview) warnings.push("Urdu translation requires review.");
    const anyReview = warnings.length > 0;
    const meta: StructuredEntryReviewMetadata = {
      chiefComplaint: currentCategory,
      urduCategory: urduCategory.urduName,
      urduSymptom: urduSymptom.urduName,
      aggravatingFactors: modalities.aggravatingFactors,
      relievingFactors: modalities.relievingFactors,
      timeModalities: modalities.timeModalities,
      concomitants: modalities.concomitants,
      frequencyDose: remedies[0]?.frequency || null,
      extractionMethod: "LINE_SEPARATOR",
      confidence: anyReview ? 0.78 : 0.9,
      existingMatchClassification: "NEW_CANDIDATE",
      matchedRecordName: null,
      warnings,
    };
    entries.push({
      categoryName: currentCategory,
      subcategory: null,
      symptom,
      originalText: line,
      sourcePage: pageNumber,
      needsManualReview: anyReview,
      reviewNotes: JSON.stringify(meta),
      remedies,
    });
  }

  return { entries, lastCategory: currentCategory, pageCategory: classification.category };
}

export async function translateStagedEntry(item: ParsedKnowledgeEntry) {
  const meta = JSON.parse(item.reviewNotes || "{}") as StructuredEntryReviewMetadata;
  const [category, symptom] = await Promise.all([item.categoryName, item.symptom].map(englishName =>
    translateClinicalTermToUrduAsync({ englishName, rawCategory: item.categoryName, pageNumber: item.sourcePage })
  ));
  meta.urduCategory = category.urduName;
  meta.urduSymptom = symptom.urduName;
  meta.warnings = (meta.warnings || []).filter(w => w !== "Urdu translation requires review.");
  if (category.needsUrduReview || symptom.needsUrduReview) meta.warnings.push("Urdu translation requires review.");
  item.needsManualReview ||= meta.warnings.length > 0;
  item.reviewNotes = JSON.stringify(meta);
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
    const seenPageHashes = new Set<string>();

    // Read-only lookup of existing clinical repositories for duplicate-safe candidate classification
    const [existingComplaints, existingSymptoms] = await Promise.all([
      db.chiefComplaint.findMany({ select: { name: true } }),
      db.clinicalSymptom.findMany({ select: { englishName: true } }),
    ]);
    const existingComplaintMap = new Map(
      existingComplaints.map((c) => [c.name.trim().toLowerCase(), c.name])
    );
    const existingSymptomMap = new Map(
      existingSymptoms.map((s) => [s.englishName.trim().toLowerCase(), s.englishName])
    );

    for (const page of pages) {
      const pageClass = classifyKnowledgePage(page.pageNumber, page.text, seenPageHashes);
      const pageNote =
        page.errorMessage ||
        (!pageClass.shouldExtractClinical
          ? `[${pageClass.category}] ${pageClass.reason}`
          : null);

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
            page.ocrStatus === "OCR_REQUIRED"
              ? "NEEDS_OCR"
              : pageClass.shouldExtractClinical
                ? "EXTRACTED"
                : pageClass.category,
          errorMessage: pageNote,
        },
        create: {
          documentId,
          pageNumber: page.pageNumber,
          extractedText: page.text,
          ocrStatus: page.ocrStatus,
          verificationStatus:
            page.ocrStatus === "OCR_REQUIRED"
              ? "NEEDS_OCR"
              : pageClass.shouldExtractClinical
                ? "EXTRACTED"
                : pageClass.category,
          errorMessage: pageNote,
        },
      });

      if (page.ocrStatus !== "OCR_REQUIRED" && pageClass.shouldExtractClinical && page.text.trim().length > 0) {
        const parsed = parseKnowledgePageEntries(
          page.text,
          page.pageNumber,
          currentCategory,
          { skipPageClassification: true }
        );
        currentCategory = parsed.lastCategory;
        extractedEntries += parsed.entries.length;

        for (let idx = 0; idx < parsed.entries.length; idx++) {
          const item = parsed.entries[idx];
          await translateStagedEntry(item);
          // Annotate read-only repository match classification in reviewNotes JSON
          if (item.reviewNotes && item.reviewNotes.startsWith("{")) {
            try {
              const meta = JSON.parse(item.reviewNotes) as StructuredEntryReviewMetadata;
              const normSym = item.symptom.trim().toLowerCase();
              const exactSym = existingSymptomMap.get(normSym);
              const exactCc = existingComplaintMap.get(item.categoryName.trim().toLowerCase());
              if (exactSym) {
                meta.existingMatchClassification = "EXACT_EXISTING_MATCH";
                meta.matchedRecordName = exactSym;
              } else {
                const variantSym = Array.from(existingSymptomMap.entries()).find(
                  ([k]) => k.includes(normSym.slice(0, 24)) || normSym.includes(k)
                );
                if (variantSym) {
                  meta.existingMatchClassification = "POSSIBLE_VARIANT";
                  meta.matchedRecordName = variantSym[1];
                } else if (exactCc) {
                  meta.existingMatchClassification = "NEW_CANDIDATE";
                  meta.matchedRecordName = `Chief Complaint match: ${exactCc}`;
                }
              }
              item.reviewNotes = JSON.stringify(meta);
            } catch {
              // Keep existing reviewNotes
            }
          }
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
            if (dupMatch) {
              duplicateEntries++;
              const metadata = JSON.parse(item.reviewNotes || "{}") as StructuredEntryReviewMetadata;
              metadata.warnings.push(`Potential duplicate on page ${dupMatch.sourcePage}.`);
              item.reviewNotes = JSON.stringify(metadata);
            }

            const entryKey = `kl-${sourceId.slice(-6)}-${versionId.slice(-6)}-p${item.sourcePage}-i${idx}-${slugifyKnowledgeText(item.symptom).slice(0, 32)}`;

            const masterCategory = mapSourceCategoryToMasterCategory(item.categoryName);
            const existingSamePage = dupMatch
              ? await db.knowledgeEntry.findFirst({
                  where: {
                    sourceId,
                    versionId,
                    sourcePage: item.sourcePage,
                    symptom: dupMatch.symptom,
                  },
                  select: { id: true, verificationStatus: true },
                })
              : null;

            const prior = existingSamePage || await db.knowledgeEntry.findUnique({ where: { entryKey }, select: { id: true, verificationStatus: true } });
            if (prior && prior.verificationStatus !== "REVIEW_REQUIRED") continue;
            const createdEntry = existingSamePage
              ? await db.knowledgeEntry.update({
                  where: { id: existingSamePage.id },
                  data: {
                    categoryId,
                    categoryName: item.categoryName,
                    subcategory: masterCategory,
                    symptom: item.symptom,
                    title: item.symptom,
                    originalText: item.originalText,
                    sourcePage: item.sourcePage,
                    reviewNotes: item.reviewNotes,
                  },
                })
              : await db.knowledgeEntry.upsert({
                  where: { entryKey },
                  update: {
                    categoryId,
                    categoryName: item.categoryName,
                    subcategory: masterCategory,
                    symptom: item.symptom,
                    title: item.symptom,
                    originalText: item.originalText,
                    sourcePage: item.sourcePage,
                    needsManualReview: item.needsManualReview || Boolean(dupMatch),
                    duplicateOfEntryId: dupMatch?.id ?? null,
                    reviewNotes: item.reviewNotes,
                  },
                  create: {
                    entryKey,
                    sourceId,
                    versionId,
                    categoryId,
                    categoryName: item.categoryName,
                    subcategory: masterCategory,
                    entryType: "SYMPTOM_REMEDY",
                    title: item.symptom,
                    symptom: item.symptom,
                    originalText: item.originalText,
                    sourcePage: item.sourcePage,
                    verificationStatus: "REVIEW_REQUIRED",
                    needsManualReview: item.needsManualReview || Boolean(dupMatch),
                    duplicateOfEntryId: dupMatch?.id ?? null,
                    reviewNotes: item.reviewNotes,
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

/**
 * Safely reprocesses an existing KnowledgeDocument in isolated staging ONLY:
 * - Reads the stored PDF/DOCX/TXT from disk (or legacy base64)
 * - Preserves newlines & tabs, classifies pages, and updates KnowledgePage records in place
 * - Replaces ONLY unapproved REVIEW_REQUIRED entries and PENDING discovery candidates for this version
 * - Never touches approved/published entries or existing clinical repositories
 */
export async function reprocessKnowledgeDocumentStaging(params: {
  sourceId: string;
  versionId: string;
  actorUserId: string;
  maxPages?: number;
}) {
  const { sourceId, versionId, actorUserId, maxPages = DEFAULT_MAX_PAGE_COUNT } = params;

  const doc = await db.knowledgeDocument.findFirst({
    where: { sourceId, versionId },
    orderBy: { createdAt: "desc" },
  });
  if (!doc) {
    throw new KnowledgeUploadError({
      code: "NOT_FOUND",
      message: "Stored knowledge document not found for this version.",
      stage: "STORAGE",
      httpStatus: 404,
      retryable: false,
    });
  }

  const buffer = await readKnowledgeDocumentBytes(doc);
  if (!buffer) {
    throw new KnowledgeUploadError({
      code: "STORAGE_READ_FAILED",
      message: "Stored document file could not be read from disk.",
      stage: "STORAGE",
      httpStatus: 500,
      retryable: false,
    });
  }

  const preExtracted = await extractDocumentPages(buffer, doc.mimeType, maxPages);

  // Clean up unapproved staging rows and any legacy pre-X/Y broken rows (subcategory: null) for this version
  await db.$transaction([
    db.knowledgeEntry.deleteMany({
      where: {
        sourceId,
        versionId,
        verificationStatus: "REVIEW_REQUIRED",
      },
    }),
    db.symptomDiscoveryCandidate.deleteMany({
      where: { sourceId, sourceVersionId: versionId, reviewStatus: "PENDING", translationStatus: { notIn: ["EDITED", "APPROVED"] } },
    }),
    db.chiefComplaintCandidate.deleteMany({
      where: { sourceId, sourceVersionId: versionId, reviewStatus: "PENDING", isManuallyEdited: false, isManuallyVerified: false, translationStatus: { notIn: ["EDITED", "APPROVED"] } },
    }),
    db.knowledgeAuditLog.create({
      data: {
        sourceId,
        userId: actorUserId,
        action: "REPROCESS_STAGING_STARTED",
        newValue: JSON.stringify({ versionId, documentId: doc.id, totalPages: preExtracted.totalPages }),
      },
    }),
  ]);

  const job = await runKnowledgeDocumentIngestionJob({
    sourceId,
    versionId,
    documentId: doc.id,
    buffer,
    mimeType: doc.mimeType,
    maxPages,
    actorUserId,
    preExtracted,
  });

  return { success: true, documentId: doc.id, versionId, job };
}
