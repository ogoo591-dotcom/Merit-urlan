CREATE TABLE "md_color" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"hex" text NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "md_color_name_unique" UNIQUE("name"),
	CONSTRAINT "md_color_hex_check" CHECK (hex ~ '^#[0-9A-Fa-f]{6}$')
);
--> statement-breakpoint
ALTER TABLE "md_color" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "md_product_variant" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"product_id" uuid NOT NULL,
	"color_id" uuid NOT NULL,
	"number" text,
	"stock" integer DEFAULT 0 NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "md_product_variant_product_id_color_id_unique" UNIQUE("product_id","color_id"),
	CONSTRAINT "md_product_variant_stock_check" CHECK (stock >= 0)
);
--> statement-breakpoint
ALTER TABLE "md_product_variant" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "md_order_item" ADD COLUMN "variant_id" uuid;--> statement-breakpoint
ALTER TABLE "md_order_item" ADD COLUMN "color_name" text;--> statement-breakpoint
ALTER TABLE "md_product_variant" ADD CONSTRAINT "md_product_variant_product_id_md_product_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."md_product"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "md_product_variant" ADD CONSTRAINT "md_product_variant_color_id_md_color_id_fk" FOREIGN KEY ("color_id") REFERENCES "public"."md_color"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "md_product_variant_color_id_index" ON "md_product_variant" USING btree ("color_id");--> statement-breakpoint
ALTER TABLE "md_order_item" ADD CONSTRAINT "md_order_item_variant_id_md_product_variant_id_fk" FOREIGN KEY ("variant_id") REFERENCES "public"."md_product_variant"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "md_order_item_variant_id_index" ON "md_order_item" USING btree ("variant_id");