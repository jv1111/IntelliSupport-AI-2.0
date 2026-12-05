CREATE TABLE IF NOT EXISTS "user_business" (
    "id" TEXT NOT NULL,
    "username" TEXT,
    "password_hash" TEXT,
    CONSTRAINT "user_business_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "user_business"
ADD COLUMN IF NOT EXISTS "password_hash" TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS "user_business_username_key"
ON "user_business"("username");
