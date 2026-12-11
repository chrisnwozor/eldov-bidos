"use client"

import { useEffect, useState, type ReactNode } from "react"
import {
  DatabaseIcon,
  GitBranchIcon,
  ServerCogIcon,
  TagIcon,
} from "lucide-react"

import type { SystemStatus } from "@/lib/admin/system-status"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"

type StatusState =
  | { status: "loading" }
  | { status: "ready"; data: SystemStatus }
  | { status: "error" }

function valueOrUnknown(value: string | null): string {
  return value && value.length > 0 ? value : "unknown"
}

export function SystemStatusPanel() {
  const [state, setState] = useState<StatusState>({ status: "loading" })

  useEffect(() => {
    const controller = new AbortController()

    async function loadStatus() {
      try {
        const response = await fetch("/api/admin/system-status", {
          cache: "no-store",
          signal: controller.signal,
        })

        if (!response.ok) {
          throw new Error("System status request failed.")
        }

        const data = (await response.json()) as SystemStatus

        setState({ status: "ready", data })
      } catch {
        if (controller.signal.aborted) {
          return
        }

        setState({ status: "error" })
      }
    }

    void loadStatus()

    return () => controller.abort()
  }, [])

  if (state.status === "loading") {
    return (
      <div className="grid gap-3 sm:grid-cols-2">
        {["one", "two", "three", "four"].map((key) => (
          <Skeleton key={key} className="h-28 rounded-lg" />
        ))}
      </div>
    )
  }

  if (state.status === "error") {
    return (
      <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-700">
        System status could not load. The database may be unreachable. No
        connection detail is shown here.
      </p>
    )
  }

  const status = state.data

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div className="grid min-w-0 gap-3 sm:grid-cols-2">
        <StatusCard
          title="Database health"
          icon={DatabaseIcon}
          value={
            <Badge
              variant="outline"
              className={
                status.database === "ok"
                  ? "rounded-md border-emerald-200 bg-emerald-50 font-medium text-emerald-700"
                  : "rounded-md border-red-200 bg-red-50 font-medium text-red-700"
              }
            >
              {status.database === "ok" ? "Healthy" : "Unavailable"}
            </Badge>
          }
          helper="The same check that the public health endpoint uses."
        />
        <StatusCard
          title="Applied migrations"
          icon={GitBranchIcon}
          value={
            <span className="text-2xl font-semibold tabular-nums text-zinc-950">
              {status.appliedMigrations === null
                ? "unknown"
                : status.appliedMigrations}
            </span>
          }
          helper="Rows recorded in the Drizzle migration journal."
        />
        <StatusCard
          title="App version"
          icon={TagIcon}
          value={
            <span className="text-2xl font-semibold tabular-nums text-zinc-950">
              {valueOrUnknown(status.appVersion)}
            </span>
          }
          helper="From the optional server-only APP_VERSION value."
        />
        <StatusCard
          title="Active data source"
          icon={ServerCogIcon}
          value={
            <Badge
              variant="outline"
              className="rounded-md border-zinc-300 bg-zinc-50 font-medium text-zinc-700"
            >
              {status.dataSource === "api" ? "PostgreSQL API" : "Local demo store"}
            </Badge>
          }
          helper={
            status.dataSource === "api"
              ? "Screens read and write through the HTTP API."
              : "Screens read and write browser localStorage demo data."
          }
        />
      </div>

      <p className="rounded-lg border border-zinc-200 bg-zinc-50 px-4 py-3 text-sm leading-6 text-zinc-600">
        Status values are read on the server. Database hosts, users and
        connection strings are never returned or shown.
      </p>
    </div>
  )
}

function StatusCard({
  title,
  icon: Icon,
  value,
  helper,
}: {
  title: string
  icon: typeof DatabaseIcon
  value: ReactNode
  helper: string
}) {
  return (
    <Card className="min-w-0 gap-0 rounded-lg border border-zinc-200 bg-white py-0 shadow-xs ring-0">
      <CardHeader className="flex-row items-start justify-between gap-3 space-y-0 px-4 py-4">
        <div className="min-w-0">
          <CardDescription className="text-xs font-semibold uppercase text-zinc-500">
            {title}
          </CardDescription>
          <CardTitle className="mt-2">{value}</CardTitle>
          <p className="mt-1 text-xs leading-5 text-zinc-500">{helper}</p>
        </div>
        <span
          aria-hidden="true"
          className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700"
        >
          <Icon className="size-4" />
        </span>
      </CardHeader>
      <CardContent className="sr-only">{title}</CardContent>
    </Card>
  )
}
