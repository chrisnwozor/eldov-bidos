import { appConfig } from "@/lib/env"
import { createHttpComplianceDocumentRepository, createHttpOpportunityRepository } from "@/lib/data/http-repository"
import {
  createHttpContractRepository,
  createHttpSupplierRepository,
} from "@/lib/data/http-procurement-repository"
import { createLocalComplianceDocumentRepository } from "@/lib/data/local-compliance-repository"
import { createLocalOpportunityRepository } from "@/lib/data/local-opportunity-repository"
import {
  createLocalContractRepository,
  createLocalSupplierRepository,
} from "@/lib/data/local-procurement-repository"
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
      suppliers: createHttpSupplierRepository(),
      contracts: createHttpContractRepository(),
    }
  }

  return {
    opportunities: createLocalOpportunityRepository(),
    complianceDocuments: createLocalComplianceDocumentRepository(),
    suppliers: createLocalSupplierRepository(),
    contracts: createLocalContractRepository(),
  }
}

export const dataRepository = createActiveRepository()
