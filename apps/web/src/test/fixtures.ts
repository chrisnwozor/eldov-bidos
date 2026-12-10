import {
  opportunityRecordSchema,
  type OpportunityRecord,
} from "@/lib/api/schemas"
import type { ComplianceDocumentInput } from "@/lib/demo-compliance-store"
import { createIntakeReviewForOpportunity } from "@/lib/intake-review-defaults"
import type { Opportunity } from "@/lib/mock-data"
import {
  submissionApprovalDefinitions,
  submissionChecklistDefinitions,
} from "@/lib/submission-readiness"

export function createOpportunityFixture(
  id = "opp-test-record"
): OpportunityRecord {
  const opportunity: Opportunity = {
    id,
    reference: "TEST/2026/001",
    title: "Test shoreline protection works",
    agency: "Test Ministry of Works",
    category: "Civil Works",
    source: "BPP Procurement Portal",
    publicationDate: "2026-01-05",
    deadline: "2026-02-05",
    stage: "Intake",
    readiness: 25,
    owner: "Amina Okonkwo",
    estimatedValue: 1500000,
    currency: "NGN",
    value: "NGN 1,500,000",
    location: "Abuja",
    lastUpdated: "2026-01-06",
    description: "Fixture record for repository and API tests.",
  }

  return opportunityRecordSchema.parse({
    opportunity,
    intakeReview: createIntakeReviewForOpportunity(opportunity),
    complianceReview: {
      opportunityId: id,
      status: "In progress",
      completedAt: null,
      lastUpdated: "2026-01-06",
      requirementOverrides: [],
    },
    assessment: {
      opportunityId: id,
      lastUpdated: "2026-01-06",
      items: [
        {
          categoryId: "mandatory-eligibility",
          score: 3,
          notes: "Evidence available.",
          riskLevel: "Medium",
          reviewer: "Amina Okonkwo",
          status: "In Progress",
          updatedAt: "2026-01-06",
        },
      ],
      decision: {
        status: "Undecided",
        reason: "",
        decisionMaker: "",
        decisionDate: "",
      },
      tasks: [],
    },
    submission: {
      opportunityId: id,
      lastUpdated: "2026-01-06",
      approvals: [],
      checklistItems: [],
      readyMarkedAt: null,
      submission: null,
    },
  })
}

/** A submission with every required approval and checklist item complete. */
export function createReadySubmissionFixture(
  opportunityId = "opp-test-record"
): NonNullable<OpportunityRecord["submission"]> {
  return {
    opportunityId,
    lastUpdated: "2026-01-07",
    approvals: submissionApprovalDefinitions.map((definition) => ({
      id: definition.id,
      status: "Approved" as const,
      reviewerName: definition.defaultReviewerName,
      reviewDate: "2026-01-07",
      notes: "",
      updatedAt: "2026-01-07",
    })),
    checklistItems: submissionChecklistDefinitions.map((definition) => ({
      id: definition.id,
      required: true,
      completed: true,
      owner: definition.defaultOwner,
      notes: "",
      updatedAt: "2026-01-07",
    })),
    readyMarkedAt: null,
    submission: null,
  }
}

export function createComplianceDocumentFixture(
  overrides: Partial<ComplianceDocumentInput> = {}
): ComplianceDocumentInput {
  return {
    documentType: "CAC Status Report",
    documentName: "CAC Status Report",
    category: "Corporate Registration",
    certificateNumber: "CAC/SR/2026/0712",
    issuingAuthority: "Corporate Affairs Commission",
    issueDate: "2026-05-12",
    expiryDate: "2099-08-21",
    notes: "Current status extract.",
    fileName: "cac-status-report.pdf",
    fileType: "PDF",
    ...overrides,
  }
}
