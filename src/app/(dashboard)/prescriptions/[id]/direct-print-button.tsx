"use client";

import { useEffect } from "react";
import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";

/**
 * Triggers the browser print / Save-as-PDF dialog directly from the prescription view
 * without navigating to an intermediate print page.
 */
export function DirectPrintButton({ pdfBaseName }: { pdfBaseName?: string }) {
  useEffect(() => {
    if (pdfBaseName) {
      document.title = pdfBaseName;
    }
  }, [pdfBaseName]);

  const handlePrint = () => {
    if (pdfBaseName) {
      document.title = pdfBaseName;
    }
    window.print();
  };

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={handlePrint}
      className="text-xs font-semibold h-8 px-2.5 sm:px-3"
    >
      <Printer className="h-3.5 w-3.5 mr-1 sm:mr-1.5" />
      Print
    </Button>
  );
}
