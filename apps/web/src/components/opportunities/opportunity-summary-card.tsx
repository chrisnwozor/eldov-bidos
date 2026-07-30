import type { LucideIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

type OpportunitySummaryTone = "neutral" | "deadline" | "attention" | "submitted"

const toneClasses: Record<
  OpportunitySummaryTone,
  { icon: string; marker: string; surface: string; helper: string }
> = {
  neutral: {
    icon: "bg-slate-100 text-slate-700",
    marker: "bg-slate-700",
    surface: "border-l-slate-600",
    helper: "text-slate-600",
  },
  deadline: {
    icon: "bg-amber-50 text-amber-700",
    marker: "bg-amber-500",
    surface: "border-l-amber-500",
    helper: "text-amber-700",
  },
  attention: {
    icon: "bg-red-50 text-red-700",
    marker: "bg-red-600",
    surface: "border-l-red-600",
    helper: "text-red-700",
  },
  submitted: {
    icon: "bg-emerald-50 text-emerald-700",
    marker: "bg-emerald-600",
    surface: "border-l-emerald-600",
    helper: "text-emerald-700",
  },
}

export type OpportunitySummaryCardData = {
  id: string
  label: string
  value: number
  helper: string
  tone: OpportunitySummaryTone
  icon: LucideIcon
}

export function OpportunitySummaryCard({
  metric,
}: {
  metric: OpportunitySummaryCardData
}) {
  const tone = toneClasses[metric.tone]
  const Icon = metric.icon

  return (
    <Card
      className={cn(
        "min-w-0 rounded-lg border border-zinc-200 border-l-2 bg-white shadow-xs ring-0",
        tone.surface
      )}
      size="sm"
    >
      <CardHeader className="px-4 pb-0">
        <div className="flex min-w-0 items-start justify-between gap-3">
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
        <div className="flex min-w-0 items-center gap-3">
          <span
            aria-hidden="true"
            className={cn(
              "flex size-8 shrink-0 items-center justify-center rounded-lg",
              tone.icon
            )}
          >
            <Icon className="size-4" />
          </span>
          <div className="min-w-0">
            <div className="text-[1.6rem] font-semibold leading-none tracking-normal text-zinc-950">
              {metric.value}
            </div>
            <p className={cn("mt-1 truncate text-xs font-medium", tone.helper)}>
              {metric.helper}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
