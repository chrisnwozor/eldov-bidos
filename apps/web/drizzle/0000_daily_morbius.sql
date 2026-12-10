CREATE TABLE "compliance_documents" (
	"id" text PRIMARY KEY NOT NULL,
	"document_type" text NOT NULL,
	"document_name" text NOT NULL,
	"category" text NOT NULL,
	"certificate_number" text DEFAULT '' NOT NULL,
	"issuing_authority" text DEFAULT '' NOT NULL,
	"issue_date" date,
	"expiry_date" date,
	"status" text DEFAULT 'Missing' NOT NULL,
	"notes" text DEFAULT '' NOT NULL,
	"file_name" text,
	"file_type" text,
	"review_state" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "opportunities" (
	"id" text PRIMARY KEY NOT NULL,
	"reference" text NOT NULL,
	"title" text NOT NULL,
	"agency" text NOT NULL,
	"lot_number" text,
	"category" text NOT NULL,
	"source" text NOT NULL,
	"publication_date" date NOT NULL,
	"deadline" date,
	"submitted_at" date,
	"stage" text NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"readiness" integer DEFAULT 0 NOT NULL,
	"owner" text NOT NULL,
	"estimated_value" double precision DEFAULT 0 NOT NULL,
	"currency" text NOT NULL,
	"value_label" text NOT NULL,
	"location" text NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"uploaded_file_name" text,
	"is_temporary" boolean DEFAULT false NOT NULL,
	"intake_review" jsonb,
	"compliance_review" jsonb,
	"assessment" jsonb,
	"submission" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "compliance_documents_status_idx" ON "compliance_documents" USING btree ("status");--> statement-breakpoint
CREATE INDEX "compliance_documents_expiry_idx" ON "compliance_documents" USING btree ("expiry_date");--> statement-breakpoint
CREATE INDEX "compliance_documents_type_idx" ON "compliance_documents" USING btree ("document_type");--> statement-breakpoint
CREATE INDEX "opportunities_status_idx" ON "opportunities" USING btree ("status");--> statement-breakpoint
CREATE INDEX "opportunities_stage_idx" ON "opportunities" USING btree ("stage");--> statement-breakpoint
CREATE INDEX "opportunities_deadline_idx" ON "opportunities" USING btree ("deadline");--> statement-breakpoint
CREATE INDEX "opportunities_owner_idx" ON "opportunities" USING btree ("owner");