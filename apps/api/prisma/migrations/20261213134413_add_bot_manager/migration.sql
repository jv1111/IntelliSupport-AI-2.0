-- CreateTable
CREATE TABLE "bot_setting" (
    "id" TEXT NOT NULL,
    "store_id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "bot_setting_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bot_reply_configuration" (
    "id" TEXT NOT NULL,
    "store_id" TEXT NOT NULL,
    "product_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "bot_reply_configuration_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bot_reply_message" (
    "id" TEXT NOT NULL,
    "configuration_id" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "question" TEXT NOT NULL,
    "answer" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "bot_reply_message_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bot_reply_follow_up" (
    "id" TEXT NOT NULL,
    "message_id" TEXT NOT NULL,
    "parent_follow_up_id" TEXT,
    "position" INTEGER NOT NULL,
    "prompt" TEXT NOT NULL,
    "answer" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "bot_reply_follow_up_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "bot_setting_store_id_key_key" ON "bot_setting"("store_id", "key");

-- CreateIndex
CREATE UNIQUE INDEX "bot_reply_configuration_store_id_product_id_key" ON "bot_reply_configuration"("store_id", "product_id");

-- CreateIndex
CREATE INDEX "bot_reply_message_configuration_id_position_idx" ON "bot_reply_message"("configuration_id", "position");

-- CreateIndex
CREATE INDEX "bot_reply_follow_up_message_id_position_idx" ON "bot_reply_follow_up"("message_id", "position");

-- CreateIndex
CREATE INDEX "bot_reply_follow_up_parent_follow_up_id_position_idx" ON "bot_reply_follow_up"("parent_follow_up_id", "position");

-- AddForeignKey
ALTER TABLE "bot_setting" ADD CONSTRAINT "bot_setting_store_id_fkey" FOREIGN KEY ("store_id") REFERENCES "store"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bot_reply_configuration" ADD CONSTRAINT "bot_reply_configuration_store_id_fkey" FOREIGN KEY ("store_id") REFERENCES "store"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bot_reply_configuration" ADD CONSTRAINT "bot_reply_configuration_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bot_reply_message" ADD CONSTRAINT "bot_reply_message_configuration_id_fkey" FOREIGN KEY ("configuration_id") REFERENCES "bot_reply_configuration"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bot_reply_follow_up" ADD CONSTRAINT "bot_reply_follow_up_message_id_fkey" FOREIGN KEY ("message_id") REFERENCES "bot_reply_message"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bot_reply_follow_up" ADD CONSTRAINT "bot_reply_follow_up_parent_follow_up_id_fkey" FOREIGN KEY ("parent_follow_up_id") REFERENCES "bot_reply_follow_up"("id") ON DELETE CASCADE ON UPDATE CASCADE;
