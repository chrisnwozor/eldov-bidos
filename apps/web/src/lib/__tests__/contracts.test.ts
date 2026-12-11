import { describe, expect, it } from "vitest"

import type {
  Contract,
  ContractMilestone,
  ContractRecord,
} from "@/lib/contracts"
import {
  filterContracts,
  formatMoneyMinor,
  getContractEndDays,
  getContractTotals,
  getDefaultContractFilters,
  hasActiveContractFilters,
  isContractEndingWithin,
  parseMoneyToMinor,
} from "@/lib/contracts"

const today = new Date("2026-08-15T00:00:00")

function createContract(overrides: Partial<Contract> = {}): Contract {
  return {
    id: "contract-test",
    opportunityId: null,
    agency: "Test Ministry",
    contractNumber: "TEST/2026/001",
    title: "Test classroom supply",
    valueMinor: 1_000_00,
    currency: "NGN",
    startDate: "2026-07-01",
    endDate: "2027-01-31",
    status: "active",
    notes: "",
    ...overrides,
  }
}

function createMilestone(
  overrides: Partial<ContractMilestone> = {}
): ContractMilestone {
  return {
    id: "milestone-test",
    contractId: "contract-test",
    description: "Mobilisation",
    dueDate: "2026-08-01",
    amountMinor: 250_00,
    status: "pending",
    paidDate: null,
    ...overrides,
  }
}

function createRecord(
  contract: Partial<Contract> = {},
  milestones: readonly ContractMilestone[] = []
): ContractRecord {
  const base = createContract(contract)

  return {
    contract: base,
    milestones: milestones.map((milestone) => ({
      ...milestone,
      contractId: base.id,
    })),
  }
}

describe("parseMoneyToMinor", () => {
  it("converts major units to integer minor units", () => {
    expect(parseMoneyToMinor("0")).toBe(0)
    expect(parseMoneyToMinor("1")).toBe(100)
    expect(parseMoneyToMinor("1.5")).toBe(150)
    expect(parseMoneyToMinor("1.05")).toBe(105)
    expect(parseMoneyToMinor("1,250,000.50")).toBe(125_000_050)
    expect(parseMoneyToMinor(" 42 ")).toBe(4200)
  })

  it("rejects invalid or over-precise values", () => {
    expect(parseMoneyToMinor("")).toBeNull()
    expect(parseMoneyToMinor("abc")).toBeNull()
    expect(parseMoneyToMinor("-5")).toBeNull()
    expect(parseMoneyToMinor("1.005")).toBeNull()
    expect(parseMoneyToMinor("1e6")).toBeNull()
  })
})

describe("formatMoneyMinor", () => {
  it("formats integer minor units without floating-point math", () => {
    expect(formatMoneyMinor(0, "NGN")).toBe("NGN 0.00")
    expect(formatMoneyMinor(5, "NGN")).toBe("NGN 0.05")
    expect(formatMoneyMinor(125_000_050, "NGN")).toBe("NGN 1,250,000.50")
    expect(formatMoneyMinor(161_500_000_000, "NGN")).toBe(
      "NGN 1,615,000,000.00"
    )
    expect(formatMoneyMinor(99, "USD")).toBe("USD 0.99")
  })
})

describe("getContractTotals", () => {
  it("adds paid and outstanding amounts in minor units", () => {
    const totals = getContractTotals([
      createMilestone({ id: "one", amountMinor: 1000, status: "paid" }),
      createMilestone({ id: "two", amountMinor: 2500, status: "invoiced" }),
      createMilestone({ id: "three", amountMinor: 500, status: "pending" }),
    ])

    expect(totals).toEqual({
      totalMinor: 4000,
      paidMinor: 1000,
      outstandingMinor: 3000,
      milestoneCount: 3,
      paidCount: 1,
    })
  })

  it("returns zero totals for a contract without milestones", () => {
    expect(getContractTotals([])).toEqual({
      totalMinor: 0,
      paidMinor: 0,
      outstandingMinor: 0,
      milestoneCount: 0,
      paidCount: 0,
    })
  })
})

describe("contract ending rules", () => {
  it("counts the days to the contract end date", () => {
    expect(getContractEndDays(createContract(), today)).toBe(169)
    expect(
      getContractEndDays(createContract({ endDate: "2026-08-15" }), today)
    ).toBe(0)
    expect(
      getContractEndDays(createContract({ endDate: "2026-08-10" }), today)
    ).toBe(-5)
  })

  it("counts calendar days across daylight saving changes", () => {
    expect(
      getContractEndDays(
        createContract({ endDate: "2027-04-30" }),
        new Date(2027, 0, 31)
      )
    ).toBe(89)
    expect(
      getContractEndDays(
        createContract({ endDate: "2026-11-30" }),
        new Date(2026, 9, 25)
      )
    ).toBe(36)
  })

  it("only flags active contracts inside the window", () => {
    expect(
      isContractEndingWithin(
        createContract({ endDate: "2026-09-30" }),
        today,
        60
      )
    ).toBe(true)
    expect(
      isContractEndingWithin(
        createContract({ endDate: "2026-12-30" }),
        today,
        60
      )
    ).toBe(false)
    expect(
      isContractEndingWithin(
        createContract({ endDate: "2026-09-30", status: "completed" }),
        today,
        60
      )
    ).toBe(false)
    expect(
      isContractEndingWithin(
        createContract({ endDate: "2026-08-10" }),
        today,
        60
      )
    ).toBe(false)
  })
})

describe("filterContracts", () => {
  const records = [
    createRecord({ id: "contract-a", title: "Smart classroom kits" }),
    createRecord({
      id: "contract-b",
      title: "Cold chain units",
      agency: "Federal Ministry of Health",
      status: "completed",
    }),
    createRecord({
      id: "contract-c",
      title: "Bridge access roads",
      endDate: "2026-09-01",
    }),
  ]

  it("returns every record for the default filters", () => {
    expect(filterContracts(records, getDefaultContractFilters(), today)).toHaveLength(3)
    expect(hasActiveContractFilters(getDefaultContractFilters())).toBe(false)
  })

  it("matches the search text on title, number and agency", () => {
    expect(
      filterContracts(
        records,
        { ...getDefaultContractFilters(), query: "cold" },
        today
      ).map((record) => record.contract.id)
    ).toEqual(["contract-b"])
    expect(
      filterContracts(
        records,
        { ...getDefaultContractFilters(), query: "TEST/2026" },
        today
      )
    ).toHaveLength(3)
  })

  it("filters by status and by ending within 60 days", () => {
    expect(
      filterContracts(
        records,
        { ...getDefaultContractFilters(), status: "completed" },
        today
      ).map((record) => record.contract.id)
    ).toEqual(["contract-b"])
    expect(
      filterContracts(
        records,
        { ...getDefaultContractFilters(), endingWithin60Days: true },
        today
      ).map((record) => record.contract.id)
    ).toEqual(["contract-c"])
    expect(
      hasActiveContractFilters({
        ...getDefaultContractFilters(),
        endingWithin60Days: true,
      })
    ).toBe(true)
  })
})
