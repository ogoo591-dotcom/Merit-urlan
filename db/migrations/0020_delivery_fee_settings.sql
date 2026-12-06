CREATE TABLE "md_delivery_fee" (
	"district" text PRIMARY KEY NOT NULL,
	"fee" integer DEFAULT 0 NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "md_delivery_fee_fee_check" CHECK ("md_delivery_fee"."fee" >= 0)
);
--> statement-breakpoint
ALTER TABLE "md_delivery_fee" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "md_order" DROP COLUMN "note";--> statement-breakpoint
INSERT INTO "md_delivery_fee" ("district", "fee", "is_active") VALUES ('Баянзүрх', 10000, true), ('Баянгол', 8000, true), ('Сонгинохайрхан', 12000, true), ('Сүхбаатар', 8000, true), ('Хан-Уул', 10000, true), ('Чингэлтэй', 8000, true), ('Налайх', 0, false), ('Багануур', 0, false), ('Багахангай', 0, false) ON CONFLICT ("district") DO NOTHING;