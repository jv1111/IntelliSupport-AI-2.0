DO $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM "business_email"
        WHERE "verified_at" IS NOT NULL
        GROUP BY "normalized_email"
        HAVING COUNT(*) > 1
    ) THEN
        RAISE EXCEPTION 'Cannot enforce globally unique verified business emails because duplicate verified addresses already exist.';
    END IF;
END
$$;

CREATE UNIQUE INDEX "business_email_verified_normalized_email_key"
ON "business_email" ("normalized_email")
WHERE "verified_at" IS NOT NULL;
