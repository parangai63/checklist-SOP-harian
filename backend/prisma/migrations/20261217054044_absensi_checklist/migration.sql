-- CreateEnum
CREATE TYPE "ExtendStatus" AS ENUM ('none', 'pending', 'ok', 'rejected');

-- CreateEnum
CREATE TYPE "RunStatus" AS ENUM ('working', 'submitted', 'approved', 'returned');

-- AlterTable
ALTER TABLE "devices" ADD COLUMN     "isShop" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "attendances" (
    "id" TEXT NOT NULL,
    "staffId" TEXT NOT NULL,
    "bizDate" TEXT NOT NULL,
    "jobHour" TEXT NOT NULL,
    "position" TEXT NOT NULL,
    "clockIn" TIMESTAMP(3) NOT NULL,
    "clockOut" TIMESTAMP(3),
    "late" BOOLEAN NOT NULL DEFAULT false,
    "autoOut" BOOLEAN NOT NULL DEFAULT false,
    "inCheck" TEXT NOT NULL,
    "inMeters" INTEGER,
    "outCheck" TEXT,
    "outMeters" INTEGER,
    "needsCheck" BOOLEAN NOT NULL DEFAULT false,
    "checkedBy" TEXT,
    "extend" "ExtendStatus" NOT NULL DEFAULT 'none',
    "extendBy" TEXT,
    "cancelled" BOOLEAN NOT NULL DEFAULT false,
    "fixNote" TEXT,
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "attendances_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tasks" (
    "id" TEXT NOT NULL,
    "stage" TEXT NOT NULL,
    "area" TEXT NOT NULL,
    "group" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "hint" TEXT NOT NULL DEFAULT '',
    "order" INTEGER NOT NULL,
    "fromDate" TEXT,
    "toDate" TEXT,
    "version" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "tasks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "runs" (
    "id" TEXT NOT NULL,
    "bizDate" TEXT NOT NULL,
    "shift" TEXT NOT NULL,
    "stage" TEXT NOT NULL,
    "area" TEXT NOT NULL,
    "personId" TEXT NOT NULL DEFAULT '',
    "ownerId" TEXT NOT NULL,
    "ownerName" TEXT NOT NULL,
    "status" "RunStatus" NOT NULL DEFAULT 'working',
    "early" BOOLEAN NOT NULL DEFAULT false,
    "late" BOOLEAN NOT NULL DEFAULT false,
    "returns" INTEGER NOT NULL DEFAULT 0,
    "total" INTEGER NOT NULL DEFAULT 0,
    "startedAt" TIMESTAMP(3) NOT NULL,
    "submittedAt" TIMESTAMP(3),
    "reviewedBy" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "reviewNote" TEXT,
    "selfReview" BOOLEAN NOT NULL DEFAULT false,
    "confirmedBy" TEXT,

    CONSTRAINT "runs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ticks" (
    "runId" TEXT NOT NULL,
    "taskId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "done" BOOLEAN NOT NULL,
    "reason" TEXT,
    "staffId" TEXT NOT NULL,
    "staffName" TEXT NOT NULL,
    "at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ticks_pkey" PRIMARY KEY ("runId","taskId")
);

-- CreateIndex
CREATE INDEX "attendances_bizDate_idx" ON "attendances"("bizDate");

-- CreateIndex
CREATE INDEX "attendances_staffId_bizDate_idx" ON "attendances"("staffId", "bizDate");

-- CreateIndex
CREATE INDEX "tasks_stage_area_idx" ON "tasks"("stage", "area");

-- CreateIndex
CREATE INDEX "runs_status_idx" ON "runs"("status");

-- CreateIndex
CREATE UNIQUE INDEX "runs_bizDate_shift_stage_area_personId_key" ON "runs"("bizDate", "shift", "stage", "area", "personId");

-- CreateIndex
CREATE INDEX "ticks_taskId_idx" ON "ticks"("taskId");

-- AddForeignKey
ALTER TABLE "attendances" ADD CONSTRAINT "attendances_staffId_fkey" FOREIGN KEY ("staffId") REFERENCES "staff"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ticks" ADD CONSTRAINT "ticks_runId_fkey" FOREIGN KEY ("runId") REFERENCES "runs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ticks" ADD CONSTRAINT "ticks_taskId_fkey" FOREIGN KEY ("taskId") REFERENCES "tasks"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Satu absen terbuka per orang per hari kerja (tidak bisa ditulis di schema.prisma).
CREATE UNIQUE INDEX "attendances_one_open" ON "attendances"("staffId", "bizDate") WHERE "clockOut" IS NULL AND NOT "cancelled";
