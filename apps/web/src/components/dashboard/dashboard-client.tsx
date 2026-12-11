"use client"

import { PlusIcon, UploadIcon } from "lucide-react"
import { useMemo, useState } from "react"

import {
  countDocumentsNeedingExpiryAttention,
  getComplianceDocumentStatus,
  groupDocumentsByExpiry,
  useComplianceDocuments,
  useOpportunities,
  type AttentionItem,
  type ComplianceDocumentRecord,
  type DashboardMetric,
  type Opportunity,
} from "@/lib/data"
import { appConfig } from "@/lib/env"
import { AddOpportunityDialog } from "@/components/opportunities/add-opportunity-dialog"
import type { AddOpportunityFormValues } from "@/components/opportunities/add-opportunity-dialog"
import { UploadTenderDialog } from "@/components/opportunities/upload-tender-dialog"
import type { CompletedTenderUpload } from "@/components/opportunities/upload-tender-dialog"
import { AttentionPanel } from "@/components/dashboard/attention-panel"
import { DocumentsExpiringPanel } from "@/components/dashboard/documents-expiring-panel"
import { MetricCard } from "@/components/dashboard/metric-card"
import { OpportunitiesTable } from "@/components/dashboard/opportunities-table"
import { Button } from "@/components/ui/button"
import {
  buildOpportunityFromForm,
  getDaysUntil,
  getDeadlineHelper,
  getDeadlineStatus,
  getToday,
} from "@/components/opportunities/opportunity-utils"

function isActiveOpportunity(opportunity: Opportunity) {
  return opportunity.stage !== "Submitted" && opportunity.stage !== "Declined"
}

function getDashboardMetrics({
  opportunities,
  documents,
  today,
}: {
  opportunities: readonly Opportunity[]
  documents: readonly ComplianceDocumentRecord[]
  today: Date
}): DashboardMetric[] {
  const activeOpportunities = opportunities.filter(isActiveOpportunity)
  const dueThisWeek = activeOpportunities.filter((opportunity) => {
    if (!opportunity.deadline) {
      return false
    }

    const daysUntil = getDaysUntil(opportunity.deadline, today)

    return daysUntil >= 0 && daysUntil <= 7
  }).length
  const complianceIssues = documents.filter((document) =>
    ["Missing", "Expired", "Expiring Soon", "Under Review"].includes(
      getComplianceDocumentStatus(document, today)
    )
  ).length
  const awaitingApproval = opportunities.filter(
    (opportunity) => opportunity.stage === "Awaiting Approval"
  ).length
  const expiringSoon = countDocumentsNeedingExpiryAttention(documents, today)

  return [
    {
      id: "active-opportunities",
      label: "Active Opportunities",
      value: activeOpportunities.length,
      detail: "Across federal, state and agency tenders",
      helper: `${opportunities.length} tracked in ${
        appConfig.dataSource === "api"
          ? "the shared database"
          : "the local demo store"
      }`,
      tone: "neutral",
    },
    {
      id: "due-this-week",
      label: "Due This Week",
      value: dueThisWeek,
      detail: "Submission packs requiring final checks",
      helper: "Deadline within 7 days",
      tone: "deadline",
    },
    {
      id: "compliance-issues",
      label: "Compliance Issues",
      value: complianceIssues,
      detail: "Missing, expiring or review-required documents",
      helper: `${expiringSoon} expired or expiring within 30 days`,
      tone: "risk",
    },
    {
      id: "awaiting-approval",
      label: "Awaiting Approval",
      value: awaitingApproval,
      detail: "Commercial decisions pending management sign-off",
      helper: "Management review queue",
      tone: "approval",
    },
  ]
}

function getDeadlineAttentionItems(
  opportunities: readonly Opportunity[],
  today: Date
): AttentionItem[] {
  return [...opportunities]
    .filter((opportunity) => {
      if (!isActiveOpportunity(opportunity) || !opportunity.deadline) {
        return false
      }

      const status = getDeadlineStatus(opportunity, today)

      return (
        status === "Overdue" || status === "Urgent" || status === "This Week"
      )
    })
    .sort(
      (first, second) =>
        getDaysUntil(first.deadline ?? "", today) -
        getDaysUntil(second.deadline ?? "", today)
    )
    .slice(0, 3)
    .map((opportunity) => {
      const status = getDeadlineStatus(opportunity, today)
      const isCritical = status === "Overdue" || status === "Urgent"

      return {
        id: `deadline-${opportunity.id}`,
        title:
          status === "Overdue"
            ? "Overdue submission deadline"
            : "Submission deadline approaching",
        description: `${opportunity.stage} stage at ${opportunity.readiness}% readiness. ${getDeadlineHelper(
          opportunity,
          today
        )}.`,
        opportunity: opportunity.title,
        dueDate: opportunity.deadline ?? opportunity.publicationDate,
        status: isCritical ? "Critical" : "Warning",
        actionLabel: "Open",
        tone: isCritical ? "critical" : "warning",
        href: `/opportunities/${opportunity.id}`,
      }
    })
}

export function DashboardClient() {
  const today = useMemo(() => getToday(), [])
  const {
    state: opportunityState,
    createOpportunity,
    updateOpportunity,
    deleteOpportunity,
    stageTenderUpload,
  } = useOpportunities()
  const { state: complianceState } = useComplianceDocuments()
  const opportunities = opportunityState.opportunities
  const documents = complianceState.documents
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [isUploadDialogOpen, setIsUploadDialogOpen] = useState(false)
  const [editingOpportunity, setEditingOpportunity] =
    useState<Opportunity | null>(null)
  const [actionMessage, setActionMessage] = useState<string | null>(null)
  const dataSourceLabel =
    appConfig.dataSource === "api"
      ? "the shared database"
      : "the local demo store"
  const metrics = useMemo(
    () => getDashboardMetrics({ opportunities, documents, today }),
    [documents, opportunities, today]
  )
  const deadlineAttentionItems = useMemo(
    () => getDeadlineAttentionItems(opportunities, today),
    [opportunities, today]
  )
  const expiringDocumentGroups = useMemo(
    () => groupDocumentsByExpiry(documents, today),
    [documents, today]
  )

  function handleCreateOpportunity(values: AddOpportunityFormValues) {
    void createOpportunity(buildOpportunityFromForm(values, { today }))
    setActionMessage(`Opportunity saved to ${dataSourceLabel}.`)
  }

  function handleUpdateOpportunity(values: AddOpportunityFormValues) {
    if (!editingOpportunity) {
      return
    }

    void updateOpportunity(
      buildOpportunityFromForm(values, { base: editingOpportunity, today })
    )
    setEditingOpportunity(null)
    setActionMessage("Opportunity updated.")
  }

  function handleArchiveOpportunity(opportunity: Opportunity) {
    void deleteOpportunity(opportunity.id)
    setActionMessage(`“${opportunity.title}” archived.`)
  }

  function handleTenderUploadComplete(upload: CompletedTenderUpload) {
    void stageTenderUpload(upload)
    setActionMessage("Tender uploaded and added to intake review.")
  }

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <section className="flex min-w-0 flex-col gap-4 border-b border-zinc-200 pb-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0 max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-normal text-amber-700">
            Overview dashboard
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-normal text-zinc-950 sm:text-[1.9rem]">
            Bid Operations
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-600">
            Monitor active tenders, compliance readiness, approval queues, and
            deadline risk from one operations workspace.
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

      {actionMessage ? (
        <div
          role="status"
          className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm leading-6 text-emerald-900"
        >
          {actionMessage}
        </div>
      ) : null}

      <section
        aria-label="Bid operations metrics"
        className="grid min-w-0 gap-3 sm:grid-cols-2 lg:grid-cols-4"
      >
        {metrics.map((metric) => (
          <MetricCard key={metric.id} metric={metric} />
        ))}
      </section>

      <OpportunitiesTable
        opportunities={opportunities}
        onEdit={setEditingOpportunity}
        onArchive={handleArchiveOpportunity}
      />

      <section className="grid min-w-0 gap-4 xl:grid-cols-2">
        <AttentionPanel
          title="Deadline Attention"
          description="Urgent tender milestones needing action."
          items={deadlineAttentionItems}
          variant="deadline"
        />
        <DocumentsExpiringPanel
          groups={expiringDocumentGroups}
          today={today}
        />
      </section>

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
            : handleCreateOpportunity
        }
        opportunity={editingOpportunity}
      />
      <UploadTenderDialog
        open={isUploadDialogOpen}
        onOpenChange={setIsUploadDialogOpen}
        onUploadComplete={handleTenderUploadComplete}
      />
    </div>
  )
}
