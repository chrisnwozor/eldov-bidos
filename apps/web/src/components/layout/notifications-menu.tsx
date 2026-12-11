"use client"

import Link from "next/link"
import { useMemo } from "react"
import {
  BellIcon,
  CalendarClockIcon,
  FileSignatureIcon,
  FileWarningIcon,
  ShieldCheckIcon,
} from "lucide-react"

import {
  useComplianceDocuments,
  useContracts,
  useOpportunities,
} from "@/lib/data"
import {
  getWorkspaceAlerts,
  type WorkspaceAlertCategory,
  type WorkspaceAlertTone,
} from "@/lib/workspace-notifications"
import { cn } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

const categoryIcons = {
  document: FileWarningIcon,
  deadline: CalendarClockIcon,
  approval: ShieldCheckIcon,
  contract: FileSignatureIcon,
} as const satisfies Record<
  WorkspaceAlertCategory,
  typeof FileWarningIcon
>

const toneTextStyles: Record<WorkspaceAlertTone, string> = {
  critical: "text-red-600",
  warning: "text-amber-600",
  info: "text-blue-600",
}

const dateFormatter = new Intl.DateTimeFormat("en-NG", {
  day: "2-digit",
  month: "short",
  year: "numeric",
})

export function NotificationsMenu() {
  const { state: opportunityState } = useOpportunities()
  const { state: complianceState } = useComplianceDocuments()
  const { state: contractState } = useContracts()
  const today = useMemo(() => new Date(), [])
  const alerts = useMemo(
    () =>
      getWorkspaceAlerts({
        opportunities: opportunityState.opportunities,
        documents: complianceState.documents,
        contracts: contractState.contracts,
        today,
      }),
    [
      complianceState.documents,
      contractState.contracts,
      opportunityState.opportunities,
      today,
    ]
  )
  const hasAlerts = alerts.length > 0

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="outline"
            size="icon-lg"
            aria-label={
              hasAlerts
                ? `Notifications, ${alerts.length} alert${
                    alerts.length === 1 ? "" : "s"
                  }`
                : "Notifications, no alerts"
            }
            className="relative rounded-lg border-zinc-200 bg-white"
          />
        }
      >
        <BellIcon aria-hidden="true" />
        {hasAlerts ? (
          <span
            aria-hidden="true"
            className="absolute right-2 top-2 size-1.5 rounded-full bg-red-600"
          />
        ) : null}
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="w-[min(24rem,calc(100vw-2rem))] rounded-lg p-0"
      >
        <div className="flex items-center justify-between gap-2 border-b border-zinc-200 px-3 py-2.5">
          <p className="text-sm font-semibold text-zinc-950">Notifications</p>
          <Badge
            variant="outline"
            className={cn(
              "rounded-md font-medium",
              hasAlerts
                ? "border-red-200 bg-red-50 text-red-700"
                : "border-zinc-200 bg-zinc-50 text-zinc-600"
            )}
          >
            {alerts.length}
          </Badge>
        </div>

        {hasAlerts ? (
          <ul className="max-h-[min(22rem,60vh)] overflow-y-auto p-1">
            {alerts.map((alert) => {
              const Icon = categoryIcons[alert.category]

              return (
                <li key={alert.id}>
                  <DropdownMenuItem
                    render={<Link href={alert.href} />}
                    className="items-start gap-2.5 px-2 py-2"
                  >
                    <Icon
                      aria-hidden="true"
                      className={cn(
                        "mt-0.5",
                        toneTextStyles[alert.tone]
                      )}
                    />
                    <span className="min-w-0">
                      <span className="block text-sm font-medium leading-5 text-zinc-900">
                        {alert.title}
                      </span>
                      <span className="mt-0.5 block text-xs leading-5 text-zinc-500">
                        {alert.description}
                      </span>
                      {alert.dueDate ? (
                        <span className="mt-1 block text-[11px] font-medium text-zinc-500">
                          {dateFormatter.format(
                            new Date(`${alert.dueDate}T00:00:00`)
                          )}
                        </span>
                      ) : null}
                    </span>
                  </DropdownMenuItem>
                </li>
              )
            })}
          </ul>
        ) : (
          <div className="px-4 py-8 text-center">
            <ShieldCheckIcon
              aria-hidden="true"
              className="mx-auto size-6 text-emerald-600"
            />
            <p className="mt-2 text-sm font-medium text-zinc-900">
              No alerts
            </p>
            <p className="mt-1 text-xs leading-5 text-zinc-500">
              Expired documents, deadlines within 7 days, approval requests and
              contract milestones appear here.
            </p>
          </div>
        )}

        <div className="border-t border-zinc-200 p-1">
          <DropdownMenuItem
            render={<Link href="/tasks" />}
            className="justify-center text-xs font-medium text-zinc-600"
          >
            Open task board
          </DropdownMenuItem>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
