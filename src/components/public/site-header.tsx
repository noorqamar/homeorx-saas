"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Phone,
  Clock,
  MessageCircle,
  Menu,
  X,
  ChevronDown,
  Search,
  MapPin,
  ArrowRight,
  Stethoscope,
} from "lucide-react";
import { CLINIC_INFO } from "@/data/clinic-info";
import { TREATMENT_CATEGORIES } from "@/data/treatments";

export function SiteHeader() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isTreatmentsOpen, setIsTreatmentsOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 40);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    setIsMobileMenuOpen(false);
    setIsTreatmentsOpen(false);
  }, [pathname]);

  const navLinks = [
    { name: "Home", href: "/" },
    { name: "About", href: "/about" },
    { name: "Women’s Health", href: "/womens-health" },
    { name: "Men’s Health", href: "/mens-health" },
    { name: "Treatments", href: "/treatments", isDropdown: true },
    { name: "Disease Kits", href: "/disease-kits" },
    { name: "Blog", href: "/blog" },
    { name: "Contact", href: "/contact" },
  ];

  return (
    <header className="w-full z-40 relative">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      {/* 1. TOP SKY-BLUE UTILITY BAR — Strictly Single-Line Across All Viewports */}
      <div className="bg-[#5bb7ed] text-white text-[11px] sm:text-xs py-1.5 px-3 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto flex flex-nowrap items-center justify-between gap-2">
          {/* Left: Location & Doctor Portal */}
          <div className="flex items-center gap-3 sm:gap-4 min-w-0">
            <span className="inline-flex items-center gap-1 text-white/95 font-medium min-w-0">
              <MapPin className="w-3.5 h-3.5 shrink-0" />
              <span className="sm:hidden truncate">LDA Ave 1, Lahore</span>
              <span className="hidden sm:inline truncate">LDA Avenue 1, Lahore &amp; Worldwide Online</span>
            </span>
            <Link
              href="/login"
              className="hidden md:inline-block text-white/90 hover:text-white underline underline-offset-2 font-medium transition-colors shrink-0"
            >
              Doctor Portal
            </Link>
          </div>

          {/* Right: Book Appointment CTA */}
          <div className="flex items-center gap-3 shrink-0 ml-auto">
            <span className="hidden md:inline text-white/95 font-medium">
              Make an Appointment Now!
            </span>
            <Link
              href="/contact#book"
              className="inline-flex items-center justify-center px-2.5 sm:px-3 py-0.5 border border-white/80 rounded-[3px] text-white font-bold text-[11px] hover:bg-white hover:text-[#0195e5] transition-colors whitespace-nowrap"
            >
              <span className="sm:hidden">Book Now</span>
              <span className="hidden sm:inline">Book an Appointment</span>
            </Link>
          </div>
        </div>
      </div>

      {/* 2. BRAND WORDMARK BAR (+ Compact Inline Mobile Actions so Mobile Header Stays 2 Rows) */}
      <div
        className={`bg-white border-b border-[#e4e4e4] py-2 lg:py-2.5 px-3 sm:px-6 lg:px-8 ${
          isScrolled ? "fixed top-0 left-0 right-0 z-50 shadow-md lg:static lg:shadow-none" : "relative"
        }`}
      >
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-2.5">
          {/* Two-Tone Logo with Coral Heart-Pulse Icon */}
          <Link
            href="/"
            className="flex items-center gap-2 sm:gap-2.5 group focus:outline-hidden rounded-sm min-w-0"
          >
            <div className="w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center text-[#ff6666] shrink-0">
              <svg
                viewBox="0 0 36 32"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-7 h-7 sm:w-8 sm:h-8"
                aria-hidden="true"
              >
                <path d="M18 29s-12-7.8-14.5-15.4C1.6 7.8 5.6 2.5 11.2 2.5c3.2 0 5.5 1.8 6.8 4 1.3-2.2 3.6-4 6.8-4 5.6 0 9.6 5.3 7.7 11.1C30 21.2 18 29 18 29z" />
                <path d="M7 15h5l2.5-5 3.5 9 2.5-4H29" />
              </svg>
            </div>
            <div className="flex flex-col min-w-0">
              <span className="font-heading text-base sm:text-xl font-bold tracking-tight leading-none whitespace-nowrap">
                <span className="text-[#5bb7ed]">Dr. Noor</span>{" "}
                <span className="text-[#777777]">ul Qamar</span>
              </span>
              <span className="text-[10px] sm:text-[11px] font-medium text-[#595959] tracking-wide mt-0.5 truncate">
                Homeopathy Care • D.H.M.S, R.H.M.P
              </span>
            </div>
          </Link>

          {/* Inline Mobile Actions (Eliminates Extra Clinic Menu Bar Height on Mobile) */}
          <div className="flex items-center gap-1.5 lg:hidden shrink-0">
            <a
              href={CLINIC_INFO.whatsappDefaultUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="WhatsApp Dr. Noor ul Qamar"
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-[3px] border border-[#e5e5e5] text-[#25D366] hover:bg-[#f6f6f6]"
            >
              <MessageCircle className="w-5 h-5" />
            </a>
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-[3px] border border-[#e5e5e5] text-[#444444] hover:bg-[#f6f6f6]"
              aria-label="Toggle navigation menu"
            >
              {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>

          {/* Desktop/Tablet Contact & Opening Hours Info Blocks */}
          <div className="hidden lg:flex items-center gap-6">
            <a
              href={`tel:${CLINIC_INFO.phone}`}
              className="flex items-center gap-2.5 group"
            >
              <div className="w-8 h-8 rounded-full border border-[#5bb7ed]/50 text-[#0195e5] flex items-center justify-center shrink-0 group-hover:bg-[#5bb7ed] group-hover:text-white transition-colors">
                <Phone className="w-3.5 h-3.5" />
              </div>
              <div className="text-xs leading-tight">
                <span className="block font-bold text-[#444444]">Call Today:</span>
                <span className="block text-[#777777] font-medium">
                  Tap to call or WhatsApp
                </span>
              </div>
            </a>

            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full border border-[#5bb7ed]/50 text-[#0195e5] flex items-center justify-center shrink-0">
                <Clock className="w-3.5 h-3.5" />
              </div>
              <div className="text-xs leading-tight">
                <span className="block font-bold text-[#444444]">Opening Hours:</span>
                <span className="block text-[#777777] font-medium">
                  Mon–Sat: {CLINIC_INFO.clinicTimings}; Online Globally
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Mobile Drawer */}
        {isMobileMenuOpen && (
          <div className="lg:hidden border-t border-[#e5e5e5] bg-white mt-2 pt-2 pb-4 space-y-3">
            <div className="space-y-0.5">
              {navLinks.map((link) => (
                <Link
                  key={link.name}
                  href={link.href}
                  className={`min-h-[44px] flex items-center px-3 py-2 text-sm font-semibold border-b border-[#f3f3f3] ${
                    pathname === link.href ||
                    (link.isDropdown && pathname.startsWith("/treatments"))
                      ? "text-[#0195e5] bg-[#eef8fe]"
                      : "text-[#444444] hover:text-[#0195e5]"
                  }`}
                >
                  {link.name}
                </Link>
              ))}
            </div>

            <div className="pt-1 grid grid-cols-2 gap-2">
              <Link
                href="/contact#book"
                className="min-h-[44px] flex items-center justify-center py-2 px-3 bg-[#4d5fcb] hover:bg-[#3c4ba5] text-white text-xs font-bold uppercase tracking-wider rounded-[2px]"
              >
                Book Appointment
              </Link>
              <Link
                href="/login"
                className="min-h-[44px] flex items-center justify-center py-2 px-3 bg-[#f6f6f6] text-[#444444] border border-[#e5e5e5] text-xs font-semibold rounded-[2px]"
              >
                Doctor Portal
              </Link>
            </div>
          </div>
        )}
      </div>

      {/* 3. STICKY NAVIGATION MENU BAR (Desktop Only) */}
      <nav
        aria-label="Main Navigation"
        className={`hidden lg:block w-full bg-white border-b border-[#e5e5e5] transition-shadow duration-200 ${
          isScrolled ? "fixed top-0 left-0 right-0 z-50 shadow-md" : "relative"
        }`}
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-11 flex items-center justify-between gap-3">
          {/* Desktop Navigation Links */}
          <div className="flex items-center gap-3.5 xl:gap-5">
            {navLinks.map((link) => {
              if (link.isDropdown) {
                const isTreatActive = pathname.startsWith("/treatments");
                return (
                  <div
                    key={link.name}
                    className="relative"
                    onMouseEnter={() => setIsTreatmentsOpen(true)}
                    onMouseLeave={() => setIsTreatmentsOpen(false)}
                  >
                    <Link
                      href={link.href}
                      className={`inline-flex items-center gap-1 py-2.5 text-[13px] xl:text-sm font-medium transition-colors whitespace-nowrap ${
                        isTreatActive
                          ? "text-[#0195e5] font-semibold"
                          : "text-[#444444] hover:text-[#0195e5]"
                      }`}
                    >
                      <span>{link.name}</span>
                      <ChevronDown
                        className={`w-3.5 h-3.5 transition-transform duration-200 ${
                          isTreatmentsOpen ? "rotate-180 text-[#0195e5]" : "text-[#888888]"
                        }`}
                      />
                    </Link>

                    {isTreatmentsOpen && (
                      <div className="absolute top-full left-0 w-80 pt-0 z-50">
                        <div className="bg-white border border-[#e5e5e5] border-t-2 border-t-[#5bb7ed] shadow-lg p-3">
                          <div className="px-3 py-2 border-b border-[#eeeeee] mb-2">
                            <span className="text-[11px] font-bold text-[#444444] uppercase tracking-wider">
                              Medical Categories (101 Conditions)
                            </span>
                          </div>
                          <div className="space-y-0.5">
                            {TREATMENT_CATEGORIES.map((cat) => (
                              <Link
                                key={cat.slug}
                                href={`/treatments?category=${encodeURIComponent(cat.name)}`}
                                className="flex items-center justify-between px-3 py-2 text-xs font-medium text-[#555555] hover:bg-[#eef8fe] hover:text-[#0195e5] transition-colors"
                              >
                                <span>{cat.name}</span>
                                <ArrowRight className="w-3.5 h-3.5 text-[#9e9e9e]" />
                              </Link>
                            ))}
                          </div>
                          <div className="mt-2 pt-2 border-t border-[#eeeeee]">
                            <Link
                              href="/treatments"
                              className="flex items-center justify-center gap-1.5 w-full py-2 px-3 bg-[#4d5fcb] hover:bg-[#3c4ba5] text-white text-xs font-bold rounded-[2px] transition-colors"
                            >
                              <span>View All 101 Conditions</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </Link>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              }

              const isActive = pathname === link.href;
              return (
                <Link
                  key={link.name}
                  href={link.href}
                  className={`py-2.5 text-[13px] xl:text-sm font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? "text-[#0195e5] font-semibold"
                      : "text-[#444444] hover:text-[#0195e5]"
                  }`}
                >
                  {link.name}
                </Link>
              );
            })}
          </div>

          {/* Right Quick Utilities (Desktop) */}
          <div className="flex items-center gap-2.5 xl:gap-4 ml-auto shrink-0">
            <a
              href={CLINIC_INFO.whatsappDefaultUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-2.5 xl:px-3 py-1.5 rounded-[2px] border border-[#25D366]/40 text-[#128C7E] hover:bg-[#25D366] hover:text-white text-xs font-bold transition-colors whitespace-nowrap"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>WhatsApp</span>
            </a>

            <Link
              href="/treatments"
              aria-label="Search treatments directory"
              className="p-1.5 xl:p-2 text-[#444444] hover:text-[#0195e5] transition-colors"
            >
              <Search className="w-4 h-4" />
            </Link>

            <Link
              href="/contact#book"
              className="inline-flex items-center gap-1.5 px-3 xl:px-4 py-1.5 xl:py-2 rounded-[2px] bg-[#4d5fcb] hover:bg-[#3c4ba5] text-white text-xs font-bold uppercase tracking-wider transition-colors whitespace-nowrap"
            >
              <Stethoscope className="w-3.5 h-3.5" />
              <span>Book Consultation</span>
            </Link>
          </div>
        </div>
      </nav>
    </header>
  );
}
