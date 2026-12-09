"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useEffect, useRef } from "react";
import {
  Search,
  Plus,
  UserPlus,
  LogOut,
  ShieldCheck,
  Menu,
  Calendar,
  Loader2,
  FilePlus2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { getCurrentDoctor } from "@/app/actions/auth";
import {
  signOutFirebaseUser,
  clearPendingGoogleRedirect,
  consumePendingRedirectDestination,
} from "@/lib/firebase";

export function Topbar({
  onMenuClick,
  initialDoctor = null,
}: {
  onMenuClick?: () => void;
  initialDoctor?: any;
}) {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [mobileQuickAddOpen, setMobileQuickAddOpen] = useState(false);
  const quickAddRef = useRef<HTMLDivElement>(null);
  const [doctorInfo, setDoctorInfo] = useState<any>(initialDoctor);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  useEffect(() => {
    if (initialDoctor) {
      setDoctorInfo(initialDoctor);
    }
  }, [initialDoctor]);

  useEffect(() => {
    async function loadDoctor() {
      try {
        const doc = await getCurrentDoctor();
        if (doc) setDoctorInfo(doc);
      } catch (err) {
        console.error("Failed to load doctor in topbar:", err);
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

  useEffect(() => {
    if (!mobileQuickAddOpen) return;
    const handleOutside = (e: MouseEvent | TouchEvent) => {
      if (quickAddRef.current && !quickAddRef.current.contains(e.target as Node)) {
        setMobileQuickAddOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileQuickAddOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("touchstart", handleOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("touchstart", handleOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, [mobileQuickAddOpen]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/patients?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  const handleLogout = async () => {
    if (isLoggingOut) return;
    if (confirm("Are you sure you want to log out of HomeoRx?")) {
      setIsLoggingOut(true);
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

  const isSuperAdmin = doctorInfo?.role === "SUPER_ADMIN";

  const todayFormatted = new Date().toLocaleDateString("en-US", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  return (
    <header className="border-b border-[#E6ECF5] bg-white/95 backdrop-blur-md sticky top-0 z-30 no-print">
      <div className="h-16 sm:h-20 px-2.5 sm:px-6 lg:px-8 flex items-center justify-between gap-2 sm:gap-3">
        <div className="flex items-center gap-1.5 sm:gap-3 flex-1 min-w-0 max-w-xl">
          {onMenuClick && (
            <button
              type="button"
              onClick={onMenuClick}
              className="md:hidden p-2 rounded-2xl text-slate-600 hover:text-[#1E50DE] hover:bg-blue-50 active:scale-95 min-h-[44px] min-w-[44px] flex items-center justify-center transition-all shrink-0"
              aria-label="Open Navigation Menu"
            >
              <Menu className="h-5 w-5" />
            </button>
          )}

          <Link href="/" className="md:hidden flex items-center shrink-0 pr-1">
            <span className="font-extrabold text-base sm:text-lg tracking-tight text-[#2B3674]">
              Homeo<span className="text-[#1E50DE]">Rx</span>
            </span>
          </Link>

          <form onSubmit={handleSearch} className="hidden sm:block flex-1 min-w-0">
            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search Patients..."
                className="w-full pl-10 pr-4 py-2.5 text-sm bg-[#F4F7FC] border border-transparent hover:border-slate-200 focus:border-[#1E50DE] focus:bg-white rounded-2xl text-[#2B3674] placeholder:text-slate-400 transition-all focus:outline-none focus:ring-2 focus:ring-blue-100 font-medium"
              />
            </div>
          </form>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setMobileSearchOpen((v) => !v)}
            className="sm:hidden p-2 rounded-2xl text-slate-500 hover:text-[#1E50DE] hover:bg-blue-50 min-h-[44px] min-w-[44px] flex items-center justify-center transition-colors"
            aria-label="Toggle Patient Search"
            aria-expanded={mobileSearchOpen}
          >
            <Search className="h-4 w-4" />
          </button>

          <div className="hidden xl:flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-[#F4F7FC] text-[#2B3674] text-xs font-semibold">
            <Calendar className="h-3.5 w-3.5 text-[#1E50DE]" />
            <span>{todayFormatted}</span>
          </div>

          {isSuperAdmin && (
            <Link
              href="/admin"
              className="hidden lg:flex items-center gap-1.5 px-3 py-1.5 rounded-2xl bg-amber-50 text-amber-900 text-xs font-bold border border-amber-200"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-amber-600" />
              <span>Super Admin</span>
            </Link>
          )}

          <Link href="/patients/new" className="hidden md:inline-block">
            <Button
              variant="outline"
              size="sm"
              className="h-10 px-3.5 rounded-2xl border-slate-200 text-slate-700 hover:bg-slate-50 font-bold text-xs shadow-xs"
            >
              <UserPlus className="h-4 w-4 mr-1.5 text-slate-400" />
              <span>New Patient</span>
            </Button>
          </Link>

          {/* Mobile Quick-Add Menu (+ Rx -> Add Prescription / Add Patient) */}
          <div ref={quickAddRef} className="relative md:hidden">
            <Button
              type="button"
              size="sm"
              aria-haspopup="menu"
              aria-expanded={mobileQuickAddOpen}
              aria-label="Add Prescription or Patient"
              onClick={() => setMobileQuickAddOpen((v) => !v)}
              className="min-h-[44px] h-10 px-3 rounded-2xl bg-[#1E50DE] hover:bg-blue-700 text-white font-bold text-xs shadow-[0_4px_16px_rgba(30,80,222,0.35)] transition-all"
            >
              <Plus className="h-4 w-4 mr-1" />
              <span>Rx</span>
            </Button>

            {mobileQuickAddOpen && (
              <div
                role="menu"
                className="absolute right-0 mt-2 w-48 rounded-2xl bg-white border border-slate-200 shadow-xl py-1.5 z-50 animate-in fade-in zoom-in-95 duration-150"
              >
                <Link
                  href="/prescriptions/new"
                  role="menuitem"
                  onClick={() => setMobileQuickAddOpen(false)}
                  className="flex items-center gap-2.5 px-3.5 py-2.5 text-xs font-bold text-[#2B3674] hover:bg-blue-50 hover:text-[#1E50DE] transition-colors"
                >
                  <FilePlus2 className="h-4 w-4 text-[#1E50DE] shrink-0" />
                  <span>Add Prescription</span>
                </Link>
                <Link
                  href="/patients/new"
                  role="menuitem"
                  onClick={() => setMobileQuickAddOpen(false)}
                  className="flex items-center gap-2.5 px-3.5 py-2.5 text-xs font-bold text-[#2B3674] hover:bg-blue-50 hover:text-[#1E50DE] transition-colors border-t border-slate-100"
                >
                  <UserPlus className="h-4 w-4 text-emerald-600 shrink-0" />
                  <span>Add Patient</span>
                </Link>
              </div>
            )}
          </div>

          {/* Desktop Direct New Prescription Button */}
          <Link href="/prescriptions/new" className="hidden md:inline-block">
            <Button
              size="sm"
              className="h-10 px-4 rounded-2xl bg-[#1E50DE] hover:bg-blue-700 text-white font-bold text-sm shadow-[0_4px_16px_rgba(30,80,222,0.35)] transition-all"
            >
              <Plus className="h-4 w-4 mr-1.5" />
              <span>New Prescription</span>
            </Button>
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            disabled={isLoggingOut}
            title="Sign Out"
            aria-label="Sign Out"
            className="p-2.5 rounded-2xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center disabled:opacity-60"
          >
            {isLoggingOut ? (
              <Loader2 className="h-4 w-4 animate-spin text-rose-600" />
            ) : (
              <LogOut className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      {/* Expandable Mobile Search Bar (< 640px) */}
      {mobileSearchOpen && (
        <form onSubmit={handleSearch} className="sm:hidden px-3 pb-3 pt-0.5">
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              autoFocus
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Patients by name, ID, or phone..."
              className="w-full pl-10 pr-20 py-2.5 text-sm bg-[#F4F7FC] border border-slate-200 focus:border-[#1E50DE] focus:bg-white rounded-2xl text-[#2B3674] placeholder:text-slate-400 focus:outline-none"
            />
            <button
              type="submit"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 px-3 py-1.5 rounded-xl bg-[#1E50DE] text-white text-xs font-bold"
            >
              Go
            </button>
          </div>
        </form>
      )}
    </header>
  );
}
