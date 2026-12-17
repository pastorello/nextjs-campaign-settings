-- CreateTable
CREATE TABLE "sessionNote" (
    "id" SERIAL NOT NULL,
    "campaignId" INTEGER NOT NULL,
    "adventureId" INTEGER,
    "playedOn" DATE NOT NULL,
    "worldDay" INTEGER,
    "title" TEXT NOT NULL,
    "body" TEXT,
    "visibleToPlayers" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sessionNote_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sessionNoteMention" (
    "noteId" INTEGER NOT NULL,
    "domain" TEXT NOT NULL,
    "recordId" INTEGER NOT NULL,

    CONSTRAINT "sessionNoteMention_pkey" PRIMARY KEY ("noteId","domain","recordId")
);

-- CreateIndex
CREATE INDEX "sessionNote_campaignId_playedOn_idx" ON "sessionNote"("campaignId", "playedOn");

-- CreateIndex
CREATE INDEX "sessionNote_adventureId_idx" ON "sessionNote"("adventureId");

-- CreateIndex
CREATE INDEX "sessionNoteMention_domain_recordId_idx" ON "sessionNoteMention"("domain", "recordId");

-- AddForeignKey
ALTER TABLE "sessionNote" ADD CONSTRAINT "sessionNote_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "campaign"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sessionNote" ADD CONSTRAINT "sessionNote_adventureId_fkey" FOREIGN KEY ("adventureId") REFERENCES "adventure"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sessionNoteMention" ADD CONSTRAINT "sessionNoteMention_noteId_fkey" FOREIGN KEY ("noteId") REFERENCES "sessionNote"("id") ON DELETE CASCADE ON UPDATE CASCADE;
