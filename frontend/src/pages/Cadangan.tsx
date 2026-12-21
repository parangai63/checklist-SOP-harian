import { useState } from "react";
import { api } from "../api";
import { Notice, PageHead, today, useAction } from "../components/ui";

export default function CadanganPage() {
  const [done, setDone] = useState("");
  const { busy, error, run } = useAction();
  const download = async () => {
    const url = URL.createObjectURL(await api.backup());
    const name = `cadangan-kopi-parang-${today()}.json.gz`;
    Object.assign(document.createElement("a"), { href: url, download: name }).click();
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
    setDone(name);
  };
  return (
    <>
      <PageHead title="Cadangan data" back="/lainnya" />
      <section className="card space-y-4">
        <p>Satu berkas berisi semua catatan: absensi, checklist, kasir, stok, belanja, resep, pelanggan, dan pengaturan.</p>
        <ul className="list-disc space-y-1 pl-5 text-muted">
          <li>Unduh seminggu sekali, lalu simpan di luar perangkat ini.</li>
          <li>PIN, kode kedai, dan foto nota tidak ikut.</li>
          <li>Isinya memuat nomor HP pelanggan dan data kas. Jangan dikirim ke grup.</li>
        </ul>
        {error && <Notice>{error}</Notice>}
        {done && <Notice tone="ok">{done} sudah diunduh. Cek di folder unduhan.</Notice>}
        <button className="btn btn-main h-14 w-full text-lg" disabled={busy} onClick={() => { setDone(""); void run(download); }}>{busy ? "Menyiapkan…" : "Unduh cadangan"}</button>
        <p className="text-sm text-muted">Mengembalikan cadangan dikerjakan dari server, ke database yang kosong. Caranya ada di README.</p>
      </section>
    </>
  );
}
