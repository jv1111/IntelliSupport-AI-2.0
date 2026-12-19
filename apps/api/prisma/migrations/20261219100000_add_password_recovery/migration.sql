CREATE TABLE "password_reset_challenge" (
    "id" TEXT NOT NULL,
    "user_business_id" TEXT NOT NULL,
    "business_email_id" TEXT NOT NULL,
    "code_hash" TEXT NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "consumed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "password_reset_challenge_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "password_reset_token" (
    "id" TEXT NOT NULL,
    "user_business_id" TEXT NOT NULL,
    "token_hash" TEXT NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "consumed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "password_reset_token_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "password_reset_token_token_hash_key"
ON "password_reset_token"("token_hash");

CREATE INDEX "password_reset_challenge_user_business_id_created_at_idx"
ON "password_reset_challenge"("user_business_id", "created_at");

CREATE INDEX "password_reset_challenge_expires_at_idx"
ON "password_reset_challenge"("expires_at");

CREATE INDEX "password_reset_token_user_business_id_expires_at_idx"
ON "password_reset_token"("user_business_id", "expires_at");

ALTER TABLE "password_reset_challenge"
ADD CONSTRAINT "password_reset_challenge_user_business_id_fkey"
FOREIGN KEY ("user_business_id") REFERENCES "user_business"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "password_reset_challenge"
ADD CONSTRAINT "password_reset_challenge_business_email_id_fkey"
FOREIGN KEY ("business_email_id") REFERENCES "business_email"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "password_reset_token"
ADD CONSTRAINT "password_reset_token_user_business_id_fkey"
FOREIGN KEY ("user_business_id") REFERENCES "user_business"("id")
ON DELETE CASCADE ON UPDATE CASCADE;
