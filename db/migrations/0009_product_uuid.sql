CREATE TABLE "_product_id_map" AS SELECT "id" AS "old_id", gen_random_uuid()::text AS "new_id" FROM "md_product";--> statement-breakpoint
ALTER TABLE "md_product_image" DROP CONSTRAINT "md_product_image_product_id_md_product_id_fk";--> statement-breakpoint
ALTER TABLE "rl_product_color" DROP CONSTRAINT "rl_product_color_product_id_md_product_id_fk";--> statement-breakpoint
ALTER TABLE "rl_course_material" DROP CONSTRAINT "rl_course_material_product_id_md_product_id_fk";--> statement-breakpoint
ALTER TABLE "md_pattern_material" DROP CONSTRAINT "md_pattern_material_product_id_md_product_id_fk";--> statement-breakpoint
ALTER TABLE "md_order_item" DROP CONSTRAINT "md_order_item_product_id_md_product_id_fk";--> statement-breakpoint
UPDATE "md_product_image" SET "product_id" = "m"."new_id" FROM "_product_id_map" AS "m" WHERE "md_product_image"."product_id" = "m"."old_id";--> statement-breakpoint
UPDATE "rl_product_color" SET "product_id" = "m"."new_id" FROM "_product_id_map" AS "m" WHERE "rl_product_color"."product_id" = "m"."old_id";--> statement-breakpoint
UPDATE "rl_course_material" SET "product_id" = "m"."new_id" FROM "_product_id_map" AS "m" WHERE "rl_course_material"."product_id" = "m"."old_id";--> statement-breakpoint
UPDATE "md_pattern_material" SET "product_id" = "m"."new_id" FROM "_product_id_map" AS "m" WHERE "md_pattern_material"."product_id" = "m"."old_id";--> statement-breakpoint
UPDATE "md_order_item" SET "product_id" = "m"."new_id" FROM "_product_id_map" AS "m" WHERE "md_order_item"."product_id" = "m"."old_id";--> statement-breakpoint
UPDATE "md_product" SET "id" = "m"."new_id" FROM "_product_id_map" AS "m" WHERE "md_product"."id" = "m"."old_id";--> statement-breakpoint
ALTER TABLE "md_product" ALTER COLUMN "id" SET DATA TYPE uuid USING "id"::uuid;--> statement-breakpoint
ALTER TABLE "md_product" ALTER COLUMN "id" SET DEFAULT gen_random_uuid();--> statement-breakpoint
ALTER TABLE "md_product_image" ALTER COLUMN "product_id" SET DATA TYPE uuid USING "product_id"::uuid;--> statement-breakpoint
ALTER TABLE "rl_product_color" ALTER COLUMN "product_id" SET DATA TYPE uuid USING "product_id"::uuid;--> statement-breakpoint
ALTER TABLE "rl_course_material" ALTER COLUMN "product_id" SET DATA TYPE uuid USING "product_id"::uuid;--> statement-breakpoint
ALTER TABLE "md_pattern_material" ALTER COLUMN "product_id" SET DATA TYPE uuid USING "product_id"::uuid;--> statement-breakpoint
ALTER TABLE "md_order_item" ALTER COLUMN "product_id" SET DATA TYPE uuid USING "product_id"::uuid;--> statement-breakpoint
ALTER TABLE "md_product_image" ADD CONSTRAINT "md_product_image_product_id_md_product_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."md_product"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rl_product_color" ADD CONSTRAINT "rl_product_color_product_id_md_product_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."md_product"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rl_course_material" ADD CONSTRAINT "rl_course_material_product_id_md_product_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."md_product"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "md_pattern_material" ADD CONSTRAINT "md_pattern_material_product_id_md_product_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."md_product"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "md_order_item" ADD CONSTRAINT "md_order_item_product_id_md_product_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."md_product"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
DROP TABLE "_product_id_map";