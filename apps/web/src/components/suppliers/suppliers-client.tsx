"use client"

import Link from "next/link"
import { useEffect, useMemo, useRef, useState } from "react"
import {
  Building2Icon,
  CheckCircleIcon,
  Link2Icon,
  PencilIcon,
  PlusIcon,
  SearchIcon,
  StarIcon,
  UserRoundCheckIcon,
  UserRoundXIcon,
  XIcon,
} from "lucide-react"

import type { Supplier, SupplierFilters, SupplierInput } from "@/lib/data"
import {
  countActiveSuppliers,
  filterSuppliers,
  getAverageSupplierRating,
  getDefaultSupplierFilters,
  getSupplierRatingLabel,
  hasActiveSupplierFilters,
  supplierCategories,
  supplierStatuses,
  useSuppliers,
} from "@/lib/data"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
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
import { cn } from "@/lib/utils"
import { DeactivateSupplierDialog } from "@/components/suppliers/deactivate-supplier-dialog"
import { SupplierDialog } from "@/components/suppliers/supplier-dialog"

const statusStyles: Record<Supplier["status"], string> = {
  active: "border-emerald-200 bg-emerald-50 text-emerald-700",
  inactive: "border-zinc-200 bg-zinc-100 text-zinc-600",
}

const statusLabels: Record<Supplier["status"], string> = {
  active: "Active",
  inactive: "Inactive",
}

type SummaryCardData = {
  id: string
  label: string
  value: string | number
  helper: string
  icon: typeof Building2Icon
  tone: "neutral" | "valid" | "info" | "warning"
}

const summaryToneClasses: Record<
  SummaryCardData["tone"],
  { icon: string; marker: string; helper: string }
> = {
  neutral: {
    icon: "bg-slate-100 text-slate-700",
    marker: "bg-slate-700",
    helper: "text-slate-600",
  },
  valid: {
    icon: "bg-emerald-50 text-emerald-700",
    marker: "bg-emerald-600",
    helper: "text-emerald-700",
  },
  info: {
    icon: "bg-blue-50 text-blue-700",
    marker: "bg-blue-600",
    helper: "text-blue-700",
  },
  warning: {
    icon: "bg-amber-50 text-amber-700",
    marker: "bg-amber-500",
    helper: "text-amber-700",
  },
}

function getSummaryMetrics(suppliers: readonly Supplier[]): SummaryCardData[] {
  const linkedCount = suppliers.filter(
    (supplier) => supplier.opportunityIds.length > 0
  ).length
  const averageRating = getAverageSupplierRating(suppliers)

  return [
    {
      id: "total-suppliers",
      label: "Total Suppliers",
      value: suppliers.length,
      helper: "Vendors and partners",
      icon: Building2Icon,
      tone: "neutral",
    },
    {
      id: "active-suppliers",
      label: "Active Suppliers",
      value: countActiveSuppliers(suppliers),
      helper: "Available for linking",
      icon: UserRoundCheckIcon,
      tone: "valid",
    },
    {
      id: "linked-suppliers",
      label: "Linked Suppliers",
      value: linkedCount,
      helper: "Attached to opportunities",
      icon: Link2Icon,
      tone: "info",
    },
    {
      id: "average-rating",
      label: "Average Rating",
      value: averageRating === null ? "—" : averageRating.toFixed(1),
      helper:
        averageRating === null ? "No supplier rated yet" : "Across rated suppliers",
      icon: StarIcon,
      tone: "warning",
    },
  ]
}

function SuppliersSummaryCard({ metric }: { metric: SummaryCardData }) {
  const tone = summaryToneClasses[metric.tone]
  const Icon = metric.icon

  return (
    <div className="min-w-0 rounded-lg border border-zinc-200 bg-white p-4 shadow-xs">
      <div className="flex min-w-0 items-start justify-between gap-3">
        <p className="truncate text-xs font-semibold uppercase tracking-normal text-zinc-500">
          {metric.label}
        </p>
        <span
          aria-hidden="true"
          className={cn("mt-1 size-2 shrink-0 rounded-full", tone.marker)}
        />
      </div>
      <div className="mt-2 flex min-w-0 items-center gap-3">
        <span
          aria-hidden="true"
          className={cn(
            "flex size-8 shrink-0 items-center justify-center rounded-lg",
            tone.icon
          )}
        >
          <Icon className="size-4" />
        </span>
        <div className="min-w-0">
          <div className="text-[1.6rem] font-semibold leading-none tracking-normal text-zinc-950">
            {metric.value}
          </div>
          <p className={cn("mt-1 truncate text-xs font-medium", tone.helper)}>
            {metric.helper}
          </p>
        </div>
      </div>
    </div>
  )
}

function SupplierStatusBadge({ status }: { status: Supplier["status"] }) {
  return (
    <Badge
      variant="outline"
      className={cn("rounded-md font-medium", statusStyles[status])}
    >
      {statusLabels[status]}
    </Badge>
  )
}

function SupplierRating({ rating }: { rating: number | null }) {
  return (
    <span className="inline-flex min-w-0 items-center gap-1 text-sm text-zinc-700">
      <StarIcon
        aria-hidden="true"
        className={cn(
          "size-3.5 shrink-0",
          rating === null ? "text-zinc-300" : "text-amber-500"
        )}
      />
      <span className="truncate">{getSupplierRatingLabel(rating)}</span>
    </span>
  )
}

export function SuppliersClient() {
  const toastTimeoutRef = useRef<number | null>(null)
  const {
    state,
    isHydrated,
    createSupplier,
    updateSupplier,
    deactivateSupplier,
  } = useSuppliers()
  const suppliers = state.suppliers
  const [filters, setFilters] = useState<SupplierFilters>(() =>
    getDefaultSupplierFilters()
  )
  const [isLoading, setIsLoading] = useState(true)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null)
  const [supplierToDeactivate, setSupplierToDeactivate] =
    useState<Supplier | null>(null)
  const [successToast, setSuccessToast] = useState<string | null>(null)

  useEffect(() => {
    const timeoutId = window.setTimeout(() => setIsLoading(false), 350)

    return () => window.clearTimeout(timeoutId)
  }, [])

  useEffect(() => {
    return () => {
      if (toastTimeoutRef.current) {
        window.clearTimeout(toastTimeoutRef.current)
      }
    }
  }, [])

  const summaryMetrics = useMemo(() => getSummaryMetrics(suppliers), [suppliers])

  const filteredSuppliers = useMemo(
    () => filterSuppliers(suppliers, filters),
    [filters, suppliers]
  )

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

  function openAddDialog() {
    setEditingSupplier(null)
    setIsDialogOpen(true)
  }

  function openEditDialog(supplier: Supplier) {
    setEditingSupplier(supplier)
    setIsDialogOpen(true)
  }

  function handleSaveSupplier(values: SupplierInput) {
    if (editingSupplier) {
      void updateSupplier(editingSupplier.id, values)
      showSuccessToast(`${values.name} updated`)
    } else {
      void createSupplier(values)
      showSuccessToast(`${values.name} added`)
    }

    setEditingSupplier(null)
  }

  async function handleDeactivateSupplier(supplier: Supplier) {
    await deactivateSupplier(supplier.id)
    setSupplierToDeactivate(null)
    showSuccessToast(`${supplier.name} deactivated`)
  }

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <section className="flex min-w-0 flex-col gap-4 border-b border-zinc-200 pb-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0 max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-normal text-amber-700">
            Supplier register
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-normal text-zinc-950 sm:text-[1.9rem]">
            Suppliers
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-600">
            Keep vendor details, eligibility evidence contacts and opportunity
            links in one register
          </p>
        </div>
        <div className="flex w-full min-w-0 flex-col gap-2 sm:w-auto sm:flex-row">
          <Button
            className="w-full rounded-lg bg-slate-950 hover:bg-slate-800 sm:w-auto"
            onClick={openAddDialog}
          >
            <PlusIcon aria-hidden="true" />
            Add Supplier
          </Button>
        </div>
      </section>

      <section
        aria-label="Supplier summary"
        className="grid min-w-0 gap-3 sm:grid-cols-2 xl:grid-cols-4"
      >
        {summaryMetrics.map((metric) => (
          <SuppliersSummaryCard key={metric.id} metric={metric} />
        ))}
      </section>

      <section
        aria-label="Supplier filters"
        className="min-w-0 rounded-lg border border-zinc-200 bg-white p-3 shadow-xs"
      >
        <div className="grid min-w-0 gap-3 lg:grid-cols-[minmax(16rem,1.5fr)_repeat(2,minmax(10rem,1fr))_auto] lg:items-end">
          <div className="min-w-0">
            <Label
              htmlFor="supplier-search"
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
                id="supplier-search"
                type="search"
                value={filters.query}
                onChange={(event) =>
                  setFilters({ ...filters, query: event.target.value })
                }
                placeholder="Name, contact, email or registration"
                className="h-9 bg-white pl-8"
              />
            </div>
          </div>

          <div className="min-w-0">
            <Label
              htmlFor="supplier-category-filter"
              className="mb-1.5 text-xs font-medium text-zinc-600"
            >
              Category
            </Label>
            <Select
              id="supplier-category-filter"
              value={filters.category}
              onChange={(event) =>
                setFilters({
                  ...filters,
                  category: event.target.value as SupplierFilters["category"],
                })
              }
              className="h-9"
            >
              <option value="all">All categories</option>
              {supplierCategories.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </Select>
          </div>

          <div className="min-w-0">
            <Label
              htmlFor="supplier-status-filter"
              className="mb-1.5 text-xs font-medium text-zinc-600"
            >
              Status
            </Label>
            <Select
              id="supplier-status-filter"
              value={filters.status}
              onChange={(event) =>
                setFilters({
                  ...filters,
                  status: event.target.value as SupplierFilters["status"],
                })
              }
              className="h-9"
            >
              <option value="all">All statuses</option>
              {supplierStatuses.map((status) => (
                <option key={status} value={status}>
                  {statusLabels[status]}
                </option>
              ))}
            </Select>
          </div>

          <Button
            type="button"
            variant="outline"
            className="h-9 w-full rounded-lg bg-white lg:w-auto"
            onClick={() => setFilters(getDefaultSupplierFilters())}
            disabled={!hasActiveSupplierFilters(filters)}
          >
            <XIcon aria-hidden="true" />
            Clear filters
          </Button>
        </div>
      </section>

      {!isHydrated || isLoading ? (
        <div className="min-w-0 rounded-lg border border-zinc-200 bg-white p-4 shadow-xs">
          <Skeleton className="h-5 w-40" />
          <Skeleton className="mt-2 h-4 w-64 max-w-full" />
          <div className="mt-4 flex flex-col gap-2">
            {Array.from({ length: 5 }, (_, index) => (
              <Skeleton key={index} className="h-12 w-full" />
            ))}
          </div>
        </div>
      ) : suppliers.length === 0 ? (
        <div className="min-w-0 rounded-lg border border-zinc-200 bg-white px-4 py-12 text-center shadow-xs">
          <Building2Icon
            aria-hidden="true"
            className="mx-auto size-8 text-zinc-300"
          />
          <h2 className="mt-3 text-sm font-semibold text-zinc-950">
            No suppliers yet
          </h2>
          <p className="mx-auto mt-1 max-w-md text-sm leading-6 text-zinc-500">
            Add your first vendor or partner, then link it to an opportunity
            from the opportunity record page.
          </p>
          <Button
            className="mt-4 rounded-lg bg-slate-950 hover:bg-slate-800"
            onClick={openAddDialog}
          >
            <PlusIcon aria-hidden="true" />
            Add Supplier
          </Button>
        </div>
      ) : filteredSuppliers.length === 0 ? (
        <div className="min-w-0 rounded-lg border border-zinc-200 bg-white px-4 py-12 text-center shadow-xs">
          <SearchIcon
            aria-hidden="true"
            className="mx-auto size-8 text-zinc-300"
          />
          <h2 className="mt-3 text-sm font-semibold text-zinc-950">
            No suppliers match these filters
          </h2>
          <p className="mx-auto mt-1 max-w-md text-sm leading-6 text-zinc-500">
            Clear or adjust the search, category or status filter to review the
            supplier register.
          </p>
        </div>
      ) : (
        <>
          <div className="hidden min-w-0 rounded-lg border border-zinc-200 bg-white shadow-xs md:block">
            <div className="border-b border-zinc-200 px-4 py-4">
              <h2 className="text-base font-semibold tracking-normal text-zinc-950">
                Supplier Register
              </h2>
              <p className="mt-1 text-sm text-zinc-500">
                Showing {filteredSuppliers.length} of {suppliers.length} supplier
                records.
              </p>
            </div>
            <Table className="min-w-[900px]">
              <TableCaption className="sr-only">
                Suppliers with categories, contacts, registration numbers,
                status, ratings and linked opportunity counts.
              </TableCaption>
              <TableHeader>
                <TableRow className="border-zinc-200 bg-zinc-50 hover:bg-zinc-50">
                  <TableHead className="px-4 text-xs font-semibold uppercase text-zinc-500">
                    Supplier
                  </TableHead>
                  <TableHead className="text-xs font-semibold uppercase text-zinc-500">
                    Category
                  </TableHead>
                  <TableHead className="text-xs font-semibold uppercase text-zinc-500">
                    Contact
                  </TableHead>
                  <TableHead className="text-xs font-semibold uppercase text-zinc-500">
                    Status
                  </TableHead>
                  <TableHead className="text-xs font-semibold uppercase text-zinc-500">
                    Rating
                  </TableHead>
                  <TableHead className="text-xs font-semibold uppercase text-zinc-500">
                    Opportunities
                  </TableHead>
                  <TableHead className="px-4 text-right text-xs font-semibold uppercase text-zinc-500">
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredSuppliers.map((supplier) => (
                  <TableRow key={supplier.id} className="border-zinc-200">
                    <TableCell className="px-4 py-3 whitespace-normal">
                      <Link
                        href={`/suppliers/${supplier.id}`}
                        className="block min-w-0 rounded-sm font-medium text-zinc-950 hover:text-amber-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500"
                      >
                        <span className="block truncate">{supplier.name}</span>
                        <span className="mt-0.5 block text-xs text-zinc-500">
                          {supplier.registrationNumber || "No registration number"}
                        </span>
                      </Link>
                    </TableCell>
                    <TableCell className="py-3 text-sm text-zinc-700">
                      {supplier.category}
                    </TableCell>
                    <TableCell className="py-3 whitespace-normal">
                      <div className="min-w-0 text-sm text-zinc-700">
                        <p className="truncate">
                          {supplier.contactPerson || "No contact person"}
                        </p>
                        <p className="mt-0.5 truncate text-xs text-zinc-500">
                          {supplier.phone || supplier.email || "No phone or email"}
                        </p>
                      </div>
                    </TableCell>
                    <TableCell className="py-3">
                      <SupplierStatusBadge status={supplier.status} />
                    </TableCell>
                    <TableCell className="py-3">
                      <SupplierRating rating={supplier.rating} />
                    </TableCell>
                    <TableCell className="py-3 text-sm tabular-nums text-zinc-700">
                      {supplier.opportunityIds.length}
                    </TableCell>
                    <TableCell className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          className="rounded-md"
                          aria-label={`Edit ${supplier.name}`}
                          onClick={() => openEditDialog(supplier)}
                        >
                          <PencilIcon aria-hidden="true" />
                        </Button>
                        {supplier.status === "active" ? (
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            className="rounded-md text-red-700 hover:text-red-800"
                            aria-label={`Deactivate ${supplier.name}`}
                            onClick={() => setSupplierToDeactivate(supplier)}
                          >
                            <UserRoundXIcon aria-hidden="true" />
                          </Button>
                        ) : null}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <ul className="flex min-w-0 flex-col gap-3 md:hidden">
            {filteredSuppliers.map((supplier) => (
              <li
                key={supplier.id}
                className="min-w-0 rounded-lg border border-zinc-200 bg-white p-4 shadow-xs"
              >
                <div className="flex min-w-0 items-start justify-between gap-2">
                  <Link
                    href={`/suppliers/${supplier.id}`}
                    className="min-w-0 text-sm font-semibold text-zinc-950 hover:text-amber-800"
                  >
                    {supplier.name}
                  </Link>
                  <SupplierStatusBadge status={supplier.status} />
                </div>
                <dl className="mt-3 grid min-w-0 grid-cols-2 gap-2 text-xs">
                  <div className="min-w-0">
                    <dt className="font-medium uppercase text-zinc-500">
                      Category
                    </dt>
                    <dd className="mt-0.5 truncate text-zinc-800">
                      {supplier.category}
                    </dd>
                  </div>
                  <div className="min-w-0">
                    <dt className="font-medium uppercase text-zinc-500">
                      Rating
                    </dt>
                    <dd className="mt-0.5">
                      <SupplierRating rating={supplier.rating} />
                    </dd>
                  </div>
                  <div className="min-w-0">
                    <dt className="font-medium uppercase text-zinc-500">
                      Contact
                    </dt>
                    <dd className="mt-0.5 truncate text-zinc-800">
                      {supplier.contactPerson || "Not set"}
                    </dd>
                  </div>
                  <div className="min-w-0">
                    <dt className="font-medium uppercase text-zinc-500">
                      Opportunities
                    </dt>
                    <dd className="mt-0.5 text-zinc-800">
                      {supplier.opportunityIds.length}
                    </dd>
                  </div>
                  <div className="col-span-2 min-w-0">
                    <dt className="font-medium uppercase text-zinc-500">
                      Registration
                    </dt>
                    <dd className="mt-0.5 truncate text-zinc-800">
                      {supplier.registrationNumber || "Not set"}
                    </dd>
                  </div>
                </dl>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="rounded-lg bg-white"
                    onClick={() => openEditDialog(supplier)}
                  >
                    <PencilIcon aria-hidden="true" />
                    Edit
                  </Button>
                  {supplier.status === "active" ? (
                    <Button
                      variant="outline"
                      size="sm"
                      className="rounded-lg bg-white text-red-700 hover:text-red-800"
                      onClick={() => setSupplierToDeactivate(supplier)}
                    >
                      <UserRoundXIcon aria-hidden="true" />
                      Deactivate
                    </Button>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>

          {hasActiveSupplierFilters(filters) ? (
            <p className="text-xs text-zinc-500">
              Filters apply immediately to the supplier register.
            </p>
          ) : null}
        </>
      )}

      <SupplierDialog
        open={isDialogOpen}
        onOpenChange={(open) => {
          setIsDialogOpen(open)

          if (!open) {
            setEditingSupplier(null)
          }
        }}
        supplier={editingSupplier}
        onSave={handleSaveSupplier}
      />

      <DeactivateSupplierDialog
        supplier={supplierToDeactivate}
        onOpenChange={(open) => {
          if (!open) {
            setSupplierToDeactivate(null)
          }
        }}
        onConfirm={handleDeactivateSupplier}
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
