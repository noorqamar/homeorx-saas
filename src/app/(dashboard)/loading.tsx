export default function DashboardLoading() {
  return (
    <div className="space-y-6 animate-pulse p-1">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="h-7 w-56 rounded-xl bg-slate-200/80" />
          <div className="h-4 w-80 rounded-lg bg-slate-100" />
        </div>
        <div className="h-10 w-36 rounded-xl bg-slate-200/70" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="h-28 rounded-2xl border border-slate-100 bg-white p-5 shadow-xs space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="h-4 w-24 rounded bg-slate-100" />
              <div className="h-8 w-8 rounded-xl bg-slate-100" />
            </div>
            <div className="h-7 w-16 rounded-lg bg-slate-200/70" />
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-xs space-y-4">
        <div className="h-5 w-44 rounded bg-slate-200/80" />
        <div className="space-y-3">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-12 w-full rounded-xl bg-slate-100/80" />
          ))}
        </div>
      </div>
    </div>
  );
}
