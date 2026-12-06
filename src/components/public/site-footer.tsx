"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Phone, MapPin, MessageCircle, ArrowUp } from "lucide-react";
import { CLINIC_INFO, getWhatsAppBookingUrl } from "@/data/clinic-info";
import { TREATMENT_CATEGORIES } from "@/data/treatment-categories";

export function SiteFooter() {
  const [quickPhoneOrConcern, setQuickPhoneOrConcern] = useState("");

  const handleQuickEnquiry = (e: React.FormEvent) => {
    e.preventDefault();
    const url = getWhatsAppBookingUrl({
      concern: quickPhoneOrConcern.trim() || "General Consultation Enquiry",
    });
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
    document.documentElement.scrollTo({ top: 0, behavior: "smooth" });
    document.body.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <footer className="bg-[#f4f7f9] border-t border-[#e5e5e5] py-3 sm:py-4 px-3 sm:px-6 lg:px-8 relative">
      {/* Main 4-Column Boxed Clinical Footer (Aligned with max-w-6xl Header Format) */}
      <div className="max-w-6xl mx-auto rounded-lg bg-gradient-to-r from-[#1b4d7e] via-[#1565a8] to-[#0294de] border-t-4 border-[#5bb7ed] text-white px-4 sm:px-8 pt-5 pb-16 lg:pb-6 shadow-md">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
          {/* Column 1: WHO WE ARE */}
          <div className="space-y-2.5">
            <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#bce4fb]">
              WHO WE ARE
            </p>
            <ul className="space-y-0.5 text-xs sm:text-[13px] text-white/90">
              <li>
                <Link href="/about" className="inline-block py-1 hover:text-[#77c2ef] transition-colors">
                  About {CLINIC_INFO.doctorName}
                </Link>
              </li>
              <li>
                <Link href="/womens-health" className="inline-block py-1 hover:text-[#77c2ef] transition-colors">
                  Women’s Health &amp; Fertility
                </Link>
              </li>
              <li>
                <Link href="/mens-health" className="inline-block py-1 hover:text-[#77c2ef] transition-colors">
                  Men’s Health &amp; Vitality
                </Link>
              </li>
              <li>
                <Link href="/blog" className="inline-block py-1 hover:text-[#77c2ef] transition-colors">
                  Medical Health Blog
                </Link>
              </li>
              <li>
                <Link href="/contact" className="inline-block py-1 hover:text-[#77c2ef] transition-colors">
                  Clinics &amp; Timings
                </Link>
              </li>
              <li>
                <a href="https://clinic.noorulqamar.com/login" className="inline-block py-1 hover:text-[#77c2ef] transition-colors">
                  Doctor Clinical Portal
                </a>
              </li>
            </ul>
          </div>

          {/* Column 2: MEDICAL SERVICES */}
          <div className="space-y-2.5">
            <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#bce4fb]">
              MEDICAL SERVICES
            </p>
            <ul className="space-y-0.5 text-xs sm:text-[13px] text-white/90">
              {TREATMENT_CATEGORIES.slice(0, 6).map((cat) => (
                <li key={cat.slug}>
                  <Link
                    href={`/treatments?category=${encodeURIComponent(cat.name)}`}
                    className="inline-block py-1 hover:text-[#77c2ef] transition-colors"
                  >
                    {cat.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: PATIENTS & VISITORS */}
          <div className="col-span-2 lg:col-span-1 space-y-2.5">
            <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#bce4fb]">
              PATIENTS &amp; VISITORS
            </p>
            <ul className="grid grid-cols-2 lg:grid-cols-1 gap-x-4 gap-y-0.5 text-xs sm:text-[13px] text-white/90">
              <li>
                <Link href="/treatments" className="inline-block py-1 hover:text-[#77c2ef] transition-colors">
                  All Conditions Directory (101)
                </Link>
              </li>
              <li>
                <Link href="/contact#book" className="inline-block py-1 hover:text-[#77c2ef] transition-colors">
                  Online &amp; Lahore Appointments
                </Link>
              </li>
              <li>
                <Link href="/privacy-policy" className="inline-block py-1 hover:text-[#77c2ef] transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms-of-service" className="inline-block py-1 hover:text-[#77c2ef] transition-colors">
                  Terms of Service
                </Link>
              </li>
              <li>
                <Link href="/terms" className="inline-block py-1 hover:text-[#77c2ef] transition-colors">
                  Terms &amp; Medical Disclaimer
                </Link>
              </li>
              <li>
                <Link href="/cancellation-refund" className="inline-block py-1 hover:text-[#77c2ef] transition-colors">
                  Cancellation &amp; Refund
                </Link>
              </li>
              <li>
                <a
                  href={`tel:${CLINIC_INFO.phone}`}
                  className="inline-block py-1 hover:text-[#77c2ef] transition-colors"
                >
                  Emergency &amp; Call Clinic
                </a>
              </li>
            </ul>
          </div>

          {/* Column 4: FOLLOW US + SUBSCRIBE / QUICK WHATSAPP */}
          <div className="col-span-2 lg:col-span-1 space-y-3.5">
            <div className="space-y-2">
              <h4 className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#bce4fb]">
                CONNECT WITH US
              </h4>
              <div className="flex items-center gap-2.5 text-white/80">
                <a
                  href={CLINIC_INFO.whatsappDefaultUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="WhatsApp Consultation"
                  className="w-8 h-8 rounded-full bg-[#153e66]/80 hover:bg-[#5bb7ed] text-white flex items-center justify-center transition-colors border border-white/25"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                </a>
                <a
                  href={`tel:${CLINIC_INFO.phone}`}
                  aria-label="Call Clinic"
                  className="w-8 h-8 rounded-full bg-[#153e66]/80 hover:bg-[#5bb7ed] text-white flex items-center justify-center transition-colors border border-white/25"
                >
                  <Phone className="w-3.5 h-3.5" />
                </a>
                <a
                  href={CLINIC_INFO.googleMapsDirectionsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Clinic Directions"
                  className="w-8 h-8 rounded-full bg-[#153e66]/80 hover:bg-[#5bb7ed] text-white flex items-center justify-center transition-colors border border-white/25"
                >
                  <MapPin className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>

            <div className="space-y-1.5">
              <h4 className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#bce4fb]">
                QUICK CONSULTATION ENQUIRY
              </h4>
              <p className="text-[11px] text-white/80 leading-snug">
                Enter your concern for a private WhatsApp consultation.
              </p>
              <form onSubmit={handleQuickEnquiry} className="flex items-stretch">
                <input
                  type="text"
                  value={quickPhoneOrConcern}
                  onChange={(e) => setQuickPhoneOrConcern(e.target.value)}
                  placeholder="Your concern or phone..."
                  aria-label="Enter concern or phone for WhatsApp consultation"
                  className="flex-1 min-w-0 h-9 px-3 bg-[#153e66]/80 text-white placeholder-white/65 text-xs border border-white/25 focus:border-[#5bb7ed] focus:outline-hidden"
                />
                <button
                  type="submit"
                  aria-label="Send WhatsApp enquiry"
                  className="w-9 h-9 bg-[#5bb7ed] hover:bg-[#0195e5] text-white flex items-center justify-center shrink-0 transition-colors"
                >
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </form>
            </div>
          </div>
        </div>

        {/* Bottom Copyright Divider */}
        <div className="mt-5 pt-3.5 border-t border-[#5f7182]/80 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-white/75">
          <p className="text-center sm:text-left">
            © {new Date().getFullYear()} {CLINIC_INFO.brandName} ({CLINIC_INFO.qualifications}) |{" "}
            {CLINIC_INFO.address} | All rights reserved.
          </p>
          <button
            type="button"
            onClick={scrollToTop}
            aria-label="Scroll back to top"
            className="relative z-10 cursor-pointer inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 bg-[#354452] hover:bg-[#5bb7ed] text-white text-[11px] font-bold uppercase tracking-wider rounded-[2px] border border-[#5bb7ed]/30 transition-colors"
          >
            <ArrowUp className="w-3.5 h-3.5" />
            <span>Top</span>
          </button>
        </div>
      </div>
    </footer>
  );
}
