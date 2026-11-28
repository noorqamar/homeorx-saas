"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Phone, MapPin, MessageCircle, ArrowUp } from "lucide-react";
import { CLINIC_INFO, getWhatsAppBookingUrl } from "@/data/clinic-info";
import { TREATMENT_CATEGORIES } from "@/data/treatments";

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
  };

  return (
    <footer className="bg-[#4f6070] text-white relative">
      {/* Main 4-Column Hogash Slate Footer */}
      <div className="max-w-7xl mx-auto pt-14 pb-24 lg:pb-14 px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Column 1: WHO WE ARE */}
          <div className="space-y-4">
            <h4 className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#929aa3]">
              WHO WE ARE
            </h4>
            <ul className="space-y-2.5 text-sm text-white/90">
              <li>
                <Link href="/about" className="hover:text-[#77c2ef] transition-colors">
                  About {CLINIC_INFO.doctorName}
                </Link>
              </li>
              <li>
                <Link href="/womens-health" className="hover:text-[#77c2ef] transition-colors">
                  Women’s Health &amp; Fertility
                </Link>
              </li>
              <li>
                <Link href="/disease-kits" className="hover:text-[#77c2ef] transition-colors">
                  Specialty Disease Kits
                </Link>
              </li>
              <li>
                <Link href="/blog" className="hover:text-[#77c2ef] transition-colors">
                  Medical Health Blog
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-[#77c2ef] transition-colors">
                  Clinics &amp; Timings
                </Link>
              </li>
              <li>
                <Link href="/login" className="hover:text-[#77c2ef] transition-colors">
                  Doctor Clinical Portal
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 2: MEDICAL SERVICES */}
          <div className="space-y-4">
            <h4 className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#929aa3]">
              MEDICAL SERVICES
            </h4>
            <ul className="space-y-2.5 text-sm text-white/90">
              {TREATMENT_CATEGORIES.slice(0, 6).map((cat) => (
                <li key={cat.slug}>
                  <Link
                    href={`/treatments?category=${encodeURIComponent(cat.name)}`}
                    className="hover:text-[#77c2ef] transition-colors"
                  >
                    {cat.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: PATIENTS & VISITORS */}
          <div className="space-y-4">
            <h4 className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#929aa3]">
              PATIENTS &amp; VISITORS
            </h4>
            <ul className="space-y-2.5 text-sm text-white/90">
              <li>
                <Link href="/treatments" className="hover:text-[#77c2ef] transition-colors">
                  All Conditions Directory (66)
                </Link>
              </li>
              <li>
                <Link href="/contact#book" className="hover:text-[#77c2ef] transition-colors">
                  Online &amp; Lahore Appointments
                </Link>
              </li>
              <li>
                <Link href="/privacy-policy" className="hover:text-[#77c2ef] transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-[#77c2ef] transition-colors">
                  Terms &amp; Medical Disclaimer
                </Link>
              </li>
              <li>
                <Link href="/cancellation-refund" className="hover:text-[#77c2ef] transition-colors">
                  Cancellation &amp; Refund
                </Link>
              </li>
              <li>
                <a
                  href={`tel:${CLINIC_INFO.phone}`}
                  className="hover:text-[#77c2ef] transition-colors"
                >
                  Emergency &amp; Call: {CLINIC_INFO.phone}
                </a>
              </li>
            </ul>
          </div>

          {/* Column 4: FOLLOW US + SUBSCRIBE / QUICK WHATSAPP */}
          <div className="space-y-6">
            <div className="space-y-3">
              <h4 className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#929aa3]">
                CONNECT WITH US
              </h4>
              <div className="flex items-center gap-3 text-white/75">
                <a
                  href={CLINIC_INFO.whatsappDefaultUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="WhatsApp Consultation"
                  className="w-9 h-9 rounded-full bg-[#445361] hover:bg-[#5bb7ed] text-white flex items-center justify-center transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                </a>
                <a
                  href={`tel:${CLINIC_INFO.phone}`}
                  aria-label="Call Clinic"
                  className="w-9 h-9 rounded-full bg-[#445361] hover:bg-[#5bb7ed] text-white flex items-center justify-center transition-colors"
                >
                  <Phone className="w-4 h-4" />
                </a>
                <a
                  href={CLINIC_INFO.googleMapsDirectionsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Clinic Directions"
                  className="w-9 h-9 rounded-full bg-[#445361] hover:bg-[#5bb7ed] text-white flex items-center justify-center transition-colors"
                >
                  <MapPin className="w-4 h-4" />
                </a>
              </div>
            </div>

            <div className="space-y-2.5">
              <h4 className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#929aa3]">
                QUICK CONSULTATION ENQUIRY
              </h4>
              <p className="text-xs text-white/80 leading-relaxed">
                Enter your concern below to start a private consultation on WhatsApp (
                {CLINIC_INFO.phone}).
              </p>
              <form onSubmit={handleQuickEnquiry} className="flex items-stretch">
                <input
                  type="text"
                  value={quickPhoneOrConcern}
                  onChange={(e) => setQuickPhoneOrConcern(e.target.value)}
                  placeholder="Your concern or phone..."
                  aria-label="Enter concern or phone for WhatsApp consultation"
                  className="flex-1 min-w-0 h-10 px-3.5 bg-[#445361] text-white placeholder-[#929aa3] text-xs border border-transparent focus:border-[#5bb7ed] focus:outline-hidden"
                />
                <button
                  type="submit"
                  aria-label="Send WhatsApp enquiry"
                  className="w-10 h-10 bg-[#5bb7ed] hover:bg-[#0195e5] text-white flex items-center justify-center shrink-0 transition-colors"
                >
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            </div>
          </div>
        </div>

        {/* Bottom Copyright Divider */}
        <div className="mt-12 pt-7 border-t border-[#5f7182] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#929aa3]">
          <p className="text-center sm:text-left">
            © {new Date().getFullYear()} {CLINIC_INFO.brandName} ({CLINIC_INFO.qualifications}) |{" "}
            {CLINIC_INFO.address} | All rights reserved.
          </p>
          <button
            type="button"
            onClick={scrollToTop}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#445361] hover:bg-[#5bb7ed] text-white text-[11px] font-bold uppercase tracking-wider rounded-[2px] transition-colors"
          >
            <ArrowUp className="w-3.5 h-3.5" />
            <span>Top</span>
          </button>
        </div>
      </div>
    </footer>
  );
}
