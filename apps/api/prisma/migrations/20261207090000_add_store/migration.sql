CREATE TABLE "store" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "user_business_id" TEXT NOT NULL,
    CONSTRAINT "store_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "store_user_business_id_fkey"
        FOREIGN KEY ("user_business_id")
        REFERENCES "user_business"("id")
        ON DELETE CASCADE
        ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "store_name_key"
ON "store"("name");

CREATE UNIQUE INDEX "store_user_business_id_key"
ON "store"("user_business_id");
