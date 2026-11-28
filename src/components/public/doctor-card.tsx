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

      {/* Floating Credential Card Beside the Image */}
      {heroSideBadge && (
        <div className="hidden lg:flex absolute -left-10 xl:-left-14 top-[35%] -translate-y-1/2 z-20 p-3.5 rounded-[3px] bg-white border border-[#e5e5e5] shadow-lg items-center gap-3 min-w-[215px]">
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
      <div className="relative rounded-[3px] overflow-hidden bg-white p-2 border border-[#e5e5e5] shadow-sm transition-all duration-300 hover:border-[#5bb7ed]">
        <div className="relative overflow-hidden bg-[#f4f6f8] aspect-[926/1024] w-full">
          <Image
            src="/images/dr-noorul-qamar.jpg"
            alt="Dr. Noor ul Qamar, D.H.M.S, R.H.M.P — Homeopathy Doctor in Lahore"
            width={926}
            height={1024}
            priority={priority}
            className="w-full h-full object-cover object-[center_top] transition-transform duration-500 group-hover:scale-[1.01]"
            sizes="(max-width: 640px) 90vw, (max-width: 1024px) 45vw, 480px"
          />
        </div>

        {/* Crisp Sky-Blue / Slate Identity Footer Box */}
        {showDetails && (
          <div className="mt-2 p-3.5 sm:p-4 bg-[#5bb7ed] text-white">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <h3 className="font-heading text-lg font-bold text-white leading-tight">
                  Dr. Noor ul Qamar
                </h3>
                <p className="font-sans text-xs sm:text-sm text-white/95 font-semibold">
                  D.H.M.S, R.H.M.P
                </p>
              </div>

              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#4d5fcb] text-white text-xs font-bold rounded-[2px] shrink-0 self-start sm:self-auto">
                <Award className="w-3.5 h-3.5" />
                <span>10 Yrs Exp</span>
              </div>
            </div>

            <p className="text-[11px] text-white/90 mt-2 pt-2 border-t border-white/25 font-sans">
              Consultant Homeopath • LDA Avenue 1, Lahore &amp; Worldwide Online
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
