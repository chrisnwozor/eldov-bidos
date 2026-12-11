import { describe, expect, it } from "vitest"

import type {
  ComplianceDocumentRecord,
  Opportunity,
} from "@/lib/data/domain"
import {
  buildWorkspaceReport,
  getComplianceReportBucket,
} from "@/lib/workspace-reports"

const today = new Date("2026-08-15T00:00:00")

function createOpportunity(
  overrides: Partial<Opportunity> & Pick<Opportunity, "id" | "title">
): Opportunity {
  return {
    reference: "TEST/2026/001",
    agency: "Test Ministry",
    category: "Civil Works",
    source: "BPP Procurement Portal",
    publicationDate: "2026-07-01",
    stage: "Preparation",
    readiness: 50,
    owner: "Amina Okonkwo",
    estimatedValue: 1000000,
    currency: "NGN",
    value: "NGN 1M",
    location: "Abuja",
    lastUpdated: "2026-08-01",
    description: "Test opportunity.",
    ...overrides,
  }
}

function createDocument(
  overrides: Partial<ComplianceDocumentRecord> &
    Pick<ComplianceDocumentRecord, "id" | "documentName">
): ComplianceDocumentRecord {
  return {
    documentType: "CAC Status Report",
    category: "Corporate Registration",
    certificateNumber: "CAC/001",
    issuingAuthority: "Corporate Affairs Commission",
    issueDate: "2025-01-01",
    expiryDate: "2027-01-01",
    notes: "",
    fileName: "document.pdf",
    fileType: "PDF",
    reviewState: null,
    lastUpdated: "2026-01-01",
    createdAt: "2026-01-01",
    ...overrides,
  }
}

const opportunities: Opportunity[] = [
  createOpportunity({ id: "opp-intake", title: "Intake tender", stage: "Intake" }),
  createOpportunity({
    id: "opp-submitted",
    title: "Submitted tender",
    stage: "Submitted",
    deadline: "2026-08-16",
  }),
  createOpportunity({
    id: "opp-approval",
    title: "Approval tender",
    stage: "Awaiting Approval",
    deadline: "2026-08-20",
  }),
  createOpportunity({
    id: "opp-declined",
    title: "Declined tender",
    stage: "Declined",
    deadline: "2026-08-18",
  }),
  createOpportunity({
    id: "opp-later",
    title: "Later tender",
    stage: "Preparation",
    deadline: "2026-10-01",
  }),
  createOpportunity({
    id: "opp-overdue",
    title: "Overdue tender",
    stage: "Compliance Pack",
    deadline: "2026-08-01",
  }),
]

const documents: ComplianceDocumentRecord[] = [
  createDocument({
    id: "doc-expired",
    documentName: "Expired certificate",
    expiryDate: "2026-07-01",
  }),
  createDocument({
    id: "doc-expiring",
    documentName: "Expiring certificate",
    expiryDate: "2026-08-30",
  }),
  createDocument({
    id: "doc-valid",
    documentName: "Valid certificate",
    expiryDate: "2027-05-01",
  }),
  createDocument({
    id: "doc-missing",
    documentName: "Missing certificate",
    fileName: null,
    fileType: null,
  }),
]

describe("buildWorkspaceReport", () => {
  const report = buildWorkspaceReport({ opportunities, documents, today })

  it("counts opportunities by stage", () => {
    const stageCounts = new Map(
      report.stageBars.map((bar) => [bar.id, bar.count])
    )

    expect(report.totalOpportunities).toBe(6)
    expect(stageCounts.get("Intake")).toBe(1)
    expect(stageCounts.get("Submitted")).toBe(1)
    expect(stageCounts.get("Awaiting Approval")).toBe(1)
    expect(stageCounts.get("Declined")).toBe(1)
    expect(stageCounts.get("Preparation")).toBe(1)
    expect(stageCounts.get("Compliance Pack")).toBe(1)
    expect(stageCounts.has("Pricing Review")).toBe(false)
  })

  it("splits submitted and not submitted opportunities", () => {
    expect(report.submittedCount).toBe(1)
    expect(report.notSubmittedCount).toBe(5)
    expect(report.submittedShare).toBe(17)
    expect(report.submissionBars.map((bar) => bar.count)).toEqual([1, 5])
  })

  it("lists active deadlines in the next 30 days only", () => {
    expect(report.upcomingDeadlines.map((item) => item.id)).toEqual([
      "opp-approval",
    ])
    expect(report.upcomingDeadlines[0].daysUntil).toBe(5)
    expect(report.upcomingDeadlines[0].href).toBe(
      "/opportunities/opp-approval"
    )
  })

  it("groups compliance documents into four status buckets", () => {
    const counts = new Map(
      report.complianceBars.map((bar) => [bar.id, bar.count])
    )

    expect(counts.get("expired")).toBe(1)
    expect(counts.get("expiring-soon")).toBe(1)
    expect(counts.get("valid")).toBe(1)
    expect(counts.get("missing")).toBe(1)
    expect(report.complianceIssues).toBe(2)
    expect(report.complianceBars.map((bar) => bar.share)).toEqual([
      25, 25, 25, 25,
    ])
  })

  it("returns zeroed report values for an empty workspace", () => {
    const empty = buildWorkspaceReport({
      opportunities: [],
      documents: [],
      today,
    })

    expect(empty.totalOpportunities).toBe(0)
    expect(empty.stageBars).toEqual([])
    expect(empty.upcomingDeadlines).toEqual([])
    expect(empty.submissionBars.every((bar) => bar.count === 0)).toBe(true)
    expect(empty.complianceBars).toHaveLength(4)
    expect(empty.complianceIssues).toBe(0)
  })
})

describe("getComplianceReportBucket", () => {
  it("uses the expiry date even when a document is under review", () => {
    const document = createDocument({
      id: "doc-review",
      documentName: "Under review certificate",
      expiryDate: "2026-01-01",
      reviewState: "Under Review",
    })

    expect(getComplianceReportBucket(document, today)).toBe("expired")
  })

  it("treats a document without a file as missing", () => {
    const document = createDocument({
      id: "doc-empty",
      documentName: "No file",
      fileName: null,
      fileType: null,
    })

    expect(getComplianceReportBucket(document, today)).toBe("missing")
  })
})
