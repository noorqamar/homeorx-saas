import { Card, CardContent } from "@/components/ui/card";

export default function RepertoryLoading() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-12 w-72 rounded-lg bg-slate-200" />
      <Card>
        <CardContent className="p-4 space-y-3">
          <div className="h-10 w-full rounded-lg bg-slate-100" />
          <div className="flex gap-2">
            <div className="h-7 w-24 rounded-full bg-slate-200" />
            <div className="h-7 w-32 rounded-full bg-slate-100" />
            <div className="h-7 w-32 rounded-full bg-slate-100" />
          </div>
        </CardContent>
      </Card>
      <div className="space-y-3">
        {[1, 2, 3, 4].map((i) => (
          <Card key={i}>
            <CardContent className="p-4 h-24 bg-slate-50" />
          </Card>
        ))}
      </div>
    </div>
  );
}
