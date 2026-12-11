import { getDaysUntil } from "@/lib/date-only"
import type { CurrencyCode } from "@/lib/mock-data"

/**
 * Contract and milestone domain types plus pure money and date rules.
 *
 * Money is stored as an integer number of minor units (kobo for NGN). One naira
 * is 100 kobo, so `1234567` is NGN 12,345.67. Integers add, subtract and
 * compare without the rounding errors of floating-point naira values.
 */

export const contractStatuses = ["active", "completed", "terminated"] as const

export type ContractStatus = (typeof contractStatuses)[number]

export const contractMilestoneStatuses = [
  "pending",
  "invoiced",
  "paid",
] as const

export type ContractMilestoneStatus =
  (typeof contractMilestoneStatuses)[number]

export type Contract = {
  id: string
  /** Optional link to the opportunity that produced this contract. */
  opportunityId: string | null
  agency: string
  contractNumber: string
  title: string
  /** Contract value in integer minor units. */
  valueMinor: number
  currency: CurrencyCode
  startDate: string
  endDate: string
  status: ContractStatus
  notes: string
}

export type ContractMilestone = {
  id: string
  contractId: string
  description: string
  dueDate: string
  /** Milestone amount in integer minor units. */
  amountMinor: number
  status: ContractMilestoneStatus
  paidDate: string | null
}

export type ContractRecord = {
  contract: Contract
  milestones: ContractMilestone[]
}

export type ContractTotals = {
  totalMinor: number
  paidMinor: number
  outstandingMinor: number
  milestoneCount: number
  paidCount: number
}

export type ContractFilters = {
  query: string
  status: ContractStatus | "all"
  endingWithin60Days: boolean
}

export function getDefaultContractFilters(): ContractFilters {
  return { query: "", status: "all", endingWithin60Days: false }
}

export function hasActiveContractFilters(filters: ContractFilters): boolean {
  return (
    filters.query.trim().length > 0 ||
    filters.status !== "all" ||
    filters.endingWithin60Days
  )
}

/**
 * Parse a major-unit money string such as "1,250,000.50" into integer minor
 * units. Returns null for an invalid value or a value that is not a safe
 * integer after conversion.
 */
export function parseMoneyToMinor(value: string): number | null {
  const normalized = value.replace(/[\s,]/g, "")
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(normalized)

  if (!match) {
    return null
  }

  const major = Number(match[1])
  const fraction = Number((match[2] ?? "").padEnd(2, "0"))
  const minor = major * 100 + fraction

  return Number.isSafeInteger(minor) ? minor : null
}

function groupDigits(value: number): string {
  return `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ",")
}

/** Format integer minor units as "NGN 12,345.67". */
export function formatMoneyMinor(
  amountMinor: number,
  currency: CurrencyCode
): string {
  const rounded = Math.round(amountMinor)
  const sign = rounded < 0 ? "-" : ""
  const absolute = Math.abs(rounded)
  const major = Math.floor(absolute / 100)
  const fraction = `${absolute % 100}`.padStart(2, "0")

  return `${sign}${currency} ${groupDigits(major)}.${fraction}`
}

export function getContractTotals(
  milestones: readonly ContractMilestone[]
): ContractTotals {
  return milestones.reduce<ContractTotals>(
    (totals, milestone) => ({
      totalMinor: totals.totalMinor + milestone.amountMinor,
      paidMinor:
        totals.paidMinor +
        (milestone.status === "paid" ? milestone.amountMinor : 0),
      outstandingMinor:
        totals.outstandingMinor +
        (milestone.status === "paid" ? 0 : milestone.amountMinor),
      milestoneCount: totals.milestoneCount + 1,
      paidCount: totals.paidCount + (milestone.status === "paid" ? 1 : 0),
    }),
    {
      totalMinor: 0,
      paidMinor: 0,
      outstandingMinor: 0,
      milestoneCount: 0,
      paidCount: 0,
    }
  )
}

export function getContractEndDays(
  contract: Contract,
  today: Date
): number | null {
  return getDaysUntil(contract.endDate, today)
}

/** Active contracts that end within the window, including today. */
export function isContractEndingWithin(
  contract: Contract,
  today: Date,
  windowDays: number
): boolean {
  const days = getContractEndDays(contract, today)

  return (
    contract.status === "active" &&
    days !== null &&
    days >= 0 &&
    days <= windowDays
  )
}

export function filterContracts(
  records: readonly ContractRecord[],
  filters: ContractFilters,
  today: Date
): ContractRecord[] {
  const query = filters.query.trim().toLowerCase()

  return records.filter(({ contract }) => {
    const matchesQuery =
      query.length === 0 ||
      contract.title.toLowerCase().includes(query) ||
      contract.contractNumber.toLowerCase().includes(query) ||
      contract.agency.toLowerCase().includes(query)
    const matchesStatus =
      filters.status === "all" || contract.status === filters.status
    const matchesEnding =
      !filters.endingWithin60Days ||
      isContractEndingWithin(contract, today, 60)

    return matchesQuery && matchesStatus && matchesEnding
  })
}

export function getMilestoneDueDays(
  milestone: ContractMilestone,
  today: Date
): number | null {
  return getDaysUntil(milestone.dueDate, today)
}

export const contractStatusLabels: Record<ContractStatus, string> = {
  active: "Active",
  completed: "Completed",
  terminated: "Terminated",
}

export const milestoneStatusLabels: Record<ContractMilestoneStatus, string> = {
  pending: "Pending",
  invoiced: "Invoiced",
  paid: "Paid",
}
