import Link from "next/link";
import Image from "next/image";
import { Home, ChevronRight, Clock, MapPin, Phone, MessageCircle, Calendar } from "lucide-react";
import { CLINIC_INFO } from "@/data/clinic-info";
import { TREATMENT_CATEGORIES } from "@/data/treatments";
import { SiteHeader } from "@/components/public/site-header";
import { SiteFooter } from "@/components/public/site-footer";
import { FloatingWhatsApp } from "@/components/public/floating-whatsapp";
import { AboutHeroQuickConsult } from "@/components/public/home-interactive";
import { SchemaMarkup } from "@/components/public/schema-markup";

export const metadata = {
  title: "About Doctor Dr. Noor ul Qamar (D.H.M.S, R.H.M.P) | Top Homeopathic Doctor in Lahore",
  description:
    "Meet Doctor Dr. Noor ul Qamar, leading registered homeopathic medical practitioner (D.H.M.S, R.H.M.P) with 10 years of clinical experience in Lahore. Specialising in women's health, PCOS, hair, skin, and constitutional care.",
  alternates: {
    canonical: "/about",
  },
};

export default function AboutDoctorPage() {
  return (
    <div className="min-h-screen flex flex-col bg-white text-[#444444]">
      <SchemaMarkup
        type="clinic"
        breadcrumbs={[
          { name: "Home", url: "/" },
          { name: "About Dr. Noor ul Qamar", url: "/about" },
        ]}
      />
      <SiteHeader />

      <main className="flex-1">
        {/* ================= 1. HOGASH ABOUT HERO BANNER ================= */}
        <section className="bg-[#f2f3f4] border-b border-[#e5e5e5] py-3.5 sm:py-6 px-3 sm:px-6 lg:px-8 overflow-hidden">
          <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-center">
            {/* Left: Bold Uppercase Sky-Blue Title */}
            <div className="lg:col-span-3 space-y-1 sm:space-y-2 text-center lg:text-left">
              <h1 className="font-heading text-2xl sm:text-4xl font-light uppercase tracking-wide text-[#5bb7ed]">
                ABOUT
              </h1>
              <p className="text-xs sm:text-sm font-semibold text-[#555555]">
                {CLINIC_INFO.doctorName} ({CLINIC_INFO.qualifications}) • 10 Yrs Exp
              </p>
            </div>

            {/* Center: Wider Compact Uncropped Doctor Portrait */}
            <div className="lg:col-span-5 flex justify-center">
              <div className="relative w-full max-w-[330px] sm:max-w-[380px] aspect-[16/10] sm:aspect-[4/3] bg-white border border-[#e5e5e5] p-1.5 shadow-sm">
                <div className="w-full h-full bg-gradient-to-b from-[#b9d7f9] via-[#bddbfb] to-[#bad9fa] overflow-hidden">
                  <Image
                    src="/images/dr-noorul-qamar-portrait.jpg"
                    alt="Dr. Noor ul Qamar, D.H.M.S, R.H.M.P — Homeopathic Physician in Lahore"
                    width={926}
                    height={1024}
                    priority
                    className="w-full h-full object-contain object-bottom"
                    sizes="(max-width: 640px) 320px, 380px"
                  />
                </div>
              </div>
            </div>

            {/* Right: Overlaid Floating White Consultation Card with Sky-Blue Header */}
            <div className="lg:col-span-4 flex justify-center lg:justify-end">
              <AboutHeroQuickConsult />
            </div>
          </div>
        </section>

        {/* ================= 2. 2-COLUMN CONTENT + RIGHT SIDEBAR ================= */}
        <section className="py-6 sm:py-8 px-3 sm:px-6 lg:px-8 max-w-6xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start">
            {/* LEFT MAIN COLUMN (~66%) */}
            <div className="lg:col-span-8 space-y-10">
              {/* Rectangular Bordered Breadcrumb Box (Hogash Signature) */}
              <nav
                aria-label="Breadcrumb"
                className="border border-[#e5e5e5] px-5 py-3.5 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#666666]"
              >
                <Link href="/" className="hover:text-[#0195e5] inline-flex items-center gap-1">
                  <Home className="w-3.5 h-3.5" />
                </Link>
                <ChevronRight className="w-3.5 h-3.5 text-[#9e9e9e]" />
                <span className="text-[#444444]">ABOUT</span>
              </nav>

              {/* Clinic Bio Heading + Paragraphs */}
              <div className="space-y-4">
                <h2 className="font-heading text-2xl sm:text-3xl font-bold text-[#444444]">
                  {CLINIC_INFO.brandName} — Lahore &amp; Online
                </h2>
                <div className="space-y-4 text-sm text-[#777777] leading-relaxed">
                  <p>
                    Over the past 10 years, Dr. Noor ul Qamar (D.H.M.S, R.H.M.P) has built a
                    patient-focused clinical practice grounded in one guiding principle:{" "}
                    <em className="text-[#444444]">every patient is biologically and constitutionally unique</em>.
                    Two individuals facing the same condition may respond differently depending on
                    medical history, stress patterns, hormonal markers, and general vitality.
                  </p>
                  <p>
                    Graduating with a Diploma in Homeopathic Medical Science (D.H.M.S) and registered
                    with the National Council for Homeopathy as a Registered Homeopathic Medical
                    Practitioner (R.H.M.P), Dr. Noor ul Qamar provides thoughtful outpatient support
                    for chronic conditions across Lahore and worldwide via private online consultations.
                  </p>
                </div>
              </div>

              {/* Clinical Principles & Consultation Photo (2-col list + image like about.html) */}
              <div className="space-y-5">
                <div className="border-b border-[#e5e5e5] pb-3">
                  <h2 className="font-heading text-xl sm:text-2xl font-bold text-[#444444]">
                    Clinical Principles &amp; Services
                  </h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
                  <div className="md:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5 text-sm">
                    {[
                      { label: "Unhurried Case-Taking", href: "/contact#book" },
                      { label: "Women’s Health & PCOS", href: "/womens-health" },
                      { label: "Skin & Scalp Support", href: "/treatments?category=Skin+%26+Hair" },
                      { label: "Digestive & Liver Care", href: "/treatments?category=Digestive+Health" },
                      { label: "Respiratory & Allergies", href: "/treatments?category=Respiratory+Health" },
                      { label: "Joints, Spine & Sciatica", href: "/treatments?category=Joint+%26+Pain+Care" },
                      { label: "Confidential Men’s Health", href: "/treatments?category=Men%27s+Health" },
                      { label: "Conventional Care Respect", href: "/treatments" },
                    ].map((srv) => (
                      <Link
                        key={srv.label}
                        href={srv.href}
                        className="inline-flex items-center gap-1.5 text-[#68a88d] hover:text-[#0195e5] font-medium py-1 transition-colors"
                      >
                        <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                        <span>{srv.label}</span>
                      </Link>
                    ))}
                  </div>

                  <div className="md:col-span-5">
                    <div className="relative aspect-[16/11] border border-[#e5e5e5] overflow-hidden bg-[#f6f6f6]">
                      <Image
                        src="/images/doctor-consultation.jpg"
                        alt="Patient consultation at Dr. Noor ul Qamar Homeopathy Care"
                        fill
                        className="object-cover"
                        sizes="320px"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* 2x2 Crosshair-Bordered Expectations Grid (Exact About Team Grid Style) */}
              <div className="space-y-6">
                <div className="border-b border-[#e5e5e5] pb-3">
                  <h2 className="font-heading text-xl sm:text-2xl font-bold text-[#444444]">
                    What You Can Expect in Every Consultation
                  </h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 border border-[#e5e5e5]">
                  {[
                    {
                      badge: "25–45m",
                      title: "Unhurried Consultation",
                      sub: "Detailed History & Lab Review",
                      text: "Initial consultations carefully examine your symptom onset, ultrasound or lab diagnostics, and previous treatments.",
                    },
                    {
                      badge: "Safe",
                      title: "Respect for Conventional Care",
                      sub: "Never Stop Prescribed Medicines",
                      text: "We never advise patients to discontinue prescribed conventional therapy or delay essential emergency hospital care.",
                    },
                    {
                      badge: "Honest",
                      title: "No Miracle Cure Claims",
                      sub: "Evidence-Informed Guidance",
                      text: "We communicate transparently with medically accurate education and clear red-flag guidance for every condition.",
                    },
                    {
                      badge: "Private",
                      title: "Strict Confidentiality",
                      sub: "In-Clinic & WhatsApp Video",
                      text: "Personal histories—especially for women's fertility and men's health—are safeguarded with strict professional discretion.",
                    },
                  ].map((item, idx) => (
                    <div
                      key={item.title}
                      className={`p-6 flex items-start gap-4 border-[#e5e5e5] ${
                        idx % 2 === 0 ? "md:border-r" : ""
                      } ${idx < 2 ? "border-b" : ""}`}
                    >
                      <div className="w-16 h-16 rounded-full bg-[#eef8fe] border border-[#bce4fb] text-[#0195e5] font-heading font-bold text-xs flex items-center justify-center shrink-0 text-center px-1">
                        {item.badge}
                      </div>
                      <div className="space-y-1.5">
                        <p className="text-xs text-[#777777] leading-relaxed">{item.text}</p>
                        <p className="text-sm font-bold text-[#444444]">{item.title}</p>
                        <p className="text-xs font-semibold text-[#5bb7ed]">{item.sub}</p>
                      </div>
                    </div>
                  ))}
                </div>

                {/* CTAs */}
                <div className="flex flex-wrap gap-3 pt-2">
                  <Link
                    href="/contact#book"
                    className="inline-flex items-center gap-2 px-6 py-3 bg-[#4d5fcb] hover:bg-[#3c4ba5] text-white text-xs font-bold uppercase tracking-wider rounded-[2px] transition-colors"
                  >
                    <Calendar className="w-4 h-4" />
                    <span>Book Appointment</span>
                  </Link>
                  <a
                    href={CLINIC_INFO.whatsappDefaultUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-6 py-3 bg-[#5bb7ed] hover:bg-[#0195e5] text-white text-xs font-bold uppercase tracking-wider rounded-[2px] transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>WhatsApp: {CLINIC_INFO.phone}</span>
                  </a>
                </div>
              </div>
            </div>

            {/* RIGHT SIDEBAR (Exact Mint-Green Opening Hours + Sky-Blue Services Stack!) */}
            <aside className="lg:col-span-4 space-y-6">
              {/* 1. Pastel Mint Green Opening Hours Card */}
              <div className="bg-[#95e095] text-white p-7 space-y-5">
                <h3 className="font-heading text-xl font-normal text-white">Opening Hours</h3>
                <div className="divide-y divide-white/35 text-xs sm:text-sm">
                  <div className="py-2.5 flex items-center justify-between gap-2">
                    <span>Monday – Saturday:</span>
                    <span className="font-semibold">6:00 PM – 10:00 PM</span>
                  </div>
                  <div className="py-2.5 flex items-center justify-between gap-2">
                    <span>Online Consultations:</span>
                    <span className="font-semibold">Mon – Sat (By Slot)</span>
                  </div>
                  <div className="py-2.5 flex items-center justify-between gap-2">
                    <span>Emergency Red Flags:</span>
                    <span className="font-semibold">Hospital ER 24/7</span>
                  </div>
                </div>
              </div>

              {/* 2. Sky-Blue Clinical Specialities List */}
              <div className="bg-[#5bb7ed] text-white p-7 space-y-4">
                <h3 className="font-heading text-xl font-normal text-white">Clinical Specialities</h3>
                <div className="divide-y divide-white/25 text-sm">
                  {TREATMENT_CATEGORIES.map((cat) => (
                    <Link
                      key={cat.slug}
                      href={`/treatments?category=${encodeURIComponent(cat.name)}`}
                      className="py-2.5 flex items-center justify-between hover:pl-1.5 transition-all"
                    >
                      <span>{cat.name}</span>
                      <ChevronRight className="w-4 h-4 opacity-80" />
                    </Link>
                  ))}
                </div>
              </div>

              {/* 3. Direct Contact Card */}
              <div className="border border-[#e5e5e5] bg-[#f8f9fa] p-6 space-y-3 text-xs text-[#555555]">
                <h4 className="font-heading text-sm font-bold text-[#333333] uppercase tracking-wider">
                  Clinic Location &amp; Phone
                </h4>
                <p className="flex items-start gap-2">
                  <MapPin className="w-4 h-4 text-[#0195e5] shrink-0 mt-0.5" />
                  <span>{CLINIC_INFO.address}</span>
                </p>
                <p className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-[#0195e5] shrink-0" />
                  <span>{CLINIC_INFO.clinicTimings}</span>
                </p>
                <p className="flex items-center gap-2">
                  <Phone className="w-4 h-4 text-[#0195e5] shrink-0" />
                  <a href={`tel:${CLINIC_INFO.phone}`} className="font-bold text-[#0195e5] hover:underline">
                    {CLINIC_INFO.phone}
                  </a>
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
