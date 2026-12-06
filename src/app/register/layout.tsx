import type { Metadata } from "next";

export const metadata: Metadata = {
  title: {
    absolute:
      "Register Your Clinic — HomeoRX Digital Prescription Software for Doctors",
  },
  description:
    "Apply for your HomeoRX Clinical Suite practitioner account. Start creating bilingual Urdu & English A4 PDF prescriptions, managing patients, and using Kent & Quick Prescriber repertories.",
  icons: {
    icon: [
      { url: "/clinic-stethoscope.svg", type: "image/svg+xml" },
      { url: "/clinic-stethoscope-32.png", sizes: "32x32", type: "image/png" },
      { url: "/clinic-stethoscope-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: [
      { url: "/clinic-stethoscope-180.png", sizes: "180x180", type: "image/png" },
    ],
    shortcut: [{ url: "/clinic-stethoscope-32.png" }],
  },
  alternates: {
    canonical: "https://clinic.noorulqamar.com/register",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RegisterLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
