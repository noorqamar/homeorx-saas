import { redirect } from "next/navigation";
import { getVerifiedSession } from "@/lib/auth";
import { DashboardShell } from "@/components/layout/dashboard-shell";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getVerifiedSession();

  if (!session) {
    redirect("/login?reauth=1");
  }

  const initialDoctor = {
    id: session.doctor.id,
    name: session.doctor.name,
    doctorName: session.doctor.name,
    email: session.doctor.email,
    role: session.doctor.role,
    qualification: session.doctor.qualification,
    avatar: session.doctor.avatar || null,
    clinicLogo: session.doctor.tenant?.logo || null,
    clinicName: session.doctor.tenant?.name || session.doctor.tenant?.clinicName || null,
    tenantId: session.doctor.tenantId,
  };

  return (
    <DashboardShell
      initialIsSuperAdmin={session.doctor.role === "SUPER_ADMIN"}
      initialDoctor={initialDoctor}
    >
      {children}
    </DashboardShell>
  );
}
