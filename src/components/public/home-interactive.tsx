"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Plus, Minus, Star, ChevronRight, MessageCircle } from "lucide-react";
import { CLINIC_INFO, getWhatsAppBookingUrl } from "@/data/clinic-info";
import type { PatientReview } from "@/data/reviews";

export function HeroSidebarAccordion() {
  const [openIdx, setOpenIdx] = useState(0);

  const items = [
    {
      title: "Personalised Case-Taking",
      desc: "Detailed 25–45 minute clinical intake reviewing your symptom timeline, lab reports, and individual constitution.",
      href: "/about",
      bg: "bg-[#4f6070]",
      image: "/images/doctor-consultation.jpg",
    },
    {
      title: "101+ Evidence-Based Guides",
      desc: "Explore clear medical overviews, red-flag warnings, diagnostic assessments, and references across every specialty.",
      href: "/treatments",
      bg: "bg-[#4d5fcb]",
    },
    {
      title: "Online & Lahore Clinic",
      desc: "Consult Dr. Noor ul Qamar in-clinic at LDA Avenue 1, Lahore (6–10 PM) or via private WhatsApp worldwide.",
      href: "/contact#book",
      bg: "bg-[#5bb7ed]",
    },
  ];

  return (
    <div className="border border-[#e5e5e5] bg-white flex flex-col justify-between h-full overflow-hidden">
      {items.map((item, idx) => {
        const isOpen = openIdx === idx;
        if (isOpen) {
          return (
            <div key={item.title} className="relative flex-1 min-h-[210px] bg-[#445361] text-white flex flex-col justify-between p-6 overflow-hidden">
              {item.image && (
                <Image
                  src={item.image}
                  alt={item.title}
                  fill
                  className="object-cover opacity-35"
                  sizes="320px"
                />
              )}
              <div className="relative z-10 flex items-center justify-between">
                <span className="font-heading text-lg font-bold text-white">{item.title}</span>
                <button
                  type="button"
                  onClick={() => setOpenIdx((idx + 1) % items.length)}
                  aria-label="Next panel"
                  className="text-white/90 hover:text-white p-1"
                >
                  <Minus className="w-4 h-4" />
                </button>
              </div>
              <p className="relative z-10 text-xs sm:text-sm text-white/95 leading-relaxed my-3">
                {item.desc}
              </p>
              <Link
                href={item.href}
                className="relative z-10 inline-flex items-center justify-center self-start px-4 py-1.5 border border-white/80 text-white text-xs font-semibold hover:bg-white hover:text-[#333333] transition-colors"
              >
                About Our Clinical Approach
              </Link>
            </div>
          );
        }

        return (
          <button
            key={item.title}
            type="button"
            onClick={() => setOpenIdx(idx)}
            className={`${item.bg} text-white px-5 py-3.5 flex items-center justify-between text-left hover:brightness-95 transition-all border-t border-white/20`}
          >
            <span className="font-heading text-sm font-semibold">{item.title}</span>
            <Plus className="w-4 h-4 shrink-0" />
          </button>
        );
      })}
    </div>
  );
}

export function TestimonialSplitSlider({
  reviews,
  disclaimer,
}: {
  reviews: PatientReview[];
  disclaimer: string;
}) {
  const [active, setActive] = useState(0);
  const current = reviews[active] || reviews[0];

  return (
    <section className="grid grid-cols-1 lg:grid-cols-2 border-y border-[#e5e5e5]">
      {/* Left Clinic Photo */}
      <div className="relative min-h-[300px] lg:min-h-[380px] bg-[#f3f3f3] overflow-hidden">
        <Image
          src="/images/doctor-consultation.jpg"
          alt="Clinical Consultation at Dr. Noor ul Qamar Homeopathy Care"
          fill
          loading="lazy"
          quality={75}
          className="object-cover object-center"
          sizes="(max-width: 1024px) 100vw, 50vw"
        />
      </div>

      {/* Right Sky-Blue Testimonial Panel */}
      <div className="bg-[#5bb7ed] text-white p-8 sm:p-12 lg:p-14 flex flex-col justify-center space-y-5">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <h3 className="font-heading text-xl sm:text-2xl font-bold uppercase tracking-wide text-white">
              {current.consultationType}
            </h3>
            <p className="text-xs sm:text-sm font-semibold text-white/90">
              {current.location} • {current.badge} ({current.date})
            </p>
          </div>
          <div className="flex items-center gap-0.5 text-white">
            {[...Array(current.rating)].map((_, i) => (
              <Star key={i} className="w-4 h-4 fill-current" />
            ))}
          </div>
        </div>

        <p className="text-sm sm:text-base text-white/95 leading-relaxed max-w-xl">
          &ldquo;{current.reviewText}&rdquo;
        </p>

        {/* Dot Navigation */}
        <div className="flex items-center gap-1 pt-2">
          {reviews.map((r, i) => (
            <button
              key={r.id}
              type="button"
              aria-label={`View review ${i + 1}`}
              onClick={() => setActive(i)}
              className="min-w-[28px] min-h-[28px] p-2 inline-flex items-center justify-center rounded-full focus:outline-hidden"
            >
              <span
                className={`block w-3 h-3 rounded-full border-2 border-white transition-all ${
                  active === i ? "bg-white scale-110" : "bg-transparent opacity-70 hover:opacity-100"
                }`}
              />
            </button>
          ))}
        </div>

        <p className="text-[11px] text-white/80 pt-3 border-t border-white/25 max-w-xl">
          {disclaimer}
        </p>
      </div>
    </section>
  );
}

export function TabbedApproachBlock() {
  const [tab, setTab] = useState<"why" | "how" | "what">("why");

  const content = {
    why: {
      title: "Patient-Centred Homeopathic Care Welcomes You!",
      body: "Consulting Dr. Noor ul Qamar (D.H.M.S, R.H.M.P) means an unhurried, respectful clinical dialogue covering your medical reports, lifestyle, and individual constitution without hasty assumptions.",
      ctaLabel: "Read Full Profile",
      href: "/about",
    },
    how: {
      title: "Structured 4-Step Clinical Case Assessment",
      body: "From thorough lab/ultrasound review and symptom profiling to tailored remedy selection and scheduled follow-ups, care is coordinated safely alongside your primary physician.",
      ctaLabel: "Browse Conditions",
      href: "/treatments",
    },
    what: {
      title: "Clear Safety Boundaries & Red-Flag Awareness",
      body: "Every condition guide explicitly outlines standard diagnostic tests, conventional treatments, and urgent emergency warning signs—so patients always know when hospital care is vital.",
      ctaLabel: "Women’s Health Wing",
      href: "/womens-health",
    },
  }[tab];

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-6 border-b border-[#e5e5e5]">
        {(
          [
            { key: "why", label: "Why" },
            { key: "how", label: "How" },
            { key: "what", label: "Safety" },
          ] as const
        ).map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={`py-2.5 text-sm font-semibold border-t-2 border-b-2 transition-colors ${
              tab === t.key
                ? "border-t-[#5bb7ed] border-b-[#5bb7ed] text-[#444444]"
                : "border-transparent text-[#595959] hover:text-[#444444]"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <h3 className="font-heading text-lg sm:text-xl font-bold text-[#5bb7ed]">
        {content.title}
      </h3>
      <p className="text-xs sm:text-sm text-[#666666] leading-relaxed">{content.body}</p>
      <div className="pt-2 flex justify-end">
        <Link
          href={content.href}
          className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#4d5fcb] hover:bg-[#3c4ba5] text-white text-xs font-bold rounded-[2px] transition-colors"
        >
          <span>{content.ctaLabel}</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </div>
  );
}

export function AboutHeroQuickConsult() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const url = getWhatsAppBookingUrl({
      name,
      phone,
      concern: "Consultation requested via About Dr. Noor ul Qamar page",
    });
    window.open(url, "_blank", "noopener,noreferrer");
  };

  return (
    <div className="bg-white border border-[#e5e5e5] shadow-md w-full max-w-sm ml-auto">
      <div className="bg-[#5bb7ed] text-white px-4 py-3 flex items-center gap-3">
        <div className="w-10 h-10 rounded-full overflow-hidden border-2 border-white/90 bg-[#cbe3ff] shrink-0">
          <Image
            src="/images/dr-noorul-qamar-studio.jpg"
            alt="Dr. Noor ul Qamar"
            width={64}
            height={70}
            loading="lazy"
            quality={75}
            className="w-full h-full object-cover object-[center_top]"
          />
        </div>
        <div className="leading-tight">
          <span className="font-heading font-bold text-sm sm:text-base block">
            Book your Consultation
          </span>
          <span className="text-[11px] text-white/90 block">
            Dr. Noor ul Qamar • Clinic &amp; Online
          </span>
        </div>
      </div>
      <form onSubmit={handleSubmit} className="p-5 space-y-4">
        <input
          type="text"
          required
          placeholder="Full Name"
          aria-label="Full Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full border-b border-[#dcdcdc] focus:border-[#0195e5] py-2 text-xs sm:text-sm text-[#444444] placeholder-[#888888] focus:outline-hidden"
        />
        <input
          type="tel"
          required
          placeholder="Phone / WhatsApp Number"
          aria-label="Phone Number"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          className="w-full border-b border-[#dcdcdc] focus:border-[#0195e5] py-2 text-xs sm:text-sm text-[#444444] placeholder-[#888888] focus:outline-hidden"
        />
        <div className="pt-1 flex items-center justify-between">
          <a
            href={`tel:${CLINIC_INFO.phone}`}
            className="text-xs text-[#777777] hover:text-[#0195e5]"
          >
            Or call clinic
          </a>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0195e5] hover:text-[#4d5fcb] transition-colors"
          >
            <MessageCircle className="w-3.5 h-3.5" />
            <span>Submit via WhatsApp</span>
          </button>
        </div>
      </form>
    </div>
  );
}
