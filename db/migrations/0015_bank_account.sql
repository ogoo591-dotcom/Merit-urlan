CREATE TABLE "fin_bank_account" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"bank_name" text NOT NULL,
	"account_number" text NOT NULL,
	"iban" text NOT NULL,
	"holder_name" text NOT NULL,
	"is_active" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "fin_bank_account" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "fin_payment" ADD COLUMN "bank_account_id" uuid;--> statement-breakpoint
CREATE UNIQUE INDEX "fin_bank_account_active_unique" ON "fin_bank_account" USING btree ("is_active") WHERE is_active;--> statement-breakpoint
ALTER TABLE "fin_payment" ADD CONSTRAINT "fin_payment_bank_account_id_fin_bank_account_id_fk" FOREIGN KEY ("bank_account_id") REFERENCES "public"."fin_bank_account"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "fin_payment_bank_account_id_index" ON "fin_payment" USING btree ("bank_account_id");