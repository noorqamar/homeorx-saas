import type { Metadata } from "next";

const clinicIcons: Metadata["icons"] = {
  icon: [
    { url: "/clinic-stethoscope.svg", type: "image/svg+xml" },
    { url: "/clinic-stethoscope-32.png", sizes: "32x32", type: "image/png" },
    { url: "/clinic-stethoscope-192.png", sizes: "192x192", type: "image/png" },
    { url: "/clinic-stethoscope-512.png", sizes: "512x512", type: "image/png" },
  ],
  apple: [
    { url: "/clinic-stethoscope-180.png", sizes: "180x180", type: "image/png" },
  ],
  shortcut: [{ url: "/clinic-stethoscope-32.png" }],
};

export const metadata: Metadata = {
  title: {
    absolute:
      "HomeoRX — Homeopathic Clinic & Digital Prescription Software for Doctors",
  },
  description:
    "Upgrade your homeopathic practice with HomeoRX Clinical Suite. Create bilingual Urdu & English single-page A4 PDF prescriptions, manage patient case records, search Kent & Quick Prescriber repertories, and run your clinic online.",
  keywords: [
    "homeopathic prescription software",
    "digital prescription software for doctors",
    "homeopathy clinic management software",
    "Urdu English prescription PDF",
    "homeopathic repertory software",
    "Quick Prescriber homeopathy",
    "Kent repertory online",
    "HomeoRX Clinical Suite",
    "homeopathic doctor software Pakistan",
  ],
  icons: clinicIcons,
  alternates: {
    canonical: "https://clinic.noorulqamar.com/login",
  },
  robots: {
    index: true,
    follow: true,
  },
  openGraph: {
    title:
      "HomeoRX — Homeopathic Clinic & Digital Prescription Software for Doctors",
    description:
      "Smart clinical operating system for homeopathic doctors: bilingual Urdu/English A4 PDF prescriptions, patient history, Kent & Quick Prescriber repertories, and custom clinic branding.",
    url: "https://clinic.noorulqamar.com/login",
    siteName: "HomeoRX Clinical Suite",
    type: "website",
    images: [
      {
        url: "https://clinic.noorulqamar.com/images/doctor-consultation.jpg",
        width: 1200,
        height: 630,
        alt: "HomeoRX Digital Prescription & Homeopathic Clinic Software",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title:
      "HomeoRX — Homeopathic Clinic & Digital Prescription Software for Doctors",
    description:
      "Generate bilingual Urdu/English A4 PDF prescriptions, manage patient records, and search Kent & Quick Prescriber repertories in one clinical suite.",
    images: ["https://clinic.noorulqamar.com/images/doctor-consultation.jpg"],
  },
};

const loginJsonLd = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "HomeoRX Clinical Suite",
  applicationCategory: "MedicalApplication",
  applicationSubCategory: "Homeopathic Clinic & Digital Prescription Software",
  operatingSystem: "Web, Mobile, Desktop",
  url: "https://clinic.noorulqamar.com/login",
  description:
    "Multi-tenant homeopathic clinic management and digital prescription software for doctors. Features bilingual Urdu Nastaliq & English single-page A4 PDF prescriptions, patient records, Kent Repertory, Quick Prescriber, and custom clinic branding.",
  featureList: [
    "Single-page A4 Bilingual Urdu & English PDF Prescriptions",
    "Smart Chief Complaint Matching with Quick Prescriber & Kent Repertory",
    "Patient Case History & Follow-up Tracking",
    "Custom Clinic Logo, Signature & Prescription Templates",
    "Multi-Tenant Role-Verified Cloud Workspace for Doctors",
  ],
  audience: {
    "@type": "MedicalAudience",
    audienceType: "Homeopathic Doctors and Practitioners",
  },
  offers: {
    "@type": "Offer",
    category: "Clinic Software Subscription",
    url: "https://clinic.noorulqamar.com/register",
    availability: "https://schema.org/InStock",
  },
};

export default function LoginLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(loginJsonLd) }}
      />
      {children}
    </>
  );
}
