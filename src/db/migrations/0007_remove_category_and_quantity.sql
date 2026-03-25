DROP INDEX IF EXISTS "item_category_id_idx";
ALTER TABLE "item" DROP COLUMN IF EXISTS "category_id";
ALTER TABLE "item" DROP COLUMN IF EXISTS "quantity";

ALTER TABLE "item"
ALTER COLUMN "insurance_policy"
TYPE text[]
USING CASE
  WHEN "insurance_policy" IS NULL THEN NULL
  ELSE ARRAY["insurance_policy"]
END;

DROP TABLE IF EXISTS "category";
