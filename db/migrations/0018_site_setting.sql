CREATE TABLE "md_site_setting" (
	"id" integer PRIMARY KEY DEFAULT 1 NOT NULL,
	"phone" text DEFAULT '' NOT NULL,
	"address" text DEFAULT '' NOT NULL,
	"facebook_url" text DEFAULT '' NOT NULL,
	"instagram_url" text DEFAULT '' NOT NULL,
	"messenger_url" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "md_site_setting_single_row" CHECK ("md_site_setting"."id" = 1)
);
--> statement-breakpoint
ALTER TABLE "md_site_setting" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
INSERT INTO "md_site_setting" ("id", "phone", "address", "facebook_url", "instagram_url", "messenger_url") VALUES (1, '9995 9939', 'Улаанбаатар хот, Баянгол дүүрэг, 4-р хороо', 'https://www.facebook.com/meriturlan', 'https://www.instagram.com/merit_urlan/', '') ON CONFLICT ("id") DO NOTHING;