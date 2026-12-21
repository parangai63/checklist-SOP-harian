import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { BookOpen, DatabaseBackup, Boxes, ChartColumn, HeartHandshake, Megaphone, Coffee, Wrench, Footprints, Route as RouteIcon, NotebookPen, CalendarClock, Refrigerator, Truck, CalendarOff, ChevronRight, Clock, QrCode, Wallet, History, ListChecks, MapPin, Tablet, Users } from "lucide-react";
import { LEVEL_LABEL, errorText } from "../api";
import { useAuth, useMe } from "../context/Auth";
import { LabelDialog } from "../components/LabelDialog";
import { Dialog, Notice, today } from "../components/ui";
import { BuatPin } from "./Gerbang";

const MENU = [
  { to: "/info", icon: Megaphone, title: "Event dan pengumuman", sub: "Event, meeting, reservasi, dan task" },
  { to: "/keliling", icon: Footprints, title: "Keliling dan refill", sub: "Jadwal cek area, temuan, dan isi ulang perlengkapan" },
  { to: "/kalibrasi", icon: Coffee, title: "Kalibrasi", sub: "Resep espresso dan filter hari ini, cicipan, dan riwayat" },
  { to: "/dokumen/rm", icon: BookOpen, title: "Resep dan panduan", sub: "Resep menu dan prepare, SOP, beans, dan belajar kopi" },
  { to: "/stok", icon: Refrigerator, title: "Prepare dan stok", sub: "Yang perlu dibuat, sisa stok, pastry, dan tiramisu" },
  { to: "/laporan", icon: NotebookPen, title: "Laporan dan belanja", sub: "Belanja, kendala, barang rusak, dan waste" },
  { to: "/maintenance", icon: Wrench, title: "Maintenance", sub: "Perawatan alat dan jadwal berulang" },
  { to: "/pelanggan", icon: HeartHandshake, title: "Pelanggan loyal", sub: "Favorit, alergi, dan ulang tahun pelanggan" },
  { to: "/raport", icon: ChartColumn, title: "Raport", sub: "Ringkasan harian, mingguan, bulanan, dan per orang" },
  { to: "/absensi", icon: CalendarClock, title: "Absensi", sub: "Jam masuk, jam keluar, dan total jam kerja" }];

const REVIEW_MENU = [{ to: "/kasir", icon: Wallet, title: "Laporan kasir", sub: "Setoran dan selisih tiap shift" }];

const ADMIN_MENU = [
  { to: "/staf", icon: Users, title: "Staf", sub: "Tambah staf, ubah level, reset PIN" },
  { to: "/daftar-tugas", icon: ListChecks, title: "Daftar tugas", sub: "Tambah, ubah, atau hapus isi checklist" },
  { to: "/bahan", icon: Boxes, title: "Bahan prepare", sub: "Satuan, minimum, umur simpan, dan hari target" },
  { to: "/supplier", icon: Truck, title: "Supplier", sub: "Jenis barang titipan, jadwal restok, dan harga" },
  { to: "/atur-keliling", icon: RouteIcon, title: "Keliling, refill, istirahat", sub: "Jadwal, jenis temuan, barang refill, dan jam istirahat" },
  { to: "/jam", icon: Clock, title: "Jam, kalibrasi, modal kasir", sub: "Jam dibuka dan batas kirim tiap tahap" },
  { to: "/libur", icon: CalendarOff, title: "Hari libur dan catatan", sub: "Pesan yang tampil di layar staf pada tanggal tertentu" },
  { to: "/qr", icon: QrCode, title: "QR area", sub: "Cetak dan tempel di tiap area" },
  { to: "/lokasi", icon: MapPin, title: "Lokasi kedai", sub: "Titik dan radius untuk absen dari HP pribadi" },
  { to: "/perangkat", icon: Tablet, title: "Perangkat dan kode kedai", sub: "HP dan tablet yang boleh membuka aplikasi" },
  { to: "/cadangan", icon: DatabaseBackup, title: "Cadangan data", sub: "Unduh salinan seluruh catatan kedai" },
  { to: "/riwayat", icon: History, title: "Riwayat perubahan", sub: "Siapa mengubah apa, dan kapan" },
];

export function Lainnya() {
  const me = useMe();
  return (
    <>
      <h1 className="mb-5 text-[28px] leading-tight">Lainnya</h1>
      <ul className="divide-y divide-line overflow-hidden rounded-2xl bg-surface">
        {[...MENU, ...(me.reviewer ? REVIEW_MENU : []), ...(me.level === "admin" ? ADMIN_MENU : [])].map(({ to, icon: Icon, title, sub }) => (
          <li key={to}>
            <Link to={to} className="flex min-h-[72px] items-center gap-4 px-5 py-3 hover:bg-sunk/50">
              <Icon className="shrink-0 text-leaf" aria-hidden />
              <span className="min-w-0 flex-1">
                <span className="block font-bold">{title}</span>
                <span className="block text-sm text-muted">{sub}</span>
              </span>
              <ChevronRight className="shrink-0 text-muted" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

export function Profil() {
  const me = useMe();
  const { signOut } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [label, setLabel] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <>
      <h1 className="text-[28px] leading-tight">{me.name}</h1>
      <p className="mb-5 text-muted">{LEVEL_LABEL[me.level]}{me.canSubHead && " · boleh menjadi head pengganti"}</p>
      <div className="space-y-3">
        {saved && <Notice tone="ok">PIN sudah diganti. Perangkat lain perlu masuk lagi.</Notice>}
        {error && <Notice>{error}</Notice>}
        <div className="flex flex-wrap gap-3">
          <button className="btn btn-quiet" onClick={() => { setSaved(false); setOpen(true); }}>Ganti PIN</button>
          <button
            className="btn btn-main"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              setError("");
              try {
                await signOut();
                navigate("/", { replace: true }); // orang berikutnya mulai dari Tugas
              } catch (e) {
                setError(errorText(e));
                setBusy(false);
              }
            }}
          >
            Keluar
          </button>
        </div>
      </div>
      <section className="card mt-6 space-y-3">
        <h2 className="text-lg">Printer label</h2>
        <p className="text-muted">Nyalakan printer, lalu cetak satu label tes untuk memastikan perangkat ini tersambung.</p>
        <button className="btn btn-quiet" onClick={() => setLabel(true)}>Tes printer label</button>
      </section>
      {label && <LabelDialog title="Tes printer" job={{ sku: "TES-01", item: "Tes printer", batch: "1 label", producedOn: today(), expiresOn: today(), by: me.name, code: "" }} onClose={() => setLabel(false)} />}
      {open && (
        <Dialog title="Ganti PIN" onClose={() => setOpen(false)}>
          <BuatPin askOld onDone={() => { setOpen(false); setSaved(true); }} />
        </Dialog>
      )}
    </>
  );
}
