// Mengembalikan cadangan ke database kosong.
// Jalankan: npm run db:pulihkan -- <berkas cadangan>

import { readFileSync } from "fs";
import prisma from "../src/prismaClient";
import { readBackup, restoreBackup } from "../src/services/backupService";

async function main() {
  const file = process.argv[2];
  if (!file) throw new Error("Tulis nama berkasnya: npm run db:pulihkan -- cadangan.json.gz");
  const backup = readBackup(readFileSync(file));
  const { pins, rows } = await restoreBackup(backup);
  console.log(`\nSelesai. ${rows} baris dari cadangan ${backup.madeAt} sudah kembali.`);
  for (const p of pins) console.log(`PIN awal ${p.name}: ${p.pin}`);
  console.log("Catat sekarang, PIN ini tidak bisa dilihat lagi. PIN staf lain direset admin lewat halaman Staf.");
}

main()
  .catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
