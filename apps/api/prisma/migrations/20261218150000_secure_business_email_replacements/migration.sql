ALTER TABLE "business_email"
ADD COLUMN "replaces_email_id" TEXT;

UPDATE "business_email"
SET
    "verification_code_hash" = NULL,
    "verification_code_expires_at" = NULL,
    "verification_attempts" = 0,
    "last_verification_sent_at" = NULL;

CREATE UNIQUE INDEX "business_email_replaces_email_id_key"
ON "business_email"("replaces_email_id");

ALTER TABLE "business_email"
ADD CONSTRAINT "business_email_replaces_email_id_fkey"
FOREIGN KEY ("replaces_email_id")
REFERENCES "business_email"("id")
ON DELETE SET NULL
ON UPDATE CASCADE;

UPDATE "business_email"
SET "is_primary" = false
WHERE "is_primary" = true
AND "verified_at" IS NULL;

WITH ranked_verified AS (
    SELECT
        "id",
        "user_business_id",
        ROW_NUMBER() OVER (
            PARTITION BY "user_business_id"
            ORDER BY "created_at", "id"
        ) AS position
    FROM "business_email"
    WHERE "verified_at" IS NOT NULL
)
UPDATE "business_email" AS email
SET "is_primary" = true
FROM ranked_verified AS ranked
WHERE email."id" = ranked."id"
AND ranked.position = 1
AND NOT EXISTS (
    SELECT 1
    FROM "business_email" AS existing
    WHERE existing."user_business_id" = ranked."user_business_id"
    AND existing."is_primary" = true
);

ALTER TABLE "business_email"
ADD CONSTRAINT "business_email_primary_requires_verified_check"
CHECK ("is_primary" = false OR "verified_at" IS NOT NULL);
