import { appConfig } from "@/lib/env"
import { createLocalComplianceDocumentRepository } from "@/lib/data/local-compliance-repository"
import { createLocalOpportunityRepository } from "@/lib/data/local-opportunity-repository"
import type { DataRepository } from "@/lib/data/repository"

/**
 * The active data-access implementation.
 *
 * This is the only place that chooses a persistence backend. To move from the
 * demo localStorage stores to HTTP APIs, implement `OpportunityRepository` and
 * `ComplianceDocumentRepository` over HTTP and return them from this file.
 */
function createActiveRepository(): DataRepository {
  if (appConfig.dataSource === "api") {
    throw new Error(
      "NEXT_PUBLIC_DATA_SOURCE=api is configured, but the HTTP repositories are not implemented yet. Set NEXT_PUBLIC_DATA_SOURCE=local for the demo prototype."
    )
  }

  return {
    opportunities: createLocalOpportunityRepository(),
    complianceDocuments: createLocalComplianceDocumentRepository(),
  }
}

export const dataRepository = createActiveRepository()
