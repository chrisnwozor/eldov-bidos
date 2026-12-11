// @vitest-environment node

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

const { authMock } = vi.hoisted(() => ({
  authMock: vi.fn(),
}))

vi.mock("@/auth", () => ({
  auth: authMock,
  handlers: { GET: vi.fn(), POST: vi.fn() },
  signIn: vi.fn(),
  signOut: vi.fn(),
}))

import { GET as getAuditEventsRoute } from "@/app/api/admin/audit-events/route"
import { GET as getSystemStatusRoute } from "@/app/api/admin/system-status/route"
import { GET as getExportRoute } from "@/app/api/admin/exports/[dataset]/route"
import {
  auditEventsResponse,
  exportCsvResponse,
  requireAdminApiActor,
  systemStatusResponse,
} from "@/lib/api/admin"
import {
  createComplianceDocumentResponse,
  deleteComplianceDocumentResponse,
  updateComplianceDocumentResponse,
} from "@/lib/api/compliance-documents"
import {
  createContractResponse,
  updateContractResponse,
} from "@/lib/api/contracts"
import {
  createOpportunityResponse,
  deleteOpportunityResponse,
  restoreOpportunityResponse,
  updateOpportunityResponse,
} from "@/lib/api/opportunities"
import {
  createSupplierResponse,
  deactivateSupplierResponse,
  linkOpportunitySupplierResponse,
  unlinkOpportunitySupplierResponse,
  updateSupplierResponse,
} from "@/lib/api/suppliers"
import { exportDatasetIds } from "@/lib/admin/export-datasets"
import { listAuditEventRecords, recordAuditEvent } from "@/lib/db/audit"
import { errorResponseSchema } from "@/lib/api/schemas"
import { buildExportCsv } from "@/lib/admin/exports"
import {
  createComplianceDocumentFixture,
  createOpportunityFixture,
} from "@/test/fixtures"
import { createTestDatabase, type TestDatabase } from "@/test/database"

const ORIGIN = "http://localhost"
const ADMIN_EMAIL = "admin@eldov.example"
const MEMBER_EMAIL = "member@eldov.example"
const ACTOR = { email: "Admin@Eldov.Example" }

function jsonRequest(path: string, method: string, body?: unknown): Request {
  return new Request(`${ORIGIN}${path}`, {
    method,
    headers: { "content-type": "application/json" },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  })
}

function session(email: string) {
  return {
    user: { email, name: "Test User" },
    expires: "2099-01-01T00:00:00.000Z",
  }
}

function createSupplierBody(id = "supplier-audit") {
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

function createContractBody(id = "contract-audit") {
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
        id: "milestone-audit-1",
        contractId: id,
        description: "Mobilisation",
        dueDate: "2026-09-15",
        amountMinor: 60_000_00,
        status: "paid",
        paidDate: "2026-10-02",
      },
      {
        id: "milestone-audit-2",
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

describe("administrator API access", () => {
  const originalAllowedEmails = process.env.ALLOWED_EMAILS
  const originalAdminEmails = process.env.ADMIN_EMAILS

  beforeEach(() => {
    process.env.ALLOWED_EMAILS = `${ADMIN_EMAIL},${MEMBER_EMAIL}`
    process.env.ADMIN_EMAILS = ADMIN_EMAIL
    authMock.mockReset()
  })

  afterEach(() => {
    if (originalAllowedEmails === undefined) {
      delete process.env.ALLOWED_EMAILS
    } else {
      process.env.ALLOWED_EMAILS = originalAllowedEmails
    }

    if (originalAdminEmails === undefined) {
      delete process.env.ADMIN_EMAILS
    } else {
      process.env.ADMIN_EMAILS = originalAdminEmails
    }
  })

  it("returns 401 on the admin API when signed out", async () => {
    authMock.mockResolvedValue(null)

    const response = await getAuditEventsRoute(
      jsonRequest("/api/admin/audit-events", "GET")
    )

    expect(response.status).toBe(401)
    expect(await response.json()).toEqual({
      error: "Authentication required.",
    })
  })

  it("returns 403 on every admin route for a non-administrator", async () => {
    authMock.mockResolvedValue(session(MEMBER_EMAIL))

    const auditResponse = await getAuditEventsRoute(
      jsonRequest("/api/admin/audit-events", "GET")
    )
    const statusResponse = await getSystemStatusRoute()
    const exportResponse = await getExportRoute(
      jsonRequest("/api/admin/exports/suppliers", "GET"),
      { params: Promise.resolve({ dataset: "suppliers" }) }
    )

    for (const response of [auditResponse, statusResponse, exportResponse]) {
      expect(response.status).toBe(403)
      expect(await response.json()).toEqual({
        error: "Administrator access required.",
      })
    }
  })

  it("fails closed for every user when ADMIN_EMAILS is empty", async () => {
    process.env.ADMIN_EMAILS = ""
    authMock.mockResolvedValue(session(ADMIN_EMAIL))

    const response = await getSystemStatusRoute()

    expect(response.status).toBe(403)
  })

  it("accepts an administrator and normalizes the actor email", async () => {
    authMock.mockResolvedValue(session("Admin@Eldov.Example"))

    const result = await requireAdminApiActor()

    expect("actor" in result).toBe(true)

    if ("actor" in result) {
      expect(result.actor.email).toBe(ADMIN_EMAIL)
    }
  })

  it("rejects an unknown export dataset before it reaches the database", async () => {
    authMock.mockResolvedValue(session(ADMIN_EMAIL))

    const response = await getExportRoute(
      jsonRequest("/api/admin/exports/unknown", "GET"),
      { params: Promise.resolve({ dataset: "unknown" }) }
    )

    expect(response.status).toBe(404)
  })

})

describe("audit event recording", () => {
  let context: TestDatabase

  beforeEach(async () => {
    context = await createTestDatabase()
  })

  afterEach(async () => {
    await context.client.close()
  })

  async function readEvents(pageSize = 100) {
    return (
      await listAuditEventRecords(context.db, { page: 1, pageSize })
    ).events
  }

  function opportunityBody(
    id: string,
    overrides: Partial<ReturnType<typeof createOpportunityFixture>["opportunity"]> = {}
  ) {
    const fixture = createOpportunityFixture(id)

    return {
      ...fixture,
      opportunity: { ...fixture.opportunity, ...overrides },
    }
  }

  it("records opportunity create, update, status change, archive and restore", async () => {
    await createOpportunityResponse(
      context.db,
      jsonRequest("/api/opportunities", "POST", opportunityBody("opp-audit")),
      ACTOR
    )
    await updateOpportunityResponse(
      context.db,
      "opp-audit",
      jsonRequest(
        "/api/opportunities/opp-audit",
        "PUT",
        opportunityBody("opp-audit", { title: "Renamed shoreline works" })
      ),
      ACTOR
    )
    await updateOpportunityResponse(
      context.db,
      "opp-audit",
      jsonRequest(
        "/api/opportunities/opp-audit",
        "PUT",
        opportunityBody("opp-audit", { stage: "Assessment" })
      ),
      ACTOR
    )
    await deleteOpportunityResponse(context.db, "opp-audit", ACTOR)
    await restoreOpportunityResponse(context.db, "opp-audit", ACTOR)

    const events = await readEvents()

    expect(events).toHaveLength(5)
    expect(events.every((event) => event.entityType === "opportunity")).toBe(true)
    expect(events.every((event) => event.actorEmail === ADMIN_EMAIL)).toBe(true)
    expect(events.map((event) => event.action).sort()).toEqual([
      "archive",
      "create",
      "restore",
      "status-change",
      "update",
    ])
    expect(
      events.some((event) =>
        event.summary.includes("Stage changed from Intake to Assessment.")
      )
    ).toBe(true)
  })

  it("records compliance document create, update and delete", async () => {
    await createComplianceDocumentResponse(
      context.db,
      jsonRequest(
        "/api/compliance-documents",
        "POST",
        createComplianceDocumentFixture()
      ),
      ACTOR
    )
    await updateComplianceDocumentResponse(
      context.db,
      "cac-status-report",
      jsonRequest(
        "/api/compliance-documents/cac-status-report",
        "PUT",
        createComplianceDocumentFixture({ notes: "Renewed for 2026." })
      ),
      ACTOR
    )
    await deleteComplianceDocumentResponse(
      context.db,
      "cac-status-report",
      ACTOR
    )

    const events = await readEvents()

    expect(events).toHaveLength(3)
    expect(
      events.every((event) => event.entityType === "compliance_document")
    ).toBe(true)
    expect(events.map((event) => event.action).sort()).toEqual([
      "create",
      "delete",
      "update",
    ])
    expect(events.every((event) => event.actorEmail === ADMIN_EMAIL)).toBe(true)
  })

  it("records supplier create, update, link, unlink and deactivate", async () => {
    await createOpportunityResponse(
      context.db,
      jsonRequest("/api/opportunities", "POST", opportunityBody("opp-supplier-audit")),
      ACTOR
    )
    await createSupplierResponse(
      context.db,
      jsonRequest("/api/suppliers", "POST", createSupplierBody()),
      ACTOR
    )
    await updateSupplierResponse(
      context.db,
      "supplier-audit",
      jsonRequest("/api/suppliers/supplier-audit", "PUT", {
        ...createSupplierBody(),
        name: "Delta Shoreline Engineering Ltd",
      }),
      ACTOR
    )
    await linkOpportunitySupplierResponse(
      context.db,
      "opp-supplier-audit",
      jsonRequest("/api/opportunities/opp-supplier-audit/suppliers", "POST", {
        supplierId: "supplier-audit",
      }),
      ACTOR
    )
    await unlinkOpportunitySupplierResponse(
      context.db,
      "opp-supplier-audit",
      "supplier-audit",
      ACTOR
    )
    await deactivateSupplierResponse(context.db, "supplier-audit", ACTOR)

    const events = (await readEvents()).filter(
      (event) => event.entityType === "supplier"
    )

    expect(events).toHaveLength(5)
    expect(events.map((event) => event.action).sort()).toEqual([
      "create",
      "deactivate",
      "link",
      "unlink",
      "update",
    ])
  })

  it("records contract and milestone changes", async () => {
    await createContractResponse(
      context.db,
      jsonRequest("/api/contracts", "POST", createContractBody()),
      ACTOR
    )

    const updateBody = createContractBody()
    updateBody.contract.title = "Smart classroom kits phase two"
    updateBody.milestones[1] = {
      ...updateBody.milestones[1],
      status: "paid",
      paidDate: "2027-03-20",
    }

    await updateContractResponse(
      context.db,
      "contract-audit",
      jsonRequest("/api/contracts/contract-audit", "PUT", updateBody),
      ACTOR
    )

    const events = await readEvents()
    const contractEvents = events.filter(
      (event) => event.entityType === "contract"
    )
    const milestoneEvents = events.filter(
      (event) => event.entityType === "milestone"
    )

    expect(contractEvents.map((event) => event.action).sort()).toEqual([
      "create",
      "update",
    ])
    expect(milestoneEvents).toHaveLength(1)
    expect(milestoneEvents[0].action).toBe("status-change")
    expect(milestoneEvents[0].summary).toContain(
      "Milestone status changed from pending to paid."
    )
  })

  it("records one export event for every dataset", async () => {
    for (const dataset of exportDatasetIds) {
      const response = await exportCsvResponse(context.db, dataset, ACTOR)

      expect(response.status).toBe(200)
      expect(response.headers.get("content-type")).toContain("text/csv")
      expect(response.headers.get("content-disposition")).toContain(dataset)
    }

    const exportEvents = (await readEvents()).filter(
      (event) => event.action === "export"
    )

    expect(exportEvents).toHaveLength(exportDatasetIds.length)
    expect(exportEvents.every((event) => event.actorEmail === ADMIN_EMAIL)).toBe(
      true
    )
  })
})

describe("administrator exports", () => {
  let context: TestDatabase

  beforeEach(async () => {
    context = await createTestDatabase()
  })

  afterEach(async () => {
    await context.client.close()
  })

  it("exports active and archived opportunities with status", async () => {
    const active = createOpportunityFixture("opp-export-active")
    const archived = createOpportunityFixture("opp-export-archived")

    await createOpportunityResponse(
      context.db,
      jsonRequest("/api/opportunities", "POST", active),
      ACTOR
    )
    await createOpportunityResponse(
      context.db,
      jsonRequest("/api/opportunities", "POST", archived),
      ACTOR
    )
    await deleteOpportunityResponse(context.db, "opp-export-archived", ACTOR)

    const csv = await buildExportCsv(context.db, "opportunities", "2026-12-11")
    const lines = csv.content.trim().split("\r\n")

    expect(csv.fileName).toBe("opportunities-2026-12-11.csv")
    expect(lines[0].split(",")).toContain("status")
    expect(csv.content).toContain("opp-export-active")
    expect(csv.content).toContain("opp-export-archived")
    expect(csv.content).toContain(",active,")
    expect(csv.content).toContain(",archived,")
  })

  it("escapes supplier names and writes contract money in major units", async () => {
    await createSupplierResponse(
      context.db,
      jsonRequest("/api/suppliers", "POST", {
        ...createSupplierBody("supplier-export"),
        name: "Delta, Shoreline Engineering",
      }),
      ACTOR
    )
    await createContractResponse(
      context.db,
      jsonRequest("/api/contracts", "POST", createContractBody("contract-export")),
      ACTOR
    )

    const supplierCsv = await buildExportCsv(
      context.db,
      "suppliers",
      "2026-12-11"
    )
    const contractCsv = await buildExportCsv(
      context.db,
      "contracts",
      "2026-12-11"
    )
    const milestoneCsv = await buildExportCsv(
      context.db,
      "contract-milestones",
      "2026-12-11"
    )

    expect(supplierCsv.content).toContain('"Delta, Shoreline Engineering"')
    expect(contractCsv.content).toContain("150000.00 NGN")
    expect(contractCsv.content).toContain("2026-08-01")
    expect(milestoneCsv.content).toContain("60000.00 NGN")
    expect(milestoneCsv.content).toContain("2026-10-02")
  })

  it("exports compliance documents", async () => {
    await createComplianceDocumentResponse(
      context.db,
      jsonRequest(
        "/api/compliance-documents",
        "POST",
        createComplianceDocumentFixture()
      ),
      ACTOR
    )

    const csv = await buildExportCsv(
      context.db,
      "compliance-documents",
      "2026-12-11"
    )

    expect(csv.content).toContain("CAC Status Report")
    expect(csv.content).toContain("2099-08-21")
  })
})

describe("audit activity filters and system status", () => {
  let context: TestDatabase

  beforeEach(async () => {
    context = await createTestDatabase()
  })

  afterEach(async () => {
    await context.client.close()
  })

  it("filters by entity type, actor and date range, and paginates", async () => {
    await recordAuditEvent(context.db, {
      actorEmail: "first@eldov.example",
      action: "create",
      entityType: "supplier",
      entityId: "supplier-1",
      entityLabel: "Alpha",
      summary: "Created supplier Alpha.",
    })
    await recordAuditEvent(context.db, {
      actorEmail: "second@eldov.example",
      action: "update",
      entityType: "contract",
      entityId: "contract-1",
      entityLabel: "Beta",
      summary: "Updated contract Beta.",
    })

    const suppliers = await listAuditEventRecords(context.db, {
      entityType: "supplier",
      page: 1,
      pageSize: 10,
    })

    expect(suppliers.total).toBe(1)
    expect(suppliers.events[0].entityLabel).toBe("Alpha")

    const actorMatch = await listAuditEventRecords(context.db, {
      actor: "SECOND@eldov.example",
      page: 1,
      pageSize: 10,
    })

    expect(actorMatch.events).toHaveLength(1)
    expect(actorMatch.events[0].entityType).toBe("contract")

    const oldRange = await listAuditEventRecords(context.db, {
      from: "2000-01-01",
      to: "2000-01-02",
      page: 1,
      pageSize: 10,
    })

    expect(oldRange.total).toBe(0)

    const secondPage = await listAuditEventRecords(context.db, {
      page: 2,
      pageSize: 1,
    })

    expect(secondPage.total).toBe(2)
    expect(secondPage.events).toHaveLength(1)
  })

  it("returns the health, migration count, version and data source", async () => {
    const originalVersion = process.env.APP_VERSION
    const originalSource = process.env.NEXT_PUBLIC_DATA_SOURCE

    delete process.env.APP_VERSION
    process.env.NEXT_PUBLIC_DATA_SOURCE = "api"

    try {
      const response = await systemStatusResponse(context.db)
      const body = (await response.json()) as {
        status: string
        database: string
        appliedMigrations: number | null
        appVersion: string
        dataSource: string
      }

      expect(response.status).toBe(200)
      expect(body.status).toBe("ok")
      expect(body.database).toBe("ok")
      expect(body.appliedMigrations).toBeGreaterThanOrEqual(3)
      expect(body.appVersion).toBe("unknown")
      expect(body.dataSource).toBe("api")
    } finally {
      if (originalVersion === undefined) {
        delete process.env.APP_VERSION
      } else {
        process.env.APP_VERSION = originalVersion
      }

      if (originalSource === undefined) {
        delete process.env.NEXT_PUBLIC_DATA_SOURCE
      } else {
        process.env.NEXT_PUBLIC_DATA_SOURCE = originalSource
      }
    }
  })

  it("returns APP_VERSION when it is set", async () => {
    const originalVersion = process.env.APP_VERSION

    process.env.APP_VERSION = "1.4.2"

    try {
      const response = await systemStatusResponse(context.db)
      const body = (await response.json()) as { appVersion: string }

      expect(body.appVersion).toBe("1.4.2")
    } finally {
      if (originalVersion === undefined) {
        delete process.env.APP_VERSION
      } else {
        process.env.APP_VERSION = originalVersion
      }
    }
  })

  it("rejects an invalid activity query", async () => {
    const response = await auditEventsResponse(
      context.db,
      jsonRequest("/api/admin/audit-events?entityType=invoice", "GET")
    )

    expect(response.status).toBe(400)
    expect(errorResponseSchema.parse(await response.json()).error).toBe(
      "Validation failed."
    )
  })
})
