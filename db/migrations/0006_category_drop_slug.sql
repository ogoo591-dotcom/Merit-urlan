ALTER TABLE "md_category" DROP CONSTRAINT "md_category_type_id_parent_id_slug_unique";--> statement-breakpoint
ALTER TABLE "md_category" DROP COLUMN "slug";--> statement-breakpoint
ALTER TABLE "md_category" ADD CONSTRAINT "md_category_type_id_parent_id_name_unique" UNIQUE NULLS NOT DISTINCT("type_id","parent_id","name");