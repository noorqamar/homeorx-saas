"use client";

import type { PrescriptionLayoutId } from "./template-presets";

/**
 * Crisp miniature structural preview for each of the 5 prescription layouts.
 * Shows the distinct structural geometry, palette, and typography style of each layout.
 */
export function LayoutThumbnailPreview({
  layoutId,
}: {
  layoutId: PrescriptionLayoutId;
}) {
  if (layoutId === "classic-blue") {
    return (
      <div className="w-full aspect-[3/4] rounded-lg border border-slate-300 bg-white p-2 flex flex-col justify-between shadow-2xs overflow-hidden">
        {/* 3-col header */}
        <div className="border-b border-slate-700 pb-1.5 flex items-center justify-between gap-1">
          <div className="space-y-0.5 flex-1">
            <div className="h-1.5 w-10 bg-emerald-900 rounded-xs" />
            <div className="h-1 w-7 bg-slate-400 rounded-xs" />
          </div>
          <div className="h-4 w-4 rounded-full bg-slate-100 border border-slate-300 shrink-0" />
          <div className="space-y-0.5 flex-1 flex flex-col items-end">
            <div className="h-1.5 w-9 bg-slate-800 rounded-xs" />
            <div className="h-1 w-6 bg-slate-400 rounded-xs" />
          </div>
        </div>
        {/* 2-col patient & complaints */}
        <div className="grid grid-cols-12 gap-1 my-1">
          <div className="col-span-5 rounded-sm border border-slate-300 overflow-hidden">
            <div className="h-1.5 bg-[#0f2d59]" />
            <div className="p-1 space-y-0.5">
              <div className="h-1 w-full bg-slate-200 rounded-xs" />
              <div className="h-1 w-3/4 bg-slate-200 rounded-xs" />
            </div>
          </div>
          <div className="col-span-7 rounded-sm border border-slate-300 overflow-hidden">
            <div className="h-1.5 bg-[#0f2d59]" />
            <div className="p-1 space-y-0.5">
              <div className="h-1 w-4/5 bg-slate-200 rounded-xs" />
              <div className="h-1 w-2/3 bg-slate-200 rounded-xs" />
            </div>
          </div>
        </div>
        {/* 7/5 Rx & Modalities */}
        <div className="grid grid-cols-12 gap-1 flex-1">
          <div className="col-span-7 rounded-sm border border-[#0f2d59] overflow-hidden flex flex-col">
            <div className="h-2 bg-[#0f2d59] px-1 flex items-center">
              <div className="h-1 w-6 bg-amber-300 rounded-xs" />
            </div>
            <div className="p-1 space-y-1 flex-1">
              <div className="h-1.5 w-4/5 bg-blue-100 rounded-xs" />
              <div className="h-1 w-3/5 bg-slate-200 rounded-xs" />
              <div className="h-1.5 w-3/4 bg-blue-100 rounded-xs mt-1" />
            </div>
          </div>
          <div className="col-span-5 space-y-1">
            <div className="h-5 rounded-sm border border-slate-300 bg-white p-0.5">
              <div className="h-1 w-6 bg-rose-400 rounded-xs" />
            </div>
            <div className="h-5 rounded-sm border border-slate-300 bg-white p-0.5">
              <div className="h-1 w-6 bg-emerald-500 rounded-xs" />
            </div>
          </div>
        </div>
        {/* Footer dual bar */}
        <div className="pt-1 border-t border-slate-700 mt-1">
          <div className="h-1 w-full rounded-full overflow-hidden flex">
            <div className="w-1/3 bg-emerald-800" />
            <div className="w-1/3 bg-[#0f2d59]" />
            <div className="w-1/3 bg-teal-600" />
          </div>
        </div>
      </div>
    );
  }

  if (layoutId === "elegant-green") {
    return (
      <div className="w-full aspect-[3/4] rounded-lg border border-emerald-200 bg-white p-2 flex flex-col justify-between shadow-2xs overflow-hidden">
        {/* Botanical top banner */}
        <div className="rounded-md bg-emerald-800 p-1.5 flex items-center justify-between text-white">
          <div className="flex items-center gap-1">
            <div className="h-3.5 w-3.5 rounded-full bg-emerald-100/20 border border-emerald-300/60" />
            <div className="space-y-0.5">
              <div className="h-1.5 w-10 bg-white rounded-xs" />
              <div className="h-1 w-7 bg-emerald-200 rounded-xs" />
            </div>
          </div>
          <div className="h-2.5 w-7 rounded-sm bg-emerald-700 border border-emerald-400/40" />
        </div>
        {/* Horizontal patient strip */}
        <div className="rounded-sm bg-emerald-50/80 border border-emerald-200 px-1.5 py-1 flex items-center justify-between my-1">
          <div className="h-1 w-8 bg-emerald-900 rounded-xs" />
          <div className="h-1 w-5 bg-emerald-700 rounded-xs" />
          <div className="h-1 w-6 bg-emerald-700 rounded-xs" />
        </div>
        {/* Clinical picture + Rx list */}
        <div className="space-y-1 flex-1">
          <div className="grid grid-cols-2 gap-1">
            <div className="h-4 rounded-sm border-l-2 border-emerald-600 bg-emerald-50/40 p-0.5" />
            <div className="h-4 rounded-sm border-l-2 border-emerald-600 bg-emerald-50/40 p-0.5" />
          </div>
          <div className="rounded-sm border border-emerald-200 p-1 space-y-1 flex-1">
            <div className="flex items-center justify-between">
              <div className="h-1.5 w-11 bg-emerald-800 rounded-xs" />
              <div className="h-1.5 w-4 bg-emerald-100 rounded-xs" />
            </div>
            <div className="h-1 w-full bg-slate-200 rounded-xs" />
            <div className="flex items-center justify-between pt-0.5">
              <div className="h-1.5 w-10 bg-emerald-800 rounded-xs" />
              <div className="h-1.5 w-4 bg-emerald-100 rounded-xs" />
            </div>
          </div>
        </div>
        {/* Botanical footer */}
        <div className="border-t border-emerald-300 pt-1 flex items-center justify-between">
          <div className="h-1 w-10 bg-slate-300 rounded-xs" />
          <div className="h-1.5 w-7 bg-emerald-700 rounded-xs" />
        </div>
      </div>
    );
  }

  if (layoutId === "modern-purple") {
    return (
      <div className="w-full aspect-[3/4] rounded-lg border border-violet-200 bg-white p-2 flex flex-col justify-between shadow-2xs overflow-hidden">
        {/* Asymmetric split header */}
        <div className="flex items-stretch justify-between gap-1 pb-1.5 border-b border-violet-200">
          <div className="border-l-2 border-violet-600 pl-1.5 space-y-0.5 flex-1">
            <div className="h-1.5 w-11 bg-violet-900 rounded-xs" />
            <div className="h-1 w-8 bg-slate-400 rounded-xs" />
          </div>
          <div className="rounded-md bg-violet-700 px-1.5 py-1 flex flex-col items-end justify-center">
            <div className="h-1.5 w-8 bg-white rounded-xs" />
            <div className="h-1 w-5 bg-violet-200 rounded-xs mt-0.5" />
          </div>
        </div>
        {/* 3-tile patient bento */}
        <div className="grid grid-cols-3 gap-1 my-1">
          <div className="h-4 rounded-md bg-violet-50 border border-violet-200 p-0.5" />
          <div className="h-4 rounded-md bg-violet-50 border border-violet-200 p-0.5" />
          <div className="h-4 rounded-md bg-violet-50 border border-violet-200 p-0.5" />
        </div>
        {/* Medicine cards */}
        <div className="space-y-1 flex-1">
          <div className="rounded-md border border-violet-200 bg-white p-1 shadow-2xs">
            <div className="flex justify-between">
              <div className="h-1.5 w-10 bg-violet-900 rounded-xs" />
              <div className="h-1.5 w-4 bg-violet-600 rounded-full" />
            </div>
            <div className="h-1 w-4/5 bg-slate-200 rounded-xs mt-1" />
          </div>
          <div className="rounded-md border border-violet-200 bg-white p-1 shadow-2xs">
            <div className="flex justify-between">
              <div className="h-1.5 w-9 bg-violet-900 rounded-xs" />
              <div className="h-1.5 w-4 bg-violet-600 rounded-full" />
            </div>
            <div className="h-1 w-3/4 bg-slate-200 rounded-xs mt-1" />
          </div>
        </div>
        {/* Purple footer */}
        <div className="border-t border-violet-200 pt-1 flex items-center justify-between">
          <div className="h-1 w-12 bg-violet-200 rounded-xs" />
          <div className="h-1.5 w-7 bg-violet-700 rounded-xs" />
        </div>
      </div>
    );
  }

  if (layoutId === "luxury-gold") {
    return (
      <div className="w-full aspect-[3/4] rounded-lg border-2 border-double border-amber-600 bg-[#fffdf7] p-2 flex flex-col justify-between shadow-2xs overflow-hidden">
        {/* Centered ceremonial crest header */}
        <div className="text-center border-b border-amber-500/60 pb-1.5 space-y-0.5 flex flex-col items-center">
          <div className="h-3 w-3 rounded-full border border-amber-600 bg-amber-100/60" />
          <div className="h-1.5 w-14 bg-red-900 rounded-xs" />
          <div className="h-1 w-9 bg-amber-700 rounded-xs" />
        </div>
        {/* Gold ledger patient bar */}
        <div className="border-y border-amber-400/70 py-1 my-1 flex items-center justify-between">
          <div className="h-1 w-9 bg-stone-700 rounded-xs" />
          <div className="h-1 w-6 bg-amber-800 rounded-xs" />
        </div>
        {/* Clinical + Rx with serif style */}
        <div className="space-y-1.5 flex-1">
          <div className="border-b border-amber-200 pb-1 space-y-0.5">
            <div className="h-1 w-8 bg-red-900 rounded-xs" />
            <div className="h-1 w-full bg-stone-200 rounded-xs" />
          </div>
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <div className="h-1.5 w-12 bg-stone-900 rounded-xs" />
              <div className="h-1.5 w-4 border border-amber-600 bg-amber-50 rounded-xs" />
            </div>
            <div className="h-1 w-4/5 bg-stone-200 rounded-xs" />
            <div className="flex items-center justify-between pt-0.5">
              <div className="h-1.5 w-10 bg-stone-900 rounded-xs" />
              <div className="h-1.5 w-4 border border-amber-600 bg-amber-50 rounded-xs" />
            </div>
          </div>
        </div>
        {/* Gold footer */}
        <div className="border-t border-amber-500/60 pt-1 flex items-center justify-between">
          <div className="h-1 w-10 bg-stone-400 rounded-xs" />
          <div className="h-1.5 w-7 bg-red-900 rounded-xs" />
        </div>
      </div>
    );
  }

  // Layout 5: Minimal Black & White
  return (
    <div className="w-full aspect-[3/4] rounded-lg border border-slate-900 bg-white p-2 flex flex-col justify-between shadow-2xs overflow-hidden">
      {/* Clean typographic header */}
      <div className="border-b border-slate-900 pb-1.5 flex items-center justify-between">
        <div className="space-y-0.5">
          <div className="h-1.5 w-12 bg-slate-900 rounded-xs" />
          <div className="h-1 w-8 bg-slate-400 rounded-xs" />
        </div>
        <div className="space-y-0.5 flex flex-col items-end">
          <div className="h-1.5 w-8 bg-slate-900 rounded-xs" />
          <div className="h-1 w-5 bg-slate-500 rounded-xs" />
        </div>
      </div>
      {/* Monochrome bordered patient row */}
      <div className="border border-slate-300 p-1 my-1 space-y-0.5">
        <div className="h-1 w-full bg-slate-300 rounded-xs" />
        <div className="h-1 w-3/4 bg-slate-200 rounded-xs" />
      </div>
      {/* Ruled Rx list */}
      <div className="space-y-1 flex-1">
        <div className="border-b border-slate-200 pb-1 space-y-0.5">
          <div className="flex justify-between">
            <div className="h-1.5 w-11 bg-slate-900 rounded-xs" />
            <div className="h-1.5 w-4 border border-slate-800 rounded-xs" />
          </div>
          <div className="h-1 w-4/5 bg-slate-200 rounded-xs" />
        </div>
        <div className="border-b border-slate-200 pb-1 space-y-0.5">
          <div className="flex justify-between">
            <div className="h-1.5 w-10 bg-slate-900 rounded-xs" />
            <div className="h-1.5 w-4 border border-slate-800 rounded-xs" />
          </div>
          <div className="h-1 w-3/4 bg-slate-200 rounded-xs" />
        </div>
      </div>
      {/* Minimal footer */}
      <div className="border-t border-slate-900 pt-1 flex items-center justify-between">
        <div className="h-1 w-10 bg-slate-400 rounded-xs" />
        <div className="h-1 w-7 bg-slate-900 rounded-xs" />
      </div>
    </div>
  );
}
