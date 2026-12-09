/**
 * Pure submission approval, checklist and readiness rules.
 *
 * No React, browser or storage imports.
 */

import type { OpportunityOwner } from "@/lib/mock-data"

export const submissionApprovalIds = [
  "technical",
  "compliance",
  "commercial",
  "managing-director",
] as const

export type SubmissionApprovalId = (typeof submissionApprovalIds)[number]

export const submissionApprovalStatuses = [
  "Pending",
  "Approved",
  "Rejected",
] as const

export type SubmissionApprovalStatus =
  (typeof submissionApprovalStatuses)[number]

export type SubmissionApprovalDefinition = {
  id: SubmissionApprovalId
  label: string
  description: string
  defaultReviewerName: string
}

export const submissionApprovalDefinitions = [
  {
    id: "technical",
    label: "Technical Approval",
    description: "Technical proposal, methodology and delivery evidence.",
    defaultReviewerName: "Musa Danladi",
  },
  {
    id: "compliance",
    label: "Compliance Approval",
    description: "Mandatory eligibility and statutory documents.",
    defaultReviewerName: "Amina Okonkwo",
  },
  {
    id: "commercial",
    label: "Commercial Approval",
    description: "Financial proposal, pricing schedule and bid security.",
    defaultReviewerName: "Ifeoma Nwosu",
  },
  {
    id: "managing-director",
    label: "Managing Director Final Approval",
    description: "Final executive sign-off before tender delivery.",
    defaultReviewerName: "Adaeze Nwokolo",
  },
] as const satisfies readonly SubmissionApprovalDefinition[]

export type SubmissionChecklistRequirementRule =
  | "always"
  | "bid-security"
  | "soft-copy"

export const submissionChecklistItemIds = [
  "tender-documents-signed",
  "technical-proposal-complete",
  "financial-proposal-complete",
  "compliance-documents-attached",
  "bid-security-attached",
  "hard-copies-prepared",
  "soft-copy-prepared",
  "envelopes-separated",
  "outer-envelope-labelled",
  "reference-and-lot-verified",
  "submission-address-confirmed",
  "submission-representative-assigned",
  "final-director-approval-completed",
] as const

export type SubmissionChecklistItemId =
  (typeof submissionChecklistItemIds)[number]

export type SubmissionChecklistDefinition = {
  id: SubmissionChecklistItemId
  label: string
  helper: string
  requirementRule: SubmissionChecklistRequirementRule
  defaultOwner: OpportunityOwner
}

export const submissionChecklistDefinitions = [
  {
    id: "tender-documents-signed",
    label: "Tender documents signed",
    helper: "Forms, declarations and schedules signed by an authorized officer.",
    requirementRule: "always",
    defaultOwner: "Amina Okonkwo",
  },
  {
    id: "technical-proposal-complete",
    label: "Technical proposal complete",
    helper: "Methodology, personnel, equipment and delivery plan are complete.",
    requirementRule: "always",
    defaultOwner: "Musa Danladi",
  },
  {
    id: "financial-proposal-complete",
    label: "Financial proposal complete",
    helper: "Pricing schedule, BOQ and commercial assumptions are complete.",
    requirementRule: "always",
    defaultOwner: "Ifeoma Nwosu",
  },
  {
    id: "compliance-documents-attached",
    label: "Mandatory compliance documents attached",
    helper: "Required statutory and eligibility documents are included.",
    requirementRule: "always",
    defaultOwner: "Amina Okonkwo",
  },
  {
    id: "bid-security-attached",
    label: "Bid security attached where required",
    helper: "Guarantee or bond attached when the tender requires bid security.",
    requirementRule: "bid-security",
    defaultOwner: "Ifeoma Nwosu",
  },
  {
    id: "hard-copies-prepared",
    label: "Required number of hard copies prepared",
    helper: "Physical copy count matches the tender instructions.",
    requirementRule: "always",
    defaultOwner: "Kelechi Udo",
  },
  {
    id: "soft-copy-prepared",
    label: "Soft copy prepared where required",
    helper: "USB drive, CD or upload package is prepared when required.",
    requirementRule: "soft-copy",
    defaultOwner: "Kelechi Udo",
  },
  {
    id: "envelopes-separated",
    label: "Technical and financial envelopes separated",
    helper: "Technical and commercial responses are sealed separately.",
    requirementRule: "always",
    defaultOwner: "Kelechi Udo",
  },
  {
    id: "outer-envelope-labelled",
    label: "Outer envelope correctly labelled",
    helper: "Outer package label follows the tender instruction exactly.",
    requirementRule: "always",
    defaultOwner: "Amina Okonkwo",
  },
  {
    id: "reference-and-lot-verified",
    label: "Tender reference and lot number verified",
    helper: "Tender reference, lot number and package names have been checked.",
    requirementRule: "always",
    defaultOwner: "Amina Okonkwo",
  },
  {
    id: "submission-address-confirmed",
    label: "Submission address confirmed",
    helper: "Delivery location, floor, office and closing time are confirmed.",
    requirementRule: "always",
    defaultOwner: "Kelechi Udo",
  },
  {
    id: "submission-representative-assigned",
    label: "Submission representative assigned",
    helper: "Named staff member is responsible for physical or portal submission.",
    requirementRule: "always",
    defaultOwner: "Kelechi Udo",
  },
  {
    id: "final-director-approval-completed",
    label: "Final director approval completed",
    helper: "Managing Director approval has been recorded before submission.",
    requirementRule: "always",
    defaultOwner: "Amina Okonkwo",
  },
] as const satisfies readonly SubmissionChecklistDefinition[]

export type SubmissionIntakeRules = {
  tenderCostsAndSecurity: {
    bidSecurityRequired: boolean
  }
  submissionInstructions: {
    softCopyRequired: boolean
  }
}

export type SubmissionApprovalLike = {
  id: SubmissionApprovalId
  status: SubmissionApprovalStatus
  reviewerName: string
  reviewDate: string
  notes: string
  updatedAt: string
}

export type SubmissionChecklistItemLike = {
  id: SubmissionChecklistItemId
  required: boolean
  completed: boolean
}

export type SubmissionReadinessInput = {
  approvals: readonly SubmissionApprovalLike[]
  checklistItems: readonly SubmissionChecklistItemLike[]
  readyMarkedAt: string | null
  submission: { recordedAt: string } | null
}

export type SubmissionSummary = {
  approvedApprovals: number
  approvalCompletionPercentage: number
  completedRequiredChecklistItems: number
  requiredChecklistItems: number
  checklistCompletionPercentage: number
  readiness: number
  allRequiredApprovalsApproved: boolean
  allRequiredChecklistCompleted: boolean
  overallApprovalStatus: SubmissionApprovalStatus
}

export function getApprovalDefinition(id: SubmissionApprovalId) {
  return (
    submissionApprovalDefinitions.find((definition) => definition.id === id) ??
    submissionApprovalDefinitions[0]
  )
}

export function getChecklistDefinition(id: SubmissionChecklistItemId) {
  return (
    submissionChecklistDefinitions.find(
      (definition) => definition.id === id
    ) ?? submissionChecklistDefinitions[0]
  )
}

export function getSubmissionChecklistRequired(
  definition: SubmissionChecklistDefinition,
  intakeRules: SubmissionIntakeRules | undefined
) {
  if (definition.requirementRule === "bid-security") {
    return intakeRules?.tenderCostsAndSecurity.bidSecurityRequired ?? false
  }

  if (definition.requirementRule === "soft-copy") {
    return intakeRules?.submissionInstructions.softCopyRequired ?? false
  }

  return true
}

function getApprovedApprovalIds(approvals: readonly SubmissionApprovalLike[]) {
  return new Set(
    approvals
      .filter((approval) => approval.status === "Approved")
      .map((approval) => approval.id)
  )
}

export function areRequiredApprovalsApproved(
  approvals: readonly SubmissionApprovalLike[]
) {
  const approvedApprovalIds = getApprovedApprovalIds(approvals)

  return submissionApprovalDefinitions.every((definition) =>
    approvedApprovalIds.has(definition.id)
  )
}

export function arePrerequisiteApprovalsApproved(
  approvals: readonly SubmissionApprovalLike[]
) {
  const approvedApprovalIds = getApprovedApprovalIds(approvals)

  return submissionApprovalDefinitions
    .filter((definition) => definition.id !== "managing-director")
    .every((definition) => approvedApprovalIds.has(definition.id))
}

export function areRequiredChecklistItemsCompleted(
  checklistItems: readonly SubmissionChecklistItemLike[]
) {
  return checklistItems
    .filter((item) => item.required)
    .every((item) => item.completed)
}

export function getOverallApprovalStatus(
  approvals: readonly SubmissionApprovalLike[]
): SubmissionApprovalStatus {
  if (approvals.some((approval) => approval.status === "Rejected")) {
    return "Rejected"
  }

  if (
    submissionApprovalDefinitions.every((definition) =>
      approvals.some(
        (approval) =>
          approval.id === definition.id && approval.status === "Approved"
      )
    )
  ) {
    return "Approved"
  }

  return "Pending"
}

export function getDirectorBlockers(
  approvals: readonly SubmissionApprovalLike[]
) {
  return submissionApprovalDefinitions
    .filter((definition) => definition.id !== "managing-director")
    .filter((definition) => {
      const approval = approvals.find(
        (item) => item.id === definition.id
      )

      return approval?.status !== "Approved"
    })
    .map((definition) => `${definition.label} must be approved first.`)
}

export function getReadinessBlockers(
  submission: SubmissionReadinessInput
) {
  const approvalBlockers = getMissingRequiredApprovals(
    submission.approvals
  ).map(
    (approval) => `${getApprovalDefinition(approval.id).label} is ${approval.status}.`
  )
  const checklistBlockers = submission.checklistItems
    .filter((item) => item.required && !item.completed)
    .map((item) => `${getChecklistDefinition(item.id).label} is incomplete.`)

  return [...approvalBlockers, ...checklistBlockers]
}

function getMissingRequiredApprovals(
  approvals: readonly SubmissionApprovalLike[]
) {
  return submissionApprovalDefinitions.flatMap((definition) => {
    const approval = approvals.find((item) => item.id === definition.id)

    if (approval?.status === "Approved") {
      return []
    }

    return [
      approval ?? {
        id: definition.id,
        status: "Pending" as const,
        reviewerName: definition.defaultReviewerName,
        reviewDate: "",
        notes: "",
        updatedAt: "",
      },
    ]
  })
}

export function calculateSubmissionSummary(
  submission: SubmissionReadinessInput
): SubmissionSummary {
  const approvedApprovals = submission.approvals.filter(
    (approval) => approval.status === "Approved"
  ).length
  const requiredChecklistItems = submission.checklistItems.filter(
    (item) => item.required
  )
  const completedRequiredChecklistItems = requiredChecklistItems.filter(
    (item) => item.completed
  ).length
  const approvalCompletionPercentage = Math.round(
    (approvedApprovals / submissionApprovalDefinitions.length) * 100
  )
  const checklistCompletionPercentage =
    requiredChecklistItems.length === 0
      ? 100
      : Math.round(
          (completedRequiredChecklistItems / requiredChecklistItems.length) *
            100
        )
  const allRequiredApprovalsApproved = areRequiredApprovalsApproved(
    submission.approvals
  )
  const allRequiredChecklistCompleted = areRequiredChecklistItemsCompleted(
    submission.checklistItems
  )
  const readiness = submission.submission !== null
    ? 100
    : submission.readyMarkedAt
      ? 90
      : Math.round(
          approvalCompletionPercentage * 0.45 +
            checklistCompletionPercentage * 0.45
        )

  return {
    approvedApprovals,
    approvalCompletionPercentage,
    completedRequiredChecklistItems,
    requiredChecklistItems: requiredChecklistItems.length,
    checklistCompletionPercentage,
    readiness,
    allRequiredApprovalsApproved,
    allRequiredChecklistCompleted,
    overallApprovalStatus: getOverallApprovalStatus(submission.approvals),
  }
}
