CREATE TYPE "public"."item_location" AS ENUM('Campus Norte', 'Campus Centro');--> statement-breakpoint
CREATE TYPE "public"."item_status" AS ENUM('Bueno', 'Regular', 'Malo');--> statement-breakpoint
CREATE TABLE "item" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "item_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"code" text NOT NULL,
	"old_code" text,
	"name" text NOT NULL,
	"serial_number" text,
	"model" text,
	"brand" text,
	"asset_type" text,
	"location" "item_location" NOT NULL,
	"department" text,
	"status" "item_status" NOT NULL,
	"acquisition_date" timestamp with time zone NOT NULL,
	"price" numeric(12, 2),
	"insurance_policy" text,
	"photos" text[],
	"acta" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "item_code_unique" UNIQUE("code")
);
