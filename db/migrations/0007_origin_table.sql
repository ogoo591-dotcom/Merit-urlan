CREATE TABLE "md_origin" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "md_origin_name_unique" UNIQUE("name")
);
--> statement-breakpoint
ALTER TABLE "md_origin" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "md_category" ADD COLUMN "origin_id" uuid;--> statement-breakpoint
ALTER TABLE "md_product" ADD COLUMN "origin_id" uuid;--> statement-breakpoint
ALTER TABLE "md_category" ADD CONSTRAINT "md_category_origin_id_md_origin_id_fk" FOREIGN KEY ("origin_id") REFERENCES "public"."md_origin"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "md_product" ADD CONSTRAINT "md_product_origin_id_md_origin_id_fk" FOREIGN KEY ("origin_id") REFERENCES "public"."md_origin"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
INSERT INTO "md_origin" ("name", "position") VALUES ('Турк', 0), ('Хятад', 1);--> statement-breakpoint
UPDATE "md_category" SET "origin_id" = "md_origin"."id" FROM "md_origin" WHERE "md_origin"."name" = "md_category"."origin";--> statement-breakpoint
UPDATE "md_product" SET "origin_id" = "md_origin"."id" FROM "md_origin" WHERE "md_origin"."name" = "md_product"."origin";
