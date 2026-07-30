"use client"

import { SearchIcon, XIcon } from "lucide-react"

import type {
  ComplianceDocumentCategory,
  ComplianceDocumentStatus,
} from "@/lib/demo-compliance-store"
import {
  complianceDocumentCategories,
  complianceDocumentStatuses,
} from "@/lib/demo-compliance-store"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select } from "@/components/ui/select"

export const complianceExpiryPeriods = [
  "expired",
  "next-30",
  "next-90",
  "over-90",
  "no-expiry",
  "missing",
] as const

export type ComplianceExpiryPeriod =
  (typeof complianceExpiryPeriods)[number]

export type ComplianceFilters = {
  query: string
  status: ComplianceDocumentStatus | "all"
  category: ComplianceDocumentCategory | "all"
  expiryPeriod: ComplianceExpiryPeriod | "all"
}

const defaultFilters: ComplianceFilters = {
  query: "",
  status: "all",
  category: "all",
  expiryPeriod: "all",
}

const expiryPeriodLabels: Record<ComplianceExpiryPeriod, string> = {
  expired: "Expired",
  "next-30": "Due in 30 days",
  "next-90": "Due in 31-90 days",
  "over-90": "More than 90 days",
  "no-expiry": "No expiry date",
  missing: "Missing file",
}

export function getDefaultComplianceFilters() {
  return { ...defaultFilters }
}

export function hasActiveComplianceFilters(filters: ComplianceFilters) {
  return (
    filters.query.trim().length > 0 ||
    filters.status !== "all" ||
    filters.category !== "all" ||
    filters.expiryPeriod !== "all"
  )
}

export function ComplianceFilterToolbar({
  filters,
  onFiltersChange,
  onClearFilters,
}: {
  filters: ComplianceFilters
  onFiltersChange: (filters: ComplianceFilters) => void
  onClearFilters: () => void
}) {
  const hasFilters = hasActiveComplianceFilters(filters)

  return (
    <section
      aria-label="Compliance document filters"
      className="min-w-0 rounded-lg border border-zinc-200 bg-white p-3 shadow-xs"
    >
      <div className="grid min-w-0 gap-3 lg:grid-cols-[minmax(16rem,1.4fr)_repeat(3,minmax(10rem,1fr))_auto] lg:items-end">
        <div className="min-w-0">
          <Label
            htmlFor="compliance-search"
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
              id="compliance-search"
              type="search"
              value={filters.query}
              onChange={(event) =>
                onFiltersChange({ ...filters, query: event.target.value })
              }
              placeholder="Document name or type"
              className="h-9 bg-white pl-8"
            />
          </div>
        </div>

        <FilterSelect
          id="compliance-status-filter"
          label="Status"
          value={filters.status}
          onChange={(value) =>
            onFiltersChange({
              ...filters,
              status: value as ComplianceFilters["status"],
            })
          }
          options={complianceDocumentStatuses}
          allLabel="All statuses"
        />

        <FilterSelect
          id="compliance-category-filter"
          label="Category"
          value={filters.category}
          onChange={(value) =>
            onFiltersChange({
              ...filters,
              category: value as ComplianceFilters["category"],
            })
          }
          options={complianceDocumentCategories}
          allLabel="All categories"
        />

        <FilterSelect
          id="compliance-expiry-filter"
          label="Expiry"
          value={filters.expiryPeriod}
          onChange={(value) =>
            onFiltersChange({
              ...filters,
              expiryPeriod: value as ComplianceFilters["expiryPeriod"],
            })
          }
          options={complianceExpiryPeriods}
          allLabel="Any expiry"
          getLabel={(option) => expiryPeriodLabels[option]}
        />

        <Button
          type="button"
          variant="outline"
          className="h-9 w-full rounded-lg bg-white lg:w-auto"
          onClick={onClearFilters}
          disabled={!hasFilters}
        >
          <XIcon aria-hidden="true" />
          Clear filters
        </Button>
      </div>
    </section>
  )
}

function FilterSelect<TOption extends string>({
  id,
  label,
  value,
  options,
  allLabel,
  onChange,
  getLabel,
}: {
  id: string
  label: string
  value: TOption | "all"
  options: readonly TOption[]
  allLabel: string
  onChange: (value: TOption | "all") => void
  getLabel?: (option: TOption) => string
}) {
  return (
    <div className="min-w-0">
      <Label htmlFor={id} className="mb-1.5 text-xs font-medium text-zinc-600">
        {label}
      </Label>
      <Select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value as TOption | "all")}
        className="h-9"
      >
        <option value="all">{allLabel}</option>
        {options.map((option) => (
          <option key={option} value={option}>
            {getLabel ? getLabel(option) : option}
          </option>
        ))}
      </Select>
    </div>
  )
}
