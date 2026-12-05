export const A4_WIDTH_MM = 210;
export const A4_HEIGHT_MM = 297;
export const A4_ASPECT_RATIO = A4_WIDTH_MM / A4_HEIGHT_MM;

// Standard CSS 96 DPI pixel equivalents for 210mm x 297mm
export const MM_TO_PX = 96 / 25.4;
export const A4_WIDTH_PX = Math.round(A4_WIDTH_MM * MM_TO_PX); // 794px
export const A4_HEIGHT_PX = Math.round(A4_HEIGHT_MM * MM_TO_PX); // 1123px

export const MIN_PREVIEW_ZOOM = 0.65;
export const MAX_PREVIEW_ZOOM = 1.5;
export const ZOOM_PRESETS = [0.65, 0.75, 0.85, 1.0, 1.1, 1.25, 1.5] as const;

export interface A4FitResult {
  scale: number;
  scaledWidth: number;
  scaledHeight: number;
  zoomPercent: number;
}

/**
 * Computes the readable width-based zoom scale (defaulting to ~85%-100% on desktop/laptop)
 * while allowing vertical scrolling when A4 height exceeds the modal viewport.
 */
export function computeA4WidthScale({
  viewportWidth,
  paddingX = 40,
  minReadableScale = 0.85,
  maxScale = 1,
  fitMobileViewport = false,
}: {
  viewportWidth: number;
  paddingX?: number;
  minReadableScale?: number;
  maxScale?: number;
  fitMobileViewport?: boolean;
}): A4FitResult {
  if (viewportWidth <= 0) {
    const fallback = fitMobileViewport ? 0.45 : minReadableScale;
    return {
      scale: fallback,
      scaledWidth: Math.round(A4_WIDTH_PX * fallback),
      scaledHeight: Math.round(A4_HEIGHT_PX * fallback),
      zoomPercent: Math.round(fallback * 100),
    };
  }

  const availableWidth = Math.max(120, viewportWidth - paddingX);
  const rawWidthScale = availableWidth / A4_WIDTH_PX;

  // On desktop/laptop (>= ~720px viewport width), keep scale in readable >=85% range.
  // When fitMobileViewport=true, allow scaling down to 0.32 so 320px-480px mobile screens
  // fit the full 210mm A4 sheet cleanly without horizontal clipping.
  const floorScale =
    viewportWidth >= 720
      ? minReadableScale
      : fitMobileViewport
      ? 0.32
      : MIN_PREVIEW_ZOOM;
  const clamped = Math.min(maxScale, Math.max(floorScale, rawWidthScale));
  const scale = Math.round(clamped * 100) / 100;

  return {
    scale,
    scaledWidth: Math.round(A4_WIDTH_PX * scale),
    scaledHeight: Math.round(A4_HEIGHT_PX * scale),
    zoomPercent: Math.round(scale * 100),
  };
}

/**
 * Computes the largest uniform scale factor (<= maxScale) that fits an entire
 * 210mm x 297mm A4 sheet inside the available preview viewport.
 */
export function computeA4FitScale({
  viewportWidth,
  viewportHeight,
  paddingX = 24,
  paddingY = 24,
  maxScale = 1,
  minScale = 0.2,
}: {
  viewportWidth: number;
  viewportHeight: number;
  paddingX?: number;
  paddingY?: number;
  maxScale?: number;
  minScale?: number;
}): A4FitResult {
  if (viewportWidth <= 0 || viewportHeight <= 0) {
    return {
      scale: minScale,
      scaledWidth: Math.round(A4_WIDTH_PX * minScale),
      scaledHeight: Math.round(A4_HEIGHT_PX * minScale),
      zoomPercent: Math.round(minScale * 100),
    };
  }

  const availableWidth = Math.max(80, viewportWidth - paddingX);
  const availableHeight = Math.max(80, viewportHeight - paddingY);

  const rawScale = Math.min(
    availableWidth / A4_WIDTH_PX,
    availableHeight / A4_HEIGHT_PX,
    maxScale
  );

  const scale = Math.max(minScale, rawScale);

  return {
    scale,
    scaledWidth: Math.round(A4_WIDTH_PX * scale),
    scaledHeight: Math.round(A4_HEIGHT_PX * scale),
    zoomPercent: Math.round(scale * 100),
  };
}

/**
 * Steps to the next zoom preset or clamped increment.
 */
export function stepZoomScale(
  currentScale: number,
  direction: "in" | "out",
  minZoom = MIN_PREVIEW_ZOOM
): number {
  const presets = minZoom < MIN_PREVIEW_ZOOM
    ? [0.35, 0.45, 0.55, ...ZOOM_PRESETS]
    : [...ZOOM_PRESETS];
  const epsilon = 0.015;
  if (direction === "in") {
    const next = presets.find((z) => z > currentScale + epsilon);
    return next ?? MAX_PREVIEW_ZOOM;
  }
  const reversed = [...presets].reverse();
  const prev = reversed.find((z) => z < currentScale - epsilon);
  return prev ?? minZoom;
}

/**
 * Preserves relative vertical scroll position when zoom changes.
 */
export function computeScrollTopAfterZoom(
  currentScrollTop: number,
  previousScale: number,
  nextScale: number
): number {
  if (previousScale <= 0 || nextScale <= 0) return currentScrollTop;
  return Math.max(0, Math.round(currentScrollTop * (nextScale / previousScale)));
}

/**
 * Checks whether an unscaled A4 paper element's content exceeds 297mm height.
 */
export function isA4ContentOverflowing(
  contentHeightPx: number,
  tolerancePx = 4
): boolean {
  return contentHeightPx > A4_HEIGHT_PX + tolerancePx;
}
