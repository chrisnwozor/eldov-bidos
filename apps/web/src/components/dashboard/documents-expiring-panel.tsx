"use client"

import Link from "next/link"
import { FileWarningIcon, ShieldCheckIcon } from "lucide-react"

import {
  getComplianceStatusHelper,
  type ComplianceDocumentRecord,
  type DocumentExpiryBucketId,
  type ExpiringDocumentGroup,
} from "@/lib/data"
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

const expiryDateFormatter = new Intl.DateTimeFormat("en-NG", {
  day: "2-digit",
  month: "short",
  year: "numeric",
})

const bucketStyles: Record<
  DocumentExpiryBucketId,
  { marker: string; badge: string }
> = {
  expired: {
    marker: "bg-red-600",
    badge: "border-red-200 bg-red-50 text-red-700",
  },
  "within-7": {
    marker: "bg-orange-500",
    badge: "border-orange-200 bg-orange-50 text-orange-800",
  },
  "within-14": {
    marker: "bg-amber-500",
    badge: "border-amber-200 bg-amber-50 text-amber-800",
  },
  "within-30": {
    marker: "bg-blue-500",
    badge: "border-blue-200 bg-blue-50 text-blue-800",
  },
}

export function DocumentsExpiringPanel({
  groups,
  today,
}: {
  groups: readonly ExpiringDocumentGroup<ComplianceDocumentRecord>[]
  today: Date
}) {
  const totalDocuments = groups.reduce(
    (total, group) => total + group.documents.length,
    0
  )

  return (
    <Card
      className="min-w-0 rounded-lg border border-zinc-200 bg-white shadow-xs ring-0"
      aria-label="Documents expiring"
    >
      <CardHeader className="border-b border-zinc-200 px-4 py-4">
        <div className="flex min-w-0 items-start gap-3">
          <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg border border-zinc-200 bg-zinc-50">
            <FileWarningIcon
              aria-hidden="true"
              className="size-4 text-amber-700"
            />
          </div>
          <div className="min-w-0">
            <CardTitle className="text-base font-semibold tracking-normal text-zinc-950">
              Documents expiring
            </CardTitle>
            <CardDescription className="mt-1 text-sm text-zinc-500">
              Compliance documents that expire within 30 days, plus expired
              ones. Renew them before they block a submission.
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        {totalDocuments === 0 ? (
          <div className="flex items-start gap-3 px-4 py-5">
            <ShieldCheckIcon
              aria-hidden="true"
              className="mt-0.5 size-4 shrink-0 text-emerald-600"
            />
            <p className="text-sm leading-6 text-zinc-600">
              No compliance document is expired or expiring in the next 30
              days.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-zinc-200">
            {groups.map((group) => {
              const styles = bucketStyles[group.id]

              return (
                <li key={group.id} className="px-4 py-3">
                  <div className="flex min-w-0 flex-wrap items-center gap-2">
                    <span
                      aria-hidden="true"
                      className={cn("size-2 rounded-full", styles.marker)}
                    />
                    <h3 className="text-sm font-semibold text-zinc-950">
                      {group.label}
                    </h3>
                    <Badge
                      variant="outline"
                      className={cn("rounded-md font-medium", styles.badge)}
                    >
                      {group.documents.length}
                    </Badge>
                    <span className="text-xs text-zinc-500">
                      {group.description}
                    </span>
                  </div>

                  {group.documents.length > 0 ? (
                    <ul className="mt-2 space-y-1.5 pl-4">
                      {group.documents.map((document) => (
                        <li
                          key={document.id}
                          className="flex min-w-0 flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-sm"
                        >
                          <span className="min-w-0 truncate text-zinc-700">
                            {document.documentName}
                          </span>
                          <span className="shrink-0 text-xs text-zinc-500">
                            {getComplianceStatusHelper(document, today)}
                            {document.expiryDate
                              ? ` · ${expiryDateFormatter.format(
                                  new Date(
                                    `${document.expiryDate}T00:00:00`
                                  )
                                )}`
                              : ""}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-1 pl-4 text-xs text-zinc-500">
                      No documents in this window.
                    </p>
                  )}
                </li>
              )
            })}
          </ul>
        )}

        <div className="border-t border-zinc-200 px-4 py-3">
          <Button
            variant="outline"
            size="sm"
            nativeButton={false}
            className="w-full justify-center rounded-lg bg-white sm:w-auto"
            render={<Link href="/compliance" />}
          >
            Open Compliance Vault
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
