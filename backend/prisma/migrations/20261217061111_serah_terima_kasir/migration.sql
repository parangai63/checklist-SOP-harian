-- CreateTable
CREATE TABLE "cash" (
    "runId" TEXT NOT NULL,
    "float" INTEGER NOT NULL,
    "counted" INTEGER,
    "tunai" INTEGER,
    "edc" INTEGER,
    "qris" INTEGER,
    "compliment" INTEGER,
    "tagihan" INTEGER,
    "purchases" JSONB NOT NULL DEFAULT '[]',
    "supplies" JSONB NOT NULL DEFAULT '{}',
    "change" TEXT,
    "battery" TEXT,
    "note" TEXT NOT NULL DEFAULT '',
    "diff" INTEGER,
    "reviewedBy" TEXT,
    "reviewNote" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "version" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "cash_pkey" PRIMARY KEY ("runId")
);

-- CreateTable
CREATE TABLE "handovers" (
    "bizDate" TEXT NOT NULL,
    "shift" TEXT NOT NULL,
    "notes" JSONB NOT NULL,
    "byName" TEXT NOT NULL,
    "at" TIMESTAMP(3) NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "handovers_pkey" PRIMARY KEY ("bizDate","shift")
);

-- CreateTable
CREATE TABLE "handover_reads" (
    "staffId" TEXT NOT NULL,
    "bizDate" TEXT NOT NULL,
    "shift" TEXT NOT NULL,
    "at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "handover_reads_pkey" PRIMARY KEY ("staffId","bizDate","shift")
);

-- CreateTable
CREATE TABLE "day_notes" (
    "date" TEXT NOT NULL,
    "closed" BOOLEAN NOT NULL DEFAULT false,
    "note" TEXT NOT NULL DEFAULT '',

    CONSTRAINT "day_notes_pkey" PRIMARY KEY ("date")
);

-- AddForeignKey
ALTER TABLE "cash" ADD CONSTRAINT "cash_runId_fkey" FOREIGN KEY ("runId") REFERENCES "runs"("id") ON DELETE CASCADE ON UPDATE CASCADE;
