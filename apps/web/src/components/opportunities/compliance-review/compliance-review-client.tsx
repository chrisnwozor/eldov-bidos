"use client"

import Link from "next/link"
import { useEffect, useMemo, useRef, useState } from "react"
import {
  AlertCircleIcon,
  AlertTriangleIcon,
  ArrowLeftIcon,
  CheckCircle2Icon,
  CircleSlashIcon,
  ClipboardListIcon,
  ExternalLinkIcon,
  FileCheck2Icon,
  FileSearchIcon,
  Link2Icon,
  NotebookPenIcon,
  RefreshCwIcon,
  ShieldCheckIcon,
  Unlink2Icon,
} from "lucide-react"
import { z } from "zod"

import type {
  ComplianceDocumentRecord,
  ComplianceDocumentStatus,
} from "@/lib/demo-compliance-store"
import {
  getComplianceDocumentStatus,
  getComplianceStatusHelper,
  getToday,
  useDemoComplianceStore,
} from "@/lib/demo-compliance-store"
import type { ComplianceMatchStatus } from "@/lib/demo-opportunity-store"
import { useDemoOpportunityStore } from "@/lib/demo-opportunity-store"
import {
  buildComplianceRequirementRows,
  calculateComplianceReviewSummary,
  calculateComplianceScore,
  getComplianceReviewBlockers,
  type ComplianceRequirementMatchRow,
} from "@/lib/compliance-review-matching"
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
import { Select } from "@/components/ui/select"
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
import { Textarea } from "@/components/ui/textarea"
import { ComplianceDocumentDrawer } from "@/components/compliance/compliance-document-drawer"
import { dateFormatter } from "@/components/opportunities/opportunity-utils"

type ToastState = {
  tone: "success" | "error"
  message: string
}

const notApplicableReasonSchema = z
  .string()
  .trim()
  .min(1, "Enter a reason before marking this requirement not applicable.")

const documentStatusStyles: Record<ComplianceDocumentStatus, string> = {
  Valid: "border-emerald-200 bg-emerald-50 text-emerald-700",
  "Expiring Soon": "border-amber-200 bg-amber-50 text-amber-800",
  Expired: "border-red-200 bg-red-50 text-red-700",
  Missing: "border-zinc-200 bg-zinc-100 text-zinc-700",
  "Under Review": "border-blue-200 bg-blue-50 text-blue-700",
}

const matchStatusStyles: Record<ComplianceMatchStatus, string> = {
  Satisfied: "border-emerald-200 bg-emerald-50 text-emerald-700",
  Missing: "border-red-200 bg-red-50 text-red-700",
  Expired: "border-red-200 bg-red-50 text-red-700",
  "Expiring Soon": "border-amber-200 bg-amber-50 text-amber-800",
  "Needs Review": "border-blue-200 bg-blue-50 text-blue-700",
  "Not Applicable": "border-zinc-200 bg-zinc-100 text-zinc-700",
}

const dateTimeFormatter = new Intl.DateTimeFormat("en-NG", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
})

function formatDate(value: string | null | undefined) {
  if (!value) {
    return "Pending"
  }

  return dateFormatter.format(new Date(`${value.split("T")[0]}T00:00:00`))
}

function formatSubmissionDeadline(value: string | null | undefined) {
  if (!value) {
    return "Pending"
  }

  return value.includes("T")
    ? dateTimeFormatter.format(new Date(value))
    : formatDate(value)
}

function getDocumentOptionLabel(
  document: ComplianceDocumentRecord,
  today: Date
) {
  const status = getComplianceDocumentStatus(document, today)

  return `${document.documentType} - ${status}`
}

export function ComplianceReviewClient({
  opportunityId,
}: {
  opportunityId: string
}) {
  const today = useMemo(() => getToday(), [])
  const toastTimeoutRef = useRef<number | null>(null)
  const {
    state: opportunityState,
    isHydrated: opportunitiesHydrated,
    saveComplianceRequirementReview,
    completeComplianceReview,
  } = useDemoOpportunityStore()
  const {
    state: complianceState,
    isHydrated: complianceHydrated,
    deleteComplianceDocument,
  } = useDemoComplianceStore()
  const [expandedRequirementId, setExpandedRequirementId] = useState<
    string | null
  >(null)
  const [drawerDocumentId, setDrawerDocumentId] = useState<string | null>(null)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [toast, setToast] = useState<ToastState | null>(null)
  const [completionBlockers, setCompletionBlockers] = useState<string[] | null>(
    null
  )
  const [notApplicableDrafts, setNotApplicableDrafts] = useState<
    Record<string, string>
  >({})
  const [notApplicableErrors, setNotApplicableErrors] = useState<
    Record<string, string>
  >({})

  useEffect(() => {
    return () => {
      if (toastTimeoutRef.current) {
        window.clearTimeout(toastTimeoutRef.current)
      }
    }
  }, [])

  const opportunity =
    opportunityState.opportunities.find((item) => item.id === opportunityId) ??
    null
  const intakeReview =
    opportunityState.intakeReviews.find(
      (review) => review.opportunityId === opportunityId
    ) ?? null
  const complianceReview =
    opportunityState.complianceReviews.find(
      (review) => review.opportunityId === opportunityId
    ) ?? null
  const documents = complianceState.documents
  const rows = useMemo(
    () =>
      buildComplianceRequirementRows({
        requirements: intakeReview?.eligibilityRequirements ?? [],
        documents,
        review: complianceReview,
        today,
      }),
    [complianceReview, documents, intakeReview, today]
  )
  const summary = useMemo(
    () => calculateComplianceReviewSummary(rows),
    [rows]
  )
  const complianceScore = useMemo(() => calculateComplianceScore(rows), [rows])
  const reviewStatus = complianceReview?.status ?? "In progress"
  const selectedDrawerDocument =
    documents.find((document) => document.id === drawerDocumentId) ?? null
  const isHydrated = opportunitiesHydrated && complianceHydrated
  const title =
    intakeReview?.tenderIdentity.tenderTitle ??
    opportunity?.title ??
    "Opportunity not found"
  const agency =
    intakeReview?.tenderIdentity.procuringAgency ??
    opportunity?.agency ??
    "No procuring agency available"
  const submissionDeadline =
    intakeReview?.importantDates.submissionDeadline ?? opportunity?.deadline

  function showToast(nextToast: ToastState) {
    if (toastTimeoutRef.current) {
      window.clearTimeout(toastTimeoutRef.current)
    }

    setToast(nextToast)
    toastTimeoutRef.current = window.setTimeout(() => {
      setToast(null)
      toastTimeoutRef.current = null
    }, 4000)
  }

  function saveRow(
    row: ComplianceRequirementMatchRow,
    update: Omit<
      Parameters<typeof saveComplianceRequirementReview>[1],
      "requirementId"
    >
  ) {
    saveComplianceRequirementReview(opportunityId, {
      requirementId: row.requirement.id,
      ...update,
    })
    setCompletionBlockers(null)
  }

  function getNotApplicableDraft(row: ComplianceRequirementMatchRow) {
    return (
      notApplicableDrafts[row.requirement.id] ??
      row.override?.notApplicableReason ??
      ""
    )
  }

  function handleSelectDocument(
    row: ComplianceRequirementMatchRow,
    documentId: string
  ) {
    saveRow(row, {
      selectedDocumentId: documentId || null,
      linkedDocumentId: null,
      statusOverride: null,
      notApplicableReason: "",
    })
  }

  function handleLinkEvidence(row: ComplianceRequirementMatchRow) {
    const documentId =
      row.selectedDocument?.id ??
      row.automaticDocument?.id ??
      row.effectiveDocument?.id ??
      null

    if (!documentId) {
      showToast({
        tone: "error",
        message: "Select a vault document before linking evidence.",
      })
      return
    }

    saveRow(row, {
      selectedDocumentId: documentId,
      linkedDocumentId: documentId,
      statusOverride: null,
      notApplicableReason: "",
    })
    showToast({ tone: "success", message: "Evidence linked to requirement." })
  }

  function handleUnlinkEvidence(row: ComplianceRequirementMatchRow) {
    saveRow(row, {
      selectedDocumentId: null,
      linkedDocumentId: null,
    })
    showToast({ tone: "success", message: "Evidence unlinked." })
  }

  function handleSaveNotApplicable(row: ComplianceRequirementMatchRow) {
    const parseResult = notApplicableReasonSchema.safeParse(
      getNotApplicableDraft(row)
    )

    if (!parseResult.success) {
      setNotApplicableErrors((current) => ({
        ...current,
        [row.requirement.id]: parseResult.error.issues[0]?.message ?? "",
      }))
      return
    }

    setNotApplicableErrors((current) => {
      const nextErrors = { ...current }
      delete nextErrors[row.requirement.id]
      return nextErrors
    })
    saveRow(row, {
      selectedDocumentId: null,
      linkedDocumentId: null,
      statusOverride: "Not Applicable",
      notApplicableReason: parseResult.data,
    })
    showToast({
      tone: "success",
      message: "Requirement marked not applicable.",
    })
  }

  function handleClearNotApplicable(row: ComplianceRequirementMatchRow) {
    setNotApplicableDrafts((current) => ({
      ...current,
      [row.requirement.id]: "",
    }))
    saveRow(row, {
      statusOverride: null,
      notApplicableReason: "",
    })
  }

  function handleOpenDrawer(document: ComplianceDocumentRecord | null) {
    if (!document) {
      return
    }

    setDrawerDocumentId(document.id)
    setDrawerOpen(true)
  }

  function handleCompleteReview() {
    const blockers = getComplianceReviewBlockers(rows)

    if (blockers.length > 0) {
      setCompletionBlockers(blockers)
      showToast({
        tone: "error",
        message: "Resolve mandatory compliance blockers before completion.",
      })
      return
    }

    completeComplianceReview(opportunityId)
    setCompletionBlockers(null)
    showToast({
      tone: "success",
      message: "Compliance review complete. Opportunity readiness updated.",
    })
  }

  if (!isHydrated) {
    return <ComplianceReviewSkeleton />
  }

  if (!opportunity && !intakeReview) {
    return (
      <div className="flex min-w-0 flex-col gap-4">
        <Button
          variant="ghost"
          nativeButton={false}
          className="-ml-2 w-fit rounded-lg text-zinc-600"
          render={<Link href="/opportunities" />}
        >
          <ArrowLeftIcon aria-hidden="true" />
          Back to Opportunities
        </Button>
        <Card className="rounded-lg border border-zinc-200 bg-white shadow-xs ring-0">
          <CardContent className="flex min-h-64 flex-col items-center justify-center px-4 py-12 text-center">
            <span
              aria-hidden="true"
              className="flex size-10 items-center justify-center rounded-lg bg-zinc-100 text-zinc-500"
            >
              <FileSearchIcon className="size-5" />
            </span>
            <h1 className="mt-3 text-base font-semibold text-zinc-950">
              Opportunity not found
            </h1>
            <p className="mt-1 max-w-md text-sm leading-6 text-zinc-500">
              This local demo store does not contain an opportunity with this
              identifier.
            </p>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <section className="flex min-w-0 flex-col gap-4 border-b border-zinc-200 pb-4 xl:flex-row xl:items-end xl:justify-between">
        <div className="min-w-0 max-w-4xl">
          <Button
            variant="ghost"
            nativeButton={false}
            className="mb-2 -ml-2 rounded-lg text-zinc-600"
            render={<Link href={`/opportunities/${opportunityId}`} />}
          >
            <ArrowLeftIcon aria-hidden="true" />
            Back to Opportunity
          </Button>
          <p className="text-xs font-semibold uppercase tracking-normal text-amber-700">
            Compliance matching
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-normal text-zinc-950 sm:text-[1.9rem]">
            {title}
          </h1>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-zinc-600">
            {agency}
          </p>
          <div className="mt-3 flex min-w-0 flex-wrap gap-2">
            <Button
              variant="outline"
              nativeButton={false}
              className="rounded-lg bg-white"
              render={<Link href={`/opportunities/${opportunityId}/assessment`} />}
            >
              <ClipboardListIcon aria-hidden="true" />
              Assessment
            </Button>
          </div>
        </div>
        <div className="grid min-w-0 gap-2 sm:grid-cols-2 xl:min-w-[35rem] xl:grid-cols-4">
          <HeaderMetric label="Deadline" value={formatSubmissionDeadline(submissionDeadline)} />
          <HeaderMetric label="Compliance score" value={`${complianceScore}%`} />
          <HeaderMetric label="Review status" value={reviewStatus} />
          <HeaderMetric
            label="Readiness"
            value={`${opportunity?.readiness ?? 0}%`}
          />
        </div>
      </section>

      <section
        aria-label="Compliance review summary"
        className="grid min-w-0 gap-3 sm:grid-cols-2 xl:grid-cols-4"
      >
        <SummaryCard
          label="Total Requirements"
          value={summary.totalRequirements}
          helper="Captured from tender intake"
          tone="neutral"
          icon={FileSearchIcon}
        />
        <SummaryCard
          label="Satisfied"
          value={summary.satisfied}
          helper="Mandatory evidence is valid"
          tone="success"
          icon={FileCheck2Icon}
        />
        <SummaryCard
          label="Needs Attention"
          value={summary.needsAttention}
          helper="Expired, expiring or review"
          tone="warning"
          icon={AlertTriangleIcon}
        />
        <SummaryCard
          label="Missing"
          value={summary.missing}
          helper="No matching file evidence"
          tone="danger"
          icon={AlertCircleIcon}
        />
      </section>

      <section className="min-w-0 rounded-lg border border-zinc-200 bg-white shadow-xs">
        <div className="flex min-w-0 flex-col gap-3 border-b border-zinc-200 px-4 py-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-zinc-950">
              Requirement Matches
            </h2>
            <p className="mt-1 text-sm leading-6 text-zinc-500">
              Automatic suggestions use vault document type, category, expiry
              and review state.
            </p>
          </div>
          <Button
            type="button"
            className="w-full rounded-lg bg-slate-950 hover:bg-slate-800 sm:w-auto"
            onClick={handleCompleteReview}
          >
            <ShieldCheckIcon aria-hidden="true" />
            Mark Compliance Review Complete
          </Button>
        </div>

        {completionBlockers ? (
          <div
            role="alert"
            className="border-b border-red-200 bg-red-50 px-4 py-3"
          >
            <div className="flex items-start gap-2 text-sm font-semibold text-red-800">
              <AlertCircleIcon
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0"
              />
              Completion blocked
            </div>
            <ul className="mt-2 grid gap-1 text-sm leading-6 text-red-800 md:grid-cols-2">
              {completionBlockers.map((blocker) => (
                <li key={blocker}>{blocker}</li>
              ))}
            </ul>
          </div>
        ) : null}

        {rows.length === 0 ? (
          <div className="flex min-h-72 flex-col items-center justify-center px-4 py-12 text-center">
            <span
              aria-hidden="true"
              className="flex size-10 items-center justify-center rounded-lg bg-zinc-100 text-zinc-500"
            >
              <FileSearchIcon className="size-5" />
            </span>
            <h3 className="mt-3 text-sm font-semibold text-zinc-950">
              No eligibility requirements captured
            </h3>
            <p className="mt-1 max-w-md text-sm leading-6 text-zinc-500">
              Complete the tender intake review first so mandatory eligibility
              requirements can be matched against the Compliance Vault.
            </p>
          </div>
        ) : (
          <Table
            className="min-w-[1180px] table-fixed"
            containerClassName="max-h-[640px] overflow-auto"
          >
            <TableCaption className="sr-only">
              Tender eligibility requirements matched against vault documents.
            </TableCaption>
            <TableHeader className="sticky top-0 z-10">
              <TableRow className="border-zinc-200 bg-zinc-50 hover:bg-zinc-50">
                <TableHead className="w-[270px] px-4 text-xs font-semibold uppercase text-zinc-500">
                  Requirement
                </TableHead>
                <TableHead className="w-[95px] text-xs font-semibold uppercase text-zinc-500">
                  Mandatory
                </TableHead>
                <TableHead className="w-[255px] text-xs font-semibold uppercase text-zinc-500">
                  Suggested Document
                </TableHead>
                <TableHead className="w-[150px] text-xs font-semibold uppercase text-zinc-500">
                  Document Status
                </TableHead>
                <TableHead className="w-[145px] text-xs font-semibold uppercase text-zinc-500">
                  Match Status
                </TableHead>
                <TableHead className="w-[130px] text-xs font-semibold uppercase text-zinc-500">
                  Expiry Date
                </TableHead>
                <TableHead className="w-[135px] px-4 text-right text-xs font-semibold uppercase text-zinc-500">
                  Actions
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <RequirementRows
                  key={row.requirement.id}
                  row={row}
                  documents={documents}
                  today={today}
                  expanded={expandedRequirementId === row.requirement.id}
                  notApplicableDraft={getNotApplicableDraft(row)}
                  notApplicableError={
                    notApplicableErrors[row.requirement.id] ?? null
                  }
                  onToggleExpanded={() =>
                    setExpandedRequirementId((current) =>
                      current === row.requirement.id
                        ? null
                        : row.requirement.id
                    )
                  }
                  onSelectDocument={handleSelectDocument}
                  onLinkEvidence={handleLinkEvidence}
                  onUnlinkEvidence={handleUnlinkEvidence}
                  onOpenDrawer={handleOpenDrawer}
                  onNotesChange={(notes) => saveRow(row, { notes })}
                  onNotApplicableDraftChange={(value) =>
                    setNotApplicableDrafts((current) => ({
                      ...current,
                      [row.requirement.id]: value,
                    }))
                  }
                  onSaveNotApplicable={handleSaveNotApplicable}
                  onClearNotApplicable={handleClearNotApplicable}
                />
              ))}
            </TableBody>
          </Table>
        )}
      </section>

      <ComplianceDocumentDrawer
        document={selectedDrawerDocument}
        open={drawerOpen}
        today={today}
        onOpenChange={setDrawerOpen}
        onEdit={(document) =>
          showToast({
            tone: "error",
            message: `Open the Compliance Vault to edit ${document.documentName}.`,
          })
        }
        onReplace={(document) =>
          showToast({
            tone: "error",
            message: `Open the Compliance Vault to replace ${document.documentName}.`,
          })
        }
        onDelete={(document) => {
          deleteComplianceDocument(document.id)
          setDrawerOpen(false)
          showToast({
            tone: "success",
            message: `${document.documentName} marked as missing in the vault.`,
          })
        }}
      />

      {toast ? (
        <div
          role={toast.tone === "error" ? "alert" : "status"}
          aria-live={toast.tone === "error" ? "assertive" : "polite"}
          className={cn(
            "fixed bottom-4 right-4 z-50 flex max-w-[calc(100vw-2rem)] items-start gap-3 rounded-lg border bg-white px-4 py-3 text-sm shadow-lg ring-1 ring-zinc-950/5 sm:max-w-sm",
            toast.tone === "success"
              ? "border-emerald-200 text-emerald-900"
              : "border-red-200 text-red-800"
          )}
        >
          {toast.tone === "success" ? (
            <CheckCircle2Icon
              aria-hidden="true"
              className="mt-0.5 size-4 shrink-0 text-emerald-600"
            />
          ) : (
            <AlertCircleIcon
              aria-hidden="true"
              className="mt-0.5 size-4 shrink-0 text-red-600"
            />
          )}
          <span className="font-medium">{toast.message}</span>
        </div>
      ) : null}
    </div>
  )
}

function HeaderMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 rounded-lg border border-zinc-200 bg-white px-3 py-2 shadow-xs">
      <p className="text-[11px] font-semibold uppercase text-zinc-500">
        {label}
      </p>
      <p className="mt-1 truncate text-sm font-semibold tabular-nums text-zinc-900">
        {value}
      </p>
    </div>
  )
}

function SummaryCard({
  label,
  value,
  helper,
  tone,
  icon: Icon,
}: {
  label: string
  value: number
  helper: string
  tone: "neutral" | "success" | "warning" | "danger"
  icon: typeof FileSearchIcon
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
              "mt-2 text-2xl font-semibold tracking-normal tabular-nums",
              tone === "success" && "text-emerald-700",
              tone === "warning" && "text-amber-800",
              tone === "danger" && "text-red-700",
              tone === "neutral" && "text-zinc-950"
            )}
          >
            {value}
          </CardTitle>
          <p className="mt-1 truncate text-xs text-zinc-500">{helper}</p>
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

function RequirementRows({
  row,
  documents,
  today,
  expanded,
  notApplicableDraft,
  notApplicableError,
  onToggleExpanded,
  onSelectDocument,
  onLinkEvidence,
  onUnlinkEvidence,
  onOpenDrawer,
  onNotesChange,
  onNotApplicableDraftChange,
  onSaveNotApplicable,
  onClearNotApplicable,
}: {
  row: ComplianceRequirementMatchRow
  documents: readonly ComplianceDocumentRecord[]
  today: Date
  expanded: boolean
  notApplicableDraft: string
  notApplicableError: string | null
  onToggleExpanded: () => void
  onSelectDocument: (
    row: ComplianceRequirementMatchRow,
    documentId: string
  ) => void
  onLinkEvidence: (row: ComplianceRequirementMatchRow) => void
  onUnlinkEvidence: (row: ComplianceRequirementMatchRow) => void
  onOpenDrawer: (document: ComplianceDocumentRecord | null) => void
  onNotesChange: (notes: string) => void
  onNotApplicableDraftChange: (value: string) => void
  onSaveNotApplicable: (row: ComplianceRequirementMatchRow) => void
  onClearNotApplicable: (row: ComplianceRequirementMatchRow) => void
}) {
  const isLinked = Boolean(row.override?.linkedDocumentId)
  const selectedValue = row.override?.selectedDocumentId ?? ""
  const documentHelper = row.effectiveDocument
    ? getComplianceStatusHelper(row.effectiveDocument, today)
    : "No matching document"

  return (
    <>
      <TableRow className="border-zinc-200 hover:bg-zinc-50/70">
        <TableCell className="whitespace-normal px-4 py-3">
          <div className="min-w-0">
            <p className="font-medium leading-5 text-zinc-950">
              {row.requirement.label}
            </p>
            {row.requirement.notes ? (
              <p className="mt-1 line-clamp-2 text-xs leading-5 text-zinc-500">
                {row.requirement.notes}
              </p>
            ) : null}
          </div>
        </TableCell>
        <TableCell className="py-3">
          <Badge
            variant="outline"
            className={cn(
              "rounded-md font-medium",
              row.requirement.mandatory
                ? "border-red-200 bg-red-50 text-red-700"
                : "border-zinc-200 bg-zinc-50 text-zinc-700"
            )}
          >
            {row.requirement.mandatory ? "Yes" : "No"}
          </Badge>
        </TableCell>
        <TableCell className="py-3">
          <div className="min-w-0 space-y-1">
            <Select
              value={selectedValue}
              aria-label={`Select evidence document for ${row.requirement.label}`}
              className="h-8 text-xs"
              onChange={(event) =>
                onSelectDocument(row, event.currentTarget.value)
              }
            >
              <option value="">
                {row.automaticDocument
                  ? `Automatic: ${row.automaticDocument.documentType}`
                  : "No automatic suggestion"}
              </option>
              {documents.map((document) => (
                <option key={document.id} value={document.id}>
                  {getDocumentOptionLabel(document, today)}
                </option>
              ))}
            </Select>
            <p className="truncate text-[11px] text-zinc-500">
              {row.matchSource}
            </p>
          </div>
        </TableCell>
        <TableCell className="py-3">
          <div className="flex min-w-0 flex-col items-start gap-1">
            <Badge
              variant="outline"
              className={cn(
                "rounded-md font-medium",
                documentStatusStyles[row.documentStatus]
              )}
            >
              {row.documentStatus}
            </Badge>
            <span className="max-w-32 truncate text-[11px] text-zinc-500">
              {documentHelper}
            </span>
          </div>
        </TableCell>
        <TableCell className="py-3">
          <Badge
            variant="outline"
            className={cn(
              "rounded-md font-medium",
              matchStatusStyles[row.matchStatus]
            )}
          >
            {row.matchStatus}
          </Badge>
        </TableCell>
        <TableCell className="py-3 text-sm tabular-nums text-zinc-700">
          {formatDate(row.expiryDate)}
        </TableCell>
        <TableCell className="px-4 py-3">
          <div className="flex justify-end gap-1">
            {isLinked ? (
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                className="rounded-md text-red-700 hover:bg-red-50 hover:text-red-800"
                onClick={() => onUnlinkEvidence(row)}
                aria-label={`Unlink evidence for ${row.requirement.label}`}
              >
                <Unlink2Icon aria-hidden="true" />
              </Button>
            ) : (
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                className="rounded-md"
                onClick={() => onLinkEvidence(row)}
                aria-label={`Link evidence for ${row.requirement.label}`}
              >
                <Link2Icon aria-hidden="true" />
              </Button>
            )}
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              className="rounded-md"
              disabled={!row.effectiveDocument}
              onClick={() => onOpenDrawer(row.effectiveDocument)}
              aria-label={`Open matched document details for ${row.requirement.label}`}
            >
              <ExternalLinkIcon aria-hidden="true" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              className="rounded-md"
              onClick={onToggleExpanded}
              aria-expanded={expanded}
              aria-label={`Open manual review controls for ${row.requirement.label}`}
            >
              <NotebookPenIcon aria-hidden="true" />
            </Button>
          </div>
        </TableCell>
      </TableRow>
      {expanded ? (
        <TableRow className="border-zinc-200 bg-zinc-50/70 hover:bg-zinc-50/70">
          <TableCell colSpan={7} className="whitespace-normal px-4 py-3">
            <div className="grid min-w-0 gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,0.55fr)]">
              <div className="min-w-0">
                <label
                  htmlFor={`${row.requirement.id}-notes`}
                  className="text-xs font-semibold text-zinc-600"
                >
                  Review notes
                </label>
                <Textarea
                  id={`${row.requirement.id}-notes`}
                  value={row.override?.notes ?? ""}
                  className="mt-1 min-h-20 bg-white text-sm"
                  placeholder="Add evidence notes, review context or follow-up actions."
                  onChange={(event) => onNotesChange(event.currentTarget.value)}
                />
              </div>
              <div className="min-w-0 rounded-lg border border-zinc-200 bg-white p-3">
                <div className="flex min-w-0 items-start gap-2">
                  <CircleSlashIcon
                    aria-hidden="true"
                    className="mt-0.5 size-4 shrink-0 text-zinc-500"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-zinc-950">
                      Not Applicable
                    </p>
                    <p className="mt-1 text-xs leading-5 text-zinc-500">
                      Exclude this requirement from the compliance score only
                      when the tender permits an exception.
                    </p>
                  </div>
                </div>
                <label
                  htmlFor={`${row.requirement.id}-not-applicable-reason`}
                  className="mt-3 block text-xs font-semibold text-zinc-600"
                >
                  Required reason
                </label>
                <Textarea
                  id={`${row.requirement.id}-not-applicable-reason`}
                  value={notApplicableDraft}
                  className="mt-1 min-h-16 bg-white text-sm"
                  aria-invalid={Boolean(notApplicableError)}
                  aria-describedby={
                    notApplicableError
                      ? `${row.requirement.id}-not-applicable-error`
                      : undefined
                  }
                  placeholder="Enter the audit reason for excluding this requirement."
                  onChange={(event) =>
                    onNotApplicableDraftChange(event.currentTarget.value)
                  }
                />
                {notApplicableError ? (
                  <p
                    id={`${row.requirement.id}-not-applicable-error`}
                    role="alert"
                    className="mt-1 flex items-start gap-1.5 text-xs leading-5 text-red-700"
                  >
                    <AlertCircleIcon
                      aria-hidden="true"
                      className="mt-0.5 size-3.5 shrink-0"
                    />
                    {notApplicableError}
                  </p>
                ) : null}
                <div className="mt-3 flex min-w-0 flex-col gap-2 sm:flex-row">
                  <Button
                    type="button"
                    size="sm"
                    className="w-full rounded-lg bg-slate-950 hover:bg-slate-800 sm:w-auto"
                    onClick={() => onSaveNotApplicable(row)}
                  >
                    <CircleSlashIcon aria-hidden="true" />
                    Mark Not Applicable
                  </Button>
                  {row.matchStatus === "Not Applicable" ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="w-full rounded-lg bg-white sm:w-auto"
                      onClick={() => onClearNotApplicable(row)}
                    >
                      <RefreshCwIcon aria-hidden="true" />
                      Clear
                    </Button>
                  ) : null}
                </div>
              </div>
            </div>
          </TableCell>
        </TableRow>
      ) : null}
    </>
  )
}

function ComplianceReviewSkeleton() {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <section className="flex min-w-0 flex-col gap-4 border-b border-zinc-200 pb-4 xl:flex-row xl:items-end xl:justify-between">
        <div className="min-w-0 flex-1">
          <Skeleton className="h-8 w-40" />
          <Skeleton className="mt-3 h-8 w-full max-w-3xl" />
          <Skeleton className="mt-2 h-4 w-full max-w-xl" />
        </div>
        <div className="grid min-w-0 gap-2 sm:grid-cols-2 xl:min-w-[35rem] xl:grid-cols-4">
          {Array.from({ length: 4 }, (_, index) => (
            <Skeleton key={index} className="h-16 rounded-lg" />
          ))}
        </div>
      </section>
      <div className="grid min-w-0 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <Skeleton key={index} className="h-28 rounded-lg" />
        ))}
      </div>
      <Card className="rounded-lg border border-zinc-200 bg-white shadow-xs ring-0">
        <CardHeader className="border-b border-zinc-200">
          <Skeleton className="h-5 w-52" />
          <Skeleton className="mt-2 h-4 w-80 max-w-full" />
        </CardHeader>
        <CardContent className="space-y-3 p-4">
          {Array.from({ length: 6 }, (_, index) => (
            <Skeleton key={index} className="h-12 rounded-md" />
          ))}
        </CardContent>
      </Card>
    </div>
  )
}
