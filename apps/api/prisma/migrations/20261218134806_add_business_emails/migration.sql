CREATE TABLE "business_email" (
    "id" TEXT NOT NULL,
    "user_business_id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "normalized_email" TEXT NOT NULL,
    "is_primary" BOOLEAN NOT NULL DEFAULT false,
    "verified_at" TIMESTAMP(3),
    "verification_code_hash" TEXT,
    "verification_code_expires_at" TIMESTAMP(3),
    "verification_attempts" INTEGER NOT NULL DEFAULT 0,
    "last_verification_sent_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "business_email_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "business_email_user_business_id_fkey"
        FOREIGN KEY ("user_business_id")
        REFERENCES "user_business"("id")
        ON DELETE CASCADE
        ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "business_email_owner_normalized_email_key"
ON "business_email"("user_business_id", "normalized_email");

CREATE INDEX "business_email_user_business_id_created_at_idx"
ON "business_email"("user_business_id", "created_at");

CREATE UNIQUE INDEX "business_email_one_primary_per_owner_idx"
ON "business_email"("user_business_id")
WHERE "is_primary" = true;
