-- AlterTable
ALTER TABLE "Order" ADD COLUMN     "btsBranch" TEXT,
ADD COLUMN     "btsMode" TEXT,
ADD COLUMN     "deliveryFee" INTEGER NOT NULL DEFAULT 0;
