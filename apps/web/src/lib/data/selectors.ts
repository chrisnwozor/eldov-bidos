import type { OpportunityWorkflowState } from "@/lib/data/repository"
import { createIntakeReviewForOpportunity } from "@/lib/intake-review-defaults"

export function selectOpportunity(
  state: OpportunityWorkflowState,
  opportunityId: string
) {
  return (
    state.opportunities.find((opportunity) => opportunity.id === opportunityId) ??
    null
  )
}

/**
 * Read the stored review, or build a blank review from the opportunity. This
 * makes the intake-review route work for manually added opportunities.
 */
export function selectIntakeReview(
  state: OpportunityWorkflowState,
  opportunityId: string
) {
  const storedReview = state.intakeReviews.find(
    (review) => review.opportunityId === opportunityId
  )

  if (storedReview) {
    return storedReview
  }

  const opportunity = selectOpportunity(state, opportunityId)

  return opportunity ? createIntakeReviewForOpportunity(opportunity) : null
}
