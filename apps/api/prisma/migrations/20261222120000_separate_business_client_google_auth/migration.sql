ALTER TABLE "user_client"
ADD COLUMN "verified_email" TEXT;

CREATE UNIQUE INDEX "user_client_verified_email_key"
ON "user_client"("verified_email");

ALTER TABLE "oauth_account"
ADD COLUMN "account_type" TEXT NOT NULL DEFAULT 'business';

UPDATE "oauth_account"
SET "account_type" = 'client'
WHERE "user_client_id" IS NOT NULL;

DROP INDEX "oauth_account_provider_provider_subject_key";

CREATE UNIQUE INDEX "oauth_account_provider_subject_account_type_key"
ON "oauth_account"("provider", "provider_subject", "account_type");

ALTER TABLE "oauth_account"
ADD CONSTRAINT "oauth_account_account_type_owner_check"
CHECK (
    ("account_type" = 'business' AND "user_business_id" IS NOT NULL AND "user_client_id" IS NULL)
    OR
    ("account_type" = 'client' AND "user_client_id" IS NOT NULL AND "user_business_id" IS NULL)
);
