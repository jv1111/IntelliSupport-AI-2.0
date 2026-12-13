ALTER TABLE "knowledge_article"
ADD COLUMN IF NOT EXISTS "product_id" TEXT;

ALTER TABLE "knowledge_article"
ALTER COLUMN "topic" SET NOT NULL;

CREATE INDEX IF NOT EXISTS "knowledge_article_product_id_idx"
ON "knowledge_article"("product_id");

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'knowledge_article_product_id_fkey'
          AND conrelid = 'public.knowledge_article'::regclass
    ) THEN
        ALTER TABLE "knowledge_article"
        ADD CONSTRAINT "knowledge_article_product_id_fkey"
        FOREIGN KEY ("product_id")
        REFERENCES "product"("id")
        ON DELETE SET NULL
        ON UPDATE CASCADE;
    END IF;
END
$$;
