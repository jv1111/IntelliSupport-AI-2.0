CREATE TABLE "knowledge_article" (
    "id" TEXT NOT NULL,
    "store_id" TEXT NOT NULL,
    "product_id" TEXT,
    "title" TEXT NOT NULL,
    "topic" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "knowledge_article_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "knowledge_article_store_id_fkey"
        FOREIGN KEY ("store_id")
        REFERENCES "store"("id")
        ON DELETE CASCADE
        ON UPDATE CASCADE,
    CONSTRAINT "knowledge_article_product_id_fkey"
        FOREIGN KEY ("product_id")
        REFERENCES "product"("id")
        ON DELETE SET NULL
        ON UPDATE CASCADE
);

CREATE INDEX "knowledge_article_store_id_created_at_idx"
ON "knowledge_article"("store_id", "created_at");

CREATE INDEX "knowledge_article_product_id_idx"
ON "knowledge_article"("product_id");
