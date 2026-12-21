-- CreateTable
CREATE TABLE "stock_items" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "unit" TEXT NOT NULL DEFAULT 'batch',
    "kind" TEXT NOT NULL DEFAULT 'prepare',
    "minimum" INTEGER NOT NULL DEFAULT 0,
    "shelfDays" INTEGER NOT NULL DEFAULT 0,
    "targetDays" TEXT NOT NULL DEFAULT '',
    "order" INTEGER NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "version" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "stock_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "stock_counts" (
    "bizDate" TEXT NOT NULL,
    "stage" TEXT NOT NULL,
    "values" JSONB NOT NULL,
    "note" TEXT NOT NULL DEFAULT '',
    "byName" TEXT NOT NULL,
    "at" TIMESTAMP(3) NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "stock_counts_pkey" PRIMARY KEY ("bizDate","stage")
);

-- CreateTable
CREATE TABLE "prep_logs" (
    "id" TEXT NOT NULL,
    "bizDate" TEXT NOT NULL,
    "itemId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "unit" TEXT NOT NULL,
    "qty" INTEGER NOT NULL,
    "producedOn" TEXT NOT NULL,
    "expiresOn" TEXT,
    "batch" TEXT NOT NULL DEFAULT '',
    "note" TEXT NOT NULL DEFAULT '',
    "staffId" TEXT NOT NULL,
    "staffName" TEXT NOT NULL,
    "at" TIMESTAMP(3) NOT NULL,
    "cancelled" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "prep_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "suppliers" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "unit" TEXT NOT NULL DEFAULT 'pcs',
    "intervalDays" INTEGER NOT NULL DEFAULT 0,
    "minimum" INTEGER NOT NULL DEFAULT 0,
    "perDelivery" INTEGER NOT NULL DEFAULT 0,
    "price" INTEGER,
    "items" JSONB NOT NULL,
    "order" INTEGER NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "version" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "suppliers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "supply_entries" (
    "id" TEXT NOT NULL,
    "supplierId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "bizDate" TEXT NOT NULL,
    "at" TIMESTAMP(3) NOT NULL,
    "quantities" JSONB NOT NULL,
    "batch" TEXT NOT NULL DEFAULT '',
    "note" TEXT NOT NULL DEFAULT '',
    "staffId" TEXT NOT NULL,
    "staffName" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "cancelled" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "supply_entries_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "stock_counts_at_idx" ON "stock_counts"("at");

-- CreateIndex
CREATE INDEX "prep_logs_bizDate_idx" ON "prep_logs"("bizDate");

-- CreateIndex
CREATE INDEX "prep_logs_at_idx" ON "prep_logs"("at");

-- CreateIndex
CREATE INDEX "supply_entries_supplierId_at_idx" ON "supply_entries"("supplierId", "at");

-- AddForeignKey
ALTER TABLE "supply_entries" ADD CONSTRAINT "supply_entries_supplierId_fkey" FOREIGN KEY ("supplierId") REFERENCES "suppliers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
