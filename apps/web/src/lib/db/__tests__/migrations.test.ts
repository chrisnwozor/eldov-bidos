// @vitest-environment node

import { sql } from "drizzle-orm"
import { migrate } from "drizzle-orm/pglite/migrator"
import { afterAll, beforeAll, describe, expect, it } from "vitest"

import { resolveMigrationsFolder } from "@/lib/db/migrations"
import { createTestDatabase, type TestDatabase } from "@/test/database"

let context: TestDatabase

beforeAll(async () => {
  context = await createTestDatabase()
})

afterAll(async () => {
  await context.client.close()
})

describe("database migrations", () => {
  it("creates the business tables", async () => {
    const result = await context.db.execute<{ table_name: string }>(
      sql`select table_name from information_schema.tables where table_schema = 'public' order by table_name`
    )
    const tableNames = result.rows.map((row) => row.table_name)

    expect(tableNames).toContain("opportunities")
    expect(tableNames).toContain("compliance_documents")
    expect(tableNames).toContain("suppliers")
    expect(tableNames).toContain("opportunity_suppliers")
    expect(tableNames).toContain("contracts")
    expect(tableNames).toContain("contract_milestones")
    expect(tableNames).toContain("audit_events")
  })

  it("stores audit events in short text columns", async () => {
    const result = await context.db.execute<{
      column_name: string
      data_type: string
    }>(
      sql`select column_name, data_type from information_schema.columns where table_schema = 'public' and table_name = 'audit_events'`
    )
    const typesByColumn = new Map(
      result.rows.map((row) => [row.column_name, row.data_type])
    )

    expect(typesByColumn.get("id")).toBe("text")
    expect(typesByColumn.get("occurred_at")).toBe("timestamp with time zone")
    expect(typesByColumn.get("actor_email")).toBe("text")
    expect(typesByColumn.get("action")).toBe("text")
    expect(typesByColumn.get("entity_type")).toBe("text")
    expect(typesByColumn.get("entity_id")).toBe("text")
    expect(typesByColumn.get("entity_label")).toBe("text")
    expect(typesByColumn.get("summary")).toBe("text")
    expect(typesByColumn.has("payload")).toBe(false)
  })

  it("stores supplier fields in normal columns", async () => {
    const result = await context.db.execute<{
      column_name: string
      data_type: string
    }>(
      sql`select column_name, data_type from information_schema.columns where table_schema = 'public' and table_name = 'suppliers'`
    )
    const typesByColumn = new Map(
      result.rows.map((row) => [row.column_name, row.data_type])
    )

    expect(typesByColumn.get("name")).toBe("text")
    expect(typesByColumn.get("category")).toBe("text")
    expect(typesByColumn.get("status")).toBe("text")
    expect(typesByColumn.get("rating")).toBe("integer")
    expect(typesByColumn.get("registration_number")).toBe("text")
  })

  it("stores contract money as integer minor units", async () => {
    const contractColumns = await context.db.execute<{
      column_name: string
      data_type: string
    }>(
      sql`select column_name, data_type from information_schema.columns where table_schema = 'public' and table_name = 'contracts'`
    )
    const contractTypes = new Map(
      contractColumns.rows.map((row) => [row.column_name, row.data_type])
    )

    expect(contractTypes.get("value_minor")).toBe("bigint")
    expect(contractTypes.get("currency")).toBe("text")
    expect(contractTypes.get("start_date")).toBe("date")
    expect(contractTypes.get("end_date")).toBe("date")
    expect(contractTypes.get("status")).toBe("text")
    expect(contractTypes.get("opportunity_id")).toBe("text")

    const milestoneColumns = await context.db.execute<{
      column_name: string
      data_type: string
    }>(
      sql`select column_name, data_type from information_schema.columns where table_schema = 'public' and table_name = 'contract_milestones'`
    )
    const milestoneTypes = new Map(
      milestoneColumns.rows.map((row) => [row.column_name, row.data_type])
    )

    expect(milestoneTypes.get("amount_minor")).toBe("bigint")
    expect(milestoneTypes.get("due_date")).toBe("date")
    expect(milestoneTypes.get("paid_date")).toBe("date")
    expect(milestoneTypes.get("status")).toBe("text")
    expect(milestoneTypes.get("contract_id")).toBe("text")
  })

  it("uses normal columns for filter fields and JSONB for workflow state", async () => {
    const result = await context.db.execute<{
      column_name: string
      data_type: string
    }>(
      sql`select column_name, data_type from information_schema.columns where table_schema = 'public' and table_name = 'opportunities'`
    )
    const typesByColumn = new Map(
      result.rows.map((row) => [row.column_name, row.data_type])
    )

    expect(typesByColumn.get("title")).toBe("text")
    expect(typesByColumn.get("stage")).toBe("text")
    expect(typesByColumn.get("deadline")).toBe("date")
    expect(typesByColumn.get("owner")).toBe("text")
    expect(typesByColumn.get("status")).toBe("text")
    expect(typesByColumn.get("created_at")).toBe("timestamp with time zone")
    expect(typesByColumn.get("updated_at")).toBe("timestamp with time zone")
    expect(typesByColumn.get("intake_review")).toBe("jsonb")
    expect(typesByColumn.get("assessment")).toBe("jsonb")
    expect(typesByColumn.get("submission")).toBe("jsonb")
  })

  it("stores an expiry date and a status on compliance documents", async () => {
    const result = await context.db.execute<{
      column_name: string
      data_type: string
    }>(
      sql`select column_name, data_type from information_schema.columns where table_schema = 'public' and table_name = 'compliance_documents'`
    )
    const typesByColumn = new Map(
      result.rows.map((row) => [row.column_name, row.data_type])
    )

    expect(typesByColumn.get("expiry_date")).toBe("date")
    expect(typesByColumn.get("status")).toBe("text")
  })

  it("records applied migrations in the drizzle journal", async () => {
    const result = await context.db.execute<{ count: number }>(
      sql`select count(*)::int as count from drizzle.__drizzle_migrations`
    )

    expect(result.rows[0]?.count).toBeGreaterThan(0)
  })

  it("is idempotent when it runs again", async () => {
    const before = await context.db.execute<{ count: number }>(
      sql`select count(*)::int as count from drizzle.__drizzle_migrations`
    )

    await migrate(context.pgliteDb, {
      migrationsFolder: context.migrationsFolder,
    })

    const after = await context.db.execute<{ count: number }>(
      sql`select count(*)::int as count from drizzle.__drizzle_migrations`
    )

    expect(after.rows[0]?.count).toBe(before.rows[0]?.count)
  })

  it("finds the generated SQL folder from the app root", () => {
    expect(resolveMigrationsFolder()).toContain("drizzle")
  })
})
