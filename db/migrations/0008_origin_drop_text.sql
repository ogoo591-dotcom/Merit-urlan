ALTER TABLE "md_category" DROP CONSTRAINT "md_category_origin_check";--> statement-breakpoint
ALTER TABLE "md_product" DROP CONSTRAINT "md_product_origin_check";--> statement-breakpoint
ALTER TABLE "md_category" DROP COLUMN "origin";--> statement-breakpoint
ALTER TABLE "md_product" DROP COLUMN "origin";