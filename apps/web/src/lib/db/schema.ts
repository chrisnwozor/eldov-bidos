import {
  bigint,
  boolean,
  date,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
} from "drizzle-orm/pg-core"

import type { AuditAction, AuditEntityType } from "@/lib/audit-log"
import type {
  ContractMilestoneStatus,
  ContractStatus,
} from "@/lib/contracts"
import type {
  SupplierCategory,
  SupplierStatus,
} from "@/lib/suppliers"

import type {
  ComplianceDocumentCategory,
  ComplianceDocumentFileType,
  ComplianceDocumentType,
} from "@/lib/compliance-options"
import type {
  ComplianceDocumentReviewState,
  ComplianceDocumentStatus,
} from "compliance-rules"
import type {
  OpportunityAssessmentRecord,
  OpportunityComplianceReviewRecord,
  OpportunitySubmissionRecord,
} from "@/lib/demo-opportunity-store"
import type {
  CurrencyCode,
  OpportunityOwner,
  OpportunityStage,
  ProcurementCategory,
  TenderIntakeReview,
  TenderSource,
} from "@/lib/mock-data"

/**
 * Server database schema.
 *
 * Columns hold the values the app filters or sorts on. The nested workflow
 * documents (intake, compliance review, assessment with tasks, submission with
 * approvals and checklist) are stored as JSONB because the app reads and writes
 * each one as a unit. See docs/ARCHITECTURE.md for the trade-off.
 *
 * Timestamps are server-owned. `lastUpdated` in the domain records stays a
 * client-facing date string for backward compatibility.
 */

export type OpportunityStatus = "active" | "archived"

export const opportunities = pgTable(
  "opportunities",
  {
    id: text("id").primaryKey(),
    reference: text("reference").notNull(),
    title: text("title").notNull(),
    agency: text("agency").notNull(),
    lotNumber: text("lot_number"),
    category: text("category").$type<ProcurementCategory>().notNull(),
    source: text("source").$type<TenderSource>().notNull(),
    publicationDate: date("publication_date").notNull(),
    deadline: date("deadline"),
    submittedAt: date("submitted_at"),
    stage: text("stage").$type<OpportunityStage>().notNull(),
    status: text("status").$type<OpportunityStatus>().notNull().default("active"),
    readiness: integer("readiness").notNull().default(0),
    owner: text("owner").$type<OpportunityOwner>().notNull(),
    estimatedValue: doublePrecision("estimated_value").notNull().default(0),
    currency: text("currency").$type<CurrencyCode>().notNull(),
    valueLabel: text("value_label").notNull(),
    location: text("location").notNull(),
    description: text("description").notNull().default(""),
    uploadedFileName: text("uploaded_file_name"),
    isTemporary: boolean("is_temporary").notNull().default(false),
    intakeReview: jsonb("intake_review").$type<TenderIntakeReview>(),
    complianceReview:
      jsonb("compliance_review").$type<OpportunityComplianceReviewRecord>(),
    assessment: jsonb("assessment").$type<OpportunityAssessmentRecord>(),
    submission: jsonb("submission").$type<OpportunitySubmissionRecord>(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("opportunities_status_idx").on(table.status),
    index("opportunities_stage_idx").on(table.stage),
    index("opportunities_deadline_idx").on(table.deadline),
    index("opportunities_owner_idx").on(table.owner),
  ]
)

export const complianceDocuments = pgTable(
  "compliance_documents",
  {
    id: text("id").primaryKey(),
    documentType: text("document_type").$type<ComplianceDocumentType>().notNull(),
    documentName: text("document_name").notNull(),
    category: text("category").$type<ComplianceDocumentCategory>().notNull(),
    certificateNumber: text("certificate_number").notNull().default(""),
    issuingAuthority: text("issuing_authority").notNull().default(""),
    issueDate: date("issue_date"),
    expiryDate: date("expiry_date"),
    /**
     * Snapshot of the expiry rules at write time, so the column can be filtered
     * and sorted. `expiry_date` plus `file_name` stay the source of truth; the
     * UI recalculates the live status.
     */
    status: text("status")
      .$type<ComplianceDocumentStatus>()
      .notNull()
      .default("Missing"),
    notes: text("notes").notNull().default(""),
    fileName: text("file_name"),
    fileType: text("file_type").$type<ComplianceDocumentFileType>(),
    reviewState: text("review_state").$type<ComplianceDocumentReviewState>(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("compliance_documents_status_idx").on(table.status),
    index("compliance_documents_expiry_idx").on(table.expiryDate),
    index("compliance_documents_type_idx").on(table.documentType),
  ]
)

export const suppliers = pgTable(
  "suppliers",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    category: text("category").$type<SupplierCategory>().notNull(),
    contactPerson: text("contact_person").notNull().default(""),
    phone: text("phone").notNull().default(""),
    email: text("email").notNull().default(""),
    address: text("address").notNull().default(""),
    registrationNumber: text("registration_number").notNull().default(""),
    status: text("status").$type<SupplierStatus>().notNull().default("active"),
    /** Optional 1-5 rating. NULL means not rated. */
    rating: integer("rating"),
    notes: text("notes").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("suppliers_status_idx").on(table.status),
    index("suppliers_category_idx").on(table.category),
    index("suppliers_name_idx").on(table.name),
  ]
)

/**
 * Links a supplier to an opportunity. Deactivating a supplier keeps the row,
 * so the link history stays readable.
 */
export const opportunitySuppliers = pgTable(
  "opportunity_suppliers",
  {
    opportunityId: text("opportunity_id")
      .notNull()
      .references(() => opportunities.id, { onDelete: "cascade" }),
    supplierId: text("supplier_id")
      .notNull()
      .references(() => suppliers.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.opportunityId, table.supplierId] }),
    index("opportunity_suppliers_supplier_idx").on(table.supplierId),
  ]
)

export const contracts = pgTable(
  "contracts",
  {
    id: text("id").primaryKey(),
    /** Optional link to the opportunity that produced the contract. */
    opportunityId: text("opportunity_id").references(() => opportunities.id, {
      onDelete: "set null",
    }),
    agency: text("agency").notNull(),
    contractNumber: text("contract_number").notNull(),
    title: text("title").notNull(),
    /** Value in integer minor units (kobo). See docs/ARCHITECTURE.md. */
    valueMinor: bigint("value_minor", { mode: "number" })
      .notNull()
      .default(0),
    currency: text("currency").$type<CurrencyCode>().notNull().default("NGN"),
    startDate: date("start_date").notNull(),
    endDate: date("end_date").notNull(),
    status: text("status").$type<ContractStatus>().notNull().default("active"),
    notes: text("notes").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("contracts_status_idx").on(table.status),
    index("contracts_end_date_idx").on(table.endDate),
    index("contracts_opportunity_idx").on(table.opportunityId),
  ]
)

export const contractMilestones = pgTable(
  "contract_milestones",
  {
    id: text("id").primaryKey(),
    contractId: text("contract_id")
      .notNull()
      .references(() => contracts.id, { onDelete: "cascade" }),
    description: text("description").notNull(),
    dueDate: date("due_date").notNull(),
    /** Amount in integer minor units (kobo). */
    amountMinor: bigint("amount_minor", { mode: "number" })
      .notNull()
      .default(0),
    status: text("status")
      .$type<ContractMilestoneStatus>()
      .notNull()
      .default("pending"),
    paidDate: date("paid_date"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("contract_milestones_contract_idx").on(table.contractId)]
)

/**
 * Append-only audit trail. Rows are short references and summaries only: no
 * request bodies, secrets, tokens or document contents.
 */
export const auditEvents = pgTable(
  "audit_events",
  {
    id: text("id").primaryKey(),
    occurredAt: timestamp("occurred_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    actorEmail: text("actor_email").notNull(),
    action: text("action").$type<AuditAction>().notNull(),
    entityType: text("entity_type").$type<AuditEntityType>().notNull(),
    entityId: text("entity_id").notNull(),
    entityLabel: text("entity_label").notNull().default(""),
    summary: text("summary").notNull().default(""),
  },
  (table) => [
    index("audit_events_occurred_at_idx").on(table.occurredAt),
    index("audit_events_entity_type_idx").on(table.entityType),
    index("audit_events_actor_email_idx").on(table.actorEmail),
  ]
)

export type OpportunityRow = typeof opportunities.$inferSelect
export type OpportunityInsert = typeof opportunities.$inferInsert
export type ComplianceDocumentRow = typeof complianceDocuments.$inferSelect
export type ComplianceDocumentInsert = typeof complianceDocuments.$inferInsert
export type SupplierRow = typeof suppliers.$inferSelect
export type SupplierInsert = typeof suppliers.$inferInsert
export type OpportunitySupplierRow = typeof opportunitySuppliers.$inferSelect
export type ContractRow = typeof contracts.$inferSelect
export type ContractInsert = typeof contracts.$inferInsert
export type ContractMilestoneRow = typeof contractMilestones.$inferSelect
export type ContractMilestoneInsert = typeof contractMilestones.$inferInsert
export type AuditEventRow = typeof auditEvents.$inferSelect
export type AuditEventInsert = typeof auditEvents.$inferInsert

export const databaseSchema = {
  opportunities,
  complianceDocuments,
  suppliers,
  opportunitySuppliers,
  contracts,
  contractMilestones,
  auditEvents,
}
