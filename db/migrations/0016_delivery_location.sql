ALTER TABLE "md_address" ADD COLUMN "lat" double precision;--> statement-breakpoint
ALTER TABLE "md_address" ADD COLUMN "lng" double precision;--> statement-breakpoint
ALTER TABLE "md_order" ADD COLUMN "address_lat" double precision;--> statement-breakpoint
ALTER TABLE "md_order" ADD COLUMN "address_lng" double precision;--> statement-breakpoint
ALTER TABLE "md_address" ADD CONSTRAINT "md_address_location_check" CHECK (("md_address"."lat" is null) = ("md_address"."lng" is null));--> statement-breakpoint
ALTER TABLE "md_order" ADD CONSTRAINT "md_order_location_check" CHECK (("md_order"."address_lat" is null) = ("md_order"."address_lng" is null));