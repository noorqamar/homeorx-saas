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
}: DoctorPortraitProps) {
  return (
    <div className={`relative group ${className}`}>
      {/* Main Compact Vertical Portrait Frame (Maintains Height, Reduced Width) */}
      <div className="relative rounded-[3px] overflow-hidden bg-white p-1.5 border border-[#e5e5e5] shadow-sm transition-all duration-300 hover:border-[#5bb7ed]">
        <div className="relative overflow-hidden bg-[#ecf6ff] aspect-[16/10] sm:aspect-[926/1024] w-full">
          {/* Subtle Top-Right Verification Badge Clear of Face */}
          <div className="hidden sm:inline-flex absolute top-2 right-2 items-center gap-1 px-2.5 py-0.5 rounded-[2px] bg-[#4d5fcb] text-white text-[11px] font-bold shadow-sm z-10">
            <ShieldCheck className="w-3 h-3 text-[#95e095]" />
            <span className="font-sans">Verified Homeopath</span>
          </div>

          <Image
            src="/images/dr-noorul-qamar-studio.jpg"
            alt="Dr. Noor ul Qamar, D.H.M.S, R.H.M.P — Homeopathy Doctor in Lahore"
            width={926}
            height={1024}
            priority={priority}
            className="w-full h-full object-contain object-bottom sm:object-cover sm:object-[center_top] transition-transform duration-500 group-hover:scale-[1.01]"
            sizes="(max-width: 640px) 95vw, (max-width: 1024px) 45vw, 370px"
          />
        </div>

        {/* Sleek Single-Row Sky-Blue Identity Footer Box */}
        {showDetails && (
          <div className="mt-1 sm:mt-1.5 px-3 sm:px-3.5 py-2 bg-[#5bb7ed] text-white flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="flex flex-wrap items-baseline gap-x-1.5">
                <h3 className="font-heading text-sm sm:text-base font-bold text-white leading-tight truncate">
                  Dr. Noor ul Qamar
                </h3>
                <span className="font-sans text-[11px] text-white/95 font-semibold shrink-0">
                  D.H.M.S, R.H.M.P
                </span>
              </div>
              <p className="text-[10px] sm:text-[11px] text-white/90 font-sans mt-0.5 truncate">
                LDA Avenue 1, Lahore &amp; Online
              </p>
            </div>

            <div className="inline-flex items-center gap-1 px-2 py-1 bg-[#4d5fcb] text-white text-[10px] sm:text-[11px] font-bold rounded-[2px] shrink-0">
              <Award className="w-3 h-3" />
              <span>10 Yrs Exp</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
