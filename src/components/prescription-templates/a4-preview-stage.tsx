"use client";

import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { AlertTriangle } from "lucide-react";
import {
  A4_HEIGHT_PX,
  A4_WIDTH_PX,
  MAX_PREVIEW_ZOOM,
  computeA4FitScale,
  computeA4WidthScale,
  computeScrollTopAfterZoom,
  isA4ContentOverflowing,
} from "@/lib/a4-preview";

interface A4PreviewStageProps {
  children: React.ReactNode;
  zoomMode?: "fit-width" | "fit-page" | "manual";
  manualScale?: number;
  edgeToEdge?: boolean;
  fitMobileViewport?: boolean;
  onScaleChange?: (scale: number, zoomPercent: number) => void;
  onOverflowChange?: (overflowing: boolean) => void;
}

/**
 * Two-layer A4 preview stage with readable width-based default zoom (85%-100% on desktop)
 * and smooth vertical scrolling in the outer preview viewport:
 * - Layer 1 (Preview Viewport): measures available modal body width via ResizeObserver,
 *   scrolls vertically from top header to bottom footer, and centers A4 paper horizontally.
 * - Layer 2 (Actual A4 Paper): renders at exact 210mm x 297mm (794px x 1123px) portrait
 *   dimensions and scales uniformly without altering print output.
 */
export function A4PreviewStage({
  children,
  zoomMode = "fit-width",
  manualScale = 1,
  edgeToEdge = false,
  fitMobileViewport = true,
  onScaleChange,
  onOverflowChange,
}: A4PreviewStageProps) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const paperContentRef = useRef<HTMLDivElement>(null);
  const prevScaleRef = useRef<number | null>(null);

  const [viewportWidth, setViewportWidth] = useState(0);
  const [viewportHeight, setViewportHeight] = useState(0);
  const [isOverflowing, setIsOverflowing] = useState(false);
  const [pageCount, setPageCount] = useState(1);

  // Measure Layer 1 viewport dimensions synchronously before paint on mount and on resize
  const useIsomorphicLayoutEffect =
    typeof window !== "undefined" ? useLayoutEffect : useEffect;

  useIsomorphicLayoutEffect(() => {
    const el = viewportRef.current;
    if (!el) return;

    const updateSize = () => {
      setViewportWidth(el.clientWidth);
      setViewportHeight(el.clientHeight || window.innerHeight - 180);
    };

    updateSize();

    if (typeof ResizeObserver !== "undefined") {
      const observer = new ResizeObserver(updateSize);
      observer.observe(el);
      return () => observer.disconnect();
    }

    window.addEventListener("resize", updateSize);
    return () => window.removeEventListener("resize", updateSize);
  }, []);

  const widthFit = computeA4WidthScale({
    viewportWidth,
    paddingX: edgeToEdge ? 0 : 16,
    minReadableScale: 0.85,
    maxScale: MAX_PREVIEW_ZOOM,
    fitMobileViewport,
  });

  const pageFit = computeA4FitScale({
    viewportWidth,
    viewportHeight: viewportHeight || 720,
    paddingX: edgeToEdge ? 8 : 24,
    paddingY: 16,
    maxScale: MAX_PREVIEW_ZOOM,
    minScale: 0.28,
  });

  const activeScale =
    viewportWidth <= 0
      ? zoomMode === "manual"
        ? manualScale
        : 1
      : zoomMode === "fit-width"
      ? widthFit.scale
      : zoomMode === "fit-page"
      ? pageFit.scale
      : manualScale;
  const activeZoomPercent = Math.round(activeScale * 100);
  const scaledWidth = Math.round(A4_WIDTH_PX * activeScale);
  const scaledHeight =
    pageCount > 1
      ? Math.round((A4_HEIGHT_PX * pageCount + (pageCount - 1) * 24) * activeScale)
      : Math.round(A4_HEIGHT_PX * activeScale);

  useEffect(() => {
    onScaleChange?.(activeScale, activeZoomPercent);
  }, [activeScale, activeZoomPercent, onScaleChange]);

  // Preserve sensible scroll position when zoom changes
  useLayoutEffect(() => {
    const viewport = viewportRef.current;
    const prevScale = prevScaleRef.current;
    if (viewport && prevScale !== null && Math.abs(prevScale - activeScale) > 0.001) {
      viewport.scrollTop = computeScrollTopAfterZoom(
        viewport.scrollTop,
        prevScale,
        activeScale
      );
    }
    prevScaleRef.current = activeScale;
  }, [activeScale]);

  // Measure Layer 2 unscaled paper sheets for content overflow beyond 297mm
  useLayoutEffect(() => {
    const container = paperContentRef.current;
    if (!container) return;

    const checkOverflow = () => {
      const sheets = container.querySelectorAll<HTMLElement>(".a4-page");
      setPageCount(Math.max(1, sheets.length));

      let anyOverflow = false;
      sheets.forEach((sheet) => {
        if (isA4ContentOverflowing(sheet.scrollHeight)) {
          anyOverflow = true;
        }
      });

      setIsOverflowing(anyOverflow);
      onOverflowChange?.(anyOverflow);
    };

    checkOverflow();

    if (typeof ResizeObserver !== "undefined") {
      const observer = new ResizeObserver(checkOverflow);
      observer.observe(container);
      return () => observer.disconnect();
    }
  }, [children, onOverflowChange]);

  return (
    <div
      className={
        edgeToEdge
          ? "flex-1 min-h-0 flex flex-col bg-white a4-preview-stage"
          : "flex-1 min-h-0 flex flex-col bg-slate-200/80 a4-preview-stage"
      }
    >
      {/* Overflow Warning Banner */}
      {isOverflowing && (
        <div className="no-print mx-3 mt-2 px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-300 text-amber-900 text-xs font-medium flex items-center gap-2 shrink-0">
          <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
          <span>
            Content exceeds single A4 page height (297mm). Shorten notes/advice or it will flow onto an extra page when printed.
          </span>
        </div>
      )}

      {/* Layer 1: Dedicated Vertically Scrollable Preview Viewport */}
      <div
        ref={viewportRef}
        data-testid="a4-preview-viewport"
        className={
          edgeToEdge
            ? "flex-1 min-h-0 w-full overflow-y-auto overflow-x-auto scroll-smooth p-0 a4-preview-viewport"
            : "flex-1 min-h-0 w-full overflow-y-auto overflow-x-auto scroll-smooth p-2 a4-preview-viewport"
        }
      >
        {/* Scaled Bounding Wrapper centered horizontally (block + mx-auto never clips top) */}
        <div
          data-testid="a4-preview-scaled-box"
          className="relative mx-auto a4-preview-scaled-box"
          style={{
            width: `${scaledWidth}px`,
            height: `${scaledHeight}px`,
          }}
        >
          {/* Layer 2: Unscaled Physical A4 Paper (210mm x 297mm = 794px x 1123px) */}
          <div
            ref={paperContentRef}
            data-testid="a4-preview-paper-scaler"
            className="a4-preview-paper-scaler origin-top-left"
            style={{
              width: `${A4_WIDTH_PX}px`,
              transform: `scale(${activeScale})`,
            }}
          >
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
