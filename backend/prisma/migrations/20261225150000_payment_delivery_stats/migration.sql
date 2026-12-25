-- Yangi yetkazish turlari: EMU va UNEX pochtalari, Yandex (dona), shofyor (optom)
ALTER TYPE "DeliveryMethod" ADD VALUE 'EMU';
ALTER TYPE "DeliveryMethod" ADD VALUE 'UNEX';
ALTER TYPE "DeliveryMethod" ADD VALUE 'YANDEX';
ALTER TYPE "DeliveryMethod" ADD VALUE 'DRIVER';

-- To'lov holati
CREATE TYPE "PaymentStatus" AS ENUM ('CASH', 'WAITING', 'REVIEW', 'PAID');

-- Buyurtma berilishi bilan «Qabul qilindi»; «Yangi» va «Yetkazildi» endi ishlatilmaydi
ALTER TABLE "Order" ALTER COLUMN "status" SET DEFAULT 'ACCEPTED';
UPDATE "Order" SET "status" = 'ACCEPTED' WHERE "status" = 'NEW';
UPDATE "Order" SET "status" = 'SHIPPING' WHERE "status" = 'DELIVERED';

ALTER TABLE "Order"
  ADD COLUMN "driver" JSONB,
  ADD COLUMN "cartFee" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "paymentStatus" "PaymentStatus",
  ADD COLUMN "receiptAt" TIMESTAMP(3),
  ADD COLUMN "countedAt" TIMESTAMP(3);
CREATE INDEX "Order_countedAt_idx" ON "Order"("countedAt");

-- Chek rasmi: alohida jadval, faqat Admin ko'ra oladi
CREATE TABLE "Receipt" (
  "orderId" INTEGER NOT NULL,
  "mime" TEXT NOT NULL,
  "data" BYTEA NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Receipt_pkey" PRIMARY KEY ("orderId")
);
ALTER TABLE "Receipt" ADD CONSTRAINT "Receipt_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- To'lov kartalari va sozlamalar (Admin Paneldan)
CREATE TABLE "PaymentCard" (
  "id" SERIAL NOT NULL,
  "number" TEXT NOT NULL,
  "holder" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "PaymentCard_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "Setting" (
  "key" TEXT NOT NULL,
  "value" JSONB NOT NULL,
  CONSTRAINT "Setting_pkey" PRIMARY KEY ("key")
);
