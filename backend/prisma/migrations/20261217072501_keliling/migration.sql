-- CreateTable
CREATE TABLE "patrol_checks" (
    "id" TEXT NOT NULL,
    "bizDate" TEXT NOT NULL,
    "area" TEXT NOT NULL,
    "slot" INTEGER,
    "key" TEXT NOT NULL,
    "shift" TEXT NOT NULL,
    "ok" BOOLEAN NOT NULL,
    "issues" JSONB NOT NULL DEFAULT '[]',
    "note" TEXT NOT NULL DEFAULT '',
    "late" BOOLEAN NOT NULL DEFAULT false,
    "staffId" TEXT NOT NULL,
    "staffName" TEXT NOT NULL,
    "at" TIMESTAMP(3) NOT NULL,
    "fixedAt" TIMESTAMP(3),
    "fixedBy" TEXT,
    "cancelled" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "patrol_checks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "refills" (
    "bizDate" TEXT NOT NULL,
    "shift" TEXT NOT NULL,
    "area" TEXT NOT NULL,
    "item" TEXT NOT NULL,
    "staffId" TEXT NOT NULL,
    "staffName" TEXT NOT NULL,
    "at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "refills_pkey" PRIMARY KEY ("bizDate","shift","area","item")
);

-- CreateTable
CREATE TABLE "rests" (
    "attendanceId" TEXT NOT NULL,
    "startedAt" TIMESTAMP(3) NOT NULL,
    "endedAt" TIMESTAMP(3),
    "allowedBy" TEXT,

    CONSTRAINT "rests_pkey" PRIMARY KEY ("attendanceId")
);

-- CreateIndex
CREATE INDEX "patrol_checks_ok_fixedAt_idx" ON "patrol_checks"("ok", "fixedAt");

-- CreateIndex
CREATE UNIQUE INDEX "patrol_checks_bizDate_area_key_key" ON "patrol_checks"("bizDate", "area", "key");

-- AddForeignKey
ALTER TABLE "rests" ADD CONSTRAINT "rests_attendanceId_fkey" FOREIGN KEY ("attendanceId") REFERENCES "attendances"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
