-- AlterTable
ALTER TABLE "Story" ADD COLUMN     "media" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- Mavjud hikoyalar: bitta videoni media ro'yxatiga ko'chirish
UPDATE "Story" SET "media" = ARRAY["video"] WHERE "video" IS NOT NULL AND cardinality("media") = 0;
