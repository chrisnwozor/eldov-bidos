"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import {
  AlertTriangleIcon,
  BriefcaseBusinessIcon,
  CalendarClockIcon,
  CheckCircleIcon,
  PlusIcon,
  SendIcon,
  UploadIcon,
} from "lucide-react"

import type { Opportunity } from "@/lib/mock-data"
import { Button } from "@/components/ui/button"
import { AddOpportunityDialog } from "@/components/opportunities/add-opportunity-dialog"
import type { AddOpportunityFormValues } from "@/components/opportunities/add-opportunity-dialog"
import {
  getDefaultOpportunityFilters,
  hasActiveOpportunityFilters,
  OpportunityFilterToolbar,
  type OpportunityFilters,
} from "@/components/opportunities/opportunity-filter-toolbar"
import {
  createOpportunityId,
  formatOpportunityValue,
  getDaysUntil,
  getDeadlineStatus,
  getToday,
  parseDate,
} from "@/components/opportunities/opportunity-utils"
import {
  OpportunitySummaryCard,
  type OpportunitySummaryCardData,
} from "@/components/opportunities/opportunity-summary-card"
import {
  OpportunitiesTable,
  OpportunitiesTableSkeleton,
  type DeadlineSortDirection,
} from "@/components/opportunities/opportunities-table"
import { UploadTenderDialog } from "@/components/opportunities/upload-tender-dialog"
import type { CompletedTenderUpload } from "@/components/opportunities/upload-tender-dialog"

function getDateInputValue(date: Date) {
  const year = date.getFullYear()
  const month = `${date.getMonth() + 1}`.padStart(2, "0")
  const day = `${date.getDate()}`.padStart(2, "0")

  return `${year}-${month}-${day}`
}

function getSummaryMetrics(
  opportunities: readonly Opportunity[],
  today: Date
): OpportunitySummaryCardData[] {
  const currentMonth = today.getMonth()
  const currentYear = today.getFullYear()
  const closingThisWeek = opportunities.filter((opportunity) => {
    if (!opportunity.deadline) {
      return false
    }

    const daysUntil = getDaysUntil(opportunity.deadline, today)
    return (
      opportunity.stage !== "Submitted" && daysUntil >= 0 && daysUntil <= 7
    )
  }).length
  const needsAttention = opportunities.filter((opportunity) => {
    const status = getDeadlineStatus(opportunity, today)
    return (
      opportunity.stage !== "Submitted" &&
      (opportunity.readiness < 70 ||
        status === "Overdue" ||
        status === "Urgent")
    )
  }).length
  const submittedThisMonth = opportunities.filter((opportunity) => {
    if (!opportunity.submittedAt) {
      return false
    }

    const submittedAt = parseDate(opportunity.submittedAt)
    return (
      opportunity.stage === "Submitted" &&
      submittedAt.getMonth() === currentMonth &&
      submittedAt.getFullYear() === currentYear
    )
  }).length

  return [
    {
      id: "total-opportunities",
      label: "Total Opportunities",
      value: opportunities.length,
      helper: "All tracked tenders",
      tone: "neutral",
      icon: BriefcaseBusinessIcon,
    },
    {
      id: "closing-this-week",
      label: "Closing This Week",
      value: closingThisWeek,
      helper: "Due within 7 days",
      tone: "deadline",
      icon: CalendarClockIcon,
    },
    {
      id: "needs-attention",
      label: "Needs Attention",
      value: needsAttention,
      helper: "Risk, overdue or low readiness",
      tone: "attention",
      icon: AlertTriangleIcon,
    },
    {
      id: "submitted-this-month",
      label: "Submitted This Month",
      value: submittedThisMonth,
      helper: "Filed in current month",
      tone: "submitted",
      icon: SendIcon,
    },
  ]
}

function filterOpportunities(
  opportunities: readonly Opportunity[],
  filters: OpportunityFilters,
  today: Date
) {
  const query = filters.query.trim().toLowerCase()

  return opportunities.filter((opportunity) => {
    const matchesQuery =
      query.length === 0 ||
      opportunity.title.toLowerCase().includes(query) ||
      opportunity.reference.toLowerCase().includes(query) ||
      opportunity.agency.toLowerCase().includes(query)
    const matchesStage =
      filters.stage === "all" || opportunity.stage === filters.stage
    const matchesCategory =
      filters.category === "all" || opportunity.category === filters.category
    const matchesOwner =
      filters.owner === "all" || opportunity.owner === filters.owner
    const matchesDeadline =
      filters.deadlineStatus === "all" ||
      getDeadlineStatus(opportunity, today) === filters.deadlineStatus

    return (
      matchesQuery &&
      matchesStage &&
      matchesCategory &&
      matchesOwner &&
      matchesDeadline
    )
  })
}

function sortByDeadline(
  opportunities: readonly Opportunity[],
  direction: DeadlineSortDirection
) {
  return [...opportunities].sort((first, second) => {
    const firstDeadline = first.deadline
      ? parseDate(first.deadline).getTime()
      : Number.NEGATIVE_INFINITY
    const secondDeadline = second.deadline
      ? parseDate(second.deadline).getTime()
      : Number.NEGATIVE_INFINITY
    const result = firstDeadline - secondDeadline

    return direction === "asc" ? result : -result
  })
}

export function OpportunitiesClient({
  initialOpportunities,
}: {
  initialOpportunities: readonly Opportunity[]
}) {
  const today = useMemo(() => getToday(), [])
  const toastTimeoutRef = useRef<number | null>(null)
  const [opportunities, setOpportunities] = useState<Opportunity[]>(() =>
    initialOpportunities.map((opportunity) => ({ ...opportunity }))
  )
  const [filters, setFilters] = useState<OpportunityFilters>(() =>
    getDefaultOpportunityFilters()
  )
  const [deadlineSort, setDeadlineSort] =
    useState<DeadlineSortDirection>("asc")
  const [isLoading, setIsLoading] = useState(true)
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [isUploadDialogOpen, setIsUploadDialogOpen] = useState(false)
  const [localActionMessage, setLocalActionMessage] = useState<string | null>(
    null
  )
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

  const summaryMetrics = useMemo(
    () => getSummaryMetrics(opportunities, today),
    [opportunities, today]
  )

  const filteredOpportunities = useMemo(() => {
    return sortByDeadline(
      filterOpportunities(opportunities, filters, today),
      deadlineSort
    )
  }, [deadlineSort, filters, opportunities, today])

  function handleSaveOpportunity(values: AddOpportunityFormValues) {
    const estimatedValue = Number(values.estimatedValue)
    const newOpportunity: Opportunity = {
      id: createOpportunityId(values.title),
      reference: values.reference.trim(),
      title: values.title.trim(),
      agency: values.agency.trim(),
      category: values.category,
      source: values.source,
      publicationDate: values.publicationDate,
      deadline: values.deadline,
      stage: "Intake",
      readiness: 25,
      owner: values.owner,
      estimatedValue,
      currency: values.currency,
      value: formatOpportunityValue(estimatedValue, values.currency),
      location: values.location.trim(),
      lastUpdated: getDateInputValue(today),
      description: values.description.trim(),
    }

    setOpportunities((currentOpportunities) => [
      newOpportunity,
      ...currentOpportunities,
    ])
    setLocalActionMessage(
      "Opportunity saved to local mock state. Persistence will be connected later."
    )
  }

  function handleDuplicateOpportunity(opportunity: Opportunity) {
    const duplicate: Opportunity = {
      ...opportunity,
      id: createOpportunityId(`${opportunity.title} copy`),
      title: `${opportunity.title} Copy`,
      reference: `${opportunity.reference}-COPY`,
      submittedAt: undefined,
      stage: "Intake",
      readiness: Math.min(opportunity.readiness, 45),
      lastUpdated: getDateInputValue(today),
    }

    setOpportunities((currentOpportunities) => [
      duplicate,
      ...currentOpportunities,
    ])
    setLocalActionMessage("Opportunity duplicated in local mock state.")
  }

  function handleArchiveOpportunity(opportunityId: string) {
    setOpportunities((currentOpportunities) =>
      currentOpportunities.filter((opportunity) => opportunity.id !== opportunityId)
    )
    setLocalActionMessage("Opportunity archived locally for this session.")
  }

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

  function handleTenderUploadComplete(upload: CompletedTenderUpload) {
    const uploadDate = getToday()
    const uploadDateValue = getDateInputValue(uploadDate)
    const uploadReference = `UPLOAD-${Date.now().toString(36).toUpperCase()}`
    const newOpportunity: Opportunity = {
      id: createOpportunityId(`pending document review ${upload.fileName}`),
      reference: uploadReference,
      title: "Pending document review",
      agency: "Pending agency review",
      category: "Unclassified",
      source: upload.source,
      publicationDate: uploadDateValue,
      stage: "Intake Review",
      readiness: 0,
      owner: "Unassigned",
      estimatedValue: 0,
      currency: "NGN",
      value: "Pending",
      location: "Pending review",
      lastUpdated: uploadDateValue,
      uploadedFileName: upload.fileName,
      isTemporary: true,
      description:
        "Temporary local upload awaiting document review and tender data extraction.",
    }

    setOpportunities((currentOpportunities) => [
      newOpportunity,
      ...currentOpportunities,
    ])
    setLocalActionMessage(null)
    showSuccessToast("Tender uploaded and added to intake review")
  }

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <section className="flex min-w-0 flex-col gap-4 border-b border-zinc-200 pb-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0 max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-normal text-amber-700">
            Tender pipeline
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-normal text-zinc-950 sm:text-[1.9rem]">
            Opportunities
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-600">
            Manage government tenders from intake through submission
          </p>
        </div>
        <div className="flex w-full min-w-0 flex-col gap-2 sm:w-auto sm:flex-row">
          <Button
            className="w-full rounded-lg bg-slate-950 hover:bg-slate-800 sm:w-auto"
            onClick={() => setIsAddDialogOpen(true)}
          >
            <PlusIcon aria-hidden="true" />
            Add Opportunity
          </Button>
          <Button
            variant="outline"
            className="w-full rounded-lg bg-white sm:w-auto"
            onClick={() => setIsUploadDialogOpen(true)}
          >
            <UploadIcon aria-hidden="true" />
            Upload Tender
          </Button>
        </div>
      </section>

      <section
        aria-label="Opportunity summary"
        className="grid min-w-0 gap-3 sm:grid-cols-2 xl:grid-cols-4"
      >
        {summaryMetrics.map((metric) => (
          <OpportunitySummaryCard key={metric.id} metric={metric} />
        ))}
      </section>

      <OpportunityFilterToolbar
        filters={filters}
        onFiltersChange={(nextFilters) => {
          setFilters(nextFilters)
          if (localActionMessage) {
            setLocalActionMessage(null)
          }
        }}
        onClearFilters={() => {
          setFilters(getDefaultOpportunityFilters())
          setLocalActionMessage(null)
        }}
      />

      {localActionMessage ? (
        <div
          role="status"
          className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm leading-6 text-amber-900"
        >
          {localActionMessage}
        </div>
      ) : null}

      {isLoading ? (
        <OpportunitiesTableSkeleton />
      ) : (
        <OpportunitiesTable
          opportunities={filteredOpportunities}
          totalCount={opportunities.length}
          deadlineSort={deadlineSort}
          onDeadlineSortChange={setDeadlineSort}
          onDuplicate={handleDuplicateOpportunity}
          onArchive={handleArchiveOpportunity}
        />
      )}

      {hasActiveOpportunityFilters(filters) && filteredOpportunities.length > 0 ? (
        <p className="text-xs text-zinc-500">
          Filtered results are updated from centralized mock data in this
          browser session.
        </p>
      ) : null}

      <AddOpportunityDialog
        open={isAddDialogOpen}
        onOpenChange={setIsAddDialogOpen}
        onSave={handleSaveOpportunity}
      />
      <UploadTenderDialog
        open={isUploadDialogOpen}
        onOpenChange={setIsUploadDialogOpen}
        onUploadComplete={handleTenderUploadComplete}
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
