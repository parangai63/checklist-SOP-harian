// Satu akun untuk tiap role, untuk development. Hanya jalan di database lokal yang belum punya staf.

import prisma from "../src/prismaClient";
import { setShopCode } from "../src/services/deviceService";
import { isiBawaan } from "./bawaan";
import { hashSecret } from "../src/lib/secret";

const CODE = "kedai-contoh";
const PIN = "25802580";

async function main() {
  const staffCount = await prisma.staff.count(); // memuat .env lewat Prisma sebelum alamatnya dicek
  const host = new URL(process.env.DATABASE_URL || "postgresql://kosong").hostname;
  if (!["localhost", "127.0.0.1"].includes(host)) throw new Error("Data contoh hanya boleh diisi ke database lokal.");
  if (staffCount) throw new Error("Sudah ada staf, data contoh tidak diisi.");
  await setShopCode(CODE, { id: null, name: "Data contoh" });
  const pinHash = await hashSecret(PIN);
  await prisma.staff.createMany({
    data: [
      { id: "u-admin", name: "Admin", level: "admin", pinHash, mustChangePin: false },
      { id: "u-headbar", name: "Head Bar", level: "head", pinHash, mustChangePin: false },
      { id: "u-seniorbar", name: "Senior Bar", level: "senior", canSubHead: true, pinHash, mustChangePin: false },
      { id: "u-juniorbar", name: "Junior Bar", level: "junior", pinHash, mustChangePin: false },
    ],
  });
  console.log(await isiBawaan());
  console.log(`Data contoh siap. Kode kedai: ${CODE}. PIN semua akun: ${PIN}`);
}

main()
  .catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
