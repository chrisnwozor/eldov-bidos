import { beforeEach, describe, expect, it } from "vitest"

import { createLocalOpportunityRepository } from "@/lib/data/local-opportunity-repository"
import {
  createDefaultDemoOpportunityState,
  demoOpportunityStoreKey,
} from "@/lib/demo-opportunity-store"

describe("corrupt opportunity storage recovery", () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it("restores the default seed when stored data is corrupt", async () => {
    window.localStorage.setItem(demoOpportunityStoreKey, "{not-json")

    const repository = createLocalOpportunityRepository()
    await repository.initialize()
    const opportunities = await repository.list()

    expect(opportunities).toHaveLength(
      createDefaultDemoOpportunityState().opportunities.length
    )
    expect(opportunities.length).toBeGreaterThan(0)
  })
})
