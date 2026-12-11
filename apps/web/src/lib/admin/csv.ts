import type { ContractRecord } from "@/lib/contracts"
import type { ComplianceDocumentRecord } from "@/lib/demo-compliance-store"
import type { Supplier } from "@/lib/suppliers"
import type { OpportunityRecord } from "@/lib/api/schemas"
import { getComplianceDocumentStatus } from "compliance-rules"

/**
 * Pure CSV builders for the administrator data export.
 *
 * Rules:
 * - RFC 4180 escaping: a field with a comma, quote, tab or line break is
 *   quoted, and inner quotes are doubled.
 * - A field that starts with a spreadsheet formula character is prefixed with
 *   an apostrophe so a spreadsheet shows text, not a formula.
 * - Dates are `yyyy-mm-dd`.
 * - Contract money is converted from integer minor units to major units and
 *   written with its currency, for example `150000.00 NGN`.
 */

export type CsvTable = {
  headers: readonly string[]
  rows: readonly (readonly string[])[]
}

const FORMULA_PREFIX = /^[=+@\t\r]|^-(?!\d)/

/** Escape one CSV field. */
export function escapeCsvField(value: string): string {
  const safeValue = FORMULA_PREFIX.test(value) ? `'${value}` : value

  if (/[",\r\n\t]/.test(safeValue)) {
    return `"${safeValue.replace(/"/g, '""')}"`
  }

  return safeValue
}

/** Build a CSV document with `\r\n` row breaks and a trailing row break. */
export function toCsv(table: CsvTable): string {
  const rows = [table.headers, ...table.rows]
    .map((row) => row.map(escapeCsvField).join(","))
    .join("\r\n")

  return `${rows}\r\n`
}

/** Dates are already `yyyy-mm-dd`; anything else becomes an empty field. */
export function formatCsvDate(value: string | null | undefined): string {
  if (!value || !/^\d{4}-\d{2}-\d{2}/.test(value)) {
    return ""
  }

  return value.slice(0, 10)
}

function padMinorUnits(value: number): string {
  return `${value < 0 ? "-" : ""}${String(Math.abs(value)).padStart(2, "0")}`
}

/** Integer minor units to a major-unit string with two decimals. */
export function formatMinorUnits(amountMinor: number): string {
  const absolute = Math.abs(Math.trunc(amountMinor))
  const major = Math.trunc(absolute / 100)
  const minor = padMinorUnits(absolute % 100)

  return `${amountMinor < 0 ? "-" : ""}${major}.${minor}`
}

/** Integer minor units to `major.currency`, for example `150000.00 NGN`. */
export function formatMinorUnitsWithCurrency(
  amountMinor: number,
  currency: string
): string {
  return `${formatMinorUnits(amountMinor)} ${currency}`
}

/** A major-unit estimate to `value.currency`, for example `1500000.00 NGN`. */
export function formatMajorUnitsWithCurrency(
  value: number,
  currency: string
): string {
  return `${value.toFixed(2)} ${currency}`
}

/** An opportunity with the active/archived status that the record omits. */
export type OpportunityExportRow = {
  record: OpportunityRecord
  status: "active" | "archived"
}

export function buildOpportunityTable(
  records: readonly OpportunityExportRow[]
): CsvTable {
  return {
    headers: [
      "id",
      "reference",
      "title",
      "agency",
      "category",
      "source",
      "stage",
      "status",
      "readiness",
      "owner",
      "estimated_value",
      "publication_date",
      "deadline",
      "submitted_at",
      "location",
      "last_updated",
    ],
    rows: records.map(({ record, status }) => {
      const opportunity = record.opportunity

      return [
        opportunity.id,
        opportunity.reference,
        opportunity.title,
        opportunity.agency,
        opportunity.category,
        opportunity.source,
        opportunity.stage,
        status,
        String(opportunity.readiness),
        opportunity.owner,
        formatMajorUnitsWithCurrency(
          opportunity.estimatedValue,
          opportunity.currency
        ),
        formatCsvDate(opportunity.publicationDate),
        formatCsvDate(opportunity.deadline),
        formatCsvDate(opportunity.submittedAt),
        opportunity.location,
        formatCsvDate(opportunity.lastUpdated),
      ]
    }),
  }
}

export function buildComplianceDocumentTable(
  documents: readonly ComplianceDocumentRecord[]
): CsvTable {
  return {
    headers: [
      "id",
      "document_type",
      "document_name",
      "category",
      "certificate_number",
      "issuing_authority",
      "issue_date",
      "expiry_date",
      "status",
      "file_name",
      "file_type",
      "last_updated",
      "created_at",
    ],
    rows: documents.map((document) => [
      document.id,
      document.documentType,
      document.documentName,
      document.category,
      document.certificateNumber,
      document.issuingAuthority,
      formatCsvDate(document.issueDate),
      formatCsvDate(document.expiryDate),
      getComplianceDocumentStatus(document),
      document.fileName ?? "",
      document.fileType ?? "",
      formatCsvDate(document.lastUpdated),
      formatCsvDate(document.createdAt),
    ]),
  }
}

export function buildSupplierTable(suppliers: readonly Supplier[]): CsvTable {
  return {
    headers: [
      "id",
      "name",
      "category",
      "contact_person",
      "phone",
      "email",
      "address",
      "registration_number",
      "status",
      "rating",
      "linked_opportunities",
      "notes",
    ],
    rows: suppliers.map((supplier) => [
      supplier.id,
      supplier.name,
      supplier.category,
      supplier.contactPerson,
      supplier.phone,
      supplier.email,
      supplier.address,
      supplier.registrationNumber,
      supplier.status,
      supplier.rating === null ? "" : String(supplier.rating),
      supplier.opportunityIds.join("; "),
      supplier.notes,
    ]),
  }
}

export function buildContractTable(
  records: readonly ContractRecord[]
): CsvTable {
  return {
    headers: [
      "id",
      "opportunity_id",
      "agency",
      "contract_number",
      "title",
      "value",
      "start_date",
      "end_date",
      "status",
      "milestone_count",
      "notes",
    ],
    rows: records.map((record) => [
      record.contract.id,
      record.contract.opportunityId ?? "",
      record.contract.agency,
      record.contract.contractNumber,
      record.contract.title,
      formatMinorUnitsWithCurrency(
        record.contract.valueMinor,
        record.contract.currency
      ),
      formatCsvDate(record.contract.startDate),
      formatCsvDate(record.contract.endDate),
      record.contract.status,
      String(record.milestones.length),
      record.contract.notes,
    ]),
  }
}

export function buildContractMilestoneTable(
  records: readonly ContractRecord[]
): CsvTable {
  return {
    headers: [
      "contract_id",
      "contract_number",
      "id",
      "description",
      "due_date",
      "amount",
      "status",
      "paid_date",
    ],
    rows: records.flatMap((record) =>
      record.milestones.map((milestone) => [
        record.contract.id,
        record.contract.contractNumber,
        milestone.id,
        milestone.description,
        formatCsvDate(milestone.dueDate),
        formatMinorUnitsWithCurrency(
          milestone.amountMinor,
          record.contract.currency
        ),
        milestone.status,
        formatCsvDate(milestone.paidDate),
      ])
    ),
  }
}
