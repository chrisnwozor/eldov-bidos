/**
 * Server-side workflow enforcement for a whole-record opportunity update.
 *
 * The API replaces one opportunity record at a time, so these checks compare
 * the stored record with the incoming one. They reuse the pure rules that the
 * client reducer already applies:
 *
 * - `opportunity-workflow` decides which stage changes are allowed.
 * - `submission-readiness` decides whether approvals and checklist items allow
 *   a ready or recorded submission.
 *
 * No workflow rule is duplicated here.
 */

import type { OpportunityRecord } from "@/lib/api/schemas"
import type { OpportunityStage } from "@/lib/mock-data"
import {
  getOpportunityStageTransition,
  managementDecisionOutcomes,
  type OpportunityWorkflowEvent,
} from "@/lib/opportunity-workflow"
import {
  areRequiredApprovalsApproved,
  areRequiredChecklistItemsCompleted,
  getReadinessBlockers,
} from "@/lib/submission-readiness"

export type OpportunityUpdateViolation = {
  reason: "stage-transition" | "submission-readiness"
  message: string
}

const workflowEvents: readonly OpportunityWorkflowEvent[] = [
  { type: "intake-review-completed" },
  ...managementDecisionOutcomes.map((decision) => ({
    type: "management-decision" as const,
    decision,
  })),
  { type: "submission-ready" },
  { type: "submission-recorded" },
  { type: "approval-reopened" },
]

/** Every stage that one workflow event can reach from the current stage. */
export function getAllowedOpportunityStageTargets(
  stage: OpportunityStage
): readonly OpportunityStage[] {
  const targets = new Set<OpportunityStage>()

  for (const event of workflowEvents) {
    const transition = getOpportunityStageTransition(stage, event)

    if (transition) {
      targets.add(transition.stage)
    }
  }

  return [...targets]
}

export function isAllowedOpportunityStageChange(
  from: OpportunityStage,
  to: OpportunityStage
): boolean {
  return from === to || getAllowedOpportunityStageTargets(from).includes(to)
}

function needsSubmissionGates(
  current: OpportunityRecord,
  next: OpportunityRecord
): boolean {
  const currentStage = current.opportunity.stage
  const nextStage = next.opportunity.stage
  const entersGatedStage =
    (nextStage === "Ready to Submit" && currentStage !== "Ready to Submit") ||
    (nextStage === "Submitted" && currentStage !== "Submitted")
  const currentReadyMarkedAt = current.submission?.readyMarkedAt ?? null
  const nextReadyMarkedAt = next.submission?.readyMarkedAt ?? null
  const readyNewlyMarked =
    nextReadyMarkedAt !== null && nextReadyMarkedAt !== currentReadyMarkedAt
  const currentRecordedSubmission = current.submission?.submission ?? null
  const nextRecordedSubmission = next.submission?.submission ?? null
  const submissionNewlyRecorded =
    nextRecordedSubmission !== null && currentRecordedSubmission === null

  return entersGatedStage || readyNewlyMarked || submissionNewlyRecorded
}

function getSubmissionViolation(
  current: OpportunityRecord,
  next: OpportunityRecord
): OpportunityUpdateViolation | null {
  if (!needsSubmissionGates(current, next)) {
    return null
  }

  const submission = next.submission

  if (!submission) {
    return {
      reason: "submission-readiness",
      message:
        "The submission cannot move forward without submission details.",
    }
  }

  if (
    areRequiredApprovalsApproved(submission.approvals) &&
    areRequiredChecklistItemsCompleted(submission.checklistItems)
  ) {
    return null
  }

  const blockers = getReadinessBlockers(submission)
  const preview = blockers.slice(0, 3).join(" ")

  return {
    reason: "submission-readiness",
    message:
      preview.length > 0
        ? `The submission is not ready. ${preview}`
        : "The submission is not ready. Required approvals and checklist items must be complete.",
  }
}

/**
 * Return the first rule that blocks the update, or null when the update is
 * allowed. Messages are stable and contain no user or database detail.
 */
export function getOpportunityUpdateViolation(
  current: OpportunityRecord,
  next: OpportunityRecord
): OpportunityUpdateViolation | null {
  if (
    !isAllowedOpportunityStageChange(
      current.opportunity.stage,
      next.opportunity.stage
    )
  ) {
    return {
      reason: "stage-transition",
      message: `The stage cannot change from ${current.opportunity.stage} to ${next.opportunity.stage}.`,
    }
  }

  return getSubmissionViolation(current, next)
}
