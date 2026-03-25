ALTER TABLE "category" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
DROP TABLE "category" CASCADE;--> statement-breakpoint
DROP INDEX "item_category_id_idx";--> statement-breakpoint
ALTER TABLE "item"
ALTER COLUMN "insurance_policy"
TYPE text[]
USING CASE
  WHEN "insurance_policy" IS NULL THEN NULL
  ELSE ARRAY["insurance_policy"]
END;--> statement-breakpoint
ALTER TABLE "item" DROP COLUMN "category_id";--> statement-breakpoint
ALTER TABLE "item" DROP COLUMN "quantity";
