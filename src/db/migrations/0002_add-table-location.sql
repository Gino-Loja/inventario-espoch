CREATE TABLE "location" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "location_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"name" text NOT NULL,
	"code" text,
	"description" text,
	"building" text,
	"floor" text,
	"area" text,
	"responsible" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "location_code_unique" UNIQUE("code")
);
--> statement-breakpoint
ALTER TABLE "item" ADD COLUMN "location_id" bigint;--> statement-breakpoint
ALTER TABLE "item" ADD COLUMN "detail_location" text;--> statement-breakpoint
ALTER TABLE "item" ADD CONSTRAINT "item_location_id_location_id_fk" FOREIGN KEY ("location_id") REFERENCES "public"."location"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "item_location_id_idx" ON "item" USING btree ("location_id");--> statement-breakpoint
ALTER TABLE "item" DROP COLUMN "location";--> statement-breakpoint
ALTER TABLE "item" DROP COLUMN "department";--> statement-breakpoint
DROP TYPE "public"."item_location";