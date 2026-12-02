ALTER TABLE "md_category" ADD COLUMN "origin" text;--> statement-breakpoint
ALTER TABLE "md_category" ADD CONSTRAINT "md_category_origin_check" CHECK (origin in ('Хятад', 'Турк'));--> statement-breakpoint
UPDATE "md_category" AS "c" SET "origin" = CASE WHEN "c"."slug" IN ('alize', 'wolans') THEN 'Турк' ELSE 'Хятад' END FROM "md_category" AS "p", "enum_category_type" AS "t" WHERE "c"."parent_id" = "p"."id" AND "p"."slug" = 'utas' AND "p"."type_id" = "t"."id" AND "t"."code" = 'MATERIAL' AND "c"."slug" IN ('navchtai', 'combed-cotton', 'burjgar', 'khamban', 'suide-cotton', 'alize', 'wolans');
