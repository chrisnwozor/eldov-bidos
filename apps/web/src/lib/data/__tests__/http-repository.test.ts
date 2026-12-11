// @vitest-environment node

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import type { OpportunityRecord } from "@/lib/api/schemas"
import {
  createHttpComplianceDocumentRepository,
  createHttpOpportunityRepository,
} from "@/lib/data/http-repository"
import { riversStateTenderOpportunityId } from "@/lib/mock-data"
import {
  createComplianceDocumentFixture,
  createOpportunityFixture,
} from "@/test/fixtures"

type RecordedCall = {
  url: string
  method: string
  body: string | null
}

let calls: RecordedCall[]
let handler: (call: RecordedCall) => Response | Promise<Response>

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  })
}

function notFound(): Response {
  return jsonResponse({ error: "Not found." }, 404)
}

function echoOpportunity(call: RecordedCall): Response {
  if (!call.body) {
    throw new Error("Expected a request body.")
  }

  return jsonResponse({ opportunity: JSON.parse(call.body) as OpportunityRecord })
}

function lastBody(): OpportunityRecord {
  const body = calls[calls.length - 1]?.body

  if (!body) {
    throw new Error("Expected the last request to have a body.")
  }

  return JSON.parse(body) as OpportunityRecord
}

beforeEach(() => {
  calls = []
  handler = () => notFound()
  vi.stubGlobal(
    "fetch",
    async (input: string | URL | Request, init?: RequestInit) => {
      const call: RecordedCall = {
        url: String(input),
        method: init?.method ?? "GET",
        body: typeof init?.body === "string" ? init.body : null,
      }

      calls.push(call)

      return handler(call)
    }
  )
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe("HTTP opportunity repository", () => {
  it("returns stable server snapshots", () => {
    const repository = createHttpOpportunityRepository()

    expect(repository.getServerSnapshot()).toBe(
      repository.getServerSnapshot()
    )
    expect(repository.getServerSnapshot().opportunities).toEqual([])
  })

  it("loads opportunities from the API", async () => {
    const fixture = createOpportunityFixture("opp-http")
    handler = () => jsonResponse({ opportunities: [fixture] })

    const repository = createHttpOpportunityRepository()

    await repository.initialize()

    expect(repository.getIsHydrated()).toBe(true)
    expect((await repository.list()).map((item) => item.id)).toEqual([
      "opp-http",
    ])
    expect((await repository.get("opp-http"))?.title).toBe(
      fixture.opportunity.title
    )
    expect(calls).toHaveLength(2)
    expect(calls[1]?.url).toContain("status=archived")
  })

  it("loads archived records and restores one", async () => {
    const activeFixture = createOpportunityFixture("opp-http-active")
    const archivedFixture = createOpportunityFixture("opp-http-archived")
    handler = (call) => {
      if (call.method === "GET" && call.url.includes("status=archived")) {
        return jsonResponse({ opportunities: [archivedFixture] })
      }

      if (call.method === "GET") {
        return jsonResponse({ opportunities: [activeFixture] })
      }

      if (call.method === "POST" && call.url.includes("/restore")) {
        return jsonResponse({ opportunity: archivedFixture })
      }

      return notFound()
    }

    const repository = createHttpOpportunityRepository()

    await repository.initialize()

    expect((await repository.listArchived()).map((item) => item.id)).toEqual([
      "opp-http-archived",
    ])

    const restored = await repository.restore("opp-http-archived")

    expect(restored?.id).toBe("opp-http-archived")
    expect(await repository.listArchived()).toEqual([])
    expect((await repository.list()).map((item) => item.id)).toContain(
      "opp-http-archived"
    )
  })

  it("posts a new opportunity without workflow records", async () => {
    const fixture = createOpportunityFixture("opp-http-create")
    handler = (call) => {
      if (call.method === "GET") {
        return jsonResponse({ opportunities: [] })
      }

      if (call.method === "POST") {
        return jsonResponse({ opportunity: fixture }, 201)
      }

      return notFound()
    }

    const repository = createHttpOpportunityRepository()

    await repository.initialize()
    const created = await repository.create(fixture.opportunity)

    expect(created.id).toBe("opp-http-create")
    expect(calls[2]?.method).toBe("POST")
    expect(calls[2]?.url).toContain("/api/opportunities")

    const body = lastBody()

    expect(body.intakeReview).toBeNull()
    expect(body.assessment).toBeNull()
    expect((await repository.list()).map((item) => item.id)).toEqual([
      "opp-http-create",
    ])
  })

  it("keeps nested workflow state when it updates an opportunity", async () => {
    const fixture = createOpportunityFixture("opp-http-update")
    handler = (call) => {
      if (call.method === "GET") {
        return jsonResponse({ opportunities: [fixture] })
      }

      if (call.method === "PUT") {
        return echoOpportunity(call)
      }

      return notFound()
    }

    const repository = createHttpOpportunityRepository()

    await repository.initialize()
    const updated = await repository.update({
      ...fixture.opportunity,
      title: "Renamed opportunity",
    })

    expect(updated.title).toBe("Renamed opportunity")
    expect(lastBody().intakeReview?.opportunityId).toBe("opp-http-update")
    expect(lastBody().assessment?.opportunityId).toBe("opp-http-update")
    expect(lastBody().submission?.opportunityId).toBe("opp-http-update")
  })

  it("reads a cold record before it updates, then falls back to POST on 404", async () => {
    const fixture = createOpportunityFixture("opp-http-cold")
    handler = (call) => {
      if (call.method === "GET" && call.url.endsWith("/api/opportunities")) {
        return jsonResponse({ opportunities: [] })
      }

      if (call.method === "GET") {
        return notFound()
      }

      if (call.method === "PUT") {
        return notFound()
      }

      if (call.method === "POST") {
        return jsonResponse({ opportunity: fixture }, 201)
      }

      return notFound()
    }

    const repository = createHttpOpportunityRepository()

    await repository.initialize()
    await repository.update(fixture.opportunity)

    expect(calls.map((call) => call.method)).toEqual([
      "GET",
      "GET",
      "GET",
      "PUT",
      "POST",
    ])
  })

  it("saves a workflow decision through the record PUT", async () => {
    const fixture = createOpportunityFixture("opp-http-decision")
    handler = (call) => {
      if (call.method === "GET") {
        return jsonResponse({ opportunities: [fixture] })
      }

      if (call.method === "PUT") {
        return echoOpportunity(call)
      }

      return notFound()
    }

    const repository = createHttpOpportunityRepository()

    await repository.initialize()
    await repository.saveAssessmentDecision("opp-http-decision", {
      status: "Pursue",
      reason: "Strong fit.",
      decisionMaker: "Amina Okonkwo",
      decisionDate: "2026-12-10",
    })

    const body = lastBody()

    expect(body.assessment?.decision.status).toBe("Pursue")
    expect(body.opportunity.stage).toBe("Preparation")
    expect(
      repository.getSnapshot().assessments[0]?.decision.status
    ).toBe("Pursue")
  })

  it("keeps workflow state when the demo tender is uploaded again", async () => {
    const fixture = createOpportunityFixture(riversStateTenderOpportunityId)
    handler = (call) => {
      if (call.method === "GET") {
        return jsonResponse({ opportunities: [fixture] })
      }

      if (call.method === "PUT") {
        return echoOpportunity(call)
      }

      return notFound()
    }

    const repository = createHttpOpportunityRepository()

    await repository.initialize()
    await repository.stageTenderUpload({
      source: "BPP Procurement Portal",
      fileName: "replacement-tender.pdf",
    })

    const body = lastBody()

    expect(body.opportunity.id).toBe(riversStateTenderOpportunityId)
    expect(body.intakeReview?.document.fileName).toBe(
      "replacement-tender.pdf"
    )
    expect(body.assessment?.opportunityId).toBe(riversStateTenderOpportunityId)
    expect(body.submission?.opportunityId).toBe(riversStateTenderOpportunityId)
    expect(body.complianceReview?.opportunityId).toBe(
      riversStateTenderOpportunityId
    )
  })

  it("deletes an opportunity and removes it from the snapshot", async () => {
    const fixture = createOpportunityFixture("opp-http-delete")
    handler = (call) => {
      if (call.method === "GET") {
        return jsonResponse({ opportunities: [fixture] })
      }

      if (call.method === "DELETE") {
        return new Response(null, { status: 204 })
      }

      return notFound()
    }

    const repository = createHttpOpportunityRepository()

    await repository.initialize()
    await repository.delete("opp-http-delete")

    expect(await repository.list()).toEqual([])
    expect(calls.some((call) => call.method === "DELETE")).toBe(true)
  })
})

describe("HTTP compliance document repository", () => {
  const document = {
    ...createComplianceDocumentFixture(),
    id: "cac-status-report",
    reviewState: null,
    lastUpdated: "2026-12-10",
    createdAt: "2026-12-10",
  }

  it("returns stable server snapshots", () => {
    const repository = createHttpComplianceDocumentRepository()

    expect(repository.getServerSnapshot()).toBe(
      repository.getServerSnapshot()
    )
    expect(repository.getStorageErrorServer()).toBeNull()
  })

  it("loads, creates and updates documents", async () => {
    handler = (call) => {
      if (call.method === "GET") {
        return jsonResponse({ documents: [document] })
      }

      if (call.method === "POST") {
        return jsonResponse({ document }, 201)
      }

      if (call.method === "PUT") {
        return jsonResponse({
          document: {
            ...document,
            ...(JSON.parse(call.body ?? "{}") as Record<string, unknown>),
          },
        })
      }

      return notFound()
    }

    const repository = createHttpComplianceDocumentRepository()

    await repository.initialize()

    expect(await repository.list()).toHaveLength(1)

    const created = await repository.create(
      createComplianceDocumentFixture({ notes: "Created through HTTP." })
    )

    expect(created.id).toBe("cac-status-report")

    const updated = await repository.update(
      "cac-status-report",
      createComplianceDocumentFixture({ notes: "Updated through HTTP." })
    )

    expect(updated.notes).toBe("Updated through HTTP.")
  })

  it("reloads the list after a delete", async () => {
    let deleted = false
    handler = (call) => {
      if (call.method === "GET") {
        return jsonResponse({ documents: deleted ? [] : [document] })
      }

      if (call.method === "DELETE") {
        deleted = true

        return new Response(null, { status: 204 })
      }

      return notFound()
    }

    const repository = createHttpComplianceDocumentRepository()

    await repository.initialize()
    await repository.delete("cac-status-report")

    expect(await repository.list()).toEqual([])
  })

  it("records a generic load error when the API fails", async () => {
    handler = () => jsonResponse({ error: "Internal server error." }, 500)

    const repository = createHttpComplianceDocumentRepository()

    await repository.initialize()

    expect(repository.getIsHydrated()).toBe(true)
    expect(repository.getStorageError()).toContain("Could not load")
    expect(repository.getStorageError()).not.toContain("500")
  })
})
