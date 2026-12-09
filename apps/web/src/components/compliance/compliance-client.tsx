"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import {
  AlertCircleIcon,
  AlertTriangleIcon,
  CheckCircleIcon,
  FileCheck2Icon,
  FilesIcon,
  PlusIcon,
  ShieldAlertIcon,
} from "lucide-react"

import type {
  ComplianceDocumentInput,
  ComplianceDocumentRecord,
  ComplianceDocumentStatus,
} from "@/lib/data"
import {
  getComplianceDocumentStatus,
  getDaysUntilExpiry,
  getToday,
  useComplianceDocuments,
} from "@/lib/data"
import { Button } from "@/components/ui/button"
import { AddComplianceDocumentDialog } from "@/components/compliance/add-compliance-document-dialog"
import type { ComplianceDocumentDialogMode } from "@/components/compliance/add-compliance-document-dialog"
import { ComplianceDocumentDrawer } from "@/components/compliance/compliance-document-drawer"
import {
  ComplianceDocumentsTable,
  ComplianceDocumentsTableSkeleton,
} from "@/components/compliance/compliance-documents-table"
import {
  ComplianceFilterToolbar,
  getDefaultComplianceFilters,
  hasActiveComplianceFilters,
  type ComplianceExpiryPeriod,
  type ComplianceFilters,
} from "@/components/compliance/compliance-filter-toolbar"
import {
  ComplianceSummaryCard,
  type ComplianceSummaryCardData,
} from "@/components/compliance/compliance-summary-card"

type DialogState = {
  open: boolean
  mode: ComplianceDocumentDialogMode
  document: ComplianceDocumentRecord | null
}

const statusRank: Record<ComplianceDocumentStatus, number> = {
  Missing: 0,
  Expired: 1,
  "Expiring Soon": 2,
  "Under Review": 3,
  Valid: 4,
}

function getSummaryMetrics(
  documents: readonly ComplianceDocumentRecord[],
  today: Date
): ComplianceSummaryCardData[] {
  const validDocuments = documents.filter(
    (document) => getComplianceDocumentStatus(document, today) === "Valid"
  ).length
  const expiringSoon = documents.filter(
    (document) =>
      getComplianceDocumentStatus(document, today) === "Expiring Soon"
  ).length
  const missingDocuments = documents.filter(
    (document) => getComplianceDocumentStatus(document, today) === "Missing"
  ).length

  return [
    {
      id: "total-documents",
      label: "Total Documents",
      value: documents.length,
      helper: "Required procurement records",
      tone: "neutral",
      icon: FilesIcon,
    },
    {
      id: "valid-documents",
      label: "Valid Documents",
      value: validDocuments,
      helper: "Ready for bid packs",
      tone: "valid",
      icon: FileCheck2Icon,
    },
    {
      id: "expiring-soon",
      label: "Expiring Soon",
      value: expiringSoon,
      helper: "Due within 30 days",
      tone: "warning",
      icon: AlertTriangleIcon,
    },
    {
      id: "missing-documents",
      label: "Missing Documents",
      value: missingDocuments,
      helper: "No file evidence",
      tone: "missing",
      icon: ShieldAlertIcon,
    },
  ]
}

function matchesExpiryPeriod(
  document: ComplianceDocumentRecord,
  expiryPeriod: ComplianceExpiryPeriod | "all",
  today: Date
) {
  if (expiryPeriod === "all") {
    return true
  }

  const status = getComplianceDocumentStatus(document, today)

  if (expiryPeriod === "missing") {
    return status === "Missing"
  }

  if (expiryPeriod === "expired") {
    return status === "Expired"
  }

  if (expiryPeriod === "no-expiry") {
    return Boolean(document.fileName) && !document.expiryDate
  }

  if (!document.expiryDate || !document.fileName) {
    return false
  }

  const daysUntilExpiry = getDaysUntilExpiry(document.expiryDate, today)

  if (expiryPeriod === "next-30") {
    return daysUntilExpiry >= 0 && daysUntilExpiry <= 30
  }

  if (expiryPeriod === "next-90") {
    return daysUntilExpiry > 30 && daysUntilExpiry <= 90
  }

  return daysUntilExpiry > 90
}

function filterComplianceDocuments(
  documents: readonly ComplianceDocumentRecord[],
  filters: ComplianceFilters,
  today: Date
) {
  const query = filters.query.trim().toLowerCase()

  return documents.filter((document) => {
    const status = getComplianceDocumentStatus(document, today)
    const matchesQuery =
      query.length === 0 ||
      document.documentName.toLowerCase().includes(query) ||
      document.documentType.toLowerCase().includes(query)
    const matchesStatus = filters.status === "all" || status === filters.status
    const matchesCategory =
      filters.category === "all" || document.category === filters.category

    return (
      matchesQuery &&
      matchesStatus &&
      matchesCategory &&
      matchesExpiryPeriod(document, filters.expiryPeriod, today)
    )
  })
}

function sortComplianceDocuments(
  documents: readonly ComplianceDocumentRecord[],
  today: Date
) {
  return [...documents].sort((first, second) => {
    const firstStatus = getComplianceDocumentStatus(first, today)
    const secondStatus = getComplianceDocumentStatus(second, today)
    const statusResult = statusRank[firstStatus] - statusRank[secondStatus]

    if (statusResult !== 0) {
      return statusResult
    }

    const firstExpiry = first.expiryDate
      ? new Date(`${first.expiryDate}T00:00:00`).getTime()
      : Number.POSITIVE_INFINITY
    const secondExpiry = second.expiryDate
      ? new Date(`${second.expiryDate}T00:00:00`).getTime()
      : Number.POSITIVE_INFINITY

    return firstExpiry - secondExpiry
  })
}

export function ComplianceClient() {
  const today = useMemo(() => getToday(), [])
  const toastTimeoutRef = useRef<number | null>(null)
  const {
    state,
    isHydrated,
    storageError,
    saveComplianceDocument,
    deleteComplianceDocument,
  } = useComplianceDocuments()
  const documents = state.documents
  const [filters, setFilters] = useState<ComplianceFilters>(() =>
    getDefaultComplianceFilters()
  )
  const [isLoading, setIsLoading] = useState(true)
  const [dialogState, setDialogState] = useState<DialogState>({
    open: false,
    mode: "add",
    document: null,
  })
  const [selectedDocumentId, setSelectedDocumentId] = useState<string | null>(
    null
  )
  const [isDrawerOpen, setIsDrawerOpen] = useState(false)
  const [successToast, setSuccessToast] = useState<string | null>(null)

  useEffect(() => {
    const timeoutId = window.setTimeout(() => setIsLoading(false), 350)

    return () => window.clearTimeout(timeoutId)
  }, [])

  useEffect(() => {
    return () => {
      if (toastTimeoutRef.current) {
        window.clearTimeout(toastTimeoutRef.current)
      }
    }
  }, [])

  const selectedDocument =
    documents.find((document) => document.id === selectedDocumentId) ?? null

  const summaryMetrics = useMemo(
    () => getSummaryMetrics(documents, today),
    [documents, today]
  )

  const filteredDocuments = useMemo(() => {
    return sortComplianceDocuments(
      filterComplianceDocuments(documents, filters, today),
      today
    )
  }, [documents, filters, today])

  function showSuccessToast(message: string) {
    if (toastTimeoutRef.current) {
      window.clearTimeout(toastTimeoutRef.current)
    }

    setSuccessToast(message)
    toastTimeoutRef.current = window.setTimeout(() => {
      setSuccessToast(null)
      toastTimeoutRef.current = null
    }, 4000)
  }

  function openAddDialog() {
    setDialogState({ open: true, mode: "add", document: null })
  }

  function openEditDialog(document: ComplianceDocumentRecord) {
    setDialogState({ open: true, mode: "edit", document })
  }

  function openReplaceDialog(document: ComplianceDocumentRecord) {
    setDialogState({ open: true, mode: "replace", document })
  }

  function selectDocument(document: ComplianceDocumentRecord) {
    setSelectedDocumentId(document.id)
    setIsDrawerOpen(true)
  }

  function handleReviewExpiringDocuments() {
    setFilters({
      ...getDefaultComplianceFilters(),
      status: "Expiring Soon",
      expiryPeriod: "next-30",
    })
  }

  async function handleSaveDocument(values: ComplianceDocumentInput) {
    const result = await saveComplianceDocument(values)

    setSelectedDocumentId(result.document.id)
    showSuccessToast(`${result.document.documentName} saved to the vault`)
  }

  async function handleDeleteDocument(document: ComplianceDocumentRecord) {
    await deleteComplianceDocument(document.id)
    setIsDrawerOpen(false)
    setSelectedDocumentId(null)
    showSuccessToast(`${document.documentName} marked as missing`)
  }

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <section className="flex min-w-0 flex-col gap-4 border-b border-zinc-200 pb-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0 max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-normal text-amber-700">
            Compliance vault
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-normal text-zinc-950 sm:text-[1.9rem]">
            Compliance Document Vault
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-600">
            Manage company credentials, certifications and bid eligibility
            documents
          </p>
        </div>
        <div className="flex w-full min-w-0 flex-col gap-2 sm:w-auto sm:flex-row">
          <Button
            className="w-full rounded-lg bg-slate-950 hover:bg-slate-800 sm:w-auto"
            onClick={openAddDialog}
          >
            <PlusIcon aria-hidden="true" />
            Add Document
          </Button>
          <Button
            variant="outline"
            className="w-full rounded-lg bg-white sm:w-auto"
            onClick={handleReviewExpiringDocuments}
          >
            <AlertCircleIcon aria-hidden="true" />
            Review Expiring Documents
          </Button>
        </div>
      </section>

      <section
        aria-label="Compliance document summary"
        className="grid min-w-0 gap-3 sm:grid-cols-2 xl:grid-cols-4"
      >
        {summaryMetrics.map((metric) => (
          <ComplianceSummaryCard key={metric.id} metric={metric} />
        ))}
      </section>

      <ComplianceFilterToolbar
        filters={filters}
        onFiltersChange={setFilters}
        onClearFilters={() => setFilters(getDefaultComplianceFilters())}
      />

      {storageError ? (
        <div
          role="alert"
          className="flex min-w-0 items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm leading-6 text-red-800"
        >
          <AlertTriangleIcon
            aria-hidden="true"
            className="mt-1 size-4 shrink-0"
          />
          <span>{storageError}</span>
        </div>
      ) : null}

      {!isHydrated || isLoading ? (
        <ComplianceDocumentsTableSkeleton />
      ) : (
        <ComplianceDocumentsTable
          documents={filteredDocuments}
          totalCount={documents.length}
          today={today}
          onSelect={selectDocument}
          onEdit={openEditDialog}
          onReplace={openReplaceDialog}
          onDelete={handleDeleteDocument}
        />
      )}

      {hasActiveComplianceFilters(filters) && filteredDocuments.length > 0 ? (
        <p className="text-xs text-zinc-500">
          Filtered compliance results are persisted in this browser session.
        </p>
      ) : null}

      <AddComplianceDocumentDialog
        open={dialogState.open}
        mode={dialogState.mode}
        document={dialogState.document}
        onOpenChange={(open) =>
          setDialogState((current) => ({ ...current, open }))
        }
        onSave={handleSaveDocument}
      />

      <ComplianceDocumentDrawer
        document={selectedDocument}
        open={isDrawerOpen}
        today={today}
        onOpenChange={setIsDrawerOpen}
        onEdit={openEditDialog}
        onReplace={openReplaceDialog}
        onDelete={handleDeleteDocument}
      />

      {successToast ? (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 right-4 z-50 flex max-w-[calc(100vw-2rem)] items-start gap-3 rounded-lg border border-emerald-200 bg-white px-4 py-3 text-sm text-zinc-800 shadow-lg ring-1 ring-zinc-950/5 sm:max-w-sm"
        >
          <CheckCircleIcon
            aria-hidden="true"
            className="mt-0.5 size-4 shrink-0 text-emerald-600"
          />
          <span className="font-medium">{successToast}</span>
        </div>
      ) : null}
    </div>
  )
}
