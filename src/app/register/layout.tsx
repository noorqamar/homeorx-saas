import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Doctor & Clinic Registration | HomeoRx Clinical Suite",
  description: "Register your homeopathic clinic workspace on HomeoRx Clinical Suite.",
  alternates: {
    canonical: "https://clinic.noorulqamar.com/register",
  },
  robots: {
    index: false,
    follow: false,
  },
};

export default function RegisterLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
