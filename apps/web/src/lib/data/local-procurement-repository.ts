import { demoProcurementStore } from "@/lib/demo-procurement-store"
import type {
  ContractRepository,
  SupplierRepository,
} from "@/lib/data/repository"

/**
 * Demo implementations of the supplier and contract repositories. They
 * delegate to the localStorage procurement store, so the app works without a
 * database in the default local data source.
 */

export function createLocalSupplierRepository(): SupplierRepository {
  return {
    async initialize() {
      demoProcurementStore.initialize()
    },
    subscribe: demoProcurementStore.subscribe,
    getSnapshot: demoProcurementStore.getSnapshot,
    getServerSnapshot: demoProcurementStore.getServerSnapshot,
    getIsHydrated: demoProcurementStore.getIsHydrated,
    getIsHydratedServer: demoProcurementStore.getIsHydratedServer,

    async list() {
      return demoProcurementStore
        .getSnapshot()
        .suppliers.map((supplier) => ({ ...supplier }))
    },

    async get(id) {
      const supplier = demoProcurementStore
        .getSnapshot()
        .suppliers.find((item) => item.id === id)

      return supplier ? { ...supplier } : null
    },

    async create(input) {
      return demoProcurementStore.upsertSupplier(null, input)
    },

    async update(id, input) {
      return demoProcurementStore.upsertSupplier(id, input)
    },

    async deactivate(id) {
      demoProcurementStore.deactivateSupplier(id)
    },

    async listForOpportunity(opportunityId) {
      return demoProcurementStore
        .getSnapshot()
        .suppliers.filter((supplier) =>
          supplier.opportunityIds.includes(opportunityId)
        )
        .map((supplier) => ({ ...supplier }))
    },

    async linkToOpportunity(opportunityId, supplierId) {
      demoProcurementStore.linkSupplier(opportunityId, supplierId)
    },

    async unlinkFromOpportunity(opportunityId, supplierId) {
      demoProcurementStore.unlinkSupplier(opportunityId, supplierId)
    },
  }
}

export function createLocalContractRepository(): ContractRepository {
  return {
    async initialize() {
      demoProcurementStore.initialize()
    },
    subscribe: demoProcurementStore.subscribe,
    getSnapshot: demoProcurementStore.getSnapshot,
    getServerSnapshot: demoProcurementStore.getServerSnapshot,
    getIsHydrated: demoProcurementStore.getIsHydrated,
    getIsHydratedServer: demoProcurementStore.getIsHydratedServer,

    async list() {
      return demoProcurementStore
        .getSnapshot()
        .contracts.map((record) => ({
          contract: { ...record.contract },
          milestones: record.milestones.map((milestone) => ({ ...milestone })),
        }))
    },

    async get(id) {
      const record = demoProcurementStore
        .getSnapshot()
        .contracts.find((item) => item.contract.id === id)

      return record
        ? {
            contract: { ...record.contract },
            milestones: record.milestones.map((milestone) => ({
              ...milestone,
            })),
          }
        : null
    },

    async create(record) {
      return demoProcurementStore.upsertContract({
        contract: { ...record.contract },
        milestones: record.milestones.map((milestone) => ({ ...milestone })),
      })
    },

    async update(id, record) {
      const saved = demoProcurementStore.upsertContract({
        contract: { ...record.contract, id },
        milestones: record.milestones.map((milestone) => ({
          ...milestone,
          contractId: id,
        })),
      })

      return saved
    },
  }
}
