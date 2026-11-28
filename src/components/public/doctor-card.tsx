import Image from "next/image";
import { ShieldCheck, Award } from "lucide-react";

interface DoctorPortraitProps {
  className?: string;
  showDetails?: boolean;
  priority?: boolean;
  compact?: boolean;
  heroSideBadge?: boolean;
}

export function DoctorPortrait({
  className = "",
  showDetails = true,
  priority = false,
  heroSideBadge = false,
}: DoctorPortraitProps) {
  return (
    <div className={`relative group ${className}`}>
      {/* Floating Verification Badge */}
      <div className="hidden sm:inline-flex absolute -top-3 right-3 items-center gap-1.5 px-3.5 py-1 rounded-[2px] bg-[#4d5fcb] text-white text-xs font-bold shadow-md z-20">
        <ShieldCheck className="w-3.5 h-3.5 text-[#95e095]" />
        <span className="font-sans">Verified Homeopath</span>
      </div>

      {/* Floating Credential Card Inside Top-Left Sky-Blue Corner */}
      {heroSideBadge && (
        <div className="hidden lg:flex absolute left-4 top-4 z-20 px-3 py-2 rounded-[3px] bg-white/95 backdrop-blur-xs border border-[#e5e5e5] shadow-md items-center gap-2.5">
          <div className="w-10 h-10 rounded-full bg-[#5bb7ed] text-white flex items-center justify-center shrink-0">
            <Award className="w-5 h-5" />
          </div>
          <div className="space-y-0.5 leading-tight">
            <span className="block font-heading text-sm text-[#333333] font-bold">
              Dr. Noor ul Qamar
            </span>
            <span className="block font-sans text-xs text-[#0195e5] font-semibold">
              D.H.M.S, R.H.M.P
            </span>
            <span className="block font-sans text-[11px] text-[#777777] font-semibold uppercase tracking-wider">
              10 Years Experience
            </span>
          </div>
        </div>
      )}

      {/* Main Swiss-Grid Medical Portrait Frame */}
      <div className="relative rounded-[3px] overflow-hidden bg-white p-1.5 border border-[#e5e5e5] shadow-sm transition-all duration-300 hover:border-[#5bb7ed]">
        <div className="relative overflow-hidden bg-[#cbe3ff] aspect-[10/9.4] w-full">
          <Image
            src="/images/dr-noorul-qamar-portrait.jpg"
            alt="Dr. Noor ul Qamar, D.H.M.S, R.H.M.P — Homeopathy Doctor in Lahore"
            width={926}
            height={1024}
            priority={priority}
            className="w-full h-full object-cover object-[center_top] transition-transform duration-500 group-hover:scale-[1.01]"
            sizes="(max-width: 640px) 95vw, (max-width: 1024px) 50vw, 540px"
          />
        </div>

        {/* Crisp Sky-Blue / Slate Identity Footer Box */}
        {showDetails && (
          <div className="mt-1.5 px-3.5 py-2.5 sm:py-3 bg-[#5bb7ed] text-white">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5">
              <div>
                <h3 className="font-heading text-base sm:text-lg font-bold text-white leading-tight">
                  Dr. Noor ul Qamar
                </h3>
                <p className="font-sans text-xs text-white/95 font-semibold">
                  D.H.M.S, R.H.M.P
                </p>
              </div>

              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#4d5fcb] text-white text-xs font-bold rounded-[2px] shrink-0 self-start sm:self-auto">
                <Award className="w-3.5 h-3.5" />
                <span>10 Yrs Exp</span>
              </div>
            </div>

            <p className="text-[11px] text-white/90 mt-1.5 pt-1.5 border-t border-white/25 font-sans">
              Consultant Homeopath • LDA Avenue 1, Lahore &amp; Worldwide Online
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
