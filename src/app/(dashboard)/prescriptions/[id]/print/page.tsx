import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getPrescriptionById } from "@/app/actions/prescriptions";
import { buildPrescriptionPdfBaseName } from "@/lib/prescription-filename";
import { PrintPrescriptionClient } from "./print-client";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const rx = await getPrescriptionById(id).catch(() => null);
  if (!rx) return {};
  return {
    title: {
      absolute: buildPrescriptionPdfBaseName(rx),
    },
  };
}

export default async function PrintPrescriptionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const rx = await getPrescriptionById(id);

  if (!rx) {
    notFound();
  }

  return <PrintPrescriptionClient rx={rx} />;
}
