import { getDaysUntilExpiry } from "compliance-rules"

import type { ComplianceDocumentRecord } from "@/lib/demo-compliance-store"
import type { Opportunity, OpportunityStage } from "@/lib/mock-data"
import { opportunityStages } from "@/lib/mock-data"

/**
 * Pure, read-only report calculations for the /reports page.
 *
 * Every value comes from the current opportunity and compliance snapshots.
 * The chart layers render these counts without adding any business rules.
 */

export type ReportTone = "neutral" | "success" | "warning" | "danger" | "info"

export type ReportBar = {
  id: string
  label: string
  count: number
  /** Share of the group total, rounded to a whole percentage. */
  share: number
  tone: ReportTone
}

export type UpcomingDeadline = {
  id: string
  title: string
  agency: string
  deadline: string
  daysUntil: number
  href: string
  stage: OpportunityStage
}

export type WorkspaceReport = {
  totalOpportunities: number
  activeOpportunities: number
  submittedCount: number
  notSubmittedCount: number
  submittedShare: number
  stageBars: ReportBar[]
  submissionBars: ReportBar[]
  upcomingDeadlines: UpcomingDeadline[]
  complianceBars: ReportBar[]
  complianceIssues: number
}

const millisecondsPerDay = 24 * 60 * 60 * 1000

const complianceBucketIds = [
  "expired",
  "expiring-soon",
  "valid",
  "missing",
] as const

type ComplianceBucketId = (typeof complianceBucketIds)[number]

function getStartOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

function getDaysUntil(date: string, today: Date) {
  const target = new Date(`${date}T00:00:00`)

  if (Number.isNaN(target.getTime())) {
    return null
  }

  return Math.ceil(
    (target.getTime() - getStartOfDay(today).getTime()) / millisecondsPerDay
  )
}

function getShare(count: number, total: number) {
  if (total <= 0) {
    return 0
  }

  return Math.round((count / total) * 100)
}

function isActiveOpportunity(opportunity: Opportunity) {
  return opportunity.stage !== "Submitted" && opportunity.stage !== "Declined"
}

/**
 * Classify a document into exactly one reporting bucket. A document with no
 * file is missing. A document with an expiry date is expired, expiring soon or
 * valid. Review state does not hide an expired certificate.
 */
export function getComplianceReportBucket(
  document: ComplianceDocumentRecord,
  today = new Date()
): ComplianceBucketId {
  if (!document.fileName) {
    return "missing"
  }

  if (!document.expiryDate) {
    return "valid"
  }

  const daysUntilExpiry = getDaysUntilExpiry(document.expiryDate, today)

  if (daysUntilExpiry < 0) {
    return "expired"
  }

  if (daysUntilExpiry <= 30) {
    return "expiring-soon"
  }

  return "valid"
}

export function buildWorkspaceReport({
  opportunities,
  documents,
  today = new Date(),
}: {
  opportunities: readonly Opportunity[]
  documents: readonly ComplianceDocumentRecord[]
  today?: Date
}): WorkspaceReport {
  const totalOpportunities = opportunities.length
  const submittedCount = opportunities.filter(
    (opportunity) => opportunity.stage === "Submitted"
  ).length
  const activeOpportunities = opportunities.filter(
    isActiveOpportunity
  ).length
  const notSubmittedCount = totalOpportunities - submittedCount

  const stageBars = opportunityStages.flatMap((stage) => {
    const count = opportunities.filter(
      (opportunity) => opportunity.stage === stage
    ).length

    if (count === 0) {
      return []
    }

    return [
      {
        id: stage,
        label: stage,
        count,
        share: getShare(count, totalOpportunities),
        tone: "info" as const,
      },
    ]
  })

  const submissionBars: ReportBar[] = [
    {
      id: "submitted",
      label: "Submitted",
      count: submittedCount,
      share: getShare(submittedCount, totalOpportunities),
      tone: "success",
    },
    {
      id: "not-submitted",
      label: "Not submitted",
      count: notSubmittedCount,
      share: getShare(notSubmittedCount, totalOpportunities),
      tone: "neutral",
    },
  ]

  const upcomingDeadlines = opportunities
    .flatMap((opportunity) => {
      if (!isActiveOpportunity(opportunity) || !opportunity.deadline) {
        return []
      }

      const daysUntil = getDaysUntil(opportunity.deadline, today)

      if (daysUntil === null || daysUntil < 0 || daysUntil > 30) {
        return []
      }

      return [
        {
          id: opportunity.id,
          title: opportunity.title,
          agency: opportunity.agency,
          deadline: opportunity.deadline,
          daysUntil,
          href: `/opportunities/${opportunity.id}`,
          stage: opportunity.stage,
        },
      ]
    })
    .sort((first, second) => first.daysUntil - second.daysUntil)

  const complianceCounts: Record<ComplianceBucketId, number> = {
    expired: 0,
    "expiring-soon": 0,
    valid: 0,
    missing: 0,
  }

  documents.forEach((document) => {
    complianceCounts[getComplianceReportBucket(document, today)] += 1
  })

  const complianceDefinitions: Record<
    ComplianceBucketId,
    { label: string; tone: ReportTone }
  > = {
    expired: { label: "Expired", tone: "danger" },
    "expiring-soon": { label: "Expiring within 30 days", tone: "warning" },
    valid: { label: "Valid", tone: "success" },
    missing: { label: "Missing", tone: "danger" },
  }

  const complianceBars = complianceBucketIds.map((bucketId) => ({
    id: bucketId,
    label: complianceDefinitions[bucketId].label,
    count: complianceCounts[bucketId],
    share: getShare(complianceCounts[bucketId], documents.length),
    tone: complianceDefinitions[bucketId].tone,
  }))

  return {
    totalOpportunities,
    activeOpportunities,
    submittedCount,
    notSubmittedCount,
    submittedShare: getShare(submittedCount, totalOpportunities),
    stageBars,
    submissionBars,
    upcomingDeadlines,
    complianceBars,
    complianceIssues:
      complianceCounts.expired + complianceCounts["expiring-soon"],
  }
}
