import {
  Activity,
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  ExternalLink,
  HeartHandshake,
  Info,
  MessageCircle,
  Phone,
  ShieldCheck,
  Stethoscope,
} from "lucide-react";
import type { ConditionOverview } from "@/data/condition-overviews";
import {
  BOOK_CONSULTATION_CTA,
  HOMEOPATHIC_CONSULTATION_NOTE,
} from "@/data/condition-overviews";
import { CLINIC_INFO } from "@/data/clinic-info";

interface ConditionOverviewProps {
  conditionTitle: string;
  overview: ConditionOverview;
}

export function ConditionOverviewSections({
  conditionTitle,
  overview,
}: ConditionOverviewProps) {
  return (
    <div className="space-y-8" aria-label={`Condition Overview for ${conditionTitle}`}>
      {/* Overview Header Card: 1. What Is & 2. Common Causes and Risk Factors */}
      <div className="wellness-card p-6 sm:p-8 bg-white border border-sage-200/80 shadow-xs space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-sage-200/70">
          <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-forest-900 bg-sage-100/80 px-3.5 py-1.5 rounded-full border border-sage-200">
            <BookOpen className="w-3.5 h-3.5 text-forest-700" />
            <span>Condition Overview</span>
          </span>
          <span className="text-xs text-sage-600 font-medium">
            Last medically reviewed: {overview.lastReviewed}
          </span>
        </div>

        {/* 1. What Is [Condition Name]? */}
        <section className="space-y-2.5">
          <div className="flex items-center gap-2 text-forest-950">
            <Info className="w-5 h-5 text-gold-600 shrink-0" />
            <h2 className="font-heading text-xl sm:text-2xl font-normal">
              What Is {conditionTitle}?
            </h2>
          </div>
          <p className="text-sm sm:text-base text-sage-800 leading-relaxed">
            {overview.whatIs}
          </p>
        </section>

        {/* 2. Common Causes and Risk Factors */}
        <section className="space-y-3 pt-4 border-t border-sage-200/60">
          <div className="flex items-center gap-2 text-forest-950">
            <Activity className="w-5 h-5 text-gold-600 shrink-0" />
            <h2 className="font-heading text-xl sm:text-2xl font-normal">
              Common Causes and Risk Factors
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-sage-700 leading-relaxed">
            {overview.causesSummary}
          </p>
          <ul className="space-y-2 pt-1">
            {overview.causesAndRiskFactors.map((cause, idx) => (
              <li
                key={idx}
                className="flex items-start gap-2.5 text-xs sm:text-sm text-forest-950 leading-relaxed"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-forest-700 shrink-0 mt-2" />
                <span>{cause}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* 3. Common Signs and Symptoms */}
      <section className="wellness-card p-6 sm:p-8 bg-white border border-sage-200/80 shadow-xs space-y-4">
        <div className="flex items-center gap-2 text-forest-950">
          <ClipboardList className="w-5 h-5 text-gold-600 shrink-0" />
          <h2 className="font-heading text-xl sm:text-2xl font-normal">
            Common Signs and Symptoms
          </h2>
        </div>
        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {overview.signsAndSymptoms.map((symptom, idx) => (
            <li
              key={idx}
              className="p-3.5 rounded-xl bg-sage-50/70 border border-sage-200/70 text-xs sm:text-sm text-forest-950 flex items-start gap-2.5 leading-relaxed"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
              <span>{symptom}</span>
            </li>
          ))}
        </ul>
        <p className="text-xs text-sage-600 italic pt-1">
          Note: This list is provided for general patient education only and is not a
          self-diagnosis tool. Please consult a qualified physician for an accurate clinical
          diagnosis.
        </p>
      </section>

      {/* 4. When to Seek Urgent Medical Care */}
      <section className="rounded-2xl p-6 sm:p-8 bg-amber-50/85 border border-amber-200 text-amber-950 space-y-4 shadow-xs">
        <div className="flex items-center gap-2.5 text-amber-900">
          <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0" />
          <h2 className="font-heading text-xl sm:text-2xl font-normal">
            When to Seek Urgent Medical Care
          </h2>
        </div>
        <p className="text-xs sm:text-sm text-amber-900 leading-relaxed">
          Seek emergency medical attention or visit your nearest hospital emergency room
          immediately if you experience any of the following warning signs:
        </p>
        <ul className="space-y-2.5 text-xs sm:text-sm text-amber-950/90">
          {overview.urgentCareRedFlags.map((flag, idx) => (
            <li key={idx} className="flex items-start gap-2.5 leading-relaxed">
              <span className="text-amber-700 font-bold shrink-0 mt-0.5">⚠</span>
              <span>{flag}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* 5. How It Is Usually Assessed & 6. Treatment and Care Options */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <section className="wellness-card p-6 bg-white border border-sage-200/80 shadow-xs space-y-3">
          <div className="flex items-center gap-2 text-forest-950">
            <Stethoscope className="w-5 h-5 text-gold-600 shrink-0" />
            <h2 className="font-heading text-lg sm:text-xl font-normal">
              How It Is Usually Assessed
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-sage-800 leading-relaxed">
            {overview.howAssessed}
          </p>
        </section>

        <section className="wellness-card p-6 bg-white border border-sage-200/80 shadow-xs space-y-3">
          <div className="flex items-center gap-2 text-forest-950">
            <ShieldCheck className="w-5 h-5 text-gold-600 shrink-0" />
            <h2 className="font-heading text-lg sm:text-xl font-normal">
              Treatment and Care Options
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-sage-800 leading-relaxed">
            {overview.treatmentAndCareOptions}
          </p>
        </section>
      </div>

      {/* 7. Homeopathic Consultation & 8. Book a Consultation */}
      <div className="wellness-card p-6 sm:p-8 bg-gradient-to-br from-forest-50/70 via-white to-sage-50/60 border border-forest-200/70 shadow-xs space-y-6">
        <section className="space-y-2.5">
          <div className="flex items-center gap-2 text-forest-950">
            <HeartHandshake className="w-5 h-5 text-gold-600 shrink-0" />
            <h2 className="font-heading text-xl sm:text-2xl font-normal">
              Homeopathic Consultation
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-sage-800 leading-relaxed">
            {HOMEOPATHIC_CONSULTATION_NOTE}
          </p>
        </section>

        <section className="pt-4 border-t border-sage-200/70 space-y-4">
          <h2 className="font-heading text-xl sm:text-2xl font-normal text-forest-950">
            Book a Consultation
          </h2>
          <p className="text-xs sm:text-sm text-forest-900 font-medium leading-relaxed">
            {BOOK_CONSULTATION_CTA}
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <a
              href={`https://wa.me/${CLINIC_INFO.whatsapp}?text=Hello%20Dr.%20Noor%20ul%20Qamar%2C%20I%20would%20like%20to%20consult%20regarding%20${encodeURIComponent(conditionTitle)}.`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-forest-900 hover:bg-forest-800 text-white font-bold text-xs sm:text-sm shadow-xs transition-colors"
            >
              <MessageCircle className="w-4 h-4 text-emerald-400 fill-emerald-400" />
              <span>Message on WhatsApp</span>
            </a>
            <a
              href={`tel:${CLINIC_INFO.phoneFormatted.replace(/\s+/g, "")}`}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-white hover:bg-sage-50 text-forest-950 border border-forest-300 font-bold text-xs sm:text-sm transition-colors"
            >
              <Phone className="w-4 h-4 text-gold-600" />
              <span>Call {CLINIC_INFO.phone}</span>
            </a>
          </div>
        </section>
      </div>
    </div>
  );
}

export function MedicalReferencesSection({
  conditionTitle,
  overview,
}: ConditionOverviewProps) {
  return (
    <section
      className="wellness-card p-6 sm:p-8 bg-sage-50/60 border border-sage-200/80 space-y-4"
      aria-label={`Medical References for ${conditionTitle}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-sage-200/70">
        <h2 className="font-heading text-lg sm:text-xl font-normal text-forest-950">
          Medical References
        </h2>
        <span className="text-xs font-semibold text-forest-900">
          Last medically reviewed: {overview.lastReviewed}
        </span>
      </div>
      <p className="text-xs text-sage-700 leading-relaxed">
        The clinical overview for {conditionTitle} is grounded in authoritative, publicly
        accessible medical guidance from recognised health authorities:
      </p>
      <ul className="space-y-2.5">
        {overview.references.map((refItem, idx) => (
          <li key={idx}>
            <a
              href={refItem.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-forest-900 hover:text-gold-700 underline underline-offset-4 transition-colors min-h-[44px] py-1"
            >
              <ExternalLink className="w-3.5 h-3.5 shrink-0 text-gold-600" />
              <span>
                {refItem.source} — {refItem.title}
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
