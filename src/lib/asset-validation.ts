export type ClinicAssetType = "logo" | "signature";

export const MAX_CLINIC_ASSET_BYTES = 2 * 1024 * 1024; // 2 MB

const ALLOWED_LOGO_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/svg+xml",
]);

const ALLOWED_SIGNATURE_TYPES = new Set(["image/png", "image/jpeg", "image/jpg"]);

export function validateClinicAssetFile(
  assetType: ClinicAssetType,
  mimeType: string,
  byteLength: number
): { valid: true; normalizedMime: string } | { valid: false; error: string } {
  const normalizedMime = mimeType.trim().toLowerCase() === "image/jpg"
    ? "image/jpeg"
    : mimeType.trim().toLowerCase();

  const allowedSet =
    assetType === "logo" ? ALLOWED_LOGO_TYPES : ALLOWED_SIGNATURE_TYPES;

  if (!allowedSet.has(normalizedMime)) {
    return {
      valid: false,
      error:
        assetType === "logo"
          ? "Unsupported logo format. Please upload PNG, JPG/JPEG, or SVG."
          : "Unsupported signature format. Please upload PNG or JPG/JPEG.",
    };
  }

  if (!Number.isFinite(byteLength) || byteLength <= 0) {
    return { valid: false, error: "Selected file is empty." };
  }

  if (byteLength > MAX_CLINIC_ASSET_BYTES) {
    return { valid: false, error: "File size must not exceed 2 MB." };
  }

  return { valid: true, normalizedMime };
}

export function sanitizeSvgContent(svgText: string): { valid: true } | { valid: false; error: string } {
  const lower = svgText.toLowerCase();
  if (
    lower.includes("<script") ||
    lower.includes("javascript:") ||
    lower.includes("data:text/html") ||
    lower.includes("<foreignobject") ||
    lower.includes("<iframe") ||
    lower.includes("<object") ||
    lower.includes("<embed") ||
    /\bon[a-z]+\s*=/.test(lower)
  ) {
    return {
      valid: false,
      error: "SVG contains prohibited active scripts or event handlers.",
    };
  }
  if (!lower.includes("<svg")) {
    return { valid: false, error: "Invalid SVG image file." };
  }
  return { valid: true };
}

/**
 * Verifies actual file magic bytes against declared MIME type to prevent MIME-spoofed uploads.
 */
export function validateImageMagicBytes(
  buffer: Buffer,
  normalizedMime: string
): { valid: true } | { valid: false; error: string } {
  if (normalizedMime === "image/png") {
    const isPng =
      buffer.length >= 8 &&
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47 &&
      buffer[4] === 0x0d &&
      buffer[5] === 0x0a &&
      buffer[6] === 0x1a &&
      buffer[7] === 0x0a;
    return isPng ? { valid: true } : { valid: false, error: "Invalid PNG file signature." };
  }

  if (normalizedMime === "image/jpeg") {
    const isJpeg =
      buffer.length >= 3 &&
      buffer[0] === 0xff &&
      buffer[1] === 0xd8 &&
      buffer[2] === 0xff;
    return isJpeg ? { valid: true } : { valid: false, error: "Invalid JPEG file signature." };
  }

  if (normalizedMime === "image/svg+xml") {
    return sanitizeSvgContent(buffer.toString("utf8"));
  }

  return { valid: false, error: "Unsupported image format." };
}

export function bufferToDataUrl(buffer: Buffer, mimeType: string): string {
  return `data:${mimeType};base64,${buffer.toString("base64")}`;
}
