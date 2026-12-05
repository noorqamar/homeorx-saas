"use client";

import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";

/**
 * Triggers the browser print / Save-as-PDF dialog directly from the prescription view
 * without navigating to an intermediate print page.
 */
export function DirectPrintButton() {
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={() => window.print()}
      className="text-xs font-semibold"
    >
      <Printer className="h-3.5 w-3.5 mr-1.5" />
      Print
    </Button>
  );
}
