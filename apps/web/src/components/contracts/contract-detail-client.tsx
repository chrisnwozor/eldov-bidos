"use client"

import Link from "next/link"
import { useMemo, useRef, useState } from "react"
import {
  ArrowLeftIcon,
  CalendarClockIcon,
  CheckCircleIcon,
  CircleDollarSignIcon,
  FileSignatureIcon,
  Link2Icon,
  PencilIcon,
  PlusIcon,
  WalletIcon,
} from "lucide-react"

import type {
  Contract,
  ContractMilestone,
  ContractMilestoneStatus,
  ContractRecord,
} from "@/lib/data"
import {
  contractStatusLabels,
  formatMoneyMinor,
  getContractTotals,
  milestoneStatusLabels,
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
import { MilestoneDialog } from "@/components/contracts/milestone-dialog"

export const milestoneStatusStyles: Record<ContractMilestoneStatus, string> = {
  pending: "border-amber-200 bg-amber-50 text-amber-700",
  invoiced: "border-blue-200 bg-blue-50 text-blue-700",
  paid: "border-emerald-200 bg-emerald-50 text-emerald-700",
}

const contractStatusStyles = {
  active: "border-emerald-200 bg-emerald-50 text-emerald-700",
  completed: "border-slate-200 bg-slate-50 text-slate-700",
  terminated: "border-red-200 bg-red-50 text-red-700",
} as const

const dateFormatter = new Intl.DateTimeFormat("en-NG", {
  day: "2-digit",
  month: "short",
  year: "numeric",
})

function formatDate(value: string) {
  return dateFormatter.format(new Date(`${value}T00:00:00`))
}

function getDaysUntilDate(value: string, today: Date) {
  const target = new Date(`${value}T00:00:00`)

  if (Number.isNaN(target.getTime())) {
    return null
  }

  const startOfToday = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate()
  )

  return Math.ceil(
    (target.getTime() - startOfToday.getTime()) / (24 * 60 * 60 * 1000)
  )
}

function getMilestoneHelper(milestone: ContractMilestone, today: Date) {
  if (milestone.status === "paid") {
    return milestone.paidDate ? `Paid ${formatDate(milestone.paidDate)}` : "Paid"
  }

  const days = getDaysUntilDate(milestone.dueDate, today)

  if (days === null) {
    return ""
  }

  if (days < 0) {
    return `${Math.abs(days)} days overdue`
  }

  if (days === 0) {
    return "Due today"
  }

  return `Due in ${days} day${days === 1 ? "" : "s"}`
}

function getMilestoneTone(milestone: ContractMilestone, today: Date) {
  if (milestone.status === "paid") {
    return "text-emerald-700"
  }

  const days = getDaysUntilDate(milestone.dueDate, today)

  if (days === null) {
    return "text-zinc-500"
  }

  if (days < 0) {
    return "text-red-700"
  }

  if (days <= 7) {
    return "text-amber-700"
  }

  return "text-zinc-500"
}

function InfoItem({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <div className="min-w-0">
      <dt className="text-xs font-semibold uppercase text-zinc-500">{label}</dt>
      <dd className="mt-1 break-words text-sm font-medium text-zinc-800">
        {children}
      </dd>
    </div>
  )
}

function TotalsCard({
  label,
  value,
  helper,
  icon: Icon,
  tone,
}: {
  label: string
  value: string
  helper: string
  icon: typeof WalletIcon
  tone: "neutral" | "value" | "paid" | "outstanding"
}) {
  const tones = {
    neutral: {
      border: "border-l-slate-600",
      icon: "bg-slate-100 text-slate-700",
    },
    value: { border: "border-l-blue-600", icon: "bg-blue-50 text-blue-700" },
    paid: {
      border: "border-l-emerald-600",
      icon: "bg-emerald-50 text-emerald-700",
    },
    outstanding: {
      border: "border-l-amber-500",
      icon: "bg-amber-50 text-amber-700",
    },
  } as const
  const style = tones[tone]

  return (
    <div
      className={cn(
        "min-w-0 rounded-lg border border-l-2 border-zinc-200 bg-white p-4 shadow-xs",
        style.border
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
            style.icon
          )}
        >
          <Icon className="size-4" />
        </span>
        <div className="min-w-0">
          <p className="break-words text-lg font-semibold leading-tight tabular-nums text-zinc-950">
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

export function ContractDetailClient({ contractId }: { contractId: string }) {
  const today = useMemo(() => new Date(), [])
  const { state, isHydrated, updateContract } = useContracts()
  const { state: opportunityState } = useOpportunities()
  const record = state.contracts.find(
    (item) => item.contract.id === contractId
  )
  const [isEditOpen, setIsEditOpen] = useState(false)
  const [isMilestoneOpen, setIsMilestoneOpen] = useState(false)
  const [editingMilestone, setEditingMilestone] =
    useState<ContractMilestone | null>(null)
  const [successToast, setSuccessToast] = useState<string | null>(null)
  const toastTimeoutRef = useRef<number | null>(null)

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

  if (!isHydrated) {
    return (
      <div className="flex min-w-0 flex-col gap-4">
        <Skeleton className="h-24 w-full rounded-lg" />
        <Skeleton className="h-48 w-full rounded-lg" />
        <Skeleton className="h-64 w-full rounded-lg" />
      </div>
    )
  }

  if (!record) {
    return (
      <section className="rounded-lg border border-zinc-200 bg-white p-6 shadow-xs">
        <p className="text-xs font-semibold uppercase text-amber-700">
          Contract record
        </p>
        <h1 className="mt-1 text-xl font-semibold text-zinc-950">
          Contract not found
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-600">
          This contract is not in the active data source. It may not exist yet
          or the API may be unavailable.
        </p>
        <Button
          variant="outline"
          nativeButton={false}
          className="mt-4 rounded-lg bg-white"
          render={<Link href="/contracts" />}
        >
          <ArrowLeftIcon aria-hidden="true" />
          Return to Contracts
        </Button>
      </section>
    )
  }

  const { contract, milestones } = record
  const totals = getContractTotals(milestones)
  const sortedMilestones = [...milestones].sort((first, second) =>
    first.dueDate.localeCompare(second.dueDate)
  )
  const linkedOpportunity = contract.opportunityId
    ? opportunityState.opportunities.find(
        (opportunity) => opportunity.id === contract.opportunityId
      )
    : null

  function handleSaveContract(nextRecord: ContractRecord) {
    void updateContract(nextRecord.contract.id, nextRecord)
    showSuccessToast("Contract updated")
  }

  function handleSaveMilestone(milestone: ContractMilestone) {
    if (!record) {
      return
    }

    const nextMilestones = record.milestones.some(
      (item) => item.id === milestone.id
    )
      ? record.milestones.map((item) =>
          item.id === milestone.id ? milestone : item
        )
      : [...record.milestones, milestone]

    void updateContract(record.contract.id, {
      contract: record.contract,
      milestones: nextMilestones,
    })
    setEditingMilestone(null)
    showSuccessToast("Milestone saved")
  }

  function openMilestoneDialog(milestone: ContractMilestone | null) {
    setEditingMilestone(milestone)
    setIsMilestoneOpen(true)
  }

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <section className="flex min-w-0 flex-col gap-4 border-b border-zinc-200 pb-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0 max-w-3xl">
          <Button
            variant="ghost"
            className="mb-2 -ml-2 rounded-lg text-zinc-600"
            render={<Link href="/contracts" />}
          >
            <ArrowLeftIcon aria-hidden="true" />
            Contracts
          </Button>
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <h1 className="min-w-0 text-2xl font-semibold tracking-normal text-zinc-950 sm:text-[1.9rem]">
              {contract.title}
            </h1>
            <Badge
              variant="outline"
              className={cn(
                "rounded-md font-medium",
                contractStatusStyles[contract.status]
              )}
            >
              {contractStatusLabels[contract.status]}
            </Badge>
          </div>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-600">
            {contract.contractNumber} · {contract.agency}
          </p>
        </div>
        <Button
          className="w-full rounded-lg bg-slate-950 hover:bg-slate-800 sm:w-auto"
          onClick={() => setIsEditOpen(true)}
        >
          <PencilIcon aria-hidden="true" />
          Edit Contract
        </Button>
      </section>

      <Card className="min-w-0 rounded-lg border border-zinc-200 bg-white shadow-xs ring-0">
        <CardHeader className="border-b border-zinc-200">
          <CardTitle>Contract Record</CardTitle>
          <CardDescription>
            Award details, linked opportunity and delivery window.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-4">
          <dl className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            <InfoItem label="Contract number">{contract.contractNumber}</InfoItem>
            <InfoItem label="Agency">{contract.agency}</InfoItem>
            <InfoItem label="Value">
              {formatMoneyMinor(contract.valueMinor, contract.currency)}
            </InfoItem>
            <InfoItem label="Start date">{formatDate(contract.startDate)}</InfoItem>
            <InfoItem label="End date">{formatDate(contract.endDate)}</InfoItem>
            <InfoItem label="Linked opportunity">
              {contract.opportunityId ? (
                <Link
                  href={`/opportunities/${contract.opportunityId}`}
                  className="inline-flex min-w-0 items-center gap-1.5 text-slate-700 underline-offset-4 hover:underline"
                >
                  <Link2Icon aria-hidden="true" className="size-3.5 shrink-0" />
                  <span className="truncate">
                    {linkedOpportunity?.title ?? contract.opportunityId}
                  </span>
                </Link>
              ) : (
                "Not linked"
              )}
            </InfoItem>
            <div className="min-w-0 md:col-span-2 xl:col-span-3">
              <dt className="text-xs font-semibold uppercase text-zinc-500">
                Notes
              </dt>
              <dd className="mt-1 text-sm leading-6 text-zinc-700">
                {contract.notes.trim() || "No notes recorded."}
              </dd>
            </div>
          </dl>
        </CardContent>
      </Card>

      <section
        aria-label="Contract totals"
        className="grid min-w-0 gap-3 sm:grid-cols-2 xl:grid-cols-4"
      >
        <TotalsCard
          label="Contract Value"
          value={formatMoneyMinor(contract.valueMinor, contract.currency)}
          helper="Awarded value"
          icon={CircleDollarSignIcon}
          tone="value"
        />
        <TotalsCard
          label="Paid"
          value={formatMoneyMinor(totals.paidMinor, contract.currency)}
          helper={`${totals.paidCount} of ${totals.milestoneCount} milestones`}
          icon={WalletIcon}
          tone="paid"
        />
        <TotalsCard
          label="Outstanding"
          value={formatMoneyMinor(totals.outstandingMinor, contract.currency)}
          helper="Pending and invoiced"
          icon={CalendarClockIcon}
          tone="outstanding"
        />
        <TotalsCard
          label="Milestones"
          value={`${totals.milestoneCount}`}
          helper="Payment milestones"
          icon={FileSignatureIcon}
          tone="neutral"
        />
      </section>

      <Card className="min-w-0 rounded-lg border border-zinc-200 bg-white shadow-xs ring-0">
        <CardHeader className="flex flex-col gap-3 border-b border-zinc-200 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <CardTitle>Milestones And Payments</CardTitle>
            <CardDescription className="mt-1">
              {totals.milestoneCount === 0
                ? "No milestones recorded yet."
                : `${formatMoneyMinor(
                    totals.paidMinor,
                    contract.currency
                  )} paid of ${formatMoneyMinor(
                    totals.totalMinor,
                    contract.currency
                  )}.`}
            </CardDescription>
          </div>
          <Button
            variant="outline"
            className="w-full rounded-lg bg-white sm:w-auto"
            onClick={() => openMilestoneDialog(null)}
          >
            <PlusIcon aria-hidden="true" />
            Add Milestone
          </Button>
        </CardHeader>
        <CardContent className="min-w-0 p-0">
          {sortedMilestones.length === 0 ? (
            <div className="flex flex-col items-center px-4 py-12 text-center">
              <span
                aria-hidden="true"
                className="flex size-10 items-center justify-center rounded-lg bg-zinc-100 text-zinc-500"
              >
                <WalletIcon className="size-5" />
              </span>
              <h2 className="mt-3 text-sm font-semibold text-zinc-950">
                No milestones yet
              </h2>
              <p className="mt-1 max-w-md text-sm leading-6 text-zinc-500">
                Add a milestone to track a payment, its due date and whether it
                is pending, invoiced or paid.
              </p>
            </div>
          ) : (
            <>
              <div className="hidden md:block">
                <Table
                  className="min-w-[820px]"
                  containerClassName="overflow-auto rounded-b-lg"
                >
                  <TableCaption className="sr-only">
                    Contract milestones with due dates, amounts and payment
                    status.
                  </TableCaption>
                  <TableHeader>
                    <TableRow className="border-zinc-200 bg-zinc-50 hover:bg-zinc-50">
                      <TableHead className="px-4 text-xs font-semibold uppercase text-zinc-500">
                        Milestone
                      </TableHead>
                      <TableHead className="text-xs font-semibold uppercase text-zinc-500">
                        Due date
                      </TableHead>
                      <TableHead className="text-right text-xs font-semibold uppercase text-zinc-500">
                        Amount
                      </TableHead>
                      <TableHead className="text-xs font-semibold uppercase text-zinc-500">
                        Status
                      </TableHead>
                      <TableHead className="text-xs font-semibold uppercase text-zinc-500">
                        Paid date
                      </TableHead>
                      <TableHead className="px-4 text-right text-xs font-semibold uppercase text-zinc-500">
                        <span className="sr-only">Actions</span>
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {sortedMilestones.map((milestone) => (
                      <TableRow key={milestone.id} className="border-zinc-200">
                        <TableCell className="whitespace-normal px-4 py-2.5 text-sm font-medium text-zinc-800">
                          {milestone.description}
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          <div className="text-sm text-zinc-800">
                            {formatDate(milestone.dueDate)}
                          </div>
                          <div
                            className={cn(
                              "mt-0.5 text-xs font-medium",
                              getMilestoneTone(milestone, today)
                            )}
                          >
                            {getMilestoneHelper(milestone, today)}
                          </div>
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-right text-sm tabular-nums text-zinc-800">
                          {formatMoneyMinor(
                            milestone.amountMinor,
                            contract.currency
                          )}
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant="outline"
                            className={cn(
                              "rounded-md font-medium",
                              milestoneStatusStyles[milestone.status]
                            )}
                          >
                            {milestoneStatusLabels[milestone.status]}
                          </Badge>
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-sm tabular-nums text-zinc-600">
                          {milestone.paidDate
                            ? formatDate(milestone.paidDate)
                            : "—"}
                        </TableCell>
                        <TableCell className="px-4 py-2.5 text-right">
                          <Button
                            variant="outline"
                            size="sm"
                            className="rounded-lg bg-white"
                            onClick={() => openMilestoneDialog(milestone)}
                          >
                            Edit
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              <ul className="space-y-3 p-3 md:hidden">
                {sortedMilestones.map((milestone) => (
                  <li
                    key={milestone.id}
                    className="min-w-0 rounded-lg border border-zinc-200 bg-white p-3"
                  >
                    <div className="flex min-w-0 items-start justify-between gap-2">
                      <p className="min-w-0 text-sm font-semibold leading-5 text-zinc-950">
                        {milestone.description}
                      </p>
                      <Badge
                        variant="outline"
                        className={cn(
                          "shrink-0 rounded-md font-medium",
                          milestoneStatusStyles[milestone.status]
                        )}
                      >
                        {milestoneStatusLabels[milestone.status]}
                      </Badge>
                    </div>
                    <dl className="mt-2 grid grid-cols-2 gap-2 text-xs">
                      <div className="min-w-0">
                        <dt className="font-semibold uppercase text-zinc-500">
                          Amount
                        </dt>
                        <dd className="mt-0.5 break-words tabular-nums text-zinc-800">
                          {formatMoneyMinor(
                            milestone.amountMinor,
                            contract.currency
                          )}
                        </dd>
                      </div>
                      <div className="min-w-0">
                        <dt className="font-semibold uppercase text-zinc-500">
                          Due date
                        </dt>
                        <dd className="mt-0.5 text-zinc-800">
                          {formatDate(milestone.dueDate)}
                        </dd>
                        <dd
                          className={cn(
                            "text-[11px] font-medium",
                            getMilestoneTone(milestone, today)
                          )}
                        >
                          {getMilestoneHelper(milestone, today)}
                        </dd>
                      </div>
                      {milestone.paidDate ? (
                        <div className="col-span-2 min-w-0">
                          <dt className="font-semibold uppercase text-zinc-500">
                            Paid date
                          </dt>
                          <dd className="mt-0.5 text-zinc-800">
                            {formatDate(milestone.paidDate)}
                          </dd>
                        </div>
                      ) : null}
                    </dl>
                    <div className="mt-2 flex justify-end">
                      <Button
                        variant="outline"
                        size="sm"
                        className="rounded-lg bg-white"
                        onClick={() => openMilestoneDialog(milestone)}
                      >
                        Edit
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            </>
          )}
        </CardContent>
      </Card>

      <ContractDialog
        open={isEditOpen}
        onOpenChange={setIsEditOpen}
        record={record}
        initialOpportunity={null}
        onSave={handleSaveContract}
      />
      <MilestoneDialog
        open={isMilestoneOpen}
        onOpenChange={(open) => {
          setIsMilestoneOpen(open)

          if (!open) {
            setEditingMilestone(null)
          }
        }}
        contractId={contract.id}
        milestone={editingMilestone}
        onSave={handleSaveMilestone}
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

export type { Contract, ContractMilestone, ContractRecord }
