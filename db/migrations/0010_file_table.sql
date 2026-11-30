CREATE TABLE "enum_file_type" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" text NOT NULL,
	"name" text NOT NULL,
	CONSTRAINT "enum_file_type_code_unique" UNIQUE("code")
);
--> statement-breakpoint
ALTER TABLE "enum_file_type" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
INSERT INTO "enum_file_type" ("code", "name") VALUES ('PRODUCT_IMAGE', 'Барааны зураг'), ('COURSE_COVER', 'Сургалтын нүүр зураг'), ('COURSE_IMAGE', 'Сургалтын зураг'), ('PATTERN_COVER', 'Схемийн нүүр зураг'), ('PATTERN_FILE', 'Схемийн PDF');--> statement-breakpoint
CREATE TABLE "md_file" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"type_id" uuid NOT NULL,
	"product_id" uuid,
	"course_id" text,
	"pattern_id" text,
	"path" text NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "md_file_owner_check" CHECK (num_nonnulls(product_id, course_id, pattern_id) = 1)
);
--> statement-breakpoint
ALTER TABLE "md_file" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
INSERT INTO "md_file" ("type_id", "product_id", "path", "position", "created_at", "updated_at") SELECT "eft"."id", "mpi"."product_id", "mpi"."path", "mpi"."position", "mpi"."created_at", "mpi"."updated_at" FROM "md_product_image" AS "mpi" CROSS JOIN "enum_file_type" AS "eft" WHERE "eft"."code" = 'PRODUCT_IMAGE';--> statement-breakpoint
DROP TABLE "md_color" CASCADE;--> statement-breakpoint
DROP TABLE "md_product_image" CASCADE;--> statement-breakpoint
DROP TABLE "rl_product_color" CASCADE;--> statement-breakpoint
ALTER TABLE "md_file" ADD CONSTRAINT "md_file_type_id_enum_file_type_id_fk" FOREIGN KEY ("type_id") REFERENCES "public"."enum_file_type"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "md_file" ADD CONSTRAINT "md_file_product_id_md_product_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."md_product"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "md_file" ADD CONSTRAINT "md_file_course_id_md_course_id_fk" FOREIGN KEY ("course_id") REFERENCES "public"."md_course"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "md_file" ADD CONSTRAINT "md_file_pattern_id_md_pattern_id_fk" FOREIGN KEY ("pattern_id") REFERENCES "public"."md_pattern"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "md_file_product_id_position_index" ON "md_file" USING btree ("product_id","position");--> statement-breakpoint
CREATE INDEX "md_file_course_id_position_index" ON "md_file" USING btree ("course_id","position");--> statement-breakpoint
CREATE INDEX "md_file_pattern_id_position_index" ON "md_file" USING btree ("pattern_id","position");