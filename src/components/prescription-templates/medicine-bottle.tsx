"use client";

import React, { useId, useState } from "react";
import { formatBottleMedicineLabel } from "@/lib/medicine-abbreviation";

export type BottleVariant =
  | "reckeweg"
  | "schwabe"
  | "schwabe-tincture"
  | "schwabe-biochemic"
  | "masood-dilution"
  | "masood-tincture"
  | "masood-biochemic";

const ALL_VARIANTS: BottleVariant[] = [
  "schwabe",
  "masood-dilution",
  "schwabe-tincture",
  "masood-tincture",
  "schwabe-biochemic",
  "masood-biochemic",
];

const BOTTLE_VARIANT_CONFIG: Record<
  BottleVariant,
  {
    src: string;
    altSuffix: string;
    top: string;
    left: string;
    width: string;
    curvePath: string;
    potencyColor: string;
  }
> = {
  reckeweg: {
    src: "/images/homeo-bottle-reckeweg-transparent.webp",
    altSuffix: "Homeopathic Medicine Bottle",
    top: "69.0%",
    left: "50%",
    width: "70%",
    curvePath: "M 3,10 Q 50,12.8 97,10",
    potencyColor: "#1e3a8a",
  },
  schwabe: {
    src: "/images/homeo-bottle-schwabe-dilution-transparent.webp",
    altSuffix: "Dr. Willmar Schwabe Dilution Bottle",
    top: "69.0%",
    left: "52%",
    width: "74%",
    curvePath: "M 3,10 Q 50,12.5 97,10",
    potencyColor: "#b91c1c",
  },
  "schwabe-tincture": {
    src: "/images/homeo-bottle-schwabe-tincture-transparent.webp",
    altSuffix: "Dr. Willmar Schwabe Mother Tincture Bottle",
    top: "65.0%",
    left: "52%",
    width: "72%",
    curvePath: "M 3,10 Q 50,12.5 97,10",
    potencyColor: "#b91c1c",
  },
  "schwabe-biochemic": {
    src: "/images/homeo-bottle-schwabe-biochemic-transparent.webp",
    altSuffix: "Dr. Willmar Schwabe Biochemic Bottle",
    top: "66.5%",
    left: "52%",
    width: "74%",
    curvePath: "M 3,10 Q 50,12.5 97,10",
    potencyColor: "#0284c7",
  },
  "masood-tincture": {
    src: "/images/homeo-bottle-masood-tincture-transparent.webp",
    altSuffix: "Masood Mother Tincture Bottle",
    top: "68.5%",
    left: "50%",
    width: "68%",
    curvePath: "M 3,10 Q 50,12.5 97,10",
    potencyColor: "#0f766e",
  },
  "masood-dilution": {
    src: "/images/homeo-bottle-masood-dilution-transparent.webp",
    altSuffix: "Masood Dilution Bottle",
    top: "66.0%",
    left: "47%",
    width: "68%",
    curvePath: "M 3,10 Q 50,13.0 97,10",
    potencyColor: "#15803d",
  },
  "masood-biochemic": {
    src: "/images/homeo-bottle-masood-biochemic-transparent.webp",
    altSuffix: "Masood Biochemic Bottle",
    top: "67.5%",
    left: "46%",
    width: "68%",
    curvePath: "M 3,10 Q 50,13.2 97,10",
    potencyColor: "#b45309",
  },
};

export function getDefaultBottleVariant(
  potency?: string | null,
  form?: string | null,
  index?: number
): BottleVariant {
  const pot = (potency || "").toLowerCase();
  const f = (form || "").toLowerCase();

  if (
    pot.includes("q") ||
    pot.includes("ø") ||
    pot.includes("mt") ||
    pot.includes("mother") ||
    f.includes("tincture")
  ) {
    if (f.includes("masood") || f.includes("local")) {
      return "masood-tincture";
    }
    return "schwabe-tincture";
  }

  if (
    pot.includes("x") ||
    pot.includes("bio") ||
    f.includes("tab") ||
    f.includes("powder") ||
    f.includes("biochemic")
  ) {
    if (f.includes("masood") || f.includes("local")) {
      return "masood-biochemic";
    }
    return "schwabe-biochemic";
  }

  if (f.includes("masood") || f.includes("local") || f.includes("green")) {
    return "masood-dilution";
  }

  if (f.includes("schwabe")) {
    return "schwabe";
  }
  if (f.includes("reckeweg")) {
    return "reckeweg";
  }

  if (typeof index === "number") {
    const cycle: BottleVariant[] = [
      "schwabe",
      "masood-dilution",
      "schwabe-tincture",
      "masood-tincture",
      "schwabe-biochemic",
      "masood-biochemic",
    ];
    return cycle[index % cycle.length];
  }

  return "schwabe";
}

export function getBrandDisplayName(variant: BottleVariant): string {
  switch (variant) {
    case "reckeweg":
    case "schwabe":
    case "schwabe-tincture":
    case "schwabe-biochemic":
      return "Dr. Schwabe";
    case "masood-tincture":
    case "masood-dilution":
    case "masood-biochemic":
      return "Dr. Masood";
    default:
      return "Dr. Schwabe";
  }
}

interface MedicineBottleProps {
  medicineName: string;
  abbreviation?: string | null;
  potency: string;
  variant?: BottleVariant;
  form?: string;
  index?: number;
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
  showBrand?: boolean;
}

interface TypographyResult {
  svgNameSize: number;
  potencySize: number;
}

/**
 * Computes single-line SVG viewBox typography for bottle labels so the abbreviated medicine name
 * fits strictly inside the 94-unit curved textPath (x=3..97) without clipping on either edge.
 */
function getSingleLineLabelTypography(
  labelText: string,
  fontScale: number
): TypographyResult {
  const len = Math.max(labelText.length, 1);
  // 84 viewBox units of safe text width inside 94-unit curved path (leaves ~5 units margin each side)
  const svgNameSize = Number(Math.max(8.5, Math.min(14.5, 84 / (len * 0.64))).toFixed(1));

  const potBase = 4.8;
  const potencySize = Math.max(3.7, potBase * fontScale);

  return {
    svgNameSize,
    potencySize: Number(potencySize.toFixed(1)),
  };
}

export function MedicineBottle({
  medicineName,
  abbreviation,
  potency,
  variant,
  form,
  index,
  size = "sm",
  className = "",
  showBrand = true,
}: MedicineBottleProps) {
  const curveId = useId();
  const initialVariant = variant || getDefaultBottleVariant(potency, form, index);
  const [activeVariant, setActiveVariant] = useState<BottleVariant>(initialVariant);

  const cleanName = (medicineName || "REMEDY").trim();
  const cleanPotency = (potency || "200C").trim();

  const sizeClasses =
    size === "xs"
      ? "w-[30px] sm:w-[34px] h-[48px] sm:h-[54px]"
      : size === "sm"
      ? "w-[36px] sm:w-[40px] h-[56px] sm:h-[62px]"
      : size === "lg"
      ? "w-[54px] sm:w-[60px] h-[84px] sm:h-[92px]"
      : "w-[42px] sm:w-[46px] h-[64px] sm:h-[70px]";

  const fontScale =
    size === "xs" ? 0.70 : size === "sm" ? 0.78 : size === "lg" ? 1.05 : 0.86;

  const labelText = formatBottleMedicineLabel({
    medicineName: cleanName,
    manualAbbreviation: abbreviation,
    maxWidthPx: 32 * fontScale,
    fontSizePx: 3.8 * fontScale,
  });

  const typo = getSingleLineLabelTypography(labelText, fontScale);
  const cfg = BOTTLE_VARIANT_CONFIG[activeVariant];

  const handleNextVariant = () => {
    const curIdx = ALL_VARIANTS.indexOf(activeVariant);
    const nextIdx = (curIdx + 1) % ALL_VARIANTS.length;
    setActiveVariant(ALL_VARIANTS[nextIdx]);
  };

  return (
    <div
      className={`relative inline-flex flex-col items-center group cursor-pointer select-none ${className}`}
      title="Click to cycle bottle styles (Schwabe Dilution • Masood Dilution • Schwabe Tincture • Masood Tincture • Schwabe Tablets • Masood Tablets)"
      onClick={handleNextVariant}
    >
      <div
        className={`relative ${sizeClasses} flex items-center justify-center transition-transform duration-200 group-hover:scale-105`}
      >
        <img
          src={cfg.src}
          alt={`${cleanName} ${cleanPotency} ${cfg.altSuffix}`}
          className="w-full h-full object-contain filter drop-shadow-[0_2px_5px_rgba(0,0,0,0.18)]"
        />
        <div
          className="absolute flex flex-col items-center justify-center text-center px-0.5 pointer-events-none overflow-hidden select-none"
          style={{
            top: cfg.top,
            left: cfg.left,
            width: cfg.width,
            maxWidth: cfg.width,
            transform: "translate(-50%, -50%)",
          }}
        >
          {/* Subtle cylindrical curvature following bottle label surface */}
          <svg
            viewBox="0 0 100 18"
            className="w-full h-auto overflow-visible block"
            aria-hidden="true"
          >
            <defs>
              <path id={curveId} d={cfg.curvePath} fill="none" />
            </defs>
            <text
              data-testid="bottle-medicine-label"
              fill="#020617"
              fontWeight="900"
              fontFamily="var(--font-sans), Manrope, Arial, sans-serif"
              fontSize={typo.svgNameSize}
              letterSpacing="-0.2"
            >
              <textPath
                href={`#${curveId}`}
                startOffset="50%"
                textAnchor="middle"
              >
                {labelText}
              </textPath>
            </text>
          </svg>
          <span
            className="font-black tracking-wider leading-none -mt-[1px] block font-sans truncate max-w-full w-full"
            style={{ fontSize: `${typo.potencySize}px`, color: cfg.potencyColor }}
          >
            {cleanPotency}
          </span>
        </div>
      </div>
      {showBrand && (
        <span
          className={`inline-flex items-center justify-center font-bold tracking-tight text-center mt-0.5 px-1 py-[1px] rounded bg-slate-50 border border-slate-200/70 text-slate-600 print:text-slate-900 print:bg-transparent print:border-none font-sans shrink-0 shadow-2xs ${
            size === "xs"
              ? "text-[5.5px] sm:text-[6px] leading-none"
              : size === "sm"
              ? "text-[6px] sm:text-[6.5px] leading-none"
              : size === "lg"
              ? "text-[7.5px] sm:text-[8px] leading-none"
              : "text-[6.5px] sm:text-[7px] leading-none"
          }`}
        >
          {getBrandDisplayName(activeVariant)}
        </span>
      )}
    </div>
  );
}
