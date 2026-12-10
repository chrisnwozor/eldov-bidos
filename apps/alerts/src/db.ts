import { Pool } from "pg"
import { z } from "zod"

import type { ExpiryTrackedDocument } from "compliance-rules"

/**
 * Read-only access to the existing `compliance_documents` table.
 *
 * The job never writes and never runs migrations. It takes a small queryable
 * interface so the test suite can run the exact SQL against in-process Postgres
 * (PGlite).
 */

export type SqlQueryable = {
  query: (sql: string) => Promise<{ rows: unknown[] }>
}

export type DatabaseSettings = {
  databaseUrl: string
  databaseSsl: boolean
}

const complianceDocumentRowSchema = z.object({
  id: z.string().min(1),
  document_name: z.string(),
  document_type: z.string(),
  expiry_date: z.string().nullable(),
  file_name: z.string().nullable(),
  review_state: z.string().nullable(),
})

type ComplianceDocumentRow = z.infer<typeof complianceDocumentRowSchema>

/**
 * `to_char` keeps the date a plain `YYYY-MM-DD` string in both node-postgres
 * and PGlite, so the expiry rules always get the same input.
 */
export const complianceDocumentsSql = `
select
  id,
  document_name,
  document_type,
  to_char(expiry_date, 'YYYY-MM-DD') as expiry_date,
  file_name,
  review_state
from compliance_documents
order by document_name asc, id asc
`.trim()

export function createDatabasePool(settings: DatabaseSettings): Pool {
  return new Pool({
    connectionString: settings.databaseUrl,
    application_name: "eldov-bidos-alerts",
    max: 2,
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 10_000,
    ssl: settings.databaseSsl ? { rejectUnauthorized: true } : undefined,
  })
}

export function poolQueryable(pool: Pool): SqlQueryable {
  return {
    query: async (sql: string) => {
      const result = await pool.query(sql)

      return { rows: result.rows }
    },
  }
}

function toTrackedDocument(
  row: ComplianceDocumentRow
): ExpiryTrackedDocument {
  return {
    id: row.id,
    documentName: row.document_name,
    documentType: row.document_type,
    expiryDate: row.expiry_date,
    fileName: row.file_name,
    reviewState: row.review_state === "Under Review" ? "Under Review" : null,
  }
}

export async function readComplianceDocuments(
  database: SqlQueryable
): Promise<ExpiryTrackedDocument[]> {
  const result = await database.query(complianceDocumentsSql)

  return result.rows.map((row, index) => {
    const parsed = complianceDocumentRowSchema.safeParse(row)

    if (!parsed.success) {
      throw new Error(
        `compliance_documents returned a row with an unexpected shape (row ${index + 1}).`
      )
    }

    return toTrackedDocument(parsed.data)
  })
}
