import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { Notice, PageHead, today, useAction } from "../components/ui";

/** Mengunduh cadangan dan mengembalikan nama berkasnya. */
export async function downloadBackup() {
  const url = URL.createObjectURL(await api.backup());
  const name = `cadangan-kopi-parang-${today()}.json.gz`;
  Object.assign(document.createElement("a"), { href: url, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return name;
}

export default function CadanganPage() {
  const [done, setDone] = useState("");
  const { busy, error, run } = useAction();
  return (
    <>
      <PageHead title="Cadangan data" back="/lainnya" />
      <section className="card space-y-4">
        <p>Satu berkas berisi semua catatan: absensi, checklist, kasir, stok, belanja, resep, pelanggan, dan pengaturan.</p>
        <ul className="list-disc space-y-1 pl-5 text-muted">
          <li>Unduh seminggu sekali, lalu simpan di luar perangkat ini.</li>
          <li>PIN dan foto nota tidak ikut.</li>
          <li>Isinya memuat nomor HP pelanggan dan data kas. Jangan dikirim ke grup.</li>
        </ul>
        {error && <Notice>{error}</Notice>}
        {done && <Notice tone="ok">{done} sudah diunduh. Cek di folder unduhan.</Notice>}
        <button className="btn btn-main h-14 w-full text-lg" disabled={busy} onClick={() => { setDone(""); void run(async () => setDone(await downloadBackup())); }}>{busy ? "Menyiapkan…" : "Unduh cadangan"}</button>
      </section>
      <section className="card mt-4 space-y-4">
        <h2 className="text-lg">Pulihkan data</h2>
        <p className="text-muted">Masukkan berkas cadangan yang pernah diunduh. Hanya bisa saat aplikasi kosong.</p>
        <Link to="/pulihkan-data" className="btn btn-quiet w-full">Pulihkan data…</Link>
      </section>
      <section className="card mt-8 space-y-4">
        <h2 className="text-lg">Hapus catatan harian</h2>
        <p className="text-muted">Mengosongkan absensi, checklist, kasir, dan catatan lain. Staf, tugas, resep, dan pengaturan tetap ada.</p>
        <Link to="/hapus-catatan" className="btn btn-danger w-full">Hapus catatan harian…</Link>
      </section>
      <section className="card mt-4 space-y-4">
        <h2 className="text-lg">Hapus semua data</h2>
        <p className="text-muted">Mengosongkan aplikasi seperti baru. Hanya akunmu yang tersisa.</p>
        <Link to="/hapus-data" className="btn btn-danger w-full">Hapus semua data…</Link>
      </section>
    </>
  );
}
