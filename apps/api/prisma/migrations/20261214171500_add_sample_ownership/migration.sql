ALTER TABLE "product"
ADD COLUMN "is_sample" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "sample_key" TEXT;

ALTER TABLE "knowledge_article"
ADD COLUMN "is_sample" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "sample_key" TEXT;

ALTER TABLE "bot_reply_configuration"
ADD COLUMN "is_sample" BOOLEAN NOT NULL DEFAULT false;

CREATE UNIQUE INDEX "product_store_id_sample_key_key"
ON "product"("store_id", "sample_key");

CREATE UNIQUE INDEX "knowledge_article_store_id_sample_key_key"
ON "knowledge_article"("store_id", "sample_key");
