// @vitest-environment node

import { afterEach, beforeEach, describe, expect, it } from "vitest"

import {
  contractListResponseSchema,
  contractResponseSchema,
  errorResponseSchema,
  supplierListResponseSchema,
  supplierResponseSchema,
} from "@/lib/api/schemas"
import {
  createSupplierResponse,
  deactivateSupplierResponse,
  getSupplierResponse,
  linkOpportunitySupplierResponse,
  listOpportunitySuppliersResponse,
  listSuppliersResponse,
  unlinkOpportunitySupplierResponse,
  updateSupplierResponse,
} from "@/lib/api/suppliers"
import {
  createContractResponse,
  getContractResponse,
  listContractsResponse,
  updateContractResponse,
} from "@/lib/api/contracts"
import { createOpportunityResponse } from "@/lib/api/opportunities"
import { createOpportunityFixture } from "@/test/fixtures"
import { createTestDatabase, type TestDatabase } from "@/test/database"

const API_ORIGIN = "http://localhost"

function jsonRequest(method: string, body?: unknown): Request {
  return new Request(`${API_ORIGIN}/api/test`, {
    method,
    headers: { "content-type": "application/json" },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  })
}

function createSupplierBody(id = "supplier-api") {
  return {
    id,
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
  }
}

function createContractBody(id = "contract-api") {
  return {
    contract: {
      id,
      opportunityId: null,
      agency: "Federal Ministry of Education",
      contractNumber: "FME/EDTECH/2026/041-C",
      title: "Smart classroom kits",
      valueMinor: 150_000_00,
      currency: "NGN",
      startDate: "2026-08-01",
      endDate: "2027-03-31",
      status: "active",
      notes: "",
    },
    milestones: [
      {
        id: "milestone-api-1",
        contractId: id,
        description: "Mobilisation",
        dueDate: "2026-09-15",
        amountMinor: 60_000_00,
        status: "paid",
        paidDate: "2026-10-02",
      },
      {
        id: "milestone-api-2",
        contractId: id,
        description: "Final handover",
        dueDate: "2027-03-15",
        amountMinor: 90_000_00,
        status: "pending",
        paidDate: null,
      },
    ],
  }
}

let context: TestDatabase

beforeEach(async () => {
  context = await createTestDatabase()
})

afterEach(async () => {
  await context.client.close()
})

describe("supplier API handlers", () => {
  it("creates, lists and reads a supplier", async () => {
    const createResponse = await createSupplierResponse(
      context.db,
      jsonRequest("POST", createSupplierBody())
    )

    expect(createResponse.status).toBe(201)

    const created = supplierResponseSchema.parse(await createResponse.json())

    expect(created.supplier.id).toBe("supplier-api")
    expect(created.supplier.rating).toBe(4)

    const listResponse = await listSuppliersResponse(context.db)

    expect(listResponse.status).toBe(200)
    expect(
      supplierListResponseSchema.parse(await listResponse.json()).suppliers
    ).toHaveLength(1)
    expect((await getSupplierResponse(context.db, "supplier-api")).status).toBe(
      200
    )
    expect((await getSupplierResponse(context.db, "supplier-missing")).status).toBe(
      404
    )
  })

  it("returns 400 for invalid bodies and 409 for a duplicate id", async () => {
    expect(
      (
        await createSupplierResponse(
          context.db,
          new Request(`${API_ORIGIN}/api/suppliers`, {
            method: "POST",
            body: "{not json",
          })
        )
      ).status
    ).toBe(400)

    const invalid = await createSupplierResponse(
      context.db,
      jsonRequest("POST", { ...createSupplierBody(), category: "Unknown" })
    )

    expect(invalid.status).toBe(400)
    expect(
      errorResponseSchema.parse(await invalid.json()).issues?.some(
        (issue) => issue.path === "category"
      )
    ).toBe(true)

    const invalidEmail = await createSupplierResponse(
      context.db,
      jsonRequest("POST", {
        ...createSupplierBody(),
        id: "supplier-email",
        email: "not-an-email",
      })
    )

    expect(invalidEmail.status).toBe(400)

    await createSupplierResponse(
      context.db,
      jsonRequest("POST", createSupplierBody())
    )

    expect(
      (
        await createSupplierResponse(
          context.db,
          jsonRequest("POST", createSupplierBody())
        )
      ).status
    ).toBe(409)
  })

  it("updates and deactivates a supplier", async () => {
    await createSupplierResponse(
      context.db,
      jsonRequest("POST", createSupplierBody())
    )

    const updateResponse = await updateSupplierResponse(
      context.db,
      "supplier-api",
      jsonRequest("PUT", {
        ...createSupplierBody(),
        name: "Delta Shoreline Engineering Ltd",
        rating: null,
      })
    )

    expect(updateResponse.status).toBe(200)
    expect(
      supplierResponseSchema.parse(await updateResponse.json()).supplier.rating
    ).toBeNull()

    const deactivateResponse = await deactivateSupplierResponse(
      context.db,
      "supplier-api"
    )

    expect(deactivateResponse.status).toBe(204)

    const supplier = supplierResponseSchema.parse(
      await (await getSupplierResponse(context.db, "supplier-api")).json()
    )

    expect(supplier.supplier.status).toBe("inactive")

    expect(
      (
        await updateSupplierResponse(
          context.db,
          "supplier-missing",
          jsonRequest("PUT", createSupplierBody("supplier-missing"))
        )
      ).status
    ).toBe(404)
    expect(
      (await deactivateSupplierResponse(context.db, "supplier-missing")).status
    ).toBe(404)
  })

  it("links and unlinks a supplier on an opportunity", async () => {
    await createOpportunityResponse(
      context.db,
      jsonRequest("POST", createOpportunityFixture("opp-api-link"))
    )
    await createSupplierResponse(
      context.db,
      jsonRequest("POST", createSupplierBody())
    )

    const linkResponse = await linkOpportunitySupplierResponse(
      context.db,
      "opp-api-link",
      jsonRequest("POST", { supplierId: "supplier-api" })
    )

    expect(linkResponse.status).toBe(201)

    const listResponse = await listOpportunitySuppliersResponse(
      context.db,
      "opp-api-link"
    )

    expect(listResponse.status).toBe(200)
    expect(
      supplierListResponseSchema.parse(await listResponse.json()).suppliers
    ).toHaveLength(1)

    const unlinkResponse = await unlinkOpportunitySupplierResponse(
      context.db,
      "opp-api-link",
      "supplier-api"
    )

    expect(unlinkResponse.status).toBe(204)
    expect(
      (
        await unlinkOpportunitySupplierResponse(
          context.db,
          "opp-api-link",
          "supplier-api"
        )
      ).status
    ).toBe(404)
    expect(
      (
        await linkOpportunitySupplierResponse(
          context.db,
          "opp-missing",
          jsonRequest("POST", { supplierId: "supplier-api" })
        )
      ).status
    ).toBe(404)
    expect(
      (
        await listOpportunitySuppliersResponse(context.db, "opp-missing")
      ).status
    ).toBe(404)
  })
})

describe("contract API handlers", () => {
  it("creates, lists and reads a contract with milestones", async () => {
    const createResponse = await createContractResponse(
      context.db,
      jsonRequest("POST", createContractBody())
    )

    expect(createResponse.status).toBe(201)

    const created = contractResponseSchema.parse(await createResponse.json())

    expect(created.contract.contract.valueMinor).toBe(150_000_00)
    expect(created.contract.milestones).toHaveLength(2)

    const listResponse = await listContractsResponse(context.db)

    expect(listResponse.status).toBe(200)
    expect(
      contractListResponseSchema.parse(await listResponse.json()).contracts
    ).toHaveLength(1)
    expect((await getContractResponse(context.db, "contract-api")).status).toBe(
      200
    )
    expect(
      (await getContractResponse(context.db, "contract-missing")).status
    ).toBe(404)
  })

  it("returns 400 for invalid contracts and 409 for a duplicate id", async () => {
    const backwards = createContractBody()

    backwards.contract.endDate = "2026-07-01"

    expect(
      (
        await createContractResponse(context.db, jsonRequest("POST", backwards))
      ).status
    ).toBe(400)

    const mismatched = createContractBody()

    mismatched.milestones[0].contractId = "contract-other"

    expect(
      (
        await createContractResponse(context.db, jsonRequest("POST", mismatched))
      ).status
    ).toBe(400)

    const unpaid = createContractBody()

    unpaid.milestones[0].paidDate = null

    const unpaidResponse = await createContractResponse(
      context.db,
      jsonRequest("POST", unpaid)
    )

    expect(unpaidResponse.status).toBe(400)
    expect(
      errorResponseSchema.parse(await unpaidResponse.json()).issues?.some(
        (issue) => issue.path === "milestones.0.paidDate"
      )
    ).toBe(true)

    await createContractResponse(
      context.db,
      jsonRequest("POST", createContractBody())
    )

    expect(
      (
        await createContractResponse(
          context.db,
          jsonRequest("POST", createContractBody())
        )
      ).status
    ).toBe(409)
  })

  it("updates the contract and its milestone statuses", async () => {
    await createContractResponse(
      context.db,
      jsonRequest("POST", createContractBody())
    )

    const updatedBody = createContractBody()

    updatedBody.contract.status = "completed"
    updatedBody.milestones[1].status = "paid"
    updatedBody.milestones[1].paidDate = "2027-03-20"

    const updateResponse = await updateContractResponse(
      context.db,
      "contract-api",
      jsonRequest("PUT", updatedBody)
    )

    expect(updateResponse.status).toBe(200)

    const updated = contractResponseSchema.parse(await updateResponse.json())

    expect(updated.contract.contract.status).toBe("completed")
    expect(updated.contract.milestones[1].status).toBe("paid")

    const mismatch = await updateContractResponse(
      context.db,
      "contract-api",
      jsonRequest("PUT", createContractBody("contract-other"))
    )

    expect(mismatch.status).toBe(400)
    expect(
      (
        await updateContractResponse(
          context.db,
          "contract-missing",
          jsonRequest("PUT", createContractBody("contract-missing"))
        )
      ).status
    ).toBe(404)
  })
})
