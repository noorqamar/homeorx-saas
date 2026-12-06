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
      {/* Seamless Edge-to-Edge Vertical Portrait Card (Zero White Border Mat) */}
      <div className="relative rounded-xl overflow-hidden bg-[#ecf6ff] border border-[#b9d9f6] shadow-[0_14px_34px_-10px_rgba(30,78,128,0.18)] transition-all duration-300 hover:border-[#5bb7ed] hover:shadow-[0_18px_40px_-10px_rgba(1,149,229,0.25)]">
        <div className="relative overflow-hidden bg-[#ecf6ff] aspect-[16/10] sm:aspect-[926/1024] w-full">
          {/* Subtle Top-Right Verification Badge Clear of Face */}
          <div className="hidden sm:inline-flex absolute top-2.5 right-2.5 items-center gap-1 px-2.5 py-1 rounded-full bg-[#365678]/90 backdrop-blur-xs border border-white/25 text-white text-[11px] font-semibold shadow-sm z-10">
            <ShieldCheck className="w-3.5 h-3.5 text-[#95e095]" />
            <span className="font-sans">Verified Homeopath</span>
          </div>

          <Image
            src="/images/dr-noorul-qamar-studio.jpg"
            alt="Dr. Noor ul Qamar, D.H.M.S, R.H.M.P — Homeopathy Doctor in Lahore"
            width={926}
            height={1024}
            priority={priority}
            fetchPriority={priority ? "high" : undefined}
            quality={75}
            className="w-full h-full object-contain object-bottom sm:object-cover sm:object-[center_top] transition-transform duration-500 group-hover:scale-[1.015]"
            sizes="(max-width: 640px) 95vw, (max-width: 1024px) 45vw, 370px"
          />
        </div>

        {/* Flush Single-Row Clinical Navy-to-Sky Identity Footer */}
        {showDetails && (
          <div className="px-3.5 sm:px-4 py-2.5 bg-gradient-to-r from-[#365678] via-[#2b649c] to-[#0195e5] border-t border-white/25 text-white flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="flex flex-wrap items-baseline gap-x-1.5">
                <p className="font-heading text-sm sm:text-base font-bold text-white leading-tight truncate">
                  Dr. Noor ul Qamar
                </p>
                <span className="font-sans text-[11px] text-[#d6eeff] font-semibold shrink-0">
                  D.H.M.S, R.H.M.P
                </span>
              </div>
              <p className="text-[10px] sm:text-[11px] text-white/90 font-sans mt-0.5 truncate">
                LDA Avenue 1, Lahore &amp; Online
              </p>
            </div>

            <div className="inline-flex items-center gap-1 px-2.5 py-1 bg-white/15 backdrop-blur-xs border border-white/25 text-white text-[10px] sm:text-[11px] font-bold rounded-md shrink-0">
              <Award className="w-3 h-3 text-[#fde68a]" />
              <span>10 Yrs Exp</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
