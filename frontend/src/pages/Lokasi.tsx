import { useState } from "react";
import { api } from "../api";
import { Field, LoadState, Notice, PageHead, useAction, useLoad } from "../components/ui";
import { readLocation } from "../lib";

export default function LokasiPage() {
  // Dibungkus objek supaya "belum diatur" (null) bisa dibedakan dari "belum dimuat".
  const { data, error, reload } = useLoad(async () => ({ place: await api.place() }));
  const [radius, setRadius] = useState("");
  const [saved, setSaved] = useState(false);
  const { busy, error: actionError, run } = useAction();
  if (!data) return <><PageHead title="Lokasi kedai" back="/lainnya" /><LoadState error={error} retry={reload} /></>;
  const { place } = data;
  const value = radius || String(place?.radius ?? 100);
  return (
    <div className="space-y-5">
      <PageHead title="Lokasi kedai" back="/lainnya" />
      <p className="text-muted">Absen dari HP pribadi langsung sah kalau jaraknya masih dalam radius ini. Di luar itu absen tetap tercatat, tetapi head perlu mengonfirmasi.</p>
      <section className="card space-y-4">
        {place ? (
          <p>
            Titik sudah diatur, radius {place.radius} meter.{" "}
            <a className="inline-flex min-h-12 items-center font-semibold text-accent underline" href={`https://www.google.com/maps?q=${place.lat},${place.lng}`} target="_blank" rel="noreferrer">Lihat di peta</a>
          </p>
        ) : (
          <Notice tone="wait">Titik kedai belum diatur.</Notice>
        )}
        <Field label="Radius (meter)" hint="50 sampai 500. Saran: 100.">
          <input className="input" type="number" inputMode="numeric" min={50} max={500} value={value} onChange={(e) => setRadius(e.target.value)} />
        </Field>
        {saved && <Notice tone="ok">Titik kedai tersimpan.</Notice>}
        {actionError && <Notice>{actionError}</Notice>}
        <button
          className="btn btn-main w-full"
          disabled={busy}
          onClick={() => void run(async () => {
            setSaved(false);
            await api.setPlace(await readLocation(), Number(value));
            setSaved(true);
            await reload();
          })}
        >
          {busy ? "Membaca lokasi…" : "Pakai lokasi saya sekarang"}
        </button>
        <p className="text-sm text-muted">Tekan saat berdiri di kedai, sebaiknya memakai HP.</p>
      </section>
    </div>
  );
}
