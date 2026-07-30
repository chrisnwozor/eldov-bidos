"use client"

import Link from "next/link"
import type { ReactNode } from "react"
import { useEffect, useMemo, useRef, useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import {
  AlertCircleIcon,
  ArrowLeftIcon,
  CheckCircle2Icon,
  ClipboardCheckIcon,
  FileSearchIcon,
  FileTextIcon,
  LockIcon,
  PackageCheckIcon,
  SaveIcon,
  SendIcon,
  ShieldCheckIcon,
} from "lucide-react"
import { useForm } from "react-hook-form"
import { z } from "zod"

import type { OpportunityOwner } from "@/lib/mock-data"
import { opportunityOwners } from "@/lib/mock-data"
import {
  submissionApprovalDefinitions,
  submissionChecklistDefinitions,
  useDemoOpportunityStore,
  type OpportunitySubmissionApproval,
  type OpportunitySubmissionChecklistItem,
  type OpportunitySubmissionRecord,
  type OpportunitySubmissionRecordInput,
  type SubmissionApprovalId,
  type SubmissionApprovalStatus,
} from "@/lib/demo-opportunity-store"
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
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Textarea } from "@/components/ui/textarea"
import {
  dateFormatter,
  stageStyles,
} from "@/components/opportunities/opportunity-utils"
import { OpportunityWorkflowNav } from "@/components/opportunities/opportunity-workflow-nav"

type ToastState = {
  tone: "success" | "error"
  message: string
}

type ApprovalDraft = {
  reviewerName: string
  reviewDate: string
  notes: string
}

type SubmissionSummary = {
  approvedApprovals: number
  approvalCompletionPercentage: number
  completedRequiredChecklistItems: number
  requiredChecklistItems: number
  checklistCompletionPercentage: number
  readiness: number
  allRequiredApprovalsApproved: boolean
  allRequiredChecklistCompleted: boolean
  overallApprovalStatus: SubmissionApprovalStatus
}

const dateInputPattern = /^\d{4}-\d{2}-\d{2}$/
const timeInputPattern = /^([01]\d|2[0-3]):[0-5]\d$/

const submissionFormSchema = z.object({
  submissionMethod: z.string().trim().min(1, "Select a submission method."),
  submittedBy: z.string().trim().min(2, "Enter the submitting officer."),
  submissionDate: z.string().regex(dateInputPattern, "Enter a valid date."),
  submissionTime: z.string().regex(timeInputPattern, "Enter a valid time."),
  receivingOfficer: z.string().trim().min(2, "Enter the receiving officer."),
  acknowledgementNumber: z
    .string()
    .trim()
    .min(1, "Enter the acknowledgement or receipt number."),
  submissionNotes: z.string(),
  receiptFilename: z.string(),
  photographFilename: z.string(),
})

type SubmissionFormValues = z.infer<typeof submissionFormSchema>

const approvalStatusStyles: Record<SubmissionApprovalStatus, string> = {
  Pending: "border-zinc-200 bg-zinc-50 text-zinc-700",
  Approved: "border-emerald-200 bg-emerald-50 text-emerald-700",
  Rejected: "border-red-200 bg-red-50 text-red-700",
}

const dateTimeFormatter = new Intl.DateTimeFormat("en-NG", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
})

function getDateInputValue(date: Date) {
  const year = date.getFullYear()
  const month = `${date.getMonth() + 1}`.padStart(2, "0")
  const day = `${date.getDate()}`.padStart(2, "0")

  return `${year}-${month}-${day}`
}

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

function formatSubmissionDateTime(date: string, time: string) {
  if (!date || !time) {
    return "Pending"
  }

  return dateTimeFormatter.format(new Date(`${date}T${time}`))
}

function getDefaultSubmissionRecord(
  opportunityId: string
): OpportunitySubmissionRecord {
  const today = getDateInputValue(new Date())

  return {
    opportunityId,
    lastUpdated: today,
    approvals: submissionApprovalDefinitions.map((definition) => ({
      id: definition.id,
      status: "Pending",
      reviewerName: definition.defaultReviewerName,
      reviewDate: "",
      notes: "",
      updatedAt: today,
    })),
    checklistItems: submissionChecklistDefinitions.map((definition) => ({
      id: definition.id,
      required: definition.requirementRule === "always",
      completed: false,
      owner: definition.defaultOwner,
      notes: "",
      updatedAt: today,
    })),
    readyMarkedAt: null,
    submission: null,
  }
}

function getApprovalDefinition(id: SubmissionApprovalId) {
  return (
    submissionApprovalDefinitions.find((definition) => definition.id === id) ??
    submissionApprovalDefinitions[0]
  )
}

function getChecklistDefinition(id: OpportunitySubmissionChecklistItem["id"]) {
  return (
    submissionChecklistDefinitions.find((definition) => definition.id === id) ??
    submissionChecklistDefinitions[0]
  )
}

function calculateSubmissionSummary(
  submission: OpportunitySubmissionRecord
): SubmissionSummary {
  const approvedApprovals = submission.approvals.filter(
    (approval) => approval.status === "Approved"
  ).length
  const requiredChecklistItems = submission.checklistItems.filter(
    (item) => item.required
  )
  const completedRequiredChecklistItems = requiredChecklistItems.filter(
    (item) => item.completed
  ).length
  const approvalCompletionPercentage = Math.round(
    (approvedApprovals / submissionApprovalDefinitions.length) * 100
  )
  const checklistCompletionPercentage =
    requiredChecklistItems.length === 0
      ? 100
      : Math.round(
          (completedRequiredChecklistItems / requiredChecklistItems.length) *
            100
        )
  const allRequiredApprovalsApproved =
    approvedApprovals === submissionApprovalDefinitions.length
  const allRequiredChecklistCompleted =
    completedRequiredChecklistItems === requiredChecklistItems.length
  const readiness =
    submission.submission !== null
      ? 100
      : submission.readyMarkedAt
        ? 90
        : Math.round(
            approvalCompletionPercentage * 0.45 +
              checklistCompletionPercentage * 0.45
          )

  return {
    approvedApprovals,
    approvalCompletionPercentage,
    completedRequiredChecklistItems,
    requiredChecklistItems: requiredChecklistItems.length,
    checklistCompletionPercentage,
    readiness,
    allRequiredApprovalsApproved,
    allRequiredChecklistCompleted,
    overallApprovalStatus: getOverallApprovalStatus(submission.approvals),
  }
}

function getOverallApprovalStatus(
  approvals: readonly OpportunitySubmissionApproval[]
): SubmissionApprovalStatus {
  if (approvals.some((approval) => approval.status === "Rejected")) {
    return "Rejected"
  }

  if (approvals.every((approval) => approval.status === "Approved")) {
    return "Approved"
  }

  return "Pending"
}

function getDirectorBlockers(
  approvals: readonly OpportunitySubmissionApproval[]
) {
  return submissionApprovalDefinitions
    .filter((definition) => definition.id !== "managing-director")
    .filter((definition) => {
      const approval = approvals.find((item) => item.id === definition.id)

      return approval?.status !== "Approved"
    })
    .map((definition) => `${definition.label} must be approved first.`)
}

function getReadinessBlockers(submission: OpportunitySubmissionRecord) {
  const approvalBlockers = submission.approvals
    .filter((approval) => approval.status !== "Approved")
    .map((approval) => `${getApprovalDefinition(approval.id).label} is ${approval.status}.`)
  const checklistBlockers = submission.checklistItems
    .filter((item) => item.required && !item.completed)
    .map((item) => `${getChecklistDefinition(item.id).label} is incomplete.`)

  return [...approvalBlockers, ...checklistBlockers]
}

function getApprovalDrafts(
  approvals: readonly OpportunitySubmissionApproval[]
) {
  return submissionApprovalDefinitions.reduce<Record<SubmissionApprovalId, ApprovalDraft>>(
    (drafts, definition) => {
      const approval = approvals.find((item) => item.id === definition.id)

      drafts[definition.id] = {
        reviewerName:
          approval?.reviewerName || definition.defaultReviewerName,
        reviewDate: approval?.reviewDate ?? "",
        notes: approval?.notes ?? "",
      }

      return drafts
    },
    {
      technical: {
        reviewerName: "",
        reviewDate: "",
        notes: "",
      },
      compliance: {
        reviewerName: "",
        reviewDate: "",
        notes: "",
      },
      commercial: {
        reviewerName: "",
        reviewDate: "",
        notes: "",
      },
      "managing-director": {
        reviewerName: "",
        reviewDate: "",
        notes: "",
      },
    }
  )
}

function getApprovalSignature(
  approvals: readonly OpportunitySubmissionApproval[]
) {
  return approvals
    .map(
      (approval) =>
        `${approval.id}:${approval.status}:${approval.reviewerName}:${approval.reviewDate}:${approval.notes}`
    )
    .join("|")
}

function getDefaultSubmissionFormValues(
  submittedBy: string
): SubmissionFormValues {
  return {
    submissionMethod: "Physical submission",
    submittedBy,
    submissionDate: getDateInputValue(new Date()),
    submissionTime: "12:00",
    receivingOfficer: "",
    acknowledgementNumber: "",
    submissionNotes: "",
    receiptFilename: "",
    photographFilename: "",
  }
}

export function SubmissionClient({ opportunityId }: { opportunityId: string }) {
  const toastTimeoutRef = useRef<number | null>(null)
  const appliedApprovalSignatureRef = useRef<string | null>(null)
  const {
    state,
    isHydrated,
    saveSubmissionApproval,
    saveSubmissionChecklistItem,
    markOpportunityReadyForSubmission,
    recordOpportunitySubmission,
  } = useDemoOpportunityStore()
  const [toast, setToast] = useState<ToastState | null>(null)
  const [submissionDialogOpen, setSubmissionDialogOpen] = useState(false)
  const [readinessBlockers, setReadinessBlockers] = useState<string[] | null>(
    null
  )
  const [approvalErrors, setApprovalErrors] = useState<
    Partial<Record<SubmissionApprovalId, string>>
  >({})
  const opportunity =
    state.opportunities.find((item) => item.id === opportunityId) ?? null
  const intakeReview =
    state.intakeReviews.find((review) => review.opportunityId === opportunityId) ??
    null
  const submission = useMemo(
    () =>
      state.submissions.find((item) => item.opportunityId === opportunityId) ??
      getDefaultSubmissionRecord(opportunityId),
    [opportunityId, state.submissions]
  )
  const [approvalDrafts, setApprovalDrafts] = useState(() =>
    getApprovalDrafts(submission.approvals)
  )
  const summary = useMemo(
    () => calculateSubmissionSummary(submission),
    [submission]
  )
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
  const currentStage = opportunity?.stage ?? "Assessment"
  const directorBlockers = getDirectorBlockers(submission.approvals)
  const canRecordSubmission =
    summary.allRequiredApprovalsApproved &&
    summary.allRequiredChecklistCompleted &&
    Boolean(
      submission.readyMarkedAt ||
        currentStage === "Ready to Submit" ||
        currentStage === "Submitted"
    )

  useEffect(() => {
    return () => {
      if (toastTimeoutRef.current) {
        window.clearTimeout(toastTimeoutRef.current)
      }
    }
  }, [])

  useEffect(() => {
    if (!isHydrated) {
      return
    }

    const signature = getApprovalSignature(submission.approvals)

    if (appliedApprovalSignatureRef.current === signature) {
      return
    }

    setApprovalDrafts(getApprovalDrafts(submission.approvals))
    appliedApprovalSignatureRef.current = signature
  }, [isHydrated, submission.approvals])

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

  function updateApprovalDraft(
    approvalId: SubmissionApprovalId,
    update: Partial<ApprovalDraft>
  ) {
    setApprovalDrafts((current) => ({
      ...current,
      [approvalId]: {
        ...current[approvalId],
        ...update,
      },
    }))
    setApprovalErrors((current) => {
      const nextErrors = { ...current }
      delete nextErrors[approvalId]
      return nextErrors
    })
  }

  function updateApprovalStatus(
    approvalId: SubmissionApprovalId,
    status: SubmissionApprovalStatus
  ) {
    const draft = approvalDrafts[approvalId]
    const notes = draft.notes.trim()

    if (status === "Rejected" && notes.length === 0) {
      setApprovalErrors((current) => ({
        ...current,
        [approvalId]: "Add notes before rejecting this approval.",
      }))
      showToast({
        tone: "error",
        message: "Rejection notes are required.",
      })
      return
    }

    if (
      approvalId === "managing-director" &&
      status !== "Pending" &&
      directorBlockers.length > 0
    ) {
      setApprovalErrors((current) => ({
        ...current,
        [approvalId]: "Resolve prerequisite approvals before final sign-off.",
      }))
      showToast({
        tone: "error",
        message: "Final Director Approval is blocked.",
      })
      return
    }

    saveSubmissionApproval(opportunityId, {
      id: approvalId,
      status,
      reviewerName:
        draft.reviewerName.trim() ||
        getApprovalDefinition(approvalId).defaultReviewerName,
      reviewDate: draft.reviewDate || getDateInputValue(new Date()),
      notes,
    })
    setReadinessBlockers(null)
    showToast({
      tone: status === "Approved" ? "success" : "error",
      message:
        status === "Approved"
          ? `${getApprovalDefinition(approvalId).label} approved.`
          : `${getApprovalDefinition(approvalId).label} rejected.`,
    })
  }

  function handleMarkReady() {
    const blockers = getReadinessBlockers(submission)

    if (blockers.length > 0) {
      setReadinessBlockers(blockers)
      showToast({
        tone: "error",
        message: "Resolve approval and checklist blockers first.",
      })
      return
    }

    markOpportunityReadyForSubmission(opportunityId)
    setReadinessBlockers(null)
    showToast({
      tone: "success",
      message: "Opportunity marked Ready to Submit at 90% readiness.",
    })
  }

  function handleRecordSubmission(values: SubmissionFormValues) {
    const input: OpportunitySubmissionRecordInput = values

    recordOpportunitySubmission(opportunityId, input)
    setSubmissionDialogOpen(false)
    showToast({
      tone: "success",
      message: "Submission recorded. Opportunity moved to Submitted.",
    })
  }

  if (!isHydrated) {
    return <SubmissionSkeleton />
  }

  if (!opportunity) {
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
            render={<Link href="/opportunities" />}
          >
            <ArrowLeftIcon aria-hidden="true" />
            Back to Opportunities
          </Button>
          <p className="text-xs font-semibold uppercase tracking-normal text-amber-700">
            Approvals and submission
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-normal text-zinc-950 sm:text-[1.9rem]">
            {title}
          </h1>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-zinc-600">
            {agency}
          </p>
          <OpportunityWorkflowNav opportunityId={opportunityId} active="submission" />
        </div>
        <div className="grid min-w-0 gap-2 sm:grid-cols-2 xl:min-w-[43rem] xl:grid-cols-5">
          <HeaderMetric label="Deadline">
            {formatSubmissionDeadline(submissionDeadline)}
          </HeaderMetric>
          <HeaderMetric label="Current stage">
            <Badge
              variant="outline"
              className={cn("rounded-md font-medium", stageStyles[currentStage])}
            >
              {currentStage}
            </Badge>
          </HeaderMetric>
          <HeaderMetric label="Readiness">
            <span className="tabular-nums">{summary.readiness}%</span>
          </HeaderMetric>
          <HeaderMetric label="Approval status">
            <Badge
              variant="outline"
              className={cn(
                "rounded-md font-medium",
                approvalStatusStyles[summary.overallApprovalStatus]
              )}
            >
              {summary.overallApprovalStatus}
            </Badge>
          </HeaderMetric>
          <HeaderMetric label="Submission">
            {submission.submission ? "Recorded" : "Not recorded"}
          </HeaderMetric>
        </div>
      </section>

      <section
        aria-label="Submission summary"
        className="grid min-w-0 gap-3 md:grid-cols-2 xl:grid-cols-4"
      >
        <SummaryTile
          label="Approvals"
          value={`${summary.approvedApprovals}/${submissionApprovalDefinitions.length}`}
          helper={`${summary.approvalCompletionPercentage}% approval completion`}
          tone={summary.allRequiredApprovalsApproved ? "success" : "warning"}
          icon={ShieldCheckIcon}
        />
        <SummaryTile
          label="Checklist"
          value={`${summary.completedRequiredChecklistItems}/${summary.requiredChecklistItems}`}
          helper={`${summary.checklistCompletionPercentage}% required checks complete`}
          tone={summary.allRequiredChecklistCompleted ? "success" : "warning"}
          icon={ClipboardCheckIcon}
        />
        <SummaryTile
          label="Readiness"
          value={`${summary.readiness}%`}
          helper={
            submission.submission
              ? "Submitted"
              : submission.readyMarkedAt
                ? "Ready to submit"
                : "Calculated from approvals and required checks"
          }
          tone={summary.readiness >= 90 ? "success" : "neutral"}
          icon={PackageCheckIcon}
        />
        <SummaryTile
          label="Receipt"
          value={submission.submission?.acknowledgementNumber || "Pending"}
          helper="Acknowledgement stored in local demo data"
          tone={submission.submission ? "success" : "neutral"}
          icon={FileTextIcon}
        />
      </section>

      <ApprovalSection
        approvals={submission.approvals}
        approvalDrafts={approvalDrafts}
        approvalErrors={approvalErrors}
        directorBlockers={directorBlockers}
        onDraftChange={updateApprovalDraft}
        onStatusChange={updateApprovalStatus}
      />

      <ChecklistSection
        items={submission.checklistItems}
        onItemChange={(update) => {
          saveSubmissionChecklistItem(opportunityId, update)
          setReadinessBlockers(null)
        }}
      />

      <ActionSection
        submission={submission}
        summary={summary}
        blockers={readinessBlockers}
        canRecordSubmission={canRecordSubmission}
        onMarkReady={handleMarkReady}
        onRecordSubmission={() => setSubmissionDialogOpen(true)}
      />

      {submission.submission ? (
        <ReceiptDetails submission={submission.submission} />
      ) : null}

      <SubmissionDialog
        open={submissionDialogOpen}
        submittedBy={opportunity.owner === "Unassigned" ? "" : opportunity.owner}
        onOpenChange={setSubmissionDialogOpen}
        onSave={handleRecordSubmission}
      />

      {toast ? (
        <Toast toast={toast} />
      ) : null}
    </div>
  )
}

function ApprovalSection({
  approvals,
  approvalDrafts,
  approvalErrors,
  directorBlockers,
  onDraftChange,
  onStatusChange,
}: {
  approvals: readonly OpportunitySubmissionApproval[]
  approvalDrafts: Record<SubmissionApprovalId, ApprovalDraft>
  approvalErrors: Partial<Record<SubmissionApprovalId, string>>
  directorBlockers: readonly string[]
  onDraftChange: (
    approvalId: SubmissionApprovalId,
    update: Partial<ApprovalDraft>
  ) => void
  onStatusChange: (
    approvalId: SubmissionApprovalId,
    status: SubmissionApprovalStatus
  ) => void
}) {
  return (
    <section className="min-w-0 rounded-lg border border-zinc-200 bg-white shadow-xs">
      <div className="border-b border-zinc-200 px-4 py-3">
        <h2 className="text-base font-semibold text-zinc-950">
          Approval Workflow
        </h2>
        <p className="mt-1 text-sm leading-6 text-zinc-500">
          Technical, compliance and commercial approvals must precede final
          Managing Director sign-off.
        </p>
      </div>
      <div className="grid min-w-0 gap-3 p-4 md:grid-cols-2 xl:grid-cols-4">
        {approvals.map((approval) => {
          const definition = getApprovalDefinition(approval.id)
          const draft = approvalDrafts[approval.id]
          const error = approvalErrors[approval.id]
          const isDirectorApproval = approval.id === "managing-director"
          const blocked = isDirectorApproval && directorBlockers.length > 0

          return (
            <Card
              key={approval.id}
              className="min-w-0 rounded-lg border border-zinc-200 bg-white shadow-xs ring-0"
            >
              <CardHeader className="border-b border-zinc-200 p-4">
                <div className="flex min-w-0 items-start justify-between gap-2">
                  <div className="min-w-0">
                    <CardTitle className="text-sm font-semibold text-zinc-950">
                      {definition.label}
                    </CardTitle>
                    <CardDescription className="mt-1 line-clamp-2 text-xs leading-5">
                      {definition.description}
                    </CardDescription>
                  </div>
                  <Badge
                    variant="outline"
                    className={cn(
                      "shrink-0 rounded-md font-medium",
                      approvalStatusStyles[approval.status]
                    )}
                  >
                    {approval.status}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-3 p-4">
                {blocked ? (
                  <div
                    role="alert"
                    className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs leading-5 text-amber-900"
                  >
                    <div className="flex items-start gap-2 font-semibold">
                      <LockIcon
                        aria-hidden="true"
                        className="mt-0.5 size-3.5 shrink-0"
                      />
                      Final approval blocked
                    </div>
                    <ul className="mt-1 space-y-1">
                      {directorBlockers.map((blocker) => (
                        <li key={blocker}>{blocker}</li>
                      ))}
                    </ul>
                  </div>
                ) : null}
                <FormField
                  id={`${approval.id}-reviewer`}
                  label="Reviewer name"
                >
                  <Input
                    id={`${approval.id}-reviewer`}
                    value={draft.reviewerName}
                    className="bg-white"
                    onChange={(event) =>
                      onDraftChange(approval.id, {
                        reviewerName: event.currentTarget.value,
                      })
                    }
                  />
                </FormField>
                <FormField id={`${approval.id}-date`} label="Review date">
                  <Input
                    id={`${approval.id}-date`}
                    type="date"
                    value={draft.reviewDate}
                    className="bg-white"
                    onChange={(event) =>
                      onDraftChange(approval.id, {
                        reviewDate: event.currentTarget.value,
                      })
                    }
                  />
                </FormField>
                <FormField
                  id={`${approval.id}-notes`}
                  label="Notes"
                  error={error}
                >
                  <Textarea
                    id={`${approval.id}-notes`}
                    value={draft.notes}
                    rows={3}
                    aria-invalid={Boolean(error)}
                    aria-describedby={
                      error ? `${approval.id}-notes-error` : undefined
                    }
                    className="min-h-20 bg-white text-sm"
                    placeholder="Approval notes or rejection reason"
                    onChange={(event) =>
                      onDraftChange(approval.id, {
                        notes: event.currentTarget.value,
                      })
                    }
                  />
                </FormField>
                <div className="grid min-w-0 gap-2 sm:grid-cols-2">
                  <Button
                    type="button"
                    className="rounded-lg bg-slate-950 hover:bg-slate-800"
                    disabled={blocked}
                    onClick={() => onStatusChange(approval.id, "Approved")}
                  >
                    <CheckCircle2Icon aria-hidden="true" />
                    Approve
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    className="rounded-lg border-red-200 bg-white text-red-700 hover:bg-red-50 hover:text-red-800"
                    disabled={blocked}
                    onClick={() => onStatusChange(approval.id, "Rejected")}
                  >
                    <AlertCircleIcon aria-hidden="true" />
                    Reject
                  </Button>
                </div>
                <p className="text-[11px] leading-5 text-zinc-500">
                  Last reviewed: {formatDate(approval.reviewDate)}
                </p>
              </CardContent>
            </Card>
          )
        })}
      </div>
    </section>
  )
}

function ChecklistSection({
  items,
  onItemChange,
}: {
  items: readonly OpportunitySubmissionChecklistItem[]
  onItemChange: (update: Parameters<
    ReturnType<typeof useDemoOpportunityStore>["saveSubmissionChecklistItem"]
  >[1]) => void
}) {
  return (
    <section className="min-w-0 rounded-lg border border-zinc-200 bg-white shadow-xs">
      <div className="flex min-w-0 flex-col gap-3 border-b border-zinc-200 px-4 py-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0">
          <h2 className="text-base font-semibold text-zinc-950">
            Submission Checklist
          </h2>
          <p className="mt-1 text-sm leading-6 text-zinc-500">
            Packaging, proposal and delivery checks required before tender
            submission.
          </p>
        </div>
        <div className="grid min-w-0 gap-2 sm:grid-cols-2 lg:min-w-72">
          <CompactMetric
            label="Required"
            value={items.filter((item) => item.required).length.toString()}
          />
          <CompactMetric
            label="Complete"
            value={items
              .filter((item) => item.required && item.completed)
              .length.toString()}
          />
        </div>
      </div>
      <div className="divide-y divide-zinc-200">
        {items.map((item) => {
          const definition = getChecklistDefinition(item.id)

          return (
            <div
              key={item.id}
              className="grid min-w-0 gap-3 px-4 py-3 xl:grid-cols-[minmax(0,1.1fr)_7rem_13rem_minmax(0,1fr)] xl:items-start"
            >
              <label
                htmlFor={`${item.id}-completed`}
                className="flex min-w-0 cursor-pointer items-start gap-3"
              >
                <input
                  id={`${item.id}-completed`}
                  type="checkbox"
                  checked={item.completed}
                  className="mt-0.5 size-4 shrink-0 rounded border-zinc-300 accent-slate-950 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-amber-500/40"
                  onChange={(event) =>
                    onItemChange({
                      id: item.id,
                      completed: event.currentTarget.checked,
                    })
                  }
                />
                <span className="min-w-0">
                  <span className="block text-sm font-medium leading-5 text-zinc-950">
                    {definition.label}
                  </span>
                  <span className="mt-1 block text-xs leading-5 text-zinc-500">
                    {definition.helper}
                  </span>
                </span>
              </label>
              <div>
                <Badge
                  variant="outline"
                  className={cn(
                    "rounded-md font-medium",
                    item.required
                      ? "border-red-200 bg-red-50 text-red-700"
                      : "border-zinc-200 bg-zinc-50 text-zinc-700"
                  )}
                >
                  {item.required ? "Required" : "Optional"}
                </Badge>
              </div>
              <div className="min-w-0">
                <Label
                  htmlFor={`${item.id}-owner`}
                  className="mb-1.5 text-xs font-semibold text-zinc-600"
                >
                  Owner
                </Label>
                <Select
                  id={`${item.id}-owner`}
                  value={item.owner}
                  className="bg-white"
                  onChange={(event) =>
                    onItemChange({
                      id: item.id,
                      owner: event.currentTarget.value as OpportunityOwner,
                    })
                  }
                >
                  {opportunityOwners.map((owner) => (
                    <option key={owner} value={owner}>
                      {owner}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="min-w-0">
                <Label
                  htmlFor={`${item.id}-notes`}
                  className="mb-1.5 text-xs font-semibold text-zinc-600"
                >
                  Notes
                </Label>
                <Textarea
                  id={`${item.id}-notes`}
                  value={item.notes}
                  rows={2}
                  className="min-h-16 bg-white text-sm"
                  placeholder="Add checklist notes"
                  onChange={(event) =>
                    onItemChange({
                      id: item.id,
                      notes: event.currentTarget.value,
                    })
                  }
                />
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}

function ActionSection({
  submission,
  summary,
  blockers,
  canRecordSubmission,
  onMarkReady,
  onRecordSubmission,
}: {
  submission: OpportunitySubmissionRecord
  summary: SubmissionSummary
  blockers: readonly string[] | null
  canRecordSubmission: boolean
  onMarkReady: () => void
  onRecordSubmission: () => void
}) {
  const readyBlocked =
    !summary.allRequiredApprovalsApproved ||
    !summary.allRequiredChecklistCompleted
  const recordBlocked =
    !canRecordSubmission && submission.submission === null

  return (
    <section className="min-w-0 rounded-lg border border-zinc-200 bg-white shadow-xs">
      <div className="grid min-w-0 gap-3 p-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
        <div className="min-w-0">
          <h2 className="text-base font-semibold text-zinc-950">
            Submission Controls
          </h2>
          <p className="mt-1 text-sm leading-6 text-zinc-500">
            Move the opportunity to Ready to Submit, then record delivery or
            portal acknowledgement details.
          </p>
          {recordBlocked && !readyBlocked ? (
            <p className="mt-2 flex items-start gap-2 text-sm leading-6 text-amber-900">
              <LockIcon
                aria-hidden="true"
                className="mt-1 size-4 shrink-0 text-amber-700"
              />
              Mark ready before recording final submission details.
            </p>
          ) : null}
        </div>
        <div className="grid min-w-0 gap-2 sm:grid-cols-2 lg:min-w-[24rem]">
          <Button
            type="button"
            className="rounded-lg bg-slate-950 hover:bg-slate-800"
            disabled={submission.submission !== null}
            onClick={onMarkReady}
          >
            <PackageCheckIcon aria-hidden="true" />
            Mark Ready for Submission
          </Button>
          <Button
            type="button"
            variant="outline"
            className="rounded-lg bg-white"
            disabled={!canRecordSubmission || submission.submission !== null}
            onClick={onRecordSubmission}
          >
            <SendIcon aria-hidden="true" />
            Record Submission
          </Button>
        </div>
      </div>
      {blockers && blockers.length > 0 ? (
        <div
          role="alert"
          className="border-t border-red-200 bg-red-50 px-4 py-3"
        >
          <div className="flex items-start gap-2 text-sm font-semibold text-red-800">
            <AlertCircleIcon
              aria-hidden="true"
              className="mt-0.5 size-4 shrink-0"
            />
            Submission readiness blocked
          </div>
          <ul className="mt-2 grid gap-1 text-sm leading-6 text-red-800 md:grid-cols-2">
            {blockers.map((blocker) => (
              <li key={blocker}>{blocker}</li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  )
}

function ReceiptDetails({
  submission,
}: {
  submission: OpportunitySubmissionRecord["submission"]
}) {
  if (!submission) {
    return null
  }

  return (
    <section className="min-w-0 rounded-lg border border-emerald-200 bg-emerald-50/70 shadow-xs">
      <div className="border-b border-emerald-200 px-4 py-3">
        <div className="flex min-w-0 items-start gap-2">
          <CheckCircle2Icon
            aria-hidden="true"
            className="mt-0.5 size-4 shrink-0 text-emerald-700"
          />
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-emerald-950">
              Submission Recorded
            </h2>
            <p className="mt-1 text-sm leading-6 text-emerald-900">
              Receipt details are preserved in the local demo opportunity
              store.
            </p>
          </div>
        </div>
      </div>
      <dl className="grid min-w-0 gap-3 p-4 sm:grid-cols-2 xl:grid-cols-4">
        <DetailItem label="Method" value={submission.submissionMethod} />
        <DetailItem label="Submitted by" value={submission.submittedBy} />
        <DetailItem
          label="Submission date"
          value={formatSubmissionDateTime(
            submission.submissionDate,
            submission.submissionTime
          )}
        />
        <DetailItem
          label="Receiving officer"
          value={submission.receivingOfficer}
        />
        <DetailItem
          label="Acknowledgement"
          value={submission.acknowledgementNumber}
        />
        <DetailItem
          label="Receipt filename"
          value={submission.receiptFilename || "Not captured"}
        />
        <DetailItem
          label="Photograph filename"
          value={submission.photographFilename || "Not captured"}
        />
        <DetailItem label="Recorded" value={formatDate(submission.recordedAt)} />
        {submission.submissionNotes ? (
          <div className="min-w-0 sm:col-span-2 xl:col-span-4">
            <dt className="text-xs font-semibold uppercase text-emerald-800">
              Submission notes
            </dt>
            <dd className="mt-1 text-sm leading-6 text-emerald-950">
              {submission.submissionNotes}
            </dd>
          </div>
        ) : null}
      </dl>
    </section>
  )
}

function SubmissionDialog({
  open,
  submittedBy,
  onOpenChange,
  onSave,
}: {
  open: boolean
  submittedBy: string
  onOpenChange: (open: boolean) => void
  onSave: (values: SubmissionFormValues) => void
}) {
  const {
    register,
    reset,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SubmissionFormValues>({
    resolver: zodResolver(submissionFormSchema),
    defaultValues: getDefaultSubmissionFormValues(submittedBy),
  })

  useEffect(() => {
    if (open) {
      reset(getDefaultSubmissionFormValues(submittedBy))
    }
  }, [open, reset, submittedBy])

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        <form
          className="flex min-h-0 flex-1 flex-col"
          onSubmit={handleSubmit((values) => {
            onSave(values)
            reset(getDefaultSubmissionFormValues(submittedBy))
          })}
          noValidate
        >
          <DialogHeader className="pr-12">
            <DialogTitle>Record Submission</DialogTitle>
            <DialogDescription>
              Capture tender delivery and acknowledgement metadata for this
              local demo record.
            </DialogDescription>
          </DialogHeader>
          <DialogBody className="grid min-w-0 gap-3 md:grid-cols-2">
            <SelectFormField
              id="submission-method"
              label="Submission method"
              error={errors.submissionMethod?.message}
            >
              <Select
                id="submission-method"
                aria-invalid={Boolean(errors.submissionMethod)}
                aria-describedby={
                  errors.submissionMethod
                    ? "submission-method-error"
                    : undefined
                }
                {...register("submissionMethod")}
              >
                <option value="Physical submission">Physical submission</option>
                <option value="Portal submission">Portal submission</option>
                <option value="Email submission">Email submission</option>
                <option value="Courier submission">Courier submission</option>
                <option value="Hybrid submission">Hybrid submission</option>
              </Select>
            </SelectFormField>
            <FormField
              id="submitted-by"
              label="Submitted by"
              error={errors.submittedBy?.message}
            >
              <Input
                id="submitted-by"
                aria-invalid={Boolean(errors.submittedBy)}
                aria-describedby={
                  errors.submittedBy ? "submitted-by-error" : undefined
                }
                placeholder="Kelechi Udo"
                {...register("submittedBy")}
              />
            </FormField>
            <FormField
              id="submission-date"
              label="Submission date"
              error={errors.submissionDate?.message}
            >
              <Input
                id="submission-date"
                type="date"
                aria-invalid={Boolean(errors.submissionDate)}
                aria-describedby={
                  errors.submissionDate ? "submission-date-error" : undefined
                }
                {...register("submissionDate")}
              />
            </FormField>
            <FormField
              id="submission-time"
              label="Submission time"
              error={errors.submissionTime?.message}
            >
              <Input
                id="submission-time"
                type="time"
                aria-invalid={Boolean(errors.submissionTime)}
                aria-describedby={
                  errors.submissionTime ? "submission-time-error" : undefined
                }
                {...register("submissionTime")}
              />
            </FormField>
            <FormField
              id="receiving-officer"
              label="Receiving officer"
              error={errors.receivingOfficer?.message}
            >
              <Input
                id="receiving-officer"
                aria-invalid={Boolean(errors.receivingOfficer)}
                aria-describedby={
                  errors.receivingOfficer
                    ? "receiving-officer-error"
                    : undefined
                }
                placeholder="Procurement desk officer"
                {...register("receivingOfficer")}
              />
            </FormField>
            <FormField
              id="acknowledgement-number"
              label="Acknowledgement or receipt number"
              error={errors.acknowledgementNumber?.message}
            >
              <Input
                id="acknowledgement-number"
                aria-invalid={Boolean(errors.acknowledgementNumber)}
                aria-describedby={
                  errors.acknowledgementNumber
                    ? "acknowledgement-number-error"
                    : undefined
                }
                placeholder="RSMW-REC-2026-014"
                {...register("acknowledgementNumber")}
              />
            </FormField>
            <FormField
              id="receipt-filename"
              label="Receipt filename"
              error={errors.receiptFilename?.message}
            >
              <Input
                id="receipt-filename"
                placeholder="receipt.pdf"
                {...register("receiptFilename")}
              />
            </FormField>
            <FormField
              id="photograph-filename"
              label="Photograph filename"
              error={errors.photographFilename?.message}
            >
              <Input
                id="photograph-filename"
                placeholder="submission-desk.jpg"
                {...register("photographFilename")}
              />
            </FormField>
            <FormField
              id="submission-notes"
              label="Submission notes"
              error={errors.submissionNotes?.message}
              className="md:col-span-2"
            >
              <Textarea
                id="submission-notes"
                rows={3}
                placeholder="Submission context, queue time or receipt remarks."
                {...register("submissionNotes")}
              />
            </FormField>
          </DialogBody>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              className="rounded-lg bg-white"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="rounded-lg bg-slate-950 hover:bg-slate-800"
              disabled={isSubmitting}
            >
              <SaveIcon aria-hidden="true" />
              Save Submission
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function HeaderMetric({
  label,
  children,
}: {
  label: string
  children: ReactNode
}) {
  return (
    <div className="min-w-0 rounded-lg border border-zinc-200 bg-white px-3 py-2 shadow-xs">
      <p className="text-[11px] font-semibold uppercase text-zinc-500">
        {label}
      </p>
      <div className="mt-1 min-w-0 truncate text-sm font-semibold text-zinc-900">
        {children}
      </div>
    </div>
  )
}

function SummaryTile({
  label,
  value,
  helper,
  tone,
  icon: Icon,
}: {
  label: string
  value: string
  helper: string
  tone: "neutral" | "success" | "warning"
  icon: typeof ShieldCheckIcon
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
              "mt-2 truncate text-lg font-semibold tracking-normal",
              tone === "success" && "text-emerald-700",
              tone === "warning" && "text-amber-800",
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

function CompactMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 rounded-lg border border-zinc-200 bg-white px-3 py-2">
      <p className="text-[11px] font-semibold uppercase text-zinc-500">
        {label}
      </p>
      <p className="mt-1 truncate text-sm font-semibold tabular-nums text-zinc-900">
        {value}
      </p>
    </div>
  )
}

function DetailItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs font-semibold uppercase text-emerald-800">
        {label}
      </dt>
      <dd className="mt-1 truncate text-sm font-medium text-emerald-950">
        {value}
      </dd>
    </div>
  )
}

function FormField({
  id,
  label,
  error,
  className,
  children,
}: {
  id: string
  label: string
  error?: string
  className?: string
  children: ReactNode
}) {
  return (
    <div className={cn("min-w-0", className)}>
      <Label htmlFor={id} className="mb-1.5 text-xs font-semibold text-zinc-600">
        {label}
      </Label>
      {children}
      {error ? (
        <p
          id={`${id}-error`}
          role="alert"
          className="mt-1.5 flex items-start gap-1.5 text-xs leading-5 text-red-700"
        >
          <AlertCircleIcon
            aria-hidden="true"
            className="mt-0.5 size-3.5 shrink-0"
          />
          {error}
        </p>
      ) : null}
    </div>
  )
}

function SelectFormField({
  id,
  label,
  error,
  children,
}: {
  id: string
  label: string
  error?: string
  children: ReactNode
}) {
  return (
    <FormField id={id} label={label} error={error}>
      {children}
    </FormField>
  )
}

function Toast({ toast }: { toast: ToastState }) {
  return (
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
  )
}

function SubmissionSkeleton() {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <section className="flex min-w-0 flex-col gap-4 border-b border-zinc-200 pb-4 xl:flex-row xl:items-end xl:justify-between">
        <div className="min-w-0 flex-1">
          <Skeleton className="h-8 w-44" />
          <Skeleton className="mt-3 h-8 w-full max-w-3xl" />
          <Skeleton className="mt-2 h-4 w-full max-w-xl" />
        </div>
        <div className="grid min-w-0 gap-2 sm:grid-cols-2 xl:min-w-[43rem] xl:grid-cols-5">
          {Array.from({ length: 5 }, (_, index) => (
            <Skeleton key={index} className="h-16 rounded-lg" />
          ))}
        </div>
      </section>
      <div className="grid min-w-0 gap-3 md:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <Skeleton key={index} className="h-28 rounded-lg" />
        ))}
      </div>
      <Card className="rounded-lg border border-zinc-200 bg-white shadow-xs ring-0">
        <CardHeader className="border-b border-zinc-200">
          <Skeleton className="h-5 w-56" />
          <Skeleton className="mt-2 h-4 w-96 max-w-full" />
        </CardHeader>
        <CardContent className="grid gap-3 p-4 md:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }, (_, index) => (
            <Skeleton key={index} className="h-72 rounded-lg" />
          ))}
        </CardContent>
      </Card>
    </div>
  )
}
