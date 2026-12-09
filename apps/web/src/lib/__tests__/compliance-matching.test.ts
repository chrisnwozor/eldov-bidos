import { describe, expect, it } from "vitest"

import {
  buildComplianceRequirementRows,
  calculateComplianceReviewSummary,
  calculateComplianceScore,
  getComplianceReviewBlockers,
} from "@/lib/compliance-review-matching"
import type {
  ComplianceDocumentCategory,
  ComplianceDocumentRecord,
  ComplianceDocumentType,
  ComplianceRequirementReviewOverride,
  EligibilityRequirement,
  OpportunityComplianceReviewRecord,
} from "@/lib/data/domain"

const today = new Date("2026-08-01T00:00:00")

type DocumentOverrides = {
  id: string
  documentType: ComplianceDocumentType
  category: ComplianceDocumentCategory
  documentName?: string
  expiryDate?: string | null
  fileName?: string | null
  reviewState?: "Under Review" | null
}

function createDocument(
  overrides: DocumentOverrides
): ComplianceDocumentRecord {
  return {
    id: overrides.id,
    documentType: overrides.documentType,
    documentName:
      overrides.documentName ?? overrides.documentType,
    category: overrides.category,
    certificateNumber: "CERT-001",
    issuingAuthority: "Test authority",
    issueDate: "2025-01-01",
    expiryDate: overrides.expiryDate ?? null,
    notes: "",
    fileName: overrides.fileName ?? `${overrides.id}.pdf`,
    fileType: "PDF",
    reviewState: overrides.reviewState ?? null,
    lastUpdated: "2026-07-01",
    createdAt: "2025-01-01",
  }
}

const documents: ComplianceDocumentRecord[] = [
  createDocument({
    id: "cac",
    documentType: "CAC Certificate of Incorporation",
    category: "Corporate Registration",
  }),
  createDocument({
    id: "tax",
    documentType: "Tax Clearance Certificate",
    category: "Tax and Statutory Compliance",
    expiryDate: "2026-09-15",
  }),
  createDocument({
    id: "pencom",
    documentType: "PENCOM Compliance Certificate",
    category: "Tax and Statutory Compliance",
    expiryDate: "2026-07-20",
  }),
  createDocument({
    id: "itf",
    documentType: "ITF Compliance Certificate",
    category: "Tax and Statutory Compliance",
    expiryDate: "2026-08-10",
  }),
  createDocument({
    id: "professional",
    documentType: "Professional Licences",
    category: "Professional Credentials",
    expiryDate: "2026-12-31",
  }),
]

const requirements: EligibilityRequirement[] = [
  {
    id: "cac-registration",
    label: "CAC registration",
    mandatory: true,
    notes: "Certificate of incorporation.",
  },
  {
    id: "tax-clearance",
    label: "Tax Clearance Certificate",
    mandatory: true,
    notes: "Three years of tax returns.",
  },
  {
    id: "pencom-compliance",
    label: "PENCOM compliance",
    mandatory: true,
    notes: "",
  },
  {
    id: "itf-compliance",
    label: "ITF compliance",
    mandatory: true,
    notes: "",
  },
  {
    id: "sworn-affidavit",
    label: "Sworn affidavit",
    mandatory: true,
    notes: "",
  },
  {
    id: "key-staff-cvs",
    label: "Key staff CVs",
    mandatory: false,
    notes: "Attach professional certificates.",
  },
]

function createReview(
  overrides: readonly ComplianceRequirementReviewOverride[] = []
): OpportunityComplianceReviewRecord {
  return {
    opportunityId: "opp-1",
    status: "In progress",
    completedAt: null,
    lastUpdated: "2026-08-01",
    requirementOverrides: [...overrides],
  }
}

describe("compliance matching", () => {
  it("matches requirements to documents and computes document expiry status", () => {
    const rows = buildComplianceRequirementRows({
      requirements,
      documents,
      review: null,
      today,
    })
    const byRequirement = new Map(
      rows.map((row) => [row.requirement.id, row])
    )

    expect(byRequirement.get("cac-registration")?.matchStatus).toBe("Satisfied")
    expect(byRequirement.get("tax-clearance")?.matchStatus).toBe("Satisfied")
    expect(byRequirement.get("pencom-compliance")?.matchStatus).toBe("Expired")
    expect(byRequirement.get("itf-compliance")?.matchStatus).toBe(
      "Expiring Soon"
    )
    expect(byRequirement.get("sworn-affidavit")?.matchStatus).toBe("Missing")
    expect(byRequirement.get("key-staff-cvs")?.matchStatus).toBe("Needs Review")
    expect(byRequirement.get("pencom-compliance")?.daysUntilExpiry).toBe(-12)
  })

  it("honours a manual document selection and a not-applicable override", () => {
    const rows = buildComplianceRequirementRows({
      requirements,
      documents,
      review: createReview([
        {
          requirementId: "sworn-affidavit",
          selectedDocumentId: "professional",
          linkedDocumentId: null,
          statusOverride: null,
          notApplicableReason: "",
          notes: "",
          updatedAt: "2026-08-01",
        },
        {
          requirementId: "itf-compliance",
          selectedDocumentId: null,
          linkedDocumentId: null,
          statusOverride: "Not Applicable",
          notApplicableReason: "Not required by this tender.",
          notes: "",
          updatedAt: "2026-08-01",
        },
      ]),
      today,
    })
    const byRequirement = new Map(
      rows.map((row) => [row.requirement.id, row])
    )

    expect(byRequirement.get("sworn-affidavit")?.matchStatus).toBe(
      "Needs Review"
    )
    expect(byRequirement.get("sworn-affidavit")?.matchSource).toBe(
      "Manual selection"
    )
    expect(byRequirement.get("itf-compliance")?.matchStatus).toBe(
      "Not Applicable"
    )
  })

  it("scores only applicable mandatory requirements", () => {
    const rows = buildComplianceRequirementRows({
      requirements,
      documents,
      review: null,
      today,
    })

    expect(calculateComplianceScore(rows)).toBe(40)
    expect(calculateComplianceReviewSummary(rows)).toEqual({
      totalRequirements: 6,
      satisfied: 2,
      needsAttention: 3,
      missing: 1,
    })
  })

  it("lists blockers for missing, expired and unexplained not-applicable items", () => {
    const rows = buildComplianceRequirementRows({
      requirements,
      documents,
      review: createReview([
        {
          requirementId: "sworn-affidavit",
          selectedDocumentId: null,
          linkedDocumentId: null,
          statusOverride: "Not Applicable",
          notApplicableReason: "",
          notes: "",
          updatedAt: "2026-08-01",
        },
      ]),
      today,
    })
    const blockers = getComplianceReviewBlockers(rows)

    expect(blockers).toContain("PENCOM compliance: Expired.")
    expect(blockers).toContain(
      "Sworn affidavit: not applicable reason is required."
    )
  })

  it("allows a not-applicable requirement when a reason is recorded", () => {
    const rows = buildComplianceRequirementRows({
      requirements: [requirements[4]],
      documents,
      review: createReview([
        {
          requirementId: "sworn-affidavit",
          selectedDocumentId: null,
          linkedDocumentId: null,
          statusOverride: "Not Applicable",
          notApplicableReason: "Not required by this tender.",
          notes: "",
          updatedAt: "2026-08-01",
        },
      ]),
      today,
    })

    expect(getComplianceReviewBlockers(rows)).toEqual([])
  })

  it("reports a blocker when no requirements exist", () => {
    const rows = buildComplianceRequirementRows({
      requirements: [],
      documents,
      review: null,
      today,
    })

    expect(getComplianceReviewBlockers(rows)).toEqual([
      "No eligibility requirements have been captured for this tender yet.",
    ])
  })
})
