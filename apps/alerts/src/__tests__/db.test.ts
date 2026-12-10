import { PGlite } from "@electric-sql/pglite"
import { afterEach, beforeEach, describe, expect, it } from "vitest"

import { readComplianceDocuments, type SqlQueryable } from "../db"

let database: PGlite

beforeEach(async () => {
  database = new PGlite()
  await database.exec(`
    create table compliance_documents (
      id text primary key not null,
      document_type text not null,
      document_name text not null,
      category text not null default '',
      certificate_number text not null default '',
      issuing_authority text not null default '',
      issue_date date,
      expiry_date date,
      status text not null default 'Missing',
      notes text not null default '',
      file_name text,
      file_type text,
      review_state text,
      created_at timestamp with time zone not null default now(),
      updated_at timestamp with time zone not null default now()
    );
  `)
})

afterEach(async () => {
  await database.close()
})

function createQueryable(): SqlQueryable {
  return {
    query: async (sql: string) => {
      const result = await database.query<Record<string, unknown>>(sql)

      return { rows: result.rows }
    },
  }
}

describe("readComplianceDocuments", () => {
  it("returns the read-only document shape the expiry rules need", async () => {
    await database.exec(`
      insert into compliance_documents
        (id, document_type, document_name, expiry_date, file_name, review_state)
      values
        ('itf', 'ITF Compliance Certificate', 'ITF Compliance Certificate', '2026-12-17', 'itf.pdf', null),
        ('tax', 'Tax Clearance Certificate', 'FIRS Tax Clearance 2026', null, 'tax.pdf', null),
        ('cac', 'Company Profile', 'Company Profile', '2026-12-05', null, 'Under Review');
    `)

    const documents = await readComplianceDocuments(createQueryable())

    expect(documents).toEqual([
      {
        id: "cac",
        documentName: "Company Profile",
        documentType: "Company Profile",
        expiryDate: "2026-12-05",
        fileName: null,
        reviewState: "Under Review",
      },
      {
        id: "tax",
        documentName: "FIRS Tax Clearance 2026",
        documentType: "Tax Clearance Certificate",
        expiryDate: null,
        fileName: "tax.pdf",
        reviewState: null,
      },
      {
        id: "itf",
        documentName: "ITF Compliance Certificate",
        documentType: "ITF Compliance Certificate",
        expiryDate: "2026-12-17",
        fileName: "itf.pdf",
        reviewState: null,
      },
    ])
  })

  it("keeps the date a YYYY-MM-DD string", async () => {
    await database.exec(`
      insert into compliance_documents
        (id, document_type, document_name, expiry_date)
      values ('tax', 'Tax Clearance Certificate', 'Tax', '2027-01-09');
    `)

    const [document] = await readComplianceDocuments(createQueryable())

    expect(document.expiryDate).toBe("2027-01-09")
  })

  it("returns an empty list for an empty table", async () => {
    await expect(readComplianceDocuments(createQueryable())).resolves.toEqual(
      []
    )
  })

  it("does not change the table", async () => {
    await database.exec(`
      insert into compliance_documents
        (id, document_type, document_name, expiry_date)
      values ('tax', 'Tax Clearance Certificate', 'Tax', '2026-12-05');
    `)

    await readComplianceDocuments(createQueryable())
    await readComplianceDocuments(createQueryable())

    const result = await database.query<{ count: string }>(
      "select count(*)::text as count from compliance_documents"
    )

    expect(result.rows[0]?.count).toBe("1")
  })
})
