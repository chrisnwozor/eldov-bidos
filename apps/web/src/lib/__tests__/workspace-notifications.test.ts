import { describe, expect, it } from "vitest"

import type { ContractRecord } from "@/lib/contracts"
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

function createContractRecord(
  overrides: Partial<ContractRecord["contract"]> = {},
  milestones: ContractRecord["milestones"] = []
): ContractRecord {
  const contract = {
    id: "contract-test",
    opportunityId: null,
    agency: "Test Ministry",
    contractNumber: "TEST/2026/001",
    title: "Smart classroom kits",
    valueMinor: 100_000,
    currency: "NGN" as const,
    startDate: "2026-07-01",
    endDate: "2027-06-30",
    status: "active" as const,
    notes: "",
    ...overrides,
  }

  return {
    contract,
    milestones: milestones.map((milestone) => ({
      ...milestone,
      contractId: contract.id,
    })),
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

  it("reports active contracts that end within 30 days", () => {
    const alerts = getWorkspaceAlerts({
      opportunities: [],
      documents: [],
      contracts: [
        createContractRecord({ id: "contract-soon", endDate: "2026-09-10" }),
        createContractRecord({ id: "contract-later", endDate: "2026-12-01" }),
        createContractRecord({
          id: "contract-closed",
          endDate: "2026-09-01",
          status: "completed",
        }),
      ],
      today,
    })

    expect(alerts).toHaveLength(1)
    expect(alerts[0]).toMatchObject({
      id: "contract-ending-contract-soon",
      category: "contract",
      tone: "warning",
      href: "/contracts/contract-soon",
    })
    expect(alerts[0].description).toContain("Ends in 26 days")
  })

  it("reports a contract that passed its end date as critical", () => {
    const alerts = getWorkspaceAlerts({
      opportunities: [],
      documents: [],
      contracts: [
        createContractRecord({ id: "contract-late", endDate: "2026-08-05" }),
      ],
      today,
    })

    expect(alerts).toHaveLength(1)
    expect(alerts[0].tone).toBe("critical")
    expect(alerts[0].description).toContain("End date passed 10 days ago")
  })

  it("reports overdue and soon-due unpaid milestones", () => {
    const alerts = getWorkspaceAlerts({
      opportunities: [],
      documents: [],
      contracts: [
        createContractRecord({ id: "contract-milestones" }, [
          {
            id: "milestone-late",
            contractId: "contract-milestones",
            description: "Final handover",
            dueDate: "2026-08-10",
            amountMinor: 1000,
            status: "invoiced",
            paidDate: null,
          },
          {
            id: "milestone-soon",
            contractId: "contract-milestones",
            description: "Installation",
            dueDate: "2026-08-20",
            amountMinor: 1000,
            status: "pending",
            paidDate: null,
          },
          {
            id: "milestone-later",
            contractId: "contract-milestones",
            description: "Mobilisation",
            dueDate: "2026-09-30",
            amountMinor: 1000,
            status: "pending",
            paidDate: null,
          },
          {
            id: "milestone-paid",
            contractId: "contract-milestones",
            description: "Advance payment",
            dueDate: "2026-08-01",
            amountMinor: 1000,
            status: "paid",
            paidDate: "2026-08-01",
          },
        ]),
      ],
      today,
    })

    expect(alerts).toHaveLength(2)
    expect(alerts[0]).toMatchObject({
      id: "contract-milestone-milestone-late",
      category: "contract",
      tone: "critical",
    })
    expect(alerts[0].description).toContain("5 days past its due date")
    expect(alerts[1]).toMatchObject({
      id: "contract-milestone-milestone-soon",
      tone: "warning",
    })
    expect(alerts[1].description).toContain("due in 5 days")
  })

  it("keeps contract alerts out when no contracts are passed", () => {
    const alerts = getWorkspaceAlerts({
      opportunities: [],
      documents: [],
      today,
    })

    expect(alerts).toEqual([])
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
