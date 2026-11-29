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
  Sparkles,
  Stethoscope,
  Utensils,
} from "lucide-react";
import type { ConditionOverview } from "@/data/condition-overviews";
import type { ConditionRemedyGuide } from "@/data/condition-remedy-guides";
import {
  BOOK_CONSULTATION_CTA,
  HOMEOPATHIC_CONSULTATION_NOTE,
} from "@/data/condition-overviews";
import { CLINIC_INFO } from "@/data/clinic-info";

interface ConditionOverviewProps {
  conditionTitle: string;
  overview: ConditionOverview;
  remedyGuide?: ConditionRemedyGuide;
}

export function ConditionOverviewSections({
  conditionTitle,
  overview,
  remedyGuide,
}: ConditionOverviewProps) {
  return (
    <div className="space-y-6" aria-label={`Condition Overview for ${conditionTitle}`}>
      {/* Overview Header Card: 1. What Is & 2. Common Causes and Risk Factors */}
      <div className="border border-[#e5e5e5] rounded-[3px] bg-white p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#eeeeee]">
          <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0195e5] bg-[#eef8fe] px-3 py-1 rounded-[2px] border border-[#bce4fb]">
            <BookOpen className="w-3.5 h-3.5" />
            <span>Condition Overview</span>
          </span>
          <span className="text-xs text-[#777777] font-medium">
            Last medically reviewed: {overview.lastReviewed}
          </span>
        </div>

        {/* 1. What Is [Condition Name]? */}
        <section className="space-y-2.5">
          <div className="flex items-center gap-2 text-[#333333]">
            <Info className="w-5 h-5 text-[#0195e5] shrink-0" />
            <h2 className="font-heading text-xl sm:text-2xl font-bold">
              What Is {conditionTitle}?
            </h2>
          </div>
          <p className="text-sm sm:text-base text-[#555555] leading-relaxed">
            {overview.whatIs}
          </p>
        </section>

        {/* 2. Common Causes and Risk Factors */}
        <section className="space-y-3 pt-4 border-t border-[#eeeeee]">
          <div className="flex items-center gap-2 text-[#333333]">
            <Activity className="w-5 h-5 text-[#0195e5] shrink-0" />
            <h2 className="font-heading text-xl sm:text-2xl font-bold">
              Common Causes and Risk Factors
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-[#666666] leading-relaxed">
            {overview.causesSummary}
          </p>
          <ul className="space-y-2 pt-1">
            {overview.causesAndRiskFactors.map((cause, idx) => (
              <li
                key={idx}
                className="flex items-start gap-2.5 text-xs sm:text-sm text-[#444444] leading-relaxed"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-[#0195e5] shrink-0 mt-2" />
                <span>{cause}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* 3. Common Signs and Symptoms */}
      <section className="border border-[#e5e5e5] rounded-[3px] bg-white p-6 sm:p-8 space-y-4">
        <div className="flex items-center gap-2 text-[#333333]">
          <ClipboardList className="w-5 h-5 text-[#0195e5] shrink-0" />
          <h2 className="font-heading text-xl sm:text-2xl font-bold">
            Common Signs and Symptoms
          </h2>
        </div>
        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {overview.signsAndSymptoms.map((symptom, idx) => (
            <li
              key={idx}
              className="p-3.5 rounded-[2px] bg-[#f8f9fa] border border-[#e5e5e5] text-xs sm:text-sm text-[#444444] flex items-start gap-2.5 leading-relaxed"
            >
              <CheckCircle2 className="w-4 h-4 text-[#0195e5] shrink-0 mt-0.5" />
              <span>{symptom}</span>
            </li>
          ))}
        </ul>
        <p className="text-xs text-[#777777] italic pt-1">
          Note: This list is provided for general patient education only and is not a
          self-diagnosis tool. Please consult a qualified physician for an accurate clinical
          diagnosis.
        </p>
      </section>

      {/* 4. When to Seek Urgent Medical Care */}
      <section className="rounded-[3px] p-6 sm:p-8 bg-amber-50/90 border border-amber-300 text-amber-950 space-y-4">
        <div className="flex items-center gap-2.5 text-amber-900">
          <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0" />
          <h2 className="font-heading text-xl sm:text-2xl font-bold">
            When to Seek Urgent Medical Care
          </h2>
        </div>
        <p className="text-xs sm:text-sm text-amber-900 leading-relaxed">
          Seek emergency medical attention or visit your nearest hospital emergency room
          immediately if you experience any of the following warning signs:
        </p>
        <ul className="space-y-2.5 text-xs sm:text-sm text-amber-950">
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
        <section className="border border-[#e5e5e5] rounded-[3px] p-6 bg-white space-y-3">
          <div className="flex items-center gap-2 text-[#333333] pb-2 border-b border-[#eeeeee]">
            <Stethoscope className="w-5 h-5 text-[#0195e5] shrink-0" />
            <h2 className="font-heading text-lg sm:text-xl font-bold">
              How It Is Usually Assessed
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-[#555555] leading-relaxed">
            {overview.howAssessed}
          </p>
        </section>

        <section className="border border-[#e5e5e5] rounded-[3px] p-6 bg-white space-y-3">
          <div className="flex items-center gap-2 text-[#333333] pb-2 border-b border-[#eeeeee]">
            <ShieldCheck className="w-5 h-5 text-[#0195e5] shrink-0" />
            <h2 className="font-heading text-lg sm:text-xl font-bold">
              Treatment and Care Options
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-[#555555] leading-relaxed">
            {overview.treatmentAndCareOptions}
          </p>
        </section>
      </div>

      {/* 7. Key Homeopathic Remedies, Individualised Treatment, Lifestyle & Diet, Conclusion */}
      {remedyGuide && (
        <div className="space-y-6">
          {/* Key Homeopathic Remedies */}
          <section className="border border-[#e5e5e5] rounded-[3px] bg-white p-6 sm:p-8 space-y-4">
            <div className="flex items-center gap-2 text-[#333333] pb-2 border-b border-[#eeeeee]">
              <Sparkles className="w-5 h-5 text-[#0195e5] shrink-0" />
              <h2 className="font-heading text-xl sm:text-2xl font-bold">
                Key Homeopathic Remedies for {conditionTitle}
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-[#595959] leading-relaxed">
              During a constitutional evaluation, Dr. Noor ul Qamar (D.H.M.S, R.H.M.P) matches the patient&apos;s totality of symptoms against classical homeopathic materia medica. Remedies commonly considered include:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {remedyGuide.keyRemedies.map((rem, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-[3px] bg-[#f8fbfe] border border-[#dceefb] space-y-1.5"
                >
                  <h3 className="font-heading text-sm sm:text-base font-bold text-[#1565a8]">
                    {rem.name}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#444444] leading-relaxed">
                    {rem.indication}
                  </p>
                </div>
              ))}
            </div>
            <p className="text-xs text-[#595959] italic">
              Note: Remedy selection, potency, and repetition are strictly individualised by Dr. Noor ul Qamar after case evaluation — avoid self-prescribing.
            </p>
          </section>

          {/* Individualised Constitutional Treatment & Lifestyle/Diet */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <section className="border border-[#e5e5e5] rounded-[3px] p-6 bg-white space-y-3">
              <div className="flex items-center gap-2 text-[#333333] pb-2 border-b border-[#eeeeee]">
                <HeartHandshake className="w-5 h-5 text-[#0195e5] shrink-0" />
                <h2 className="font-heading text-lg sm:text-xl font-bold">
                  Individualised Treatment
                </h2>
              </div>
              <p className="text-xs sm:text-sm text-[#555555] leading-relaxed">
                {remedyGuide.individualisedApproach}
              </p>
            </section>

            <section className="border border-[#e5e5e5] rounded-[3px] p-6 bg-white space-y-3">
              <div className="flex items-center gap-2 text-[#333333] pb-2 border-b border-[#eeeeee]">
                <Utensils className="w-5 h-5 text-[#0195e5] shrink-0" />
                <h2 className="font-heading text-lg sm:text-xl font-bold">
                  Lifestyle &amp; Dietary Modifications
                </h2>
              </div>
              <ul className="space-y-2">
                {remedyGuide.lifestyleAndDiet.map((tip, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2 text-xs sm:text-sm text-[#444444] leading-relaxed"
                  >
                    <CheckCircle2 className="w-4 h-4 text-[#0195e5] shrink-0 mt-0.5" />
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            </section>
          </div>

          {/* Conclusion */}
          <section className="border border-[#e5e5e5] rounded-[3px] p-6 sm:p-7 bg-[#f8f9fa] space-y-2.5">
            <h2 className="font-heading text-lg sm:text-xl font-bold text-[#333333]">
              Conclusion
            </h2>
            <p className="text-xs sm:text-sm text-[#555555] leading-relaxed">
              {remedyGuide.conclusion}
            </p>
          </section>
        </div>
      )}

      {/* 8. Homeopathic Consultation & Book a Consultation */}
      <div className="border border-[#bce4fb] rounded-[3px] p-6 sm:p-8 bg-[#eef8fe]/60 space-y-6">
        <section className="space-y-2.5">
          <div className="flex items-center gap-2 text-[#333333]">
            <HeartHandshake className="w-5 h-5 text-[#0195e5] shrink-0" />
            <h2 className="font-heading text-xl sm:text-2xl font-bold">
              Homeopathic Consultation
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-[#444444] leading-relaxed">
            {HOMEOPATHIC_CONSULTATION_NOTE}
          </p>
        </section>

        <section className="pt-4 border-t border-[#bce4fb] space-y-4">
          <h2 className="font-heading text-xl sm:text-2xl font-bold text-[#333333]">
            Book a Consultation
          </h2>
          <p className="text-xs sm:text-sm text-[#444444] font-medium leading-relaxed">
            {BOOK_CONSULTATION_CTA}
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <a
              href={`https://wa.me/${CLINIC_INFO.whatsapp}?text=Hello%20Dr.%20Noor%20ul%20Qamar%2C%20I%20would%20like%20to%20consult%20regarding%20${encodeURIComponent(conditionTitle)}.`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-[2px] bg-[#4d5fcb] hover:bg-[#3c4ba5] text-white font-bold text-xs sm:text-sm transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Message on WhatsApp</span>
            </a>
            <a
              href={`tel:${CLINIC_INFO.phoneFormatted.replace(/\s+/g, "")}`}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-[2px] bg-[#5bb7ed] hover:bg-[#0195e5] text-white font-bold text-xs sm:text-sm transition-colors"
            >
              <Phone className="w-4 h-4" />
              <span>Call Clinic</span>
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
      className="border border-[#e5e5e5] rounded-[3px] p-6 sm:p-8 bg-[#f8f9fa] space-y-4"
      aria-label={`Medical References for ${conditionTitle}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#e5e5e5]">
        <h2 className="font-heading text-lg sm:text-xl font-bold text-[#333333]">
          Medical References
        </h2>
        <span className="text-xs font-semibold text-[#0195e5]">
          Last medically reviewed: {overview.lastReviewed}
        </span>
      </div>
      <p className="text-xs text-[#666666] leading-relaxed">
        The clinical overview for {conditionTitle} is grounded in authoritative, publicly
        accessible medical guidance from recognised health authorities:
      </p>
      <ul className="space-y-1.5">
        {overview.references.map((refItem, idx) => (
          <li key={idx}>
            <a
              href={refItem.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-[#0195e5] hover:text-[#4d5fcb] underline underline-offset-4 transition-colors min-h-[44px] py-1"
            >
              <ExternalLink className="w-3.5 h-3.5 shrink-0" />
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
