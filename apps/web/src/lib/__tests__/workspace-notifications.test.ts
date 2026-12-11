import { describe, expect, it } from "vitest"

import type {
  ComplianceDocumentRecord,
  Opportunity,
} from "@/lib/data/domain"
import { getWorkspaceAlerts } from "@/lib/workspace-notifications"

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

describe("getWorkspaceAlerts", () => {
  it("returns no alerts when nothing needs attention", () => {
    const alerts = getWorkspaceAlerts({
      opportunities: [
        createOpportunity({
          id: "opp-quiet",
          title: "Quiet tender",
          deadline: "2026-12-01",
        }),
      ],
      documents: [createDocument({ id: "doc-valid", documentName: "Valid" })],
      today,
    })

    expect(alerts).toEqual([])
  })

  it("reports expired and expiring compliance documents", () => {
    const alerts = getWorkspaceAlerts({
      opportunities: [],
      documents: [
        createDocument({
          id: "doc-expired",
          documentName: "Tax Clearance Certificate",
          expiryDate: "2026-08-01",
        }),
        createDocument({
          id: "doc-expiring",
          documentName: "PENCOM Certificate",
          expiryDate: "2026-08-30",
        }),
        createDocument({
          id: "doc-missing",
          documentName: "ITF Certificate",
          fileName: null,
        }),
        createDocument({
          id: "doc-valid",
          documentName: "CAC Report",
          expiryDate: "2027-02-01",
        }),
      ],
      today,
    })

    expect(alerts).toHaveLength(2)
    expect(alerts[0]).toMatchObject({
      id: "document-expired-doc-expired",
      category: "document",
      tone: "critical",
      href: "/compliance",
    })
    expect(alerts[1]).toMatchObject({
      id: "document-expiring-doc-expiring",
      tone: "warning",
    })
    expect(alerts[1].description).toContain("Expires in 15 days")
  })

  it("classifies documents by expiry date even while under review", () => {
    const alerts = getWorkspaceAlerts({
      opportunities: [],
      documents: [
        createDocument({
          id: "doc-review",
          documentName: "Under review certificate",
          expiryDate: "2026-08-30",
          reviewState: "Under Review",
        }),
      ],
      today,
    })

    expect(alerts).toHaveLength(1)
    expect(alerts[0].id).toBe("document-expiring-doc-review")
    expect(alerts[0].tone).toBe("warning")
  })

  it("uses plain words when a document expires today", () => {
    const alerts = getWorkspaceAlerts({
      opportunities: [],
      documents: [
        createDocument({
          id: "doc-today",
          documentName: "Certificate due today",
          expiryDate: "2026-08-15",
        }),
      ],
      today,
    })

    expect(alerts[0].description).toBe(
      "Expires today. Renew it before the next submission."
    )
  })

  it("reports deadlines inside 7 days and overdue deadlines", () => {
    const alerts = getWorkspaceAlerts({
      opportunities: [
        createOpportunity({
          id: "opp-soon",
          title: "Closing soon tender",
          deadline: "2026-08-20",
        }),
        createOpportunity({
          id: "opp-overdue",
          title: "Late tender",
          deadline: "2026-08-10",
        }),
        createOpportunity({
          id: "opp-later",
          title: "Later tender",
          deadline: "2026-09-20",
        }),
        createOpportunity({
          id: "opp-submitted",
          title: "Submitted tender",
          stage: "Submitted",
          deadline: "2026-08-16",
        }),
      ],
      documents: [],
      today,
    })

    expect(alerts).toHaveLength(2)
    expect(alerts[0]).toMatchObject({
      id: "deadline-opp-overdue",
      tone: "critical",
      href: "/opportunities/opp-overdue",
    })
    expect(alerts[0].description).toContain("Overdue by 5 days")
    expect(alerts[1]).toMatchObject({
      id: "deadline-opp-soon",
      tone: "warning",
    })
    expect(alerts[1].description).toContain("Due in 5 days")
  })

  it("reports opportunities that await approval", () => {
    const alerts = getWorkspaceAlerts({
      opportunities: [
        createOpportunity({
          id: "opp-approval",
          title: "Approval tender",
          stage: "Awaiting Approval",
        }),
      ],
      documents: [],
      today,
    })

    expect(alerts).toHaveLength(1)
    expect(alerts[0]).toMatchObject({
      id: "approval-opp-approval",
      category: "approval",
      tone: "info",
      href: "/opportunities/opp-approval/submission",
    })
  })

  it("orders critical alerts before warnings and info", () => {
    const alerts = getWorkspaceAlerts({
      opportunities: [
        createOpportunity({
          id: "opp-approval",
          title: "Approval tender",
          stage: "Awaiting Approval",
        }),
        createOpportunity({
          id: "opp-soon",
          title: "Soon tender",
          deadline: "2026-08-18",
        }),
      ],
      documents: [
        createDocument({
          id: "doc-expired",
          documentName: "Expired document",
          expiryDate: "2026-01-01",
        }),
      ],
      today,
    })

    expect(alerts.map((alert) => alert.tone)).toEqual([
      "critical",
      "warning",
      "info",
    ])
  })
})
