import type {
  ComplianceDocumentRecord,
  Opportunity,
} from "@/lib/data/domain"

/**
 * Pure search rules for the header search bar.
 *
 * Opportunities match on title, reference or agency. Compliance documents
 * match on document name or document type. The function returns ranked,
 * limited result groups so the UI can render a command menu without extra
 * logic.
 */

export const searchResultLimit = 6

export type SearchResultKind = "opportunity" | "compliance-document"

export type WorkspaceSearchResult = {
  id: string
  kind: SearchResultKind
  title: string
  subtitle: string
  href: string
}

export type WorkspaceSearchGroup = {
  id: SearchResultKind
  label: string
  results: WorkspaceSearchResult[]
  totalCount: number
}

function normalize(value: string) {
  return value.trim().toLowerCase()
}

/**
 * Rank a record: 0 when a value equals the query, 1 when a value starts with
 * it, 2 when a value contains it, and null when nothing matches.
 */
function getMatchRank(values: readonly string[], query: string) {
  let rank: number | null = null

  for (const value of values) {
    const normalized = normalize(value)

    if (normalized.length === 0) {
      continue
    }

    if (normalized === query) {
      return 0
    }

    if (normalized.startsWith(query)) {
      rank = rank === null ? 1 : Math.min(rank, 1)
      continue
    }

    if (normalized.includes(query)) {
      rank = rank === null ? 2 : Math.min(rank, 2)
    }
  }

  return rank
}

function limitGroup(
  id: SearchResultKind,
  label: string,
  rankedResults: readonly { rank: number; result: WorkspaceSearchResult }[],
  limit: number
): WorkspaceSearchGroup {
  const sorted = [...rankedResults].sort((first, second) => {
    if (first.rank !== second.rank) {
      return first.rank - second.rank
    }

    return first.result.title.localeCompare(second.result.title)
  })

  return {
    id,
    label,
    results: sorted.slice(0, limit).map((entry) => entry.result),
    totalCount: sorted.length,
  }
}

export function searchWorkspace({
  opportunities,
  documents,
  query,
  limit = searchResultLimit,
}: {
  opportunities: readonly Opportunity[]
  documents: readonly ComplianceDocumentRecord[]
  query: string
  limit?: number
}): WorkspaceSearchGroup[] {
  const normalizedQuery = normalize(query)
  const safeLimit = Math.max(1, Math.floor(limit))

  if (normalizedQuery.length === 0) {
    return [
      {
        id: "opportunity",
        label: "Opportunities",
        results: [],
        totalCount: 0,
      },
      {
        id: "compliance-document",
        label: "Compliance documents",
        results: [],
        totalCount: 0,
      },
    ]
  }

  const opportunityResults = opportunities.flatMap((opportunity) => {
    const rank = getMatchRank(
      [opportunity.title, opportunity.reference, opportunity.agency],
      normalizedQuery
    )

    if (rank === null) {
      return []
    }

    return [
      {
        rank,
        result: {
          id: `opportunity-${opportunity.id}`,
          kind: "opportunity" as const,
          title: opportunity.title,
          subtitle: `${opportunity.reference} · ${opportunity.agency}`,
          href: `/opportunities/${opportunity.id}`,
        },
      },
    ]
  })

  const documentResults = documents.flatMap((document) => {
    const rank = getMatchRank(
      [document.documentName, document.documentType],
      normalizedQuery
    )

    if (rank === null) {
      return []
    }

    return [
      {
        rank,
        result: {
          id: `compliance-document-${document.id}`,
          kind: "compliance-document" as const,
          title: document.documentName,
          subtitle: `${document.documentType} · ${document.issuingAuthority}`,
          href: "/compliance",
        },
      },
    ]
  })

  return [
    limitGroup("opportunity", "Opportunities", opportunityResults, safeLimit),
    limitGroup(
      "compliance-document",
      "Compliance documents",
      documentResults,
      safeLimit
    ),
  ]
}

export function getSearchResults(groups: readonly WorkspaceSearchGroup[]) {
  return groups.flatMap((group) => group.results)
}
