import Link from "next/link";
import Image from "next/image";
import {
  ShieldCheck,
  Calendar,
  MessageCircle,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  ChevronRight,
  Clock,
  Stethoscope,
  Award,
  Lock,
} from "lucide-react";
import { CLINIC_INFO } from "@/data/clinic-info";
import { getTreatmentsByCategory } from "@/data/treatments";
import { SiteHeader } from "@/components/public/site-header";
import { SiteFooter } from "@/components/public/site-footer";
import { FloatingWhatsApp } from "@/components/public/floating-whatsapp";
import { AppointmentForm } from "@/components/public/appointment-form";
import { SchemaMarkup } from "@/components/public/schema-markup";

export const metadata = {
  title:
    "Doctor for Men’s Health, ED, PE & Prostate (BPH) Homeopathy in Lahore | Dr. Noor ul Qamar",
  description:
    "Confidential, evidence-informed homeopathic care by Dr. Noor ul Qamar (D.H.M.S, R.H.M.P) for Erectile Dysfunction, Premature Ejaculation, Prostate Enlargement (BPH), urinary comfort, and stress-related men’s wellness in Lahore & online.",
  keywords: [
    "Men's Health Homeopathy Doctor Lahore",
    "Confidential ED Homeopathic Care Pakistan",
    "Premature Ejaculation Homeopathy Lahore",
    "Prostate Enlargement BPH Homeopathy",
    "Dr. Noor ul Qamar Men's Health",
    "Male Vitality & Stress Homeopathy",
  ],
  alternates: {
    canonical: "/mens-health",
  },
};

const MENS_FAQS = [
  {
    question: "Is my Men’s Health consultation 100% private and confidential?",
    answer:
      "Yes. Every consultation with Dr. Noor ul Qamar—whether via private WhatsApp audio/video or in-clinic at LDA Avenue 1, Lahore—is conducted with strict medical confidentiality and personal dignity.",
  },
  {
    question: "Do your remedies contain synthetic stimulants, steroids, or sildenafil?",
    answer:
      "Never. Homeopathic prescriptions contain zero synthetic stimulants, steroids, or hidden pharmaceutical drugs. Care focuses on constitutional circulation, autonomic stress regulation, and overall metabolic vitality.",
  },
  {
    question: "Should I still get medical tests like PSA, blood sugar, or testosterone checked?",
    answer:
      "Yes. Dr. Noor ul Qamar encourages evidence-based diagnostic assessment—such as serum PSA, pelvic ultrasound with post-void residual volume for BPH, HbA1c, lipid profile, and hormonal screening where medically indicated—and never asks you to stop prescribed medication without clinician guidance.",
  },
  {
    question: "Can international or out-of-city patients consult online privately?",
    answer:
      "Completely. Many men from across Pakistan, the UK, Europe, UAE, Saudi Arabia, and North America consult online by scheduled WhatsApp audio or video without visiting a crowded waiting room.",
  },
];

export default function MensHealthPage() {
  const mensTreatments = getTreatmentsByCategory("Men's Health");

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#444444]">
      <SchemaMarkup
        type="clinic"
        faqItems={MENS_FAQS}
        breadcrumbs={[
          { name: "Home", url: "/" },
          { name: "Men's Health", url: "/mens-health" },
        ]}
      />
      <SiteHeader />

      <main className="flex-1">
        {/* ================= HERO BANNER ================= */}
        <section className="bg-[#f4f7f9] border-b border-[#e5e5e5] py-2.5 sm:py-3 px-3 sm:px-6 lg:px-8">
          <div className="max-w-6xl mx-auto rounded-[3px] bg-[#4f6070] bg-gradient-to-r from-[#4f6070] via-[#3b4c5b] to-[#006699] border-b-4 border-[#5bb7ed] text-white py-3.5 px-4 sm:py-5 sm:px-7 shadow-sm">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 sm:gap-4">
              <div className="space-y-1.5 sm:space-y-2 max-w-2xl text-center lg:text-left">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full bg-[#354452]/80 text-[#bce4fb] text-[10px] sm:text-[11px] font-bold border border-[#5bb7ed]/40">
                  <Lock className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#77c2ef]" />
                  <span>Confidential Men’s Health &amp; Urology Wing</span>
                </div>

                <h1 className="font-heading text-xl sm:text-3xl font-bold tracking-tight leading-tight">
                  Confidential, Thoughtful Care for Men’s Health &amp; Vitality
                </h1>

                <p className="text-xs sm:text-sm text-white/90 leading-snug sm:leading-relaxed line-clamp-2 sm:line-clamp-none">
                  Discreet, individualised clinical guidance by{" "}
                  <strong className="text-white font-semibold">Dr. Noor ul Qamar (D.H.M.S, R.H.M.P)</strong>{" "}
                  for circulatory stamina, stress-related concerns, premature ejaculation, and prostate comfort.
                </p>

                <div className="flex flex-wrap items-center justify-center lg:justify-start gap-x-3 gap-y-0.5 text-[10px] sm:text-[11px] text-white/80 pt-0.5">
                  <span className="inline-flex items-center gap-1">
                    <ShieldCheck className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-emerald-400" />
                    <span>100% Private</span>
                  </span>
                  <span className="hidden sm:inline">•</span>
                  <span className="inline-flex items-center gap-1">
                    <Award className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#77c2ef]" />
                    <span>10 Yrs Experience</span>
                  </span>
                  <span className="hidden sm:inline">•</span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#77c2ef]" />
                    <span>{CLINIC_INFO.clinicTimings}</span>
                  </span>
                </div>
              </div>

              {/* CTAs — Side-by-Side Row on Mobile, Column on Desktop */}
              <div className="grid grid-cols-2 sm:flex sm:flex-row lg:flex-col items-stretch justify-center gap-2 shrink-0">
                <Link
                  href="#book"
                  className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-5 py-2 rounded-[2px] bg-[#5bb7ed] hover:bg-[#0195e5] text-white font-bold text-[11px] sm:text-xs uppercase tracking-wider shadow-sm transition-all whitespace-nowrap"
                >
                  <Calendar className="w-3.5 h-3.5 shrink-0" />
                  <span>Book Consult</span>
                </Link>

                <a
                  href={`https://wa.me/${CLINIC_INFO.whatsapp}?text=Hello%20Dr.%20Noor%20ul%20Qamar%2C%20I%20would%20like%20to%20enquire%20about%20a%20private%20men%27s%20health%20consultation.`}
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

        {/* ================= CLINICAL APPROACH GALLERY ================= */}
        <section className="max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 pt-3.5 sm:pt-4 pb-1">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
            <div className="wellness-card overflow-hidden bg-white border border-sage-200/80 shadow-sm">
              <div className="relative aspect-[16/8] bg-[#ecf6ff] overflow-hidden">
                <Image
                  src="/images/dr-noorul-qamar-studio.jpg"
                  alt="Private Men's Health Consultation with Dr. Noor ul Qamar (D.H.M.S, R.H.M.P)"
                  width={800}
                  height={400}
                  priority
                  className="w-full h-full object-contain object-bottom"
                  sizes="(max-width: 768px) 100vw, 600px"
                />
                <div className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#4f6070]/90 text-[#bce4fb] text-[11px] font-bold backdrop-blur-xs border border-gold-500/30">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Discreet Physician Care</span>
                </div>
              </div>
              <div className="p-3.5 sm:p-4 bg-gradient-to-r from-forest-50/70 to-sage-50/40 border-t border-sage-200/60">
                <h3 className="font-heading text-sm sm:text-base font-bold text-forest-950">
                  Private Male-to-Doctor Clinical Intake
                </h3>
                <p className="text-xs text-sage-700 mt-0.5 leading-relaxed">
                  Unhurried evaluation of stress load, sleep, vascular circulation, and lab markers in complete privacy.
                </p>
              </div>
            </div>

            <div className="wellness-card overflow-hidden bg-white border border-sage-200/80 shadow-sm">
              <div className="relative aspect-[16/8] bg-sage-50 overflow-hidden">
                <Image
                  src="/images/doctor-consultation.jpg"
                  alt="Confidential online audio/video consultation and diagnostic review for men's wellness"
                  width={800}
                  height={400}
                  priority
                  className="w-full h-full object-cover"
                  sizes="(max-width: 768px) 100vw, 600px"
                />
                <div className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#4f6070]/90 text-[#bce4fb] text-[11px] font-bold backdrop-blur-xs border border-gold-500/30">
                  <Stethoscope className="w-3.5 h-3.5 text-[#77c2ef]" />
                  <span>Evidence-Informed Assessment</span>
                </div>
              </div>
              <div className="p-3.5 sm:p-4 bg-gradient-to-r from-forest-50/70 to-sage-50/40 border-t border-sage-200/60">
                <h3 className="font-heading text-sm sm:text-base font-bold text-forest-950">
                  Zero Synthetic Stimulants &amp; Respect for Labs
                </h3>
                <p className="text-xs text-sage-700 mt-0.5 leading-relaxed">
                  We encourage appropriate PSA, metabolic, and cardiovascular checks alongside ethical homeopathic care.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ================= CORE MEN'S HEALTH CONDITIONS ================= */}
        <section className="py-8 sm:py-10 px-3 sm:px-6 lg:px-8 max-w-6xl mx-auto space-y-6 sm:space-y-8">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <span className="text-xs font-bold text-forest-800 tracking-wider uppercase bg-forest-50 px-3 py-1 rounded-full border border-forest-200/60 inline-block">
              Men’s Health &amp; Urology Care
            </span>
            <h2 className="font-heading text-2xl sm:text-3xl font-bold text-forest-950 tracking-tight">
              Supportive Conditions Evaluated in Confidentiality
            </h2>
            <p className="text-xs sm:text-sm text-sage-700">
              Select any condition below to review recognised medical causes, symptoms, red-flag warnings, and consultation guidance.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
            {mensTreatments.map((treatment) => (
              <div
                key={treatment.slug}
                className="wellness-card p-4 sm:p-6 bg-white flex flex-col justify-between group hover:border-gold-400/60 shadow-xs"
              >
                <div className="space-y-3">
                  <Link
                    href={`/treatments/${treatment.slug}`}
                    className="block relative w-full aspect-[16/10] rounded-[2px] overflow-hidden bg-sage-50 border border-sage-200/60 group-hover:border-gold-400/50 transition-colors shadow-xs"
                  >
                    <Image
                      src={`/images/treatments/${treatment.slug}-primary.webp`}
                      alt={`Clinical evaluation and care for ${treatment.title} - Dr. Noor ul Qamar`}
                      width={400}
                      height={250}
                      loading="lazy"
                      className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500"
                      sizes="(max-width: 768px) 100vw, 360px"
                    />
                  </Link>

                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[11px] font-bold text-forest-800 uppercase tracking-wider bg-forest-50 px-2.5 py-0.5 rounded-md border border-forest-100">
                      Men&apos;s Health
                    </span>
                    <ArrowRight className="w-4 h-4 text-sage-400 group-hover:text-forest-900 group-hover:translate-x-0.5 transition-all" />
                  </div>

                  <h3 className="font-sans text-lg sm:text-xl font-semibold text-forest-950 group-hover:text-forest-800 transition-colors tracking-tight">
                    <Link href={`/treatments/${treatment.slug}`}>{treatment.title}</Link>
                  </h3>

                  <p className="text-xs sm:text-sm text-sage-700 leading-relaxed line-clamp-3">
                    {treatment.shortDescription}
                  </p>

                  <div className="space-y-1 pt-2">
                    <span className="text-[11px] font-bold text-forest-900 block">Focus areas:</span>
                    <ul className="space-y-1 text-xs text-sage-600">
                      {treatment.commonConcerns.slice(0, 3).map((concern, idx) => (
                        <li key={idx} className="flex items-start gap-1.5 truncate">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                          <span className="truncate">{concern}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="mt-5 pt-3.5 border-t border-sage-100 flex items-center justify-between">
                  <Link
                    href={`/treatments/${treatment.slug}`}
                    className="text-xs font-bold text-forest-900 group-hover:text-gold-600 flex items-center gap-1 transition-colors"
                  >
                    <span>Read Condition Guide</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </Link>

                  <a
                    href={`https://wa.me/${CLINIC_INFO.whatsapp}?text=Hello%20Dr.%20Noor%20ul%20Qamar%2C%20I%20would%20like%20to%20consult%20privately%20regarding%20${encodeURIComponent(treatment.title)}.`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-1.5 rounded-full bg-emerald-50 text-emerald-700 hover:bg-emerald-600 hover:text-white transition-colors border border-emerald-200"
                    title="Private WhatsApp Enquiry"
                  >
                    <MessageCircle className="w-4 h-4 fill-current" />
                  </a>
                </div>
              </div>
            ))}
          </div>

          {/* Related Conditions Often Co-Managed */}
          <div className="bg-[#f8f9fa] border border-[#e5e5e5] rounded-[3px] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#0195e5] block">
                Related Wellness Pages
              </span>
              <p className="text-xs sm:text-sm text-[#555555]">
                Men frequently ask about male-pattern hair fall, urinary tract irritation, diabetes wellness, and stress-related sleep concerns.
              </p>
            </div>
            <div className="flex flex-wrap gap-2 shrink-0">
              <Link
                href="/treatments/hair-loss"
                className="px-3 py-1.5 bg-white border border-[#dcdcdc] hover:border-[#5bb7ed] text-xs font-semibold text-[#444444] rounded-[2px] transition-colors"
              >
                Hair Loss
              </Link>
              <Link
                href="/treatments/uti-support"
                className="px-3 py-1.5 bg-white border border-[#dcdcdc] hover:border-[#5bb7ed] text-xs font-semibold text-[#444444] rounded-[2px] transition-colors"
              >
                Urinary Comfort
              </Link>
              <Link
                href="/treatments/diabetes-wellness-support"
                className="px-3 py-1.5 bg-white border border-[#dcdcdc] hover:border-[#5bb7ed] text-xs font-semibold text-[#444444] rounded-[2px] transition-colors"
              >
                Diabetes Support
              </Link>
              <Link
                href="/treatments/anxiety-sleep-support"
                className="px-3 py-1.5 bg-white border border-[#dcdcdc] hover:border-[#5bb7ed] text-xs font-semibold text-[#444444] rounded-[2px] transition-colors"
              >
                Stress &amp; Sleep
              </Link>
            </div>
          </div>
        </section>

        {/* ================= SAFETY RED FLAGS ================= */}
        <section className="bg-amber-50/70 py-8 sm:py-10 px-3 sm:px-6 lg:px-8 border-y border-amber-200/80">
          <div className="max-w-5xl mx-auto space-y-4">
            <div className="flex items-center gap-3 text-amber-900">
              <AlertTriangle className="w-6 h-6 text-amber-700 shrink-0" />
              <h2 className="font-heading text-lg sm:text-2xl font-bold">
                When to Seek Urgent Urology or Emergency Care Immediately
              </h2>
            </div>

            <p className="text-xs sm:text-sm text-amber-950 leading-relaxed">
              Homeopathy never replaces emergency hospital evaluation. Seek immediate urgent urology or hospital emergency care if you experience:
            </p>

            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm text-amber-950">
              <li className="p-3 bg-white/80 rounded-[2px] border border-amber-200 flex items-start gap-2">
                <span className="text-amber-700 font-bold">⚠</span>
                <span>Sudden inability to pass urine with painful lower-abdominal fullness (acute urinary retention)</span>
              </li>
              <li className="p-3 bg-white/80 rounded-[2px] border border-amber-200 flex items-start gap-2">
                <span className="text-amber-700 font-bold">⚠</span>
                <span>Prolonged, painful erection lasting longer than 4 hours (priapism emergency)</span>
              </li>
              <li className="p-3 bg-white/80 rounded-[2px] border border-amber-200 flex items-start gap-2">
                <span className="text-amber-700 font-bold">⚠</span>
                <span>Sudden severe testicular pain or swelling, high fever with chills, or blood in urine/semen</span>
              </li>
              <li className="p-3 bg-white/80 rounded-[2px] border border-amber-200 flex items-start gap-2">
                <span className="text-amber-700 font-bold">⚠</span>
                <span>Chest pain, breathlessness, or dizziness during exertion (cardiovascular emergency evaluation)</span>
              </li>
            </ul>
          </div>
        </section>

        {/* ================= FAQS ================= */}
        <section className="py-8 sm:py-10 px-3 sm:px-6 lg:px-8 max-w-5xl mx-auto space-y-6">
          <div className="text-center space-y-1.5">
            <h2 className="font-heading text-2xl sm:text-3xl font-bold text-forest-950">
              Men’s Health Consultation FAQs
            </h2>
            <p className="text-xs sm:text-sm text-sage-700">
              Clear answers regarding confidentiality, diagnostic testing, and responsible clinical care.
            </p>
          </div>

          <div className="space-y-3 sm:space-y-4">
            {MENS_FAQS.map((faq, idx) => (
              <details
                key={idx}
                className="group wellness-card bg-white p-4 sm:p-5 transition-all duration-200 open:border-forest-300 open:shadow-md cursor-pointer"
              >
                <summary className="flex items-center justify-between font-sans text-sm sm:text-base font-semibold text-forest-950 list-none group-hover:text-forest-800">
                  <span>{faq.question}</span>
                  <span className="ml-4 flex items-center justify-center w-6 h-6 rounded-full bg-forest-50 text-forest-900 group-open:rotate-180 transition-transform shrink-0">
                    ↓
                  </span>
                </summary>
                <p className="mt-2.5 text-xs sm:text-sm text-sage-800 leading-relaxed pt-2 border-t border-sage-100">
                  {faq.answer}
                </p>
              </details>
            ))}
          </div>
        </section>

        {/* ================= APPOINTMENT FORM EMBED ================= */}
        <section className="py-6 sm:py-8 px-3 sm:px-6 lg:px-8 max-w-5xl mx-auto">
          <AppointmentForm defaultConcern="Men's Health / Confidential Consultation" />
        </section>
      </main>

      <SiteFooter />
      <FloatingWhatsApp />
    </div>
  );
}
