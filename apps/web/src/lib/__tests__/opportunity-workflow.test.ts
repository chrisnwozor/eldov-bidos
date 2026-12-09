import { describe, expect, it } from "vitest"

import {
  getOpportunityStageForDecision,
  getOpportunityStageTransition,
} from "@/lib/opportunity-workflow"

describe("opportunity stage transitions", () => {
  it("maps management decisions to the expected stages", () => {
    expect(getOpportunityStageForDecision("Pursue")).toBe("Preparation")
    expect(getOpportunityStageForDecision("Hold")).toBe("On Hold")
    expect(getOpportunityStageForDecision("Decline")).toBe("Declined")
  })

  it("moves a completed intake review to Assessment at 20% readiness", () => {
    expect(
      getOpportunityStageTransition("Intake Review", {
        type: "intake-review-completed",
      })
    ).toEqual({ stage: "Assessment", readiness: 20 })

    expect(
      getOpportunityStageTransition("Intake", {
        type: "intake-review-completed",
      })
    ).toEqual({ stage: "Assessment", readiness: 20 })
  })

  it("refuses to re-open intake on a terminal opportunity", () => {
    expect(
      getOpportunityStageTransition("Submitted", {
        type: "intake-review-completed",
      })
    ).toBeNull()

    expect(
      getOpportunityStageTransition("Declined", {
        type: "management-decision",
        decision: "Pursue",
      })
    ).toBeNull()
  })

  it("applies decisions without losing existing readiness unless pursuing", () => {
    expect(
      getOpportunityStageTransition("Assessment", {
        type: "management-decision",
        decision: "Pursue",
      })
    ).toEqual({ stage: "Preparation", readiness: 50 })

    expect(
      getOpportunityStageTransition("Assessment", {
        type: "management-decision",
        decision: "Hold",
      })
    ).toEqual({ stage: "On Hold" })
  })

  it("moves a gated submission to Ready to Submit and then Submitted", () => {
    expect(
      getOpportunityStageTransition("Awaiting Approval", {
        type: "submission-ready",
      })
    ).toEqual({ stage: "Ready to Submit", readiness: 90 })

    expect(
      getOpportunityStageTransition("Ready to Submit", {
        type: "submission-recorded",
      })
    ).toEqual({ stage: "Submitted", readiness: 100 })
  })

  it("re-opens approval only when the opportunity is Ready to Submit", () => {
    expect(
      getOpportunityStageTransition("Ready to Submit", {
        type: "approval-reopened",
      })
    ).toEqual({ stage: "Awaiting Approval", readiness: 89 })

    expect(
      getOpportunityStageTransition("Assessment", {
        type: "approval-reopened",
      })
    ).toBeNull()
  })
})
