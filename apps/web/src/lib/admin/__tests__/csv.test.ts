import { describe, expect, it } from "vitest"

import {
  buildComplianceDocumentTable,
  buildContractMilestoneTable,
  buildContractTable,
  buildOpportunityTable,
  buildSupplierTable,
  escapeCsvField,
  formatCsvDate,
  formatMinorUnits,
  formatMinorUnitsWithCurrency,
  toCsv,
} from "@/lib/admin/csv"
import { createComplianceDocumentFixture, createOpportunityFixture } from "@/test/fixtures"

const contractRecord = {
  contract: {
    id: "contract-csv",
    opportunityId: null,
    agency: "Federal Ministry, Education",
    contractNumber: "FME/2026/001-C",
    title: 'Smart classroom "kits"',
    valueMinor: 150_000_00,
    currency: "NGN" as const,
    startDate: "2026-08-01",
    endDate: "2027-03-31",
    status: "active" as const,
    notes: "Line one\nLine two",
  },
  milestones: [
    {
      id: "milestone-csv-1",
      contractId: "contract-csv",
      description: "Mobilisation",
      dueDate: "2026-09-15",
      amountMinor: 60_000_00,
      status: "paid" as const,
      paidDate: "2026-10-02",
    },
    {
      id: "milestone-csv-2",
      contractId: "contract-csv",
      description: "Final handover",
      dueDate: "2027-03-15",
      amountMinor: 50,
      status: "pending" as const,
      paidDate: null,
    },
  ],
}

describe("escapeCsvField", () => {
  it("leaves plain values unchanged", () => {
    expect(escapeCsvField("Delta Shoreline")).toBe("Delta Shoreline")
    expect(escapeCsvField("")).toBe("")
  })

  it("quotes commas, quotes, tabs and line breaks", () => {
    expect(escapeCsvField("Delta, Shoreline")).toBe('"Delta, Shoreline"')
    expect(escapeCsvField('Smart "kits"')).toBe('"Smart ""kits"""')
    expect(escapeCsvField("line one\nline two")).toBe('"line one\nline two"')
    expect(escapeCsvField("value\twith tab")).toBe('"value\twith tab"')
  })

  it("neutralises spreadsheet formulas", () => {
    expect(escapeCsvField("=SUM(A1:A2)")).toBe("'=SUM(A1:A2)")
    expect(escapeCsvField("@cmd")).toBe("'@cmd")
    expect(escapeCsvField("-12.50")).toBe("-12.50")
  })
})

describe("toCsv", () => {
  it("writes a header, CRLF row breaks and a trailing row break", () => {
    const csv = toCsv({
      headers: ["id", "name"],
      rows: [
        ["1", "Delta, Shoreline"],
        ["2", 'Smart "kits"'],
      ],
    })

    expect(csv).toBe('id,name\r\n1,"Delta, Shoreline"\r\n2,"Smart ""kits"""\r\n')
  })
})

describe("formatting", () => {
  it("keeps dates as yyyy-mm-dd", () => {
    expect(formatCsvDate("2026-12-11")).toBe("2026-12-11")
    expect(formatCsvDate("2026-12-11T10:30:00.000Z")).toBe("2026-12-11")
    expect(formatCsvDate(null)).toBe("")
    expect(formatCsvDate("11/12/2026")).toBe("")
  })

  it("converts integer minor units to major units", () => {
    expect(formatMinorUnits(150_000_00)).toBe("150000.00")
    expect(formatMinorUnits(5)).toBe("0.05")
    expect(formatMinorUnits(0)).toBe("0.00")
    expect(formatMinorUnitsWithCurrency(60_000_00, "NGN")).toBe("60000.00 NGN")
  })
})

describe("dataset tables", () => {
  it("writes opportunity status, money and dates", () => {
    const table = buildOpportunityTable([
      { record: createOpportunityFixture("opp-active"), status: "active" },
      {
        record: createOpportunityFixture("opp-archived"),
        status: "archived",
      },
    ])

    expect(table.rows).toHaveLength(2)
    expect(table.headers).toContain("status")
    expect(table.rows[0][table.headers.indexOf("status")]).toBe("active")
    expect(table.rows[1][table.headers.indexOf("status")]).toBe("archived")
    expect(
      table.rows[0][table.headers.indexOf("estimated_value")]
    ).toBe("1500000.00 NGN")
    expect(table.rows[0][table.headers.indexOf("publication_date")]).toBe(
      "2026-01-05"
    )
  })

  it("writes compliance documents without a file body", () => {
    const table = buildComplianceDocumentTable([
      {
        ...createComplianceDocumentFixture(),
        id: "cac-status-report",
        reviewState: null,
        lastUpdated: "2026-06-01",
        createdAt: "2026-05-01",
      },
    ])

    expect(table.headers).toContain("expiry_date")
    expect(table.rows[0]).toContain("CAC/SR/2026/0712")
    expect(table.rows[0]).toContain("cac-status-report.pdf")
  })

  it("writes suppliers with their linked opportunities", () => {
    const table = buildSupplierTable([
      {
        id: "supplier-csv",
        name: "Delta, Shoreline",
        category: "Construction",
        contactPerson: "",
        phone: "",
        email: "",
        address: "",
        registrationNumber: "",
        status: "active",
        rating: 4,
        notes: "",
        opportunityIds: ["opp-1", "opp-2"],
      },
    ])

    expect(table.rows[0][table.headers.indexOf("name")]).toBe("Delta, Shoreline")
    expect(
      table.rows[0][table.headers.indexOf("linked_opportunities")]
    ).toBe("opp-1; opp-2")
  })

  it("writes contract and milestone money in major units with currency", () => {
    const contracts = buildContractTable([contractRecord])
    const milestones = buildContractMilestoneTable([contractRecord])

    expect(contracts.rows[0][contracts.headers.indexOf("value")]).toBe(
      "150000.00 NGN"
    )
    expect(milestones.rows).toHaveLength(2)
    expect(milestones.rows[0][milestones.headers.indexOf("amount")]).toBe(
      "60000.00 NGN"
    )
    expect(milestones.rows[1][milestones.headers.indexOf("amount")]).toBe(
      "0.50 NGN"
    )
    expect(milestones.rows[1][milestones.headers.indexOf("paid_date")]).toBe("")
  })
})
