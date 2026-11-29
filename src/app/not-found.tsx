import Link from "next/link";
import { Home, Stethoscope, Calendar, ArrowLeft } from "lucide-react";
import { SiteHeader } from "@/components/public/site-header";
import { SiteFooter } from "@/components/public/site-footer";
import { FloatingWhatsApp } from "@/components/public/floating-whatsapp";

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col bg-white text-[#444444]">
      <SiteHeader />

      <main id="main-content" className="flex-1 flex items-center justify-center px-4 py-14 sm:py-20 bg-[#f4f7f9]">
        <div className="max-w-xl w-full bg-white rounded-xl border border-[#e5e5e5] shadow-sm p-6 sm:p-10 text-center space-y-5">
          <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#ecf6ff] text-[#1565a8] text-xs font-bold uppercase tracking-wider border border-[#b9d9f6]">
            404 • Page Not Found
          </span>

          <h1 className="font-heading text-2xl sm:text-3xl font-bold text-[#1b4d7e]">
            We Could Not Find That Page
          </h1>

          <p className="text-sm text-[#595959] leading-relaxed">
            The page you requested may have moved or the link may be misspelled. Explore our 101
            evidence-informed treatment guides or schedule a private consultation with Dr. Noor ul Qamar.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              href="/"
              className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-[3px] bg-[#1565a8] hover:bg-[#1b4d7e] text-white text-xs font-bold uppercase tracking-wider transition-colors"
            >
              <Home className="w-4 h-4" />
              <span>Clinic Home</span>
            </Link>

            <Link
              href="/treatments"
              className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-[3px] bg-[#ecf6ff] hover:bg-[#d8ecff] text-[#1565a8] border border-[#b9d9f6] text-xs font-bold uppercase tracking-wider transition-colors"
            >
              <Stethoscope className="w-4 h-4" />
              <span>All Treatments</span>
            </Link>

            <Link
              href="/contact#book"
              className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-[3px] bg-[#4d5fcb] hover:bg-[#3c4ba5] text-white text-xs font-bold uppercase tracking-wider transition-colors"
            >
              <Calendar className="w-4 h-4" />
              <span>Book Consult</span>
            </Link>
          </div>

          <div className="pt-2">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1565a8] hover:underline"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Return to Dr. Noor ul Qamar Homeopathy Care</span>
            </Link>
          </div>
        </div>
      </main>

      <SiteFooter />
      <FloatingWhatsApp />
    </div>
  );
}
