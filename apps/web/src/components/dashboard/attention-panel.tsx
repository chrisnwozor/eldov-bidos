import Link from "next/link"
import {
  AlertTriangleIcon,
  ArrowRightIcon,
  CalendarClockIcon,
  Clock3Icon,
  FileWarningIcon,
} from "lucide-react"

import type { AttentionItem, AttentionTone } from "@/lib/data"
import { cn } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

const dateFormatter = new Intl.DateTimeFormat("en-NG", {
  day: "2-digit",
  month: "short",
  year: "numeric",
})

const toneStyles: Record<
  AttentionTone,
  { badge: string; marker: string; icon: string }
> = {
  critical: {
    badge: "border-red-200 bg-red-50 text-red-700",
    marker: "bg-red-600",
    icon: "text-red-600",
  },
  warning: {
    badge: "border-amber-200 bg-amber-50 text-amber-800",
    marker: "bg-amber-500",
    icon: "text-amber-600",
  },
  review: {
    badge: "border-blue-200 bg-blue-50 text-blue-800",
    marker: "bg-blue-600",
    icon: "text-blue-600",
  },
}

type AttentionPanelProps = {
  title: string
  description: string
  items: readonly AttentionItem[]
  variant: "deadline" | "compliance"
}

export function AttentionPanel({
  title,
  description,
  items,
  variant,
}: AttentionPanelProps) {
  const HeaderIcon = variant === "deadline" ? Clock3Icon : FileWarningIcon

  return (
    <Card className="min-w-0 rounded-lg border border-zinc-200 bg-white shadow-xs ring-0">
      <CardHeader className="border-b border-zinc-200 px-4 py-4">
        <div className="flex min-w-0 items-start gap-3">
          <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg border border-zinc-200 bg-zinc-50">
            <HeaderIcon aria-hidden="true" className="size-4 text-zinc-700" />
          </div>
          <div className="min-w-0">
            <CardTitle className="text-base font-semibold tracking-normal text-zinc-950">
              {title}
            </CardTitle>
            <CardDescription className="mt-1 text-sm text-zinc-500">
              {description}
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        <ul className="divide-y divide-zinc-200">
          {items.map((item) => {
            const tone = toneStyles[item.tone]

            return (
              <li
                key={item.id}
                className="grid min-w-0 gap-3 px-4 py-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center"
              >
                <div className="flex min-w-0 gap-3">
                  <span
                    aria-hidden="true"
                    className={cn("mt-2 size-2 rounded-full", tone.marker)}
                  />
                  <div className="min-w-0">
                    <div className="flex min-w-0 flex-wrap items-center gap-2">
                      <p className="min-w-0 truncate font-medium leading-5 text-zinc-950">
                        {item.title}
                      </p>
                      <Badge
                        variant="outline"
                        className={cn("rounded-md font-medium", tone.badge)}
                      >
                        {item.status}
                      </Badge>
                    </div>
                    <p className="mt-1 text-sm leading-5 text-zinc-600">
                      {item.description}
                    </p>
                    <div className="mt-2 flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-zinc-500">
                      <span className="inline-flex items-center gap-1.5">
                        <CalendarClockIcon
                          aria-hidden="true"
                          className={cn("size-3.5", tone.icon)}
                        />
                        {dateFormatter.format(new Date(`${item.dueDate}T00:00:00`))}
                      </span>
                      <span className="inline-flex min-w-0 items-center gap-1.5">
                        <AlertTriangleIcon
                          aria-hidden="true"
                          className={cn("size-3.5", tone.icon)}
                        />
                        <span className="truncate">{item.opportunity}</span>
                      </span>
                    </div>
                  </div>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  nativeButton={false}
                  aria-label={`${item.actionLabel} ${item.opportunity}`}
                  className="w-full justify-center rounded-lg bg-white sm:w-auto"
                  render={<Link href={item.href ?? "/opportunities"} />}
                >
                  {item.actionLabel}
                  <ArrowRightIcon aria-hidden="true" />
                </Button>
              </li>
            )
          })}
        </ul>
      </CardContent>
    </Card>
  )
}
