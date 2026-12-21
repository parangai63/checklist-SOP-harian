-- AlterTable
ALTER TABLE "staff" ADD COLUMN     "learnAll" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "bean_notes" (
    "id" TEXT NOT NULL,
    "docId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "hidden" BOOLEAN NOT NULL DEFAULT false,
    "staffId" TEXT NOT NULL,
    "staffName" TEXT NOT NULL,
    "at" TIMESTAMP(3) NOT NULL,
    "cancelled" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "bean_notes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "bean_notes_docId_at_idx" ON "bean_notes"("docId", "at");

-- AddForeignKey
ALTER TABLE "bean_notes" ADD CONSTRAINT "bean_notes_docId_fkey" FOREIGN KEY ("docId") REFERENCES "docs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

