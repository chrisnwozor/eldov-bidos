"use client"

import {
  EyeIcon,
  FileTextIcon,
  MoreHorizontalIcon,
  PencilIcon,
  RefreshCwIcon,
  SearchIcon,
  Trash2Icon,
} from "lucide-react"

import type {
  ComplianceDocumentRecord,
  ComplianceDocumentStatus,
} from "@/lib/demo-compliance-store"
import {
  getComplianceDocumentStatus,
  getComplianceStatusHelper,
} from "@/lib/demo-compliance-store"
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

const statusStyles: Record<ComplianceDocumentStatus, string> = {
  Valid: "border-emerald-200 bg-emerald-50 text-emerald-700",
  "Expiring Soon": "border-amber-200 bg-amber-50 text-amber-800",
  Expired: "border-red-200 bg-red-50 text-red-700",
  Missing: "border-zinc-200 bg-zinc-100 text-zinc-700",
  "Under Review": "border-blue-200 bg-blue-50 text-blue-700",
}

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

export function ComplianceDocumentsTable({
  documents,
  totalCount,
  today,
  onSelect,
  onEdit,
  onReplace,
  onDelete,
}: {
  documents: readonly ComplianceDocumentRecord[]
  totalCount: number
  today: Date
  onSelect: (document: ComplianceDocumentRecord) => void
  onEdit: (document: ComplianceDocumentRecord) => void
  onReplace: (document: ComplianceDocumentRecord) => void
  onDelete: (document: ComplianceDocumentRecord) => void
}) {
  function handleRowKeyDown(
    event: React.KeyboardEvent<HTMLTableRowElement>,
    document: ComplianceDocumentRecord
  ) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault()
      onSelect(document)
    }
  }

  return (
    <Card className="min-w-0 rounded-lg border border-zinc-200 bg-white shadow-xs ring-0">
      <CardHeader className="border-b border-zinc-200 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <CardTitle className="text-base font-semibold tracking-normal text-zinc-950">
            Compliance Documents
          </CardTitle>
          <CardDescription className="mt-1 text-sm text-zinc-500">
            Showing {documents.length} of {totalCount} required document
            records.
          </CardDescription>
        </div>
      </CardHeader>
      <CardContent className="min-w-0 p-0">
        <Table
          className="min-w-[1010px] table-fixed"
          containerClassName="max-h-[620px] overflow-auto rounded-b-lg"
        >
          <TableCaption className="sr-only">
            Company compliance documents with category, reference number,
            issue date, expiry date, status, last update and actions.
          </TableCaption>
          <TableHeader className="sticky top-0 z-10">
            <TableRow className="border-zinc-200 bg-zinc-50 hover:bg-zinc-50">
              <TableHead className="w-[240px] px-4 text-xs font-semibold uppercase text-zinc-500">
                Document
              </TableHead>
              <TableHead className="w-[125px] text-xs font-semibold uppercase text-zinc-500">
                Category
              </TableHead>
              <TableHead className="w-[165px] text-xs font-semibold uppercase text-zinc-500">
                <span className="block whitespace-normal leading-4">
                  Certificate or Reference Number
                </span>
              </TableHead>
              <TableHead className="w-[95px] text-xs font-semibold uppercase text-zinc-500">
                Issue Date
              </TableHead>
              <TableHead className="w-[125px] text-xs font-semibold uppercase text-zinc-500">
                Expiry Date
              </TableHead>
              <TableHead className="w-[115px] text-xs font-semibold uppercase text-zinc-500">
                Status
              </TableHead>
              <TableHead className="w-[90px] text-xs font-semibold uppercase text-zinc-500">
                <span className="block whitespace-normal leading-4">
                  Last Updated
                </span>
              </TableHead>
              <TableHead className="sticky right-0 z-20 w-12 bg-zinc-50 px-3 text-right text-xs font-semibold uppercase text-zinc-500 shadow-[-1px_0_0_#e4e4e7]">
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {documents.length === 0 ? (
              <TableRow className="border-zinc-200 hover:bg-transparent">
                <TableCell colSpan={8} className="px-4 py-14">
                  <div className="mx-auto flex max-w-md flex-col items-center text-center">
                    <span
                      aria-hidden="true"
                      className="flex size-10 items-center justify-center rounded-lg bg-zinc-100 text-zinc-500"
                    >
                      <SearchIcon className="size-5" />
                    </span>
                    <h2 className="mt-3 text-sm font-semibold text-zinc-950">
                      No documents match these filters
                    </h2>
                    <p className="mt-1 text-sm leading-6 text-zinc-500">
                      Clear or adjust the search, status, category or expiry
                      filter to review the compliance vault.
                    </p>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              documents.map((document) => {
                const status = getComplianceDocumentStatus(document, today)
                const helper = getComplianceStatusHelper(document, today)

                return (
                  <TableRow
                    key={document.id}
                    tabIndex={0}
                    role="button"
                    aria-label={`Open details for ${document.documentName}`}
                    onClick={() => onSelect(document)}
                    onKeyDown={(event) => handleRowKeyDown(event, document)}
                    className="group cursor-pointer border-zinc-200 outline-none hover:bg-zinc-50/80 focus-visible:bg-zinc-50 focus-visible:ring-2 focus-visible:ring-amber-500/50"
                  >
                    <TableCell className="whitespace-normal px-4 py-2.5">
                      <div className="min-w-0">
                        <div className="truncate font-medium leading-5 text-zinc-950">
                          {document.documentName}
                        </div>
                        <div className="mt-1 flex min-w-0 items-center gap-1.5 text-xs text-zinc-500">
                          <FileTextIcon
                            aria-hidden="true"
                            className="size-3.5 shrink-0 text-zinc-400"
                          />
                          <span className="truncate">
                            {document.fileName ?? document.documentType}
                          </span>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="whitespace-normal py-2.5">
                      <span className="block min-w-0 truncate text-sm text-zinc-700">
                        {document.category}
                      </span>
                    </TableCell>
                    <TableCell className="whitespace-normal py-2.5">
                      <span className="block min-w-0 truncate text-sm tabular-nums text-zinc-700">
                        {document.certificateNumber || "Pending"}
                      </span>
                    </TableCell>
                    <TableCell className="py-2.5 text-sm tabular-nums text-zinc-600">
                      {formatDate(document.issueDate)}
                    </TableCell>
                    <TableCell className="py-2.5">
                      <div className="flex min-w-0 flex-col items-start gap-1">
                        <span className="text-sm tabular-nums text-zinc-700">
                          {formatDate(document.expiryDate)}
                        </span>
                        <span className="max-w-full truncate text-xs text-zinc-500">
                          {helper}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="py-2.5">
                      <Badge
                        variant="outline"
                        className={cn(
                          "h-5 rounded-md px-1.5 text-[11px] font-medium",
                          statusStyles[status]
                        )}
                      >
                        {status}
                      </Badge>
                    </TableCell>
                    <TableCell className="py-2.5 text-sm tabular-nums text-zinc-600">
                      {formatDate(document.lastUpdated)}
                    </TableCell>
                    <TableCell
                      className="sticky right-0 z-[1] bg-white px-3 py-2.5 text-right shadow-[-1px_0_0_#e4e4e7] group-hover:bg-zinc-50 group-focus-visible:bg-zinc-50"
                      onClick={(event) => event.stopPropagation()}
                    >
                      <DropdownMenu>
                        <DropdownMenuTrigger
                          render={
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              className="rounded-md"
                              aria-label={`Open actions for ${document.documentName}`}
                            />
                          }
                        >
                          <MoreHorizontalIcon aria-hidden="true" />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-44 rounded-lg">
                          <DropdownMenuItem onClick={() => onSelect(document)}>
                            <EyeIcon aria-hidden="true" />
                            View details
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => onEdit(document)}>
                            <PencilIcon aria-hidden="true" />
                            Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => onReplace(document)}>
                            <RefreshCwIcon aria-hidden="true" />
                            Replace file
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            variant="destructive"
                            onClick={() => onDelete(document)}
                          >
                            <Trash2Icon aria-hidden="true" />
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                )
              })
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}

export function ComplianceDocumentsTableSkeleton() {
  return (
    <Card className="min-w-0 rounded-lg border border-zinc-200 bg-white shadow-xs ring-0">
      <CardHeader className="border-b border-zinc-200 px-4 py-4">
        <Skeleton className="h-5 w-44" />
        <Skeleton className="mt-2 h-4 w-64 max-w-full" />
      </CardHeader>
      <CardContent className="min-w-0 p-0">
        <Table
          className="min-w-[1010px] table-fixed"
          containerClassName="overflow-auto rounded-b-lg"
        >
          <TableCaption className="sr-only">
            Loading compliance documents.
          </TableCaption>
          <TableHeader>
            <TableRow className="border-zinc-200 bg-zinc-50 hover:bg-zinc-50">
              {[
                "Document",
                "Category",
                "Reference",
                "Issue Date",
                "Expiry Date",
                "Status",
                "Updated",
                "Actions",
              ].map((heading) => (
                <TableHead
                  key={heading}
                  className="px-4 text-xs font-semibold uppercase text-zinc-500"
                >
                  {heading}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {Array.from({ length: 6 }, (_, index) => (
              <TableRow key={index} className="border-zinc-200">
                {Array.from({ length: 8 }, (_, cellIndex) => (
                  <TableCell key={cellIndex} className="px-4 py-3">
                    <Skeleton
                      className={cn(
                        "h-4",
                        cellIndex === 0 && "w-56",
                        cellIndex === 1 && "w-36",
                        cellIndex > 1 && cellIndex < 7 && "w-24",
                        cellIndex === 7 && "ml-auto w-7"
                      )}
                    />
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}
