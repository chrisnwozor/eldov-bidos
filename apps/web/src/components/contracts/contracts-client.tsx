"use client"

import Link from "next/link"
import { useEffect, useMemo, useRef, useState } from "react"
import {
  CalendarClockIcon,
  CheckCircleIcon,
  CircleDollarSignIcon,
  FileSignatureIcon,
  PlusIcon,
  SearchIcon,
  WalletIcon,
} from "lucide-react"

import type {
  ContractFilters,
  ContractRecord,
  ContractStatus,
} from "@/lib/data"
import {
  contractStatusLabels,
  contractStatuses,
  filterContracts,
  formatMoneyMinor,
  getContractEndDays,
  getContractTotals,
  getDefaultContractFilters,
  hasActiveContractFilters,
  useContracts,
  useOpportunities,
} from "@/lib/data"
import { cn } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { ContractDialog } from "@/components/contracts/contract-dialog"

export const contractStatusStyles: Record<ContractStatus, string> = {
  active: "border-emerald-200 bg-emerald-50 text-emerald-700",
  completed: "border-slate-200 bg-slate-50 text-slate-700",
  terminated: "border-red-200 bg-red-50 text-red-700",
}

const dateFormatter = new Intl.DateTimeFormat("en-NG", {
  day: "2-digit",
  month: "short",
  year: "numeric",
})

function formatDate(value: string) {
  return dateFormatter.format(new Date(`${value}T00:00:00`))
}

function getEndDateHelper(contract: ContractRecord["contract"], today: Date) {
  if (contract.status !== "active") {
    return "Closed"
  }

  const days = getContractEndDays(contract, today)

  if (days === null) {
    return ""
  }

  if (days < 0) {
    return `${Math.abs(days)}d overdue`
  }

  if (days === 0) {
    return "Ends today"
  }

  return `${days}d left`
}

function getEndDateTone(contract: ContractRecord["contract"], today: Date) {
  if (contract.status !== "active") {
    return "text-zinc-500"
  }

  const days = getContractEndDays(contract, today)

  if (days === null) {
    return "text-zinc-500"
  }

  if (days < 0) {
    return "text-red-700"
  }

  if (days <= 30) {
    return "text-amber-700"
  }

  return "text-zinc-500"
}

function ContractStatCard({
  id,
  label,
  value,
  helper,
  icon: Icon,
  tone,
}: {
  id: string
  label: string
  value: string
  helper: string
  icon: typeof FileSignatureIcon
  tone: "neutral" | "value" | "paid" | "outstanding"
}) {
  const toneClasses = {
    neutral: "border-l-slate-600 bg-slate-100 text-slate-700",
    value: "border-l-blue-600 bg-blue-50 text-blue-700",
    paid: "border-l-emerald-600 bg-emerald-50 text-emerald-700",
    outstanding: "border-l-amber-500 bg-amber-50 text-amber-700",
  } as const
  const [borderClass, iconClass] = toneClasses[tone].split(" ")

  return (
    <div
      key={id}
      className={cn(
        "min-w-0 rounded-lg border border-l-2 border-zinc-200 bg-white p-4 shadow-xs",
        borderClass
      )}
    >
      <p className="truncate text-xs font-semibold uppercase tracking-normal text-zinc-500">
        {label}
      </p>
      <div className="mt-2 flex min-w-0 items-center gap-3">
        <span
          aria-hidden="true"
          className={cn(
            "flex size-8 shrink-0 items-center justify-center rounded-lg",
            iconClass
          )}
        >
          <Icon className="size-4" />
        </span>
        <div className="min-w-0">
          <p className="break-words text-lg font-semibold leading-tight tracking-normal text-zinc-950 tabular-nums">
            {value}
          </p>
          <p className="mt-1 truncate text-xs font-medium text-zinc-500">
            {helper}
          </p>
        </div>
      </div>
    </div>
  )
}

export function ContractsClient({
  initialOpportunityId,
}: {
  initialOpportunityId?: string
}) {
  const today = useMemo(() => new Date(), [])
  const { state, isHydrated, createContract, updateContract } = useContracts()
  const { state: opportunityState } = useOpportunities()
  const records = state.contracts
  const [filters, setFilters] = useState<ContractFilters>(() =>
    getDefaultContractFilters()
  )
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingRecord, setEditingRecord] = useState<ContractRecord | null>(null)
  const [successToast, setSuccessToast] = useState<string | null>(null)
  const [dismissedQueryId, setDismissedQueryId] = useState<string | null>(null)
  const toastTimeoutRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (toastTimeoutRef.current) {
        window.clearTimeout(toastTimeoutRef.current)
      }
    }
  }, [])

  const queryOpportunity = useMemo(() => {
    if (!initialOpportunityId) {
      return null
    }

    return (
      opportunityState.opportunities.find(
        (item) => item.id === initialOpportunityId
      ) ?? null
    )
  }, [initialOpportunityId, opportunityState.opportunities])
  // A `?opportunityId=` link opens the create dialog once. Closing the dialog
  // marks that query as handled, so it does not reopen.
  const isQueryDialogOpen =
    Boolean(initialOpportunityId) &&
    queryOpportunity !== null &&
    dismissedQueryId !== initialOpportunityId
  const isDialogOpen = dialogOpen || isQueryDialogOpen

  const filteredRecords = useMemo(() => {
    return [...filterContracts(records, filters, today)].sort((first, second) =>
      first.contract.endDate.localeCompare(second.contract.endDate)
    )
  }, [filters, records, today])

  const summary = useMemo(() => {
    const totals = records.map((record) => getContractTotals(record.milestones))

    return {
      active: records.filter((record) => record.contract.status === "active")
        .length,
      totalValueMinor: records.reduce(
        (sum, record) => sum + record.contract.valueMinor,
        0
      ),
      paidMinor: totals.reduce((sum, item) => sum + item.paidMinor, 0),
      outstandingMinor: totals.reduce(
        (sum, item) => sum + item.outstandingMinor,
        0
      ),
    }
  }, [records])

  function showSuccessToast(message: string) {
    if (toastTimeoutRef.current) {
      window.clearTimeout(toastTimeoutRef.current)
    }

    setSuccessToast(message)
    toastTimeoutRef.current = window.setTimeout(() => {
      setSuccessToast(null)
      toastTimeoutRef.current = null
    }, 4000)
  }

  function handleSave(record: ContractRecord) {
    if (editingRecord) {
      void updateContract(record.contract.id, record)
      showSuccessToast("Contract updated")
    } else {
      void createContract(record)
      showSuccessToast("Contract created")
    }

    setDialogOpen(false)
    setEditingRecord(null)
  }

  function openCreateDialog() {
    setDismissedQueryId(initialOpportunityId ?? null)
    setEditingRecord(null)
    setDialogOpen(true)
  }

  function openEditDialog(record: ContractRecord) {
    setDismissedQueryId(initialOpportunityId ?? null)
    setEditingRecord(record)
    setDialogOpen(true)
  }

  const hasFilters = hasActiveContractFilters(filters)

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <section className="flex min-w-0 flex-col gap-4 border-b border-zinc-200 pb-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0 max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-normal text-amber-700">
            Awarded work
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-normal text-zinc-950 sm:text-[1.9rem]">
            Contracts
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-600">
            Track awarded contracts, payment milestones and delivery deadlines.
          </p>
        </div>
        <Button
          className="w-full rounded-lg bg-slate-950 hover:bg-slate-800 sm:w-auto"
          onClick={openCreateDialog}
        >
          <PlusIcon aria-hidden="true" />
          Add Contract
        </Button>
      </section>

      <section
        aria-label="Contract summary"
        className="grid min-w-0 gap-3 sm:grid-cols-2 xl:grid-cols-4"
      >
        <ContractStatCard
          id="active-contracts"
          label="Active Contracts"
          value={`${summary.active}`}
          helper={`${records.length} contract${records.length === 1 ? "" : "s"} on record`}
          icon={FileSignatureIcon}
          tone="neutral"
        />
        <ContractStatCard
          id="contract-value"
          label="Contract Value"
          value={formatMoneyMinor(summary.totalValueMinor, "NGN")}
          helper="All recorded contracts"
          icon={CircleDollarSignIcon}
          tone="value"
        />
        <ContractStatCard
          id="paid-to-date"
          label="Paid To Date"
          value={formatMoneyMinor(summary.paidMinor, "NGN")}
          helper="Milestones marked paid"
          icon={WalletIcon}
          tone="paid"
        />
        <ContractStatCard
          id="outstanding"
          label="Outstanding"
          value={formatMoneyMinor(summary.outstandingMinor, "NGN")}
          helper="Pending and invoiced milestones"
          icon={CalendarClockIcon}
          tone="outstanding"
        />
      </section>

      <section
        aria-label="Contract filters"
        className="min-w-0 rounded-lg border border-zinc-200 bg-white p-3 shadow-xs"
      >
        <div className="grid min-w-0 gap-3 md:grid-cols-2 lg:grid-cols-[minmax(15rem,1.5fr)_minmax(10rem,1fr)_auto_auto] lg:items-end">
          <div className="min-w-0">
            <Label
              htmlFor="contract-search"
              className="mb-1.5 text-xs font-medium text-zinc-600"
            >
              Search
            </Label>
            <div className="relative min-w-0">
              <SearchIcon
                aria-hidden="true"
                className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-zinc-400"
              />
              <Input
                id="contract-search"
                type="search"
                value={filters.query}
                onChange={(event) =>
                  setFilters({ ...filters, query: event.target.value })
                }
                placeholder="Title, number or agency"
                className="h-9 bg-white pl-8"
              />
            </div>
          </div>

          <div className="min-w-0">
            <Label
              htmlFor="contract-status-filter"
              className="mb-1.5 text-xs font-medium text-zinc-600"
            >
              Status
            </Label>
            <Select
              id="contract-status-filter"
              value={filters.status}
              onChange={(event) =>
                setFilters({
                  ...filters,
                  status: event.target.value as ContractFilters["status"],
                })
              }
              className="h-9"
            >
              <option value="all">All statuses</option>
              {contractStatuses.map((status) => (
                <option key={status} value={status}>
                  {contractStatusLabels[status]}
                </option>
              ))}
            </Select>
          </div>

          <div className="min-w-0">
            <span className="mb-1.5 block text-xs font-medium text-zinc-600">
              End date
            </span>
            <label
              htmlFor="contract-ending-filter"
              className="flex h-9 min-w-0 cursor-pointer items-center gap-2 rounded-lg border border-zinc-200 bg-white px-3 text-sm text-zinc-700"
            >
              <input
                id="contract-ending-filter"
                type="checkbox"
                className="size-4 accent-slate-900"
                checked={filters.endingWithin60Days}
                onChange={(event) =>
                  setFilters({
                    ...filters,
                    endingWithin60Days: event.target.checked,
                  })
                }
              />
              <span className="truncate">Ending within 60 days</span>
            </label>
          </div>

          <Button
            type="button"
            variant="outline"
            className="h-9 w-full rounded-lg bg-white"
            onClick={() => setFilters(getDefaultContractFilters())}
            disabled={!hasFilters}
          >
            Clear filters
          </Button>
        </div>
      </section>

      {!isHydrated ? (
        <Card className="min-w-0 rounded-lg border border-zinc-200 bg-white shadow-xs ring-0">
          <CardHeader className="border-b border-zinc-200">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="mt-2 h-4 w-64 max-w-full" />
          </CardHeader>
          <CardContent className="space-y-3 pt-4">
            {Array.from({ length: 4 }, (_, index) => (
              <Skeleton key={index} className="h-10 w-full" />
            ))}
          </CardContent>
        </Card>
      ) : filteredRecords.length === 0 ? (
        <Card className="min-w-0 rounded-lg border border-zinc-200 bg-white shadow-xs ring-0">
          <CardContent className="flex flex-col items-center px-4 py-14 text-center">
            <span
              aria-hidden="true"
              className="flex size-10 items-center justify-center rounded-lg bg-zinc-100 text-zinc-500"
            >
              <SearchIcon className="size-5" />
            </span>
            <h2 className="mt-3 text-sm font-semibold text-zinc-950">
              No contracts match these filters
            </h2>
            <p className="mt-1 max-w-md text-sm leading-6 text-zinc-500">
              Clear or adjust the search, status or end-date filter. You can also
              add a contract from a submitted opportunity.
            </p>
            {hasFilters ? (
              <Button
                variant="outline"
                className="mt-4 rounded-lg bg-white"
                onClick={() => setFilters(getDefaultContractFilters())}
              >
                Clear filters
              </Button>
            ) : null}
          </CardContent>
        </Card>
      ) : (
        <>
          <Card className="hidden min-w-0 rounded-lg border border-zinc-200 bg-white shadow-xs ring-0 md:block">
            <CardHeader className="border-b border-zinc-200 px-4 py-4">
              <CardTitle className="text-base font-semibold tracking-normal text-zinc-950">
                Contract Records
              </CardTitle>
              <CardDescription className="mt-1 text-sm text-zinc-500">
                Showing {filteredRecords.length} of {records.length} contracts.
              </CardDescription>
            </CardHeader>
            <CardContent className="min-w-0 p-0">
              <Table
                className="min-w-[960px]"
                containerClassName="overflow-auto rounded-b-lg"
              >
                <TableCaption className="sr-only">
                  Awarded contracts with agency, value, end date, status and
                  payment totals.
                </TableCaption>
                <TableHeader className="sticky top-0 z-10">
                  <TableRow className="border-zinc-200 bg-zinc-50 hover:bg-zinc-50">
                    <TableHead className="px-4 text-xs font-semibold uppercase text-zinc-500">
                      Contract
                    </TableHead>
                    <TableHead className="text-xs font-semibold uppercase text-zinc-500">
                      Agency
                    </TableHead>
                    <TableHead className="text-right text-xs font-semibold uppercase text-zinc-500">
                      Value
                    </TableHead>
                    <TableHead className="text-xs font-semibold uppercase text-zinc-500">
                      End Date
                    </TableHead>
                    <TableHead className="text-xs font-semibold uppercase text-zinc-500">
                      Status
                    </TableHead>
                    <TableHead className="text-xs font-semibold uppercase text-zinc-500">
                      Paid / Outstanding
                    </TableHead>
                    <TableHead className="px-4 text-right text-xs font-semibold uppercase text-zinc-500">
                      <span className="sr-only">Actions</span>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredRecords.map(({ contract, milestones }) => {
                    const totals = getContractTotals(milestones)

                    return (
                      <TableRow key={contract.id} className="border-zinc-200">
                        <TableCell className="whitespace-normal px-4 py-2.5">
                          <Link
                            href={`/contracts/${contract.id}`}
                            className="min-w-0 font-medium leading-5 text-zinc-950 hover:underline"
                          >
                            {contract.title}
                          </Link>
                          <div className="mt-1 truncate text-xs text-zinc-500">
                            {contract.contractNumber}
                          </div>
                        </TableCell>
                        <TableCell className="max-w-[14rem] truncate text-sm text-zinc-700">
                          {contract.agency}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-right text-sm tabular-nums text-zinc-800">
                          {formatMoneyMinor(
                            contract.valueMinor,
                            contract.currency
                          )}
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          <div className="text-sm text-zinc-800">
                            {formatDate(contract.endDate)}
                          </div>
                          <div
                            className={cn(
                              "mt-0.5 text-xs font-medium",
                              getEndDateTone(contract, today)
                            )}
                          >
                            {getEndDateHelper(contract, today)}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant="outline"
                            className={cn(
                              "rounded-md font-medium",
                              contractStatusStyles[contract.status]
                            )}
                          >
                            {contractStatusLabels[contract.status]}
                          </Badge>
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          <div className="text-sm tabular-nums text-emerald-700">
                            {formatMoneyMinor(totals.paidMinor, contract.currency)}
                          </div>
                          <div className="mt-0.5 text-xs tabular-nums text-zinc-500">
                            {formatMoneyMinor(
                              totals.outstandingMinor,
                              contract.currency
                            )}{" "}
                            outstanding
                          </div>
                        </TableCell>
                        <TableCell className="px-4 py-2.5 text-right">
                          <Button
                            variant="outline"
                            size="sm"
                            className="rounded-lg bg-white"
                            onClick={() =>
                              openEditDialog({ contract, milestones })
                            }
                          >
                            Edit
                          </Button>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          <ul className="space-y-3 md:hidden">
            {filteredRecords.map(({ contract, milestones }) => {
              const totals = getContractTotals(milestones)

              return (
                <li
                  key={contract.id}
                  className="min-w-0 rounded-lg border border-zinc-200 bg-white p-4 shadow-xs"
                >
                  <div className="flex min-w-0 items-start justify-between gap-2">
                    <Link
                      href={`/contracts/${contract.id}`}
                      className="min-w-0 text-sm font-semibold leading-5 text-zinc-950 hover:underline"
                    >
                      {contract.title}
                    </Link>
                    <Badge
                      variant="outline"
                      className={cn(
                        "shrink-0 rounded-md font-medium",
                        contractStatusStyles[contract.status]
                      )}
                    >
                      {contractStatusLabels[contract.status]}
                    </Badge>
                  </div>
                  <p className="mt-1 truncate text-xs text-zinc-500">
                    {contract.contractNumber} · {contract.agency}
                  </p>
                  <dl className="mt-3 grid min-w-0 grid-cols-2 gap-3 text-xs">
                    <div className="min-w-0">
                      <dt className="font-semibold uppercase text-zinc-500">
                        Value
                      </dt>
                      <dd className="mt-0.5 break-words font-medium tabular-nums text-zinc-800">
                        {formatMoneyMinor(contract.valueMinor, contract.currency)}
                      </dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="font-semibold uppercase text-zinc-500">
                        End date
                      </dt>
                      <dd className="mt-0.5 font-medium text-zinc-800">
                        {formatDate(contract.endDate)}
                      </dd>
                      <dd
                        className={cn(
                          "text-[11px] font-medium",
                          getEndDateTone(contract, today)
                        )}
                      >
                        {getEndDateHelper(contract, today)}
                      </dd>
                    </div>
                    <div className="col-span-2 min-w-0">
                      <dt className="font-semibold uppercase text-zinc-500">
                        Paid / Outstanding
                      </dt>
                      <dd className="mt-0.5 break-words tabular-nums text-emerald-700">
                        {formatMoneyMinor(totals.paidMinor, contract.currency)} /{" "}
                        {formatMoneyMinor(
                          totals.outstandingMinor,
                          contract.currency
                        )}
                      </dd>
                    </div>
                  </dl>
                  <div className="mt-3 flex justify-end">
                    <Button
                      variant="outline"
                      size="sm"
                      className="rounded-lg bg-white"
                      onClick={() => openEditDialog({ contract, milestones })}
                    >
                      Edit
                    </Button>
                  </div>
                </li>
              )
            })}
          </ul>
        </>
      )}

      <ContractDialog
        open={isDialogOpen}
        onOpenChange={(open) => {
          setDialogOpen(open)

          if (!open) {
            setDismissedQueryId(initialOpportunityId ?? null)
            setEditingRecord(null)
          }
        }}
        record={editingRecord}
        initialOpportunity={
          editingRecord ? null : dialogOpen ? null : queryOpportunity
        }
        onSave={handleSave}
      />

      {successToast ? (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 right-4 z-50 flex max-w-[calc(100vw-2rem)] items-start gap-3 rounded-lg border border-emerald-200 bg-white px-4 py-3 text-sm text-zinc-800 shadow-lg ring-1 ring-zinc-950/5 sm:max-w-sm"
        >
          <CheckCircleIcon
            aria-hidden="true"
            className="mt-0.5 size-4 shrink-0 text-emerald-600"
          />
          <span className="font-medium">{successToast}</span>
        </div>
      ) : null}
    </div>
  )
}
