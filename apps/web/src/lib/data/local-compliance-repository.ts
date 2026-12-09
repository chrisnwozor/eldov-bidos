import { demoComplianceStore } from "@/lib/demo-compliance-store"
import type { ComplianceDocumentRepository } from "@/lib/data/repository"

/**
 * Demo implementation of the compliance document repository. It delegates to
 * the existing localStorage store that maps every known document type to one
 * record.
 */
export function createLocalComplianceDocumentRepository(): ComplianceDocumentRepository {
  return {
    async initialize() {
      demoComplianceStore.initialize()
    },
    subscribe: demoComplianceStore.subscribe,
    getSnapshot: demoComplianceStore.getSnapshot,
    getServerSnapshot: demoComplianceStore.getServerSnapshot,
    getIsHydrated: demoComplianceStore.getIsHydrated,
    getIsHydratedServer: demoComplianceStore.getIsHydratedServer,
    getStorageError: demoComplianceStore.getStorageError,
    getStorageErrorServer: demoComplianceStore.getStorageErrorServer,

    async list() {
      return demoComplianceStore
        .getSnapshot()
        .documents.map((document) => ({ ...document }))
    },

    async get(id) {
      const document = demoComplianceStore
        .getSnapshot()
        .documents.find((item) => item.id === id)

      return document ? { ...document } : null
    },

    async create(input) {
      const result = demoComplianceStore.saveComplianceDocument(input)

      return result.document
    },

    async update(id, input) {
      const result = demoComplianceStore.saveComplianceDocument({
        ...input,
        documentId: id,
      })

      return result.document
    },

    async delete(id) {
      demoComplianceStore.deleteComplianceDocument(id)
    },
  }
}
