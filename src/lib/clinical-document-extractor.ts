import crypto from "node:crypto";
import { extractDocumentPages } from "@/lib/knowledge-ingestion";

export const MAX_CLINICAL_DOCUMENT_BYTES = 8 * 1024 * 1024; // 8 MB

export const SUPPORTED_CLINICAL_MIME_TYPES = new Set([
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "text/plain",
  "image/jpeg",
  "image/png",
]);

export const SUPPORTED_CLINICAL_EXTENSIONS = new Set([
  ".pdf",
  ".docx",
  ".txt",
  ".jpg",
  ".jpeg",
  ".png",
]);

export interface DocumentValidationResult {
  valid: boolean;
  resolvedMime: string;
  error?: string;
}

export interface ClinicalDocumentExtractionResult {
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  sha256: string;
  status: "EXTRACTED" | "OCR_REQUIRED" | "FAILED";
  extractedText: string;
  pageCount: number;
  ocrRequired: boolean;
  warnings: string[];
  errorMessage?: string;
}

export function inferClinicalMimeType(fileName: string, declaredMime?: string): string {
  const ext = fileName.trim().toLowerCase().slice(fileName.lastIndexOf("."));
  if (ext === ".pdf") return "application/pdf";
  if (ext === ".docx") {
    return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  }
  if (ext === ".txt") return "text/plain";
  if (ext === ".jpg" || ext === ".jpeg") return "image/jpeg";
  if (ext === ".png") return "image/png";
  return (declaredMime || "").trim().toLowerCase();
}

export function validateClinicalDocumentBuffer(params: {
  fileName: string;
  declaredMime?: string;
  buffer: Buffer;
}): DocumentValidationResult {
  const { fileName, declaredMime, buffer } = params;
  const cleanName = (fileName || "").trim();
  const dotIdx = cleanName.lastIndexOf(".");
  const ext = dotIdx >= 0 ? cleanName.slice(dotIdx).toLowerCase() : "";

  if (!ext || !SUPPORTED_CLINICAL_EXTENSIONS.has(ext)) {
    return {
      valid: false,
      resolvedMime: "",
      error: "Unsupported file type. Allowed formats: PDF, DOCX, TXT, JPG, JPEG, PNG.",
    };
  }

  if (!buffer || buffer.length === 0) {
    return {
      valid: false,
      resolvedMime: "",
      error: "The uploaded file is empty.",
    };
  }

  if (buffer.length > MAX_CLINICAL_DOCUMENT_BYTES) {
    return {
      valid: false,
      resolvedMime: "",
      error: "File exceeds the 8 MB clinical document size limit.",
    };
  }

  const resolvedMime = inferClinicalMimeType(cleanName, declaredMime);
  if (!SUPPORTED_CLINICAL_MIME_TYPES.has(resolvedMime)) {
    return {
      valid: false,
      resolvedMime: "",
      error: "Unsupported MIME type for clinical document.",
    };
  }

  // Magic-byte signature checks
  if (resolvedMime === "application/pdf") {
    const header = buffer.subarray(0, 5).toString("ascii");
    if (header !== "%PDF-") {
      return {
        valid: false,
        resolvedMime,
        error: "Corrupted or invalid PDF file signature.",
      };
    }
  } else if (
    resolvedMime ===
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  ) {
    const isZip =
      buffer.length >= 4 &&
      buffer[0] === 0x50 &&
      buffer[1] === 0x4b &&
      buffer[2] === 0x03 &&
      buffer[3] === 0x04;
    if (!isZip) {
      return {
        valid: false,
        resolvedMime,
        error: "Corrupted or invalid DOCX file signature.",
      };
    }
  } else if (resolvedMime === "image/png") {
    const isPng =
      buffer.length >= 4 &&
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47;
    if (!isPng) {
      return {
        valid: false,
        resolvedMime,
        error: "Corrupted or invalid PNG image signature.",
      };
    }
  } else if (resolvedMime === "image/jpeg") {
    const isJpeg =
      buffer.length >= 3 &&
      buffer[0] === 0xff &&
      buffer[1] === 0xd8 &&
      buffer[2] === 0xff;
    if (!isJpeg) {
      return {
        valid: false,
        resolvedMime,
        error: "Corrupted or invalid JPEG image signature.",
      };
    }
  } else if (resolvedMime === "text/plain") {
    if (buffer.includes(0x00)) {
      return {
        valid: false,
        resolvedMime,
        error: "Invalid TXT file: binary content detected.",
      };
    }
  }

  return { valid: true, resolvedMime };
}

export async function extractClinicalDocumentText(params: {
  fileName: string;
  declaredMime?: string;
  buffer: Buffer;
}): Promise<ClinicalDocumentExtractionResult> {
  const validation = validateClinicalDocumentBuffer(params);
  const sha256 = crypto.createHash("sha256").update(params.buffer).digest("hex");

  if (!validation.valid) {
    return {
      fileName: params.fileName,
      mimeType: validation.resolvedMime || params.declaredMime || "application/octet-stream",
      sizeBytes: params.buffer.length,
      sha256,
      status: "FAILED",
      extractedText: "",
      pageCount: 0,
      ocrRequired: false,
      warnings: [],
      errorMessage: validation.error || "Document validation failed.",
    };
  }

  const mime = validation.resolvedMime;

  // Images are validated on the server and processed via client-side OCR (tesseract.js)
  if (mime === "image/jpeg" || mime === "image/png") {
    return {
      fileName: params.fileName,
      mimeType: mime,
      sizeBytes: params.buffer.length,
      sha256,
      status: "OCR_REQUIRED",
      extractedText: "",
      pageCount: 1,
      ocrRequired: true,
      warnings: ["Image requires OCR extraction."],
    };
  }

  try {
    const { pages, totalPages } = await extractDocumentPages(params.buffer, mime, 25);
    const warnings: string[] = [];
    let ocrPages = 0;
    const textParts: string[] = [];

    for (const page of pages) {
      if (page.ocrStatus === "OCR_REQUIRED") {
        ocrPages++;
      }
      if (page.text && page.text.trim().length > 0) {
        textParts.push(
          totalPages > 1 ? `[Page ${page.pageNumber}]\n${page.text.trim()}` : page.text.trim()
        );
      }
    }

    const combined = textParts.join("\n\n").trim();

    if (ocrPages > 0 && combined.length < 20) {
      warnings.push(
        `Scanned PDF detected (${ocrPages}/${totalPages} page(s) have minimal selectable text).`
      );
      return {
        fileName: params.fileName,
        mimeType: mime,
        sizeBytes: params.buffer.length,
        sha256,
        status: "OCR_REQUIRED",
        extractedText: combined,
        pageCount: totalPages,
        ocrRequired: true,
        warnings,
      };
    }

    if (ocrPages > 0) {
      warnings.push(`${ocrPages} page(s) had minimal selectable text and may be scanned.`);
    }

    if (!combined) {
      return {
        fileName: params.fileName,
        mimeType: mime,
        sizeBytes: params.buffer.length,
        sha256,
        status: "FAILED",
        extractedText: "",
        pageCount: totalPages,
        ocrRequired: false,
        warnings,
        errorMessage: "No readable text found in document.",
      };
    }

    return {
      fileName: params.fileName,
      mimeType: mime,
      sizeBytes: params.buffer.length,
      sha256,
      status: "EXTRACTED",
      extractedText: combined,
      pageCount: totalPages,
      ocrRequired: false,
      warnings,
    };
  } catch (err: any) {
    const rawMsg = String(err?.message || err || "").toLowerCase();
    const isEncrypted = rawMsg.includes("password") || rawMsg.includes("encrypted");
    return {
      fileName: params.fileName,
      mimeType: mime,
      sizeBytes: params.buffer.length,
      sha256,
      status: "FAILED",
      extractedText: "",
      pageCount: 0,
      ocrRequired: false,
      warnings: [],
      errorMessage: isEncrypted
        ? "This PDF is password-protected or encrypted. Please upload an unencrypted copy."
        : "Unable to extract text from this document. The file may be corrupted or malformed.",
    };
  }
}
