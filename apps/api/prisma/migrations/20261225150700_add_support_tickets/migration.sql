CREATE TYPE "SupportTicketStatus" AS ENUM ('OPEN', 'IN_PROGRESS', 'RESOLVED');

CREATE TYPE "SupportTicketPriority" AS ENUM ('HIGH', 'MEDIUM', 'LOW');

CREATE TABLE "support_ticket" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "status" "SupportTicketStatus" NOT NULL DEFAULT 'OPEN',
    "priority" "SupportTicketPriority" NOT NULL DEFAULT 'MEDIUM',
    "store_id" TEXT NOT NULL,
    "user_client_id" TEXT,
    "product_id" TEXT,
    "product_name" TEXT,
    "customer_name" TEXT,
    "customer_email" TEXT,
    "conversation_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "support_ticket_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "support_ticket_message" (
    "id" TEXT NOT NULL,
    "ticket_id" TEXT NOT NULL,
    "sender_type" "ConversationSenderType" NOT NULL,
    "message_type" "ConversationMessageType" NOT NULL,
    "content" TEXT NOT NULL,
    "metadata" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "support_ticket_message_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "support_ticket_code_key"
ON "support_ticket"("code");

CREATE UNIQUE INDEX "support_ticket_conversation_id_key"
ON "support_ticket"("conversation_id");

CREATE INDEX "support_ticket_store_id_created_at_idx"
ON "support_ticket"("store_id", "created_at");

CREATE INDEX "support_ticket_store_id_status_updated_at_idx"
ON "support_ticket"("store_id", "status", "updated_at");

CREATE INDEX "support_ticket_user_client_id_idx"
ON "support_ticket"("user_client_id");

CREATE INDEX "support_ticket_product_id_idx"
ON "support_ticket"("product_id");

CREATE INDEX "support_ticket_message_ticket_id_created_at_idx"
ON "support_ticket_message"("ticket_id", "created_at");

ALTER TABLE "support_ticket"
ADD CONSTRAINT "support_ticket_store_id_fkey"
FOREIGN KEY ("store_id") REFERENCES "store"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "support_ticket"
ADD CONSTRAINT "support_ticket_user_client_id_fkey"
FOREIGN KEY ("user_client_id") REFERENCES "user_client"("id")
ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "support_ticket"
ADD CONSTRAINT "support_ticket_product_id_fkey"
FOREIGN KEY ("product_id") REFERENCES "product"("id")
ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "support_ticket"
ADD CONSTRAINT "support_ticket_conversation_id_fkey"
FOREIGN KEY ("conversation_id") REFERENCES "conversation"("id")
ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "support_ticket_message"
ADD CONSTRAINT "support_ticket_message_ticket_id_fkey"
FOREIGN KEY ("ticket_id") REFERENCES "support_ticket"("id")
ON DELETE CASCADE ON UPDATE CASCADE;
