CREATE TABLE "client_product_bookmark" (
    "user_client_id" TEXT NOT NULL,
    "product_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "client_product_bookmark_pkey" PRIMARY KEY ("user_client_id", "product_id")
);

CREATE INDEX "client_product_bookmark_user_client_id_created_at_idx"
ON "client_product_bookmark"("user_client_id", "created_at");

CREATE INDEX "client_product_bookmark_product_id_idx"
ON "client_product_bookmark"("product_id");

ALTER TABLE "client_product_bookmark"
ADD CONSTRAINT "client_product_bookmark_user_client_id_fkey"
FOREIGN KEY ("user_client_id")
REFERENCES "user_client"("id")
ON DELETE CASCADE
ON UPDATE CASCADE;

ALTER TABLE "client_product_bookmark"
ADD CONSTRAINT "client_product_bookmark_product_id_fkey"
FOREIGN KEY ("product_id")
REFERENCES "product"("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
