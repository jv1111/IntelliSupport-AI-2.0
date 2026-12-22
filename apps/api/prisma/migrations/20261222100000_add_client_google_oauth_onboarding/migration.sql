ALTER TABLE "user_client"
ALTER COLUMN "username" DROP NOT NULL;

ALTER TABLE "user_client"
ALTER COLUMN "password_hash" DROP NOT NULL;

ALTER TABLE "oauth_account"
ALTER COLUMN "user_business_id" DROP NOT NULL;

ALTER TABLE "oauth_account"
ADD COLUMN "user_client_id" TEXT;

CREATE INDEX "oauth_account_user_client_id_idx"
ON "oauth_account"("user_client_id");

ALTER TABLE "oauth_account"
ADD CONSTRAINT "oauth_account_user_client_id_fkey"
FOREIGN KEY ("user_client_id")
REFERENCES "user_client"("id")
ON DELETE CASCADE
ON UPDATE CASCADE;

ALTER TABLE "oauth_account"
ADD CONSTRAINT "oauth_account_owner_check"
CHECK (num_nonnulls("user_business_id", "user_client_id") = 1);
