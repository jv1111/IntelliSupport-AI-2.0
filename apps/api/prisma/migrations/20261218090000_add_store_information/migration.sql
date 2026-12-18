ALTER TABLE "user_business"
ADD COLUMN "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

ALTER TABLE "store"
ADD COLUMN "description" TEXT NOT NULL DEFAULT 'Welcome to our store! We offer quality products and services with a focus on customer satisfaction.';

ALTER TABLE "store"
ADD COLUMN "slug" TEXT;

UPDATE "store"
SET "slug" =
    COALESCE(
        NULLIF(
            TRIM(BOTH '-' FROM LOWER(REGEXP_REPLACE("name", '[^a-zA-Z0-9]+', '-', 'g'))),
            ''
        ),
        'store'
    ) || '-' || "id";

ALTER TABLE "store"
ALTER COLUMN "slug" SET NOT NULL;

CREATE UNIQUE INDEX "store_slug_key"
ON "store"("slug");
