"use client";

import { useState } from "react";
import { Sidebar } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";

export function DashboardShell({
  children,
  initialIsSuperAdmin = false,
}: {
  children: React.ReactNode;
  initialIsSuperAdmin?: boolean;
}) {
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-[#F4F7FC] text-slate-800 print:bg-white print:block print:min-h-0">
      {/* Responsive Sidebar (Permanent on Desktop, Drawer on Mobile) */}
      <Sidebar
        initialIsSuperAdmin={initialIsSuperAdmin}
        isOpen={isMobileSidebarOpen}
        onClose={() => setIsMobileSidebarOpen(false)}
      />

      {/* Main Content Viewport */}
      <div className="flex-1 flex flex-col min-w-0 w-full print:block">
        <Topbar onMenuClick={() => setIsMobileSidebarOpen(true)} />
        <main className="flex-1 p-3 sm:p-5 lg:p-8 overflow-y-auto max-w-[1700px] w-full mx-auto print:p-0 print:m-0 print:max-w-none print:overflow-visible print:bg-white">
          {children}
        </main>
      </div>
    </div>
  );
}
