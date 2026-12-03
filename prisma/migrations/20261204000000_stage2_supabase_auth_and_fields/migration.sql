-- CreateEnum
CREATE TYPE "OwnerVerificationStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "KostArea" AS ENUM ('SEKARAN', 'BANARAN', 'PATEMON', 'LAINNYA');

-- CreateEnum
CREATE TYPE "KostTier" AS ENUM ('REGULER', 'VERIFIED');

-- CreateEnum
CREATE TYPE "PublishStatus" AS ENUM ('DRAFT', 'PENDING_REVIEW', 'PUBLISHED', 'ARCHIVED');

-- AlterTable User
ALTER TABLE "User" RENAME COLUMN "name" TO "fullName";
ALTER TABLE "User" DROP COLUMN IF EXISTS "passwordHash";
ALTER TABLE "User" ADD COLUMN "phoneWhatsApp" TEXT;
ALTER TABLE "User" ADD COLUMN "verificationStatus" "OwnerVerificationStatus" NOT NULL DEFAULT 'PENDING';
ALTER TABLE "User" ADD COLUMN "rejectionNote" TEXT;
ALTER TABLE "User" ALTER COLUMN "role" SET DEFAULT 'OWNER';

UPDATE "User" SET "verificationStatus" = 'APPROVED' WHERE "role" = 'ADMIN';

-- AlterTable Kost
DROP INDEX IF EXISTS "Kost_gender_verificationStatus_minPrice_idx";

ALTER TABLE "Kost" RENAME COLUMN "gender" TO "type";

ALTER TABLE "Kost"
  ALTER COLUMN "area" TYPE "KostArea"
  USING (
    CASE UPPER(BTRIM("area"))
      WHEN 'SEKARAN' THEN 'SEKARAN'::"KostArea"
      WHEN 'BANARAN' THEN 'BANARAN'::"KostArea"
      WHEN 'PATEMON' THEN 'PATEMON'::"KostArea"
      ELSE 'LAINNYA'::"KostArea"
    END
  );
ALTER TABLE "Kost" ALTER COLUMN "area" SET DEFAULT 'SEKARAN';

ALTER TABLE "Kost"
  ALTER COLUMN "rules" TYPE TEXT[]
  USING (
    CASE
      WHEN "rules" IS NULL OR BTRIM("rules") = '' THEN ARRAY[]::TEXT[]
      ELSE regexp_split_to_array(BTRIM("rules"), '\s*[,;\n]+\s*')
    END
  );
ALTER TABLE "Kost" ALTER COLUMN "rules" SET NOT NULL;
ALTER TABLE "Kost" ALTER COLUMN "rules" SET DEFAULT ARRAY[]::TEXT[];

ALTER TABLE "Kost" ADD COLUMN "distanceToUnnesMeters" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "Kost" ADD COLUMN "nearestFaculty" TEXT;
ALTER TABLE "Kost" ADD COLUMN "priceMonthly" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "Kost" ADD COLUMN "isAllIn" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Kost" ADD COLUMN "availableRooms" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "Kost" ADD COLUMN "roomSize" TEXT NOT NULL DEFAULT '3 x 3 m';
ALTER TABLE "Kost" ADD COLUMN "deposit" INTEGER;
ALTER TABLE "Kost" ADD COLUMN "electricityInfo" TEXT;
ALTER TABLE "Kost" ADD COLUMN "waterInfo" TEXT;
ALTER TABLE "Kost" ADD COLUMN "wifiInfo" TEXT;
ALTER TABLE "Kost" ADD COLUMN "facilities" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
ALTER TABLE "Kost" ADD COLUMN "photos" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
ALTER TABLE "Kost" ADD COLUMN "video360Url" TEXT;
ALTER TABLE "Kost" ADD COLUMN "tier" "KostTier" NOT NULL DEFAULT 'REGULER';
ALTER TABLE "Kost" ADD COLUMN "publishStatus" "PublishStatus" NOT NULL DEFAULT 'DRAFT';
ALTER TABLE "Kost" ADD COLUMN "verifiedAt" TIMESTAMP(3);
ALTER TABLE "Kost" ADD COLUMN "inspectionSanitation" TEXT;
ALTER TABLE "Kost" ADD COLUMN "inspectionWifiSpeed" TEXT;
ALTER TABLE "Kost" ADD COLUMN "inspectionWaterFlow" TEXT;
ALTER TABLE "Kost" ADD COLUMN "inspectionLegality" TEXT;
ALTER TABLE "Kost" ADD COLUMN "inspectionNotes" TEXT;

UPDATE "Kost"
SET
  "priceMonthly" = "minPrice",
  "availableRooms" = "totalAvailableRoom",
  "tier" = CASE WHEN "verificationStatus" = 'VERIFIED' THEN 'VERIFIED'::"KostTier" ELSE 'REGULER'::"KostTier" END,
  "publishStatus" = CASE
    WHEN "isActive" = true THEN 'PUBLISHED'::"PublishStatus"
    ELSE 'ARCHIVED'::"PublishStatus"
  END,
  "verifiedAt" = "lastVerifiedAt";

-- CreateIndex
CREATE INDEX "Kost_type_verificationStatus_minPrice_idx" ON "Kost"("type", "verificationStatus", "minPrice");

-- CreateIndex
CREATE INDEX "Kost_tier_publishStatus_idx" ON "Kost"("tier", "publishStatus");
