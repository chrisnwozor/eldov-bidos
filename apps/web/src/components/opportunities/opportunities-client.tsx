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

import type { Opportunity } from "@/lib/data"
import { useOpportunities } from "@/lib/data"
import { appConfig } from "@/lib/env"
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
  buildOpportunityFromForm,
  createOpportunityId,
  getDateInputValue,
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

export function OpportunitiesClient() {
  const today = useMemo(() => getToday(), [])
  const toastTimeoutRef = useRef<number | null>(null)
  const {
    state,
    isHydrated,
    createOpportunity,
    updateOpportunity,
    deleteOpportunity,
    restoreOpportunity,
    stageTenderUpload,
  } = useOpportunities()
  const opportunities = state.opportunities
  const dataSourceLabel =
    appConfig.dataSource === "api"
      ? "the shared database"
      : "the local demo store"
  const [filters, setFilters] = useState<OpportunityFilters>(() =>
    getDefaultOpportunityFilters()
  )
  const [deadlineSort, setDeadlineSort] =
    useState<DeadlineSortDirection>("asc")
  const [isLoading, setIsLoading] = useState(true)
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [isUploadDialogOpen, setIsUploadDialogOpen] = useState(false)
  const [editingOpportunity, setEditingOpportunity] =
    useState<Opportunity | null>(null)
  const [localActionMessage, setLocalActionMessage] = useState<string | null>(
    null
  )
  const [successToast, setSuccessToast] = useState<string | null>(null)
  const isArchivedView = filters.view === "archived"
  const visibleOpportunities = isArchivedView
    ? state.archivedOpportunities
    : opportunities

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
      filterOpportunities(visibleOpportunities, filters, today),
      deadlineSort
    )
  }, [deadlineSort, filters, visibleOpportunities, today])

  function handleSaveOpportunity(values: AddOpportunityFormValues) {
    void createOpportunity(buildOpportunityFromForm(values, { today }))
    setLocalActionMessage(`Opportunity saved to ${dataSourceLabel}.`)
  }

  function handleUpdateOpportunity(values: AddOpportunityFormValues) {
    if (!editingOpportunity) {
      return
    }

    void updateOpportunity(
      buildOpportunityFromForm(values, { base: editingOpportunity, today })
    )
    setEditingOpportunity(null)
    showSuccessToast("Opportunity updated")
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

    void createOpportunity(duplicate)
    setLocalActionMessage(`Opportunity duplicated in ${dataSourceLabel}.`)
  }

  function handleArchiveOpportunity(opportunityId: string) {
    void deleteOpportunity(opportunityId)
    showSuccessToast("Opportunity archived")
  }

  function handleRestoreOpportunity(opportunityId: string) {
    void restoreOpportunity(opportunityId)
    showSuccessToast("Opportunity restored")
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
    void stageTenderUpload(upload)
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

      {!isHydrated || isLoading ? (
        <OpportunitiesTableSkeleton />
      ) : (
        <OpportunitiesTable
          opportunities={filteredOpportunities}
          totalCount={visibleOpportunities.length}
          deadlineSort={deadlineSort}
          onDeadlineSortChange={setDeadlineSort}
          onEdit={setEditingOpportunity}
          onDuplicate={handleDuplicateOpportunity}
          onArchive={handleArchiveOpportunity}
          onRestore={handleRestoreOpportunity}
          isArchivedView={isArchivedView}
        />
      )}

      {hasActiveOpportunityFilters(filters) && filteredOpportunities.length > 0 ? (
        <p className="text-xs text-zinc-500">
          Filters apply immediately. Saved changes follow the active data
          source.
        </p>
      ) : null}

      <AddOpportunityDialog
        open={isAddDialogOpen || editingOpportunity !== null}
        onOpenChange={(open) => {
          if (open) {
            setIsAddDialogOpen(true)
            return
          }

          setIsAddDialogOpen(false)
          setEditingOpportunity(null)
        }}
        onSave={
          editingOpportunity
            ? handleUpdateOpportunity
            : handleSaveOpportunity
        }
        opportunity={editingOpportunity}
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
