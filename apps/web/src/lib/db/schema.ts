import {
  boolean,
  date,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
} from "drizzle-orm/pg-core"

import type {
  ComplianceDocumentCategory,
  ComplianceDocumentFileType,
  ComplianceDocumentType,
} from "@/lib/compliance-options"
import type {
  ComplianceDocumentReviewState,
  ComplianceDocumentStatus,
} from "@/lib/compliance-expiry"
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

export type OpportunityRow = typeof opportunities.$inferSelect
export type OpportunityInsert = typeof opportunities.$inferInsert
export type ComplianceDocumentRow = typeof complianceDocuments.$inferSelect
export type ComplianceDocumentInsert = typeof complianceDocuments.$inferInsert

export const databaseSchema = {
  opportunities,
  complianceDocuments,
}
