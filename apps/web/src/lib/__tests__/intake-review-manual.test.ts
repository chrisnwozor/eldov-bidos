import { describe, expect, it } from "vitest"

import { selectIntakeReview } from "@/lib/data/selectors"
import { createDefaultDemoOpportunityState } from "@/lib/demo-opportunity-store"
import { createIntakeReviewForOpportunity } from "@/lib/intake-review-defaults"
import type { Opportunity } from "@/lib/mock-data"

const manualOpportunity: Opportunity = {
  ...createDefaultDemoOpportunityState().opportunities[0],
  id: "opp-manual-form",
  title: "Manual Tender for Stabilization",
  agency: "Manual Procuring Agency",
  reference: "MANUAL/2026/001",
  uploadedFileName: undefined,
  isTemporary: true,
}

describe("manual opportunity intake review", () => {
  it("builds a blank review from the opportunity instead of a seed record", () => {
    const review = createIntakeReviewForOpportunity(manualOpportunity)

    expect(review.opportunityId).toBe("opp-manual-form")
    expect(review.status).toBe("In progress")
    expect(review.tenderIdentity.tenderTitle).toBe(
      "Manual Tender for Stabilization"
    )
    expect(review.tenderIdentity.procuringAgency).toBe(
      "Manual Procuring Agency"
    )
    expect(review.tenderIdentity.tenderReference).toBe("MANUAL/2026/001")
    expect(review.document.previewPath).toBe("")
    expect(review.document.pageCount).toBe(0)
    expect(review.lots).toEqual([])
  })

  it("selects the generated review for an opportunity without a stored one", () => {
    const defaults = createDefaultDemoOpportunityState()
    const state = {
      ...defaults,
      opportunities: [manualOpportunity, ...defaults.opportunities],
    }

    const review = selectIntakeReview(state, "opp-manual-form")

    expect(review?.opportunityId).toBe("opp-manual-form")
    expect(review?.tenderIdentity.tenderTitle).toBe(
      "Manual Tender for Stabilization"
    )
    expect(selectIntakeReview(state, "missing-opportunity")).toBeNull()
  })
})
