// Kalibrasi espresso dan filter: isi resep, cicip rekan, kalibrasi ulang, dan riwayatnya.

import { useState } from "react";
import { Link } from "react-router-dom";
import { Plus, X } from "lucide-react";
import { api, type Calibration, type CoffeeLine, type CoffeePage, type Recipe } from "../api";
import { useMe } from "../context/Auth";
import { CopyReport } from "../components/CashForm";
import { Choice, Dialog, Field, LoadState, Notice, PageHead, Tag, tanggal, useAction, useLoad, type Tone } from "../components/ui";

const STATE: Record<CoffeeLine["state"], { label: string; tone: Tone }> = {
  new: { label: "Belum diisi", tone: "plain" }, none: { label: "Tidak dipakai", tone: "plain" }, same: { label: "Resep terakhir", tone: "ok" },
  waiting: { label: "Menunggu dicicip", tone: "wait" }, skipped: { label: "Tanpa cicipan rekan", tone: "plain" }, noted: { label: "Ada catatan rasa", tone: "bad" }, ok: { label: "Rasa pas", tone: "ok" },
};
const STATUS_TONE: Record<string, Tone> = { p: "ok", m: "wait", r: "bad" };
const TASTE_LEVEL: [string, string][] = [["k", "Kurang"], ["p", "Pas"], ["b", "Berlebih"]];
const CHIPS = ["Asam", "Pahit", "Encer", "Kuat", "Hambar", "Kurang manis", "Sepat"];

const koma = (n: number | null) => (n === null ? "" : String(n).replace(".", ","));
const angka = (s: string) => (s.trim() ? Number(s.replace(",", ".")) : null);
export const Num = ({ label, unit, value, onChange, hint, required }: { label: string; unit?: string; value: string; onChange: (v: string) => void; hint?: string; required?: boolean }) => (
  <Field label={unit ? `${label} (${unit})` : label} hint={hint}>
    <input className="input" inputMode="decimal" required={required} value={value} onChange={(e) => onChange(e.target.value.replace(/[^\d.,]/g, "").slice(0, 6))} />
  </Field>
);

export default function KalibrasiPage() {
  const { data, error, reload } = useLoad(api.coffee, { every: 20 });
  const [edit, setEdit] = useState<CoffeeLine>();
  const [note, setNote] = useState<CoffeeLine>();
  const [past, setPast] = useState<CoffeeLine>();
  if (!data) return <><PageHead title="Kalibrasi" back="/" /><LoadState error={error} retry={reload} /></>;
  const missing = data.lines.filter((l) => l.required && l.state === "new").map((l) => l.name);
  const done = async () => { setEdit(undefined); setNote(undefined); await reload(); };
  const filled = data.lines.filter((l) => l.entry && l.entry.mode !== "none");
  return (
    <div className="space-y-6">
      <PageHead title="Kalibrasi" back="/" action={data.reviewer ? <Link className="btn btn-quiet" to="/atur-beans">Atur beans</Link> : undefined} />
      <p className="text-muted">Shift {data.shiftLabel.toLowerCase()}, {tanggal(data.bizDate)}. Siapa pun yang bertugas boleh mengisi, lalu satu rekan lain mencicip.</p>
      {error && <Notice>{error}</Notice>}
      {!data.onDuty && <Notice tone="wait">Absen masuk dulu untuk mengisi.</Notice>}
      {missing.length > 0 && <Notice tone={data.overdue ? "bad" : "wait"}>{missing.join(" dan ")} belum dikalibrasi. {data.overdue ? `Batasnya jam ${data.due}.` : `Isi sebelum jam ${data.due}.`}</Notice>}
      {(["esp", "fil"] as const).map((type) => {
        const list = data.lines.filter((l) => l.type === type);
        return list.length > 0 && (
          <section key={type} className="space-y-3">
            <h2 className="text-xl">{type === "esp" ? "Espresso" : "Filter"}</h2>
            {list.map((l) => <LineCard key={l.id} l={l} onDuty={data.onDuty} reload={reload} onEdit={() => setEdit(l)} onNote={() => setNote(l)} onPast={() => setPast(l)} />)}
          </section>
        );
      })}
      <section className="card space-y-3">
        <h2 className="text-xl">Beans terpakai hari ini</h2>
        <p><span className="text-2xl font-bold">{data.beans.grams.toLocaleString("id-ID")} g</span> <span className="text-muted">dari {data.beans.shots} shot dan {data.beans.brews} seduhan filter</span></p>
        <Link to="/laporan?buat=ws" className="btn btn-quiet">Catat beans yang terpakai</Link>
      </section>
      {filled.length > 0 && <CopyReport text={waText(data, filled)} />}
      {edit && <CalForm l={edit} data={data} onClose={() => setEdit(undefined)} onDone={done} />}
      {note && <TasteDialog l={note} onClose={() => setNote(undefined)} onDone={done} />}
      {past && <HistoryDialog l={past} onClose={() => setPast(undefined)} />}
    </div>
  );
}

const waText = (d: CoffeePage, lines: CoffeeLine[]) =>
  [`*Kalibrasi ${d.shiftLabel.toLowerCase()}, ${tanggal(d.bizDate)}*`, ...lines.map(({ name, entry }) => {
    const e = entry!;
    const tasted = e.confirms.map((c) => `${c.name} (${c.ok ? "pas" : c.note})`).join(", ");
    return [`\n*${name}* ${e.statusLabel}`, e.text, e.ratio && `Rasio ${e.ratio}`, e.profile && `Rasa: ${e.profile}`, e.note && `Catatan: ${e.note}`, `Oleh ${e.by}, ${e.at}`, tasted && `Dicicip ${tasted}`].filter(Boolean).join("\n");
  })].join("\n");

const TASTE_NAME: Record<string, string> = { ar: "Aroma", ac: "Acidity", sw: "Sweetness", bt: "Bitterness", bd: "Body", cl: "Clarity", ba: "Balance", af: "Aftertaste" };
function Entry({ e }: { e: Calibration }) {
  const off = Object.entries(e.taste).filter(([, v]) => v !== "p");
  return (
    <div className="space-y-1">
      <p className="text-lg font-semibold first-letter:uppercase">{e.text}</p>
      <p className="text-sm text-muted">{e.ratio && `Rasio ${e.ratio}. `}{e.mode === "same" ? "Dipakai lagi oleh" : "Oleh"} {e.by}{e.helper && ` dan ${e.helper}`}, {e.at}{e.recals > 0 && `. Kalibrasi ulang ${e.recals}x: ${e.reason.toLowerCase()}`}</p>
      {e.pours.length > 0 && <p className="text-[15px]">{e.pours.map((p) => `${p.name} ${koma(p.ml)} ml${p.at && ` (${p.at})`}`).join(", ")}</p>}
      {e.profile && <p>Rasa: {e.profile}</p>}
      {off.length > 0 && <p className="text-[15px]">{off.map(([k, v]) => `${TASTE_NAME[k]} ${v === "k" ? "kurang" : "berlebih"}`).join(", ")}</p>}
      {e.note && <p className="text-[15px]">Catatan: {e.note}</p>}
      {e.confirms.map((c) => <p key={c.staffId} className={`text-[15px] font-semibold ${c.ok ? "text-leaf" : "text-brick"}`}>{c.name}: {c.ok ? "rasa pas" : c.note}{c.ok && c.note && `, ${c.note}`} <span className="font-normal text-muted">{c.at}</span></p>)}
      {e.skippedBy && !e.confirms.length && <p className="text-sm text-muted">Tidak ada rekan untuk mencicip, dilewati {e.skippedBy}.</p>}
    </div>
  );
}

function LineCard({ l, onDuty, reload, onEdit, onNote, onPast }: { l: CoffeeLine; onDuty: boolean; reload: () => Promise<void>; onEdit: () => void; onNote: () => void; onPast: () => void }) {
  const me = useMe();
  const { busy, error, run } = useAction();
  const { entry: e, previous: prev } = l;
  const act = (fn: () => Promise<unknown>) => void run(async () => { try { await fn(); } finally { await reload(); } });
  const save = (mode: "same" | "none") => act(() => api.saveCalibration(l.id, { mode, version: 0 }));
  const tasted = e?.confirms.find((c) => c.staffId === me.id);
  const st = STATE[l.state];
  return (
    <article className="card space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-lg font-bold">{l.name}</h3>
        <span className="flex flex-wrap gap-2">{e?.status && <Tag tone={STATUS_TONE[e.status]}>{e.statusLabel}</Tag>}<Tag tone={st.tone}>{st.label}</Tag></span>
      </div>
      {l.note && <p className="text-sm text-muted">{l.note}</p>}
      {e && e.mode !== "none" && <Entry e={e} />}
      {l.diff.length > 0 && <p className="text-[15px]"><span className="font-semibold">Berubah dari sebelumnya:</span> {l.diff.join(", ")}.</p>}
      {!e && (prev || l.standard) && (
        <div className="rounded-xl bg-sunk/60 px-4 py-3">
          <p className="text-sm font-semibold">{prev ? `Terakhir, ${prev.when.split(" ")[0].toLowerCase()} ${tanggal(prev.bizDate)}, ${prev.statusLabel}` : "Resep standar"}</p>
          <p className="first-letter:uppercase">{prev?.text ?? l.standard!.text}</p>
          {prev?.note && <p className="text-sm text-muted">{prev.note}</p>}
          {prev?.status === "r" && <p className="text-sm font-semibold text-brick">Perlu dikalibrasi ulang, jadi tidak bisa langsung dipakai.</p>}
        </div>
      )}
      {!e && !prev && !l.standard && <p className="text-muted">Belum pernah ada catatan.</p>}
      {l.roastDays !== null && <p className="text-sm text-muted">{l.roastDays} hari sejak sangrai.</p>}
      {error && <Notice>{error}</Notice>}
      {l.canTaste && !tasted && (
        <div className="grid grid-cols-2 gap-3">
          <button className="btn btn-main" disabled={busy} onClick={() => act(() => api.tasteCalibration(l.id, { ok: true, note: "", version: e!.version }))}>Rasa pas</button>
          <button className="btn btn-quiet" disabled={busy} onClick={onNote}>Ada catatan</button>
        </div>
      )}
      {onDuty && !e && (
        <div className="grid gap-3 sm:grid-cols-2">
          {l.canSame && <button className="btn btn-main" disabled={busy} onClick={() => save("same")}>Pakai resep ini</button>}
          <button className={`btn ${l.canSame ? "btn-quiet" : "btn-main"}`} disabled={busy} onClick={onEdit}>Isi kalibrasi</button>
        </div>
      )}
      <div className="flex flex-wrap gap-x-5 text-[15px] font-semibold text-leaf underline underline-offset-4 empty:hidden">
        {onDuty && e && <button className="min-h-12" disabled={busy} onClick={onEdit}>{l.recal ? "Kalibrasi ulang" : e.mode === "none" ? "Ternyata dipakai" : "Ubah isian"}</button>}
        {l.canTaste && tasted && <button className="min-h-12" disabled={busy} onClick={onNote}>Ubah pendapatku</button>}
        {l.canSkip && <button className="min-h-12" disabled={busy} onClick={() => act(() => api.skipTasting(l.id))}>Tidak ada rekan, lewati</button>}
        {onDuty && !e && l.type === "esp" && <button className="min-h-12" disabled={busy} onClick={() => save("none")}>Tidak dipakai hari ini</button>}
        {(prev || (e && e.mode !== "none")) && <button className="min-h-12" onClick={onPast}>Riwayat</button>}
      </div>
    </article>
  );
}

const NUMBERS = ["grind", "dose", "yield", "water", "temp", "ice", "preinfusion"] as const;
type Draft = Record<(typeof NUMBERS)[number] | "time", string>;
export const toDraft = (r?: Recipe | null) => ({ ...Object.fromEntries(NUMBERS.map((k) => [k, koma(r?.[k] ?? null)])), time: r?.time ?? "" }) as Draft;
export const fromDraft = (d: Draft) => ({ ...Object.fromEntries(NUMBERS.map((k) => [k, angka(d[k])])), time: d.time }) as Recipe;

function CalForm({ l, data, onClose, onDone }: { l: CoffeeLine; data: CoffeePage; onClose: () => void; onDone: () => Promise<void> }) {
  const own = l.entry && l.entry.mode !== "none" ? l.entry : null;
  const start = own ?? l.previous;
  const [r, setR] = useState(() => toDraft(start?.recipe ?? l.standard?.recipe));
  const [pours, setPours] = useState(() => (start?.pours ?? []).map((p) => ({ ...p, ml: koma(p.ml) })));
  const [f, setF] = useState({ status: own?.status ?? "", roastDate: start?.roastDate ?? "", profile: own?.profile ?? "", note: own?.note ?? "", helper: own?.helper ?? "", reason: "", reasonNote: "" });
  const [taste, setTaste] = useState<Record<string, string>>(own?.taste ?? {});
  const { busy, error, run } = useAction();
  const set = (k: keyof Draft) => (v: string) => setR({ ...r, [k]: v });
  const poured = pours.reduce((n, p) => n + (angka(p.ml) || 0), 0);
  const out = l.type === "esp" ? angka(r.yield) : poured || angka(r.water);
  const dose = angka(r.dose);
  const ready = f.status && (!l.recal || f.reason);
  const save = async () => {
    await api.saveCalibration(l.id, {
      mode: "new", version: l.entry?.version ?? 0, recipe: fromDraft(r), taste, ...f,
      pours: pours.filter((p) => p.name.trim()).map((p) => ({ ...p, ml: angka(p.ml) || 0 })),
    });
    await onDone();
  };
  return (
    <Dialog title={`${l.recal ? "Kalibrasi ulang" : "Kalibrasi"} ${l.name}`} onClose={onClose}>
      <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); void run(save); }}>
        {l.recal && (
          <div className="space-y-3">
            <Choice label="Kenapa dikalibrasi ulang?" value={f.reason} onChange={(reason) => setF({ ...f, reason })} options={Object.entries(data.reasons).map(([id, label]) => ({ id, label }))} />
            {f.reason === "lain" && <Field label="Alasannya"><input className="input" required maxLength={80} value={f.reasonNote} onChange={(e) => setF({ ...f, reasonNote: e.target.value })} /></Field>}
          </div>
        )}
        <div className="grid grid-cols-2 gap-3">
          <Num label={l.type === "esp" ? "Grinder" : "Klik grinder"} required value={r.grind} onChange={set("grind")} />
          <Num label={l.type === "esp" ? "Dose" : "Kopi"} unit="g" required value={r.dose} onChange={set("dose")} />
          {l.type === "esp" ? (
            <>
              <Num label="Yield" unit="g" required value={r.yield} onChange={set("yield")} />
              <Num label="Waktu" unit="detik" required value={r.time} onChange={set("time")} />
              <Num label="Pre-infusion" unit="detik" hint="Boleh kosong." value={r.preinfusion} onChange={set("preinfusion")} />
            </>
          ) : (
            <>
              {poured ? <div className="space-y-1.5"><span className="text-[15px] font-semibold">Air (ml)</span><p className="flex min-h-12 items-center text-lg font-semibold">{koma(poured)}</p></div> : <Num label="Air" unit="ml" required value={r.water} onChange={set("water")} />}
              <Num label="Suhu" unit="°C" value={r.temp} onChange={set("temp")} />
              {l.id === "r_ice" && <Num label="Es" unit="g" hint="Tidak masuk rasio." value={r.ice} onChange={set("ice")} />}
              <Num label="Waktu total" unit="menit" hint="Misalnya 2.45." value={r.time} onChange={(v) => set("time")(v.replace(",", "."))} />
            </>
          )}
        </div>
        {!!dose && !!out && <p className="font-semibold">Rasio 1 : {koma(Math.round((out / dose) * 10) / 10)}</p>}
        {l.type === "fil" && <Pours list={pours} setList={setPours} />}
        <Choice label="Hasilnya" value={f.status} onChange={(status) => setF({ ...f, status })} options={[{ id: "p", label: "PASS", hint: "Rasanya sudah pas" }, { id: "m", label: "MONITOR", hint: "Bisa dipakai, perlu dipantau" }, { id: "r", label: "RE-CALIBRATE", hint: "Belum layak dipakai" }]} />
        <details open={Object.keys(taste).length > 0}>
          <summary className="flex min-h-12 cursor-pointer items-center font-semibold">Rasa, tanggal sangrai, dan catatan</summary>
          <div className="space-y-4 pt-2">
            <Tastes names={data.tastes} value={taste} onChange={setTaste} />
            <Field label="Rasa yang muncul"><input className="input" maxLength={200} placeholder="Misalnya cokelat, jeruk" value={f.profile} onChange={(e) => setF({ ...f, profile: e.target.value })} /></Field>
            <Field label="Tanggal sangrai"><input className="input" type="date" max={data.bizDate} value={f.roastDate} onChange={(e) => setF({ ...f, roastDate: e.target.value })} /></Field>
            {data.people.length > 0 && (
              <Field label="Dibantu">
                <select className="input" value={f.helper} onChange={(e) => setF({ ...f, helper: e.target.value })}>
                  <option value="">Sendiri</option>
                  {[...new Set([...data.people, f.helper])].filter(Boolean).map((n) => <option key={n}>{n}</option>)}
                </select>
              </Field>
            )}
            <Field label="Catatan"><textarea className="input py-3" rows={2} maxLength={300} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} /></Field>
          </div>
        </details>
        {error && <Notice>{error}</Notice>}
        <button className="btn btn-main h-14 w-full text-lg" disabled={busy || !ready}>{!f.status ? "Pilih hasilnya dulu" : !ready ? "Pilih alasannya dulu" : "Simpan kalibrasi"}</button>
      </form>
    </Dialog>
  );
}

type PourDraft = { name: string; ml: string; at: string };
function Pours({ list, setList }: { list: PourDraft[]; setList: (l: PourDraft[]) => void }) {
  const up = (i: number, c: Partial<PourDraft>) => setList(list.map((x, j) => (j === i ? { ...x, ...c } : x)));
  return (
    <fieldset className="space-y-2">
      <legend className="font-semibold">Tuangan</legend>
      <p className="text-sm text-muted">Boleh kosong. Kalau diisi, jumlah airnya dihitung dari sini.</p>
      {list.map((p, i) => (
        <div key={i} className="flex gap-2">
          <input className="input min-w-0 flex-[2] px-3" aria-label={`Tahap ${i + 1}`} placeholder="Tahap" maxLength={24} value={p.name} onChange={(e) => up(i, { name: e.target.value })} />
          <input className="input min-w-0 flex-1 px-3" aria-label={`Air ml ${i + 1}`} placeholder="ml" inputMode="decimal" value={p.ml} onChange={(e) => up(i, { ml: e.target.value.replace(/[^\d.,]/g, "").slice(0, 6) })} />
          <input className="input min-w-0 flex-1 px-3" aria-label={`Mulai ${i + 1}`} placeholder="0.40" maxLength={8} value={p.at} onChange={(e) => up(i, { at: e.target.value })} />
          <button type="button" className="btn btn-quiet px-3" aria-label={`Hapus tahap ${i + 1}`} onClick={() => setList(list.filter((_, j) => j !== i))}><X size={20} aria-hidden /></button>
        </div>
      ))}
      {list.length < 10 && <button type="button" className="btn btn-quiet" onClick={() => setList([...list, { name: list.length ? `Tuang ${list.length}` : "Bloom", ml: "", at: "" }])}><Plus size={20} aria-hidden /> Tambah tuangan</button>}
    </fieldset>
  );
}

const Tastes = ({ names, value, onChange }: { names: Record<string, string>; value: Record<string, string>; onChange: (v: Record<string, string>) => void }) => (
  <div className="space-y-2">
    {Object.entries(names).map(([k, label]) => (
      <div key={k} role="group" aria-label={label} className="flex items-center justify-between gap-2">
        <span className="text-[15px]">{label}</span>
        <span className="flex gap-1">
          {TASTE_LEVEL.map(([v, n]) => {
            const on = value[k] === v;
            const { [k]: _, ...rest } = value;
            return <button key={v} type="button" aria-pressed={on} className={`btn px-3 text-sm ${on ? "bg-leaf text-white" : "btn-quiet"}`} onClick={() => onChange(on ? rest : { ...rest, [k]: v })}>{n}</button>;
          })}
        </span>
      </div>
    ))}
  </div>
);

function TasteDialog({ l, onClose, onDone }: { l: CoffeeLine; onClose: () => void; onDone: () => Promise<void> }) {
  const [pick, setPick] = useState<string[]>([]);
  const [note, setNote] = useState("");
  const { busy, error, run } = useAction();
  const text = [...pick, note.trim()].filter(Boolean).join(", ");
  const send = (ok: boolean) => void run(async () => { await api.tasteCalibration(l.id, { ok, note: text, version: l.entry!.version }); await onDone(); });
  return (
    <Dialog title={`Rasa ${l.name}`} onClose={onClose}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); send(false); }}>
        <div className="grid grid-cols-2 gap-2">
          {CHIPS.map((c) => {
            const on = pick.includes(c);
            return <button key={c} type="button" aria-pressed={on} onClick={() => setPick(on ? pick.filter((x) => x !== c) : [...pick, c])} className={`min-h-14 rounded-xl border-2 px-3 text-left font-semibold ${on ? "border-leaf bg-leaf-soft" : "border-mocha/30 bg-surface/70"}`}>{c}</button>;
          })}
        </div>
        <Field label="Catatan"><input className="input" maxLength={120} value={note} onChange={(e) => setNote(e.target.value)} /></Field>
        {error && <Notice>{error}</Notice>}
        <button className="btn btn-main w-full" disabled={busy || !text}>Simpan catatan rasa</button>
        <button type="button" className="btn btn-quiet w-full" disabled={busy} onClick={() => send(true)}>Rasanya sudah pas</button>
      </form>
    </Dialog>
  );
}

function HistoryDialog({ l, onClose }: { l: CoffeeLine; onClose: () => void }) {
  const { data, error, reload } = useLoad(() => api.calibrationHistory(l.id));
  return (
    <Dialog title={`Riwayat ${l.name}`} onClose={onClose}>
      {!data ? <LoadState error={error} retry={reload} /> : (
        <ul className="space-y-3">
          {data.rows.map((e) => (
            <li key={e.id} className="card space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-bold">{e.when.split(" ")[0]}, {tanggal(e.bizDate)}</h3><Tag tone={STATUS_TONE[e.status]}>{e.statusLabel}</Tag></div>
              <Entry e={e} />
            </li>
          ))}
        </ul>
      )}
    </Dialog>
  );
}
