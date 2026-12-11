"use client"

import Link from "next/link"
import { useMemo } from "react"
import {
  AlertTriangleIcon,
  BriefcaseBusinessIcon,
  CalendarClockIcon,
  SendIcon,
} from "lucide-react"

import { useComplianceDocuments, useOpportunities } from "@/lib/data"
import {
  buildWorkspaceReport,
  type ReportBar,
  type ReportTone,
} from "@/lib/workspace-reports"
import { cn } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { getToday } from "@/components/opportunities/opportunity-utils"

const barToneStyles: Record<ReportTone, string> = {
  neutral: "bg-slate-400",
  info: "bg-blue-500",
  success: "bg-emerald-600",
  warning: "bg-amber-500",
  danger: "bg-red-600",
}

const deadlineDateFormatter = new Intl.DateTimeFormat("en-NG", {
  day: "2-digit",
  month: "short",
  year: "numeric",
})

export function ReportsClient() {
  const today = useMemo(() => getToday(), [])
  const { state: opportunityState, isHydrated: opportunitiesHydrated } =
    useOpportunities()
  const { state: complianceState, isHydrated: complianceHydrated } =
    useComplianceDocuments()
  const report = useMemo(
    () =>
      buildWorkspaceReport({
        opportunities: opportunityState.opportunities,
        documents: complianceState.documents,
        today,
      }),
    [complianceState.documents, opportunityState.opportunities, today]
  )

  if (!opportunitiesHydrated || !complianceHydrated) {
    return <ReportsSkeleton />
  }

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <section className="flex min-w-0 flex-col gap-3 border-b border-zinc-200 pb-4">
        <p className="text-xs font-semibold uppercase tracking-normal text-amber-700">
          Reporting
        </p>
        <h1 className="text-2xl font-semibold tracking-normal text-zinc-950 sm:text-[1.9rem]">
          Reports
        </h1>
        <p className="max-w-3xl text-sm leading-6 text-zinc-600">
          Read-only summaries computed from current opportunities and
          compliance documents. The values update as the workspace changes.
        </p>
      </section>

      <section
        aria-label="Report summary"
        className="grid min-w-0 gap-3 sm:grid-cols-2 xl:grid-cols-4"
      >
        <ReportStatCard
          label="Total opportunities"
          value={report.totalOpportunities}
          helper={`${report.activeOpportunities} active`}
          icon={BriefcaseBusinessIcon}
          tone="neutral"
        />
        <ReportStatCard
          label="Submitted"
          value={report.submittedCount}
          helper={`${report.submittedShare}% of the pipeline`}
          icon={SendIcon}
          tone="success"
        />
        <ReportStatCard
          label="Upcoming deadlines"
          value={report.upcomingDeadlines.length}
          helper="Active bids due in the next 30 days"
          icon={CalendarClockIcon}
          tone="info"
        />
        <ReportStatCard
          label="Compliance issues"
          value={report.complianceIssues}
          helper="Expired or expiring within 30 days"
          icon={AlertTriangleIcon}
          tone={report.complianceIssues > 0 ? "danger" : "neutral"}
        />
      </section>

      <section className="grid min-w-0 gap-4 xl:grid-cols-2">
        <Card className="min-w-0 rounded-lg border border-zinc-200 bg-white shadow-xs ring-0">
          <CardHeader className="border-b border-zinc-200 px-4 py-4">
            <CardTitle className="text-base font-semibold tracking-normal text-zinc-950">
              Opportunities by stage
            </CardTitle>
            <CardDescription className="mt-1 text-sm text-zinc-500">
              Count of tenders in each workflow stage. Stages with no records
              are hidden.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-4">
            <ReportBarList
              label="Opportunities by stage"
              bars={report.stageBars}
              emptyMessage="No opportunities yet. Add a tender to start the pipeline."
            />
          </CardContent>
        </Card>

        <Card className="min-w-0 rounded-lg border border-zinc-200 bg-white shadow-xs ring-0">
          <CardHeader className="border-b border-zinc-200 px-4 py-4">
            <CardTitle className="text-base font-semibold tracking-normal text-zinc-950">
              Submission status
            </CardTitle>
            <CardDescription className="mt-1 text-sm text-zinc-500">
              Submitted records against the rest of the pipeline.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-4">
            <p className="mb-4 text-sm text-zinc-600">
              <span className="text-2xl font-semibold tabular-nums text-zinc-950">
                {report.submittedShare}%
              </span>{" "}
              of {report.totalOpportunities} opportunities are submitted.
            </p>
            <ReportBarList
              label="Submitted and not submitted opportunities"
              bars={report.submissionBars}
              emptyMessage="No opportunities yet."
              showZeroRows
            />
          </CardContent>
        </Card>

        <Card className="min-w-0 rounded-lg border border-zinc-200 bg-white shadow-xs ring-0">
          <CardHeader className="border-b border-zinc-200 px-4 py-4">
            <CardTitle className="text-base font-semibold tracking-normal text-zinc-950">
              Compliance documents by status
            </CardTitle>
            <CardDescription className="mt-1 text-sm text-zinc-500">
              Expired, expiring within 30 days, valid and missing evidence.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-4">
            <ReportBarList
              label="Compliance documents by status"
              bars={report.complianceBars}
              emptyMessage="No compliance documents yet. Add evidence in the vault."
              showZeroRows
            />
          </CardContent>
        </Card>

        <Card className="min-w-0 rounded-lg border border-zinc-200 bg-white shadow-xs ring-0">
          <CardHeader className="border-b border-zinc-200 px-4 py-4">
            <CardTitle className="text-base font-semibold tracking-normal text-zinc-950">
              Upcoming deadlines
            </CardTitle>
            <CardDescription className="mt-1 text-sm text-zinc-500">
              Active opportunities with a deadline in the next 30 days, soonest
              first.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-4">
            {report.upcomingDeadlines.length === 0 ? (
              <p className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-4 text-sm leading-6 text-zinc-600">
                No active deadline falls in the next 30 days.
              </p>
            ) : (
              <ul className="divide-y divide-zinc-200">
                {report.upcomingDeadlines.map((deadline) => (
                  <li
                    key={deadline.id}
                    className="flex min-w-0 flex-col gap-1 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between sm:gap-3"
                  >
                    <div className="min-w-0">
                      <Link
                        href={deadline.href}
                        className="block truncate text-sm font-medium text-zinc-900 underline-offset-2 hover:underline"
                      >
                        {deadline.title}
                      </Link>
                      <p className="mt-0.5 truncate text-xs text-zinc-500">
                        {deadline.agency} · {deadline.stage}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2 text-xs">
                      <span className="tabular-nums text-zinc-700">
                        {deadlineDateFormatter.format(
                          new Date(`${deadline.deadline}T00:00:00`)
                        )}
                      </span>
                      <Badge
                        variant="outline"
                        className={cn(
                          "rounded-md font-medium",
                          deadline.daysUntil <= 7
                            ? "border-red-200 bg-red-50 text-red-700"
                            : "border-amber-200 bg-amber-50 text-amber-800"
                        )}
                      >
                        {deadline.daysUntil === 0
                          ? "Due today"
                          : `${deadline.daysUntil}d`}
                      </Badge>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </section>
    </div>
  )
}

function ReportBarList({
  label,
  bars,
  emptyMessage,
  showZeroRows = false,
}: {
  label: string
  bars: readonly ReportBar[]
  emptyMessage: string
  showZeroRows?: boolean
}) {
  const visibleBars = showZeroRows
    ? bars
    : bars.filter((bar) => bar.count > 0)
  const total = bars.reduce((sum, bar) => sum + bar.count, 0)

  if (visibleBars.length === 0 || total === 0) {
    return (
      <p className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-4 text-sm leading-6 text-zinc-600">
        {emptyMessage}
      </p>
    )
  }

  return (
    <ul aria-label={label} className="space-y-3">
      {visibleBars.map((bar) => (
        <li key={bar.id}>
          <div className="flex min-w-0 items-baseline justify-between gap-3">
            <span className="min-w-0 truncate text-sm text-zinc-700">
              {bar.label}
            </span>
            <span className="shrink-0 text-sm font-semibold tabular-nums text-zinc-900">
              {bar.count}
              <span className="ml-1 text-xs font-normal text-zinc-500">
                ({bar.share}%)
              </span>
            </span>
          </div>
          <div
            aria-hidden="true"
            className="mt-1.5 h-2 overflow-hidden rounded-full bg-zinc-100"
          >
            <div
              className={cn("h-full rounded-full", barToneStyles[bar.tone])}
              style={{ width: `${bar.share}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  )
}

function ReportStatCard({
  label,
  value,
  helper,
  icon: Icon,
  tone,
}: {
  label: string
  value: number
  helper: string
  icon: typeof BriefcaseBusinessIcon
  tone: "neutral" | "success" | "danger" | "info"
}) {
  return (
    <Card className="min-w-0 rounded-lg border border-zinc-200 bg-white shadow-xs ring-0">
      <CardHeader className="flex-row items-start justify-between gap-3 space-y-0 p-4">
        <div className="min-w-0">
          <CardDescription className="text-xs font-semibold uppercase text-zinc-500">
            {label}
          </CardDescription>
          <CardTitle
            className={cn(
              "mt-2 text-2xl font-semibold tabular-nums tracking-normal",
              tone === "success" && "text-emerald-700",
              tone === "danger" && "text-red-700",
              tone === "info" && "text-blue-700",
              tone === "neutral" && "text-zinc-950"
            )}
          >
            {value}
          </CardTitle>
          <p className="mt-1 line-clamp-2 text-xs leading-5 text-zinc-500">
            {helper}
          </p>
        </div>
        <span
          aria-hidden="true"
          className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700"
        >
          <Icon className="size-4" />
        </span>
      </CardHeader>
    </Card>
  )
}

function ReportsSkeleton() {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Skeleton className="h-24 w-full rounded-lg" />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {["one", "two", "three", "four"].map((key) => (
          <Skeleton key={key} className="h-28 rounded-lg" />
        ))}
      </div>
      <div className="grid gap-4 xl:grid-cols-2">
        {["one", "two", "three", "four"].map((key) => (
          <Skeleton key={key} className="h-64 rounded-lg" />
        ))}
      </div>
    </div>
  )
}
