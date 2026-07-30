import type { DashboardMetric, MetricTone } from "@/lib/mock-data"
import { cn } from "@/lib/utils"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

const toneClasses: Record<
  MetricTone,
  { marker: string; helper: string; surface: string }
> = {
  neutral: {
    marker: "bg-slate-700",
    helper: "text-slate-600",
    surface: "border-l-slate-600",
  },
  deadline: {
    marker: "bg-amber-500",
    helper: "text-amber-700",
    surface: "border-l-amber-500",
  },
  risk: {
    marker: "bg-red-600",
    helper: "text-red-700",
    surface: "border-l-red-600",
  },
  approval: {
    marker: "bg-emerald-600",
    helper: "text-emerald-700",
    surface: "border-l-emerald-600",
  },
}

export function MetricCard({ metric }: { metric: DashboardMetric }) {
  const tone = toneClasses[metric.tone]

  return (
    <Card
      className={cn(
        "min-w-0 rounded-lg border border-zinc-200 border-l-2 bg-white shadow-xs ring-0",
        tone.surface
      )}
      size="sm"
    >
      <CardHeader className="px-4 pb-0">
        <div className="flex items-start justify-between gap-3">
          <CardTitle className="truncate text-xs font-semibold uppercase tracking-normal text-zinc-500">
            {metric.label}
          </CardTitle>
          <span
            aria-hidden="true"
            className={cn("mt-1 size-2 rounded-full", tone.marker)}
          />
        </div>
      </CardHeader>
      <CardContent className="px-4 pt-2">
        <div className="text-[1.7rem] font-semibold leading-none tracking-normal text-zinc-950">
          {metric.value}
        </div>
        <p className="mt-2 min-h-10 text-xs leading-5 text-zinc-500">
          {metric.detail}
        </p>
        <p className={cn("mt-1 text-xs font-medium leading-5", tone.helper)}>
          {metric.helper}
        </p>
      </CardContent>
    </Card>
  )
}
