/*
  Warnings:

  - A unique constraint covering the columns `[companyId,sourceSheet,sourceRow]` on the table `MenuItem` will be added. If there are existing duplicate values, this will fail.

*/
-- DropIndex
DROP INDEX "MenuItem_companyId_sku_key";

-- AlterTable
ALTER TABLE "BasePreparation" ADD COLUMN     "batchSize" TEXT,
ADD COLUMN     "prepOwner" TEXT,
ADD COLUMN     "shelfLife" TEXT,
ADD COLUMN     "sourceRow" INTEGER;

-- AlterTable
ALTER TABLE "MenuItem" ADD COLUMN     "rawPrepTime" TEXT,
ADD COLUMN     "rawStation" TEXT,
ADD COLUMN     "sourceAppPrice" DECIMAL(10,2),
ADD COLUMN     "sourceOwnSitePrice" DECIMAL(10,2),
ADD COLUMN     "sourceRow" INTEGER,
ADD COLUMN     "sourceSheet" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "MenuItem_companyId_sourceSheet_sourceRow_key" ON "MenuItem"("companyId", "sourceSheet", "sourceRow");
