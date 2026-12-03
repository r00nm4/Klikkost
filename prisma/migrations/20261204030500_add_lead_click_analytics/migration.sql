-- CreateEnum
CREATE TYPE "LeadEventType" AS ENUM ('WHATSAPP_CLICK', 'VERIFIED_SPOTLIGHT_CLICK', 'DETAIL_VIEW');

-- CreateTable
CREATE TABLE "LeadClickEvent" (
    "id" TEXT NOT NULL,
    "kostId" TEXT NOT NULL,
    "eventType" "LeadEventType" NOT NULL,
    "sourcePage" TEXT NOT NULL,
    "messagePreview" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LeadClickEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "LeadClickEvent_createdAt_idx" ON "LeadClickEvent"("createdAt");

-- CreateIndex
CREATE INDEX "LeadClickEvent_kostId_eventType_idx" ON "LeadClickEvent"("kostId", "eventType");

-- AddForeignKey
ALTER TABLE "LeadClickEvent" ADD CONSTRAINT "LeadClickEvent_kostId_fkey" FOREIGN KEY ("kostId") REFERENCES "Kost"("id") ON DELETE CASCADE ON UPDATE CASCADE;
