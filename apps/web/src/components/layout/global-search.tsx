"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useMemo, useRef, useState } from "react"
import {
  BriefcaseBusinessIcon,
  FileTextIcon,
  SearchIcon,
} from "lucide-react"

import { useComplianceDocuments, useOpportunities } from "@/lib/data"
import { cn } from "@/lib/utils"
import {
  getSearchResults,
  searchWorkspace,
  type WorkspaceSearchResult,
} from "@/lib/workspace-search"
import { Input } from "@/components/ui/input"

const resultIcons = {
  opportunity: BriefcaseBusinessIcon,
  "compliance-document": FileTextIcon,
} as const

export function GlobalSearch() {
  const router = useRouter()
  const { state: opportunityState } = useOpportunities()
  const { state: complianceState } = useComplianceDocuments()
  const [query, setQuery] = useState("")
  const [isOpen, setIsOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)
  const containerRef = useRef<HTMLDivElement | null>(null)

  const groups = useMemo(
    () =>
      searchWorkspace({
        opportunities: opportunityState.opportunities,
        documents: complianceState.documents,
        query,
      }),
    [complianceState.documents, opportunityState.opportunities, query]
  )
  const results = useMemo(() => getSearchResults(groups), [groups])
  const hasQuery = query.trim().length > 0
  const activeResult = results[activeIndex] ?? null
  const listboxId = "global-search-results"

  useEffect(() => {
    function handlePointerDown(event: MouseEvent) {
      if (!containerRef.current) {
        return
      }

      if (
        event.target instanceof Node &&
        containerRef.current.contains(event.target)
      ) {
        return
      }

      setIsOpen(false)
    }

    document.addEventListener("mousedown", handlePointerDown)

    return () => document.removeEventListener("mousedown", handlePointerDown)
  }, [])

  function closeSearch() {
    setIsOpen(false)
    setQuery("")
    setActiveIndex(0)
  }

  function openResult(result: WorkspaceSearchResult) {
    closeSearch()
    router.push(result.href)
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      setIsOpen(false)
      return
    }

    if (!isOpen) {
      if (event.key === "ArrowDown") {
        setIsOpen(true)
      }

      return
    }

    if (event.key === "ArrowDown") {
      event.preventDefault()

      if (results.length > 0) {
        setActiveIndex((index) => (index + 1) % results.length)
      }

      return
    }

    if (event.key === "ArrowUp") {
      event.preventDefault()

      if (results.length > 0) {
        setActiveIndex(
          (index) => (index - 1 + results.length) % results.length
        )
      }

      return
    }

    if (event.key === "Enter" && activeResult) {
      event.preventDefault()
      openResult(activeResult)
    }
  }

  return (
    <div
      ref={containerRef}
      role="search"
      className="relative flex min-w-0 items-center md:max-w-md md:flex-1"
    >
      <label htmlFor="global-search" className="sr-only">
        Search opportunities and compliance documents
      </label>
      <SearchIcon
        aria-hidden="true"
        className="pointer-events-none absolute left-2.5 z-10 size-4 text-zinc-400"
      />
      <Input
        id="global-search"
        type="search"
        value={query}
        placeholder="Search tenders, agencies, documents"
        autoComplete="off"
        role="combobox"
        aria-expanded={isOpen}
        aria-controls={listboxId}
        aria-autocomplete="list"
        aria-activedescendant={
          isOpen && activeResult
            ? `global-search-option-${activeIndex}`
            : undefined
        }
        onChange={(event) => {
          setQuery(event.target.value)
          setActiveIndex(0)
          setIsOpen(true)
        }}
        onFocus={() => setIsOpen(true)}
        onKeyDown={handleKeyDown}
        className="h-9 min-w-0 rounded-lg border-zinc-200 bg-white pl-8 text-sm shadow-xs"
      />

      {isOpen ? (
        <div className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-lg border border-zinc-200 bg-white shadow-lg">
          {!hasQuery ? (
            <div className="px-3 py-3">
              <p className="text-sm font-medium text-zinc-900">
                Search the workspace
              </p>
              <p className="mt-1 text-xs leading-5 text-zinc-500">
                Find opportunities by title, reference or agency. Find
                compliance documents by name or type.
              </p>
            </div>
          ) : results.length === 0 ? (
            <div className="px-3 py-5 text-center">
              <p className="text-sm font-medium text-zinc-900">
                No matches for “{query.trim()}”
              </p>
              <p className="mt-1 text-xs leading-5 text-zinc-500">
                Try a tender title, reference, agency, document name or
                document type.
              </p>
            </div>
          ) : (
            <div
              id={listboxId}
              role="listbox"
              aria-label="Search results"
              className="max-h-[min(24rem,65vh)] overflow-y-auto p-1"
            >
              {groups.map((group) =>
                group.results.length === 0 ? null : (
                  <div
                    key={group.id}
                    role="group"
                    aria-label={group.label}
                    className="py-1"
                  >
                    <p
                      aria-hidden="true"
                      className="px-2 py-1 text-[11px] font-semibold uppercase tracking-normal text-zinc-500"
                    >
                      {group.label}
                    </p>
                    <ul role="presentation">
                      {group.results.map((result) => {
                        const index = results.findIndex(
                          (item) => item.id === result.id
                        )
                        const Icon = resultIcons[result.kind]
                        const isActive = index === activeIndex

                        return (
                          <li key={result.id} role="presentation">
                            <Link
                              href={result.href}
                              id={`global-search-option-${index}`}
                              role="option"
                              aria-selected={isActive}
                              onClick={closeSearch}
                              onMouseEnter={() => setActiveIndex(index)}
                              className={cn(
                                "flex min-w-0 items-start gap-2.5 rounded-md px-2 py-2 outline-none",
                                isActive
                                  ? "bg-zinc-100"
                                  : "hover:bg-zinc-50 focus-visible:bg-zinc-100"
                              )}
                            >
                              <Icon
                                aria-hidden="true"
                                className="mt-0.5 size-4 shrink-0 text-zinc-500"
                              />
                              <span className="min-w-0">
                                <span className="block truncate text-sm font-medium text-zinc-900">
                                  {result.title}
                                </span>
                                <span className="block truncate text-xs text-zinc-500">
                                  {result.subtitle}
                                </span>
                              </span>
                            </Link>
                          </li>
                        )
                      })}
                    </ul>
                  </div>
                )
              )}
            </div>
          )}

          <div className="border-t border-zinc-200 bg-zinc-50 px-3 py-2">
            <p className="text-[11px] text-zinc-500">
              {results.length > 0
                ? `${results.length} result${
                    results.length === 1 ? "" : "s"
                  } · Use arrow keys and Enter`
                : "Esc closes search"}
            </p>
          </div>
        </div>
      ) : null}
    </div>
  )
}
