// Penyiapan pertama di server baru: kode kedai dan satu akun admin.
// Jalankan: npm run siapkan

import { createInterface } from "readline/promises";
import prisma from "../src/prismaClient";
import { setShopCode } from "../src/services/deviceService";
import { isiBawaan } from "./bawaan";
import { createStaff } from "../src/services/staffService";

async function main() {
  if (await prisma.staff.count()) throw new Error("Sudah ada staf. Penyiapan hanya untuk database kosong.");
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const name = await rl.question("Nama akun admin: ");
  const code = await rl.question("Kode kedai (minimal 8 karakter): ");
  rl.close();
  const actor = { id: null, name: "Penyiapan server" };
  await setShopCode(code, actor);
  console.log(await isiBawaan());
  const { pin } = await createStaff({ name, level: "admin" }, actor);
  console.log(`\nSelesai. PIN awal ${name.trim()}: ${pin}\nCatat sekarang, PIN ini tidak bisa dilihat lagi.`);
}

main()
  .catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
