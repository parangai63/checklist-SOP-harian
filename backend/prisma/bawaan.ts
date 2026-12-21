// Isi awal dari app lama: tugas, bahan prepare, dan supplier.
// Aman dijalankan berulang: yang sudah ada dilewati, jadi perubahan admin tidak tertimpa.

import { existsSync, readFileSync } from "fs";
import { join } from "path";
import type { Prisma } from "@prisma/client";
import prisma from "../src/prismaClient";
import dokumen from "./data/dokumen.json";
import tugas from "./data/tugas.json";

const PREPARE = ["Coklat Ice Extract", "Matcha Ice Extract", "Sandikala", "Apsara Ice Extract", "Simple Syrup Extract", "Gula Madu", "Strawberry Cordial", "Kombucha", "Lemon Juice", "Earl Grey Tea Extract", "Original Tea Extract", "Cold foam"];
const PASTRY = ["Almond croissant", "Almond raisin", "Ham n cheese", "Coklat kacang", "Cinamon sugar", "Pain suisse", "Pain au chocolate", "Sourdough cream cheese", "Sourdough cheddar cheese"];
const barang = (prefix: string, names: string[]) => names.map((name) => ({ id: `${prefix}-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`, name, price: null, active: true }));

const MAINTENANCE: [id: string, kind: string, name: string, every: number, unit: string, firstDue: string, note: string, more?: object][] = [
  ["mt-acbar", "mt", "Cuci AC bar dan AC kantor", 45, "d", "2026-12-20", "Tiap 45 hari (1,5 bulan)"],
  ["mt-minyak", "mt", "Jual minyak", 2, "m", "2026-12-06", ""],
  ["mt-gasket", "mt", "Ganti karet gasket mesin espresso", 4, "m", "2027-01-02", "Terakhir diganti 2 September"],
  ["mt-obat", "mt", "Obat mesin espresso", 3, "d", "2026-12-05", "Mulai 5 Desember", { since: "2026-12-06" }],
  ["mt-alat", "mt", "Cek dan bersihkan alat", 1, "m", "2026-12-06", "Kipas kotak dan penyedot debu"],
  ["mt-grinder", "mt", "Bongkar dan bersihkan grinder", 1, "m", "2026-12-13", "Hari Minggu, sebulan sekali", { weekday: 0 }],
  ["mt-rak", "mt", "Menata dan membersihkan rak bar", 7, "d", "2026-12-09", "Setiap Rabu, tata dan bersihkan: laci bar, utilitas, rak 1 dan 2, rak stok non bahan baku di bawah kasir (cup, tutup cup, plastik take away, straw, dan lainnya)"],
  ["mt-freezer", "mt", "Bersihkan bunga es freezer", 2, "m", "2026-12-10", "Kerjakan tanggal 10 sampai 14, saat stok belum restok dan kulkas belum penuh (restok baru tanggal 15 sampai akhir bulan)", { window: 5 }],
  ["mt-claude", "lg", "Langganan Claude", 1, "m", "2026-12-28", "Setiap tanggal 28"],
  ["mt-chasen", "mt", "Ganti chasen", 2, "m", "2026-12-10", ""],
  ["mt-tupper", "mt", "Rendam tupperware Sandikala", 7, "d", "2026-12-05", "Dikerjakan saat closing: rendam dengan obat dan air hangat", { since: "2026-12-06" }],
];

// Resep dan nama beans adalah data kedai, jadi berkasnya tidak ikut masuk Git. Tanpa berkas ini resepnya kosong.
const ISI_KEDAI = join(__dirname, "../../data/isi-kedai.json");
type IsiKedai = { docs: Prisma.DocCreateManyInput[]; espresso: { id: string; name: string; regular: boolean }[] };

export async function isiBawaan() {
  const t = await prisma.task.createMany({ data: tugas, skipDuplicates: true });
  // Target Kamis dan Minggu sebelum 10.00, sama seperti app lama.
  const b = await prisma.stockItem.createMany({ data: PREPARE.map((name, i) => ({ id: `p${i + 1}`, name, targetDays: "04", order: (i + 1) * 10 })), skipDuplicates: true });
  const s = await prisma.supplier.createMany({
    data: [
      { id: "bs", name: "Buttersome", label: "Pastry", unit: "pcs", intervalDays: 4, minimum: 6, items: barang("bs", PASTRY), order: 10 },
      { id: "ms", name: "Manhattan Sweet", label: "Tiramisu", unit: "porsi", intervalDays: 5, minimum: 4, perDelivery: 9, items: barang("ms", ["Tiramisu"]), order: 20 },
    ],
    skipDuplicates: true,
  });
  const kedai: IsiKedai = existsSync(ISI_KEDAI) ? JSON.parse(readFileSync(ISI_KEDAI, "utf8")) : { docs: [], espresso: [] };
  const d = await prisma.doc.createMany({ data: [...dokumen, ...kedai.docs], skipDuplicates: true });
  const k = await prisma.coffeeLine.createMany({
    data: [...kedai.espresso.map((e, i) => ({ ...e, type: "esp", order: (i + 1) * 10 })), { id: "r_hot", name: "Filter Hot", type: "fil", order: 10 }, { id: "r_ice", name: "Filter Ice", type: "fil", order: 20 }],
    skipDuplicates: true,
  });
  const m = await prisma.maintenance.createMany({ data: MAINTENANCE.map(([id, kind, name, every, unit, firstDue, note, more]) => ({ id, kind, name, every, unit, firstDue, since: firstDue, note, ...more })), skipDuplicates: true });
  return `Ditambahkan: ${t.count} tugas, ${b.count} bahan prepare, ${s.count} supplier, ${d.count} dokumen, ${k.count} beans kalibrasi, ${m.count} jadwal maintenance.`;
}

if (require.main === module) {
  isiBawaan()
    .then(console.log)
    .catch((e) => {
      console.error(e.message);
      process.exitCode = 1;
    })
    .finally(() => prisma.$disconnect());
}
