import { redirect } from "next/navigation";
import { getCurrentDoctor } from "@/app/actions/auth";
import { getKnowledgeSourceDetail } from "@/app/actions/knowledge-library";
import { SourceDetailClient } from "./source-detail-client";

export const dynamic = "force-dynamic";

export default async function KnowledgeSourceDetailPage({
  params,
}: {
  params: Promise<{ sourceId: string }>;
}) {
  const current = await getCurrentDoctor();
  if (!current || current.role !== "SUPER_ADMIN" || current.accountStatus !== "active") {
    redirect("/login?reauth=1");
  }

  const { sourceId } = await params;
  const source = await getKnowledgeSourceDetail(sourceId);

  return <SourceDetailClient initialSource={source} />;
}
