import { and, asc, count, eq, notInArray } from "drizzle-orm"

import type {
  Contract,
  ContractMilestone,
  ContractRecord,
} from "@/lib/contracts"
import type { Supplier, SupplierInput } from "@/lib/suppliers"
import type { Database } from "@/lib/db/client"
import {
  complianceDocuments,
  contractMilestones,
  contracts,
  opportunities,
  opportunitySuppliers,
  suppliers,
  type ComplianceDocumentRow,
  type ContractMilestoneRow,
  type ContractRow,
  type OpportunityRow,
  type SupplierRow,
} from "@/lib/db/schema"
import type {
  ComplianceDocumentInput,
  ComplianceDocumentRecord,
} from "@/lib/demo-compliance-store"
import { getComplianceDocumentStatus } from "compliance-rules"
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
  db: Database,
  status: "active" | "archived" = "active"
): Promise<OpportunityRecord[]> {
  const rows = await db
    .select()
    .from(opportunities)
    .where(eq(opportunities.status, status))
    .orderBy(opportunities.createdAt)

  return rows.map(rowToOpportunityRecord)
}

export async function listArchivedOpportunityRecords(
  db: Database
): Promise<OpportunityRecord[]> {
  return listOpportunityRecords(db, "archived")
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

/**
 * Read the Postgres SQLSTATE from an error or one of its causes. Drizzle wraps
 * driver errors, so the code can sit on the cause chain.
 */
function getPostgresErrorCode(error: unknown): string | undefined {
  if (typeof error !== "object" || error === null) {
    return undefined
  }

  const record = error as { code?: unknown; cause?: unknown }

  if (typeof record.code === "string" && /^[0-9A-Z]{5}$/.test(record.code)) {
    return record.code
  }

  return getPostgresErrorCode(record.cause)
}

function isUniqueViolation(error: unknown): boolean {
  return getPostgresErrorCode(error) === "23505"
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

/**
 * Make an archived opportunity active again. Workflow records were kept in
 * their JSONB columns while the row was archived, so restore brings them back.
 */
export async function restoreOpportunityRecord(
  db: Database,
  id: string
): Promise<OpportunityRecord | null> {
  const [row] = await db
    .update(opportunities)
    .set({ status: "active", updatedAt: new Date() })
    .where(
      and(eq(opportunities.id, id), eq(opportunities.status, "archived"))
    )
    .returning()

  return row ? rowToOpportunityRecord(row) : null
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

function rowToSupplier(row: SupplierRow, opportunityIds: string[]): Supplier {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    contactPerson: row.contactPerson,
    phone: row.phone,
    email: row.email,
    address: row.address,
    registrationNumber: row.registrationNumber,
    status: row.status,
    rating: row.rating,
    notes: row.notes,
    opportunityIds,
  }
}

function toSupplierValues(input: SupplierInput) {
  return {
    name: input.name,
    category: input.category,
    contactPerson: input.contactPerson,
    phone: input.phone,
    email: input.email,
    address: input.address,
    registrationNumber: input.registrationNumber,
    status: input.status,
    rating: input.rating,
    notes: input.notes,
  }
}

async function listSupplierLinkMap(
  db: Database
): Promise<Map<string, string[]>> {
  const links = await db.select().from(opportunitySuppliers)
  const linkMap = new Map<string, string[]>()

  links.forEach((link) => {
    const existing = linkMap.get(link.supplierId) ?? []

    linkMap.set(link.supplierId, [...existing, link.opportunityId])
  })

  return linkMap
}

export async function listSuppliers(db: Database): Promise<Supplier[]> {
  const [rows, linkMap] = await Promise.all([
    db.select().from(suppliers).orderBy(asc(suppliers.name)),
    listSupplierLinkMap(db),
  ])

  return rows.map((row) => rowToSupplier(row, linkMap.get(row.id) ?? []))
}

export async function getSupplier(
  db: Database,
  id: string
): Promise<Supplier | null> {
  const [row] = await db
    .select()
    .from(suppliers)
    .where(eq(suppliers.id, id))
    .limit(1)

  if (!row) {
    return null
  }

  const links = await db
    .select({ opportunityId: opportunitySuppliers.opportunityId })
    .from(opportunitySuppliers)
    .where(eq(opportunitySuppliers.supplierId, id))

  return rowToSupplier(
    row,
    links.map((link) => link.opportunityId)
  )
}

export async function createSupplierRecord(
  db: Database,
  id: string,
  input: SupplierInput
): Promise<Supplier | null> {
  try {
    const [row] = await db
      .insert(suppliers)
      .values({ id, ...toSupplierValues(input) })
      .returning()

    return row ? rowToSupplier(row, []) : null
  } catch (error) {
    if (isUniqueViolation(error)) {
      return null
    }

    throw error
  }
}

export async function updateSupplierRecord(
  db: Database,
  id: string,
  input: SupplierInput
): Promise<Supplier | null> {
  const [row] = await db
    .update(suppliers)
    .set({ ...toSupplierValues(input), updatedAt: new Date() })
    .where(eq(suppliers.id, id))
    .returning()

  if (!row) {
    return null
  }

  return getSupplier(db, id)
}

/** Deactivate instead of deleting so linked history stays readable. */
export async function deactivateSupplierRecord(
  db: Database,
  id: string
): Promise<boolean> {
  const rows = await db
    .update(suppliers)
    .set({ status: "inactive", updatedAt: new Date() })
    .where(and(eq(suppliers.id, id), eq(suppliers.status, "active")))
    .returning({ id: suppliers.id })

  return rows.length > 0
}

export async function listOpportunitySupplierIds(
  db: Database,
  opportunityId: string
): Promise<string[]> {
  const links = await db
    .select({ supplierId: opportunitySuppliers.supplierId })
    .from(opportunitySuppliers)
    .where(eq(opportunitySuppliers.opportunityId, opportunityId))

  return links.map((link) => link.supplierId)
}

export async function linkSupplierToOpportunity(
  db: Database,
  opportunityId: string,
  supplierId: string
): Promise<boolean> {
  const [supplier] = await db
    .select({ id: suppliers.id })
    .from(suppliers)
    .where(eq(suppliers.id, supplierId))
    .limit(1)
  const [opportunity] = await db
    .select({ id: opportunities.id })
    .from(opportunities)
    .where(eq(opportunities.id, opportunityId))
    .limit(1)

  if (!supplier || !opportunity) {
    return false
  }

  await db
    .insert(opportunitySuppliers)
    .values({ opportunityId, supplierId })
    .onConflictDoNothing()

  return true
}

export async function unlinkSupplierFromOpportunity(
  db: Database,
  opportunityId: string,
  supplierId: string
): Promise<boolean> {
  const rows = await db
    .delete(opportunitySuppliers)
    .where(
      and(
        eq(opportunitySuppliers.opportunityId, opportunityId),
        eq(opportunitySuppliers.supplierId, supplierId)
      )
    )
    .returning({ supplierId: opportunitySuppliers.supplierId })

  return rows.length > 0
}

export async function countSuppliers(db: Database): Promise<number> {
  const [row] = await db.select({ value: count() }).from(suppliers)

  return row?.value ?? 0
}

function rowToContract(row: ContractRow): Contract {
  return {
    id: row.id,
    opportunityId: row.opportunityId ?? null,
    agency: row.agency,
    contractNumber: row.contractNumber,
    title: row.title,
    valueMinor: Number(row.valueMinor),
    currency: row.currency,
    startDate: row.startDate,
    endDate: row.endDate,
    status: row.status,
    notes: row.notes,
  }
}

function rowToContractMilestone(row: ContractMilestoneRow): ContractMilestone {
  return {
    id: row.id,
    contractId: row.contractId,
    description: row.description,
    dueDate: row.dueDate,
    amountMinor: Number(row.amountMinor),
    status: row.status,
    paidDate: row.paidDate ?? null,
  }
}

function toContractValues(contract: Contract) {
  return {
    opportunityId: contract.opportunityId,
    agency: contract.agency,
    contractNumber: contract.contractNumber,
    title: contract.title,
    valueMinor: contract.valueMinor,
    currency: contract.currency,
    startDate: contract.startDate,
    endDate: contract.endDate,
    status: contract.status,
    notes: contract.notes,
  }
}

function toMilestoneValues(milestone: ContractMilestone, contractId: string) {
  return {
    id: milestone.id,
    contractId,
    description: milestone.description,
    dueDate: milestone.dueDate,
    amountMinor: milestone.amountMinor,
    status: milestone.status,
    paidDate: milestone.paidDate,
  }
}

export async function listContractRecords(
  db: Database
): Promise<ContractRecord[]> {
  const [contractRows, milestoneRows] = await Promise.all([
    db.select().from(contracts).orderBy(asc(contracts.endDate)),
    db
      .select()
      .from(contractMilestones)
      .orderBy(asc(contractMilestones.dueDate)),
  ])
  const milestonesByContractId = new Map<string, ContractMilestone[]>()

  milestoneRows.forEach((row) => {
    const existing = milestonesByContractId.get(row.contractId) ?? []

    milestonesByContractId.set(row.contractId, [
      ...existing,
      rowToContractMilestone(row),
    ])
  })

  return contractRows.map((row) => ({
    contract: rowToContract(row),
    milestones: milestonesByContractId.get(row.id) ?? [],
  }))
}

export async function getContractRecord(
  db: Database,
  id: string
): Promise<ContractRecord | null> {
  const [row] = await db
    .select()
    .from(contracts)
    .where(eq(contracts.id, id))
    .limit(1)

  if (!row) {
    return null
  }

  const milestoneRows = await db
    .select()
    .from(contractMilestones)
    .where(eq(contractMilestones.contractId, id))
    .orderBy(asc(contractMilestones.dueDate))

  return {
    contract: rowToContract(row),
    milestones: milestoneRows.map(rowToContractMilestone),
  }
}

export async function createContractRecord(
  db: Database,
  record: ContractRecord
): Promise<ContractRecord | null> {
  try {
    await db.transaction(async (tx) => {
      await tx
        .insert(contracts)
        .values({ id: record.contract.id, ...toContractValues(record.contract) })

      if (record.milestones.length > 0) {
        await tx
          .insert(contractMilestones)
          .values(
            record.milestones.map((milestone) =>
              toMilestoneValues(milestone, record.contract.id)
            )
          )
      }
    })
  } catch (error) {
    if (isUniqueViolation(error)) {
      return null
    }

    throw error
  }

  return getContractRecord(db, record.contract.id)
}

/**
 * Replace the contract fields and reconcile its milestones in one transaction:
 * milestones in the payload are inserted or updated, and stored milestones
 * that are absent from the payload are removed.
 */
export async function replaceContractRecord(
  db: Database,
  record: ContractRecord
): Promise<ContractRecord | null> {
  const updated = await db.transaction(async (tx) => {
    const [row] = await tx
      .update(contracts)
      .set({ ...toContractValues(record.contract), updatedAt: new Date() })
      .where(eq(contracts.id, record.contract.id))
      .returning({ id: contracts.id })

    if (!row) {
      return false
    }

    const keptIds = record.milestones.map((milestone) => milestone.id)

    if (keptIds.length === 0) {
      await tx
        .delete(contractMilestones)
        .where(eq(contractMilestones.contractId, record.contract.id))
    } else {
      await tx
        .delete(contractMilestones)
        .where(
          and(
            eq(contractMilestones.contractId, record.contract.id),
            notInArray(contractMilestones.id, keptIds)
          )
        )
    }

    for (const milestone of record.milestones) {
      const values = toMilestoneValues(milestone, record.contract.id)

      await tx
        .insert(contractMilestones)
        .values(values)
        .onConflictDoUpdate({
          target: contractMilestones.id,
          set: {
            description: values.description,
            dueDate: values.dueDate,
            amountMinor: values.amountMinor,
            status: values.status,
            paidDate: values.paidDate,
            updatedAt: new Date(),
          },
        })
    }

    return true
  })

  return updated ? getContractRecord(db, record.contract.id) : null
}

export async function countContracts(db: Database): Promise<number> {
  const [row] = await db.select({ value: count() }).from(contracts)

  return row?.value ?? 0
}

