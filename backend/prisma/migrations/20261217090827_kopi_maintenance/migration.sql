-- CreateTable
CREATE TABLE "docs" (
    "id" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "group" TEXT NOT NULL DEFAULT '',
    "title" TEXT NOT NULL,
    "body" JSONB NOT NULL,
    "order" INTEGER NOT NULL DEFAULT 0,
    "cancelled" BOOLEAN NOT NULL DEFAULT false,
    "version" INTEGER NOT NULL DEFAULT 1,
    "updatedBy" TEXT,
    "updatedAt" TIMESTAMP(3),

    CONSTRAINT "docs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "doc_logs" (
    "id" TEXT NOT NULL,
    "docId" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "at" TIMESTAMP(3) NOT NULL,
    "byName" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "summary" TEXT NOT NULL,

    CONSTRAINT "doc_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "coffee_lines" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "regular" BOOLEAN NOT NULL DEFAULT false,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "order" INTEGER NOT NULL DEFAULT 0,
    "note" TEXT NOT NULL DEFAULT '',
    "standard" JSONB NOT NULL DEFAULT '{}',
    "version" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "coffee_lines_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "calibrations" (
    "id" TEXT NOT NULL,
    "bizDate" TEXT NOT NULL,
    "shift" TEXT NOT NULL,
    "lineId" TEXT NOT NULL,
    "mode" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT '',
    "recipe" JSONB NOT NULL DEFAULT '{}',
    "pours" JSONB NOT NULL DEFAULT '[]',
    "taste" JSONB NOT NULL DEFAULT '{}',
    "profile" TEXT NOT NULL DEFAULT '',
    "note" TEXT NOT NULL DEFAULT '',
    "helper" TEXT NOT NULL DEFAULT '',
    "roastDate" TEXT,
    "staffId" TEXT NOT NULL,
    "staffName" TEXT NOT NULL,
    "at" TIMESTAMP(3) NOT NULL,
    "confirms" JSONB NOT NULL DEFAULT '[]',
    "skippedBy" TEXT,
    "recals" INTEGER NOT NULL DEFAULT 0,
    "reason" TEXT NOT NULL DEFAULT '',
    "history" JSONB NOT NULL DEFAULT '[]',
    "version" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "calibrations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "maintenance" (
    "id" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "every" INTEGER NOT NULL,
    "unit" TEXT NOT NULL,
    "firstDue" TEXT NOT NULL,
    "weekday" INTEGER,
    "window" INTEGER NOT NULL DEFAULT 0,
    "since" TEXT NOT NULL,
    "cost" INTEGER NOT NULL DEFAULT 0,
    "vendor" TEXT NOT NULL DEFAULT '',
    "note" TEXT NOT NULL DEFAULT '',
    "active" BOOLEAN NOT NULL DEFAULT true,
    "version" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "maintenance_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "maintenance_logs" (
    "id" TEXT NOT NULL,
    "itemId" TEXT NOT NULL,
    "due" TEXT NOT NULL,
    "date" TEXT NOT NULL,
    "at" TIMESTAMP(3) NOT NULL,
    "cost" INTEGER NOT NULL DEFAULT 0,
    "vendor" TEXT NOT NULL DEFAULT '',
    "note" TEXT NOT NULL DEFAULT '',
    "staffId" TEXT NOT NULL,
    "staffName" TEXT NOT NULL,
    "cancelled" BOOLEAN NOT NULL DEFAULT false,
    "key" TEXT NOT NULL DEFAULT '',

    CONSTRAINT "maintenance_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "docs_kind_idx" ON "docs"("kind");

-- CreateIndex
CREATE INDEX "doc_logs_docId_at_idx" ON "doc_logs"("docId", "at");

-- CreateIndex
CREATE INDEX "calibrations_lineId_bizDate_idx" ON "calibrations"("lineId", "bizDate");

-- CreateIndex
CREATE UNIQUE INDEX "calibrations_bizDate_shift_lineId_key" ON "calibrations"("bizDate", "shift", "lineId");

-- CreateIndex
CREATE INDEX "maintenance_logs_date_idx" ON "maintenance_logs"("date");

-- CreateIndex
CREATE UNIQUE INDEX "maintenance_logs_itemId_due_key_key" ON "maintenance_logs"("itemId", "due", "key");

-- AddForeignKey
ALTER TABLE "doc_logs" ADD CONSTRAINT "doc_logs_docId_fkey" FOREIGN KEY ("docId") REFERENCES "docs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "calibrations" ADD CONSTRAINT "calibrations_lineId_fkey" FOREIGN KEY ("lineId") REFERENCES "coffee_lines"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "maintenance_logs" ADD CONSTRAINT "maintenance_logs_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "maintenance"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
