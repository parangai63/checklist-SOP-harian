// Pengaturan admin: jam tahap, modal kasir, hari libur, dan QR area.

import { useEffect, useState } from "react";
import { Printer } from "lucide-react";
import QRCode from "qrcode";
import { api, type DayNote, type Rules } from "../api";
import { Field, LoadState, Notice, PageHead, Tag, Toggle, tanggal, useAction, useLoad } from "../components/ui";
import { AREA_LABEL, hm } from "../lib";

const TIMES: [string, string][] = [
  ["op", "Opening"], ["bk_pg", "Buka kasir pagi"], ["cp", "Closing pagi"], ["tk_pg", "Tutup kasir pagi"],
  ["sw", "Switch"], ["bk_sr", "Buka kasir sore"], ["cl", "Closing"], ["tk_sr", "Tutup kasir sore"],
];
const today = () => new Date(Date.now() + 4 * 3600_000).toISOString().slice(0, 10);

export function JamPage() {
  const { data, error, reload } = useLoad(api.rules);
  return (
    <div className="space-y-5">
      <PageHead title="Jam, kalibrasi, modal kasir" back="/lainnya" />
      {!data ? <LoadState error={error} retry={reload} /> : <JamForm data={data} reload={reload} />}
    </div>
  );
}

function JamForm({ data, reload }: { data: Rules; reload: () => Promise<void> }) {
  const [t, setT] = useState(() => Object.fromEntries(TIMES.map(([k]) => [k, { start: hm(data.times[k].start), due: hm(data.times[k].due) }])));
  const [calibrateBy, setCalibrateBy] = useState(hm(data.calibrateBy));
  const [float, setFloat] = useState(String(data.float));
  const [saved, setSaved] = useState(false);
  const { busy, error, run } = useAction();
  const change = (fn: () => void) => { setSaved(false); fn(); };
  return (
    <form
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        void run(async () => {
          await api.setRules({ times: t, float: Number(float), calibrateBy });
          setSaved(true);
          await reload();
        });
      }}
    >
      <p className="text-muted">Tahap bisa dimulai lebih awal, tetapi akan tercatat. Lewat batas kirim ditandai terlambat. Batas kirim pagi paling akhir 16.00, sore 01.00.</p>
      <section className="card divide-y divide-line py-1">
        {TIMES.map(([k, label]) => (
          <fieldset key={k} className="grid grid-cols-2 gap-3 py-4 sm:grid-cols-[1fr_auto_auto] sm:items-end">
            <legend className="float-left col-span-2 font-bold sm:col-span-1 sm:pb-3">{label}</legend>
            {(["start", "due"] as const).map((p) => (
              <Field key={p} label={p === "start" ? "Dibuka" : "Batas kirim"}>
                <input className="input" type="time" required value={t[k][p]} onChange={(e) => change(() => setT({ ...t, [k]: { ...t[k], [p]: e.target.value } }))} />
              </Field>
            ))}
          </fieldset>
        ))}
      </section>
      <section className="card space-y-4">
        <Field label="Batas kalibrasi espresso pagi" hint="Lewat jam ini, beans harian yang belum dikalibrasi muncul di layar staf dan Dashboard.">
          <input className="input" type="time" required value={calibrateBy} onChange={(e) => change(() => setCalibrateBy(e.target.value))} />
        </Field>
        <Field label="Modal kasir per shift (Rp)" hint="Berlaku untuk laporan kasir yang dimulai setelah ini.">
          <input className="input" inputMode="numeric" required value={Number(float).toLocaleString("id-ID")} onChange={(e) => change(() => setFloat(e.target.value.replace(/\D/g, "").slice(0, 9) || "0"))} />
        </Field>
      </section>
      {error && <Notice>{error}</Notice>}
      {saved && <Notice tone="ok">Pengaturan tersimpan.</Notice>}
      <button className="btn btn-main w-full" disabled={busy}>Simpan</button>
    </form>
  );
}

export function LiburPage() {
  const { data, error, reload } = useLoad(api.days);
  const [f, setF] = useState<DayNote>({ date: today(), closed: true, note: "" });
  const act = useAction();
  const save = (d: DayNote) => void act.run(async () => { await api.setDay(d); await reload(); });
  return (
    <div className="space-y-5">
      <PageHead title="Hari libur dan catatan" back="/lainnya" />
      <p className="text-muted">Tampil di layar staf pada tanggal itu. Absen tetap bisa, misalnya kalau ada yang datang untuk bersih-bersih.</p>
      <form className="card space-y-4" onSubmit={(e) => { e.preventDefault(); save(f); }}>
        <Field label="Tanggal"><input className="input" type="date" required min={today()} value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></Field>
        <Toggle label="Kedai libur" checked={f.closed} onChange={(closed) => setF({ ...f, closed })} />
        <Field label="Catatan" hint={f.closed ? "Boleh kosong." : "Contoh: rombongan 20 orang jam 16.00."}>
          <input className="input" maxLength={300} required={!f.closed} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} />
        </Field>
        {act.error && <Notice>{act.error}</Notice>}
        <button className="btn btn-main w-full" disabled={act.busy}>Simpan</button>
      </form>
      {!data ? <LoadState error={error} retry={reload} /> : data.length > 0 && (
        <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
          {data.map((d) => (
            <li key={d.date} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
              <span>
                <span className="flex items-center gap-2 font-bold">{tanggal(d.date)} {d.closed && <Tag tone="bad">Libur</Tag>}</span>
                {d.note && <span className="block text-muted">{d.note}</span>}
              </span>
              <button className="btn btn-quiet" disabled={act.busy} onClick={() => save({ date: d.date, closed: false, note: "" })}>Hapus</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

const QR_AREAS = ["bar", "gst", "km", "dpr", "hlm", "ksr", "hd", "kal", "kop"];

export function QrPage() {
  const [codes, setCodes] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const link = (a: string) => `${window.location.origin}/?area=${a}`;
  useEffect(() => {
    Promise.all(QR_AREAS.map(async (a) => [a, await QRCode.toDataURL(link(a), { width: 480, margin: 2, errorCorrectionLevel: "M" })] as const))
      .then((l) => setCodes(Object.fromEntries(l)), () => setError("QR gagal dibuat. Muat ulang halaman."));
  }, []);
  const local = /^(localhost|127\.|192\.168\.|10\.)/.test(window.location.hostname);
  return (
    <div className="space-y-5">
      <div className="print:hidden"><PageHead title="QR area" back="/lainnya" action={<button className="btn btn-main" onClick={() => window.print()}><Printer size={20} aria-hidden /> Cetak</button>} /></div>
      {local && <div className="print:hidden"><Notice tone="wait">Alamat app masih alamat lokal. Jangan dicetak dulu, karena QR ini tidak akan terbuka setelah app pindah ke alamat tetap.</Notice></div>}
      {error && <Notice>{error}</Notice>}
      <ul className="grid gap-4 sm:grid-cols-2 print:grid-cols-2">
        {QR_AREAS.map((a) => (
          <li key={a} className="break-inside-avoid rounded-2xl bg-white p-5 text-center print:border print:border-black">
            <h2 className="text-2xl">{AREA_LABEL[a]}</h2>
            {codes[a] && <img className="mx-auto w-full max-w-60" src={codes[a]} alt={`QR ${AREA_LABEL[a]}`} />}
            <p className="break-all text-xs text-muted">{link(a)}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
