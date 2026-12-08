"use client";

import { useState, useTransition, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Search, Loader2 } from "lucide-react";

export interface RepertorySourceOption {
  id: string;
  label: string;
}

interface RepertoryControlsProps {
  query: string;
  section: string;
  source: string;
  sources: RepertorySourceOption[];
  sections: string[];
  children: ReactNode;
}

function buildRepertoryUrl(params: {
  source: string;
  section?: string;
  query?: string;
}): string {
  const qs = new URLSearchParams();
  if (params.source) qs.set("source", params.source);
  if (params.section && params.section !== "ALL") {
    qs.set("section", params.section);
  }
  if (params.query && params.query.trim().length > 0) {
    qs.set("q", params.query.trim());
  }
  const str = qs.toString();
  return str ? `/repertory?${str}` : "/repertory";
}

export function RepertoryControls({
  query,
  section,
  source,
  sources,
  sections,
  children,
}: RepertoryControlsProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [searchValue, setSearchValue] = useState(query);
  const [optimisticSource, setOptimisticSource] = useState<string | null>(null);
  const [optimisticSection, setOptimisticSection] = useState<string | null>(null);

  const activeSource = isPending && optimisticSource ? optimisticSource : source;
  const activeSection = isPending && optimisticSection ? optimisticSection : section;

  function navigate(nextSource: string, nextSection: string, nextQuery: string) {
    setOptimisticSource(nextSource);
    setOptimisticSection(nextSection);
    const url = buildRepertoryUrl({
      source: nextSource,
      section: nextSection,
      query: nextQuery,
    });
    startTransition(() => {
      router.push(url);
    });
  }

  function handleSourceClick(srcId: string) {
    if (srcId === activeSource && !isPending) return;
    const nextSection =
      section !== "ALL" && srcId !== "QUICK_PRESCRIBER" ? section : "ALL";
    navigate(srcId, nextSection, searchValue);
  }

  function handleSectionClick(sec: string) {
    if (sec === activeSection && !isPending) return;
    navigate(activeSource, sec, searchValue);
  }

  function handleSearchSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    navigate(activeSource, activeSection, searchValue);
  }

  function handleClear() {
    setSearchValue("");
    setOptimisticSource("ALL");
    setOptimisticSection("ALL");
    startTransition(() => {
      router.push("/repertory");
    });
  }

  return (
    <>
      <Card>
        <CardContent className="p-4 space-y-3">
          <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row items-center gap-3">
            <div className="relative flex-1 w-full">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                name="q"
                value={searchValue}
                onChange={(e) => setSearchValue(e.target.value)}
                placeholder="Search rubrics, symptoms, conditions or remedies..."
                className="w-full pl-9 pr-4 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <Button
                type="submit"
                variant="secondary"
                size="md"
                disabled={isPending}
                className="flex-1 sm:flex-initial"
              >
                {isPending ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                    Loading
                  </>
                ) : (
                  "Search"
                )}
              </Button>
              {(query || searchValue || source !== "ALL" || section !== "ALL") && (
                <Button
                  type="button"
                  variant="ghost"
                  size="md"
                  disabled={isPending}
                  onClick={handleClear}
                >
                  Clear
                </Button>
              )}
            </div>
          </form>

          {/* Source Filter Pills */}
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mr-1">
              Source:
            </span>
            {sources.map((src) => {
              const isSelected = activeSource === src.id;
              const isLoadingThis = isPending && optimisticSource === src.id;
              return (
                <button
                  key={src.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => handleSourceClick(src.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                    isSelected
                      ? "bg-slate-900 text-white"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  {isLoadingThis && <Loader2 className="h-3 w-3 animate-spin" />}
                  {src.label}
                </button>
              );
            })}
          </div>

          {/* Section / Category Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pt-1 pb-1">
            {sections.map((sec) => {
              const isSelected = activeSection === sec;
              return (
                <button
                  key={sec}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => handleSectionClick(sec)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                    isSelected
                      ? "bg-emerald-600 text-white"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  {sec}
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <div className={isPending ? "opacity-60 transition-opacity duration-150 pointer-events-none" : ""}>
        {children}
      </div>
    </>
  );
}
