-- AlterTable
ALTER TABLE "Product" ADD COLUMN     "isHero" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "isRecommended" BOOLEAN NOT NULL DEFAULT false;

-- Hozirgi bosh sahifa holatini saqlash: birinchi 4 ta mavjud mahsulot tavsiyada, asosiy rasm — «Bantik»
UPDATE "Product" SET "isRecommended" = true WHERE id IN (SELECT id FROM "Product" WHERE "inStock" = true ORDER BY "sortOrder" ASC, id DESC LIMIT 4);
UPDATE "Product" SET "isHero" = true WHERE id = (SELECT id FROM "Product" WHERE "nameUz" LIKE 'Momiq pijama%Bantik%' ORDER BY id LIMIT 1);
