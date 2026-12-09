/**
 * Pure opportunity workflow stage transitions.
 *
 * No React, browser or storage imports.
 */

import type { OpportunityStage } from "@/lib/mock-data"

export const managementDecisionOutcomes = [
  "Pursue",
  "Hold",
  "Decline",
] as const

export type ManagementDecisionOutcome =
  (typeof managementDecisionOutcomes)[number]

export type OpportunityWorkflowEvent =
  | { type: "intake-review-completed" }
  | { type: "management-decision"; decision: ManagementDecisionOutcome }
  | { type: "submission-ready" }
  | { type: "submission-recorded" }
  | { type: "approval-reopened" }

export type OpportunityStageTransition = {
  stage: OpportunityStage
  readiness?: number
}

const terminalOpportunityStages: readonly OpportunityStage[] = [
  "Submitted",
  "Declined",
]

export function isTerminalOpportunityStage(stage: OpportunityStage) {
  return terminalOpportunityStages.includes(stage)
}

export function getOpportunityStageForDecision(
  decision: ManagementDecisionOutcome
): OpportunityStage {
  if (decision === "Pursue") {
    return "Preparation"
  }

  if (decision === "Hold") {
    return "On Hold"
  }

  return "Declined"
}

/**
 * Return the next stage and readiness for a workflow event, or null when the
 * event is not allowed from the current stage. Callers must run their own
 * approval and checklist gates before requesting a readiness transition.
 */
export function getOpportunityStageTransition(
  currentStage: OpportunityStage,
  event: OpportunityWorkflowEvent
): OpportunityStageTransition | null {
  if (isTerminalOpportunityStage(currentStage)) {
    return null
  }

  if (event.type === "intake-review-completed") {
    if (
      currentStage !== "Intake" &&
      currentStage !== "Intake Review" &&
      currentStage !== "Assessment"
    ) {
      return null
    }

    return { stage: "Assessment", readiness: 20 }
  }

  if (event.type === "management-decision") {
    const stage = getOpportunityStageForDecision(event.decision)

    return event.decision === "Pursue"
      ? { stage, readiness: 50 }
      : { stage }
  }

  if (event.type === "submission-ready") {
    return { stage: "Ready to Submit", readiness: 90 }
  }

  if (event.type === "submission-recorded") {
    return { stage: "Submitted", readiness: 100 }
  }

  if (currentStage !== "Ready to Submit") {
    return null
  }

  return { stage: "Awaiting Approval", readiness: 89 }
}
