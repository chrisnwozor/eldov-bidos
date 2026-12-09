import { describe, expect, it } from "vitest"

import {
  areRequiredApprovalsApproved,
  areRequiredChecklistItemsCompleted,
  calculateSubmissionSummary,
  getDirectorBlockers,
  getOverallApprovalStatus,
  getReadinessBlockers,
  getSubmissionChecklistRequired,
  submissionApprovalDefinitions,
  submissionApprovalIds,
  submissionChecklistDefinitions,
  type SubmissionApprovalId,
  type SubmissionApprovalLike,
  type SubmissionApprovalStatus,
  type SubmissionChecklistItemLike,
} from "@/lib/submission-readiness"

function createApprovals(
  status: SubmissionApprovalStatus = "Pending",
  overrides: Partial<Record<SubmissionApprovalId, SubmissionApprovalStatus>> = {}
): SubmissionApprovalLike[] {
  return submissionApprovalIds.map((id) => ({
    id,
    status: overrides[id] ?? status,
    reviewerName: "Reviewer",
    reviewDate: "",
    notes: "",
    updatedAt: "2026-08-01",
  }))
}

function createChecklist(completed = false): SubmissionChecklistItemLike[] {
  return submissionChecklistDefinitions.map((definition) => ({
    id: definition.id,
    required: definition.requirementRule === "always",
    completed,
  }))
}

function createSubmission(
  overrides: Partial<{
    approvals: SubmissionApprovalLike[]
    checklistItems: SubmissionChecklistItemLike[]
    readyMarkedAt: string | null
    submission: { recordedAt: string } | null
  }> = {}
) {
  return {
    approvals: createApprovals(),
    checklistItems: createChecklist(),
    readyMarkedAt: null,
    submission: null,
    ...overrides,
  }
}

describe("submission readiness", () => {
  it("starts at 0% with pending approvals and incomplete checklist", () => {
    const summary = calculateSubmissionSummary(createSubmission())

    expect(summary.approvedApprovals).toBe(0)
    expect(summary.approvalCompletionPercentage).toBe(0)
    expect(summary.completedRequiredChecklistItems).toBe(0)
    expect(summary.checklistCompletionPercentage).toBe(0)
    expect(summary.readiness).toBe(0)
    expect(summary.allRequiredApprovalsApproved).toBe(false)
    expect(summary.allRequiredChecklistCompleted).toBe(false)
    expect(summary.overallApprovalStatus).toBe("Pending")
  })

  it("reports pending and rejected approvals in the overall status", () => {
    expect(getOverallApprovalStatus(createApprovals("Approved"))).toBe(
      "Approved"
    )
    expect(
      getOverallApprovalStatus(
        createApprovals("Approved", { commercial: "Rejected" })
      )
    ).toBe("Rejected")
    expect(getOverallApprovalStatus(createApprovals())).toBe("Pending")
  })

  it("blocks the managing director until the other approvals are approved", () => {
    expect(getDirectorBlockers(createApprovals())).toHaveLength(3)
    expect(getDirectorBlockers(createApprovals("Approved"))).toEqual([])
  })

  it("lists every missing approval and required checklist item as a blocker", () => {
    const blockers = getReadinessBlockers(createSubmission())

    expect(blockers).toHaveLength(
      submissionApprovalDefinitions.length +
        submissionChecklistDefinitions.filter(
          (definition) => definition.requirementRule === "always"
        ).length
    )
    expect(blockers[0]).toBe("Technical Approval is Pending.")
    expect(blockers).toContain("Tender documents signed is incomplete.")
  })

  it("passes the gates only when all approvals and required items are complete", () => {
    expect(areRequiredApprovalsApproved(createApprovals("Approved"))).toBe(true)
    expect(
      areRequiredApprovalsApproved(
        createApprovals("Approved", { technical: "Pending" })
      )
    ).toBe(false)
    expect(areRequiredChecklistItemsCompleted(createChecklist(true))).toBe(true)
    expect(
      areRequiredChecklistItemsCompleted(createChecklist(false))
    ).toBe(false)
  })

  it("reaches 90% when ready is marked and 100% when a submission is recorded", () => {
    expect(
      calculateSubmissionSummary(
        createSubmission({
          readyMarkedAt: "2026-08-01",
          approvals: createApprovals("Approved"),
          checklistItems: createChecklist(true),
        })
      ).readiness
    ).toBe(90)

    expect(
      calculateSubmissionSummary(
        createSubmission({
          readyMarkedAt: "2026-08-01",
          submission: { recordedAt: "2026-08-01" },
          approvals: createApprovals("Approved"),
          checklistItems: createChecklist(true),
        })
      ).readiness
    ).toBe(100)
  })

  it("weights approval and checklist progress at 45% each before readiness", () => {
    const summary = calculateSubmissionSummary(
      createSubmission({
        approvals: createApprovals("Approved", {
          technical: "Pending",
          compliance: "Pending",
        }),
      })
    )

    expect(summary.approvalCompletionPercentage).toBe(50)
    expect(summary.readiness).toBe(23)
  })

  it("applies bid-security and soft-copy rules to checklist requirements", () => {
    const bidSecurity = submissionChecklistDefinitions.find(
      (definition) => definition.id === "bid-security-attached"
    )
    const softCopy = submissionChecklistDefinitions.find(
      (definition) => definition.id === "soft-copy-prepared"
    )

    if (!bidSecurity || !softCopy) {
      throw new Error("Checklist definitions are missing")
    }

    expect(getSubmissionChecklistRequired(bidSecurity, undefined)).toBe(false)
    expect(
      getSubmissionChecklistRequired(bidSecurity, {
        tenderCostsAndSecurity: { bidSecurityRequired: true },
        submissionInstructions: { softCopyRequired: true },
      })
    ).toBe(true)
    expect(
      getSubmissionChecklistRequired(softCopy, {
        tenderCostsAndSecurity: { bidSecurityRequired: false },
        submissionInstructions: { softCopyRequired: true },
      })
    ).toBe(true)
  })
})
