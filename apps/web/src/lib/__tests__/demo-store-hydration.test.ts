import { describe, expect, it } from "vitest"

import {
  createDefaultDemoOpportunityState,
  demoOpportunityStoreKey,
  parseStoredOpportunityState,
} from "@/lib/demo-opportunity-store"
import {
  createDefaultDemoComplianceState,
  demoComplianceStoreKey,
  parseStoredComplianceState,
} from "@/lib/demo-compliance-store"
import { createLocalOpportunityRepository } from "@/lib/data/local-opportunity-repository"
import { createLocalComplianceDocumentRepository } from "@/lib/data/local-compliance-repository"

describe("opportunity localStorage validation", () => {
  it("rejects malformed JSON", () => {
    expect(parseStoredOpportunityState("{not json")).toBeNull()
    expect(parseStoredOpportunityState("[]")).toBeNull()
    expect(parseStoredOpportunityState('{"opportunities":[]}')).toBeNull()
  })

  it("keeps valid records and drops records with invalid values", () => {
    const defaults = createDefaultDemoOpportunityState()
    const invalidOpportunity = {
      ...defaults.opportunities[1],
      id: "opp-invalid-category",
      category: "Not a real category",
    }
    const validOpportunity = {
      ...defaults.opportunities[1],
      id: "opp-valid-local",
      title: "Locally added opportunity",
    }
    const state = {
      ...defaults,
      opportunities: [...defaults.opportunities, invalidOpportunity, validOpportunity],
    }

    const parsed = parseStoredOpportunityState(JSON.stringify(state))

    expect(parsed).not.toBeNull()
    expect(
      parsed?.opportunities.some(
        (opportunity) => opportunity.id === "opp-valid-local"
      )
    ).toBe(true)
    expect(
      parsed?.opportunities.some(
        (opportunity) => opportunity.id === "opp-invalid-category"
      )
    ).toBe(false)
  })

  it("fills workflow defaults for a newly stored opportunity", () => {
    const defaults = createDefaultDemoOpportunityState()
    const opportunity = {
      ...defaults.opportunities[1],
      id: "opp-new-workflow",
      title: "New workflow opportunity",
    }
    const parsed = parseStoredOpportunityState(
      JSON.stringify({
        ...defaults,
        opportunities: [...defaults.opportunities, opportunity],
      })
    )

    expect(
      parsed?.assessments.some(
        (assessment) => assessment.opportunityId === "opp-new-workflow"
      )
    ).toBe(true)
    expect(
      parsed?.submissions.some(
        (submission) => submission.opportunityId === "opp-new-workflow"
      )
    ).toBe(true)
  })

  it("restores the default seed when stored data is corrupt", () => {
    const parsed = parseStoredOpportunityState("{}")

    expect(parsed).toBeNull()
  })
})

describe("compliance localStorage validation", () => {
  it("parses a valid document store and keeps all document types", () => {
    const defaults = createDefaultDemoComplianceState()
    const parsed = parseStoredComplianceState(JSON.stringify(defaults))

    expect(parsed?.documents).toHaveLength(defaults.documents.length)
    expect(
      parsed?.documents.every(
        (document) => document.fileName !== undefined
      )
    ).toBe(true)
  })

  it("rejects malformed JSON and normalizes invalid document records", () => {
    expect(parseStoredComplianceState("oops")).toBeNull()

    const defaults = createDefaultDemoComplianceState()
    const corrupt = {
      version: 1,
      documents: [{ ...defaults.documents[0], fileName: 42 }],
    }
    const parsed = parseStoredComplianceState(JSON.stringify(corrupt))

    expect(parsed?.documents).toHaveLength(defaults.documents.length)
  })
})

describe("local opportunity repository hydration", () => {
  it("loads stored records and persists new opportunities", async () => {
    const defaults = createDefaultDemoOpportunityState()
    const storedOpportunity = {
      ...defaults.opportunities[1],
      id: "opp-hydrated",
      title: "Hydrated opportunity",
    }

    window.localStorage.setItem(
      demoOpportunityStoreKey,
      JSON.stringify({
        ...defaults,
        opportunities: [...defaults.opportunities, storedOpportunity],
      })
    )

    const repository = createLocalOpportunityRepository()
    await repository.initialize()

    expect((await repository.get("opp-hydrated"))?.title).toBe(
      "Hydrated opportunity"
    )

    await repository.create({
      ...storedOpportunity,
      id: "opp-created",
      title: "Created after hydration",
    })

    expect(
      (await repository.list()).some(
        (opportunity) => opportunity.id === "opp-created"
      )
    ).toBe(true)

    const stored = window.localStorage.getItem(demoOpportunityStoreKey)
    const parsed: unknown = stored ? JSON.parse(stored) : null

    expect(
      typeof parsed === "object" &&
        parsed !== null &&
        "opportunities" in parsed &&
        Array.isArray(parsed.opportunities) &&
        parsed.opportunities.some(
          (opportunity: unknown) =>
            typeof opportunity === "object" &&
            opportunity !== null &&
            "id" in opportunity &&
            opportunity.id === "opp-created"
        )
    ).toBe(true)
  })

  it("returns null for an unknown opportunity", async () => {
    const repository = createLocalOpportunityRepository()
    await repository.initialize()

    expect(await repository.get("opp-does-not-exist")).toBeNull()
  })
})

describe("local compliance repository hydration", () => {
  it("loads stored document notes and repairs missing document types", async () => {
    const defaults = createDefaultDemoComplianceState()
    const custom = {
      ...defaults.documents[0],
      notes: "Hydrated compliance note",
    }

    window.localStorage.setItem(
      demoComplianceStoreKey,
      JSON.stringify({ version: 1, documents: [custom] })
    )

    const repository = createLocalComplianceDocumentRepository()
    await repository.initialize()
    const documents = await repository.list()

    expect(documents).toHaveLength(defaults.documents.length)
    expect(
      documents.find((document) => document.id === custom.id)?.notes
    ).toBe("Hydrated compliance note")
  })
})
