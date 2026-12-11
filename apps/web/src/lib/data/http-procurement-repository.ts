import {
  contractListResponseSchema,
  contractResponseSchema,
  supplierListResponseSchema,
  supplierResponseSchema,
  type ContractRecordPayload,
} from "@/lib/api/schemas"
import type { ContractRecord } from "@/lib/contracts"
import type {
  ContractRepository,
  SupplierRepository,
} from "@/lib/data/repository"
import type { Supplier, SupplierInput } from "@/lib/suppliers"
import { appConfig } from "@/lib/env"

/**
 * HTTP implementations of the supplier and contract repositories.
 *
 * They call the App Router API routes and keep one in-memory snapshot for
 * React. `active-repository.ts` selects them when `NEXT_PUBLIC_DATA_SOURCE=api`.
 */

function apiUrl(path: string): string {
  const baseUrl = appConfig.apiBaseUrl
    ? appConfig.apiBaseUrl.replace(/\/+$/, "")
    : ""

  return `${baseUrl}${path}`
}

async function fetchApi(path: string, init?: RequestInit): Promise<unknown> {
  const response = await fetch(apiUrl(path), {
    ...init,
    cache: "no-store",
    headers: {
      "content-type": "application/json",
    },
  })

  if (!response.ok) {
    throw new Error("The API request failed.")
  }

  if (response.status === 204) {
    return null
  }

  return response.json()
}

function createEmptySupplierState() {
  return { version: 1 as const, suppliers: [] as Supplier[] }
}

function createEmptyContractState() {
  return { version: 1 as const, contracts: [] as ContractRecord[] }
}

const EMPTY_SUPPLIER_STATE = createEmptySupplierState()
const EMPTY_CONTRACT_STATE = createEmptyContractState()

export function createHttpSupplierRepository(): SupplierRepository {
  let state = createEmptySupplierState()
  let hydrated = false
  let initialization: Promise<void> | null = null
  const listeners = new Set<() => void>()

  function notify() {
    listeners.forEach((listener) => listener())
  }

  async function initialize() {
    if (hydrated) {
      return
    }

    if (!initialization) {
      initialization = (async () => {
        try {
          const response = supplierListResponseSchema.parse(
            await fetchApi("/api/suppliers")
          )

          state = { version: 1, suppliers: response.suppliers }
        } catch {
          // Keep the empty snapshot. Screens show their empty state.
        } finally {
          hydrated = true
          initialization = null
          notify()
        }
      })()
    }

    await initialization
  }

  function commitSupplier(supplier: Supplier) {
    state = {
      version: 1,
      suppliers: [
        supplier,
        ...state.suppliers.filter((item) => item.id !== supplier.id),
      ],
    }
    notify()
  }

  return {
    async initialize() {
      await initialize()
    },
    subscribe(listener) {
      listeners.add(listener)

      return () => {
        listeners.delete(listener)
      }
    },
    getSnapshot() {
      return state
    },
    getServerSnapshot() {
      return EMPTY_SUPPLIER_STATE
    },
    getIsHydrated() {
      return hydrated
    },
    getIsHydratedServer() {
      return false
    },

    async list() {
      await initialize()

      return state.suppliers.map((supplier) => ({ ...supplier }))
    },

    async get(id) {
      await initialize()
      const supplier = state.suppliers.find((item) => item.id === id)

      return supplier ? { ...supplier } : null
    },

    async create(input: SupplierInput) {
      const response = supplierResponseSchema.parse(
        await fetchApi("/api/suppliers", {
          method: "POST",
          body: JSON.stringify(input),
        })
      )

      commitSupplier(response.supplier)

      return { ...response.supplier }
    },

    async update(id, input) {
      const response = supplierResponseSchema.parse(
        await fetchApi(`/api/suppliers/${encodeURIComponent(id)}`, {
          method: "PUT",
          body: JSON.stringify(input),
        })
      )

      commitSupplier(response.supplier)

      return { ...response.supplier }
    },

    async deactivate(id) {
      const supplier = state.suppliers.find((item) => item.id === id)

      await fetchApi(`/api/suppliers/${encodeURIComponent(id)}`, {
        method: "DELETE",
      })

      if (supplier) {
        commitSupplier({ ...supplier, status: "inactive" })
      }
    },

    async listForOpportunity(opportunityId) {
      await initialize()

      return state.suppliers
        .filter((supplier) => supplier.opportunityIds.includes(opportunityId))
        .map((supplier) => ({ ...supplier }))
    },

    async linkToOpportunity(opportunityId, supplierId) {
      const response = supplierResponseSchema.parse(
        await fetchApi(
          `/api/opportunities/${encodeURIComponent(opportunityId)}/suppliers`,
          {
            method: "POST",
            body: JSON.stringify({ supplierId }),
          }
        )
      )

      commitSupplier(response.supplier)
    },

    async unlinkFromOpportunity(opportunityId, supplierId) {
      const supplier = state.suppliers.find((item) => item.id === supplierId)

      await fetchApi(
        `/api/opportunities/${encodeURIComponent(
          opportunityId
        )}/suppliers/${encodeURIComponent(supplierId)}`,
        { method: "DELETE" }
      )

      if (supplier) {
        commitSupplier({
          ...supplier,
          opportunityIds: supplier.opportunityIds.filter(
            (id) => id !== opportunityId
          ),
        })
      }
    },
  }
}

export function createHttpContractRepository(): ContractRepository {
  let state = createEmptyContractState()
  let hydrated = false
  let initialization: Promise<void> | null = null
  const listeners = new Set<() => void>()

  function notify() {
    listeners.forEach((listener) => listener())
  }

  function commitContract(record: ContractRecordPayload) {
    state = {
      version: 1,
      contracts: [
        record,
        ...state.contracts.filter(
          (item) => item.contract.id !== record.contract.id
        ),
      ],
    }
    notify()
  }

  async function initialize() {
    if (hydrated) {
      return
    }

    if (!initialization) {
      initialization = (async () => {
        try {
          const response = contractListResponseSchema.parse(
            await fetchApi("/api/contracts")
          )

          state = { version: 1, contracts: response.contracts }
        } catch {
          // Keep the empty snapshot. Screens show their empty state.
        } finally {
          hydrated = true
          initialization = null
          notify()
        }
      })()
    }

    await initialization
  }

  return {
    async initialize() {
      await initialize()
    },
    subscribe(listener) {
      listeners.add(listener)

      return () => {
        listeners.delete(listener)
      }
    },
    getSnapshot() {
      return state
    },
    getServerSnapshot() {
      return EMPTY_CONTRACT_STATE
    },
    getIsHydrated() {
      return hydrated
    },
    getIsHydratedServer() {
      return false
    },

    async list() {
      await initialize()

      return state.contracts.map((record) => ({
        contract: { ...record.contract },
        milestones: record.milestones.map((milestone) => ({ ...milestone })),
      }))
    },

    async get(id) {
      await initialize()
      const record = state.contracts.find((item) => item.contract.id === id)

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
      const response = contractResponseSchema.parse(
        await fetchApi("/api/contracts", {
          method: "POST",
          body: JSON.stringify(record),
        })
      )

      commitContract(response.contract)

      return response.contract
    },

    async update(id, record) {
      const response = contractResponseSchema.parse(
        await fetchApi(`/api/contracts/${encodeURIComponent(id)}`, {
          method: "PUT",
          body: JSON.stringify({ ...record, contract: { ...record.contract, id } }),
        })
      )

      commitContract(response.contract)

      return response.contract
    },
  }
}
