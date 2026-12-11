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

import { GET as getHealth } from "@/app/api/health/route"
import {
  GET as listOpportunities,
  POST as createOpportunity,
} from "@/app/api/opportunities/route"
import {
  DELETE as deleteOpportunity,
  GET as getOpportunity,
  PUT as updateOpportunity,
} from "@/app/api/opportunities/[id]/route"
import {
  GET as listComplianceDocuments,
  POST as createComplianceDocument,
} from "@/app/api/compliance-documents/route"
import {
  DELETE as deleteComplianceDocument,
  GET as getComplianceDocument,
  PUT as updateComplianceDocument,
} from "@/app/api/compliance-documents/[id]/route"
import {
  GET as listSuppliers,
  POST as createSupplier,
} from "@/app/api/suppliers/route"
import {
  DELETE as deactivateSupplier,
  GET as getSupplier,
  PUT as updateSupplier,
} from "@/app/api/suppliers/[id]/route"
import {
  GET as listOpportunitySuppliers,
  POST as linkOpportunitySupplier,
} from "@/app/api/opportunities/[id]/suppliers/route"
import { DELETE as unlinkOpportunitySupplier } from "@/app/api/opportunities/[id]/suppliers/[supplierId]/route"
import { POST as restoreOpportunity } from "@/app/api/opportunities/[id]/restore/route"
import {
  GET as listContracts,
  POST as createContract,
} from "@/app/api/contracts/route"
import {
  GET as getContract,
  PUT as updateContract,
} from "@/app/api/contracts/[id]/route"

const ORIGIN = "http://localhost"
const ALLOWED_EMAIL = "ops@eldov.example"

const opportunityContext = { params: Promise.resolve({ id: "opp-1" }) }
const complianceContext = {
  params: Promise.resolve({ id: "cac-status-report" }),
}
const supplierContext = { params: Promise.resolve({ id: "supplier-1" }) }
const contractContext = { params: Promise.resolve({ id: "contract-1" }) }
const opportunitySupplierContext = {
  params: Promise.resolve({ id: "opp-1", supplierId: "supplier-1" }),
}

function jsonRequest(path: string, method: string): Request {
  return new Request(`${ORIGIN}${path}`, {
    method,
    headers: { "content-type": "application/json" },
    ...(method === "GET" || method === "DELETE"
      ? {}
      : { body: JSON.stringify({}) }),
  })
}

type ProtectedCall = {
  name: string
  call: () => Promise<Response>
}

const protectedCalls: readonly ProtectedCall[] = [
  {
    name: "GET /api/opportunities",
    call: () => listOpportunities(),
  },
  {
    name: "POST /api/opportunities",
    call: () => createOpportunity(jsonRequest("/api/opportunities", "POST")),
  },
  {
    name: "GET /api/opportunities/:id",
    call: () =>
      getOpportunity(
        jsonRequest("/api/opportunities/opp-1", "GET"),
        opportunityContext
      ),
  },
  {
    name: "PUT /api/opportunities/:id",
    call: () =>
      updateOpportunity(
        jsonRequest("/api/opportunities/opp-1", "PUT"),
        opportunityContext
      ),
  },
  {
    name: "DELETE /api/opportunities/:id",
    call: () =>
      deleteOpportunity(
        jsonRequest("/api/opportunities/opp-1", "DELETE"),
        opportunityContext
      ),
  },
  {
    name: "GET /api/compliance-documents",
    call: () => listComplianceDocuments(),
  },
  {
    name: "POST /api/compliance-documents",
    call: () =>
      createComplianceDocument(
        jsonRequest("/api/compliance-documents", "POST")
      ),
  },
  {
    name: "GET /api/compliance-documents/:id",
    call: () =>
      getComplianceDocument(
        jsonRequest("/api/compliance-documents/cac-status-report", "GET"),
        complianceContext
      ),
  },
  {
    name: "PUT /api/compliance-documents/:id",
    call: () =>
      updateComplianceDocument(
        jsonRequest("/api/compliance-documents/cac-status-report", "PUT"),
        complianceContext
      ),
  },
  {
    name: "DELETE /api/compliance-documents/:id",
    call: () =>
      deleteComplianceDocument(
        jsonRequest("/api/compliance-documents/cac-status-report", "DELETE"),
        complianceContext
      ),
  },
  {
    name: "POST /api/opportunities/:id/restore",
    call: () =>
      restoreOpportunity(
        jsonRequest("/api/opportunities/opp-1/restore", "POST"),
        opportunityContext
      ),
  },
  {
    name: "GET /api/opportunities/:id/suppliers",
    call: () =>
      listOpportunitySuppliers(
        jsonRequest("/api/opportunities/opp-1/suppliers", "GET"),
        opportunityContext
      ),
  },
  {
    name: "POST /api/opportunities/:id/suppliers",
    call: () =>
      linkOpportunitySupplier(
        jsonRequest("/api/opportunities/opp-1/suppliers", "POST"),
        opportunityContext
      ),
  },
  {
    name: "DELETE /api/opportunities/:id/suppliers/:supplierId",
    call: () =>
      unlinkOpportunitySupplier(
        jsonRequest("/api/opportunities/opp-1/suppliers/supplier-1", "DELETE"),
        opportunitySupplierContext
      ),
  },
  {
    name: "GET /api/suppliers",
    call: () => listSuppliers(),
  },
  {
    name: "POST /api/suppliers",
    call: () => createSupplier(jsonRequest("/api/suppliers", "POST")),
  },
  {
    name: "GET /api/suppliers/:id",
    call: () =>
      getSupplier(jsonRequest("/api/suppliers/supplier-1", "GET"), supplierContext),
  },
  {
    name: "PUT /api/suppliers/:id",
    call: () =>
      updateSupplier(
        jsonRequest("/api/suppliers/supplier-1", "PUT"),
        supplierContext
      ),
  },
  {
    name: "DELETE /api/suppliers/:id",
    call: () =>
      deactivateSupplier(
        jsonRequest("/api/suppliers/supplier-1", "DELETE"),
        supplierContext
      ),
  },
  {
    name: "GET /api/contracts",
    call: () => listContracts(),
  },
  {
    name: "POST /api/contracts",
    call: () => createContract(jsonRequest("/api/contracts", "POST")),
  },
  {
    name: "GET /api/contracts/:id",
    call: () =>
      getContract(jsonRequest("/api/contracts/contract-1", "GET"), contractContext),
  },
  {
    name: "PUT /api/contracts/:id",
    call: () =>
      updateContract(
        jsonRequest("/api/contracts/contract-1", "PUT"),
        contractContext
      ),
  },
]

describe("protected API routes", () => {
  const originalAllowedEmails = process.env.ALLOWED_EMAILS

  beforeEach(() => {
    process.env.ALLOWED_EMAILS = ALLOWED_EMAIL
    authMock.mockReset()
  })

  afterEach(() => {
    if (originalAllowedEmails === undefined) {
      delete process.env.ALLOWED_EMAILS
    } else {
      process.env.ALLOWED_EMAILS = originalAllowedEmails
    }
  })

  it.each(protectedCalls)(
    "$name returns 401 without a session",
    async ({ call }) => {
      authMock.mockResolvedValue(null)

      const response = await call()

      expect(response.status).toBe(401)
      expect(await response.json()).toEqual({
        error: "Authentication required.",
      })
    }
  )

  it("returns 401 for a signed-in email that is not allow-listed", async () => {
    authMock.mockResolvedValue({
      user: { email: "other@eldov.example", name: "Other User" },
      expires: "2099-01-01T00:00:00.000Z",
    })

    const response = await listOpportunities()

    expect(response.status).toBe(401)
  })

  it("returns 401 when ALLOWED_EMAILS is empty", async () => {
    process.env.ALLOWED_EMAILS = ""
    authMock.mockResolvedValue({
      user: { email: ALLOWED_EMAIL, name: "Bid Manager" },
      expires: "2099-01-01T00:00:00.000Z",
    })

    const response = await listOpportunities()

    expect(response.status).toBe(401)
  })
})

describe("health endpoint", () => {
  const originalDatabaseUrl = process.env.DATABASE_URL

  afterEach(() => {
    if (originalDatabaseUrl === undefined) {
      delete process.env.DATABASE_URL
    } else {
      process.env.DATABASE_URL = originalDatabaseUrl
    }
  })

  it("stays public and never asks for a session", async () => {
    delete process.env.DATABASE_URL
    authMock.mockReset()
    authMock.mockImplementation(() => {
      throw new Error("The health endpoint must not require a session.")
    })

    const response = await getHealth()

    expect(authMock).not.toHaveBeenCalled()
    expect(response.status).toBe(503)
    expect(await response.json()).toEqual({ status: "error", db: "error" })
  })
})
