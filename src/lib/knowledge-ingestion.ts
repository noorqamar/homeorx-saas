import crypto from "node:crypto";
import { db } from "./db";
import { slugifyKnowledgeText } from "./knowledge-library-migration";

export const DEFAULT_MAX_UPLOAD_BYTES = 15 * 1024 * 1024; // 15 MB
export const DEFAULT_MAX_PAGE_COUNT = 500;

export { SUPPORTED_SOURCE_TYPES } from "./knowledge-constants";

export const ALLOWED_INGESTION_MIMES = new Set([
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "text/plain",
]);

export function validateKnowledgeUploadFile(
  fileName: string,
  mimeType: string,
  byteLength: number,
  maxBytes = DEFAULT_MAX_UPLOAD_BYTES
): { valid: true; normalizedMime: string } | { valid: false; error: string } {
  const lowerName = fileName.toLowerCase();
  let normalizedMime = mimeType.trim().toLowerCase();

  if (!normalizedMime || normalizedMime === "application/octet-stream") {
    if (lowerName.endsWith(".pdf")) normalizedMime = "application/pdf";
    else if (lowerName.endsWith(".docx"))
      normalizedMime =
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
    else if (lowerName.endsWith(".txt")) normalizedMime = "text/plain";
  }

  if (!ALLOWED_INGESTION_MIMES.has(normalizedMime)) {
    return {
      valid: false,
      error: "Unsupported file format. Please upload a PDF, DOCX, or TXT file.",
    };
  }

  if (!Number.isFinite(byteLength) || byteLength <= 0) {
    return { valid: false, error: "Uploaded file is empty." };
  }

  if (byteLength > maxBytes) {
    const maxMb = Math.round((maxBytes / (1024 * 1024)) * 10) / 10;
    return {
      valid: false,
      error: `File size exceeds the ${maxMb} MB limit.`,
    };
  }

  return { valid: true, normalizedMime };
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

export async function extractDocumentPages(
  buffer: Buffer,
  mimeType: string,
  maxPages = DEFAULT_MAX_PAGE_COUNT
): Promise<{ pages: ExtractedPageContent[]; totalPages: number }> {
  if (mimeType === "application/pdf") {
    const pdfParseMod = await import("pdf-parse");
    const pdfParse = (pdfParseMod as any).default || pdfParseMod;
    const pageTexts: string[] = [];

    const data = await pdfParse(buffer, {
      max: maxPages,
      pagerender: async (pageData: any) => {
        const textContent = await pageData.getTextContent();
        const strings = (textContent.items || []).map((item: any) => item.str || "");
        const joined = strings.join(" ").replace(/\s+/g, " ").trim();
        pageTexts.push(joined);
        return joined;
      },
    });

    const totalPages = Math.max(pageTexts.length, Number(data?.numpages || 0));
    const pages: ExtractedPageContent[] = [];

    for (let i = 0; i < totalPages; i++) {
      const text = (pageTexts[i] || "").trim();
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

    return { pages, totalPages };
  }

  if (
    mimeType ===
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  ) {
    const mammoth = await import("mammoth");
    const result = await mammoth.extractRawText({ buffer });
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
}) {
  const { sourceId, versionId, documentId, buffer, mimeType, maxPages, actorUserId } =
    params;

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
    await db.knowledgeSource.update({
      where: { id: sourceId },
      data: { status: "PROCESSING" },
    });
    await db.knowledgeSourceVersion.update({
      where: { id: versionId },
      data: { status: "PROCESSING" },
    });

    const { pages, totalPages } = await extractDocumentPages(
      buffer,
      mimeType,
      maxPages ?? DEFAULT_MAX_PAGE_COUNT
    );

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
    await db.knowledgeDocument.update({
      where: { id: documentId },
      data: { extractionStatus: finalStatus },
    });
    await db.knowledgeSourceVersion.update({
      where: { id: versionId },
      data: { status: finalStatus },
    });
    await db.knowledgeSource.update({
      where: { id: sourceId },
      data: { status: finalStatus },
    });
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
    await db.knowledgeSource.update({
      where: { id: sourceId },
      data: { status: "FAILED" },
    });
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
