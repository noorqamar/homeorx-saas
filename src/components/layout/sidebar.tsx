"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutGrid,
  CalendarDays,
  FileText,
  PlusCircle,
  Database,
  BookOpen,
  User,
  Settings,
  LogOut,
  ShieldCheck,
  Sparkles,
  X,
  Crown,
  HeartPulse,
  Layers,
  Loader2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { getCurrentDoctor } from "@/app/actions/auth";
import {
  signOutFirebaseUser,
  clearPendingGoogleRedirect,
  consumePendingRedirectDestination,
} from "@/lib/firebase";

const navigationItems = [
  { name: "Dashboard", href: "/dashboard", icon: LayoutGrid },
  { name: "Clinic Profile", href: "/clinic", icon: User },
  { name: "Patients", href: "/patients", icon: CalendarDays },
  { name: "Prescriptions", href: "/prescriptions", icon: FileText },
  { name: "New Prescription", href: "/prescriptions/new", icon: PlusCircle, highlight: true },
  { name: "Public Website", href: "/", icon: Sparkles, adminOnly: true },
  { name: "Medicine Database", href: "/medicines", icon: Database, adminOnly: true },
  { name: "Clinical Libraries", href: "/clinical-library", icon: Layers },
  { name: "Repertory", href: "/repertory", icon: BookOpen },
  { name: "Super Admin Portal", href: "/admin", icon: ShieldCheck, adminOnly: true },
  { name: "Settings", href: "/settings", icon: Settings },
];

export function Sidebar({
  className,
  initialIsSuperAdmin = false,
  initialDoctor = null,
  isOpen,
  onClose,
}: {
  className?: string;
  initialIsSuperAdmin?: boolean;
  initialDoctor?: any;
  isOpen?: boolean;
  onClose?: () => void;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [doctorInfo, setDoctorInfo] = useState<any>(initialDoctor);
  const [pendingHref, setPendingHref] = useState<string | null>(null);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  useEffect(() => {
    setPendingHref(null);
  }, [pathname]);

  useEffect(() => {
    if (initialDoctor) {
      setDoctorInfo(initialDoctor);
    }
  }, [initialDoctor]);

  useEffect(() => {
    async function loadDoctor() {
      try {
        const doc = await getCurrentDoctor();
        setDoctorInfo(doc || null);
      } catch (err) {
        console.error("Failed to load doctor in sidebar:", err);
      }
    }
    if (!initialDoctor) {
      void loadDoctor();
    }
    const handleProfileUpdated = () => {
      void loadDoctor();
    };
    window.addEventListener("homeorx:clinic-profile-updated", handleProfileUpdated);
    return () => {
      window.removeEventListener("homeorx:clinic-profile-updated", handleProfileUpdated);
    };
  }, [initialDoctor]);

  const handleLogout = async () => {
    if (isLoggingOut) return;
    if (confirm("Are you sure you want to log out of HomeoRx?")) {
      setIsLoggingOut(true);
      setDoctorInfo(null);
      clearPendingGoogleRedirect();
      consumePendingRedirectDestination();
      await Promise.all([
        signOutFirebaseUser().catch(() => {}),
        fetch("/api/auth/logout", {
          method: "POST",
          credentials: "same-origin",
          cache: "no-store",
        }).catch(() => {}),
      ]);
      window.location.replace("/login?loggedOut=1");
    }
  };

  const isSuperAdmin = doctorInfo
    ? doctorInfo.role === "SUPER_ADMIN"
    : initialIsSuperAdmin;

  return (
    <>
      {/* Mobile Backdrop overlay */}
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-40 md:hidden animate-in fade-in duration-200"
        />
      )}

      <aside
        className={cn(
          "bg-white text-slate-700 select-none no-print border-r border-[#E6ECF5] transition-transform duration-300 ease-in-out flex flex-col shrink-0",
          // Mobile: Off-canvas fixed drawer
          "fixed inset-y-0 left-0 z-50 w-[270px] max-w-[85vw] h-full shadow-2xl",
          // Desktop: Permanent static sidebar
          "md:static md:inset-auto md:z-auto md:w-[260px] md:h-screen md:sticky md:top-0 md:shadow-[2px_0_12px_rgba(30,80,222,0.03)]",
          // Open/Close toggle state on mobile, always visible on desktop
          isOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0",
          className
        )}
      >
        {/* Brand Header */}
        <div className="flex items-center justify-between px-6 h-20 border-b border-[#F0F4FA] shrink-0">
          <Link href="/" className="flex items-center gap-3 min-w-0 group">
            <div className="h-10 w-10 rounded-2xl bg-[#1E50DE] flex items-center justify-center text-white shadow-md shadow-blue-500/30 shrink-0 group-hover:scale-105 transition-transform">
              <HeartPulse className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <span className="font-extrabold text-xl tracking-tight text-[#2B3674] flex items-center">
                Homeo<span className="text-[#1E50DE]">Rx</span>
              </span>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 truncate">
                Clinical Suite
              </p>
            </div>
          </Link>

          {/* Close drawer button on mobile */}
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Navigation Menu"
              className="md:hidden min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        {/* Account Status Badge */}
        <div className="px-4 pt-3">
          {isSuperAdmin ? (
            <div className="p-2.5 rounded-2xl bg-amber-50 border border-amber-200/80 text-amber-900 flex items-center gap-2 text-xs font-bold shadow-xs">
              <Crown className="h-4 w-4 text-amber-600 shrink-0" />
              <span className="truncate">Super Admin Authority</span>
            </div>
          ) : (
            <div className="p-2.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-950 flex items-center gap-2 text-xs font-bold shadow-xs">
              <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
              <span className="truncate">Verified Active Clinic</span>
            </div>
          )}
        </div>

        {/* Navigation List matching Behance Clean Layout */}
        <nav className="flex-1 overflow-y-auto px-4 py-4 space-y-1.5 scrollbar-thin">
          {navigationItems
            .filter((item) => !item.adminOnly || isSuperAdmin)
            .map((item) => {
              const isCurrent =
                item.href === "/"
                  ? pathname === "/"
                  : pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href + "/"));
              const isPending = pendingHref === item.href && !isCurrent;
              const isActive = pendingHref ? pendingHref === item.href : isCurrent;
              const Icon = item.icon;

              return (
                <Link
                  key={item.name}
                  href={item.href}
                  prefetch={true}
                  onClick={() => {
                    if (item.href !== pathname) {
                      setPendingHref(item.href);
                    }
                    onClose?.();
                  }}
                  className={cn(
                    "flex items-center gap-3.5 px-4 py-3 rounded-2xl text-[13.5px] font-semibold transition-all group min-h-[44px]",
                    isActive
                      ? "bg-[#EEF4FF] text-[#1E50DE] font-bold shadow-xs"
                      : "text-slate-500 hover:text-[#2B3674] hover:bg-slate-50",
                    item.highlight && !isActive && "text-[#1E50DE]"
                  )}
                >
                  {isPending ? (
                    <Loader2 className="h-4.5 w-4.5 animate-spin text-[#1E50DE] shrink-0" />
                  ) : (
                    <Icon
                      className={cn(
                        "h-4.5 w-4.5 transition-colors shrink-0",
                        isActive
                          ? "text-[#1E50DE]"
                          : "text-slate-400 group-hover:text-[#1E50DE]",
                        item.highlight && !isActive && "text-[#1E50DE]"
                      )}
                    />
                  )}
                  <span className="truncate">{item.name}</span>
                </Link>
              );
            })}

          {/* Logout Action in Menu */}
          <button
            type="button"
            onClick={handleLogout}
            disabled={isLoggingOut}
            className="w-full flex items-center gap-3.5 px-4 py-3 rounded-2xl text-[13.5px] font-semibold text-slate-400 hover:text-rose-600 hover:bg-rose-50/60 transition-all group min-h-[44px] disabled:opacity-60"
          >
            {isLoggingOut ? (
              <Loader2 className="h-4.5 w-4.5 animate-spin text-rose-600 shrink-0" />
            ) : (
              <LogOut className="h-4.5 w-4.5 text-slate-400 group-hover:text-rose-600 transition-colors shrink-0" />
            )}
            <span className="truncate">{isLoggingOut ? "Logging out..." : "Logout"}</span>
          </button>
        </nav>

        {/* Doctor Profile Footer Card */}
        <div className="p-4 border-t border-[#F0F4FA] bg-slate-50/70 shrink-0">
          <Link
            href="/clinic"
            onClick={onClose}
            className="flex items-center gap-3 p-2 rounded-2xl hover:bg-white transition-all border border-transparent hover:border-slate-200 min-h-[44px]"
          >
            {doctorInfo?.avatar ? (
              <img
                src={doctorInfo.avatar}
                alt={doctorInfo.doctorName || "Doctor Avatar"}
                className="h-10 w-10 rounded-full object-cover shrink-0 border border-slate-200 shadow-sm bg-white"
              />
            ) : (
              <div className="h-10 w-10 rounded-full bg-gradient-to-tr from-[#1E50DE] to-blue-400 text-white font-bold flex items-center justify-center text-xs shrink-0 shadow-sm">
                DR
              </div>
            )}
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold text-[#2B3674] truncate">
                {doctorInfo?.doctorName || "Dr. Homeopath"}
              </p>
              <div className="flex items-center gap-1.5 min-w-0">
                {doctorInfo?.clinicLogo ? (
                  <img
                    src={doctorInfo.clinicLogo}
                    alt={doctorInfo.clinicName || "Clinic Logo"}
                    className="h-4 w-4 rounded object-contain shrink-0 bg-white border border-slate-200"
                  />
                ) : null}
                <p className="text-[11px] text-slate-400 truncate font-medium">
                  {doctorInfo?.clinicName || "HomeoRx Clinic"}
                </p>
              </div>
            </div>
          </Link>
        </div>
      </aside>
    </>
  );
}
