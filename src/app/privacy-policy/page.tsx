import Link from "next/link";
import type { Metadata } from "next";
import { CLINIC_INFO } from "@/data/clinic-info";
import { SiteHeader } from "@/components/public/site-header";
import { SiteFooter } from "@/components/public/site-footer";
import { FloatingWhatsApp } from "@/components/public/floating-whatsapp";
import {
  ShieldCheck,
  Database,
  UserCheck,
  Lock,
  FileText,
  Globe,
  Clock,
  Scale,
  Mail,
  Phone,
  MapPin,
} from "lucide-react";

export const metadata: Metadata = {
  title: "Privacy Policy | HomeoRX Clinical Platform",
  description:
    "Official Privacy Policy for HomeoRX SaaS and Dr. Noor ul Qamar Homeopathy Care, detailing how patient records, doctor accounts, Google Sign-In, and clinical data are collected, stored, and protected.",
  alternates: {
    canonical: "https://clinic.noorulqamar.com/privacy-policy",
  },
  openGraph: {
    title: "Privacy Policy | HomeoRX Clinical Platform",
    description:
      "How HomeoRX handles patient clinical records, doctor accounts, Google Sign-In authentication, data storage, retention, and user privacy rights.",
    url: "https://clinic.noorulqamar.com/privacy-policy",
    type: "website",
  },
};

const POLICY_SECTIONS = [
  { id: "information-we-collect", label: "Information We Collect" },
  { id: "patient-clinical-records", label: "Patient & Clinical Records" },
  { id: "doctor-account-info", label: "Doctor & Account Information" },
  { id: "google-signin-auth", label: "Google Sign-In & Authentication" },
  { id: "how-we-use-information", label: "How We Use Information" },
  { id: "data-storage-security", label: "Data Storage & Security" },
  { id: "data-sharing-third-parties", label: "Data Sharing & Third Parties" },
  { id: "data-retention-deletion", label: "Data Retention & Deletion" },
  { id: "user-privacy-rights", label: "User Privacy Rights" },
  { id: "contact-information", label: "Contact Information" },
];

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen flex flex-col bg-white text-[#444444]">
      <SiteHeader />

      <main className="flex-1 py-12 sm:py-16 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto w-full space-y-8">
        {/* Page Header */}
        <div className="space-y-3 text-center sm:text-left">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-forest-50 text-forest-900 text-xs font-bold border border-forest-200">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>HomeoRX Clinical Platform &amp; Clinic Privacy</span>
          </div>
          <h1 className="font-heading text-3xl sm:text-4xl font-bold text-forest-950">
            Privacy Policy
          </h1>
          <p className="text-xs sm:text-sm text-sage-600">
            Last Updated: December 2026 &bull; HomeoRX Clinical Suite (
            <span className="font-medium text-forest-900">clinic.noorulqamar.com</span>) &amp;{" "}
            {CLINIC_INFO.brandName}
          </p>
          <p className="text-sm text-sage-700 leading-relaxed max-w-3xl">
            This Privacy Policy explains how <strong>HomeoRX</strong> (accessible at{" "}
            <span className="font-medium">https://clinic.noorulqamar.com</span>) and{" "}
            <strong>{CLINIC_INFO.brandName}</strong> collect, use, store, and protect
            information belonging to registered homeopathic practitioners, clinic workspaces,
            patients, and website visitors.
          </p>
        </div>

        {/* Quick Section Navigation */}
        <nav
          aria-label="Privacy Policy sections"
          className="p-4 sm:p-5 rounded-xl bg-[#f4f7f9] border border-sage-200/80"
        >
          <p className="text-xs font-bold uppercase tracking-wider text-forest-900 mb-2.5">
            On This Page
          </p>
          <div className="flex flex-wrap gap-2">
            {POLICY_SECTIONS.map((item, idx) => (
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

        {/* Policy Content Card */}
        <div className="wellness-card p-6 sm:p-10 bg-white border border-sage-200/80 shadow-xs space-y-8 text-sm text-sage-800 leading-relaxed">
          {/* 1. Information We Collect */}
          <section id="information-we-collect" className="space-y-2.5 scroll-mt-24">
            <h2 className="font-sans text-base sm:text-lg font-semibold text-forest-950 flex items-center gap-2">
              <Database className="w-4 h-4 text-[#0195e5] shrink-0" />
              <span>1. Information We Collect</span>
            </h2>
            <p>
              HomeoRX is a multi-tenant clinical management and prescription platform for
              homeopathic doctors. Depending on how you interact with our services, we collect
              three main categories of information:
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong>Doctor &amp; Clinic Account Information:</strong> Registration details,
                authentication credentials, clinic branding preferences, and subscription status
                for practitioners using HomeoRX.
              </li>
              <li>
                <strong>Patient &amp; Clinical Records:</strong> Case-taking histories, visit
                notes, and homeopathic prescriptions entered and managed by authorized doctors
                within their private clinic workspace.
              </li>
              <li>
                <strong>Security &amp; Technical Metadata:</strong> Authentication audit events
                (such as sign-in attempts, account approvals, and session revocations) and
                request IP addresses used for rate limiting and abuse protection.
              </li>
            </ul>
            <p>
              Visitors using the public clinic website who submit an appointment enquiry are
              directed to initiate a message via WhatsApp; those public enquiry forms compose a
              WhatsApp message directly rather than storing patient records in the HomeoRX SaaS
              database.
            </p>
          </section>

          {/* 2. Patient and Clinical Records */}
          <section id="patient-clinical-records" className="space-y-2.5 scroll-mt-24">
            <h2 className="font-sans text-base sm:text-lg font-semibold text-forest-950 flex items-center gap-2">
              <FileText className="w-4 h-4 text-[#0195e5] shrink-0" />
              <span>2. Patient and Clinical Records</span>
            </h2>
            <p>
              Authorized doctors use HomeoRX to maintain electronic patient charts, clinical
              visits, and single-page A4 homeopathic prescriptions. The clinical records stored
              in the platform may include:
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong>Patient Identification &amp; Contact Details:</strong> Assigned patient
                number, full name, father&apos;s name, gender, date of birth, age, phone number,
                WhatsApp number, email address, residential address, city, and occupation.
              </li>
              <li>
                <strong>Clinical Case-Taking Data:</strong> Chief complaints, symptom
                descriptions, medical history, family history, allergies, current medications,
                previous treatments, diagnoses, and practitioner notes.
              </li>
              <li>
                <strong>Prescriptions &amp; Follow-Up Plans:</strong> Prescription numbers and
                dates, homeopathic remedies (medicine name, potency, form, dose, frequency,
                duration, and administration instructions), aggravating and relieving factors,
                recommended investigations, general instructions, and follow-up dates.
              </li>
            </ul>
            <p>
              Each clinic operates inside an isolated workspace (tenant). Doctors can only view,
              create, update, and delete patient and prescription records belonging to their own
              authorized clinic workspace.
            </p>
          </section>

          {/* 3. Doctor and Account Information */}
          <section id="doctor-account-info" className="space-y-2.5 scroll-mt-24">
            <h2 className="font-sans text-base sm:text-lg font-semibold text-forest-950 flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-[#0195e5] shrink-0" />
              <span>3. Doctor and Account Information</span>
            </h2>
            <p>
              When a practitioner applies for or manages a HomeoRX account, we collect and
              maintain:
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong>Profile &amp; Professional Details:</strong> Full name, email address,
                linked Google email (if applicable), phone number, professional qualifications
                (e.g., D.H.M.S, R.H.M.P), medical registration number, clinic name, clinic
                address, country, and clinic timings.
              </li>
              <li>
                <strong>Branding Assets:</strong> Optional doctor profile avatar, clinic logo,
                digital signature image, and prescription header/footer text used to render
                clinical documents.
              </li>
              <li>
                <strong>Account Governance &amp; Plan Status:</strong> Approval status
                (pending approval, active, suspended, or rejected), role, subscription plan type,
                and optional second-factor authentication enrollments (device passkeys or
                authenticator app configuration).
              </li>
            </ul>
          </section>

          {/* 4. Google Sign-In and Authentication */}
          <section id="google-signin-auth" className="space-y-2.5 scroll-mt-24">
            <h2 className="font-sans text-base sm:text-lg font-semibold text-forest-950 flex items-center gap-2">
              <Globe className="w-4 h-4 text-[#0195e5] shrink-0" />
              <span>4. Google Sign-In and Authentication</span>
            </h2>
            <p>
              HomeoRX provides <strong>Google Sign-In</strong> (powered by Firebase
              Authentication) alongside email-and-password sign-in, plus optional multi-factor
              authentication using device passkeys (WebAuthn) or time-based one-time passwords
              (TOTP).
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong>Information Received from Google:</strong> When you sign in with Google
                or link a Google account, we receive only your basic identity profile—specifically
                your verified email address, display name, profile picture URL (if available),
                and authentication identifier—to verify your identity and match you to your
                authorized doctor account.
              </li>
              <li>
                <strong>Limited Scope:</strong> HomeoRX does <strong>not</strong> request
                access to your Gmail messages, Google Drive files, Google Contacts, Calendar, or
                other Google Workspace data.
              </li>
              <li>
                <strong>Session Cookies:</strong> After verifying your identity, HomeoRX issues
                a cryptographically signed, HTTP-only session cookie to keep you signed in for
                up to 24 hours. We do not use third-party advertising cookies.
              </li>
            </ul>
          </section>

          {/* 5. How We Use Information */}
          <section id="how-we-use-information" className="space-y-2.5 scroll-mt-24">
            <h2 className="font-sans text-base sm:text-lg font-semibold text-forest-950 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#0195e5] shrink-0" />
              <span>5. How We Use Information</span>
            </h2>
            <p>We use the information collected strictly to operate and secure HomeoRX:</p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                To authenticate doctors, verify email ownership, enforce approval workflows, and
                protect workspaces with optional multi-factor authentication.
              </li>
              <li>
                To enable practitioners to record patient case histories, track follow-up visits,
                and generate printable A4 homeopathic prescriptions.
              </li>
              <li>
                To enforce strict multi-tenant separation so each clinic&apos;s data remains
                accessible only to its authorized practitioners.
              </li>
              <li>
                To record security audit logs, detect unauthorized access attempts, and apply
                rate limiting against automated abuse.
              </li>
              <li>
                To manage clinic subscriptions, support requests, and patient consultation
                enquiries initiated with {CLINIC_INFO.brandName}.
              </li>
            </ul>
          </section>

          {/* 6. Data Storage and Security */}
          <section id="data-storage-security" className="space-y-2.5 scroll-mt-24">
            <h2 className="font-sans text-base sm:text-lg font-semibold text-forest-950 flex items-center gap-2">
              <Lock className="w-4 h-4 text-[#0195e5] shrink-0" />
              <span>6. Data Storage and Security</span>
            </h2>
            <p>
              HomeoRX implements technical and organizational safeguards designed to protect
              clinical and account data:
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong>Persistent Storage:</strong> Account profiles, tenant configurations,
                patient charts, visits, prescriptions, and audit logs are stored in a managed
                PostgreSQL database using parameterized queries.
              </li>
              <li>
                <strong>Transport &amp; Session Security:</strong> Connections to HomeoRX are
                served over HTTPS/TLS. Session tokens are signed with HMAC SHA-256, stored in
                HTTP-only cookies, and validated against server-side account status and
                revocation checks. Passwords (where used) are hashed with per-user random salts
                using scrypt.
              </li>
              <li>
                <strong>Access Control &amp; Audit Logging:</strong> Role-based access controls,
                same-origin protections, and tenant-level query scoping restrict clinical data to
                the owning clinic. Security audit logs automatically redact sensitive fields such
                as passwords and tokens.
              </li>
            </ul>
            <p className="text-xs sm:text-sm text-sage-700 bg-sage-50 border border-sage-200 rounded-lg p-3.5">
              <strong>Security Transparency:</strong> While we apply industry-standard transport
              security, access controls, and tenant isolation, no online system can guarantee
              absolute security, and database-stored clinical records are not represented as
              client-side end-to-end encrypted. WhatsApp enquiries sent to the clinic are governed
              by WhatsApp&apos;s own encryption and privacy practices.
            </p>
          </section>

          {/* 7. Data Sharing and Third-Party Services */}
          <section id="data-sharing-third-parties" className="space-y-2.5 scroll-mt-24">
            <h2 className="font-sans text-base sm:text-lg font-semibold text-forest-950 flex items-center gap-2">
              <Globe className="w-4 h-4 text-[#0195e5] shrink-0" />
              <span>7. Data Sharing and Third-Party Services</span>
            </h2>
            <p>
              We do <strong>not</strong> sell, rent, trade, or commercialize doctor or patient
              information to advertisers, data brokers, marketers, or insurers.
            </p>
            <p>
              We use trusted infrastructure providers solely to deliver and secure the HomeoRX
              service:
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong>Google / Firebase:</strong> Provides authentication services (including
                Google Sign-In, email verification, and password recovery), optional bot
                protection, and security audit event mirroring via Cloud Firestore.
              </li>
              <li>
                <strong>Hosting &amp; Database Infrastructure:</strong> Cloud application hosting
                (Vercel) and managed PostgreSQL database hosting used to serve the application
                and store records reliably.
              </li>
              <li>
                <strong>WhatsApp (Meta):</strong> Used only when a patient or visitor chooses to
                message the clinic via WhatsApp for consultations or appointments.
              </li>
            </ul>
            <p>
              We may also disclose information if required to comply with applicable laws,
              lawful government requests, or court orders.
            </p>
          </section>

          {/* 8. Data Retention and Deletion */}
          <section id="data-retention-deletion" className="space-y-2.5 scroll-mt-24">
            <h2 className="font-sans text-base sm:text-lg font-semibold text-forest-950 flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#0195e5] shrink-0" />
              <span>8. Data Retention and Deletion</span>
            </h2>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong>Active Accounts &amp; Clinical Records:</strong> Doctor accounts and
                associated patient records are retained for as long as the clinic workspace
                remains active or as required to support ongoing clinical care.
              </li>
              <li>
                <strong>Record-Level Deletion:</strong> Authorized doctors can delete individual
                patient records and prescriptions from within the HomeoRX workspace, which
                removes those records and their linked visits and prescription items from the
                database.
              </li>
              <li>
                <strong>Account &amp; Workspace Deletion:</strong> Removing a clinic workspace
                deletes the tenant profile, doctor account, patients, visits, and prescriptions
                from the application database and revokes platform authentication access.
                Practitioners may request full account deletion by contacting us using the
                details below.
              </li>
              <li>
                <strong>Security Audit Logs:</strong> Security and access audit records may be
                retained for security monitoring, fraud prevention, and legal compliance.
              </li>
            </ul>
          </section>

          {/* 9. User Privacy Rights */}
          <section id="user-privacy-rights" className="space-y-2.5 scroll-mt-24">
            <h2 className="font-sans text-base sm:text-lg font-semibold text-forest-950 flex items-center gap-2">
              <Scale className="w-4 h-4 text-[#0195e5] shrink-0" />
              <span>9. User Privacy Rights</span>
            </h2>
            <p>
              Subject to applicable laws and clinical record-keeping obligations, you have the
              right to:
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong>Access &amp; Review:</strong> Request information about the personal data
                we hold about your doctor account, or (for patients) request access to your
                clinical records directly from your treating clinic.
              </li>
              <li>
                <strong>Correction:</strong> Update or request correction of inaccurate doctor
                profile details or patient chart information.
              </li>
              <li>
                <strong>Deletion:</strong> Request deletion of your HomeoRX doctor account and
                workspace data, or ask your treating practitioner to remove patient records
                where permitted.
              </li>
              <li>
                <strong>Revoke Google Access:</strong> Disconnect Google Sign-In at any time
                through your Google Account permissions settings.
              </li>
            </ul>
          </section>

          {/* 10. Contact Information */}
          <section id="contact-information" className="space-y-3 scroll-mt-24">
            <h2 className="font-sans text-base sm:text-lg font-semibold text-forest-950 flex items-center gap-2">
              <Mail className="w-4 h-4 text-[#0195e5] shrink-0" />
              <span>10. Contact Information</span>
            </h2>
            <p>
              If you have questions about this Privacy Policy, wish to exercise your privacy
              rights, or need to request account or data deletion, please contact:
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
                <Link href="/terms" className="text-[#0195e5] hover:underline font-medium">
                  Terms &amp; Medical Disclaimer
                </Link>{" "}
                &bull;{" "}
                <Link
                  href="/cancellation-refund"
                  className="text-[#0195e5] hover:underline font-medium"
                >
                  Cancellation &amp; Refund Policy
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
