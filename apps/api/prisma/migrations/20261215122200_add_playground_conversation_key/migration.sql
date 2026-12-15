ALTER TABLE "conversation"
ADD COLUMN "playground_key" TEXT;

CREATE UNIQUE INDEX "conversation_playground_key_key"
ON "conversation"("playground_key");
