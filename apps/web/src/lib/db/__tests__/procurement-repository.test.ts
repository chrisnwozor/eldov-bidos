// @vitest-environment node

import { afterEach, beforeEach, describe, expect, it } from "vitest"

import type { ContractRecord } from "@/lib/contracts"
import type { SupplierInput } from "@/lib/suppliers"
import {
  archiveOpportunityRecord,
  createContractRecord,
  createOpportunityRecord,
  createSupplierRecord,
  deactivateSupplierRecord,
  getContractRecord,
  getSupplier,
  linkSupplierToOpportunity,
  listArchivedOpportunityRecords,
  listContractRecords,
  listOpportunitySupplierIds,
  listSuppliers,
  replaceContractRecord,
  restoreOpportunityRecord,
  unlinkSupplierFromOpportunity,
  updateSupplierRecord,
} from "@/lib/db/repository"
import { createOpportunityFixture } from "@/test/fixtures"
import { createTestDatabase, type TestDatabase } from "@/test/database"

let context: TestDatabase

beforeEach(async () => {
  context = await createTestDatabase()
})

afterEach(async () => {
  await context.client.close()
})

function createSupplierInput(
  overrides: Partial<SupplierInput> = {}
): SupplierInput {
  return {
    name: "Delta Shoreline Engineering",
    category: "Construction",
    contactPerson: "Emeka Okafor",
    phone: "+234 803 555 0142",
    email: "emeka@example.com",
    address: "Port Harcourt",
    registrationNumber: "RC 1482933",
    status: "active",
    rating: 4,
    notes: "",
    ...overrides,
  }
}

function createContractRecordFixture(
  overrides: Partial<ContractRecord["contract"]> = {},
  milestoneCount = 2
): ContractRecord {
  const contract = {
    id: "contract-db-test",
    opportunityId: null,
    agency: "Federal Ministry of Education",
    contractNumber: "FME/EDTECH/2026/041-C",
    title: "Smart classroom kits",
    valueMinor: 150_000_00,
    currency: "NGN" as const,
    startDate: "2026-08-01",
    endDate: "2027-03-31",
    status: "active" as const,
    notes: "",
    ...overrides,
  }

  return {
    contract,
    milestones: Array.from({ length: milestoneCount }, (_, index) => ({
      id: `milestone-${index + 1}`,
      contractId: contract.id,
      description: `Milestone ${index + 1}`,
      dueDate: `2026-${`${index + 9}`.padStart(2, "0")}-15`,
      amountMinor: 50_000_00,
      status: index === 0 ? ("paid" as const) : ("pending" as const),
      paidDate: index === 0 ? "2026-09-20" : null,
    })),
  }
}

describe("supplier repository", () => {
  it("creates, lists, reads and updates a supplier", async () => {
    const created = await createSupplierRecord(
      context.db,
      "supplier-one",
      createSupplierInput()
    )

    expect(created?.id).toBe("supplier-one")
    expect(created?.opportunityIds).toEqual([])
    expect(await listSuppliers(context.db)).toHaveLength(1)

    const updated = await updateSupplierRecord(
      context.db,
      "supplier-one",
      createSupplierInput({ name: "Delta Shoreline Engineering Ltd", rating: 5 })
    )

    expect(updated?.name).toBe("Delta Shoreline Engineering Ltd")
    expect(updated?.rating).toBe(5)
    expect((await getSupplier(context.db, "supplier-one"))?.rating).toBe(5)
  })

  it("rejects a duplicate supplier id and unknown updates", async () => {
    await createSupplierRecord(context.db, "supplier-dupe", createSupplierInput())

    expect(
      await createSupplierRecord(
        context.db,
        "supplier-dupe",
        createSupplierInput()
      )
    ).toBeNull()
    expect(
      await updateSupplierRecord(
        context.db,
        "supplier-missing",
        createSupplierInput()
      )
    ).toBeNull()
  })

  it("deactivates instead of deleting", async () => {
    await createSupplierRecord(context.db, "supplier-active", createSupplierInput())

    expect(
      await deactivateSupplierRecord(context.db, "supplier-active")
    ).toBe(true)

    const supplier = await getSupplier(context.db, "supplier-active")

    expect(supplier?.status).toBe("inactive")
    expect(await listSuppliers(context.db)).toHaveLength(1)
    expect(
      await deactivateSupplierRecord(context.db, "supplier-active")
    ).toBe(false)
  })

  it("links and unlinks suppliers to an opportunity", async () => {
    const opportunity = createOpportunityFixture("opp-link")

    await createOpportunityRecord(context.db, opportunity)
    await createSupplierRecord(context.db, "supplier-linked", createSupplierInput())

    expect(
      await linkSupplierToOpportunity(context.db, "opp-link", "supplier-linked")
    ).toBe(true)
    expect(await listOpportunitySupplierIds(context.db, "opp-link")).toEqual([
      "supplier-linked",
    ])

    const linked = await getSupplier(context.db, "supplier-linked")

    expect(linked?.opportunityIds).toEqual(["opp-link"])
    expect(
      await linkSupplierToOpportunity(context.db, "opp-missing", "supplier-linked")
    ).toBe(false)
    expect(
      await linkSupplierToOpportunity(context.db, "opp-link", "supplier-missing")
    ).toBe(false)
    expect(
      await unlinkSupplierFromOpportunity(
        context.db,
        "opp-link",
        "supplier-linked"
      )
    ).toBe(true)
    expect(await listOpportunitySupplierIds(context.db, "opp-link")).toEqual([])
  })
})

describe("contract repository", () => {
  it("creates a contract with milestones and reads it back", async () => {
    const record = createContractRecordFixture()
    const created = await createContractRecord(context.db, record)

    expect(created?.contract.id).toBe("contract-db-test")
    expect(created?.milestones).toHaveLength(2)
    expect(created?.milestones[0].amountMinor).toBe(50_000_00)

    const fetched = await getContractRecord(context.db, "contract-db-test")

    expect(fetched?.contract.valueMinor).toBe(150_000_00)
    expect((await listContractRecords(context.db))[0].milestones).toHaveLength(2)
    expect(await getContractRecord(context.db, "contract-missing")).toBeNull()
  })

  it("rejects a duplicate contract id", async () => {
    const record = createContractRecordFixture()

    await createContractRecord(context.db, record)

    expect(await createContractRecord(context.db, record)).toBeNull()
  })

  it("replaces contract fields and reconciles milestones", async () => {
    await createContractRecord(context.db, createContractRecordFixture())
    const updatedRecord = createContractRecordFixture(
      { id: "contract-db-test", title: "Smart classroom kits phase two" },
      1
    )
    updatedRecord.milestones = [
      {
        id: "milestone-1",
        contractId: "contract-db-test",
        description: "Mobilisation and site readiness",
        dueDate: "2026-09-15",
        amountMinor: 70_000_00,
        status: "paid",
        paidDate: "2026-10-02",
      },
      {
        id: "milestone-3",
        contractId: "contract-db-test",
        description: "Final handover",
        dueDate: "2027-03-15",
        amountMinor: 80_000_00,
        status: "pending",
        paidDate: null,
      },
    ]

    const updated = await replaceContractRecord(context.db, updatedRecord)

    expect(updated?.contract.title).toBe("Smart classroom kits phase two")
    expect(updated?.milestones.map((milestone) => milestone.id)).toEqual([
      "milestone-1",
      "milestone-3",
    ])
    expect(updated?.milestones[0].amountMinor).toBe(70_000_00)
    expect(
      await replaceContractRecord(
        context.db,
        createContractRecordFixture({ id: "contract-missing" })
      )
    ).toBeNull()
  })

  it("keeps the opportunity link when the opportunity exists", async () => {
    await createOpportunityRecord(context.db, createOpportunityFixture("opp-award"))
    const record = createContractRecordFixture({ opportunityId: "opp-award" })

    await createContractRecord(context.db, record)

    expect((await getContractRecord(context.db, "contract-db-test"))?.contract.opportunityId).toBe(
      "opp-award"
    )
  })
})

describe("archived opportunity repository", () => {
  it("lists archived records and restores them", async () => {
    await createOpportunityRecord(context.db, createOpportunityFixture("opp-archive-round2"))

    expect(await archiveOpportunityRecord(context.db, "opp-archive-round2")).toBe(
      true
    )

    const archived = await listArchivedOpportunityRecords(context.db)

    expect(archived.map((record) => record.opportunity.id)).toEqual([
      "opp-archive-round2",
    ])

    const restored = await restoreOpportunityRecord(
      context.db,
      "opp-archive-round2"
    )

    expect(restored?.opportunity.id).toBe("opp-archive-round2")
    expect(await listArchivedOpportunityRecords(context.db)).toEqual([])
    expect(
      await restoreOpportunityRecord(context.db, "opp-archive-round2")
    ).toBeNull()
  })
})
