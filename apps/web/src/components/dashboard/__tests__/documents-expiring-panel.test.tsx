import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { DocumentsExpiringPanel } from "@/components/dashboard/documents-expiring-panel"
import { groupDocumentsByExpiry } from "@/lib/compliance-expiry"
import type { ComplianceDocumentRecord } from "@/lib/data"

const today = new Date("2026-08-01T00:00:00")

type DocumentOverrides = {
  id: string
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
    documentType: "Tax Clearance Certificate",
    documentName: overrides.documentName ?? "Tax Clearance Certificate",
    category: "Tax and Statutory Compliance",
    certificateNumber: "CERT-001",
    issuingAuthority: "Federal Inland Revenue Service",
    issueDate: "2025-01-01",
    expiryDate: overrides.expiryDate ?? null,
    notes: "",
    fileName: overrides.fileName ?? "tax-clearance.pdf",
    fileType: "PDF",
    reviewState: overrides.reviewState ?? null,
    lastUpdated: "2026-07-01",
    createdAt: "2025-01-01",
  }
}

describe("DocumentsExpiringPanel", () => {
  it("shows expired and soon-to-expire documents by window", () => {
    const groups = groupDocumentsByExpiry(
      [
        createDocument({
          id: "pencom",
          documentName: "PENCOM Compliance Certificate",
          expiryDate: "2026-07-20",
        }),
        createDocument({
          id: "itf",
          documentName: "ITF Compliance Certificate",
          expiryDate: "2026-08-05",
        }),
      ],
      today
    )

    render(<DocumentsExpiringPanel groups={groups} today={today} />)

    expect(screen.getByText("Documents expiring")).toBeInTheDocument()
    expect(screen.getByText("Expired")).toBeInTheDocument()
    expect(screen.getByText("Within 7 days")).toBeInTheDocument()
    expect(
      screen.getByText("PENCOM Compliance Certificate")
    ).toBeInTheDocument()
    expect(screen.getByText("ITF Compliance Certificate")).toBeInTheDocument()
    expect(
      screen.getByText("Open Compliance Vault").closest("a")
    ).toHaveAttribute("href", "/compliance")
  })

  it("shows an empty state when nothing needs renewal", () => {
    const groups = groupDocumentsByExpiry(
      [
        createDocument({
          id: "insurance",
          documentName: "Insurance Certificate",
          expiryDate: "2026-12-31",
        }),
      ],
      today
    )

    render(<DocumentsExpiringPanel groups={groups} today={today} />)

    expect(
      screen.getByText(
        "No compliance document is expired or expiring in the next 30 days."
      )
    ).toBeInTheDocument()
  })
})
