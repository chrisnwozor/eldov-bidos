// @vitest-environment node

import { sql } from "drizzle-orm"
import { afterEach, beforeEach, describe, expect, it } from "vitest"

import {
  archiveOpportunityRecord,
  clearComplianceDocument,
  countComplianceDocuments,
  countOpportunityRecords,
  createOpportunityRecord,
  getComplianceDocument,
  getOpportunityRecord,
  listComplianceDocuments,
  listOpportunityRecords,
  replaceOpportunityRecord,
  updateComplianceDocumentById,
  upsertComplianceDocument,
} from "@/lib/db/repository"
import {
  createComplianceDocumentFixture,
  createOpportunityFixture,
} from "@/test/fixtures"
import { createTestDatabase, type TestDatabase } from "@/test/database"

let context: TestDatabase

beforeEach(async () => {
  context = await createTestDatabase()
})

afterEach(async () => {
  await context.client.close()
})

describe("opportunity repository", () => {
  it("creates and reads an opportunity with nested workflow state", async () => {
    const fixture = createOpportunityFixture("opp-round-trip")
    const created = await createOpportunityRecord(context.db, fixture)

    expect(created?.opportunity.id).toBe("opp-round-trip")

    const fetched = await getOpportunityRecord(context.db, "opp-round-trip")

    expect(fetched).not.toBeNull()
    expect(fetched?.opportunity.title).toBe(fixture.opportunity.title)
    expect(fetched?.intakeReview?.tenderIdentity.tenderTitle).toBe(
      fixture.opportunity.title
    )
    expect(fetched?.complianceReview?.status).toBe("In progress")
    expect(fetched?.assessment?.items[0]?.categoryId).toBe(
      "mandatory-eligibility"
    )
    expect(fetched?.submission?.approvals).toEqual([])
  })

  it("lists active opportunities and ignores unknown ids", async () => {
    await createOpportunityRecord(context.db, createOpportunityFixture("opp-a"))
    await createOpportunityRecord(context.db, createOpportunityFixture("opp-b"))

    const records = await listOpportunityRecords(context.db)

    expect(records.map((record) => record.opportunity.id).sort()).toEqual([
      "opp-a",
      "opp-b",
    ])
    expect(await getOpportunityRecord(context.db, "opp-missing")).toBeNull()
  })

  it("replaces an opportunity and keeps its workflow payload", async () => {
    const fixture = createOpportunityFixture("opp-update")
    await createOpportunityRecord(context.db, fixture)

    const updated = await replaceOpportunityRecord(context.db, {
      ...fixture,
      opportunity: {
        ...fixture.opportunity,
        stage: "Assessment",
        readiness: 20,
        title: "Updated shoreline protection works",
      },
    })

    expect(updated?.opportunity.stage).toBe("Assessment")
    expect(updated?.opportunity.title).toBe("Updated shoreline protection works")
    expect(updated?.intakeReview?.opportunityId).toBe("opp-update")

    const missing = await replaceOpportunityRecord(context.db, {
      ...fixture,
      opportunity: { ...fixture.opportunity, id: "opp-missing" },
    })

    expect(missing).toBeNull()
  })

  it("archives an opportunity and restores it on create", async () => {
    const fixture = createOpportunityFixture("opp-archive")
    await createOpportunityRecord(context.db, fixture)

    expect(await archiveOpportunityRecord(context.db, "opp-archive")).toBe(true)
    expect(await getOpportunityRecord(context.db, "opp-archive")).toBeNull()

    const records = await listOpportunityRecords(context.db)

    expect(records.some((record) => record.opportunity.id === "opp-archive")).toBe(
      false
    )
    expect(await archiveOpportunityRecord(context.db, "opp-archive")).toBe(false)

    const restored = await createOpportunityRecord(context.db, fixture)

    expect(restored?.opportunity.id).toBe("opp-archive")
    expect(await getOpportunityRecord(context.db, "opp-archive")).not.toBeNull()
  })

  it("rejects a duplicate active opportunity id", async () => {
    const fixture = createOpportunityFixture("opp-duplicate")
    await createOpportunityRecord(context.db, fixture)

    expect(await createOpportunityRecord(context.db, fixture)).toBeNull()
    expect(await countOpportunityRecords(context.db)).toBe(1)
  })
})

describe("compliance document repository", () => {
  it("creates and replaces one document per type", async () => {
    const fixture = createComplianceDocumentFixture()
    const first = await upsertComplianceDocument(context.db, fixture)

    expect(first.created).toBe(true)
    expect(first.document.id).toBe("cac-status-report")

    const second = await upsertComplianceDocument(context.db, {
      ...fixture,
      notes: "Updated evidence.",
      expiryDate: "2099-12-31",
    })

    expect(second.created).toBe(false)
    expect(second.document.notes).toBe("Updated evidence.")
    expect(await listComplianceDocuments(context.db)).toHaveLength(1)
    expect(await countComplianceDocuments(context.db)).toBe(1)
  })

  it("snapshots the live document status on write", async () => {
    await upsertComplianceDocument(context.db, createComplianceDocumentFixture())

    const validRow = await context.db.execute<{ status: string }>(
      sql`select status from compliance_documents where id = 'cac-status-report'`
    )

    expect(validRow.rows[0]?.status).toBe("Valid")

    await upsertComplianceDocument(
      context.db,
      createComplianceDocumentFixture({
        documentType: "Company Profile",
        documentName: "Company Profile",
        fileName: null,
        fileType: null,
        expiryDate: null,
      })
    )

    const missingRow = await context.db.execute<{ status: string }>(
      sql`select status from compliance_documents where id = 'company-profile'`
    )

    expect(missingRow.rows[0]?.status).toBe("Missing")
  })

  it("updates a document by id and returns null for unknown ids", async () => {
    const fixture = createComplianceDocumentFixture()
    await upsertComplianceDocument(context.db, fixture)

    const updated = await updateComplianceDocumentById(
      context.db,
      "cac-status-report",
      {
        ...fixture,
        documentName: "CAC Status Report 2026",
        certificateNumber: "CAC/SR/2026/9999",
      }
    )

    expect(updated?.documentName).toBe("CAC Status Report 2026")
    expect(updated?.certificateNumber).toBe("CAC/SR/2026/9999")
    expect(
      await updateComplianceDocumentById(context.db, "missing-document", fixture)
    ).toBeNull()
  })

  it("clears evidence but keeps the vault record", async () => {
    const fixture = createComplianceDocumentFixture()
    await upsertComplianceDocument(context.db, fixture)

    expect(await clearComplianceDocument(context.db, "cac-status-report")).toBe(
      true
    )

    const cleared = await getComplianceDocument(context.db, "cac-status-report")

    expect(cleared).not.toBeNull()
    expect(cleared?.fileName).toBeNull()
    expect(cleared?.fileType).toBeNull()
    expect(cleared?.certificateNumber).toBe("")
    expect(cleared?.expiryDate).toBeNull()
    expect(await clearComplianceDocument(context.db, "missing-document")).toBe(
      false
    )
  })
})
