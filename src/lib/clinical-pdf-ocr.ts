"use client";

export type IntakeOcrLangMode = "en-US" | "ur-PK" | "en-PK";

export interface BrowserImageOcrResult {
  text: string;
  warnings: string[];
}

export interface BrowserScannedPdfOcrResult {
  text: string;
  pageCount: number;
  warnings: string[];
}

const DEFAULT_MAX_PDF_OCR_PAGES = 8;
const PDF_RENDER_SCALE = 2.0;

function resolveTesseractLang(langMode: IntakeOcrLangMode): string {
  return langMode === "ur-PK" || langMode === "en-PK" ? "eng+urd" : "eng";
}

async function createOcrWorker(langMode: IntakeOcrLangMode) {
  const { createWorker } = await import("tesseract.js");
  const primaryLang = resolveTesseractLang(langMode);

  try {
    const worker = await createWorker(primaryLang);
    return { worker, warnings: [] as string[] };
  } catch (err) {
    if (primaryLang !== "eng") {
      const worker = await createWorker("eng");
      return {
        worker,
        warnings: [
          "Urdu OCR language data could not be loaded; fell back to English (eng) OCR.",
        ],
      };
    }
    throw err;
  }
}

export async function runBrowserImageOcr(
  file: File,
  langMode: IntakeOcrLangMode
): Promise<BrowserImageOcrResult> {
  if (typeof window === "undefined") {
    throw new Error("Browser image OCR can only run in a browser environment.");
  }

  const { worker, warnings } = await createOcrWorker(langMode);
  try {
    const result = await worker.recognize(file);
    const text = (result?.data?.text || "").trim();
    return { text, warnings };
  } finally {
    await worker.terminate().catch(() => undefined);
  }
}

export async function runBrowserScannedPdfOcr(
  file: File,
  langMode: IntakeOcrLangMode,
  maxPages: number = DEFAULT_MAX_PDF_OCR_PAGES,
  onProgress?: (page: number, total: number) => void
): Promise<BrowserScannedPdfOcrResult> {
  if (typeof window === "undefined") {
    throw new Error("Browser PDF OCR can only run in a browser environment.");
  }

  const pdfjsLib = await import("pdfjs-dist");
  if (!pdfjsLib.GlobalWorkerOptions.workerSrc) {
    try {
      pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
        "pdfjs-dist/build/pdf.worker.min.mjs",
        import.meta.url
      ).toString();
    } catch {
      pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`;
    }
  }

  const data = new Uint8Array(await file.arrayBuffer());
  const loadingTask = pdfjsLib.getDocument({ data });
  const pdfDoc = await loadingTask.promise;

  const warnings: string[] = [];
  const totalPages = pdfDoc.numPages;
  const effectiveMaxPages = Math.max(1, Math.min(maxPages, DEFAULT_MAX_PDF_OCR_PAGES));
  const pagesToProcess = Math.min(totalPages, effectiveMaxPages);

  if (totalPages > pagesToProcess) {
    warnings.push(
      `PDF has ${totalPages} pages; client-side OCR was capped at the first ${pagesToProcess} pages.`
    );
  }

  const { worker, warnings: workerWarnings } = await createOcrWorker(langMode);
  warnings.push(...workerWarnings);

  const pageTexts: string[] = [];

  try {
    for (let pageNum = 1; pageNum <= pagesToProcess; pageNum++) {
      onProgress?.(pageNum, pagesToProcess);
      const page = await pdfDoc.getPage(pageNum);
      const canvas = document.createElement("canvas");

      try {
        const viewport = page.getViewport({ scale: PDF_RENDER_SCALE });
        const context = canvas.getContext("2d");
        if (!context) {
          warnings.push(`Skipped page ${pageNum}: unable to acquire 2D canvas context.`);
          continue;
        }

        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);

        await page.render({
          canvas,
          canvasContext: context,
          viewport,
        }).promise;

        const ocrResult = await worker.recognize(canvas);
        const pageText = (ocrResult?.data?.text || "").trim();
        if (pageText) {
          pageTexts.push(`[Page ${pageNum}]\n${pageText}`);
        }
      } finally {
        canvas.width = 0;
        canvas.height = 0;
        try {
          page.cleanup();
        } catch {
          // ignore cleanup errors
        }
      }
    }
  } finally {
    await worker.terminate().catch(() => undefined);
    await loadingTask.destroy().catch(() => undefined);
  }

  return {
    text: pageTexts.join("\n\n").trim(),
    pageCount: pagesToProcess,
    warnings,
  };
}
