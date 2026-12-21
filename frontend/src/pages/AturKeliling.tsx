// Admin: jadwal keliling, jenis temuan, daftar refill, dan aturan istirahat.

import { useState } from "react";
import { X } from "lucide-react";
import { api, type RoundConfig } from "../api";
import { Field, LoadState, Notice, PageHead, useAction, useLoad } from "../components/ui";
import { AREA_LABEL, hm } from "../lib";

export default function AturKelilingPage() {
  const { data, error, reload } = useLoad(api.roundConfig);
  const [saved, setSaved] = useState(false);
  return (
    <div className="space-y-5">
      <PageHead title="Keliling, refill, istirahat" back="/lainnya" />
      {!data ? <LoadState error={error} retry={reload} /> : <Form key={data.version} data={data} onEdit={() => setSaved(false)} onSaved={async () => { await reload(); setSaved(true); }} />}
      {saved && <Notice tone="ok">Pengaturan tersimpan.</Notice>}
    </div>
  );
}

const lines = (s: string) => s.split("\n").map((x) => x.trim()).filter(Boolean);

function Form({ data, onSaved, onEdit }: { data: RoundConfig; onSaved: () => Promise<void>; onEdit: () => void }) {
  const [v, setV] = useState(() => ({ onTime: String(data.onTime), until: String(data.until), opens: hm(data.rest.opens), minutes: String(data.rest.minutes) }));
  const [areas, setAreas] = useState(() => Object.fromEntries(Object.entries(data.areas).map(([k, a]) => [k, { times: a.times.map(hm), perShift: String(a.perShift), issues: a.issues.join("\n"), refill: a.refill.join("\n") }])));
  const { busy, error, run } = useAction();
  const set = (k: string, p: Partial<(typeof areas)[string]>) => { onEdit(); setAreas({ ...areas, [k]: { ...areas[k], ...p } }); };
  const number = (label: string, k: "onTime" | "until" | "minutes", hint?: string) => (
    <Field label={label} hint={hint}><input className="input" inputMode="numeric" required value={v[k]} onChange={(e) => { onEdit(); setV({ ...v, [k]: e.target.value.replace(/\D/g, "").slice(0, 3) }); }} /></Field>
  );
  return (
    <form
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        void run(async () => {
          await api.setRoundConfig({
            version: data.version, onTime: Number(v.onTime), until: Number(v.until), rest: { opens: v.opens, minutes: Number(v.minutes) },
            areas: Object.fromEntries(Object.entries(areas).map(([k, a]) => [k, { times: a.times.filter(Boolean), perShift: Number(a.perShift), issues: lines(a.issues), refill: lines(a.refill) }])),
          });
          await onSaved();
        });
      }}
    >
      <section className="card grid gap-4 sm:grid-cols-2">
        <h2 className="text-xl sm:col-span-2">Batas waktu keliling</h2>
        {number("Tepat waktu (menit)", "onTime", "Setelah ini ditandai telat.")}
        {number("Masih bisa diisi (menit)", "until", "Setelah ini hanya head yang bisa mengisi susulan.")}
      </section>
      <section className="card grid gap-4 sm:grid-cols-2">
        <h2 className="text-xl sm:col-span-2">Istirahat shift sore</h2>
        <Field label="Mulai dibuka"><input className="input" type="time" required value={v.opens} onChange={(e) => { onEdit(); setV({ ...v, opens: e.target.value }); }} /></Field>
        {number("Jatah (menit)", "minutes")}
      </section>
      {Object.entries(areas).map(([k, a]) => (
        <section key={k} className="card space-y-4">
          <h2 className="text-xl">{AREA_LABEL[k]}</h2>
          <fieldset>
            <legend className="mb-1.5 text-[15px] font-semibold">Jam keliling</legend>
            <div className="flex flex-wrap gap-2">
              {a.times.map((t, i) => (
                <span key={i} className="flex">
                  <input className="input w-32 rounded-r-none" type="time" aria-label={`Jam keliling ${i + 1} ${AREA_LABEL[k]}`} value={t} onChange={(e) => set(k, { times: a.times.map((x, j) => (j === i ? e.target.value : x)) })} />
                  <button type="button" className="grid w-12 place-items-center rounded-r-xl bg-sunk" aria-label={`Hapus jam ${t}`} onClick={() => set(k, { times: a.times.filter((_, j) => j !== i) })}><X size={20} aria-hidden /></button>
                </span>
              ))}
              <button type="button" className="btn btn-quiet" disabled={a.times.length >= 12} onClick={() => set(k, { times: [...a.times, ""] })}>Tambah jam</button>
            </div>
          </fieldset>
          <Field label="Cek khusus head per shift" hint="Waktunya bebas. Isi 0 kalau tidak perlu.">
            <input className="input" inputMode="numeric" required value={a.perShift} onChange={(e) => set(k, { perShift: e.target.value.replace(/\D/g, "").slice(0, 2) })} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Jenis temuan" hint="Satu baris satu temuan."><textarea className="input py-3" rows={6} value={a.issues} onChange={(e) => set(k, { issues: e.target.value })} /></Field>
            <Field label="Barang refill" hint="Satu baris satu barang. Kosong berarti tanpa refill."><textarea className="input py-3" rows={6} value={a.refill} onChange={(e) => set(k, { refill: e.target.value })} /></Field>
          </div>
        </section>
      ))}
      {error && <Notice>{error}</Notice>}
      <button className="btn btn-main h-14 w-full text-lg" disabled={busy}>Simpan</button>
    </form>
  );
}
