import { appConfig } from "@/lib/env"
import { createHttpComplianceDocumentRepository, createHttpOpportunityRepository } from "@/lib/data/http-repository"
import { createLocalComplianceDocumentRepository } from "@/lib/data/local-compliance-repository"
import { createLocalOpportunityRepository } from "@/lib/data/local-opportunity-repository"
import type { DataRepository } from "@/lib/data/repository"

/**
 * The active data-access implementation.
 *
 * This is the only place that chooses a persistence backend.
 * `NEXT_PUBLIC_DATA_SOURCE=local` (the default) uses the browser demo stores.
 * `NEXT_PUBLIC_DATA_SOURCE=api` uses the PostgreSQL-backed HTTP API.
 */
function createActiveRepository(): DataRepository {
  if (appConfig.dataSource === "api") {
    return {
      opportunities: createHttpOpportunityRepository(),
      complianceDocuments: createHttpComplianceDocumentRepository(),
    }
  }

  return {
    opportunities: createLocalOpportunityRepository(),
    complianceDocuments: createLocalComplianceDocumentRepository(),
  }
}

export const dataRepository = createActiveRepository()
