CREATE TABLE "client_email" (
    "id" TEXT NOT NULL,
    "user_client_id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "normalized_email" TEXT NOT NULL,
    "replaces_email_id" TEXT,
    "is_primary" BOOLEAN NOT NULL DEFAULT false,
    "verified_at" TIMESTAMP(3),
    "verification_code_hash" TEXT,
    "verification_code_expires_at" TIMESTAMP(3),
    "verification_attempts" INTEGER NOT NULL DEFAULT 0,
    "last_verification_sent_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "client_email_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "client_email_user_client_id_fkey"
        FOREIGN KEY ("user_client_id")
        REFERENCES "user_client"("id")
        ON DELETE CASCADE
        ON UPDATE CASCADE,
    CONSTRAINT "client_email_replaces_email_id_fkey"
        FOREIGN KEY ("replaces_email_id")
        REFERENCES "client_email"("id")
        ON DELETE SET NULL
        ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "client_email_owner_normalized_email_key"
    ON "client_email"("user_client_id", "normalized_email");

CREATE UNIQUE INDEX "client_email_verified_normalized_email_key"
    ON "client_email"("normalized_email")
    WHERE "verified_at" IS NOT NULL;

CREATE UNIQUE INDEX "client_email_one_primary_per_owner_idx"
    ON "client_email"("user_client_id")
    WHERE "is_primary" = true;

CREATE UNIQUE INDEX "client_email_replaces_email_id_key"
    ON "client_email"("replaces_email_id");

CREATE INDEX "client_email_user_client_id_created_at_idx"
    ON "client_email"("user_client_id", "created_at");

CREATE INDEX "client_email_normalized_email_idx"
    ON "client_email"("normalized_email");

INSERT INTO "client_email" (
    "id",
    "user_client_id",
    "email",
    "normalized_email",
    "is_primary",
    "verified_at",
    "created_at",
    "updated_at"
)
SELECT
    'client-email-' || md5("id" || clock_timestamp()::text),
    "id",
    "verified_email",
    lower(trim("verified_email")),
    true,
    "created_at",
    "created_at",
    "created_at"
FROM "user_client"
WHERE "verified_email" IS NOT NULL
  AND trim("verified_email") <> '';
