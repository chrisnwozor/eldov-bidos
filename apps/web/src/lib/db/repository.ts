import { and, count, eq } from "drizzle-orm"

import type { Database } from "@/lib/db/client"
import {
  complianceDocuments,
  opportunities,
  type ComplianceDocumentRow,
  type OpportunityRow,
} from "@/lib/db/schema"
import type {
  ComplianceDocumentInput,
  ComplianceDocumentRecord,
} from "@/lib/demo-compliance-store"
import { getComplianceDocumentStatus } from "@/lib/compliance-expiry"
import type { Opportunity } from "@/lib/mock-data"
import type {
  ComplianceDocumentInputPayload,
  OpportunityRecord,
} from "@/lib/api/schemas"

/**
 * Database repository functions.
 *
 * Route handlers use these functions. They take an explicit database handle so
 * the tests can run them against an in-process Postgres (PGlite) without a
 * network, and so a caller never reaches into a module-level connection.
 */

function toDateInputValue(date: Date): string {
  const year = date.getFullYear()
  const month = `${date.getMonth() + 1}`.padStart(2, "0")
  const day = `${date.getDate()}`.padStart(2, "0")

  return `${year}-${month}-${day}`
}

export function createDocumentId(documentType: string): string {
  return documentType
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
}

function toOpportunityValues(record: OpportunityRecord) {
  const opportunity = record.opportunity

  return {
    id: opportunity.id,
    reference: opportunity.reference,
    title: opportunity.title,
    agency: opportunity.agency,
    lotNumber: opportunity.lotNumber ?? null,
    category: opportunity.category,
    source: opportunity.source,
    publicationDate: opportunity.publicationDate,
    deadline: opportunity.deadline ?? null,
    submittedAt: opportunity.submittedAt ?? null,
    stage: opportunity.stage,
    readiness: opportunity.readiness,
    owner: opportunity.owner,
    estimatedValue: opportunity.estimatedValue,
    currency: opportunity.currency,
    valueLabel: opportunity.value,
    location: opportunity.location,
    description: opportunity.description,
    uploadedFileName: opportunity.uploadedFileName ?? null,
    isTemporary: opportunity.isTemporary ?? false,
    intakeReview: record.intakeReview,
    complianceReview: record.complianceReview,
    assessment: record.assessment,
    submission: record.submission,
  }
}

export function rowToOpportunityRecord(row: OpportunityRow): OpportunityRecord {
  const opportunity: Opportunity = {
    id: row.id,
    reference: row.reference,
    title: row.title,
    agency: row.agency,
    category: row.category,
    source: row.source,
    publicationDate: row.publicationDate,
    stage: row.stage,
    readiness: row.readiness,
    owner: row.owner,
    estimatedValue: row.estimatedValue,
    currency: row.currency,
    value: row.valueLabel,
    location: row.location,
    lastUpdated: toDateInputValue(row.updatedAt),
    description: row.description,
    ...(row.lotNumber ? { lotNumber: row.lotNumber } : {}),
    ...(row.deadline ? { deadline: row.deadline } : {}),
    ...(row.submittedAt ? { submittedAt: row.submittedAt } : {}),
    ...(row.uploadedFileName ? { uploadedFileName: row.uploadedFileName } : {}),
    ...(row.isTemporary ? { isTemporary: true } : {}),
  }

  return {
    opportunity,
    intakeReview: row.intakeReview ?? null,
    complianceReview: row.complianceReview ?? null,
    assessment: row.assessment ?? null,
    submission: row.submission ?? null,
  }
}

export async function listOpportunityRecords(
  db: Database
): Promise<OpportunityRecord[]> {
  const rows = await db
    .select()
    .from(opportunities)
    .where(eq(opportunities.status, "active"))
    .orderBy(opportunities.createdAt)

  return rows.map(rowToOpportunityRecord)
}

export async function getOpportunityRecord(
  db: Database,
  id: string
): Promise<OpportunityRecord | null> {
  const [row] = await db
    .select()
    .from(opportunities)
    .where(and(eq(opportunities.id, id), eq(opportunities.status, "active")))
    .limit(1)

  return row ? rowToOpportunityRecord(row) : null
}

function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === "23505"
  )
}

export async function createOpportunityRecord(
  db: Database,
  record: OpportunityRecord
): Promise<OpportunityRecord | null> {
  const id = record.opportunity.id
  const [existing] = await db
    .select({ status: opportunities.status })
    .from(opportunities)
    .where(eq(opportunities.id, id))
    .limit(1)

  if (existing) {
    if (existing.status !== "archived") {
      return null
    }

    const [restored] = await db
      .update(opportunities)
      .set({
        ...toOpportunityValues(record),
        status: "active",
        updatedAt: new Date(),
      })
      .where(eq(opportunities.id, id))
      .returning()

    return restored ? rowToOpportunityRecord(restored) : null
  }

  try {
    const [row] = await db
      .insert(opportunities)
      .values({ ...toOpportunityValues(record), status: "active" })
      .returning()

    return row ? rowToOpportunityRecord(row) : null
  } catch (error) {
    if (isUniqueViolation(error)) {
      return null
    }

    throw error
  }
}

export async function replaceOpportunityRecord(
  db: Database,
  record: OpportunityRecord
): Promise<OpportunityRecord | null> {
  const [row] = await db
    .update(opportunities)
    .set({ ...toOpportunityValues(record), updatedAt: new Date() })
    .where(
      and(
        eq(opportunities.id, record.opportunity.id),
        eq(opportunities.status, "active")
      )
    )
    .returning()

  return row ? rowToOpportunityRecord(row) : null
}

/**
 * Soft-delete. The row and its workflow history stay in the table, but the API
 * stops returning it, which matches the prototype archive action.
 */
export async function archiveOpportunityRecord(
  db: Database,
  id: string
): Promise<boolean> {
  const rows = await db
    .update(opportunities)
    .set({ status: "archived", updatedAt: new Date() })
    .where(and(eq(opportunities.id, id), eq(opportunities.status, "active")))
    .returning({ id: opportunities.id })

  return rows.length > 0
}

export async function countOpportunityRecords(db: Database): Promise<number> {
  const [row] = await db.select({ value: count() }).from(opportunities)

  return row?.value ?? 0
}

function rowToComplianceDocumentRecord(
  row: ComplianceDocumentRow
): ComplianceDocumentRecord {
  return {
    id: row.id,
    documentType: row.documentType,
    documentName: row.documentName,
    category: row.category,
    certificateNumber: row.certificateNumber,
    issuingAuthority: row.issuingAuthority,
    issueDate: row.issueDate,
    expiryDate: row.expiryDate,
    notes: row.notes,
    fileName: row.fileName,
    fileType: row.fileType,
    reviewState: row.reviewState,
    lastUpdated: toDateInputValue(row.updatedAt),
    createdAt: toDateInputValue(row.createdAt),
  }
}

function toComplianceStatus(document: ComplianceDocumentRecord) {
  return getComplianceDocumentStatus(document)
}

export async function listComplianceDocuments(
  db: Database
): Promise<ComplianceDocumentRecord[]> {
  const rows = await db
    .select()
    .from(complianceDocuments)
    .orderBy(complianceDocuments.documentName)

  return rows.map(rowToComplianceDocumentRecord)
}

export async function getComplianceDocument(
  db: Database,
  id: string
): Promise<ComplianceDocumentRecord | null> {
  const [row] = await db
    .select()
    .from(complianceDocuments)
    .where(eq(complianceDocuments.id, id))
    .limit(1)

  return row ? rowToComplianceDocumentRecord(row) : null
}

/**
 * Create a document, or replace the document with the same derived id. The
 * vault keeps one record per document type, so a POST for an existing type
 * updates that record.
 */
export async function upsertComplianceDocument(
  db: Database,
  input: ComplianceDocumentInput
): Promise<{ document: ComplianceDocumentRecord; created: boolean }> {
  const id = createDocumentId(input.documentType)
  const [existing] = await db
    .select()
    .from(complianceDocuments)
    .where(eq(complianceDocuments.id, id))
    .limit(1)
  const now = new Date()
  const recordWithoutTimestamps: ComplianceDocumentRecord = {
    id,
    documentType: input.documentType,
    documentName: input.documentName,
    category: input.category,
    certificateNumber: input.certificateNumber,
    issuingAuthority: input.issuingAuthority,
    issueDate: input.issueDate,
    expiryDate: input.expiryDate,
    notes: input.notes,
    fileName: input.fileName,
    fileType: input.fileType,
    reviewState: existing?.reviewState ?? null,
    lastUpdated: toDateInputValue(now),
    createdAt: existing ? toDateInputValue(existing.createdAt) : toDateInputValue(now),
  }
  const values = {
    id,
    documentType: recordWithoutTimestamps.documentType,
    documentName: recordWithoutTimestamps.documentName,
    category: recordWithoutTimestamps.category,
    certificateNumber: recordWithoutTimestamps.certificateNumber,
    issuingAuthority: recordWithoutTimestamps.issuingAuthority,
    issueDate: recordWithoutTimestamps.issueDate,
    expiryDate: recordWithoutTimestamps.expiryDate,
    status: toComplianceStatus(recordWithoutTimestamps),
    notes: recordWithoutTimestamps.notes,
    fileName: recordWithoutTimestamps.fileName,
    fileType: recordWithoutTimestamps.fileType,
    reviewState: recordWithoutTimestamps.reviewState,
    updatedAt: now,
  }

  if (existing) {
    const [row] = await db
      .update(complianceDocuments)
      .set(values)
      .where(eq(complianceDocuments.id, id))
      .returning()

    return {
      document: rowToComplianceDocumentRecord(row),
      created: false,
    }
  }

  const [row] = await db
    .insert(complianceDocuments)
    .values(values)
    .returning()

  return {
    document: rowToComplianceDocumentRecord(row),
    created: true,
  }
}

export async function updateComplianceDocumentById(
  db: Database,
  id: string,
  input: ComplianceDocumentInputPayload
): Promise<ComplianceDocumentRecord | null> {
  const [existing] = await db
    .select()
    .from(complianceDocuments)
    .where(eq(complianceDocuments.id, id))
    .limit(1)

  if (!existing) {
    return null
  }

  const now = new Date()
  const nextRecord: ComplianceDocumentRecord = {
    ...rowToComplianceDocumentRecord(existing),
    documentType: input.documentType,
    documentName: input.documentName,
    category: input.category,
    certificateNumber: input.certificateNumber,
    issuingAuthority: input.issuingAuthority,
    issueDate: input.issueDate,
    expiryDate: input.expiryDate,
    notes: input.notes,
    fileName: input.fileName,
    fileType: input.fileType,
    lastUpdated: toDateInputValue(now),
  }
  const [row] = await db
    .update(complianceDocuments)
    .set({
      documentType: nextRecord.documentType,
      documentName: nextRecord.documentName,
      category: nextRecord.category,
      certificateNumber: nextRecord.certificateNumber,
      issuingAuthority: nextRecord.issuingAuthority,
      issueDate: nextRecord.issueDate,
      expiryDate: nextRecord.expiryDate,
      status: toComplianceStatus(nextRecord),
      notes: nextRecord.notes,
      fileName: nextRecord.fileName,
      fileType: nextRecord.fileType,
      updatedAt: now,
    })
    .where(eq(complianceDocuments.id, id))
    .returning()

  return row ? rowToComplianceDocumentRecord(row) : null
}

/**
 * Clear the stored evidence but keep the vault record, matching the demo
 * repository contract: the known document type stays visible as missing.
 */
export async function clearComplianceDocument(
  db: Database,
  id: string
): Promise<boolean> {
  const [existing] = await db
    .select()
    .from(complianceDocuments)
    .where(eq(complianceDocuments.id, id))
    .limit(1)

  if (!existing) {
    return false
  }

  const now = new Date()
  const cleared: ComplianceDocumentRecord = {
    ...rowToComplianceDocumentRecord(existing),
    documentName: existing.documentType,
    certificateNumber: "",
    issueDate: null,
    expiryDate: null,
    notes: "",
    fileName: null,
    fileType: null,
    reviewState: null,
    lastUpdated: toDateInputValue(now),
  }

  await db
    .update(complianceDocuments)
    .set({
      documentName: cleared.documentName,
      certificateNumber: cleared.certificateNumber,
      issueDate: cleared.issueDate,
      expiryDate: cleared.expiryDate,
      status: toComplianceStatus(cleared),
      notes: cleared.notes,
      fileName: cleared.fileName,
      fileType: cleared.fileType,
      reviewState: cleared.reviewState,
      updatedAt: now,
    })
    .where(eq(complianceDocuments.id, id))

  return true
}

export async function countComplianceDocuments(db: Database): Promise<number> {
  const [row] = await db.select({ value: count() }).from(complianceDocuments)

  return row?.value ?? 0
}

