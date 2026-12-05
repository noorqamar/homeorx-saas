"use client";

import { useState } from "react";
import Image from "next/image";
import {
  Calendar,
  Clock,
  Phone,
  MessageCircle,
  User,
  Activity,
  CheckCircle2,
  MapPin,
  ShieldCheck,
  Send,
} from "lucide-react";
import { CLINIC_INFO, CONSULTATION_SLOTS, getWhatsAppBookingUrl } from "@/data/clinic-info";

interface AppointmentFormProps {
  defaultConcern?: string;
  defaultType?: "Online Consultation" | "In-Clinic Visit (Lahore)";
  compact?: boolean;
  variant?: "card" | "hogash-blue";
}

export function AppointmentForm({
  defaultConcern = "",
  defaultType = "Online Consultation",
  compact = false,
  variant = "card",
}: AppointmentFormProps) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [concern, setConcern] = useState(defaultConcern);
  const [preferredTime, setPreferredTime] = useState<string>(CONSULTATION_SLOTS[0].value);
  const [consultationType, setConsultationType] = useState<string>(defaultType);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    // Persist genuine appointment request to the clinic database for dashboard review
    fetch("/api/appointments/request", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        phone,
        concern,
        preferredTime,
        consultationType,
      }),
      keepalive: true,
    }).catch(() => {});

    const url = getWhatsAppBookingUrl({
      name,
      phone,
      concern,
      preferredTime,
      consultationType,
    });

    setTimeout(() => {
      setIsSubmitting(false);
      setSubmitted(true);
      window.open(url, "_blank", "noopener,noreferrer");
    }, 300);
  };

  if (variant === "hogash-blue") {
    return (
      <div id="book" className="bg-[#5bb7ed] text-white p-8 sm:p-10 lg:p-12 flex flex-col justify-center h-full">
        <div className="flex flex-col items-center mb-5 space-y-2">
          <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-white shadow-sm bg-[#cbe3ff]">
            <Image
              src="/images/dr-noorul-qamar-studio.jpg"
              alt="Dr. Noor ul Qamar — Consultant Homeopath"
              width={96}
              height={106}
              className="w-full h-full object-cover object-[center_top]"
            />
          </div>
          <h3 className="font-heading text-xl sm:text-2xl font-normal uppercase tracking-wide text-center text-white">
            BOOK AN APPOINTMENT
          </h3>
        </div>

        {submitted ? (
          <div className="bg-white/15 border border-white/40 p-6 text-center space-y-3 rounded-[2px]">
            <CheckCircle2 className="w-8 h-8 text-white mx-auto" />
            <p className="text-sm font-bold">WhatsApp Enquiry Prepared!</p>
            <a
              href={getWhatsAppBookingUrl({ name, phone, concern, preferredTime, consultationType })}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-2.5 border-2 border-white text-white font-bold text-xs uppercase tracking-wider hover:bg-white hover:text-[#0195e5] transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Open WhatsApp</span>
            </a>
            <button
              type="button"
              onClick={() => setSubmitted(false)}
              className="block mx-auto text-xs underline text-white/90 hover:text-white pt-1"
            >
              Edit Details
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5 max-w-md mx-auto w-full">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <input
                type="text"
                required
                placeholder="Name*"
                aria-label="Full Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-transparent border-b border-white/70 focus:border-white text-white placeholder-white/85 py-2 text-sm focus:outline-hidden"
              />
              <input
                type="tel"
                required
                placeholder="Phone / WhatsApp*"
                aria-label="Phone Number"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full bg-transparent border-b border-white/70 focus:border-white text-white placeholder-white/85 py-2 text-sm focus:outline-hidden"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <select
                aria-label="Preferred Slot"
                value={preferredTime}
                onChange={(e) => setPreferredTime(e.target.value)}
                className="w-full bg-[#5bb7ed] border-b border-white/70 focus:border-white text-white py-2 text-sm focus:outline-hidden"
              >
                {CONSULTATION_SLOTS.map((slot) => (
                  <option key={slot.value} value={slot.value}>
                    {slot.label}
                  </option>
                ))}
              </select>
              <select
                aria-label="Consultation Mode"
                value={consultationType}
                onChange={(e) => setConsultationType(e.target.value)}
                className="w-full bg-[#5bb7ed] border-b border-white/70 focus:border-white text-white py-2 text-sm focus:outline-hidden"
              >
                <option value="Online Consultation">Online Consultation</option>
                <option value="In-Clinic Visit (Lahore)">In-Clinic (Lahore)</option>
              </select>
            </div>

            <input
              type="text"
              required
              placeholder="Health Concern / Symptoms*"
              aria-label="Health Concern"
              value={concern}
              onChange={(e) => setConcern(e.target.value)}
              className="w-full bg-transparent border-b border-white/70 focus:border-white text-white placeholder-white/85 py-2 text-sm focus:outline-hidden"
            />

            <div className="pt-3 text-center">
              <button
                type="submit"
                disabled={isSubmitting}
                className="min-h-[44px] px-7 py-2.5 border-2 border-white bg-transparent hover:bg-white hover:text-[#0195e5] text-white font-bold text-xs uppercase tracking-wider transition-colors"
              >
                MAKE AN APPOINTMENT
              </button>
            </div>
          </form>
        )}
      </div>
    );
  }

  return (
    <div
      id="book"
      className="border border-[#e5e5e5] rounded-[3px] overflow-hidden bg-white shadow-xs"
    >
      {/* Signature Hogash Sky-Blue Card Header */}
      <div className="bg-[#5bb7ed] text-white px-6 py-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4" />
          <h3 className="font-heading text-lg sm:text-xl font-bold text-white">
            Book Your Consultation
          </h3>
        </div>
        <span className="text-xs font-semibold text-white/95">
          Lahore &amp; Online Globally
        </span>
      </div>

      <div className={compact ? "p-5" : "p-5 sm:p-7"}>
        <div className="flex items-center gap-4 p-3.5 rounded-[3px] bg-[#f4f9fd] border border-[#dceefb] mb-5">
          <div className="w-16 sm:w-20 aspect-[926/1024] rounded-[3px] overflow-hidden border border-[#5bb7ed]/50 bg-[#cbe3ff] shrink-0">
            <Image
              src="/images/dr-noorul-qamar-studio.jpg"
              alt="Consultation with Dr. Noor ul Qamar (D.H.M.S, R.H.M.P)"
              width={160}
              height={177}
              className="w-full h-full object-cover object-[center_top]"
            />
          </div>
          <div className="space-y-0.5">
            <p className="text-xs sm:text-sm font-bold text-[#333333]">
              Direct Consultation with {CLINIC_INFO.doctorName}
            </p>
            <p className="text-[11px] sm:text-xs text-[#0195e5] font-semibold">
              {CLINIC_INFO.qualifications} • 10 Years Clinical Experience
            </p>
            <p className="text-xs text-[#666666] leading-snug pt-0.5">
              Share your symptoms below to send a private pre-filled WhatsApp enquiry.
            </p>
          </div>
        </div>

        {submitted ? (
          <div className="p-6 rounded-[2px] bg-[#eef8fe] border border-[#bce4fb] text-center space-y-3">
            <div className="w-11 h-11 rounded-full bg-[#5bb7ed] text-white flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <h4 className="font-heading text-lg font-bold text-[#333333]">
              WhatsApp Enquiry Prepared!
            </h4>
            <p className="text-xs sm:text-sm text-[#555555] max-w-md mx-auto">
              If WhatsApp did not open automatically, click below to send your enquiry to{" "}
              <strong>Dr. Noor ul Qamar&apos;s Clinic Desk</strong>.
            </p>
            <div className="pt-1">
              <a
                href={getWhatsAppBookingUrl({
                  name,
                  phone,
                  concern,
                  preferredTime,
                  consultationType,
                })}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[2px] bg-[#25D366] hover:bg-[#1fa855] text-white font-bold text-xs transition-colors"
              >
                <MessageCircle className="w-4 h-4 fill-current" />
                <span>Open WhatsApp Message</span>
              </a>
            </div>
            <button
              type="button"
              onClick={() => setSubmitted(false)}
              className="text-xs text-[#0195e5] hover:underline block mx-auto pt-1"
            >
              Edit enquiry details
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Mode Selector */}
            <div>
              <label className="block text-xs font-bold text-[#444444] uppercase tracking-wider mb-2">
                Select Consultation Mode
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setConsultationType("Online Consultation")}
                  className={`min-h-[44px] py-2.5 px-3 rounded-[2px] border text-xs font-bold transition-colors flex items-center justify-center gap-2 ${
                    consultationType === "Online Consultation"
                      ? "bg-[#4d5fcb] text-white border-[#4d5fcb]"
                      : "bg-[#f8f9fa] text-[#444444] border-[#e5e5e5] hover:border-[#5bb7ed]"
                  }`}
                >
                  <Activity className="w-4 h-4" />
                  <span>Online (Audio / Video)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setConsultationType("In-Clinic Visit (Lahore)")}
                  className={`min-h-[44px] py-2.5 px-3 rounded-[2px] border text-xs font-bold transition-colors flex items-center justify-center gap-2 ${
                    consultationType === "In-Clinic Visit (Lahore)"
                      ? "bg-[#4d5fcb] text-white border-[#4d5fcb]"
                      : "bg-[#f8f9fa] text-[#444444] border-[#e5e5e5] hover:border-[#5bb7ed]"
                  }`}
                >
                  <MapPin className="w-4 h-4" />
                  <span>In-Clinic (Lahore)</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="patient-name" className="block text-xs font-semibold text-[#444444] mb-1">
                  Full Name *
                </label>
                <div className="relative">
                  <input
                    id="patient-name"
                    type="text"
                    required
                    placeholder="e.g. Fatima Tariq / Ahmad Khan"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-[2px] border border-[#dcdcdc] text-sm focus:outline-hidden focus:border-[#0195e5] bg-white"
                  />
                  <User className="w-4 h-4 text-[#9e9e9e] absolute right-3 top-3 pointer-events-none" />
                </div>
              </div>

              <div>
                <label htmlFor="patient-phone" className="block text-xs font-semibold text-[#444444] mb-1">
                  Phone / WhatsApp Number *
                </label>
                <div className="relative">
                  <input
                    id="patient-phone"
                    type="tel"
                    required
                    placeholder="e.g. 0300 1234567"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-[2px] border border-[#dcdcdc] text-sm focus:outline-hidden focus:border-[#0195e5] bg-white"
                  />
                  <Phone className="w-4 h-4 text-[#9e9e9e] absolute right-3 top-3 pointer-events-none" />
                </div>
              </div>
            </div>

            <div>
              <label htmlFor="patient-time" className="block text-xs font-semibold text-[#444444] mb-1">
                Preferred Slot (6:00 PM – 10:00 PM PKT)
              </label>
              <div className="relative">
                <select
                  id="patient-time"
                  value={preferredTime}
                  onChange={(e) => setPreferredTime(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-[2px] border border-[#dcdcdc] text-sm focus:outline-hidden focus:border-[#0195e5] bg-white"
                >
                  {CONSULTATION_SLOTS.map((slot) => (
                    <option key={slot.value} value={slot.value}>
                      {slot.label}
                    </option>
                  ))}
                  <option value="Earliest Available">Earliest Available Slot</option>
                </select>
                <Clock className="w-4 h-4 text-[#9e9e9e] absolute right-3 top-3 pointer-events-none" />
              </div>
            </div>

            <div>
              <label htmlFor="patient-concern" className="block text-xs font-semibold text-[#444444] mb-1">
                Health Concern / Symptoms *
              </label>
              <textarea
                id="patient-concern"
                required
                rows={compact ? 2 : 3}
                placeholder="Briefly describe your symptoms, duration, and previous reports..."
                value={concern}
                onChange={(e) => setConcern(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-[2px] border border-[#dcdcdc] text-sm focus:outline-hidden focus:border-[#0195e5] bg-white"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full min-h-[46px] flex items-center justify-center gap-2 py-3 px-6 rounded-[2px] bg-[#4d5fcb] hover:bg-[#3c4ba5] text-white font-bold text-xs sm:text-sm uppercase tracking-wider transition-colors"
            >
              <Send className="w-4 h-4" />
              <span>Send Enquiry on WhatsApp</span>
            </button>
          </form>
        )}

        <div className="mt-6 pt-4 border-t border-[#eeeeee] flex flex-wrap items-center justify-between gap-4 text-xs text-[#666666]">
          <div className="flex items-center gap-4 flex-wrap">
            <a
              href={`tel:${CLINIC_INFO.phone}`}
              className="inline-flex items-center gap-1.5 font-bold text-[#0195e5] hover:text-[#4d5fcb]"
            >
              <Phone className="w-3.5 h-3.5" />
              <span>Call Clinic</span>
            </a>
            <span className="text-[#dcdcdc]">•</span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-[#0195e5]" />
              <span>Timings: {CLINIC_INFO.clinicTimings}</span>
            </span>
          </div>
          <div className="flex items-center gap-1 text-[11px] text-[#777777]">
            <ShieldCheck className="w-3.5 h-3.5 text-[#66cc99]" />
            <span>Private &amp; Confidential</span>
          </div>
        </div>
      </div>
    </div>
  );
}
