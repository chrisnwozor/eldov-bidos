import { describe, expect, it } from "vitest"

import type {
  ComplianceDocumentRecord,
  Opportunity,
} from "@/lib/data/domain"
import {
  getSearchResults,
  searchWorkspace,
} from "@/lib/workspace-search"

const opportunities: Opportunity[] = [
  {
    id: "opp-bridge",
    reference: "LSMWI/BRG/2026/014",
    title: "Rehabilitation of Third Mainland Bridge Access Roads",
    agency: "Lagos State Ministry of Works and Infrastructure",
    category: "Civil Works",
    source: "State Procurement Notice",
    publicationDate: "2026-07-05",
    deadline: "2026-08-04",
    stage: "Technical Review",
    readiness: 78,
    owner: "Amina Okonkwo",
    estimatedValue: 4800000000,
    currency: "NGN",
    value: "NGN 4.8B",
    location: "Lagos",
    lastUpdated: "2026-07-30",
    description: "Road rehabilitation and drainage works.",
  },
  {
    id: "opp-cold-chain",
    reference: "FMOH/PHC/2026/089",
    title: "Solar-Powered Cold Chain Units",
    agency: "Federal Ministry of Health and Social Welfare",
    category: "Healthcare Equipment",
    source: "BPP Procurement Portal",
    publicationDate: "2026-07-09",
    deadline: "2026-08-06",
    stage: "Compliance Pack",
    readiness: 64,
    owner: "Tunde Bello",
    estimatedValue: 1200000000,
    currency: "NGN",
    value: "NGN 1.2B",
    location: "Nationwide",
    lastUpdated: "2026-07-29",
    description: "Cold chain equipment supply.",
  },
]

const documents: ComplianceDocumentRecord[] = [
  {
    id: "doc-cac",
    documentType: "CAC Status Report",
    documentName: "CAC Status Report",
    category: "Corporate Registration",
    certificateNumber: "CAC/SR/2026/0712",
    issuingAuthority: "Corporate Affairs Commission",
    issueDate: "2026-05-12",
    expiryDate: "2099-08-21",
    notes: "",
    fileName: "cac-status-report.pdf",
    fileType: "PDF",
    reviewState: null,
    lastUpdated: "2026-05-12",
    createdAt: "2026-05-12",
  },
  {
    id: "doc-tax",
    documentType: "Tax Clearance Certificate",
    documentName: "2025 Tax Clearance Certificate",
    category: "Tax and Statutory Compliance",
    certificateNumber: "TCC/2025/001",
    issuingAuthority: "Federal Inland Revenue Service",
    issueDate: "2025-01-10",
    expiryDate: "2026-01-10",
    notes: "",
    fileName: "tax-clearance.pdf",
    fileType: "PDF",
    reviewState: null,
    lastUpdated: "2025-01-10",
    createdAt: "2025-01-10",
  },
]

describe("searchWorkspace", () => {
  it("returns empty groups for an empty query", () => {
    const groups = searchWorkspace({
      opportunities,
      documents,
      query: "   ",
    })

    expect(groups).toHaveLength(2)
    expect(groups.every((group) => group.results.length === 0)).toBe(true)
  })

  it("matches opportunities by title, reference and agency", () => {
    const byTitle = searchWorkspace({
      opportunities,
      documents,
      query: "cold chain",
    })
    const byReference = searchWorkspace({
      opportunities,
      documents,
      query: "LSMWI/BRG",
    })
    const byAgency = searchWorkspace({
      opportunities,
      documents,
      query: "Lagos State Ministry",
    })

    expect(byTitle[0].results[0].title).toBe("Solar-Powered Cold Chain Units")
    expect(byReference[0].results[0].id).toBe("opportunity-opp-bridge")
    expect(byAgency[0].results[0].id).toBe("opportunity-opp-bridge")
    expect(byTitle[0].results[0].href).toBe(
      "/opportunities/opp-cold-chain"
    )
  })

  it("matches compliance documents by name and type", () => {
    const byName = searchWorkspace({
      opportunities,
      documents,
      query: "tax clearance",
    })
    const byType = searchWorkspace({
      opportunities,
      documents,
      query: "CAC Status",
    })

    expect(byName[1].results[0].title).toBe(
      "2025 Tax Clearance Certificate"
    )
    expect(byType[1].results[0].id).toBe("compliance-document-doc-cac")
    expect(byType[1].results[0].href).toBe("/compliance")
  })

  it("is case-insensitive and ignores non-matches", () => {
    const groups = searchWorkspace({
      opportunities,
      documents,
      query: "BRIDGE",
    })

    expect(groups[0].totalCount).toBe(1)
    expect(groups[1].totalCount).toBe(0)
  })

  it("limits each group and keeps the total count", () => {
    const groups = searchWorkspace({
      opportunities,
      documents,
      query: "a",
      limit: 1,
    })

    expect(groups[0].results).toHaveLength(1)
    expect(groups[0].totalCount).toBeGreaterThan(1)
  })

  it("ranks an exact match above a partial match", () => {
    const groups = searchWorkspace({
      opportunities: [
        { ...opportunities[0], title: "Bridge Works" },
        { ...opportunities[1], title: "Bridge" },
      ],
      documents: [],
      query: "bridge",
    })

    expect(groups[0].results[0].title).toBe("Bridge")
  })

  it("flattens the groups for keyboard navigation", () => {
    const groups = searchWorkspace({
      opportunities,
      documents,
      query: "certificate",
    })

    expect(getSearchResults(groups)).toHaveLength(1)
  })
})
