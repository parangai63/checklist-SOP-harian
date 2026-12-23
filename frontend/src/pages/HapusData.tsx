import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { useMe } from "../context/Auth";
import { PinPad } from "../components/PinPad";
import { Field, Notice, PageHead, useAction } from "../components/ui";
import { clearQueue } from "../offline";
import { downloadBackup } from "./Cadangan";

/** Sama dengan RESET_PHRASE di backend/src/services/resetService.ts. */
const RESET_PHRASE = "HAPUS SEMUA";

export default function HapusDataPage() {
  const me = useMe();
  const [step, setStep] = useState<"backup" | "phrase" | "pin" | "done">("backup");
  const [file, setFile] = useState("");
  const [phrase, setPhrase] = useState("");
  const { busy, error, run } = useAction();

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
      <PageHead title="Hapus semua data" back="/cadangan" />
      <section className="card space-y-5">
        <Notice>Setelah dihapus, data hanya bisa kembali dari berkas cadangan.</Notice>
        <ul className="list-disc space-y-1 pl-5">
          <li>Yang dihapus: semua staf lain, absensi, tugas, kasir, stok, belanja, laporan, foto nota, resep, SOP, pelanggan, riwayat, dan pengaturan.</li>
          <li>Yang tersisa: akun {me.name} dan perangkat ini.</li>
          <li>Staf lain langsung keluar dari aplikasi.</li>
        </ul>
        {error && <Notice>{error}</Notice>}

        {step === "backup" && (
          <div className="space-y-4">
            <h2 className="text-lg">1. Unduh cadangan</h2>
            <p>Foto nota dan PIN tidak ikut di cadangan, jadi keduanya hilang selamanya.</p>
            {file && <Notice tone="ok">{file} sudah diunduh. Pastikan berkasnya ada di folder unduhan.</Notice>}
            <button className={`btn ${file ? "btn-quiet" : "btn-main"} h-14 w-full text-lg`} disabled={busy} onClick={() => void run(async () => setFile(await downloadBackup()))}>
              {busy ? "Menyiapkan…" : file ? "Unduh lagi" : "Unduh cadangan"}
            </button>
            {file && <button className="btn btn-main h-14 w-full text-lg" disabled={busy} onClick={() => setStep("phrase")}>Berkasnya sudah ada, lanjut</button>}
          </div>
        )}

        {step === "phrase" && (
          <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); if (phrase.trim() === RESET_PHRASE) setStep("pin"); }}>
            <h2 className="text-lg">2. Pastikan lagi</h2>
            <Field label={`Ketik ${RESET_PHRASE}`} hint="Pakai huruf besar semua.">
              <input className="input" autoFocus autoComplete="off" autoCapitalize="characters" value={phrase} onChange={(e) => setPhrase(e.target.value)} />
            </Field>
            <button className="btn btn-main h-14 w-full text-lg" disabled={phrase.trim() !== RESET_PHRASE}>Lanjut</button>
          </form>
        )}

        {step === "pin" && (
          <div className="mx-auto max-w-md space-y-4">
            <h2 className="text-lg">3. Masukkan PIN</h2>
            <PinPad
              label={`PIN ${me.name}`}
              submitLabel="Hapus semua data"
              busy={busy}
              onSubmit={(pin) => void run(async () => {
                await api.resetAll(RESET_PHRASE, pin);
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
