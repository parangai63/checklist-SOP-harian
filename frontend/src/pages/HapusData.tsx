import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { useMe } from "../context/Auth";
import { PinPad } from "../components/PinPad";
import { Field, Notice, PageHead, useAction } from "../components/ui";
import { clearQueue } from "../offline";
import { downloadBackup } from "./Cadangan";

/** Kalimatnya sama dengan di backend/src/services/resetService.ts. */
const TEXT = {
  records: {
    title: "Hapus catatan harian", phrase: "HAPUS CATATAN",
    gone: "absensi, istirahat, checklist, kasir, serah terima, hitungan stok, prepare, restok, belanja, saldo dompet, laporan, foto nota, cek keliling, kalibrasi, catatan maintenance, serta event dan pengumuman",
    kept: "staf dan PIN, perangkat, tugas, daftar bahan dan supplier, resep, SOP, catatan beans, jadwal maintenance, hari libur, pelanggan, riwayat, dan pengaturan",
    others: "Staf yang sedang bertugas perlu absen masuk lagi. Saldo dompet dan stok mulai dari nol.",
    photo: "Foto nota tidak ikut di cadangan, jadi hilang selamanya.",
  },
  all: {
    title: "Hapus semua data", phrase: "HAPUS SEMUA",
    gone: "semua staf lain, absensi, tugas, kasir, stok, belanja, laporan, foto nota, resep, SOP, pelanggan, riwayat, dan pengaturan",
    kept: "",
    others: "Staf lain langsung keluar dari aplikasi.",
    photo: "Foto nota dan PIN tidak ikut di cadangan, jadi keduanya hilang selamanya.",
  },
};

export default function HapusDataPage({ scope }: { scope: keyof typeof TEXT }) {
  const me = useMe();
  const t = TEXT[scope];
  const [step, setStep] = useState<"backup" | "phrase" | "pin" | "done">("backup");
  const [file, setFile] = useState("");
  const [phrase, setPhrase] = useState("");
  const { busy, error, run } = useAction();

  if (step === "done" && scope === "records") {
    return (
      <>
        <PageHead title={t.title} back="/lainnya" />
        <section className="card space-y-4">
          <Notice tone="ok">Catatan harian sudah dihapus. Staf bisa langsung mulai dengan akun dan PIN yang sama.</Notice>
          <p>Isi lagi saldo dompet dan hitungan stok supaya angkanya sesuai keadaan sekarang.</p>
        </section>
      </>
    );
  }
  if (step === "done") {
    return (
      <>
        <PageHead title="Hapus semua data" back="/lainnya" />
        <section className="card space-y-4">
          <Notice tone="ok">Semua data sudah dihapus. Akun {me.name} tetap bisa dipakai dengan PIN yang sama.</Notice>
          <p>Mulai lagi dari menu Lainnya: tambah staf, titik lokasi, tugas, dan bahan. Atau kembalikan data dari berkas cadangan.</p>
          <Link to="/pulihkan-data" className="btn btn-quiet w-full">Pulihkan data…</Link>
        </section>
      </>
    );
  }
  return (
    <>
      <PageHead title={t.title} back="/cadangan" />
      <section className="card space-y-5">
        <Notice>Setelah dihapus, data hanya bisa kembali dari berkas cadangan{scope === "records" && ", dan pemulihannya menuntut aplikasi dikosongkan semua dulu"}.</Notice>
        <ul className="list-disc space-y-1 pl-5">
          <li>Yang dihapus: {t.gone}.</li>
          <li>Yang tersisa: {t.kept || `akun ${me.name} dan perangkat ini`}.</li>
          <li>{t.others}</li>
        </ul>
        {error && <Notice>{error}</Notice>}

        {step === "backup" && (
          <div className="space-y-4">
            <h2 className="text-lg">1. Unduh cadangan</h2>
            <p>{t.photo}</p>
            {file && <Notice tone="ok">{file} sudah diunduh. Pastikan berkasnya ada di folder unduhan.</Notice>}
            <button className={`btn ${file ? "btn-quiet" : "btn-main"} h-14 w-full text-lg`} disabled={busy} onClick={() => void run(async () => setFile(await downloadBackup()))}>
              {busy ? "Menyiapkan…" : file ? "Unduh lagi" : "Unduh cadangan"}
            </button>
            {file && <button className="btn btn-main h-14 w-full text-lg" disabled={busy} onClick={() => setStep("phrase")}>Berkasnya sudah ada, lanjut</button>}
          </div>
        )}

        {step === "phrase" && (
          <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); if (phrase.trim() === t.phrase) setStep("pin"); }}>
            <h2 className="text-lg">2. Pastikan lagi</h2>
            <Field label={`Ketik ${t.phrase}`} hint="Pakai huruf besar semua.">
              <input className="input" autoFocus autoComplete="off" autoCapitalize="characters" value={phrase} onChange={(e) => setPhrase(e.target.value)} />
            </Field>
            <button className="btn btn-main h-14 w-full text-lg" disabled={phrase.trim() !== t.phrase}>Lanjut</button>
          </form>
        )}

        {step === "pin" && (
          <div className="mx-auto max-w-md space-y-4">
            <h2 className="text-lg">3. Masukkan PIN</h2>
            <PinPad
              label={`PIN ${me.name}`}
              submitLabel={t.title}
              busy={busy}
              onSubmit={(pin) => void run(async () => {
                await api.reset(scope, t.phrase, pin);
                clearQueue();
                setStep("done");
              })}
            />
          </div>
        )}
      </section>
    </>
  );
}
