import { Suspense } from "react";
import Link from "next/link";
import { Calendar, MessageCircle, ShieldCheck, Heart } from "lucide-react";
import { CLINIC_INFO } from "@/data/clinic-info";
import { SiteHeader } from "@/components/public/site-header";
import { SiteFooter } from "@/components/public/site-footer";
import { FloatingWhatsApp } from "@/components/public/floating-whatsapp";
import { TreatmentsClient } from "./treatments-client";
import { SchemaMarkup } from "@/components/public/schema-markup";

export const metadata = {
  title: "Homeopathic Treatments & Conditions Directory Lahore | Doctor Dr. Noor ul Qamar",
  description:
    "Explore 60+ chronic and acute conditions treated through constitutional homeopathy by Doctor Dr. Noor ul Qamar (D.H.M.S, R.H.M.P). Women's health, PCOS, hair, skin, allergies, joints, and digestion in Lahore & online.",
  alternates: {
    canonical: "/treatments",
  },
};

export default function TreatmentsPage() {
  return (
    <div className="min-h-screen flex flex-col bg-white text-[#444444]">
      <SchemaMarkup
        type="clinic"
        breadcrumbs={[
          { name: "Home", url: "/" },
          { name: "Treatments Directory", url: "/treatments" },
        ]}
      />
      <SiteHeader />

      <main className="flex-1">
        {/* Header Hero Banner */}
        {/* ================= HEADER BANNER ================= */}
        <section className="bg-[#f4f7f9] border-b border-[#e5e5e5] py-2.5 sm:py-4 px-3 sm:px-6 lg:px-8">
          <div className="max-w-6xl mx-auto rounded-[3px] bg-[#4f6070] bg-gradient-to-r from-[#4f6070] via-[#3b4c5b] to-[#006699] border-b-4 border-[#5bb7ed] text-white py-3.5 px-4 sm:py-5 sm:px-8 shadow-sm">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 sm:gap-4">
              <div className="space-y-1.5 sm:space-y-2 max-w-2xl text-center lg:text-left">
                <span className="text-[10px] sm:text-[11px] font-bold text-[#bce4fb] tracking-wider uppercase bg-[#354452]/80 px-2.5 sm:px-3 py-0.5 sm:py-1 rounded-full border border-[#5bb7ed]/40 inline-block">
                  Comprehensive Clinical Directory
                </span>
                <h1 className="font-heading text-xl sm:text-3xl font-bold tracking-tight">
                  Homeopathic Treatments Directory
                </h1>
                <p className="text-xs sm:text-sm text-white/90 leading-snug sm:leading-relaxed line-clamp-2 sm:line-clamp-none">
                  Explore 60+ chronic and acute conditions carefully evaluated by Dr. Noor ul Qamar
                  (D.H.M.S, R.H.M.P) with 10 years of clinical experience. Search or filter by
                  speciality below.
                </p>
              </div>

              <div className="grid grid-cols-2 sm:flex sm:flex-row lg:flex-col items-stretch justify-center gap-2 shrink-0">
                <Link
                  href="/contact#book"
                  className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-5 py-2 rounded-[2px] bg-[#5bb7ed] hover:bg-[#0195e5] text-white font-bold text-[11px] sm:text-xs uppercase tracking-wider shadow-sm transition-all whitespace-nowrap"
                >
                  <Calendar className="w-3.5 h-3.5 shrink-0" />
                  <span>Book Consult</span>
                </Link>
                <a
                  href={CLINIC_INFO.whatsappDefaultUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-5 py-2 rounded-[2px] bg-[#354452] hover:bg-[#2a3743] text-white font-bold text-[11px] sm:text-xs uppercase tracking-wider border border-[#5bb7ed]/40 transition-all whitespace-nowrap"
                >
                  <MessageCircle className="w-3.5 h-3.5 text-emerald-400 fill-emerald-400 shrink-0" />
                  <span>WhatsApp Chat</span>
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* Directory & Filter Engine */}
        <section className="py-5 sm:py-8 px-3 sm:px-6 lg:px-8 max-w-6xl mx-auto">
          <Suspense fallback={<div className="p-12 text-center text-sage-600">Loading directory...</div>}>
            <TreatmentsClient />
          </Suspense>
        </section>
      </main>

      <SiteFooter />
      <FloatingWhatsApp />
    </div>
  );
}
