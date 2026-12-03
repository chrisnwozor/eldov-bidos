import {
  bigint,
  boolean,
  date,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

export const userRole = pgEnum("user_role", ["admin", "member", "viewer"]);

export const opportunityStage = pgEnum("opportunity_stage", [
  "identified",
  "preparing",
  "submitted",
  "won",
  "lost",
  "cancelled",
]);

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash").notNull(),
  role: userRole("role").notNull().default("member"),
  isActive: boolean("is_active").notNull().default(true),
  mustChangePassword: boolean("must_change_password").notNull().default(false),
  // Bumped on password change / deactivation so old sessions stop working.
  sessionVersion: integer("session_version").notNull().default(1),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
});

// Single-row table (id = 1) for organisation-wide settings.
export const settings = pgTable("settings", {
  id: integer("id").primaryKey().default(1),
  orgName: text("org_name").notNull().default("Eldov"),
  alertEmails: text("alert_emails").array().notNull().default([]),
  expiryAlertDays: integer("expiry_alert_days").array().notNull().default([30, 14, 7, 1]),
  deadlineReminderDays: integer("deadline_reminder_days").array().notNull().default([7, 3, 1]),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

// The legal entities the business bids through. Each has its own documents and bids.
export const companies = pgTable("companies", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  rcNumber: text("rc_number"),
  tin: text("tin"),
  address: text("address"),
  contactPhone: text("contact_phone"),
  contactEmail: text("contact_email"),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  archivedAt: timestamp("archived_at", { withTimezone: true }),
});

export const complianceDocuments = pgTable(
  "compliance_documents",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    companyId: uuid("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "restrict" }),
    title: text("title").notNull(),
    docType: text("doc_type").notNull(),
    category: text("category").notNull(),
    referenceNumber: text("reference_number"),
    issuingAuthority: text("issuing_authority"),
    issueDate: date("issue_date", { mode: "string" }),
    expiryDate: date("expiry_date", { mode: "string" }),
    notes: text("notes"),
    ownerId: uuid("owner_id").references(() => users.id, { onDelete: "set null" }),
    createdById: uuid("created_by_id").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    archivedAt: timestamp("archived_at", { withTimezone: true }),
  },
  (t) => [
    index("compliance_documents_expiry_idx").on(t.expiryDate),
    index("compliance_documents_company_idx").on(t.companyId),
  ],
);

export const documentFiles = pgTable(
  "document_files",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    documentId: uuid("document_id")
      .notNull()
      .references(() => complianceDocuments.id, { onDelete: "cascade" }),
    storageKey: text("storage_key").notNull(),
    originalName: text("original_name").notNull(),
    contentType: text("content_type").notNull(),
    sizeBytes: integer("size_bytes").notNull(),
    sha256: text("sha256").notNull(),
    isCurrent: boolean("is_current").notNull().default(true),
    uploadedById: uuid("uploaded_by_id").references(() => users.id, { onDelete: "set null" }),
    uploadedAt: timestamp("uploaded_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("document_files_document_idx").on(t.documentId)],
);

export const opportunities = pgTable(
  "opportunities",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    companyId: uuid("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "restrict" }),
    title: text("title").notNull(),
    buyer: text("buyer").notNull(),
    category: text("category"), // goods | works | services | consultancy
    procurementMethod: text("procurement_method"),
    referenceNumber: text("reference_number"),
    location: text("location"),
    stage: opportunityStage("stage").notNull().default("identified"),
    submissionDeadline: timestamp("submission_deadline", { withTimezone: true }),
    // Money stored in kobo (1 naira = 100 kobo) to avoid floating point errors.
    estimatedValueKobo: bigint("estimated_value_kobo", { mode: "bigint" }),
    // What we offer the buyer (the price in our bid).
    bidPriceKobo: bigint("bid_price_kobo", { mode: "bigint" }),
    tenderFeeKobo: bigint("tender_fee_kobo", { mode: "bigint" }),
    bidOpeningAt: timestamp("bid_opening_at", { withTimezone: true }),
    preBidMeetingAt: timestamp("pre_bid_meeting_at", { withTimezone: true }),
    siteVisitAt: timestamp("site_visit_at", { withTimezone: true }),
    clarificationDeadline: date("clarification_deadline", { mode: "string" }),
    sourceOfAdvert: text("source_of_advert"),
    bidValidityDays: integer("bid_validity_days"),
    approvedById: uuid("approved_by_id").references(() => users.id, { onDelete: "set null" }),
    approvedAt: timestamp("approved_at", { withTimezone: true }),
    approvalNote: text("approval_note"),
    submittedAt: timestamp("submitted_at", { withTimezone: true }),
    submittedById: uuid("submitted_by_id").references(() => users.id, { onDelete: "set null" }),
    submissionMethod: text("submission_method"),
    submissionReference: text("submission_reference"),
    outcomeNote: text("outcome_note"),
    notes: text("notes"),
    ownerId: uuid("owner_id").references(() => users.id, { onDelete: "set null" }),
    createdById: uuid("created_by_id").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("opportunities_deadline_idx").on(t.submissionDeadline),
    index("opportunities_company_idx").on(t.companyId),
  ],
);

export const opportunityRequirements = pgTable(
  "opportunity_requirements",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    opportunityId: uuid("opportunity_id")
      .notNull()
      .references(() => opportunities.id, { onDelete: "cascade" }),
    label: text("label").notNull(),
    documentId: uuid("document_id").references(() => complianceDocuments.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("opportunity_requirements_opp_idx").on(t.opportunityId)],
);

export const tasks = pgTable(
  "tasks",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    opportunityId: uuid("opportunity_id")
      .notNull()
      .references(() => opportunities.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    assigneeId: uuid("assignee_id").references(() => users.id, { onDelete: "set null" }),
    dueDate: date("due_date", { mode: "string" }),
    done: boolean("done").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("tasks_opp_idx").on(t.opportunityId)],
);

export const bidExpenses = pgTable(
  "bid_expenses",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    opportunityId: uuid("opportunity_id")
      .notNull()
      .references(() => opportunities.id, { onDelete: "cascade" }),
    description: text("description").notNull(),
    amountKobo: bigint("amount_kobo", { mode: "bigint" }).notNull(),
    spentOn: date("spent_on", { mode: "string" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("bid_expenses_opp_idx").on(t.opportunityId)],
);

export const suppliers = pgTable("suppliers", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  category: text("category"),
  contactName: text("contact_name"),
  phone: text("phone"),
  email: text("email"),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const quotes = pgTable(
  "quotes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    opportunityId: uuid("opportunity_id")
      .notNull()
      .references(() => opportunities.id, { onDelete: "cascade" }),
    supplierId: uuid("supplier_id")
      .notNull()
      .references(() => suppliers.id, { onDelete: "restrict" }),
    description: text("description"),
    amountKobo: bigint("amount_kobo", { mode: "bigint" }).notNull(),
    validUntil: date("valid_until", { mode: "string" }),
    selected: boolean("selected").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("quotes_opp_idx").on(t.opportunityId)],
);

export const guaranteeKind = pgEnum("guarantee_kind", ["bid_security", "performance_bond", "advance_payment"]);
export const guaranteeStatus = pgEnum("guarantee_status", ["active", "returned", "claimed"]);

// Bank guarantees / insurance bonds: bid security, performance bond, advance payment guarantee.
export const guarantees = pgTable(
  "guarantees",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    opportunityId: uuid("opportunity_id")
      .notNull()
      .references(() => opportunities.id, { onDelete: "cascade" }),
    kind: guaranteeKind("kind").notNull(),
    issuer: text("issuer").notNull(),
    reference: text("reference"),
    amountKobo: bigint("amount_kobo", { mode: "bigint" }).notNull(),
    expiryDate: date("expiry_date", { mode: "string" }),
    status: guaranteeStatus("status").notNull().default("active"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("guarantees_opp_idx").on(t.opportunityId)],
);

export const contractStatus = pgEnum("contract_status", ["active", "completed", "terminated"]);

export const contracts = pgTable("contracts", {
  id: uuid("id").primaryKey().defaultRandom(),
  opportunityId: uuid("opportunity_id")
    .notNull()
    .unique()
    .references(() => opportunities.id, { onDelete: "restrict" }),
  contractNumber: text("contract_number"),
  awardDate: date("award_date", { mode: "string" }),
  signedDate: date("signed_date", { mode: "string" }),
  contractSumKobo: bigint("contract_sum_kobo", { mode: "bigint" }).notNull(),
  startDate: date("start_date", { mode: "string" }),
  completionDate: date("completion_date", { mode: "string" }),
  mobilizationPercent: integer("mobilization_percent"),
  retentionPercent: integer("retention_percent"),
  defectsLiabilityEnd: date("defects_liability_end", { mode: "string" }),
  status: contractStatus("status").notNull().default("active"),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const milestones = pgTable(
  "milestones",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    contractId: uuid("contract_id")
      .notNull()
      .references(() => contracts.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    dueDate: date("due_date", { mode: "string" }),
    done: boolean("done").notNull().default(false),
    completedOn: date("completed_on", { mode: "string" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("milestones_contract_idx").on(t.contractId)],
);

export const invoiceStatus = pgEnum("invoice_status", ["submitted", "certified", "paid"]);

export const invoices = pgTable(
  "invoices",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    contractId: uuid("contract_id")
      .notNull()
      .references(() => contracts.id, { onDelete: "cascade" }),
    invoiceNumber: text("invoice_number").notNull(),
    description: text("description"),
    amountKobo: bigint("amount_kobo", { mode: "bigint" }).notNull(),
    issuedOn: date("issued_on", { mode: "string" }).notNull(),
    status: invoiceStatus("status").notNull().default("submitted"),
    paidAmountKobo: bigint("paid_amount_kobo", { mode: "bigint" }),
    paidOn: date("paid_on", { mode: "string" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("invoices_contract_idx").on(t.contractId)],
);

// Prices read out at the public bid opening (ours and competitors').
export const bidOpeningResults = pgTable(
  "bid_opening_results",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    opportunityId: uuid("opportunity_id")
      .notNull()
      .references(() => opportunities.id, { onDelete: "cascade" }),
    bidderName: text("bidder_name").notNull(),
    priceKobo: bigint("price_kobo", { mode: "bigint" }),
    isUs: boolean("is_us").notNull().default(false),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("bid_opening_results_opp_idx").on(t.opportunityId)],
);

// One row per alert actually sent, so the daily job never sends the same alert twice.
export const notificationLog = pgTable(
  "notification_log",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    kind: text("kind").notNull(), // "document_expiry" | "deadline"
    subjectId: uuid("subject_id").notNull(),
    thresholdDays: integer("threshold_days").notNull(),
    refDate: date("ref_date", { mode: "string" }).notNull(),
    recipients: text("recipients").notNull(),
    sentAt: timestamp("sent_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("notification_log_dedupe_idx").on(t.kind, t.subjectId, t.thresholdDays, t.refDate),
  ],
);

export const auditEvents = pgTable(
  "audit_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    actorId: uuid("actor_id").references(() => users.id, { onDelete: "set null" }),
    action: text("action").notNull(),
    entityType: text("entity_type").notNull(),
    entityId: uuid("entity_id"),
    summary: text("summary").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("audit_events_created_idx").on(t.createdAt)],
);

export type User = typeof users.$inferSelect;
export type UserRole = (typeof userRole.enumValues)[number];
export type OpportunityStage = (typeof opportunityStage.enumValues)[number];
export type ComplianceDocument = typeof complianceDocuments.$inferSelect;
export type Opportunity = typeof opportunities.$inferSelect;
export type Company = typeof companies.$inferSelect;
export type Contract = typeof contracts.$inferSelect;
export type GuaranteeKind = (typeof guaranteeKind.enumValues)[number];
export type InvoiceStatus = (typeof invoiceStatus.enumValues)[number];
