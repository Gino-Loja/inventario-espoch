ALTER TABLE "item" ADD COLUMN "building" text;--> statement-breakpoint
ALTER TABLE "item" ADD COLUMN "floor" text;--> statement-breakpoint
ALTER TABLE "item" ADD COLUMN "area" text;--> statement-breakpoint
ALTER TABLE "item" ADD COLUMN "responsible" text;--> statement-breakpoint
ALTER TABLE "location" DROP COLUMN "building";--> statement-breakpoint
ALTER TABLE "location" DROP COLUMN "floor";--> statement-breakpoint
ALTER TABLE "location" DROP COLUMN "area";--> statement-breakpoint
ALTER TABLE "location" DROP COLUMN "responsible";