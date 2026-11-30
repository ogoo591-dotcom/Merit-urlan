ALTER TABLE "md_product" DROP CONSTRAINT "md_product_availability_check";--> statement-breakpoint
ALTER TABLE "md_product" DROP CONSTRAINT "md_product_lead_days_check";--> statement-breakpoint
ALTER TABLE "md_product" ALTER COLUMN "availability" SET DEFAULT 'READY';--> statement-breakpoint
UPDATE "md_product" SET "availability" = upper("availability") WHERE "availability" <> upper("availability");--> statement-breakpoint
ALTER TABLE "md_product" ADD CONSTRAINT "md_product_availability_check" CHECK (availability in ('READY', 'MADE_TO_ORDER'));--> statement-breakpoint
ALTER TABLE "md_product" ADD CONSTRAINT "md_product_lead_days_check" CHECK ((availability = 'MADE_TO_ORDER') = (lead_days is not null));