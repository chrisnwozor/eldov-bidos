"use client"

import {
  CalendarClockIcon,
  FileTextIcon,
  PencilIcon,
  RefreshCwIcon,
  Trash2Icon,
} from "lucide-react"

import type { ComplianceDocumentRecord } from "@/lib/demo-compliance-store"
import {
  getComplianceDocumentStatus,
  getComplianceStatusHelper,
} from "@/lib/demo-compliance-store"
import { cn } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"

const statusStyles = {
  Valid: "border-emerald-200 bg-emerald-50 text-emerald-700",
  "Expiring Soon": "border-amber-200 bg-amber-50 text-amber-800",
  Expired: "border-red-200 bg-red-50 text-red-700",
  Missing: "border-zinc-200 bg-zinc-100 text-zinc-700",
  "Under Review": "border-blue-200 bg-blue-50 text-blue-700",
} as const

const dateFormatter = new Intl.DateTimeFormat("en-NG", {
  day: "2-digit",
  month: "short",
  year: "numeric",
})

function formatDate(value: string | null) {
  if (!value) {
    return "Pending"
  }

  return dateFormatter.format(new Date(`${value}T00:00:00`))
}

export function ComplianceDocumentDrawer({
  document,
  open,
  today,
  onOpenChange,
  onEdit,
  onReplace,
  onDelete,
}: {
  document: ComplianceDocumentRecord | null
  open: boolean
  today: Date
  onOpenChange: (open: boolean) => void
  onEdit: (document: ComplianceDocumentRecord) => void
  onReplace: (document: ComplianceDocumentRecord) => void
  onDelete: (document: ComplianceDocumentRecord) => void
}) {
  const status = document
    ? getComplianceDocumentStatus(document, today)
    : "Missing"
  const helper = document ? getComplianceStatusHelper(document, today) : ""

  return (
    <Sheet open={open && Boolean(document)} onOpenChange={onOpenChange}>
      <SheetContent
        className="w-[calc(100vw-1rem)] max-w-none gap-0 border-zinc-200 bg-white p-0 sm:w-[38rem] sm:max-w-[38rem]"
        showCloseButton
      >
        <SheetHeader className="border-b border-zinc-200 px-5 py-4 pr-12">
          <div className="flex min-w-0 items-start gap-3">
            <span
              aria-hidden="true"
              className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700"
            >
              <FileTextIcon className="size-4" />
            </span>
            <div className="min-w-0">
              <SheetTitle className="truncate text-base font-semibold text-zinc-950">
                {document?.documentName ?? "Document details"}
              </SheetTitle>
              <SheetDescription className="mt-1 line-clamp-2 text-sm leading-6 text-zinc-500">
                {document?.documentType ?? "Compliance document"}
              </SheetDescription>
            </div>
          </div>
        </SheetHeader>

        {document ? (
          <>
            <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
              <div className="flex min-w-0 items-center justify-between gap-3 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-normal text-zinc-500">
                    Expiry status
                  </p>
                  <p className="mt-1 text-sm font-medium text-zinc-950">
                    {helper}
                  </p>
                </div>
                <Badge
                  variant="outline"
                  className={cn(
                    "h-6 rounded-md px-2 text-xs font-medium",
                    statusStyles[status]
                  )}
                >
                  {status}
                </Badge>
              </div>

              <section className="mt-4 min-w-0 rounded-lg border border-zinc-200 bg-white">
                <div className="border-b border-zinc-200 px-4 py-3">
                  <h3 className="text-sm font-semibold text-zinc-950">
                    Document Metadata
                  </h3>
                </div>
                <dl className="divide-y divide-zinc-200">
                  <DetailRow label="Category" value={document.category} />
                  <DetailRow
                    label="Certificate or reference number"
                    value={document.certificateNumber || "Pending"}
                  />
                  <DetailRow
                    label="Issuing authority"
                    value={document.issuingAuthority || "Pending"}
                  />
                  <DetailRow
                    label="Issue date"
                    value={formatDate(document.issueDate)}
                  />
                  <DetailRow
                    label="Expiry date"
                    value={formatDate(document.expiryDate)}
                  />
                  <DetailRow
                    label="Last updated"
                    value={formatDate(document.lastUpdated)}
                  />
                </dl>
              </section>

              <section className="mt-4 min-w-0 rounded-lg border border-zinc-200 bg-white">
                <div className="border-b border-zinc-200 px-4 py-3">
                  <h3 className="text-sm font-semibold text-zinc-950">File</h3>
                </div>
                <div className="flex min-w-0 items-start gap-3 px-4 py-3">
                  <span
                    aria-hidden="true"
                    className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700"
                  >
                    <FileTextIcon className="size-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-zinc-950">
                      {document.fileName ?? "No uploaded file"}
                    </p>
                    <p className="mt-1 text-xs text-zinc-500">
                      {document.fileType ?? "Missing file evidence"}
                    </p>
                  </div>
                </div>
              </section>

              <section className="mt-4 min-w-0 rounded-lg border border-zinc-200 bg-white">
                <div className="border-b border-zinc-200 px-4 py-3">
                  <h3 className="text-sm font-semibold text-zinc-950">Notes</h3>
                </div>
                <p className="px-4 py-3 text-sm leading-6 text-zinc-600">
                  {document.notes || "No notes recorded."}
                </p>
              </section>

              <section className="mt-4 min-w-0 rounded-lg border border-zinc-200 bg-white">
                <div className="flex min-w-0 items-center gap-2 border-b border-zinc-200 px-4 py-3">
                  <CalendarClockIcon
                    aria-hidden="true"
                    className="size-4 text-zinc-500"
                  />
                  <h3 className="text-sm font-semibold text-zinc-950">
                    Version History
                  </h3>
                </div>
                <div className="px-4 py-5 text-sm leading-6 text-zinc-500">
                  No version history yet.
                </div>
              </section>
            </div>

            <SheetFooter className="border-t border-zinc-200 bg-zinc-50 p-4 sm:flex-row sm:justify-between">
              <Button
                type="button"
                variant="destructive"
                className="w-full rounded-lg sm:w-auto"
                onClick={() => onDelete(document)}
              >
                <Trash2Icon aria-hidden="true" />
                Delete
              </Button>
              <div className="flex min-w-0 flex-col gap-2 sm:flex-row">
                <Button
                  type="button"
                  variant="outline"
                  className="w-full rounded-lg bg-white sm:w-auto"
                  onClick={() => onReplace(document)}
                >
                  <RefreshCwIcon aria-hidden="true" />
                  Replace File
                </Button>
                <Button
                  type="button"
                  className="w-full rounded-lg bg-slate-950 hover:bg-slate-800 sm:w-auto"
                  onClick={() => onEdit(document)}
                >
                  <PencilIcon aria-hidden="true" />
                  Edit Document
                </Button>
              </div>
            </SheetFooter>
          </>
        ) : null}
      </SheetContent>
    </Sheet>
  )
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid min-w-0 gap-1 px-4 py-3 sm:grid-cols-[12rem_minmax(0,1fr)] sm:gap-3">
      <dt className="text-xs font-medium uppercase tracking-normal text-zinc-500">
        {label}
      </dt>
      <dd className="min-w-0 break-words text-sm text-zinc-800">{value}</dd>
    </div>
  )
}
