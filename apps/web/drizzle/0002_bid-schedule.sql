CREATE TABLE "bid_opening_results" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"opportunity_id" uuid NOT NULL,
	"bidder_name" text NOT NULL,
	"price_kobo" bigint,
	"is_us" boolean DEFAULT false NOT NULL,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "opportunities" ADD COLUMN "pre_bid_meeting_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "opportunities" ADD COLUMN "site_visit_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "opportunities" ADD COLUMN "clarification_deadline" date;--> statement-breakpoint
ALTER TABLE "opportunities" ADD COLUMN "source_of_advert" text;--> statement-breakpoint
ALTER TABLE "bid_opening_results" ADD CONSTRAINT "bid_opening_results_opportunity_id_opportunities_id_fk" FOREIGN KEY ("opportunity_id") REFERENCES "public"."opportunities"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "bid_opening_results_opp_idx" ON "bid_opening_results" USING btree ("opportunity_id");