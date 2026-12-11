"use client"

import { SearchIcon, XIcon } from "lucide-react"

import type {
  DeadlineStatus,
  OpportunityOwner,
  OpportunityStage,
  ProcurementCategory,
} from "@/lib/data"
import {
  deadlineStatuses,
  opportunityOwners,
  opportunityStages,
  procurementCategories,
} from "@/lib/data"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select } from "@/components/ui/select"

export type OpportunityView = "active" | "archived"

export type OpportunityFilters = {
  query: string
  view: OpportunityView
  stage: OpportunityStage | "all"
  category: ProcurementCategory | "all"
  owner: OpportunityOwner | "all"
  deadlineStatus: DeadlineStatus | "all"
}

const defaultFilters: OpportunityFilters = {
  query: "",
  view: "active",
  stage: "all",
  category: "all",
  owner: "all",
  deadlineStatus: "all",
}

export function getDefaultOpportunityFilters() {
  return { ...defaultFilters }
}

export function hasActiveOpportunityFilters(filters: OpportunityFilters) {
  return (
    filters.query.trim().length > 0 ||
    filters.view !== "active" ||
    filters.stage !== "all" ||
    filters.category !== "all" ||
    filters.owner !== "all" ||
    filters.deadlineStatus !== "all"
  )
}

export function OpportunityFilterToolbar({
  filters,
  onFiltersChange,
  onClearFilters,
}: {
  filters: OpportunityFilters
  onFiltersChange: (filters: OpportunityFilters) => void
  onClearFilters: () => void
}) {
  const hasFilters = hasActiveOpportunityFilters(filters)

  return (
    <section
      aria-label="Opportunity filters"
      className="min-w-0 rounded-lg border border-zinc-200 bg-white p-3 shadow-xs"
    >
      <div className="grid min-w-0 gap-3 lg:grid-cols-[minmax(16rem,1.35fr)_repeat(5,minmax(9.5rem,1fr))_auto] lg:items-end">
        <div className="min-w-0">
          <Label
            htmlFor="opportunity-search"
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
              id="opportunity-search"
              type="search"
              value={filters.query}
              onChange={(event) =>
                onFiltersChange({ ...filters, query: event.target.value })
              }
              placeholder="Title, reference or agency"
              className="h-9 bg-white pl-8"
            />
          </div>
        </div>

        <div className="min-w-0">
          <Label
            htmlFor="view-filter"
            className="mb-1.5 text-xs font-medium text-zinc-600"
          >
            View
          </Label>
          <Select
            id="view-filter"
            value={filters.view}
            onChange={(event) =>
              onFiltersChange({
                ...filters,
                view: event.target.value as OpportunityView,
              })
            }
            className="h-9"
          >
            <option value="active">Active</option>
            <option value="archived">Archived</option>
          </Select>
        </div>

        <FilterSelect
          id="stage-filter"
          label="Stage"
          value={filters.stage}
          onChange={(value) =>
            onFiltersChange({
              ...filters,
              stage: value as OpportunityFilters["stage"],
            })
          }
          options={opportunityStages}
          allLabel="All stages"
        />

        <FilterSelect
          id="category-filter"
          label="Category"
          value={filters.category}
          onChange={(value) =>
            onFiltersChange({
              ...filters,
              category: value as OpportunityFilters["category"],
            })
          }
          options={procurementCategories}
          allLabel="All categories"
        />

        <FilterSelect
          id="owner-filter"
          label="Owner"
          value={filters.owner}
          onChange={(value) =>
            onFiltersChange({
              ...filters,
              owner: value as OpportunityFilters["owner"],
            })
          }
          options={opportunityOwners}
          allLabel="All owners"
        />

        <FilterSelect
          id="deadline-filter"
          label="Deadline"
          value={filters.deadlineStatus}
          onChange={(value) =>
            onFiltersChange({
              ...filters,
              deadlineStatus: value as OpportunityFilters["deadlineStatus"],
            })
          }
          options={deadlineStatuses}
          allLabel="Any deadline"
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
}: {
  id: string
  label: string
  value: TOption | "all"
  options: readonly TOption[]
  allLabel: string
  onChange: (value: TOption | "all") => void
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
            {option}
          </option>
        ))}
      </Select>
    </div>
  )
}
