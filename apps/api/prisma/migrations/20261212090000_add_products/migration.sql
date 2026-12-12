CREATE TABLE "product" (
    "id" TEXT NOT NULL,
    "store_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "sku" TEXT,
    "description" TEXT NOT NULL,
    "organization" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "product_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "product_store_id_fkey"
        FOREIGN KEY ("store_id")
        REFERENCES "store"("id")
        ON DELETE CASCADE
        ON UPDATE CASCADE
);

CREATE INDEX "product_store_id_created_at_idx"
ON "product"("store_id", "created_at");
