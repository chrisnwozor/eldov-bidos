import type { ContractRecord } from "@/lib/contracts"
import type {
  ComplianceDocumentRecord,
  Opportunity,
} from "@/lib/data/domain"
import {
  getDaysUntil,
  getStartOfDay,
  pluralizeDays,
} from "@/lib/date-only"

/**
 * Pure notification rules for the header bell.
 *
 * Alerts come from existing records only:
 * - compliance documents that are expired or expire within 30 days
 * - active opportunity deadlines within 7 days, plus overdue deadlines
 * - opportunities that wait for management approval
 * - active contracts that end within 30 days
 * - unpaid milestones that are overdue or due within 7 days
 */

export { getDaysUntil, getStartOfDay }

export type WorkspaceAlertCategory =
  | "document"
  | "deadline"
  | "approval"
  | "contract"

export type WorkspaceAlertTone = "critical" | "warning" | "info"

export type WorkspaceAlert = {
  id: string
  category: WorkspaceAlertCategory
  tone: WorkspaceAlertTone
  title: string
  description: string
  href: string
  dueDate: string | null
}

const toneRank: Record<WorkspaceAlertTone, number> = {
  critical: 0,
  warning: 1,
  info: 2,
}

const dayLabel = pluralizeDays

function isActiveOpportunity(opportunity: Opportunity) {
  return opportunity.stage !== "Submitted" && opportunity.stage !== "Declined"
}

export function getWorkspaceAlerts({
  opportunities,
  documents,
  contracts = [],
  today = new Date(),
}: {
  opportunities: readonly Opportunity[]
  documents: readonly ComplianceDocumentRecord[]
  contracts?: readonly ContractRecord[]
  today?: Date
}): WorkspaceAlert[] {
  const alerts: WorkspaceAlert[] = []

  documents.forEach((document) => {
    // Classify by the expiry date even when the document is under review, so
    // an expired certificate cannot hide behind a review state.
    if (!document.fileName || !document.expiryDate) {
      return
    }

    const daysUntilExpiry = getDaysUntil(document.expiryDate, today)

    if (daysUntilExpiry === null) {
      return
    }

    if (daysUntilExpiry < 0) {
      alerts.push({
        id: `document-expired-${document.id}`,
        category: "document",
        tone: "critical",
        title: `${document.documentName} has expired`,
        description: `Expired ${Math.abs(daysUntilExpiry)} ${dayLabel(
          daysUntilExpiry
        )} ago. Renew it before it blocks a submission.`,
        href: "/compliance",
        dueDate: document.expiryDate,
      })
      return
    }

    if (daysUntilExpiry <= 30) {
      alerts.push({
        id: `document-expiring-${document.id}`,
        category: "document",
        tone: "warning",
        title: `${document.documentName} expires soon`,
        description:
          daysUntilExpiry === 0
            ? "Expires today. Renew it before the next submission."
            : `Expires in ${daysUntilExpiry} ${dayLabel(
                daysUntilExpiry
              )}. Renew it before the next submission.`,
        href: "/compliance",
        dueDate: document.expiryDate,
      })
    }
  })

  opportunities.forEach((opportunity) => {
    if (!isActiveOpportunity(opportunity)) {
      return
    }

    if (opportunity.deadline) {
      const daysUntilDeadline = getDaysUntil(opportunity.deadline, today)

      if (daysUntilDeadline !== null && daysUntilDeadline <= 7) {
        const isOverdue = daysUntilDeadline < 0

        alerts.push({
          id: `deadline-${opportunity.id}`,
          category: "deadline",
          tone: isOverdue ? "critical" : "warning",
          title: isOverdue
            ? `${opportunity.title} is past its deadline`
            : `${opportunity.title} closes soon`,
          description: isOverdue
            ? `Overdue by ${Math.abs(daysUntilDeadline)} ${dayLabel(
                daysUntilDeadline
              )}. ${opportunity.agency}.`
            : `Due in ${daysUntilDeadline} ${dayLabel(
                daysUntilDeadline
              )}. ${opportunity.agency}.`,
          href: `/opportunities/${opportunity.id}`,
          dueDate: opportunity.deadline,
        })
      }
    }

    if (opportunity.stage === "Awaiting Approval") {
      alerts.push({
        id: `approval-${opportunity.id}`,
        category: "approval",
        tone: "info",
        title: `${opportunity.title} awaits approval`,
        description:
          "Management sign-off is pending before this bid can submit.",
        href: `/opportunities/${opportunity.id}/submission`,
        dueDate: opportunity.deadline ?? null,
      })
    }
  })

  contracts.forEach(({ contract, milestones }) => {
    if (contract.status === "active") {
      const daysUntilEnd = getDaysUntil(contract.endDate, today)

      if (daysUntilEnd !== null && daysUntilEnd <= 30) {
        const hasEnded = daysUntilEnd < 0

        alerts.push({
          id: `contract-ending-${contract.id}`,
          category: "contract",
          tone: hasEnded ? "critical" : "warning",
          title: hasEnded
            ? `${contract.title} contract has ended`
            : `${contract.title} contract ends soon`,
          description: hasEnded
            ? `End date passed ${Math.abs(daysUntilEnd)} ${dayLabel(
                daysUntilEnd
              )} ago. Complete or extend the contract.`
            : daysUntilEnd === 0
              ? "Ends today. Confirm delivery and close the contract."
              : `Ends in ${daysUntilEnd} ${dayLabel(
                  daysUntilEnd
                )}. Confirm delivery and close the contract.`,
          href: `/contracts/${contract.id}`,
          dueDate: contract.endDate,
        })
      }
    }

    milestones.forEach((milestone) => {
      if (milestone.status === "paid" || !milestone.dueDate) {
        return
      }

      const daysUntilDue = getDaysUntil(milestone.dueDate, today)

      if (daysUntilDue === null || daysUntilDue > 7) {
        return
      }

      const isOverdue = daysUntilDue < 0

      alerts.push({
        id: `contract-milestone-${milestone.id}`,
        category: "contract",
        tone: isOverdue ? "critical" : "warning",
        title: isOverdue
          ? `${milestone.description} is overdue`
          : `${milestone.description} is due soon`,
        description: isOverdue
          ? `Milestone for ${contract.title} is ${Math.abs(
              daysUntilDue
            )} ${dayLabel(daysUntilDue)} past its due date.`
          : `Milestone for ${contract.title} is due in ${daysUntilDue} ${dayLabel(
              daysUntilDue
            )}.`,
        href: `/contracts/${contract.id}`,
        dueDate: milestone.dueDate,
      })
    })
  })

  return alerts.sort((first, second) => {
    if (first.tone !== second.tone) {
      return toneRank[first.tone] - toneRank[second.tone]
    }

    const firstDue = first.dueDate
      ? new Date(`${first.dueDate}T00:00:00`).getTime()
      : Number.POSITIVE_INFINITY
    const secondDue = second.dueDate
      ? new Date(`${second.dueDate}T00:00:00`).getTime()
      : Number.POSITIVE_INFINITY

    if (firstDue !== secondDue) {
      return firstDue - secondDue
    }

    return first.title.localeCompare(second.title)
  })
}
