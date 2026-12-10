// @vitest-environment node

import { afterEach, beforeEach, describe, expect, it } from "vitest"

import {
  complianceDocumentListResponseSchema,
  complianceDocumentResponseSchema,
  errorResponseSchema,
  opportunityListResponseSchema,
  opportunityResponseSchema,
} from "@/lib/api/schemas"
import {
  createComplianceDocumentResponse,
  deleteComplianceDocumentResponse,
  getComplianceDocumentResponse,
  listComplianceDocumentsResponse,
  updateComplianceDocumentResponse,
} from "@/lib/api/compliance-documents"
import { healthResponse } from "@/lib/api/health"
import {
  createOpportunityResponse,
  deleteOpportunityResponse,
  getOpportunityResponse,
  listOpportunitiesResponse,
  updateOpportunityResponse,
} from "@/lib/api/opportunities"
import {
  createComplianceDocumentFixture,
  createOpportunityFixture,
  createReadySubmissionFixture,
} from "@/test/fixtures"
import { createTestDatabase, type TestDatabase } from "@/test/database"

const API_ORIGIN = "http://localhost"

function jsonRequest(url: string, method: string, body?: unknown): Request {
  return new Request(`${API_ORIGIN}${url}`, {
    method,
    headers: { "content-type": "application/json" },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  })
}

let context: TestDatabase

beforeEach(async () => {
  context = await createTestDatabase()
})

afterEach(async () => {
  await context.client.close()
})

describe("opportunity API handlers", () => {
  it("creates, lists and reads an opportunity", async () => {
    const fixture = createOpportunityFixture("opp-api")
    const createResponse = await createOpportunityResponse(
      context.db,
      jsonRequest("/api/opportunities", "POST", fixture)
    )

    expect(createResponse.status).toBe(201)

    const created = opportunityResponseSchema.parse(
      await createResponse.json()
    )

    expect(created.opportunity.opportunity.id).toBe("opp-api")

    const listResponse = await listOpportunitiesResponse(context.db)

    expect(listResponse.status).toBe(200)

    const list = opportunityListResponseSchema.parse(await listResponse.json())

    expect(list.opportunities).toHaveLength(1)

    const getResponse = await getOpportunityResponse(context.db, "opp-api")

    expect(getResponse.status).toBe(200)
  })

  it("returns 404 for an unknown opportunity", async () => {
    const response = await getOpportunityResponse(context.db, "opp-missing")

    expect(response.status).toBe(404)
    expect(await response.json()).toEqual({ error: "Opportunity not found." })
  })

  it("returns 400 for invalid JSON and invalid fields", async () => {
    const malformed = await createOpportunityResponse(
      context.db,
      new Request(`${API_ORIGIN}/api/opportunities`, {
        method: "POST",
        body: "{not json",
      })
    )

    expect(malformed.status).toBe(400)

    const fixture = createOpportunityFixture("opp-invalid")
    const invalid = await createOpportunityResponse(
      context.db,
      jsonRequest("/api/opportunities", "POST", {
        ...fixture,
        opportunity: { ...fixture.opportunity, title: 42 },
      })
    )

    expect(invalid.status).toBe(400)

    const body = errorResponseSchema.parse(await invalid.json())

    expect(body.issues?.some((issue) => issue.path === "opportunity.title")).toBe(
      true
    )
  })

  it("rejects mismatched workflow ids", async () => {
    const fixture = createOpportunityFixture("opp-ids")

    if (!fixture.intakeReview) {
      throw new Error("The fixture must include an intake review.")
    }

    const response = await createOpportunityResponse(
      context.db,
      jsonRequest("/api/opportunities", "POST", {
        ...fixture,
        intakeReview: {
          ...fixture.intakeReview,
          opportunityId: "opp-other",
        },
      })
    )

    expect(response.status).toBe(400)
  })

  it("returns 409 for a duplicate opportunity id", async () => {
    const fixture = createOpportunityFixture("opp-duplicate-api")
    await createOpportunityResponse(
      context.db,
      jsonRequest("/api/opportunities", "POST", fixture)
    )

    const response = await createOpportunityResponse(
      context.db,
      jsonRequest("/api/opportunities", "POST", fixture)
    )

    expect(response.status).toBe(409)
  })

  it("updates an opportunity and rejects ids that do not match the URL", async () => {
    const fixture = createOpportunityFixture("opp-put")
    await createOpportunityResponse(
      context.db,
      jsonRequest("/api/opportunities", "POST", fixture)
    )

    const updateResponse = await updateOpportunityResponse(
      context.db,
      "opp-put",
      jsonRequest("/api/opportunities/opp-put", "PUT", {
        ...fixture,
        opportunity: { ...fixture.opportunity, stage: "Assessment" },
      })
    )

    expect(updateResponse.status).toBe(200)

    const updated = opportunityResponseSchema.parse(await updateResponse.json())

    expect(updated.opportunity.opportunity.stage).toBe("Assessment")

    const mismatch = await updateOpportunityResponse(
      context.db,
      "opp-put",
      jsonRequest("/api/opportunities/opp-put", "PUT", {
        ...fixture,
        opportunity: { ...fixture.opportunity, id: "opp-other" },
      })
    )

    expect(mismatch.status).toBe(400)

    const missing = await updateOpportunityResponse(
      context.db,
      "opp-missing",
      jsonRequest(
        "/api/opportunities/opp-missing",
        "PUT",
        createOpportunityFixture("opp-missing")
      )
    )

    expect(missing.status).toBe(404)
  })

  it("rejects a stage change that the workflow rules do not allow", async () => {
    const fixture = createOpportunityFixture("opp-bad-stage")
    await createOpportunityResponse(
      context.db,
      jsonRequest("/api/opportunities", "POST", fixture)
    )

    const response = await updateOpportunityResponse(
      context.db,
      "opp-bad-stage",
      jsonRequest("/api/opportunities/opp-bad-stage", "PUT", {
        ...fixture,
        opportunity: { ...fixture.opportunity, stage: "Qualification" },
      })
    )

    expect(response.status).toBe(409)
    expect(await response.json()).toEqual({
      error: "The stage cannot change from Intake to Qualification.",
    })
  })

  it("rejects a recorded submission without the required approvals", async () => {
    const fixture = createOpportunityFixture("opp-blocked-record")
    await createOpportunityResponse(
      context.db,
      jsonRequest("/api/opportunities", "POST", fixture)
    )

    if (!fixture.submission) {
      throw new Error("The fixture must include a submission record.")
    }

    const response = await updateOpportunityResponse(
      context.db,
      "opp-blocked-record",
      jsonRequest("/api/opportunities/opp-blocked-record", "PUT", {
        ...fixture,
        opportunity: {
          ...fixture.opportunity,
          stage: "Submitted",
          readiness: 100,
        },
        submission: {
          ...fixture.submission,
          readyMarkedAt: "2026-01-07",
          submission: {
            submissionMethod: "Physical submission",
            submittedBy: "Amina Okonkwo",
            submissionDate: "2026-01-08",
            submissionTime: "10:00",
            receivingOfficer: "Receiving officer",
            acknowledgementNumber: "ACK-001",
            submissionNotes: "",
            receiptFilename: "",
            photographFilename: "",
            recordedAt: "2026-01-08",
          },
        },
      })
    )

    expect(response.status).toBe(409)

    const body = errorResponseSchema.parse(await response.json())

    expect(body.error).toContain("The submission is not ready.")
  })

  it("rejects a ready submission that the readiness rules block", async () => {
    const fixture = createOpportunityFixture("opp-blocked-submit")
    await createOpportunityResponse(
      context.db,
      jsonRequest("/api/opportunities", "POST", fixture)
    )

    if (!fixture.submission) {
      throw new Error("The fixture must include a submission record.")
    }

    const response = await updateOpportunityResponse(
      context.db,
      "opp-blocked-submit",
      jsonRequest("/api/opportunities/opp-blocked-submit", "PUT", {
        ...fixture,
        opportunity: {
          ...fixture.opportunity,
          stage: "Ready to Submit",
          readiness: 90,
        },
        submission: {
          ...fixture.submission,
          readyMarkedAt: "2026-01-07",
        },
      })
    )

    expect(response.status).toBe(409)

    const body = errorResponseSchema.parse(await response.json())

    expect(body.error).toContain("The submission is not ready.")
    expect(body.error).toContain("Technical Approval is Pending.")
  })

  it("accepts a ready submission when every gate is complete", async () => {
    const fixture = createOpportunityFixture("opp-ready-submit")
    await createOpportunityResponse(
      context.db,
      jsonRequest("/api/opportunities", "POST", fixture)
    )

    const response = await updateOpportunityResponse(
      context.db,
      "opp-ready-submit",
      jsonRequest("/api/opportunities/opp-ready-submit", "PUT", {
        ...fixture,
        opportunity: {
          ...fixture.opportunity,
          stage: "Ready to Submit",
          readiness: 90,
        },
        submission: {
          ...createReadySubmissionFixture("opp-ready-submit"),
          readyMarkedAt: "2026-01-07",
        },
      })
    )

    expect(response.status).toBe(200)

    const updated = opportunityResponseSchema.parse(await response.json())

    expect(updated.opportunity.opportunity.stage).toBe("Ready to Submit")
    expect(updated.opportunity.submission?.readyMarkedAt).toBe("2026-01-07")
  })

  it("deletes an opportunity and then returns 404", async () => {
    const fixture = createOpportunityFixture("opp-delete")
    await createOpportunityResponse(
      context.db,
      jsonRequest("/api/opportunities", "POST", fixture)
    )

    const deleteResponse = await deleteOpportunityResponse(
      context.db,
      "opp-delete"
    )

    expect(deleteResponse.status).toBe(204)
    expect(
      (await getOpportunityResponse(context.db, "opp-delete")).status
    ).toBe(404)
    expect(
      (await deleteOpportunityResponse(context.db, "opp-delete")).status
    ).toBe(404)
  })
})

describe("compliance document API handlers", () => {
  it("creates, lists and reads a compliance document", async () => {
    const fixture = createComplianceDocumentFixture()
    const createResponse = await createComplianceDocumentResponse(
      context.db,
      jsonRequest("/api/compliance-documents", "POST", fixture)
    )

    expect(createResponse.status).toBe(201)

    const created = complianceDocumentResponseSchema.parse(
      await createResponse.json()
    )

    expect(created.document.id).toBe("cac-status-report")

    const listResponse = await listComplianceDocumentsResponse(context.db)

    expect(listResponse.status).toBe(200)

    const list = complianceDocumentListResponseSchema.parse(
      await listResponse.json()
    )

    expect(list.documents).toHaveLength(1)

    const getResponse = await getComplianceDocumentResponse(
      context.db,
      "cac-status-report"
    )

    expect(getResponse.status).toBe(200)
  })

  it("replaces a document of the same type with 200", async () => {
    const fixture = createComplianceDocumentFixture()
    await createComplianceDocumentResponse(
      context.db,
      jsonRequest("/api/compliance-documents", "POST", fixture)
    )

    const response = await createComplianceDocumentResponse(
      context.db,
      jsonRequest("/api/compliance-documents", "POST", {
        ...fixture,
        notes: "Replacement evidence.",
      })
    )

    expect(response.status).toBe(200)

    const document = complianceDocumentResponseSchema.parse(
      await response.json()
    )

    expect(document.document.notes).toBe("Replacement evidence.")
  })

  it("returns 400 for an unknown document type", async () => {
    const response = await createComplianceDocumentResponse(
      context.db,
      jsonRequest("/api/compliance-documents", "POST", {
        ...createComplianceDocumentFixture(),
        documentType: "Not a real document type",
      })
    )

    expect(response.status).toBe(400)
  })

  it("updates and clears a document", async () => {
    const fixture = createComplianceDocumentFixture()
    await createComplianceDocumentResponse(
      context.db,
      jsonRequest("/api/compliance-documents", "POST", fixture)
    )

    const updateResponse = await updateComplianceDocumentResponse(
      context.db,
      "cac-status-report",
      jsonRequest("/api/compliance-documents/cac-status-report", "PUT", {
        ...fixture,
        documentName: "CAC Status Report 2026",
      })
    )

    expect(updateResponse.status).toBe(200)

    const updated = complianceDocumentResponseSchema.parse(
      await updateResponse.json()
    )

    expect(updated.document.documentName).toBe("CAC Status Report 2026")

    const deleteResponse = await deleteComplianceDocumentResponse(
      context.db,
      "cac-status-report"
    )

    expect(deleteResponse.status).toBe(204)

    const cleared = await getComplianceDocumentResponse(
      context.db,
      "cac-status-report"
    )

    expect(cleared.status).toBe(200)

    const clearedDocument = complianceDocumentResponseSchema.parse(
      await cleared.json()
    )

    expect(clearedDocument.document.fileName).toBeNull()
  })

  it("returns 404 for unknown document updates and deletes", async () => {
    const fixture = createComplianceDocumentFixture()

    expect(
      (
        await getComplianceDocumentResponse(context.db, "missing-document")
      ).status
    ).toBe(404)
    expect(
      (
        await updateComplianceDocumentResponse(
          context.db,
          "missing-document",
          jsonRequest("/api/compliance-documents/missing-document", "PUT", fixture)
        )
      ).status
    ).toBe(404)
    expect(
      (
        await deleteComplianceDocumentResponse(context.db, "missing-document")
      ).status
    ).toBe(404)
  })
})

describe("health handler", () => {
  it("returns 200 when the database answers select 1", async () => {
    const response = await healthResponse(context.db)

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ status: "ok", db: "ok" })
  })

  it("returns 503 when the database is unavailable", async () => {
    const failing = await createTestDatabase()

    await failing.client.close()

    const response = await healthResponse(failing.db)

    expect(response.status).toBe(503)
    expect(await response.json()).toEqual({ status: "error", db: "error" })
  })
})
