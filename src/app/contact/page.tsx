import Image from "next/image";
import Link from "next/link";
import {
  MapPin,
  Phone,
  MessageCircle,
  Clock,
  Calendar,
  ExternalLink,
  Navigation,
  ShieldCheck,
  CheckCircle2,
  Award,
} from "lucide-react";
import { CLINIC_INFO } from "@/data/clinic-info";
import { SiteHeader } from "@/components/public/site-header";
import { SiteFooter } from "@/components/public/site-footer";
import { FloatingWhatsApp } from "@/components/public/floating-whatsapp";
import { AppointmentForm } from "@/components/public/appointment-form";
import { SchemaMarkup } from "@/components/public/schema-markup";

export const metadata = {
  title: "Contact & Clinic Location Lahore | Doctor Dr. Noor ul Qamar Homeopathy Care",
  description:
    "Visit Doctor Dr. Noor ul Qamar at Noor Street, LDA Avenue 1, Lahore, Pakistan, or book an online WhatsApp consultation. Clinic timings: 6:00 PM – 10:00 PM.",
  keywords: [
    "Homeopathy Clinic LDA Avenue Lahore",
    "Doctor in Lahore Contact",
    "Dr. Noor ul Qamar Contact Number",
    "Homeopathy Doctor Lahore Phone Number",
    "LDA Avenue 1 Homeopathic Clinic",
  ],
  alternates: {
    canonical: "/contact",
  },
};

export default function ContactPage() {
  return (
    <div className="min-h-screen flex flex-col bg-white text-[#444444]">
      <SchemaMarkup
        type="clinic"
        breadcrumbs={[
          { name: "Home", url: "/" },
          { name: "Contact & Location", url: "/contact" },
        ]}
      />
      <SiteHeader />

      <main className="flex-1">
        {/* ================= HERO BANNER ================= */}
        <section className="bg-[#f4f7f9] border-b border-[#e5e5e5] py-2.5 sm:py-3 px-3 sm:px-6 lg:px-8">
          <div className="max-w-6xl mx-auto rounded-lg bg-gradient-to-r from-[#1b4d7e] via-[#1565a8] to-[#0294de] border-b-4 border-[#5bb7ed] text-white py-3.5 px-4 sm:py-4 sm:px-7 shadow-md lg:min-h-[150px] flex flex-col justify-center">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 sm:gap-5">
              <div className="space-y-1.5 flex-1 min-w-0 text-center lg:text-left">
                <span className="text-[10px] sm:text-[11px] font-bold text-[#bce4fb] tracking-wider uppercase bg-white/10 px-2.5 sm:px-3 py-0.5 sm:py-1 rounded-full border border-white/20 inline-block">
                  Clinic Location & Appointments
                </span>
                <h1 className="font-heading text-lg sm:text-xl lg:text-[24px] font-bold tracking-tight leading-tight lg:whitespace-nowrap">
                  Contact & Visit Dr. Noor ul Qamar
                </h1>
                <p className="text-xs sm:text-sm text-white/90 leading-snug line-clamp-2 lg:line-clamp-1">
                  Visit our clinic on Noor Street, LDA Avenue 1, Lahore, or connect online worldwide via WhatsApp audio/video.
                </p>
              </div>

              <div className="grid grid-cols-2 sm:flex sm:flex-row lg:flex-col items-stretch justify-center gap-2 shrink-0">
                <Link
                  href="#book"
                  className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-5 py-2 rounded-[2px] bg-[#5bb7ed] hover:bg-[#0195e5] text-white font-bold text-[11px] sm:text-xs uppercase tracking-wider shadow-sm transition-all whitespace-nowrap"
                >
                  <Calendar className="w-3.5 h-3.5 shrink-0" />
                  <span>Book Consult</span>
                </Link>
                <a
                  href={CLINIC_INFO.whatsappDefaultUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-5 py-2 rounded-[2px] bg-[#153e66]/80 hover:bg-[#102f4f] text-white font-bold text-[11px] sm:text-xs uppercase tracking-wider border border-white/25 transition-all whitespace-nowrap"
                >
                  <MessageCircle className="w-3.5 h-3.5 text-emerald-400 fill-emerald-400 shrink-0" />
                  <span>WhatsApp Chat</span>
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* ================= CONTACT CARDS ROW ================= */}
        <section className="py-5 sm:py-8 px-3 sm:px-6 lg:px-8 max-w-6xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
            {/* Phone Card */}
            <div className="wellness-card p-6 bg-white border border-sage-200/80 shadow-xs flex flex-col justify-between">
              <div className="space-y-3">
                <div className="w-12 h-12 rounded-[3px] bg-forest-50 text-forest-900 flex items-center justify-center border border-forest-200/60">
                  <Phone className="w-6 h-6 text-gold-600" />
                </div>
                <h3 className="font-sans text-lg font-semibold text-forest-950">Direct Phone Call</h3>
                <p className="text-xs text-sage-600 leading-relaxed">
                  Call our clinic desk directly during practice hours for appointment enquiries and
                  general information.
                </p>
                <p className="text-base font-bold text-forest-950">Tap below to call directly</p>
              </div>

              <div className="pt-4 mt-2 border-t border-sage-100">
                <a
                  href={`tel:${CLINIC_INFO.phone}`}
                  className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-[2px] bg-[#4d5fcb] hover:bg-[#3c4ba5] text-white text-xs font-bold transition-colors shadow-2xs"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>Call Clinic</span>
                </a>
              </div>
            </div>

            {/* WhatsApp Card */}
            <div className="wellness-card p-6 bg-white border border-sage-200/80 shadow-xs flex flex-col justify-between">
              <div className="space-y-3">
                <div className="w-12 h-12 rounded-[3px] bg-emerald-50 text-emerald-700 flex items-center justify-center border border-emerald-200">
                  <MessageCircle className="w-6 h-6 fill-current" />
                </div>
                <h3 className="font-sans text-lg font-semibold text-forest-950">WhatsApp Consultation</h3>
                <p className="text-xs text-sage-600 leading-relaxed">
                  Fastest way to book an appointment, share medical reports, or enquire about
                  individualised homeopathic treatment.
                </p>
                <p className="text-base font-bold text-forest-950">Tap below to message directly</p>
              </div>

              <div className="pt-4 mt-2 border-t border-sage-100">
                <a
                  href={CLINIC_INFO.whatsappDefaultUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-[2px] bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors shadow-2xs"
                >
                  <MessageCircle className="w-3.5 h-3.5 fill-current" />
                  <span>Message on WhatsApp</span>
                </a>
              </div>
            </div>

            {/* Clinic Timings & Location Card */}
            <div className="wellness-card p-6 bg-white border border-sage-200/80 shadow-xs flex flex-col justify-between">
              <div className="space-y-3">
                <div className="w-12 h-12 rounded-[3px] bg-forest-50 text-forest-900 flex items-center justify-center border border-forest-200/60">
                  <Clock className="w-6 h-6 text-gold-600" />
                </div>
                <h3 className="font-sans text-lg font-semibold text-forest-950">Clinic Timings</h3>
                <p className="text-xs text-sage-600 leading-relaxed">
                  Monday to Saturday: <strong>{CLINIC_INFO.clinicTimings}</strong> (PKT).
                  Sunday: Closed for routine clinic visits.
                </p>
                <p className="text-xs text-sage-800 font-medium">
                  {CLINIC_INFO.address}
                </p>
              </div>

              <div className="pt-4 mt-2 border-t border-sage-100">
                <a
                  href={CLINIC_INFO.googleMapsDirectionsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-[2px] bg-sage-100 hover:bg-sage-200 text-forest-900 text-xs font-bold transition-colors"
                >
                  <Navigation className="w-3.5 h-3.5 text-forest-800" />
                  <span>Get Driving Directions</span>
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* ================= GOOGLE MAP & LOCATION EMBED ================= */}
        <section className="py-4 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto">
          <div className="wellness-card overflow-hidden bg-white border border-sage-200/80 shadow-md">
            <div className="p-6 sm:p-8 border-b border-sage-100 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div>
                <span className="text-xs font-bold text-forest-800 uppercase tracking-wider block">
                  Find Us in Lahore
                </span>
                <h2 className="font-heading text-2xl font-bold text-forest-950">
                  Clinic Map & Directions
                </h2>
                <p className="text-xs sm:text-sm text-sage-700 mt-0.5">
                  Located conveniently on Noor Street, LDA Avenue 1, Lahore, Pakistan.
                </p>
              </div>

              <a
                href={CLINIC_INFO.googleMapsDirectionsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[2px] bg-[#4d5fcb] hover:bg-[#3c4ba5] text-white font-bold text-xs shadow-xs transition-all"
              >
                <ExternalLink className="w-3.5 h-3.5 text-[#77c2ef]" />
                <span>Find Us on Google Maps</span>
              </a>
            </div>

            {/* Embedded Responsive Map */}
            <div className="relative w-full h-80 sm:h-96 bg-sage-100">
              <iframe
                title="Dr. Noor ul Qamar Homeopathy Care Location Map"
                src={CLINIC_INFO.googleMapsEmbedUrl}
                width="100%"
                height="100%"
                style={{ border: 0 }}
                allowFullScreen={false}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="w-full h-full"
              />
            </div>

            <div className="p-4 sm:p-6 bg-white border-t border-sage-100 flex flex-wrap items-center justify-between gap-4 text-xs text-sage-700">
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-forest-800 shrink-0" />
                <span>
                  <strong>Full Address:</strong> {CLINIC_INFO.address}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-forest-800 shrink-0" />
                <span>
                  <strong>Timings:</strong> 6:00 PM – 10:00 PM (Mon – Sat)
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* ================= APPOINTMENT FORM SECTION ================= */}
        <section id="book" className="py-8 sm:py-10 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto space-y-6">
          {/* Compact Doctor Consultation Trust Card */}
          <div className="bg-white rounded-3xl p-5 sm:p-6 border border-sage-200 shadow-md flex flex-col sm:flex-row items-center gap-5 sm:gap-6">
            <div className="relative w-28 sm:w-36 aspect-[926/1024] rounded-[3px] overflow-hidden bg-[#eef8fe] border border-[#5bb7ed]/40 shrink-0 shadow-xs">
              <Image
                src="/images/dr-noorul-qamar-studio.jpg"
                alt="Dr. Noor ul Qamar, D.H.M.S, R.H.M.P — Homeopathy Doctor in Lahore"
                width={240}
                height={265}
                className="w-full h-full object-cover object-[center_top]"
              />
            </div>
            <div className="flex-1 text-center sm:text-left space-y-1.5">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-forest-50 border border-forest-200 text-forest-800 text-[11px] font-bold uppercase tracking-wider">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                <span>Direct Clinician Consultation</span>
              </div>
              <h2 className="font-heading text-xl sm:text-2xl font-bold text-forest-950">
                Consult Dr. Noor ul Qamar Directly
              </h2>
              <p className="font-sans text-xs sm:text-sm text-forest-800 font-semibold">
                D.H.M.S, R.H.M.P • 10 Years of Clinical Experience
              </p>
              <p className="font-sans text-xs text-sage-600 leading-relaxed">
                Your appointment enquiry is reviewed personally by Dr. Noor ul Qamar. We ensure strict confidentiality, dedicated clinical attention, and prompt confirmation.
              </p>
            </div>
            <div className="shrink-0 flex flex-col items-center sm:items-end gap-1.5 text-xs text-forest-900 font-semibold">
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[2px] bg-[#4f6070] text-white shadow-2xs font-sans text-xs">
                <Award className="w-3.5 h-3.5 text-[#77c2ef]" />
                <span>10 Years Experience</span>
              </div>
              <span className="text-[11px] text-sage-600">LDA Avenue 1 & Online</span>
            </div>
          </div>

          <AppointmentForm />
        </section>
      </main>

      <SiteFooter />
      <FloatingWhatsApp />
    </div>
  );
}
