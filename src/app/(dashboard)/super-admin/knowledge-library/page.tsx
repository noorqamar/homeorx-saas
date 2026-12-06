import { redirect } from "next/navigation";
import { getCurrentDoctor } from "@/app/actions/auth";
import { getKnowledgeLibraryOverview } from "@/app/actions/knowledge-library";
import { getDiscoveredComplaintCandidates } from "@/app/actions/complaint-discovery";
import { KnowledgeLibraryClient } from "./knowledge-library-client";

export const dynamic = "force-dynamic";

export default async function KnowledgeLibraryPage() {
  const current = await getCurrentDoctor();
  if (!current || current.role !== "SUPER_ADMIN" || current.accountStatus !== "active") {
    redirect("/login?reauth=1");
  }

  const [overview, discoveryData] = await Promise.all([
    getKnowledgeLibraryOverview(),
    getDiscoveredComplaintCandidates({ filter: "NEW", pageSize: 100 }),
  ]);

  return (
    <KnowledgeLibraryClient
      initialSources={overview.sources}
      initialJobs={overview.jobs}
      initialAuditLogs={overview.auditLogs}
      initialDiscoveryData={discoveryData}
    />
  );
}
