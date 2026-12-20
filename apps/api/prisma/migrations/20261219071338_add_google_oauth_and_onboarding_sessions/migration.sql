-- AlterTable
ALTER TABLE "sessions" ADD COLUMN     "is_onboarding" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "oauth_account" (
    "id" TEXT NOT NULL,
    "user_business_id" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "provider_subject" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "oauth_account_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "oauth_account_user_business_id_idx" ON "oauth_account"("user_business_id");

-- CreateIndex
CREATE UNIQUE INDEX "oauth_account_provider_provider_subject_key" ON "oauth_account"("provider", "provider_subject");

-- AddForeignKey
ALTER TABLE "oauth_account" ADD CONSTRAINT "oauth_account_user_business_id_fkey" FOREIGN KEY ("user_business_id") REFERENCES "user_business"("id") ON DELETE CASCADE ON UPDATE CASCADE;
