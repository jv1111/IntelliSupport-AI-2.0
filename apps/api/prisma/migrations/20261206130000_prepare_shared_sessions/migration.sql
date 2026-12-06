ALTER TABLE "sessions"
DROP CONSTRAINT "sessions_user_id_fkey";

ALTER TABLE "sessions"
RENAME COLUMN "user_id" TO "user_business_id";

ALTER TABLE "sessions"
ALTER COLUMN "user_business_id" DROP NOT NULL;

ALTER TABLE "sessions"
ADD COLUMN "user_client_id" TEXT;

ALTER TABLE "sessions"
ADD CONSTRAINT "sessions_user_business_id_fkey"
FOREIGN KEY ("user_business_id")
REFERENCES "user_business"("id")
ON DELETE CASCADE
ON UPDATE CASCADE;

ALTER TABLE "sessions"
ADD CONSTRAINT "sessions_owner_check"
CHECK (
    ("user_business_id" IS NOT NULL AND "user_client_id" IS NULL)
    OR
    ("user_business_id" IS NULL AND "user_client_id" IS NOT NULL)
);

ALTER INDEX "sessions_user_id_idx"
RENAME TO "sessions_user_business_id_idx";

CREATE INDEX "sessions_user_client_id_idx"
ON "sessions"("user_client_id");
