import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Doctor Login | HomeoRx Clinical Suite",
  description: "Secure doctor workspace sign-in for HomeoRx Clinical Suite.",
  alternates: {
    canonical: "https://clinic.noorulqamar.com/login",
  },
  robots: {
    index: false,
    follow: false,
  },
};

export default function LoginLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
