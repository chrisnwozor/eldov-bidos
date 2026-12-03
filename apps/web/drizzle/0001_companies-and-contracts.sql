CREATE TYPE "public"."contract_status" AS ENUM('active', 'completed', 'terminated');--> statement-breakpoint
CREATE TYPE "public"."guarantee_kind" AS ENUM('bid_security', 'performance_bond', 'advance_payment');--> statement-breakpoint
CREATE TYPE "public"."guarantee_status" AS ENUM('active', 'returned', 'claimed');--> statement-breakpoint
CREATE TYPE "public"."invoice_status" AS ENUM('submitted', 'certified', 'paid');--> statement-breakpoint
CREATE TABLE "bid_expenses" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"opportunity_id" uuid NOT NULL,
	"description" text NOT NULL,
	"amount_kobo" bigint NOT NULL,
	"spent_on" date,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "companies" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"rc_number" text,
	"tin" text,
	"address" text,
	"contact_phone" text,
	"contact_email" text,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"archived_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "contracts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"opportunity_id" uuid NOT NULL,
	"contract_number" text,
	"award_date" date,
	"signed_date" date,
	"contract_sum_kobo" bigint NOT NULL,
	"start_date" date,
	"completion_date" date,
	"mobilization_percent" integer,
	"retention_percent" integer,
	"defects_liability_end" date,
	"status" "contract_status" DEFAULT 'active' NOT NULL,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "contracts_opportunity_id_unique" UNIQUE("opportunity_id")
);
--> statement-breakpoint
CREATE TABLE "guarantees" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"opportunity_id" uuid NOT NULL,
	"kind" "guarantee_kind" NOT NULL,
	"issuer" text NOT NULL,
	"reference" text,
	"amount_kobo" bigint NOT NULL,
	"expiry_date" date,
	"status" "guarantee_status" DEFAULT 'active' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "invoices" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"contract_id" uuid NOT NULL,
	"invoice_number" text NOT NULL,
	"description" text,
	"amount_kobo" bigint NOT NULL,
	"issued_on" date NOT NULL,
	"status" "invoice_status" DEFAULT 'submitted' NOT NULL,
	"paid_amount_kobo" bigint,
	"paid_on" date,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "milestones" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"contract_id" uuid NOT NULL,
	"title" text NOT NULL,
	"due_date" date,
	"done" boolean DEFAULT false NOT NULL,
	"completed_on" date,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "quotes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"opportunity_id" uuid NOT NULL,
	"supplier_id" uuid NOT NULL,
	"description" text,
	"amount_kobo" bigint NOT NULL,
	"valid_until" date,
	"selected" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "suppliers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"category" text,
	"contact_name" text,
	"phone" text,
	"email" text,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "compliance_documents" ADD COLUMN "company_id" uuid;--> statement-breakpoint
ALTER TABLE "opportunities" ADD COLUMN "company_id" uuid;--> statement-breakpoint
-- Existing records move into one company named after the organisation.
INSERT INTO "companies" ("name")
SELECT COALESCE((SELECT "org_name" FROM "settings" WHERE "id" = 1), 'Main company')
WHERE EXISTS (SELECT 1 FROM "compliance_documents") OR EXISTS (SELECT 1 FROM "opportunities");--> statement-breakpoint
UPDATE "compliance_documents" SET "company_id" = (SELECT "id" FROM "companies" ORDER BY "created_at" LIMIT 1) WHERE "company_id" IS NULL;--> statement-breakpoint
UPDATE "opportunities" SET "company_id" = (SELECT "id" FROM "companies" ORDER BY "created_at" LIMIT 1) WHERE "company_id" IS NULL;--> statement-breakpoint
ALTER TABLE "compliance_documents" ALTER COLUMN "company_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "opportunities" ALTER COLUMN "company_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "opportunities" ADD COLUMN "category" text;--> statement-breakpoint
ALTER TABLE "opportunities" ADD COLUMN "procurement_method" text;--> statement-breakpoint
ALTER TABLE "opportunities" ADD COLUMN "bid_price_kobo" bigint;--> statement-breakpoint
ALTER TABLE "opportunities" ADD COLUMN "tender_fee_kobo" bigint;--> statement-breakpoint
ALTER TABLE "opportunities" ADD COLUMN "bid_opening_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "opportunities" ADD COLUMN "bid_validity_days" integer;--> statement-breakpoint
ALTER TABLE "opportunities" ADD COLUMN "approved_by_id" uuid;--> statement-breakpoint
ALTER TABLE "opportunities" ADD COLUMN "approved_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "opportunities" ADD COLUMN "approval_note" text;--> statement-breakpoint
ALTER TABLE "opportunities" ADD COLUMN "submitted_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "opportunities" ADD COLUMN "submitted_by_id" uuid;--> statement-breakpoint
ALTER TABLE "opportunities" ADD COLUMN "submission_method" text;--> statement-breakpoint
ALTER TABLE "opportunities" ADD COLUMN "submission_reference" text;--> statement-breakpoint
ALTER TABLE "opportunities" ADD COLUMN "outcome_note" text;--> statement-breakpoint
ALTER TABLE "bid_expenses" ADD CONSTRAINT "bid_expenses_opportunity_id_opportunities_id_fk" FOREIGN KEY ("opportunity_id") REFERENCES "public"."opportunities"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "contracts" ADD CONSTRAINT "contracts_opportunity_id_opportunities_id_fk" FOREIGN KEY ("opportunity_id") REFERENCES "public"."opportunities"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "guarantees" ADD CONSTRAINT "guarantees_opportunity_id_opportunities_id_fk" FOREIGN KEY ("opportunity_id") REFERENCES "public"."opportunities"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invoices" ADD CONSTRAINT "invoices_contract_id_contracts_id_fk" FOREIGN KEY ("contract_id") REFERENCES "public"."contracts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "milestones" ADD CONSTRAINT "milestones_contract_id_contracts_id_fk" FOREIGN KEY ("contract_id") REFERENCES "public"."contracts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quotes" ADD CONSTRAINT "quotes_opportunity_id_opportunities_id_fk" FOREIGN KEY ("opportunity_id") REFERENCES "public"."opportunities"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quotes" ADD CONSTRAINT "quotes_supplier_id_suppliers_id_fk" FOREIGN KEY ("supplier_id") REFERENCES "public"."suppliers"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "bid_expenses_opp_idx" ON "bid_expenses" USING btree ("opportunity_id");--> statement-breakpoint
CREATE INDEX "guarantees_opp_idx" ON "guarantees" USING btree ("opportunity_id");--> statement-breakpoint
CREATE INDEX "invoices_contract_idx" ON "invoices" USING btree ("contract_id");--> statement-breakpoint
CREATE INDEX "milestones_contract_idx" ON "milestones" USING btree ("contract_id");--> statement-breakpoint
CREATE INDEX "quotes_opp_idx" ON "quotes" USING btree ("opportunity_id");--> statement-breakpoint
ALTER TABLE "compliance_documents" ADD CONSTRAINT "compliance_documents_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "opportunities" ADD CONSTRAINT "opportunities_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "opportunities" ADD CONSTRAINT "opportunities_approved_by_id_users_id_fk" FOREIGN KEY ("approved_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "opportunities" ADD CONSTRAINT "opportunities_submitted_by_id_users_id_fk" FOREIGN KEY ("submitted_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "compliance_documents_company_idx" ON "compliance_documents" USING btree ("company_id");--> statement-breakpoint
CREATE INDEX "opportunities_company_idx" ON "opportunities" USING btree ("company_id");