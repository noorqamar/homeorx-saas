"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RefreshCw, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[HomeoRX Dashboard ErrorBoundary]", {
      digest: error?.digest,
      message: error?.message,
    });
  }, [error]);

  return (
    <div className="min-h-[60vh] flex items-center justify-center p-6">
      <div className="max-w-md w-full rounded-2xl border border-amber-200 bg-white p-6 shadow-md space-y-4 text-center">
        <div className="mx-auto h-12 w-12 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center">
          <AlertTriangle className="h-6 w-6" />
        </div>
        <div className="space-y-1.5">
          <h2 className="text-lg font-bold text-slate-900">
            Temporary Workspace Connection Issue
          </h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            The clinical database could not be reached for this request. Your saved patient records and prescriptions remain safe. Please retry in a moment.
          </p>
          {error?.digest && (
            <p className="text-[11px] font-mono text-slate-400 pt-1">
              Reference ID: {error.digest}
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
          <Button
            type="button"
            size="sm"
            onClick={() => reset()}
            className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs h-9 px-4"
          >
            <RefreshCw className="h-3.5 w-3.5 mr-1.5" />
            Retry Loading
          </Button>
          <Link href="/login">
            <Button variant="outline" size="sm" className="text-xs h-9 px-4">
              <ArrowLeft className="h-3.5 w-3.5 mr-1.5" />
              Back to Login
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
