CREATE TABLE "md_telegram_invite" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"course_id" text NOT NULL,
	"chat_id" text NOT NULL,
	"invite_link" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"telegram_user_id" bigint,
	"telegram_username" text,
	"telegram_name" text,
	"joined_at" timestamp with time zone,
	"removed_at" timestamp with time zone,
	"removed_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "md_telegram_invite_invite_link_unique" UNIQUE("invite_link")
);
--> statement-breakpoint
ALTER TABLE "md_telegram_invite" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "md_course" ADD COLUMN "telegram_chat_id" text;--> statement-breakpoint
ALTER TABLE "md_telegram_invite" ADD CONSTRAINT "md_telegram_invite_user_id_md_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."md_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "md_telegram_invite" ADD CONSTRAINT "md_telegram_invite_course_id_md_course_id_fk" FOREIGN KEY ("course_id") REFERENCES "public"."md_course"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "md_telegram_invite_user_id_course_id_index" ON "md_telegram_invite" USING btree ("user_id","course_id");--> statement-breakpoint
CREATE INDEX "md_telegram_invite_course_id_index" ON "md_telegram_invite" USING btree ("course_id");--> statement-breakpoint
CREATE INDEX "md_telegram_invite_telegram_user_id_index" ON "md_telegram_invite" USING btree ("telegram_user_id");