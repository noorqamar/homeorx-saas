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
    lower.includes("<foreignobject") ||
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

export function bufferToDataUrl(buffer: Buffer, mimeType: string): string {
  return `data:${mimeType};base64,${buffer.toString("base64")}`;
}
