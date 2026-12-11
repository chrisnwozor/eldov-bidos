import { contractRecordSchema } from "@/lib/api/schemas"
import type { ContractRecord } from "@/lib/contracts"
import type { Supplier, SupplierInput } from "@/lib/suppliers"
import { supplierSchema } from "@/lib/api/schemas"

/**
 * Browser demo store for suppliers, supplier links and contracts.
 *
 * It mirrors the shape of the other demo stores: one localStorage key, a
 * validated read on hydration, subscribe/getSnapshot for React, and plain
 * mutation functions. The UI never imports this module; it uses the data
 * repository hooks.
 */

export const demoProcurementStoreKey =
  "eldov-bidos-demo-procurement-store-v1"

export type DemoProcurementState = {
  version: 1
  suppliers: Supplier[]
  contracts: ContractRecord[]
}

type StoreListener = () => void

const listeners = new Set<StoreListener>()
let currentState = createDefaultDemoProcurementState()
let hydrated = false
let initialized = false

function createSupplier(
  supplier: Omit<Supplier, "opportunityIds">
): Supplier {
  return { ...supplier, opportunityIds: [] }
}

export function createDefaultDemoProcurementState(): DemoProcurementState {
  const deltaShoreline = createSupplier({
    id: "supplier-delta-shoreline-engineering",
    name: "Delta Shoreline Engineering Ltd",
    category: "Construction",
    contactPerson: "Emeka Okafor",
    phone: "+234 803 555 0142",
    email: "emeka.okafor@deltashoreline.example",
    address: "18 Trans-Amadi Industrial Layout, Port Harcourt, Rivers",
    registrationNumber: "RC 1482933",
    status: "active",
    rating: 4,
    notes:
      "Marine and civil works partner. Current tax, PENCOM and NSITF evidence on file.",
  })
  deltaShoreline.opportunityIds = ["opp-lsw-bridge-access"]

  const medplus = createSupplier({
    id: "supplier-medplus-diagnostics",
    name: "MedPlus Diagnostics Nigeria",
    category: "Medical Equipment",
    contactPerson: "Dr. Hauwa Sadiq",
    phone: "+234 806 555 0198",
    email: "hauwa.sadiq@medplus.example",
    address: "Plot 44 Gwarinpa Estate, Abuja",
    registrationNumber: "RC 1720445",
    status: "active",
    rating: 5,
    notes: "Cold chain equipment supplier with manufacturer authorisations.",
  })
  medplus.opportunityIds = ["opp-fmh-cold-chain"]

  return {
    version: 1,
    suppliers: [
      deltaShoreline,
      medplus,
      createSupplier({
        id: "supplier-northgate-logistics",
        name: "Northgate Logistics Services",
        category: "Logistics",
        contactPerson: "Bala Musa",
        phone: "+234 809 555 0121",
        email: "bala.musa@northgate.example",
        address: "12 Ahmadu Bello Way, Kano",
        registrationNumber: "RC 1356712",
        status: "inactive",
        rating: 3,
        notes: "Paused after a late delivery on the NEMA relief contract.",
      }),
    ],
    contracts: [
      {
        contract: {
          id: "contract-fme-smart-classrooms-2026",
          opportunityId: "opp-fme-smart-classrooms",
          agency: "Federal Ministry of Education",
          contractNumber: "FME/EDTECH/2026/041-C",
          title: "Supply and Installation of Smart Classroom Kits",
          valueMinor: 161_500_000_000,
          currency: "NGN",
          startDate: "2026-08-01",
          endDate: "2027-03-31",
          status: "active",
          notes:
            "Awarded from the submitted smart classroom tender. Delivery in three phases across South East schools.",
        },
        milestones: [
          {
            id: "milestone-smart-classrooms-mobilisation",
            contractId: "contract-fme-smart-classrooms-2026",
            description: "Mobilisation and site readiness",
            dueDate: "2026-09-15",
            amountMinor: 64_600_000_000,
            status: "paid",
            paidDate: "2026-10-02",
          },
          {
            id: "milestone-smart-classrooms-installation",
            contractId: "contract-fme-smart-classrooms-2026",
            description: "Delivery and installation of classroom kits",
            dueDate: "2026-12-20",
            amountMinor: 64_600_000_000,
            status: "invoiced",
            paidDate: null,
          },
          {
            id: "milestone-smart-classrooms-handover",
            contractId: "contract-fme-smart-classrooms-2026",
            description: "Teacher onboarding and final handover",
            dueDate: "2027-03-15",
            amountMinor: 32_300_000_000,
            status: "pending",
            paidDate: null,
          },
        ],
      },
    ],
  }
}

function notifyListeners() {
  listeners.forEach((listener) => listener())
}

function persistState(state: DemoProcurementState) {
  if (typeof window === "undefined") {
    return
  }

  window.localStorage.setItem(demoProcurementStoreKey, JSON.stringify(state))
}

function setState(
  updater: (state: DemoProcurementState) => DemoProcurementState
) {
  currentState = normalizeState(updater(currentState))
  persistState(currentState)
  notifyListeners()
}

function normalizeState(state: DemoProcurementState): DemoProcurementState {
  const supplierIds = new Set<string>()
  const suppliers = state.suppliers
    .filter((supplier) => {
      if (supplierIds.has(supplier.id)) {
        return false
      }

      supplierIds.add(supplier.id)
      return true
    })
    .map((supplier) => ({
      ...supplier,
      opportunityIds: [
        ...new Set(
          supplier.opportunityIds.filter(
            (opportunityId) => typeof opportunityId === "string"
          )
        ),
      ],
    }))
  const contractIds = new Set<string>()
  const contracts = state.contracts
    .filter(({ contract }) => {
      if (contractIds.has(contract.id)) {
        return false
      }

      contractIds.add(contract.id)
      return true
    })
    .map(({ contract, milestones }) => ({
      contract: { ...contract },
      milestones: milestones.map((milestone) => ({ ...milestone })),
    }))

  return { version: 1, suppliers, contracts }
}

export function parseStoredProcurementState(
  value: string
): DemoProcurementState | null {
  try {
    const parsed: unknown = JSON.parse(value)

    if (typeof parsed !== "object" || parsed === null) {
      return null
    }

    const record = parsed as Record<string, unknown>
    const suppliers = supplierSchema.array().safeParse(record.suppliers)
    const contracts = contractRecordSchema.array().safeParse(record.contracts)

    if (!suppliers.success || !contracts.success) {
      return null
    }

    return normalizeState({
      version: 1,
      suppliers: suppliers.data,
      contracts: contracts.data,
    })
  } catch {
    return null
  }
}

function hydrateFromLocalStorage() {
  if (typeof window === "undefined") {
    return
  }

  const storedValue = window.localStorage.getItem(demoProcurementStoreKey)
  const storedState = storedValue
    ? parseStoredProcurementState(storedValue)
    : null

  currentState = storedState ?? createDefaultDemoProcurementState()
  hydrated = true
  persistState(currentState)
  notifyListeners()
}

function handleStorageEvent(event: StorageEvent) {
  if (event.key !== demoProcurementStoreKey || event.newValue === null) {
    return
  }

  const storedState = parseStoredProcurementState(event.newValue)

  if (!storedState) {
    return
  }

  currentState = storedState
  hydrated = true
  notifyListeners()
}

function initialize() {
  if (initialized || typeof window === "undefined") {
    return
  }

  initialized = true
  hydrateFromLocalStorage()
  window.addEventListener("storage", handleStorageEvent)
}

function getSnapshot() {
  return currentState
}

function getServerSnapshot() {
  return currentState
}

function subscribe(listener: StoreListener) {
  listeners.add(listener)

  return () => {
    listeners.delete(listener)
  }
}

function createSupplierId(name: string) {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40)

  return `supplier-${slug || "record"}-${Date.now().toString(36)}`
}

function upsertSupplier(supplierId: string | null, input: SupplierInput) {
  const id = supplierId ?? createSupplierId(input.name)
  const existing = currentState.suppliers.find((item) => item.id === id)
  const supplier: Supplier = {
    id,
    ...input,
    opportunityIds: existing?.opportunityIds ?? [],
  }

  setState((state) => ({
    ...state,
    suppliers: existing
      ? state.suppliers.map((item) => (item.id === id ? supplier : item))
      : [supplier, ...state.suppliers],
  }))

  return { ...supplier }
}

function deactivateSupplier(supplierId: string) {
  setState((state) => ({
    ...state,
    suppliers: state.suppliers.map((supplier) =>
      supplier.id === supplierId ? { ...supplier, status: "inactive" } : supplier
    ),
  }))
}

function setSupplierLink(
  opportunityId: string,
  supplierId: string,
  linked: boolean
) {
  setState((state) => ({
    ...state,
    suppliers: state.suppliers.map((supplier) => {
      if (supplier.id !== supplierId) {
        return supplier
      }

      const otherIds = supplier.opportunityIds.filter(
        (id) => id !== opportunityId
      )

      return {
        ...supplier,
        opportunityIds: linked ? [opportunityId, ...otherIds] : otherIds,
      }
    }),
  }))
}

function upsertContract(record: ContractRecord) {
  setState((state) => ({
    ...state,
    contracts: [
      record,
      ...state.contracts.filter(
        (item) => item.contract.id !== record.contract.id
      ),
    ],
  }))

  return record
}

export const demoProcurementStore = {
  initialize,
  subscribe,
  getSnapshot,
  getServerSnapshot,
  getIsHydrated: () => hydrated,
  getIsHydratedServer: () => false,
  upsertSupplier,
  deactivateSupplier,
  linkSupplier: (opportunityId: string, supplierId: string) =>
    setSupplierLink(opportunityId, supplierId, true),
  unlinkSupplier: (opportunityId: string, supplierId: string) =>
    setSupplierLink(opportunityId, supplierId, false),
  upsertContract,
}
