-- CreateTable
CREATE TABLE "Brand" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "color" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Brand_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MenuItem" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "brandId" TEXT NOT NULL,
    "sku" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "packagingCode" TEXT,
    "dietaryType" TEXT,
    "prepTimeMinutes" INTEGER,
    "isLive" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MenuItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BasePreparation" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "stationId" TEXT NOT NULL,
    "isVeg" BOOLEAN,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BasePreparation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MenuItemBase" (
    "id" TEXT NOT NULL,
    "menuItemId" TEXT NOT NULL,
    "basePreparationId" TEXT NOT NULL,

    CONSTRAINT "MenuItemBase_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OutletPrice" (
    "id" TEXT NOT NULL,
    "menuItemId" TEXT NOT NULL,
    "outletId" TEXT NOT NULL,
    "ownSitePrice" DECIMAL(10,2),
    "appPrice" DECIMAL(10,2),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "OutletPrice_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TimeSlot" (
    "id" TEXT NOT NULL,
    "menuItemId" TEXT NOT NULL,
    "dayOfWeek" INTEGER,
    "startTime" TEXT NOT NULL,
    "endTime" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "TimeSlot_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MenuChoiceGroup" (
    "id" TEXT NOT NULL,
    "menuItemId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "isRequired" BOOLEAN NOT NULL DEFAULT false,
    "minSelect" INTEGER NOT NULL DEFAULT 0,
    "maxSelect" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "MenuChoiceGroup_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MenuChoiceOption" (
    "id" TEXT NOT NULL,
    "choiceGroupId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "priceAdjustment" DECIMAL(10,2),
    "isAvailable" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "MenuChoiceOption_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Portion" (
    "id" TEXT NOT NULL,
    "menuItemId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "priceAdjustment" DECIMAL(10,2),
    "isAvailable" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "Portion_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Brand_companyId_idx" ON "Brand"("companyId");

-- CreateIndex
CREATE UNIQUE INDEX "Brand_companyId_slug_key" ON "Brand"("companyId", "slug");

-- CreateIndex
CREATE INDEX "MenuItem_companyId_brandId_idx" ON "MenuItem"("companyId", "brandId");

-- CreateIndex
CREATE INDEX "MenuItem_name_idx" ON "MenuItem"("name");

-- CreateIndex
CREATE UNIQUE INDEX "MenuItem_companyId_sku_key" ON "MenuItem"("companyId", "sku");

-- CreateIndex
CREATE INDEX "BasePreparation_companyId_stationId_idx" ON "BasePreparation"("companyId", "stationId");

-- CreateIndex
CREATE UNIQUE INDEX "BasePreparation_companyId_name_key" ON "BasePreparation"("companyId", "name");

-- CreateIndex
CREATE UNIQUE INDEX "MenuItemBase_menuItemId_basePreparationId_key" ON "MenuItemBase"("menuItemId", "basePreparationId");

-- CreateIndex
CREATE INDEX "OutletPrice_outletId_idx" ON "OutletPrice"("outletId");

-- CreateIndex
CREATE UNIQUE INDEX "OutletPrice_menuItemId_outletId_key" ON "OutletPrice"("menuItemId", "outletId");

-- CreateIndex
CREATE INDEX "TimeSlot_menuItemId_idx" ON "TimeSlot"("menuItemId");

-- CreateIndex
CREATE INDEX "MenuChoiceOption_choiceGroupId_idx" ON "MenuChoiceOption"("choiceGroupId");

-- CreateIndex
CREATE UNIQUE INDEX "Portion_menuItemId_name_key" ON "Portion"("menuItemId", "name");

-- AddForeignKey
ALTER TABLE "MenuItem" ADD CONSTRAINT "MenuItem_brandId_fkey" FOREIGN KEY ("brandId") REFERENCES "Brand"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MenuItemBase" ADD CONSTRAINT "MenuItemBase_menuItemId_fkey" FOREIGN KEY ("menuItemId") REFERENCES "MenuItem"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MenuItemBase" ADD CONSTRAINT "MenuItemBase_basePreparationId_fkey" FOREIGN KEY ("basePreparationId") REFERENCES "BasePreparation"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OutletPrice" ADD CONSTRAINT "OutletPrice_menuItemId_fkey" FOREIGN KEY ("menuItemId") REFERENCES "MenuItem"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TimeSlot" ADD CONSTRAINT "TimeSlot_menuItemId_fkey" FOREIGN KEY ("menuItemId") REFERENCES "MenuItem"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MenuChoiceGroup" ADD CONSTRAINT "MenuChoiceGroup_menuItemId_fkey" FOREIGN KEY ("menuItemId") REFERENCES "MenuItem"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MenuChoiceOption" ADD CONSTRAINT "MenuChoiceOption_choiceGroupId_fkey" FOREIGN KEY ("choiceGroupId") REFERENCES "MenuChoiceGroup"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Portion" ADD CONSTRAINT "Portion_menuItemId_fkey" FOREIGN KEY ("menuItemId") REFERENCES "MenuItem"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
