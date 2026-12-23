import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { useAuth, useMe } from "../context/Auth";
import { PinPad } from "../components/PinPad";
import { Field, Notice, PageHead, useAction, waktu } from "../components/ui";

/** Sama dengan RESTORE_LIMIT di backend/src/routes/adminRoutes.ts. */
const MAX_MB = 4;
const size = (n: number) => (n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1024 / 1024).toFixed(1).replace(".", ",")} MB`);

export default function PulihkanDataPage() {
  const me = useMe();
  const { setMe } = useAuth();
  const [file, setFile] = useState<File>();
  const [result, setResult] = useState<{ madeAt: string; rows: number; staff: number }>();
  const { busy, error, run } = useAction();
  const tooBig = !!file && file.size > MAX_MB * 1024 * 1024;

  if (result) {
    return (
      <>
        <PageHead title="Pulihkan data" back="/lainnya" />
        <section className="card space-y-4">
          <Notice tone="ok">{result.rows.toLocaleString("id-ID")} catatan dari cadangan {waktu(result.madeAt)} sudah kembali.</Notice>
          <p>PIN-mu tetap sama.{result.staff > 0 && ` ${result.staff} staf lain belum punya PIN. Buka halaman Staf, lalu reset PIN mereka satu per satu supaya bisa masuk.`}</p>
          {result.staff > 0 && <Link to="/staf" className="btn btn-main h-14 w-full text-lg">Buka halaman Staf</Link>}
        </section>
      </>
    );
  }
  return (
    <>
      <PageHead title="Pulihkan data" back="/cadangan" />
      <section className="card space-y-5">
        <p>Masukkan berkas cadangan yang pernah diunduh dari aplikasi ini. Semua catatannya akan kembali.</p>
        <ul className="list-disc space-y-1 pl-5 text-muted">
          <li>Hanya bisa saat aplikasi kosong, yaitu setelah Hapus semua data.</li>
          <li>Foto nota tidak ikut kembali.</li>
          <li>PIN staf lain perlu direset setelahnya.</li>
        </ul>
        <Field label="Berkas cadangan" hint="Namanya seperti cadangan-kopi-parang-2026-12-23.json.gz">
          <input
            type="file"
            accept=".gz,.json,application/gzip,application/json"
            disabled={busy}
            className="input py-2 file:mr-3 file:min-h-10 file:rounded-lg file:border-0 file:bg-sunk file:px-4 file:font-semibold file:text-ink"
            onChange={(e) => setFile(e.target.files?.[0])}
          />
        </Field>
        {tooBig && <Notice>Berkas ini {size(file.size)}, lebih dari batas {MAX_MB} MB. Pulihkan dari server, caranya ada di README.</Notice>}
        {error && <Notice>{error}</Notice>}
        {file && !tooBig && (
          <div className="mx-auto max-w-md space-y-4">
            <p className="break-words text-center"><b>{file.name}</b> ({size(file.size)})</p>
            <PinPad
              label={`PIN ${me.name}`}
              submitLabel="Pulihkan data"
              busy={busy}
              onSubmit={(pin) => void run(async () => {
                const r = await api.restore(file, pin);
                setResult(r);
                const { name, canSubHead } = await api.me().catch(() => me);
                setMe({ name, canSubHead });
              })}
            />
          </div>
        )}
      </section>
    </>
  );
}
