// Satu daftar menu untuk sidebar (layar lebar) dan halaman Lainnya, supaya nama dan urutannya selalu sama.

import {
  BookOpen, Boxes, CalendarClock, CalendarOff, ChartColumn, Clock, Coffee, DatabaseBackup, Footprints, HeartHandshake, History, ListChecks, MapPin, Megaphone,
  NotebookPen, QrCode, Refrigerator, Route as RouteIcon, Tablet, Truck, Users, Wallet, Wrench, type LucideIcon,
} from "lucide-react";
import type { SignedIn } from "./api";

export type MenuItem = { to: string; icon: LucideIcon; title: string; sub: string; only?: "reviewer" };
export type MenuGroup = { id: string; title: string; only?: "admin"; items: MenuItem[] };

const MENU: MenuGroup[] = [
  {
    id: "harian", title: "Operasional harian", items: [
      { to: "/stok", icon: Refrigerator, title: "Prepare dan stok", sub: "Yang perlu dibuat, sisa stok, pastry, dan tiramisu" },
      { to: "/keliling", icon: Footprints, title: "Keliling dan refill", sub: "Jadwal cek area, temuan, dan isi ulang perlengkapan" },
      { to: "/kalibrasi", icon: Coffee, title: "Kalibrasi", sub: "Resep espresso dan filter hari ini, cicipan, dan riwayat" },
      { to: "/laporan", icon: NotebookPen, title: "Laporan dan belanja", sub: "Belanja, kendala, barang rusak, dan waste" },
      { to: "/maintenance", icon: Wrench, title: "Maintenance", sub: "Perawatan alat dan jadwal berulang" },
    ],
  },
  {
    id: "info", title: "Info dan panduan", items: [
      { to: "/info", icon: Megaphone, title: "Event dan pengumuman", sub: "Event, meeting, reservasi, dan task" },
      { to: "/dokumen/rm", icon: BookOpen, title: "Resep dan panduan", sub: "Resep menu dan prepare, SOP, beans, dan belajar kopi" },
      { to: "/pelanggan", icon: HeartHandshake, title: "Pelanggan loyal", sub: "Favorit, alergi, dan ulang tahun pelanggan" },
    ],
  },
  {
    id: "rekap", title: "Rekap", items: [
      { to: "/absensi", icon: CalendarClock, title: "Absensi", sub: "Jam masuk, jam keluar, dan total jam kerja" },
      { to: "/raport", icon: ChartColumn, title: "Raport", sub: "Ringkasan harian, mingguan, bulanan, dan per orang" },
      { to: "/kasir", icon: Wallet, title: "Laporan kasir", sub: "Setoran dan selisih tiap shift", only: "reviewer" },
    ],
  },
  {
    id: "atur", title: "Pengaturan kedai", only: "admin", items: [
      { to: "/daftar-tugas", icon: ListChecks, title: "Daftar tugas", sub: "Tambah, ubah, atau hapus isi checklist" },
      { to: "/bahan", icon: Boxes, title: "Bahan prepare", sub: "Satuan, minimum, umur simpan, dan hari target" },
      { to: "/supplier", icon: Truck, title: "Supplier", sub: "Jenis barang titipan, jadwal restok, dan harga" },
      { to: "/atur-keliling", icon: RouteIcon, title: "Keliling, refill, istirahat", sub: "Jadwal, jenis temuan, barang refill, dan jam istirahat" },
      { to: "/jam", icon: Clock, title: "Jam, kalibrasi, modal kasir", sub: "Jam dibuka dan batas kirim tiap tahap" },
      { to: "/libur", icon: CalendarOff, title: "Hari libur dan catatan", sub: "Pesan yang tampil di layar staf pada tanggal tertentu" },
      { to: "/qr", icon: QrCode, title: "QR area", sub: "Cetak dan tempel di tiap area" },
      { to: "/lokasi", icon: MapPin, title: "Lokasi kedai", sub: "Titik dan radius untuk absen dari HP pribadi" },
    ],
  },
  {
    id: "sistem", title: "Staf dan sistem", only: "admin", items: [
      { to: "/staf", icon: Users, title: "Staf", sub: "Tambah staf, ubah level, reset PIN" },
      { to: "/perangkat", icon: Tablet, title: "Perangkat", sub: "HP dan tablet yang pernah dipakai masuk" },
      { to: "/cadangan", icon: DatabaseBackup, title: "Cadangan data", sub: "Unduh, pulihkan, atau hapus catatan kedai" },
      { to: "/riwayat", icon: History, title: "Riwayat perubahan", sub: "Siapa mengubah apa, dan kapan" },
    ],
  },
];

type Who = Pick<SignedIn, "level" | "reviewer">;

export const menuFor = (me: Who): MenuGroup[] =>
  MENU.filter((g) => !g.only || me.level === g.only).map((g) => ({ ...g, items: g.items.filter((i) => !i.only || me.reviewer) }));

/** Halaman tanpa menu sendiri, dan menu tempatnya bernaung. */
const PARENT: Record<string, string> = { "atur-beans": "kalibrasi", "pulihkan-data": "cadangan", "hapus-data": "cadangan", "hapus-catatan": "cadangan", tugas: "", "serah-terima": "" };
const root = (path: string) => path.split("/")[1] ?? "";
export const isCurrent = (to: string, path: string) => root(to) === (PARENT[root(path)] ?? root(path));

// Halaman utama yang terakhir dibuka. "Kembali" menuju ke sana, bukan selalu ke tempat yang sama.
const HOMES = ["/", "/dashboard", "/lainnya", "/profil"];
let lastHome = "";
export const rememberHome = (path: string) => {
  if (path !== "/profil" && HOMES.includes(path)) lastHome = path;
};
export function homeFor(me: Who, fallback: string) {
  const home = lastHome === "/dashboard" && !me.reviewer ? fallback : lastHome || fallback;
  return home === "/" && me.level === "admin" ? "/dashboard" : home;
}
/** Tombol navigasi bawah yang menyala. */
export const activeHome = (me: Who, path: string) =>
  HOMES.includes(path) ? path : homeFor(me, /^\/(tugas|serah-terima|stok|laporan|keliling|kalibrasi|atur-beans|dokumen|maintenance|info)(\/|$)/.test(path) ? "/" : "/lainnya");
