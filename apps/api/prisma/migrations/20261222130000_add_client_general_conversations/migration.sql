ALTER TABLE "conversation"
ADD COLUMN "user_client_id" TEXT,
ADD COLUMN "general_chat_key" TEXT;

CREATE UNIQUE INDEX "conversation_general_chat_key_key"
ON "conversation"("general_chat_key");

CREATE INDEX "conversation_user_client_id_idx"
ON "conversation"("user_client_id");

ALTER TABLE "conversation"
ADD CONSTRAINT "conversation_user_client_id_fkey"
FOREIGN KEY ("user_client_id")
REFERENCES "user_client"("id")
ON DELETE SET NULL
ON UPDATE CASCADE;
