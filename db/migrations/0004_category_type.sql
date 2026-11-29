CREATE TABLE "enum_category_type" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" text NOT NULL,
	"name" text NOT NULL,
	CONSTRAINT "enum_category_type_code_unique" UNIQUE("code")
);
--> statement-breakpoint
ALTER TABLE "enum_category_type" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
INSERT INTO "enum_category_type" ("code", "name") VALUES ('HANDMADE', 'Бүтээгдэхүүн'), ('MATERIAL', 'Материал');--> statement-breakpoint
ALTER TABLE "md_category" DROP CONSTRAINT "md_category_type_parent_id_slug_unique";--> statement-breakpoint
DROP INDEX "md_product_type_category_id_index";--> statement-breakpoint
ALTER TABLE "md_category" ADD COLUMN "type_id" uuid;--> statement-breakpoint
UPDATE "md_category" SET "type_id" = "enum_category_type"."id" FROM "enum_category_type" WHERE "enum_category_type"."code" = CASE "md_category"."type" WHEN 'product' THEN 'HANDMADE' ELSE 'MATERIAL' END;--> statement-breakpoint
ALTER TABLE "md_category" ALTER COLUMN "type_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "md_category" ADD CONSTRAINT "md_category_type_id_enum_category_type_id_fk" FOREIGN KEY ("type_id") REFERENCES "public"."enum_category_type"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "md_product_category_id_index" ON "md_product" USING btree ("category_id");--> statement-breakpoint
ALTER TABLE "md_category" DROP COLUMN "type";--> statement-breakpoint
ALTER TABLE "md_product" DROP COLUMN "type";--> statement-breakpoint
ALTER TABLE "md_category" ADD CONSTRAINT "md_category_type_id_parent_id_slug_unique" UNIQUE NULLS NOT DISTINCT("type_id","parent_id","slug");--> statement-breakpoint
ALTER TABLE "md_product" ADD CONSTRAINT "md_product_availability_check" CHECK (availability in ('ready', 'made_to_order'));--> statement-breakpoint
ALTER TABLE "md_product" ADD CONSTRAINT "md_product_lead_days_check" CHECK ((availability = 'made_to_order') = (lead_days is not null));--> statement-breakpoint
ALTER TABLE "md_product" ADD CONSTRAINT "md_product_origin_check" CHECK (origin in ('Хятад', 'Турк'));
