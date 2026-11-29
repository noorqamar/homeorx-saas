import Link from "next/link";
import Image from "next/image";
import {
  Package,
  Calendar,
  MessageCircle,
  ShieldCheck,
  CheckCircle2,
  Clock,
  Sparkles,
  AlertCircle,
  ArrowRight,
} from "lucide-react";
import { CLINIC_INFO } from "@/data/clinic-info";
import { DISEASE_KITS, getKitWhatsAppUrl } from "@/data/disease-kits";
import { SiteHeader } from "@/components/public/site-header";
import { SiteFooter } from "@/components/public/site-footer";
import { FloatingWhatsApp } from "@/components/public/floating-whatsapp";
import { SchemaMarkup } from "@/components/public/schema-markup";

export const metadata = {
  title: "Homeopathic Disease Kits & Supportive Care | Doctor Dr. Noor ul Qamar",
  description:
    "Curated homeopathic wellness kits by Doctor Dr. Noor ul Qamar for hair care, skin, PCOS, digestive ease, respiratory health, and joint mobility. Personalised consultation required before dispensing.",
  alternates: {
    canonical: "/disease-kits",
  },
};

export default function DiseaseKitsPage() {
  return (
    <div className="min-h-screen flex flex-col bg-white text-[#444444]">
      <SchemaMarkup
        type="clinic"
        breadcrumbs={[
          { name: "Home", url: "/" },
          { name: "Homeopathic Disease Kits", url: "/disease-kits" },
        ]}
      />
      <SiteHeader />

      <main className="flex-1">
        {/* ================= HERO HEADER ================= */}
        <section className="bg-[#f4f7f9] border-b border-[#e5e5e5] py-2.5 sm:py-3 px-3 sm:px-6 lg:px-8">
          <div className="max-w-6xl mx-auto rounded-lg bg-gradient-to-r from-[#1b4d7e] via-[#1565a8] to-[#0294de] border-b-4 border-[#5bb7ed] text-white py-3.5 px-4 sm:py-4 sm:px-7 shadow-md lg:min-h-[150px] flex flex-col justify-center">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 sm:gap-5">
              <div className="space-y-1.5 flex-1 min-w-0 text-center lg:text-left">
                <span className="text-[10px] sm:text-[11px] font-bold text-[#bce4fb] tracking-wider uppercase bg-white/10 px-2.5 sm:px-3 py-0.5 sm:py-1 rounded-full border border-white/20 inline-block">
                  Curated Supportive Regimens
                </span>
                <h1 className="font-heading text-lg sm:text-xl lg:text-[24px] font-bold tracking-tight leading-tight lg:whitespace-nowrap">
                  Homeopathic Disease & Wellness Kits
                </h1>
                <p className="text-xs sm:text-sm text-white/90 leading-snug line-clamp-2 lg:line-clamp-1">
                  Specially formulated multi-remedy supportive kits designed by Dr. Noor ul Qamar
                  (D.H.M.S, R.H.M.P) to support chronic conditions following clinical consultation.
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

        {/* ================= CLINICAL CONSULTATION POLICY BANNER ================= */}
        <section className="bg-sage-100/70 py-2 px-3 sm:px-6 border-b border-sage-200">
          <div className="max-w-5xl mx-auto flex items-center justify-center gap-2 text-[11px] sm:text-xs text-forest-950 text-center">
            <ShieldCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-700 shrink-0" />
            <span>
              <strong>Professional Standard:</strong> Personalized consultation precedes confirming any supportive kit.
            </span>
          </div>
        </section>

        {/* ================= KITS CATALOG ================= */}
        <section className="py-5 sm:py-8 px-3 sm:px-6 lg:px-8 max-w-6xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {DISEASE_KITS.map((kit) => (
              <div
                key={kit.id}
                className="wellness-card bg-white p-6 sm:p-7 flex flex-col justify-between shadow-xs border border-sage-200/80 hover:border-gold-400/60 transition-all"
              >
                <div className="space-y-4">
                  {/* Product Visual */}
                  <div className="relative aspect-[16/10] rounded-[3px] overflow-hidden border border-sage-200/80 shadow-inner bg-sage-50 group-hover:border-gold-400/50 transition-colors">
                    <Image
                      src={`/images/kits/${kit.slug}.webp`}
                      alt={kit.imageAlt}
                      width={600}
                      height={375}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 400px"
                    />
                    <span className="absolute top-3 right-3 text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-[#4f6070]/90 text-[#bce4fb] shadow-xs backdrop-blur-xs border border-gold-500/30">
                      {kit.badge}
                    </span>
                  </div>

                  <div>
                    <h3 className="font-heading text-2xl font-bold text-forest-950">
                      {kit.title}
                    </h3>
                    <p className="text-xs text-gold-700 font-semibold mt-0.5">{kit.subtitle}</p>
                    <p className="text-xs sm:text-sm text-sage-800 leading-relaxed mt-2.5">
                      {kit.description}
                    </p>
                  </div>

                  {/* Designed to Support */}
                  <div className="space-y-2 pt-2 border-t border-sage-100">
                    <span className="text-xs font-bold text-forest-900 uppercase tracking-wider block">
                      Designed to Support:
                    </span>
                    <ul className="space-y-1.5 text-xs text-sage-700">
                      {kit.designedToSupport.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Key Inclusions */}
                  <div className="space-y-1.5 pt-2 border-t border-sage-100">
                    <span className="text-xs font-bold text-forest-900 uppercase tracking-wider block">
                      Typical Inclusions:
                    </span>
                    <ul className="space-y-1 text-xs text-sage-600">
                      {kit.keyInclusions.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-1.5">
                          <span className="text-gold-600 font-bold">•</span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Mandatory Consultation Note */}
                  <div className="p-3 rounded-[2px] bg-amber-50/70 border border-amber-200/80 text-[11px] text-amber-900 leading-relaxed">
                    <strong>Medical Care Note:</strong> A personalised consultation is required
                    before remedies are dispensed to ensure remedy selection matches your
                    constitution.
                  </div>
                </div>

                {/* Card Action */}
                <div className="mt-6 pt-4 border-t border-sage-100 space-y-2">
                  <a
                    href={getKitWhatsAppUrl(kit.title)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-[2px] bg-[#4d5fcb] hover:bg-[#3c4ba5] text-white text-xs font-bold shadow-xs transition-colors"
                  >
                    <MessageCircle className="w-4 h-4 text-emerald-400 fill-emerald-400" />
                    <span>Enquire on WhatsApp</span>
                  </a>

                  <Link
                    href={`/contact#book`}
                    className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-[2px] bg-sage-50 hover:bg-sage-100 text-forest-900 text-xs font-semibold border border-sage-200 transition-colors"
                  >
                    <Calendar className="w-3.5 h-3.5 text-gold-600" />
                    <span>Schedule Initial Evaluation</span>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ================= INTEGRATED WELLNESS PHILOSOPHY ================= */}
        <section className="bg-[#4f6070] text-white py-10 px-4 sm:px-6 lg:px-8 border-t border-[#5f7182]">
          <div className="max-w-4xl mx-auto flex flex-col sm:flex-row items-center gap-6 text-center sm:text-left">
            <div className="w-24 sm:w-28 aspect-[926/1024] rounded-[3px] overflow-hidden border-2 border-[#5bb7ed] bg-[#cbe3ff] shrink-0 shadow-md">
              <Image
                src="/images/dr-noorul-qamar-studio.jpg"
                alt="Dr. Noor ul Qamar — Physician Consultation Required"
                width={180}
                height={199}
                className="w-full h-full object-cover object-[center_top]"
              />
            </div>
            <div className="space-y-3">
              <h2 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight">
                Why Consultation Always Precedes Dispensing
              </h2>
              <p className="text-xs sm:text-sm text-sage-200 leading-relaxed">
                In classical homeopathy, remedies act as biological catalysts that depend on exact
                matching of your physical symptoms, thermal modalities, and emotional state. By
                conducting a proper clinical evaluation, Dr. Noor ul Qamar ensures that your treatment
                is both medically safe and constitutionally accurate.
              </p>
              <div className="pt-1">
                <Link
                  href="/about"
                  className="text-xs font-bold text-[#77c2ef] hover:text-[#bce4fb] underline"
                >
                  Learn more about Dr. Noor ul Qamar&apos;s 10-year clinical philosophy →
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
      <FloatingWhatsApp />
    </div>
  );
}
