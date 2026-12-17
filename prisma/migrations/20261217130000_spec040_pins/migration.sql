-- CreateTable
CREATE TABLE "pin" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "userId" UUID NOT NULL,
    "system" TEXT NOT NULL,
    "domain" TEXT NOT NULL,
    "recordId" INTEGER NOT NULL,
    "position" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pin_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "pin_userId_system_position_idx" ON "pin"("userId", "system", "position");

-- CreateIndex
CREATE INDEX "pin_domain_recordId_idx" ON "pin"("domain", "recordId");

-- CreateIndex
CREATE UNIQUE INDEX "pin_userId_system_domain_recordId_key" ON "pin"("userId", "system", "domain", "recordId");

-- AddForeignKey
ALTER TABLE "pin" ADD CONSTRAINT "pin_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
