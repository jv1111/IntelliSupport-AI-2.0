CREATE TABLE "user_client" (
    "id" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "user_client_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "user_client_username_key"
ON "user_client"("username");

ALTER TABLE "sessions"
ADD CONSTRAINT "sessions_user_client_id_fkey"
FOREIGN KEY ("user_client_id")
REFERENCES "user_client"("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
