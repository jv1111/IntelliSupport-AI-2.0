ALTER TABLE "knowledge_article"
ADD COLUMN "product_id" TEXT;

ALTER TABLE "knowledge_article"
ALTER COLUMN "topic" SET NOT NULL;

CREATE INDEX "knowledge_article_product_id_idx"
ON "knowledge_article"("product_id");

ALTER TABLE "knowledge_article"
ADD CONSTRAINT "knowledge_article_product_id_fkey"
FOREIGN KEY ("product_id")
REFERENCES "product"("id")
ON DELETE SET NULL
ON UPDATE CASCADE;
