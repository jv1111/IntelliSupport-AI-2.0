ALTER TABLE "knowledge_article"
DROP CONSTRAINT IF EXISTS "knowledge_article_product_id_fkey";

ALTER TABLE "knowledge_article"
ADD CONSTRAINT "knowledge_article_product_id_fkey"
FOREIGN KEY ("product_id")
REFERENCES "product"("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
