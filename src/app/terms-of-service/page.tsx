import Link from "next/link";
import type { Metadata } from "next";
import { CLINIC_INFO } from "@/data/clinic-info";
import { SiteHeader } from "@/components/public/site-header";
import { SiteFooter } from "@/components/public/site-footer";
import { FloatingWhatsApp } from "@/components/public/floating-whatsapp";
import {
  FileText,
  Stethoscope,
  UserCheck,
  CreditCard,
  ShieldAlert,
  Lock,
  ShieldCheck,
  AlertTriangle,
  Server,
  Ban,
  Copyright,
  RefreshCw,
  Mail,
  Phone,
  MapPin,
} from "lucide-react";

export const metadata: Metadata = {
  title: "Terms of Service | HomeoRX Clinical Platform",
  description:
    "Official Terms of Service for the HomeoRX multi-tenant homeopathic clinical practice management and electronic prescription SaaS platform.",
  alternates: {
    canonical: "https://clinic.noorulqamar.com/terms-of-service",
  },
  openGraph: {
    title: "Terms of Service | HomeoRX Clinical Platform",
    description:
      "Terms governing doctor accounts, subscription plans, clinical responsibilities, acceptable use, and service limitations on HomeoRX.",
    url: "https://clinic.noorulqamar.com/terms-of-service",
    type: "website",
  },
};

const TERMS_SECTIONS = [
  { id: "acceptance-of-terms", label: "Acceptance of Terms" },
  { id: "description-of-services", label: "Description of HomeoRX Services" },
  { id: "doctor-registration-responsibilities", label: "Doctor Accounts & Responsibilities" },
  { id: "subscription-plans-payments", label: "Subscription Plans, Payments & Expiry" },
  { id: "acceptable-use", label: "Acceptable Use" },
  { id: "patient-data-confidentiality", label: "Patient Data & Confidentiality" },
  { id: "data-security-privacy", label: "Data Security & Privacy" },
  { id: "clinical-responsibility-disclaimer", label: "Clinical Responsibility & Disclaimer" },
  { id: "service-availability-limitations", label: "Service Availability & Limitations" },
  { id: "account-suspension-termination", label: "Account Suspension & Termination" },
  { id: "intellectual-property", label: "Intellectual Property" },
  { id: "changes-to-terms", label: "Changes to Terms" },
  { id: "contact-information", label: "Contact Information" },
];

export default function TermsOfServicePage() {
  return (
    <div className="min-h-screen flex flex-col bg-white text-[#444444]">
      <SiteHeader />

      <main className="flex-1 py-12 sm:py-16 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto w-full space-y-8">
        {/* Page Header */}
        <div className="space-y-3 text-center sm:text-left">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-forest-50 text-forest-900 text-xs font-bold border border-forest-200">
            <FileText className="w-3.5 h-3.5 text-[#0195e5]" />
            <span>HomeoRX Clinical Platform Terms</span>
          </div>
          <h1 className="font-heading text-3xl sm:text-4xl font-bold text-forest-950">
            Terms of Service
          </h1>
          <p className="text-xs sm:text-sm text-sage-600">
            Last Updated: December 2026 &bull; HomeoRX Clinical Suite (
            <span className="font-medium text-forest-900">clinic.noorulqamar.com</span>) &amp;{" "}
            {CLINIC_INFO.brandName}
          </p>
          <p className="text-sm text-sage-700 leading-relaxed max-w-3xl">
            These Terms of Service govern access to and use of the <strong>HomeoRX</strong>{" "}
            clinical practice management and electronic prescription platform (available at{" "}
            <span className="font-medium">https://clinic.noorulqamar.com</span>). Please read
            them carefully before registering or using the platform.
          </p>
        </div>

        {/* Quick Section Navigation */}
        <nav
          aria-label="Terms of Service sections"
          className="p-4 sm:p-5 rounded-xl bg-[#f4f7f9] border border-sage-200/80"
        >
          <p className="text-xs font-bold uppercase tracking-wider text-forest-900 mb-2.5">
            On This Page
          </p>
          <div className="flex flex-wrap gap-2">
            {TERMS_SECTIONS.map((item, idx) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                className="text-xs px-2.5 py-1 rounded-md bg-white border border-sage-200 text-forest-900 hover:border-[#0195e5] hover:text-[#0195e5] transition-colors"
              >
                {idx + 1}. {item.label}
              </a>
            ))}
          </div>
        </nav>

        {/* Terms Content Card */}
        <div className="wellness-card p-6 sm:p-10 bg-white border border-sage-200/80 shadow-xs space-y-8 text-sm text-sage-800 leading-relaxed">
          {/* 1. Acceptance of Terms */}
          <section id="acceptance-of-terms" className="space-y-2.5 scroll-mt-24">
            <h2 className="font-sans text-base sm:text-lg font-semibold text-forest-950 flex items-center gap-2">
              <FileText className="w-4 h-4 text-[#0195e5] shrink-0" />
              <span>1. Acceptance of Terms</span>
            </h2>
            <p>
              By creating a doctor account, submitting a registration application, signing in,
              or otherwise accessing HomeoRX, you agree to be bound by these Terms of Service
              and our{" "}
              <Link
                href="/privacy-policy"
                className="text-[#0195e5] hover:underline font-medium"
              >
                Privacy Policy
              </Link>
              . If you are using HomeoRX on behalf of a clinic or practice, you represent that
              you have the authority to bind that practice to these Terms.
            </p>
          </section>

          {/* 2. Description of HomeoRX Services */}
          <section id="description-of-services" className="space-y-2.5 scroll-mt-24">
            <h2 className="font-sans text-base sm:text-lg font-semibold text-forest-950 flex items-center gap-2">
              <Stethoscope className="w-4 h-4 text-[#0195e5] shrink-0" />
              <span>2. Description of HomeoRX Services</span>
            </h2>
            <p>
              HomeoRX is a multi-tenant cloud software platform built for homeopathic
              practitioners and clinics. The platform provides tools for:
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                Managing patient profiles, demographics, medical histories, and visit records
                within an isolated clinic workspace.
              </li>
              <li>
                Searching homeopathic remedies, repertory rubrics, bilingual chief complaints,
                and clinical reference libraries (such as aggravating/relieving factors and
                investigations).
              </li>
              <li>
                Creating, editing, and printing single-page A4 homeopathic prescriptions with
                optional clinic letterhead branding and QR verification.
              </li>
            </ul>
          </section>

          {/* 3. Doctor Account Registration and Responsibilities */}
          <section
            id="doctor-registration-responsibilities"
            className="space-y-2.5 scroll-mt-24"
          >
            <h2 className="font-sans text-base sm:text-lg font-semibold text-forest-950 flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-[#0195e5] shrink-0" />
              <span>3. Doctor Account Registration and Responsibilities</span>
            </h2>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong>Registration &amp; Approval:</strong> Practitioners may apply for an
                account using email/password or Google Sign-In. New registrations are reviewed by
                the platform Super Administrator and remain pending until approved.
              </li>
              <li>
                <strong>Accurate Credentials:</strong> You agree to provide truthful, current
                information regarding your identity, qualifications, registration number, and
                clinic details, and to keep your profile up to date.
              </li>
              <li>
                <strong>Account Security:</strong> You are responsible for safeguarding your
                login credentials, connected Google account, and any enrolled second-factor
                authenticators (passkeys or authenticator app codes), and for all actions taken
                under your account.
              </li>
            </ul>
          </section>

          {/* 4. Subscription Plans, Payments and Expiry */}
          <section id="subscription-plans-payments" className="space-y-2.5 scroll-mt-24">
            <h2 className="font-sans text-base sm:text-lg font-semibold text-forest-950 flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-[#0195e5] shrink-0" />
              <span>4. Subscription Plans, Payments and Expiry</span>
            </h2>
            <p>
              HomeoRX provides both a Free tier and Paid subscription tiers managed within the
              platform:
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong>Free Clinical Plan:</strong> Includes up to 5 prescriptions per day,
                standard letterhead formatting, and repertory search access.
              </li>
              <li>
                <strong>Paid Plans (Pro Monthly, Pro Annual, Clinic Enterprise):</strong> Unlock
                unlimited daily prescriptions, clean A4 letterhead, QR verification, custom
                themes, and record export capabilities for the applicable 30-day or 365-day plan
                duration.
              </li>
              <li>
                <strong>Plan Activation &amp; Payment References:</strong> Paid plan upgrades are
                requested by submitting a payment reference (transaction ID or invoice
                reference) for verification and activation by the platform Super Administrator.
              </li>
              <li>
                <strong>Subscription Expiry &amp; Data Preservation:</strong> When a paid
                subscription reaches its expiry date without renewal, the account automatically
                reverts to the Free Clinical Plan. Paid features are restricted until renewed,
                while <strong>100% of your existing patient and prescription records remain
                preserved</strong>.
              </li>
            </ul>
          </section>

          {/* 5. Acceptable Use */}
          <section id="acceptable-use" className="space-y-2.5 scroll-mt-24">
            <h2 className="font-sans text-base sm:text-lg font-semibold text-forest-950 flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-[#0195e5] shrink-0" />
              <span>5. Acceptable Use</span>
            </h2>
            <p>
              You agree to use HomeoRX strictly for lawful clinical practice management. You
              must not:
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                Attempt to access, probe, or interfere with another clinic&apos;s workspace,
                patient records, or administrative routes.
              </li>
              <li>
                Bypass authentication, multi-factor verification, rate limiting, or feature
                entitlement controls.
              </li>
              <li>
                Use automated scrapers, exploit scanners, or upload malicious scripts, binaries,
                or unauthorized content.
              </li>
              <li>
                Use the platform to issue fraudulent prescriptions, misrepresent medical
                credentials, or violate applicable healthcare laws.
              </li>
            </ul>
          </section>

          {/* 6. Patient Data and Confidentiality */}
          <section id="patient-data-confidentiality" className="space-y-2.5 scroll-mt-24">
            <h2 className="font-sans text-base sm:text-lg font-semibold text-forest-950 flex items-center gap-2">
              <Lock className="w-4 h-4 text-[#0195e5] shrink-0" />
              <span>6. Patient Data and Confidentiality</span>
            </h2>
            <p>
              Doctors and clinics remain the clinical custodians of the patient charts, case
              histories, and prescriptions they enter into HomeoRX. You are solely responsible
              for obtaining any required patient consents, ensuring the accuracy of patient
              records, and complying with patient confidentiality and medical record-keeping
              obligations in your jurisdiction.
            </p>
          </section>

          {/* 7. Data Security and Privacy */}
          <section id="data-security-privacy" className="space-y-2.5 scroll-mt-24">
            <h2 className="font-sans text-base sm:text-lg font-semibold text-forest-950 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#0195e5] shrink-0" />
              <span>7. Data Security and Privacy</span>
            </h2>
            <p>
              Our collection, storage, and handling of doctor and patient information are
              governed by our{" "}
              <Link
                href="/privacy-policy"
                className="text-[#0195e5] hover:underline font-medium"
              >
                Privacy Policy
              </Link>
              . HomeoRX implements multi-tenant data isolation, role-based access controls,
              HTTPS/TLS transport, cryptographically signed HTTP-only session cookies, and
              immutable security audit logging. However, no electronic platform can guarantee
              absolute security against all risks.
            </p>
          </section>

          {/* 8. Clinical Responsibility and Medical Disclaimer */}
          <section
            id="clinical-responsibility-disclaimer"
            className="space-y-2.5 scroll-mt-24"
          >
            <h2 className="font-sans text-base sm:text-lg font-semibold text-forest-950 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>8. Clinical Responsibility and Medical Disclaimer</span>
            </h2>
            <div className="rounded-lg bg-amber-50/70 border border-amber-200 p-4 text-sage-900 space-y-2">
              <p>
                <strong>
                  HomeoRX is strictly a clinical practice management and documentation tool. It
                  does not provide medical advice, automated diagnoses, or treatment
                  recommendations, and it does not replace the doctor&apos;s independent
                  professional medical judgment.
                </strong>
              </p>
              <p className="text-xs sm:text-sm text-sage-800">
                Reference lists (including remedies, repertory rubrics, chief complaints, and
                clinical libraries) are provided for practitioner convenience only. The
                prescribing doctor retains full professional, ethical, and legal responsibility
                for patient assessment, diagnosis, remedy selection, potency, dosage, safety
                screening, emergency referrals, and ongoing patient care.
              </p>
            </div>
          </section>

          {/* 9. Service Availability and Limitations */}
          <section id="service-availability-limitations" className="space-y-2.5 scroll-mt-24">
            <h2 className="font-sans text-base sm:text-lg font-semibold text-forest-950 flex items-center gap-2">
              <Server className="w-4 h-4 text-[#0195e5] shrink-0" />
              <span>9. Service Availability and Limitations</span>
            </h2>
            <p>
              HomeoRX is provided on an &ldquo;as is&rdquo; and &ldquo;as available&rdquo;
              basis. While we strive for reliable performance, we do not guarantee
              uninterrupted or error-free availability, and we may perform scheduled
              maintenance, security updates, or feature modifications from time to time. To the
              maximum extent permitted by applicable law, HomeoRX and its operators are not
              liable for indirect, incidental, or consequential damages arising from service
              interruptions or clinical decisions made by practitioners.
            </p>
          </section>

          {/* 10. Account Suspension and Termination */}
          <section id="account-suspension-termination" className="space-y-2.5 scroll-mt-24">
            <h2 className="font-sans text-base sm:text-lg font-semibold text-forest-950 flex items-center gap-2">
              <Ban className="w-4 h-4 text-[#0195e5] shrink-0" />
              <span>10. Account Suspension and Termination</span>
            </h2>
            <p>
              Platform administrators may suspend, restrict paid features on, or terminate a
              doctor or clinic account if we detect a violation of these Terms, unauthorized or
              abusive activity, unverified credentials, or administrative non-compliance.
              Terminating a clinic workspace deletes the tenant profile, doctor account, and
              associated patient, visit, and prescription records from the database and revokes
              authentication access.
            </p>
          </section>

          {/* 11. Intellectual Property */}
          <section id="intellectual-property" className="space-y-2.5 scroll-mt-24">
            <h2 className="font-sans text-base sm:text-lg font-semibold text-forest-950 flex items-center gap-2">
              <Copyright className="w-4 h-4 text-[#0195e5] shrink-0" />
              <span>11. Intellectual Property</span>
            </h2>
            <p>
              The HomeoRX software, user interface, prescription print engine, and platform
              branding are the intellectual property of HomeoRX and {CLINIC_INFO.brandName}.
              Doctors and clinics retain ownership of their own uploaded clinic logos, digital
              signatures, and the clinical records they author within their workspace.
            </p>
          </section>

          {/* 12. Changes to Terms */}
          <section id="changes-to-terms" className="space-y-2.5 scroll-mt-24">
            <h2 className="font-sans text-base sm:text-lg font-semibold text-forest-950 flex items-center gap-2">
              <RefreshCw className="w-4 h-4 text-[#0195e5] shrink-0" />
              <span>12. Changes to Terms</span>
            </h2>
            <p>
              We may revise these Terms of Service from time to time to reflect platform
              updates, legal requirements, or operational changes. Any updates will be posted
              on this page with a revised &ldquo;Last Updated&rdquo; date. Continued use of
              HomeoRX after changes are posted constitutes acceptance of the updated Terms.
            </p>
          </section>

          {/* 13. Contact Information */}
          <section id="contact-information" className="space-y-3 scroll-mt-24">
            <h2 className="font-sans text-base sm:text-lg font-semibold text-forest-950 flex items-center gap-2">
              <Mail className="w-4 h-4 text-[#0195e5] shrink-0" />
              <span>13. Contact Information</span>
            </h2>
            <p>
              For questions regarding these Terms of Service, account approval, or platform
              administration, please contact:
            </p>
            <div className="rounded-xl bg-[#f4f7f9] border border-sage-200/80 p-4 sm:p-5 space-y-2 text-xs sm:text-sm">
              <p className="font-semibold text-forest-950">
                HomeoRX Clinical Platform &bull; {CLINIC_INFO.brandName}
              </p>
              <p className="flex items-start gap-2 text-sage-800">
                <MapPin className="w-4 h-4 text-[#0195e5] shrink-0 mt-0.5" />
                <span>{CLINIC_INFO.address}</span>
              </p>
              <p className="flex items-center gap-2 text-sage-800">
                <Phone className="w-4 h-4 text-[#0195e5] shrink-0" />
                <a
                  href={`tel:${CLINIC_INFO.phone}`}
                  className="font-medium text-[#0195e5] hover:underline underline-offset-2"
                >
                  Call Clinic
                </a>
                <span className="text-sage-500">({CLINIC_INFO.consultationDays})</span>
              </p>
              <p className="pt-1 text-sage-700">
                Related policies:{" "}
                <Link
                  href="/privacy-policy"
                  className="text-[#0195e5] hover:underline font-medium"
                >
                  Privacy Policy
                </Link>{" "}
                &bull;{" "}
                <Link href="/terms" className="text-[#0195e5] hover:underline font-medium">
                  Clinic Terms &amp; Medical Disclaimer
                </Link>
              </p>
            </div>
          </section>
        </div>
      </main>

      <SiteFooter />
      <FloatingWhatsApp />
    </div>
  );
}
