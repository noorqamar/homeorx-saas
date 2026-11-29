import Link from "next/link";
import Image from "next/image";
import {
  Calendar,
  MessageCircle,
  Clock,
  Phone,
  MapPin,
  ShieldCheck,
  Award,
  Sparkles,
  Heart,
  ArrowRight,
  ChevronRight,
  Activity,
  Stethoscope,
  Globe,
  BookOpen,
  Wind,
  Bone,
  CheckCircle2,
  Users,
} from "lucide-react";
import { CLINIC_INFO } from "@/data/clinic-info";
import { TREATMENTS, TREATMENT_CATEGORIES } from "@/data/treatments";
import { DISEASE_KITS } from "@/data/disease-kits";
import { BLOG_POSTS } from "@/data/blog-posts";
import { FAQS } from "@/data/faqs";
import { PATIENT_REVIEWS, TESTIMONIALS_DISCLAIMER } from "@/data/reviews";
import { SiteHeader } from "@/components/public/site-header";
import { SiteFooter } from "@/components/public/site-footer";
import { FloatingWhatsApp } from "@/components/public/floating-whatsapp";
import { AppointmentForm } from "@/components/public/appointment-form";
import { DoctorPortrait } from "@/components/public/doctor-card";
import {
  HeroSidebarAccordion,
  TestimonialSplitSlider,
  TabbedApproachBlock,
} from "@/components/public/home-interactive";
import { SchemaMarkup } from "@/components/public/schema-markup";

export const metadata = {
  title: "Doctor | Dr. Noor ul Qamar Homeopathy Care — Leading Homeopathic Doctor in Lahore & Online",
  description:
    "Consult Doctor Dr. Noor ul Qamar (D.H.M.S, R.H.M.P) with 10 years of clinical experience. Top-rated homeopathic clinic in Lahore & private online consultations for women's health, PCOS, hair, skin, allergies, and chronic wellness.",
};

const KIT_ICONS = [Sparkles, ShieldCheck, Heart, Activity, Wind, Bone];

export default function HomePage() {
  const featuredTreatments = TREATMENTS.filter((t) => t.featured);
  const moreFeatured = featuredTreatments.slice(0, 8);
  const topThreeDomains = [
    {
      tag: "Women's Health Wing",
      title: "Women’s Health & Fertility",
      description:
        "Private, individualised care for PCOS, irregular cycles, ovarian cysts, menopause, uterine fibroids, and fertility.",
      image: "/images/treatments/pcos-primary.webp",
      imageAlt: "Women's Health & Fertility Consultation - Dr. Noor ul Qamar",
      href: "/womens-health",
      cta: "Explore Women's Health",
    },
    {
      tag: "Confidential Urology Wing",
      title: "Men’s Health & Vitality",
      description:
        "Discreet constitutional care for erectile dysfunction, premature ejaculation, varicocele, low sperm count, and BPH.",
      image: "/images/treatments/erectile-dysfunction-mens-wellness-primary.webp",
      imageAlt: "Confidential Men's Health & Vitality Consultation - Dr. Noor ul Qamar",
      href: "/mens-health",
      cta: "Explore Men's Health",
    },
    {
      tag: "Pediatric Care Wing",
      title: "Child Health & Care",
      description:
        "Gentle, child-friendly homeopathic support for recurring colds, adenoids, bedwetting, ADHD focus, and immunity.",
      image: "/images/treatments/child-health-primary.webp",
      imageAlt: "Child Health & Pediatric Homeopathic Care - Dr. Noor ul Qamar",
      href: "/treatments?category=Child+Health",
      cta: "Explore Child Health",
    },
  ];
  const featuredBlogs = BLOG_POSTS.slice(0, 3);
  const coreFaqs = FAQS.slice(0, 8);

  const pickBySlugs = (slugs: string[]) =>
    slugs
      .map((s) => TREATMENTS.find((t) => t.slug === s))
      .filter((t): t is NonNullable<typeof t> => Boolean(t));

  const homepageWings = [
    {
      title: "Women's Health & Fertility",
      subtitle: "Hormonal balance, cysts, cycles & menopause",
      href: "/womens-health",
      linkText: "Explore Women's Health",
      accent: "border-t-[#0195e5]",
      items: pickBySlugs(["pcos", "menopause-support", "ovarian-cyst-support", "amenorrhea"]),
    },
    {
      title: "Men's Health & Vitality",
      subtitle: "Private urological, stamina & fertility support",
      href: "/mens-health",
      linkText: "Explore Men's Health",
      accent: "border-t-[#4d5fcb]",
      items: pickBySlugs([
        "erectile-dysfunction-mens-wellness",
        "varicocele-support",
        "low-sperm-count-support",
        "prostate-enlargement-support",
      ]),
    },
    {
      title: "Child Health & Care",
      subtitle: "Gentle pediatric immunity, sleep & development",
      href: "/treatments?category=Child+Health",
      linkText: "Explore Child Health",
      accent: "border-t-[#1565a8]",
      items: pickBySlugs([
        "child-health",
        "bedwetting-enuresis",
        "adhd-focus-support",
        "adenoids-support",
      ]),
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#444444]">
      <SchemaMarkup
        type="clinic"
        faqItems={coreFaqs.map((f) => ({
          question: f.question,
          answer: f.answer,
        }))}
      />

      <SiteHeader />

      <main id="main-content" className="flex-1">
        {/* ================= 1. HOGASH MEDICAL CLINIC HERO ================= */}
        <section className="relative bg-gradient-to-r from-white via-[#f7fafd] to-[#eef8fe] border-b border-[#e5e5e5] py-3 sm:py-4 lg:py-5 overflow-hidden">
          <div className="max-w-6xl mx-auto px-3 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-7 items-center">
              {/* Left Column: Thin Display Heading + Subtitle + Dual Flat Buttons */}
              <div className="lg:col-span-7 space-y-2.5 sm:space-y-4 text-center lg:text-left">
                <p className="text-[11px] sm:text-xs font-bold uppercase tracking-[0.12em] text-[#0195e5]">
                  <span className="sm:hidden">Lahore &amp; Online Homeopathic Care</span>
                  <span className="hidden sm:inline">Personalised Homeopathic Care in Lahore &amp; Online</span>
                </p>

                <h1 className="font-heading text-2xl sm:text-4xl lg:text-[44px] font-light text-[#444444] tracking-tight leading-[1.15]">
                  {CLINIC_INFO.doctorName}
                  <span className="block font-bold text-[#333333] mt-0.5 sm:mt-1">
                    Thoughtful Homeopathic Care
                  </span>
                </h1>

                <p className="text-xs sm:text-base text-[#666666] leading-snug sm:leading-relaxed max-w-xl mx-auto lg:mx-0 line-clamp-2 sm:line-clamp-none">
                  Consult{" "}
                  <strong className="font-semibold text-[#333333]">{CLINIC_INFO.doctorName}</strong>{" "}
                  ({CLINIC_INFO.qualifications}, 10 years clinical experience) for patient-centred,
                  individualised care across women’s health, PCOS, skin, hair, respiratory, and
                  digestive wellbeing.
                </p>

                {/* Flat Rectangular Dual Buttons — 1 Row on Mobile, Inline on Desktop */}
                <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center justify-center lg:justify-start gap-2 sm:gap-3 pt-1">
                  <Link
                    href="/contact#book"
                    className="min-h-[44px] inline-flex items-center justify-center gap-1.5 sm:gap-2 px-2.5 sm:px-5 py-2.5 bg-[#4d5fcb] hover:bg-[#3c4ba5] text-white font-bold text-[11px] sm:text-xs uppercase tracking-wider rounded-[2px] transition-colors whitespace-nowrap"
                  >
                    <Calendar className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                    <span>BOOK APPOINTMENT</span>
                  </Link>

                  <a
                    href={CLINIC_INFO.whatsappDefaultUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[44px] inline-flex items-center justify-center gap-1.5 sm:gap-2 px-2.5 sm:px-5 py-2.5 bg-[#5bb7ed] hover:bg-[#0195e5] text-white font-bold text-[11px] sm:text-xs uppercase tracking-wider rounded-[2px] transition-colors whitespace-nowrap"
                  >
                    <MessageCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                    <span>WHATSAPP CHAT</span>
                  </a>
                </div>
              </div>

              {/* Right Column: Official Vertical Portrait Card (Same ~390px Height, Slimmer Width) */}
              <div className="lg:col-span-5 flex justify-center lg:justify-end">
                <div className="w-full max-w-[365px]">
                  <DoctorPortrait priority={true} />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ================= 2. 4-COLUMN CLINICAL FEATURE ICON STRIP ================= */}
        <section className="bg-white border-b border-[#e5e5e5]">
          <div className="max-w-6xl mx-auto grid grid-cols-2 lg:grid-cols-4 border-x-0 divide-x divide-y lg:divide-y-0 divide-[#e5e5e5]">
            {[
              {
                icon: Stethoscope,
                title: "Individualised Care",
                desc: "Detailed case-taking respecting your full history and medical diagnostics.",
              },
              {
                icon: Heart,
                title: "Women & Fertility",
                desc: "Private, supportive clinical focus for PCOS, cycles, thyroid, and fertility.",
              },
              {
                icon: BookOpen,
                title: "Evidence-Based Guides",
                desc: "101 structured condition overviews with clear red flags and medical references.",
              },
              {
                icon: Globe,
                title: "Lahore & Online",
                desc: "Visit LDA Avenue 1 in Lahore (6–10 PM) or connect via private WhatsApp.",
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="p-3.5 sm:p-4 text-center flex flex-col items-center space-y-1 sm:space-y-1.5"
                >
                  <Icon className="w-7 h-7 sm:w-8 sm:h-8 text-[#5bb7ed] stroke-[1.5]" />
                  <h2 className="font-heading text-xs sm:text-base font-bold text-[#444444]">
                    {item.title}
                  </h2>
                  <p className="text-[11px] sm:text-xs text-[#777777] leading-snug sm:leading-relaxed max-w-[230px]">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* ================= 3. TOP 3 SPECIALIST DOMAINS + SIDEBAR ACCORDION (HOGASH ROW) ================= */}
        <section className="py-7 sm:py-10 px-3 sm:px-6 lg:px-8 max-w-6xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
            {topThreeDomains.map((domain) => (
              <div
                key={domain.href}
                className="border border-[#e5e5e5] bg-white flex flex-col justify-between group hover:border-[#5bb7ed] transition-colors"
              >
                <div>
                  <div className="relative aspect-[16/10] bg-[#f6f6f6] border-b border-[#eeeeee] overflow-hidden">
                    <Image
                      src={domain.image}
                      alt={domain.imageAlt}
                      width={400}
                      height={250}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      sizes="(max-width: 768px) 100vw, 300px"
                    />
                  </div>
                  <div className="p-5 space-y-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#0195e5]">
                      {domain.tag}
                    </span>
                    <h3 className="font-heading text-lg font-bold text-[#444444] group-hover:text-[#0195e5] transition-colors">
                      {domain.title}
                    </h3>
                    <p className="text-xs text-[#595959] line-clamp-3 leading-relaxed">
                      {domain.description}
                    </p>
                  </div>
                </div>
                <div className="px-5 pb-5">
                  <Link
                    href={domain.href}
                    className="inline-flex items-center justify-center px-4 py-1.5 border border-[#dcdcdc] text-xs font-semibold text-[#555555] hover:border-[#0195e5] hover:text-[#0195e5] transition-colors"
                  >
                    {domain.cta}
                  </Link>
                </div>
              </div>
            ))}

            {/* 4th Column: Interactive Dark-Slate / Indigo / Sky Accordion */}
            <HeroSidebarAccordion />
          </div>

          {/* Remaining Featured Conditions Compact Grid */}
          {moreFeatured.length > 0 && (
            <div className="mt-10 pt-10 border-t border-[#eeeeee] space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <h2 className="font-heading text-2xl font-bold text-[#444444]">
                    Additional Clinical Specialisations
                  </h2>
                  <p className="text-xs sm:text-sm text-[#777777]">
                    Explore patient overviews, warning signs, and assessment guidance across key conditions.
                  </p>
                </div>
                <Link
                  href="/treatments"
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#4d5fcb] hover:bg-[#3c4ba5] text-white font-bold text-xs uppercase tracking-wider rounded-[2px] shrink-0 transition-colors"
                >
                  <span>All 101 Conditions</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {moreFeatured.map((treatment) => (
                  <Link
                    key={treatment.slug}
                    href={`/treatments/${treatment.slug}`}
                    className="border border-[#e5e5e5] bg-white p-4 flex items-center gap-3.5 hover:border-[#5bb7ed] transition-colors group"
                  >
                    <div className="relative w-16 h-14 shrink-0 overflow-hidden bg-[#f6f6f6] border border-[#eeeeee]">
                      <Image
                        src={`/images/treatments/${treatment.slug}-primary.webp`}
                        alt={treatment.title}
                        width={96}
                        height={84}
                        loading="lazy"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="block text-[10px] font-bold uppercase text-[#0195e5] truncate">
                        {treatment.category}
                      </span>
                      <h3 className="font-heading text-sm font-bold text-[#444444] group-hover:text-[#0195e5] leading-snug">
                        {treatment.title}
                      </h3>
                    </div>
                    <ChevronRight className="w-4 h-4 text-[#9e9e9e] group-hover:text-[#0195e5] shrink-0" />
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Dedicated Female, Male & Child Health Homepage Spotlight */}
          <div className="mt-10 pt-10 border-t border-[#eeeeee] space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h2 className="font-heading text-2xl font-bold text-[#444444]">
                  Dedicated Care for Women, Men &amp; Children
                </h2>
                <p className="text-xs sm:text-sm text-[#595959]">
                  Key clinical conditions highlighted on our home desk — browse all 101 conditions in the Treatments directory.
                </p>
              </div>
              <Link
                href="/treatments"
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#1565a8] hover:bg-[#1b4d7e] text-white font-bold text-xs uppercase tracking-wider rounded-[2px] shrink-0 transition-colors"
              >
                <span>View All Treatments</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              {homepageWings.map((wing) => (
                <div
                  key={wing.title}
                  className={`border border-[#e5e5e5] border-t-4 ${wing.accent} bg-white rounded-[3px] p-5 flex flex-col justify-between space-y-4 shadow-2xs`}
                >
                  <div className="space-y-4">
                    <div>
                      <h3 className="font-heading text-lg font-bold text-[#333333]">
                        {wing.title}
                      </h3>
                      <p className="text-xs text-[#595959] mt-0.5">{wing.subtitle}</p>
                    </div>

                    <div className="space-y-2.5">
                      {wing.items.map((item) => (
                        <Link
                          key={item.slug}
                          href={`/treatments/${item.slug}`}
                          className="flex items-center gap-3 p-2.5 rounded-[2px] border border-[#eeeeee] hover:border-[#5bb7ed] hover:bg-[#f8fbfe] transition-colors group"
                        >
                          <div className="relative w-14 h-11 shrink-0 overflow-hidden bg-[#f6f6f6] border border-[#e5e5e5] rounded-[2px]">
                            <Image
                              src={`/images/treatments/${item.slug}-primary.webp`}
                              alt={item.title}
                              width={84}
                              height={66}
                              loading="lazy"
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <span className="font-heading text-xs sm:text-sm font-bold text-[#333333] group-hover:text-[#0195e5] block truncate">
                              {item.title}
                            </span>
                            <span className="text-[11px] text-[#595959] line-clamp-1">
                              {item.shortDescription}
                            </span>
                          </div>
                          <ChevronRight className="w-4 h-4 text-[#595959] group-hover:text-[#0195e5] shrink-0" />
                        </Link>
                      ))}
                    </div>
                  </div>

                  <div className="pt-2 border-t border-[#eeeeee]">
                    <Link
                      href={wing.href}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0195e5] hover:text-[#4d5fcb] transition-colors"
                    >
                      <span>{wing.linkText}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ================= 4. 50/50 SPLIT PATIENT EXPERIENCE SLIDER ================= */}
        <TestimonialSplitSlider reviews={PATIENT_REVIEWS} disclaimer={TESTIMONIALS_DISCLAIMER} />

        {/* ================= 5. 4-COLUMN STATS COUNTER STRIP ================= */}
        <section className="bg-white border-b border-[#e5e5e5] py-8 px-4 sm:px-6 lg:px-8">
          <div className="max-w-6xl mx-auto grid grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { icon: Award, num: "10+", label: "Years Clinical Experience" },
              { icon: Stethoscope, num: "101", label: "Condition Guides" },
              { icon: Users, num: "6", label: "Supportive Disease Kits" },
              { icon: ShieldCheck, num: "100%", label: "Confidential Care" },
            ].map((stat) => {
              const Icon = stat.icon;
              return (
                <div key={stat.label} className="flex items-center justify-center gap-4">
                  <Icon className="w-10 h-10 text-[#5bb7ed] stroke-[1.5] shrink-0" />
                  <div>
                    <span className="block font-heading text-2xl sm:text-3xl font-bold text-[#0195e5] leading-none">
                      {stat.num}
                    </span>
                    <span className="text-xs text-[#666666] font-medium block mt-1">
                      {stat.label}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* ================= 6. 3-COLUMN SERVICES / WOMEN'S WING / TABBED APPROACH ================= */}
        <section className="py-10 sm:py-12 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Column 1: Vertical Categories List */}
            <div className="lg:col-span-4 space-y-3">
              <h2 className="font-heading text-xl font-bold text-[#444444]">
                Clinical Services
              </h2>
              <div className="divide-y divide-[#eeeeee] border-t border-[#eeeeee]">
                {TREATMENT_CATEGORIES.map((cat) => (
                  <Link
                    key={cat.slug}
                    href={`/treatments?category=${encodeURIComponent(cat.name)}`}
                    className="py-2.5 flex items-center justify-between text-sm text-[#666666] hover:text-[#0195e5] transition-colors"
                  >
                    <span>{cat.name}</span>
                    <ChevronRight className="w-4 h-4 text-[#9e9e9e]" />
                  </Link>
                ))}
              </div>
            </div>

            {/* Column 2: Women's Health & Fertility Feature Image */}
            <div className="lg:col-span-4 space-y-3">
              <Link href="/womens-health" className="block group">
                <div className="relative aspect-[16/11] bg-[#f6f6f6] border border-[#e5e5e5] overflow-hidden">
                  <Image
                    src="/images/womens-health/hero.webp"
                    alt="Women's Health & Fertility Wing - Dr. Noor ul Qamar"
                    fill
                    className="object-cover group-hover:scale-105 transition-transform duration-500"
                    sizes="400px"
                  />
                </div>
              </Link>
              <h3 className="font-heading text-base font-bold text-[#444444]">
                Dedicated Women’s Health &amp; Fertility Wing
              </h3>
              <p className="text-xs text-[#777777] leading-relaxed">
                Private, compassionate guidance for PCOS, cycle irregularities, thyroid balance,
                low AMH, and fertility support.{" "}
                <Link href="/womens-health" className="text-[#0195e5] font-semibold hover:underline">
                  Explore Women’s Wing →
                </Link>
              </p>
            </div>

            {/* Column 3: Interactive Tabbed Clinical Approach */}
            <div className="lg:col-span-4">
              <TabbedApproachBlock />
            </div>
          </div>
        </section>

        {/* ================= 7. FULL-BLEED 3-COLUMN WORKING HOURS | BOOK FORM | PHOTO ================= */}
        <section className="grid grid-cols-1 lg:grid-cols-3 border-y border-[#e5e5e5]">
          {/* Left Off-White WORKING HOURS */}
          <div className="bg-[#f6f6f6] p-8 sm:p-10 lg:p-12 flex flex-col justify-center">
            <h2 className="font-heading text-2xl sm:text-3xl font-bold uppercase tracking-wide text-center mb-3">
              <span className="text-[#5bb7ed]">WORKING</span>{" "}
              <span className="text-[#333333]">HOURS</span>
            </h2>
            <p className="text-xs text-[#777777] text-center mb-6 max-w-xs mx-auto">
              Evening outpatient sessions in LDA Avenue 1, Lahore plus scheduled worldwide WhatsApp consultations.
            </p>
            <div className="space-y-2.5 text-xs sm:text-sm max-w-sm mx-auto w-full">
              <div className="flex justify-between py-2 border-b border-dotted border-[#d5d5d5]">
                <span className="text-[#666666]">Monday – Thursday:</span>
                <span className="font-bold text-[#333333]">6:00 PM – 10:00 PM</span>
              </div>
              <div className="flex justify-between py-2 border-b border-dotted border-[#d5d5d5]">
                <span className="text-[#666666]">Friday – Saturday:</span>
                <span className="font-bold text-[#333333]">6:00 PM – 10:00 PM</span>
              </div>
              <div className="flex justify-between py-2 border-b border-dotted border-[#d5d5d5]">
                <span className="text-[#666666]">Online Video / Audio:</span>
                <span className="font-bold text-[#333333]">By Appointment</span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-[#666666]">Emergency Red Flags:</span>
                <span className="font-bold text-[#0195e5]">Hospital ER 24/7</span>
              </div>
            </div>
          </div>

          {/* Center Solid Sky-Blue Booking Form */}
          <AppointmentForm variant="hogash-blue" />

          {/* Right Clinical Visual */}
          <div className="relative aspect-[4/3] lg:aspect-auto lg:min-h-[300px] bg-[#ecf6ff] overflow-hidden">
            <Image
              src="/images/dr-noorul-qamar-studio.jpg"
              alt="Consultation with Dr. Noor ul Qamar (D.H.M.S, R.H.M.P)"
              fill
              className="object-contain lg:object-cover object-bottom lg:object-[center_top]"
              sizes="(max-width: 1024px) 100vw, 33vw"
            />
          </div>
        </section>

        {/* ================= 8. "WHAT WE DO BEST." 6-CARD FLOATING ICON GRID (DISEASE KITS) ================= */}
        <section className="py-7 sm:py-10 px-3 sm:px-6 lg:px-8 max-w-6xl mx-auto">
          <div className="text-center mb-10 sm:mb-12 space-y-1.5 sm:space-y-2">
            <h2 className="font-heading text-2xl sm:text-3xl font-light text-[#595959]">
              What we do best.
            </h2>
            <p className="text-xs sm:text-sm text-[#777777]">
              Structured supportive disease regimens reviewed individually before dispensing.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-10">
            {DISEASE_KITS.map((kit, idx) => {
              const Icon = KIT_ICONS[idx % KIT_ICONS.length];
              return (
                <div
                  key={kit.id}
                  className="relative border border-[#e5e5e5] bg-white pt-12 pb-6 px-6 text-center flex flex-col justify-between hover:border-[#5bb7ed] transition-colors"
                >
                  {/* Floating Sky-Blue Circular Icon Badge Overlapping Top Card Border */}
                  <div className="absolute -top-7 left-1/2 -translate-x-1/2 w-14 h-14 rounded-full bg-[#5bb7ed] text-white flex items-center justify-center shadow-sm">
                    <Icon className="w-6 h-6" />
                  </div>

                  <div className="space-y-3">
                    <h3 className="font-heading text-lg font-bold text-[#444444]">
                      {kit.title}
                    </h3>
                    {/* Short Centered Indigo Accent Dash */}
                    <div className="w-6 h-0.5 bg-[#4d5fcb] mx-auto" />
                    <div className="relative aspect-[16/9] border border-[#eeeeee] overflow-hidden bg-[#f6f6f6] my-3">
                      <Image
                        src={`/images/kits/${kit.slug}.webp`}
                        alt={kit.imageAlt}
                        width={400}
                        height={225}
                        loading="lazy"
                        className="w-full h-full object-cover"
                        sizes="350px"
                      />
                    </div>
                    <p className="text-xs text-[#777777] leading-relaxed">{kit.description}</p>
                  </div>

                  <div className="pt-5 mt-4 border-t border-[#eeeeee] flex items-center justify-center gap-3">
                    <Link
                      href="/disease-kits"
                      className="text-xs font-bold text-[#4d5fcb] hover:underline"
                    >
                      View Details
                    </Link>
                    <span className="text-[#dcdcdc]">|</span>
                    <a
                      href={`https://wa.me/${CLINIC_INFO.whatsapp}?text=Hello%20Dr.%20Noor%20ul%20Qamar%2C%20I%20would%20like%20to%20enquire%20about%20the%20${encodeURIComponent(kit.title)}.`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-bold text-[#0195e5] hover:underline"
                    >
                      WhatsApp Enquiry
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* ================= 9. HEALTH BLOG & PATIENT FAQS ================= */}
        <section className="bg-[#f8f9fa] border-t border-[#e5e5e5] py-10 sm:py-12 px-4 sm:px-6 lg:px-8">
          <div className="max-w-6xl mx-auto space-y-10">
            {/* Blog Articles */}
            <div className="space-y-8">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#e5e5e5] pb-4">
                <div>
                  <h2 className="font-heading text-2xl sm:text-3xl font-bold text-[#444444]">
                    Latest Medical &amp; Wellness Insights
                  </h2>
                  <p className="text-xs sm:text-sm text-[#777777]">
                    Educational guides written by {CLINIC_INFO.doctorName}.
                  </p>
                </div>
                <Link
                  href="/blog"
                  className="text-xs font-bold text-[#0195e5] hover:text-[#4d5fcb] inline-flex items-center gap-1"
                >
                  <span>View All Articles</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {featuredBlogs.map((post) => (
                  <article
                    key={post.slug}
                    className="border border-[#e5e5e5] bg-white flex flex-col justify-between hover:border-[#5bb7ed] transition-colors"
                  >
                    <div>
                      <div className="relative aspect-[16/9] border-b border-[#eeeeee] bg-[#f6f6f6] overflow-hidden">
                        <Image
                          src={`/images/blog/${post.slug}.webp`}
                          alt={post.title}
                          width={480}
                          height={270}
                          loading="lazy"
                          className="w-full h-full object-cover"
                          sizes="380px"
                        />
                      </div>
                      <div className="p-5 space-y-2.5">
                        <div className="flex items-center justify-between text-[11px] text-[#888888]">
                          <span className="font-bold text-[#0195e5] uppercase">{post.category}</span>
                          <span>{post.readingTime}</span>
                        </div>
                        <h3 className="font-heading text-base font-bold text-[#444444] hover:text-[#0195e5]">
                          <Link href={`/blog/${post.slug}`}>{post.title}</Link>
                        </h3>
                        <p className="text-xs text-[#777777] line-clamp-3 leading-relaxed">
                          {post.excerpt}
                        </p>
                      </div>
                    </div>
                    <div className="px-5 pb-5 pt-3 border-t border-[#eeeeee] flex items-center justify-between text-xs">
                      <span className="text-[#888888]">{post.date}</span>
                      <Link
                        href={`/blog/${post.slug}`}
                        className="font-bold text-[#4d5fcb] hover:underline inline-flex items-center gap-1"
                      >
                        <span>Read Article</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </article>
                ))}
              </div>
            </div>

            {/* FAQs Accordion */}
            <div className="max-w-4xl mx-auto space-y-6">
              <div className="text-center space-y-2">
                <h2 className="font-heading text-2xl sm:text-3xl font-bold text-[#444444]">
                  Frequently Asked Questions
                </h2>
                <p className="text-xs sm:text-sm text-[#777777]">
                  Transparent answers regarding consultations, timelines, and patient safety.
                </p>
              </div>
              <div className="space-y-3">
                {coreFaqs.map((faq) => (
                  <details
                    key={faq.id}
                    className="group border border-[#e5e5e5] bg-white p-4 sm:p-5 open:border-[#5bb7ed] cursor-pointer"
                  >
                    <summary className="flex items-center justify-between font-heading text-sm sm:text-base font-bold text-[#444444] list-none">
                      <span>{faq.question}</span>
                      <span className="ml-4 text-[#0195e5] font-bold group-open:rotate-180 transition-transform">
                        ↓
                      </span>
                    </summary>
                    <p className="mt-3 text-xs sm:text-sm text-[#666666] leading-relaxed pt-3 border-t border-[#eeeeee]">
                      {faq.answer}
                    </p>
                  </details>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ================= 10. "OUR LOCATIONS" LIGHT GREY SECTION WITH GOOGLE MAP ================= */}
        <section className="bg-[#f2f3f4] border-t border-[#e5e5e5] py-10 sm:py-12 px-4 sm:px-6 lg:px-8">
          <div className="max-w-6xl mx-auto space-y-5">
            <span className="block text-[11px] font-bold uppercase tracking-[0.14em] text-[#777777]">
              OUR LOCATIONS
            </span>

            <div className="bg-white border border-[#e5e5e5] grid grid-cols-1 lg:grid-cols-12 shadow-xs">
              {/* Left Clinic Details */}
              <div className="lg:col-span-4 p-7 space-y-5 border-b lg:border-b-0 lg:border-r border-[#eeeeee]">
                <div>
                  <h3 className="font-heading text-2xl font-bold text-[#333333]">Lahore</h3>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#595959]">
                    CLINIC &amp; ONLINE DESK
                  </span>
                </div>

                <div className="space-y-2 text-xs text-[#666666]">
                  <p className="font-semibold text-[#444444]">{CLINIC_INFO.address}</p>
                  <p>
                    Phone:{" "}
                    <a href={`tel:${CLINIC_INFO.phone}`} className="text-[#0195e5] font-bold">
                      Call Clinic
                    </a>
                  </p>
                  <p>Hours: {CLINIC_INFO.clinicTimings} (Mon – Sat)</p>
                </div>

                <div className="flex items-center gap-2 text-xs font-bold text-emerald-700">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 inline-block" />
                  <span>ACCEPTING CONSULTATIONS</span>
                </div>

                <div className="pt-2">
                  <Link
                    href="/contact"
                    className="inline-flex items-center justify-center px-5 py-2.5 bg-[#4d5fcb] hover:bg-[#3c4ba5] text-white text-xs font-bold rounded-[2px] transition-colors"
                  >
                    More Info
                  </Link>
                </div>
              </div>

              {/* Middle Services Checklist */}
              <div className="lg:col-span-4 p-7 space-y-4 border-b lg:border-b-0 lg:border-r border-[#eeeeee]">
                <span className="block text-[11px] font-bold uppercase tracking-wider text-[#595959]">
                  SERVICES AVAILABLE
                </span>
                <ul className="space-y-2 text-xs text-[#666666]">
                  {[
                    "In-Clinic Homeopathic Consultations",
                    "Private Worldwide WhatsApp Audio/Video",
                    "Women’s Health, PCOS & Fertility Wing",
                    "Skin, Hair & Chronic Allergies",
                    "Digestive, Joint & Men’s Wellness",
                  ].map((s) => (
                    <li key={s} className="flex items-center gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#5bb7ed] shrink-0" />
                      <span>{s}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Right Interactive Google Map */}
              <div className="lg:col-span-4 min-h-[260px] bg-[#e5e5e5]">
                <iframe
                  title="Dr. Noor ul Qamar Homeopathy Care Location Map"
                  src={CLINIC_INFO.googleMapsEmbedUrl}
                  className="w-full h-full min-h-[260px] border-0"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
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
