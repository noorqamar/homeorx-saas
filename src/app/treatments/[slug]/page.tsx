import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import {
  Calendar,
  MessageCircle,
  Clock,
  Phone,
  ShieldCheck,
  HelpCircle,
  ChevronRight,
  HeartHandshake,
  Award,
  MapPin,
  Sparkles,
} from "lucide-react";
import { TREATMENTS, getTreatmentBySlug } from "@/data/treatments";
import { getConditionOverview } from "@/data/condition-overviews";
import { getConditionRemedyGuide } from "@/data/condition-remedy-guides";
import { CLINIC_INFO } from "@/data/clinic-info";
import {
  ConditionOverviewSections,
  MedicalReferencesSection,
} from "@/components/public/condition-overview";
import { SiteHeader } from "@/components/public/site-header";
import { SiteFooter } from "@/components/public/site-footer";
import { FloatingWhatsApp } from "@/components/public/floating-whatsapp";
import { AppointmentForm } from "@/components/public/appointment-form";
import { SchemaMarkup } from "@/components/public/schema-markup";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  return TREATMENTS.map((t) => ({
    slug: t.slug,
  }));
}

export async function generateMetadata({ params }: PageProps) {
  const { slug } = await params;
  const treatment = getTreatmentBySlug(slug);

  if (!treatment) {
    return {
      title: "Treatment Not Found",
    };
  }

  return {
    title: `${treatment.title} Homeopathic Care Lahore & Online | Dr. Noor ul Qamar`,
    description: treatment.metaDescription,
    keywords: [
      `${treatment.title} Homeopathy Lahore`,
      `${treatment.title} Treatment Pakistan`,
      `Homeopathic Doctor for ${treatment.title}`,
      "Dr. Noor ul Qamar",
      "LDA Avenue 1 Homeopathy",
    ],
    alternates: {
      canonical: `/treatments/${treatment.slug}`,
    },
    openGraph: {
      title: `${treatment.title} Homeopathic Care | Dr. Noor ul Qamar`,
      description: treatment.metaDescription,
      url: `https://dr.noorulqamar.com/treatments/${treatment.slug}`,
    },
  };
}

export default async function TreatmentDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const treatment = getTreatmentBySlug(slug);

  if (!treatment) {
    notFound();
  }

  const overview = getConditionOverview(treatment.slug);
  const remedyGuide = getConditionRemedyGuide(treatment.slug);
  const relatedTreatments = TREATMENTS.filter(
    (t) => t.category === treatment.category && t.slug !== treatment.slug
  ).slice(0, 4);

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#444444]">
      <SchemaMarkup
        type="treatment"
        treatmentData={{
          title: treatment.title,
          description: treatment.shortDescription,
          category: treatment.category,
          slug: treatment.slug,
        }}
        faqItems={treatment.faqs}
        breadcrumbs={[
          { name: "Home", url: "/" },
          { name: "Treatments", url: "/treatments" },
          {
            name: treatment.category,
            url: `/treatments?category=${encodeURIComponent(treatment.category)}`,
          },
          { name: treatment.title, url: `/treatments/${treatment.slug}` },
        ]}
      />

      <SiteHeader />

      <main className="flex-1">
        {/* ================= HERO HEADER ================= */}
        <section className="bg-[#f4f7f9] border-b border-[#e5e5e5] py-2.5 sm:py-4 px-3 sm:px-6 lg:px-8">
          <div className="max-w-6xl mx-auto rounded-[3px] bg-[#4f6070] bg-gradient-to-r from-[#4f6070] via-[#3b4c5b] to-[#006699] border-b-4 border-[#5bb7ed] text-white py-3.5 px-4 sm:py-5 sm:px-8 space-y-2.5 shadow-sm">
            {/* Breadcrumb */}
            <nav className="flex flex-wrap items-center gap-1.5 text-[11px] sm:text-xs text-white/80">
              <Link href="/" className="hover:text-white transition-colors">
                Home
              </Link>
              <ChevronRight className="w-3 h-3 opacity-60" />
              <Link href="/treatments" className="hover:text-white transition-colors">
                Treatments
              </Link>
              <ChevronRight className="w-3 h-3 opacity-60" />
              <Link
                href={`/treatments?category=${encodeURIComponent(treatment.category)}`}
                className="hover:text-white transition-colors"
              >
                {treatment.category}
              </Link>
              <ChevronRight className="w-3 h-3 opacity-60" />
              <span className="text-[#bce4fb] font-medium truncate">{treatment.title}</span>
            </nav>

            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 sm:gap-4">
              <div className="space-y-1.5 sm:space-y-2 max-w-2xl">
                <span className="text-[10px] sm:text-[11px] font-bold text-[#bce4fb] tracking-wider uppercase bg-[#354452]/80 px-2.5 sm:px-3 py-0.5 sm:py-1 rounded-full border border-[#5bb7ed]/40 inline-block">
                  {treatment.category} • Homeopathic Care
                </span>

                <h1 className="font-heading text-xl sm:text-3xl font-bold tracking-tight leading-tight">
                  {treatment.title}
                </h1>

                <p className="text-xs sm:text-sm text-white/90 leading-snug sm:leading-relaxed line-clamp-2 sm:line-clamp-none">
                  {treatment.shortDescription}
                </p>
              </div>

              {/* CTAs — Side-by-Side Row on Mobile, Column on Desktop */}
              <div className="grid grid-cols-2 sm:flex sm:flex-row lg:flex-col items-stretch gap-2 shrink-0">
                <Link
                  href="#book"
                  className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-5 py-2 rounded-[2px] bg-[#5bb7ed] hover:bg-[#0195e5] text-white font-bold text-[11px] sm:text-xs uppercase tracking-wider shadow-sm transition-all whitespace-nowrap"
                >
                  <Calendar className="w-3.5 h-3.5 shrink-0" />
                  <span>Book Consult</span>
                </Link>

                <a
                  href={`https://wa.me/${CLINIC_INFO.whatsapp}?text=Hello%20Dr.%20Noor%20ul%20Qamar%2C%20I%20would%20like%20to%20consult%20regarding%20${encodeURIComponent(treatment.title)}.`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-5 py-2 rounded-[2px] bg-[#354452] hover:bg-[#2a3743] text-white font-bold text-[11px] sm:text-xs uppercase tracking-wider border border-[#5bb7ed]/40 transition-all whitespace-nowrap"
                >
                  <MessageCircle className="w-3.5 h-3.5 text-emerald-400 fill-emerald-400 shrink-0" />
                  <span>WhatsApp Chat</span>
                </a>
              </div>
            </div>

            {/* Quick Practice Badges */}
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] sm:text-[11px] text-white/80 pt-2 border-t border-[#5f7182]/80">
              <span className="inline-flex items-center gap-1">
                <Award className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#77c2ef]" />
                <span>
                  <strong className="font-heading text-white font-semibold">Dr. Noor ul Qamar</strong>{" "}
                  <span>(10 Yrs Exp)</span>
                </span>
              </span>
              <span className="hidden sm:inline">•</span>
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#77c2ef]" />
                <span>{CLINIC_INFO.clinicTimings}</span>
              </span>
              <span className="hidden sm:inline">•</span>
              <span className="inline-flex items-center gap-1">
                <ShieldCheck className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-emerald-400" />
                <span>Confidential Care</span>
              </span>
            </div>
          </div>
        </section>

        {/* ================= CONTENT BODY ================= */}
        <section className="py-5 sm:py-8 px-3 sm:px-6 lg:px-8 max-w-6xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8">
            {/* Main Column */}
            <div className="lg:col-span-8 space-y-6 sm:space-y-8">
              {/* Primary HD Clinical Illustration */}
              <div className="wellness-card overflow-hidden bg-white border border-sage-200/80 shadow-md">
                <div className="relative w-full aspect-[16/9] sm:aspect-[21/9] bg-sage-50 overflow-hidden">
                  <Image
                    src={`/images/treatments/${treatment.slug}-primary.webp`}
                    alt={`Clinical photograph and medical evaluation for ${treatment.title} - Dr. Noor ul Qamar Homeopathy Care`}
                    width={1200}
                    height={800}
                    priority
                    className="w-full h-full object-cover object-center"
                    sizes="(max-width: 1024px) 100vw, 800px"
                  />
                  <div className="absolute top-4 left-4 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#4f6070]/90 text-[#bce4fb] text-xs font-bold backdrop-blur-sm border border-gold-500/30">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Clinical Guidance • {treatment.category}</span>
                  </div>
                </div>
                <div className="p-4 sm:p-5 bg-gradient-to-r from-forest-50/70 to-sage-50/40 border-t border-sage-200/60 flex items-center justify-between text-xs text-sage-700">
                  <p className="italic">
                    Personalized case-taking focuses on your constitutional vitality and specific symptom etiology.
                  </p>
                  <span className="shrink-0 font-sans font-semibold text-forest-900 hidden sm:inline">
                    Lahore &amp; Online
                  </span>
                </div>
              </div>

              {/* Evidence-Based Condition Overview + Homeopathic Remedy & Lifestyle Sections */}
              {overview && (
                <ConditionOverviewSections
                  conditionTitle={treatment.title}
                  overview={overview}
                  remedyGuide={remedyGuide}
                />
              )}

              {/* How Consultation Works */}
              <div className="wellness-card p-6 sm:p-8 bg-white space-y-5 shadow-xs">
                <div className="flex items-center gap-2 text-forest-900">
                  <HeartHandshake className="w-5 h-5 text-gold-500" />
                  <h2 className="font-heading text-xl sm:text-2xl font-bold">
                    How the Homeopathic Consultation Process Works
                  </h2>
                </div>
                <p className="text-sm text-sage-700 leading-relaxed">
                  Homeopathy takes an individualised approach alongside standard healthcare.
                  Our structured 4-step constitutional intake evaluates your symptom patterns
                  and broader wellbeing:
                </p>

                <div className="space-y-4 pt-2">
                  {treatment.howConsultationWorks.map((item, idx) => (
                    <div
                      key={idx}
                      className="flex items-start gap-4 p-4 rounded-[2px] bg-forest-50/50 border border-forest-100"
                    >
                      <div className="w-8 h-8 rounded-full bg-[#4d5fcb] text-[#77c2ef] flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
                        {idx + 1}
                      </div>
                      <div className="space-y-1">
                        <h3 className="font-sans text-base font-semibold text-forest-950">
                          {item.step}
                        </h3>
                        <p className="text-xs sm:text-sm text-sage-700 leading-relaxed">
                          {item.description}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Secondary Supporting Clinical Consultation & Care */}
              <div className="wellness-card p-6 sm:p-8 bg-white space-y-4 shadow-xs border border-sage-200/80">
                <div className="flex items-center gap-2 text-forest-900">
                  <Sparkles className="w-5 h-5 text-gold-500" />
                  <h3 className="font-heading text-lg sm:text-xl font-bold">
                    Clinical Consultation &amp; Constitutional Care Protocol
                  </h3>
                </div>
                <p className="text-xs sm:text-sm text-sage-700 leading-relaxed">
                  Supportive homeopathic care for {treatment.title} pairs individualised
                  consultations with lifestyle guidance and careful coordination with your
                  medical care team.
                </p>
                <div className="relative w-full aspect-[16/9] rounded-[3px] overflow-hidden bg-sage-50 border border-sage-200/60 shadow-xs">
                  <Image
                    src={`/images/treatments/${treatment.slug}-secondary.webp`}
                    alt={`Clinical consultation and supportive care for ${treatment.title} - Dr. Noor ul Qamar`}
                    width={1200}
                    height={800}
                    loading="lazy"
                    className="w-full h-full object-cover object-center"
                    sizes="(max-width: 1024px) 100vw, 800px"
                  />
                </div>
                <p className="text-[11px] sm:text-xs text-sage-600 italic">
                  Clinical consultation: Every patient presents an individual health history
                  requiring thoughtful dialogue and appropriate medical oversight.
                </p>
              </div>

              {/* FAQs Section */}
              <div className="wellness-card p-6 sm:p-8 bg-white space-y-5 shadow-xs">
                <div className="flex items-center gap-2 text-forest-900">
                  <HelpCircle className="w-5 h-5 text-gold-500" />
                  <h2 className="font-heading text-xl sm:text-2xl font-bold">
                    Frequently Asked Questions About {treatment.title}
                  </h2>
                </div>

                <div className="space-y-3 pt-2">
                  {treatment.faqs.map((faq, idx) => (
                    <details
                      key={idx}
                      className="group p-4 rounded-[2px] border border-sage-200/80 bg-white open:border-forest-300 transition-all cursor-pointer"
                    >
                      <summary className="font-sans text-sm sm:text-base font-semibold text-forest-950 list-none flex items-center justify-between">
                        <span>{faq.question}</span>
                        <span className="ml-2 w-5 h-5 rounded-full bg-forest-50 text-forest-900 flex items-center justify-center text-xs group-open:rotate-180 transition-transform">
                          ↓
                        </span>
                      </summary>
                      <p className="mt-3 text-xs sm:text-sm text-sage-800 leading-relaxed pt-2 border-t border-sage-200/50">
                        {faq.answer}
                      </p>
                    </details>
                  ))}
                </div>
              </div>

              {/* Final Appointment Booking Form CTA */}
              <div className="pt-2">
                <AppointmentForm
                  defaultConcern={`Consultation enquiry regarding: ${treatment.title}`}
                />
              </div>

              {/* Medical References & Last Reviewed Date */}
              {overview && (
                <MedicalReferencesSection
                  conditionTitle={treatment.title}
                  overview={overview}
                />
              )}
            </div>

            {/* Sidebar Column */}
            <aside className="lg:col-span-4 space-y-6">
              {/* Doctor Consultation Quick Card */}
              <div className="wellness-card p-6 bg-white border border-sage-200/80 shadow-xs space-y-4">
                <div className="flex items-center gap-3.5">
                  <div className="w-16 sm:w-20 aspect-[926/1024] rounded-[3px] overflow-hidden border border-[#5bb7ed]/50 bg-[#cbe3ff] shrink-0 shadow-xs">
                    <Image
                      src="/images/dr-noorul-qamar-studio.jpg"
                      alt="Dr. Noor ul Qamar, D.H.M.S, R.H.M.P"
                      width={120}
                      height={133}
                      className="w-full h-full object-cover object-[center_top]"
                    />
                  </div>
                  <div>
                    <h3 className="font-heading text-base font-bold text-forest-950">
                      {CLINIC_INFO.doctorName}
                    </h3>
                    <p className="text-xs text-gold-600 font-semibold">
                      {CLINIC_INFO.qualifications}
                    </p>
                    <p className="text-[11px] text-sage-600">10 Years Experience</p>
                  </div>
                </div>

                <div className="space-y-2 text-xs text-sage-700 pt-2 border-t border-sage-100">
                  <div className="flex items-center gap-2">
                    <Clock className="w-3.5 h-3.5 text-gold-500 shrink-0" />
                    <span>Clinic Timings: {CLINIC_INFO.clinicTimings}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <MapPin className="w-3.5 h-3.5 text-gold-500 shrink-0" />
                    <span>LDA Avenue 1, Lahore & Online</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Phone className="w-3.5 h-3.5 text-gold-500 shrink-0" />
                    <span>Call Clinic</span>
                  </div>
                </div>

                <div className="pt-2 space-y-2">
                  <a
                    href={`https://wa.me/${CLINIC_INFO.whatsapp}?text=Hello%20Dr.%20Noor%20ul%20Qamar%2C%20I%20would%20like%20to%20consult%20regarding%20${encodeURIComponent(treatment.title)}.`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-[2px] bg-[#4d5fcb] hover:bg-[#3c4ba5] text-white font-bold text-xs shadow-xs transition-colors"
                  >
                    <MessageCircle className="w-4 h-4 text-emerald-400 fill-emerald-400" />
                    <span>WhatsApp Dr. Noor ul Qamar</span>
                  </a>

                  <Link
                    href="#book"
                    className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-[2px] bg-sage-100 hover:bg-sage-200 text-forest-900 font-bold text-xs transition-colors"
                  >
                    <Calendar className="w-3.5 h-3.5" />
                    <span>Book Priority Slot</span>
                  </Link>
                </div>
              </div>

              {/* Related Conditions in Category */}
              {relatedTreatments.length > 0 && (
                <div className="wellness-card p-6 bg-white border border-sage-200/80 shadow-xs space-y-3">
                  <h3 className="text-xs font-bold text-forest-900 uppercase tracking-wider">
                    More in {treatment.category}
                  </h3>
                  <div className="space-y-2">
                    {relatedTreatments.map((rel) => (
                      <Link
                        key={rel.slug}
                        href={`/treatments/${rel.slug}`}
                        className="flex items-center gap-2.5 p-2 rounded-[2px] hover:bg-forest-50 text-xs font-semibold text-forest-950 group transition-colors"
                      >
                        <div className="relative w-9 h-9 rounded-lg overflow-hidden shrink-0 bg-sage-100 border border-sage-200/60">
                          <Image
                            src={`/images/treatments/${rel.slug}-primary.webp`}
                            alt={rel.title}
                            width={60}
                            height={60}
                            loading="lazy"
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <span className="truncate flex-1">{rel.title}</span>
                        <ChevronRight className="w-3.5 h-3.5 text-sage-400 group-hover:text-forest-900 group-hover:translate-x-0.5 transition-all shrink-0" />
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {/* Safety Disclaimers */}
              <div className="p-4 rounded-[2px] bg-sage-50 border border-sage-200 text-[11px] text-sage-600 leading-relaxed space-y-1.5">
                <span className="font-bold text-forest-900 block">Responsible Clinical Practice:</span>
                <p>
                  Homeopathic remedies are prescribed on an individual constitutional basis. We do
                  not provide cure guarantees or promise permanent outcomes. Healing depends on
                  chronicity, lifestyle, and individual vitality.
                </p>
              </div>
            </aside>
          </div>
        </section>
      </main>

      <SiteFooter />
      <FloatingWhatsApp />
    </div>
  );
}
