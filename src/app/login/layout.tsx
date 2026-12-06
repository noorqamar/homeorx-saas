import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "HomeoRX Clinical Suite — Practitioner Sign In",
  description:
    "Sign in to HomeoRX Clinical Suite — Multi-tenant homeopathic clinic management, bilingual Urdu/English digital prescriptions, patient records, and repertory software.",
  alternates: {
    canonical: "https://clinic.noorulqamar.com/login",
  },
  robots: {
    index: true,
    follow: true,
  },
  openGraph: {
    title: "HomeoRX Clinical Suite — Practitioner Sign In",
    description:
      "Multi-tenant homeopathic clinical prescription suite with bilingual Urdu/English PDFs, repertory browser, and patient management.",
    url: "https://clinic.noorulqamar.com/login",
    siteName: "HomeoRX Clinical Suite",
    type: "website",
  },
};

export default function LoginLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
