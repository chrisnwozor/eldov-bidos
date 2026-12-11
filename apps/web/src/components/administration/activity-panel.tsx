"use client"

import { useEffect, useState } from "react"
import { FilterIcon, HistoryIcon } from "lucide-react"

import type { AuditEventRecord } from "@/lib/audit-log"
import {
  auditEntityTypeLabels,
  auditEntityTypes,
} from "@/lib/audit-log"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

const PAGE_SIZE = 20

type ActivityResponse = {
  events: AuditEventRecord[]
  total: number
  page: number
  pageSize: number
}

type ActivityFilters = {
  entityType: string
  actor: string
  from: string
  to: string
}

const emptyFilters: ActivityFilters = {
  entityType: "",
  actor: "",
  from: "",
  to: "",
}

const timestampFormatter = new Intl.DateTimeFormat("en-NG", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
})

const dateFormatter = new Intl.DateTimeFormat("en-NG", {
  day: "2-digit",
  month: "short",
  year: "numeric",
})

function formatTimestamp(value: string): string {
  const date = new Date(value)

  return Number.isNaN(date.getTime())
    ? value
    : timestampFormatter.format(date)
}

function formatDate(value: string): string {
  const date = new Date(value)

  return Number.isNaN(date.getTime()) ? value : dateFormatter.format(date)
}

function actionBadgeClass(action: AuditEventRecord["action"]): string {
  if (action === "delete" || action === "archive" || action === "deactivate") {
    return "border-red-200 bg-red-50 text-red-700"
  }

  if (action === "status-change") {
    return "border-amber-200 bg-amber-50 text-amber-800"
  }

  if (action === "create" || action === "restore") {
    return "border-emerald-200 bg-emerald-50 text-emerald-700"
  }

  return "border-zinc-200 bg-zinc-50 text-zinc-700"
}

export function ActivityPanel() {
  const [draftFilters, setDraftFilters] = useState<ActivityFilters>(emptyFilters)
  const [filters, setFilters] = useState<ActivityFilters>(emptyFilters)
  const [page, setPage] = useState(1)
  const [events, setEvents] = useState<AuditEventRecord[]>([])
  const [total, setTotal] = useState(0)
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading")

  useEffect(() => {
    const controller = new AbortController()

    async function loadEvents() {
      setStatus("loading")

      const params = new URLSearchParams({
        page: String(page),
        pageSize: String(PAGE_SIZE),
      })

      if (filters.entityType) {
        params.set("entityType", filters.entityType)
      }

      if (filters.actor.trim()) {
        params.set("actor", filters.actor.trim())
      }

      if (filters.from) {
        params.set("from", filters.from)
      }

      if (filters.to) {
        params.set("to", filters.to)
      }

      try {
        const response = await fetch(`/api/admin/audit-events?${params}`, {
          cache: "no-store",
          signal: controller.signal,
        })

        if (!response.ok) {
          throw new Error("Audit events request failed.")
        }

        const data = (await response.json()) as ActivityResponse

        setEvents(data.events)
        setTotal(data.total)
        setStatus("ready")
      } catch {
        if (controller.signal.aborted) {
          return
        }

        setEvents([])
        setTotal(0)
        setStatus("error")
      }
    }

    void loadEvents()

    return () => controller.abort()
  }, [filters, page])

  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const rangeStart = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1
  const rangeEnd = Math.min(page * PAGE_SIZE, total)

  function applyFilters() {
    setPage(1)
    setFilters({ ...draftFilters })
  }

  function clearFilters() {
    setDraftFilters(emptyFilters)
    setPage(1)
    setFilters(emptyFilters)
  }

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <Card className="min-w-0 gap-0 rounded-lg border border-zinc-200 bg-white py-0 shadow-xs ring-0">
        <CardHeader className="border-b border-zinc-200 px-4 py-4">
          <CardTitle className="flex items-center gap-2 text-base font-semibold tracking-normal text-zinc-950">
            <HistoryIcon aria-hidden="true" className="size-4 text-zinc-500" />
            Activity
          </CardTitle>
          <CardDescription className="mt-1 text-sm leading-6 text-zinc-500">
            Every material write and export, newest first. Each row shows the
            actor, the record and a short summary. Request bodies are never
            stored.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-4">
          <div className="grid min-w-0 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <div className="min-w-0">
              <Label
                htmlFor="activity-entity-type"
                className="mb-1 block text-xs font-medium text-zinc-600"
              >
                Entity type
              </Label>
              <Select
                id="activity-entity-type"
                value={draftFilters.entityType}
                onChange={(event) =>
                  setDraftFilters((current) => ({
                    ...current,
                    entityType: event.target.value,
                  }))
                }
              >
                <option value="">All entities</option>
                {auditEntityTypes.map((entityType) => (
                  <option key={entityType} value={entityType}>
                    {auditEntityTypeLabels[entityType]}
                  </option>
                ))}
              </Select>
            </div>

            <div className="min-w-0">
              <Label
                htmlFor="activity-actor"
                className="mb-1 block text-xs font-medium text-zinc-600"
              >
                Actor email
              </Label>
              <Input
                id="activity-actor"
                type="email"
                value={draftFilters.actor}
                placeholder="name@example.com"
                onChange={(event) =>
                  setDraftFilters((current) => ({
                    ...current,
                    actor: event.target.value,
                  }))
                }
              />
            </div>

            <div className="min-w-0">
              <Label
                htmlFor="activity-from"
                className="mb-1 block text-xs font-medium text-zinc-600"
              >
                From
              </Label>
              <Input
                id="activity-from"
                type="date"
                value={draftFilters.from}
                onChange={(event) =>
                  setDraftFilters((current) => ({
                    ...current,
                    from: event.target.value,
                  }))
                }
              />
            </div>

            <div className="min-w-0">
              <Label
                htmlFor="activity-to"
                className="mb-1 block text-xs font-medium text-zinc-600"
              >
                To
              </Label>
              <Input
                id="activity-to"
                type="date"
                value={draftFilters.to}
                onChange={(event) =>
                  setDraftFilters((current) => ({
                    ...current,
                    to: event.target.value,
                  }))
                }
              />
            </div>
          </div>

          <div className="mt-3 flex min-w-0 flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-zinc-500">
              {status === "loading"
                ? "Loading activity…"
                : `Showing ${rangeStart}–${rangeEnd} of ${total}`}
            </p>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="lg"
                onClick={clearFilters}
              >
                Clear
              </Button>
              <Button type="button" size="lg" onClick={applyFilters}>
                <FilterIcon aria-hidden="true" className="size-4" />
                Apply filters
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {status === "error" ? (
        <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-700">
          The activity log could not load. Check the database connection in
          System status, then try again.
        </p>
      ) : null}

      {status === "loading" ? (
        <div className="space-y-2">
          {["one", "two", "three", "four"].map((key) => (
            <Skeleton key={key} className="h-16 rounded-lg" />
          ))}
        </div>
      ) : null}

      {status === "ready" && events.length === 0 ? (
        <p className="rounded-lg border border-zinc-200 bg-zinc-50 px-4 py-6 text-sm leading-6 text-zinc-600">
          No activity matches these filters. Writes and exports appear here as
          soon as they happen.
        </p>
      ) : null}

      {status === "ready" && events.length > 0 ? (
        <>
          <ul className="space-y-2 md:hidden">
            {events.map((event) => (
              <li
                key={event.id}
                className="min-w-0 rounded-lg border border-zinc-200 bg-white p-3 shadow-xs"
              >
                <div className="flex min-w-0 items-start justify-between gap-2">
                  <Badge
                    variant="outline"
                    className={`rounded-md font-medium ${actionBadgeClass(event.action)}`}
                  >
                    {event.action}
                  </Badge>
                  <span className="shrink-0 text-xs tabular-nums text-zinc-500">
                    {formatTimestamp(event.occurredAt)}
                  </span>
                </div>
                <p className="mt-2 break-words text-sm font-medium text-zinc-900">
                  {event.entityLabel ||
                    auditEntityTypeLabels[event.entityType]}
                </p>
                <p className="mt-0.5 break-words text-xs leading-5 text-zinc-500">
                  {auditEntityTypeLabels[event.entityType]} · {event.entityId}
                </p>
                <p className="mt-1 break-words text-sm leading-5 text-zinc-700">
                  {event.summary}
                </p>
                <p className="mt-1 break-all text-xs text-zinc-500">
                  {event.actorEmail}
                </p>
              </li>
            ))}
          </ul>

          <Card className="hidden min-w-0 gap-0 rounded-lg border border-zinc-200 bg-white py-0 shadow-xs ring-0 md:block">
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="px-4">When</TableHead>
                    <TableHead className="px-4">Action</TableHead>
                    <TableHead className="px-4">Record</TableHead>
                    <TableHead className="px-4">Actor</TableHead>
                    <TableHead className="px-4">Summary</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {events.map((event) => (
                    <TableRow key={event.id}>
                      <TableCell className="px-4 py-3 text-xs tabular-nums text-zinc-600">
                        {formatDate(event.occurredAt)}
                        <span className="block text-zinc-400">
                          {formatTimestamp(event.occurredAt)}
                        </span>
                      </TableCell>
                      <TableCell className="px-4 py-3">
                        <Badge
                          variant="outline"
                          className={`rounded-md font-medium ${actionBadgeClass(event.action)}`}
                        >
                          {event.action}
                        </Badge>
                      </TableCell>
                      <TableCell className="max-w-[16rem] px-4 py-3">
                        <span className="block truncate text-sm font-medium text-zinc-900">
                          {event.entityLabel ||
                            auditEntityTypeLabels[event.entityType]}
                        </span>
                        <span className="block truncate text-xs text-zinc-500">
                          {auditEntityTypeLabels[event.entityType]} ·{" "}
                          {event.entityId}
                        </span>
                      </TableCell>
                      <TableCell className="max-w-[14rem] px-4 py-3">
                        <span className="block truncate text-sm text-zinc-700">
                          {event.actorEmail}
                        </span>
                      </TableCell>
                      <TableCell className="max-w-[20rem] px-4 py-3">
                        <span className="block truncate text-sm text-zinc-700">
                          {event.summary}
                        </span>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          <div className="flex min-w-0 items-center justify-between gap-2">
            <p className="text-xs text-zinc-500">
              Page {page} of {pageCount}
            </p>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="lg"
                disabled={page <= 1}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
              >
                Previous
              </Button>
              <Button
                type="button"
                variant="outline"
                size="lg"
                disabled={page >= pageCount}
                onClick={() =>
                  setPage((current) => Math.min(pageCount, current + 1))
                }
              >
                Next
              </Button>
            </div>
          </div>
        </>
      ) : null}
    </div>
  )
}
