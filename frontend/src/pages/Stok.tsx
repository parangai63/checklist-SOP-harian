// Prepare dan stok: yang perlu dibuat, isi sisa saat closing, catat prepare, dan ringkasan supplier.

import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronRight, Minus, Plus, Printer } from "lucide-react";
import { api, type StockCountView, type StockNeed, type StockPage, type SupplyStatus } from "../api";
import { useMe } from "../context/Auth";
import { enqueue, isOffline, useOffline, type StockJob } from "../offline";
import { LabelDialog } from "../components/LabelDialog";
import { Choice, Field, LoadState, Notice, PageHead, Tag, tanggal, useAction, useLoad } from "../components/ui";

export const needText = (n: StockNeed) => (n.have === 0 ? (n.short ? `habis, kurang ${n.short} ${n.unit}` : "habis") : `kurang ${n.short} ${n.unit}`);
export const SUPPLY_LEVEL = {
  ok: { label: "Aman", tone: "ok" }, low: { label: "Menipis", tone: "wait" }, empty: { label: "Habis", tone: "bad" }, unknown: { label: "Belum dihitung", tone: "plain" },
} as const;

export function Stepper({ label, value, onChange, max = 999 }: { label: string; value: number | undefined; onChange: (v: number | undefined) => void; max?: number }) {
  const step = (d: number) => onChange(Math.min(max, Math.max(0, (value ?? 0) + d)));
  return (
    <span className="flex shrink-0 items-center gap-1">
      <button type="button" className="btn btn-quiet px-3" aria-label={`Kurangi ${label}`} onClick={() => step(-1)}><Minus size={20} aria-hidden /></button>
      <input
        className="input w-16 px-1 text-center font-semibold"
        inputMode="numeric"
        aria-label={label}
        value={value ?? ""}
        onChange={(e) => {
          const d = e.target.value.replace(/\D/g, "").slice(0, 4);
          onChange(d ? Math.min(max, Number(d)) : undefined);
        }}
      />
      <button type="button" className="btn btn-quiet px-3" aria-label={`Tambah ${label}`} onClick={() => step(1)}><Plus size={20} aria-hidden /></button>
    </span>
  );
}

export default function StokPage() {
  const { data, error, reload } = useLoad(api.stock);
  const supplies = useLoad(api.supplies);
  const [stage, setStage] = useState("");
  const waiting = useOffline().jobs.some((j) => j.type === "stock");
  useEffect(() => {
    if (!waiting) void reload();
  }, [waiting, reload]);
  if (!data) return <><PageHead title="Prepare dan stok" back="/" /><LoadState error={error} retry={reload} /></>;
  const st = data.stages.find((s) => s.stage === (stage || data.currentStage))!;
  return (
    <div className="space-y-6">
      <PageHead title="Prepare dan stok" back="/" />
      {error && <Notice>{error}</Notice>}
      <Needs data={data} />
      {data.targets.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-xl">Target hari ini, sebelum 10.00</h2>
          <ul className="card grid gap-2 sm:grid-cols-2">
            {data.targets.map((t) => (
              <li key={t.id} className="flex items-center justify-between gap-3">
                {t.name} <Tag tone={t.onTime ? "ok" : t.done ? "wait" : "plain"}>{t.onTime ? "Selesai" : t.done ? "Selesai terlambat" : "Belum"}</Tag>
              </li>
            ))}
          </ul>
        </section>
      )}
      <PrepForm data={data} reload={reload} />
      <section className="space-y-3">
        <h2 className="text-xl">Isi sisa stok</h2>
        <Choice label="Saat" value={st.stage} onChange={setStage} options={data.stages.map((s) => ({ id: s.stage, label: s.label, hint: s.count ? `diisi ${s.count.at}` : "belum diisi" }))} />
        <CountForm key={`${st.stage}-${st.count?.version ?? 0}`} data={data} stage={st} reload={reload} />
      </section>
      <section className="space-y-3">
        <h2 className="text-xl">Barang supplier</h2>
        {!supplies.data ? <LoadState error={supplies.error} retry={supplies.reload} /> : (
          <ul className="grid gap-3 sm:grid-cols-2">{supplies.data.map((s) => <SupplyCard key={s.id} s={s} />)}</ul>
        )}
      </section>
      {data.recent.length > 0 && (
        <details className="card">
          <summary className="flex min-h-12 cursor-pointer items-center font-semibold">Hitungan sebelumnya</summary>
          <div className="divide-y divide-line">{data.recent.map((c) => <Past key={`${c.bizDate}${c.stage}`} c={c} data={data} />)}</div>
        </details>
      )}
    </div>
  );
}

function Needs({ data }: { data: StockPage }) {
  const group = (kind: string, title: string) => {
    const l = data.needs.filter((n) => n.kind === kind);
    return l.length > 0 && (
      <div>
        <h3 className="mb-1 font-bold">{title}</h3>
        <ul className="divide-y divide-line">
          {l.map((n) => (
            <li key={n.id} className="flex items-center justify-between gap-3 py-2.5">
              <span><span className="block font-semibold">{n.name}</span><span className="block text-sm text-muted">ada {n.have}{n.minimum > 0 && `, minimum ${n.minimum}`} {n.unit}</span>{data.recipes[n.id] && <Link className="inline-flex min-h-12 items-center text-[15px] font-semibold text-leaf underline underline-offset-4" to={`/dokumen/pp?id=${encodeURIComponent(data.recipes[n.id])}`}>Lihat resep</Link>}</span>
              <Tag tone={n.have === 0 ? "bad" : "wait"}>{needText(n)}</Tag>
            </li>
          ))}
        </ul>
      </div>
    );
  };
  return (
    <section className="space-y-3">
      <h2 className="text-xl">Perlu dibuat</h2>
      <div className="card space-y-4">
        {!data.from ? <p className="text-muted">Stok belum pernah dihitung. Isi sisa stok di bawah saat closing.</p> : (
          <>
            {!data.needs.length && <p className="font-semibold text-leaf">Semua bahan cukup.</p>}
            {group("prepare", "Dibuat sendiri")}
            {group("extra", "Bahan tambahan, perlu disiapkan")}
            <p className="text-sm text-muted">Dari hitungan {data.from.label.toLowerCase()} {tanggal(data.from.bizDate)}, ditambah prepare yang dicatat sesudahnya.</p>
          </>
        )}
      </div>
    </section>
  );
}

function PrepForm({ data, reload }: { data: StockPage; reload: () => Promise<void> }) {
  const empty = { itemId: "", qty: 1 as number | undefined, producedOn: data.bizDate, expiresOn: "", batch: "", note: "" };
  const [f, setF] = useState(empty);
  const { busy, error, run } = useAction();
  const [label, setLabel] = useState<StockPage["logs"][number]>();
  const items = data.items.filter((i) => i.kind === "prepare");
  const item = items.find((i) => i.id === f.itemId);
  return (
    <section className="space-y-3">
      <h2 className="text-xl">Catat prepare</h2>
      {!data.onDuty ? <p className="card text-muted">Absen masuk dulu untuk mencatat prepare.</p> : (
        <form className="card space-y-4" onSubmit={(e) => { e.preventDefault(); void run(async () => { await api.addPrep({ ...f, qty: f.qty ?? 0 }); setF(empty); await reload(); }); }}>
          <Field label="Bahan">
            <select className="input" required value={f.itemId} onChange={(e) => setF({ ...f, itemId: e.target.value })}>
              <option value="">Pilih bahan</option>
              {items.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
            </select>
          </Field>
          <div className="flex items-center justify-between gap-3"><span className="font-semibold">Jumlah{item && ` (${item.unit})`}</span><Stepper label="Jumlah" value={f.qty} onChange={(qty) => setF({ ...f, qty })} /></div>
          <details>
            <summary className="flex min-h-12 cursor-pointer items-center font-semibold">Tanggal, batch, dan catatan</summary>
            <div className="space-y-4 pt-2">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Tanggal produksi"><input className="input" type="date" required max={data.bizDate} value={f.producedOn} onChange={(e) => setF({ ...f, producedOn: e.target.value })} /></Field>
                <Field label="Kedaluwarsa" hint={item?.shelfDays ? `Kosong: otomatis ${item.shelfDays} hari setelah produksi.` : "Boleh kosong."}>
                  <input className="input" type="date" min={f.producedOn} value={f.expiresOn} onChange={(e) => setF({ ...f, expiresOn: e.target.value })} />
                </Field>
              </div>
              <Field label="Kode batch"><input className="input" maxLength={30} value={f.batch} onChange={(e) => setF({ ...f, batch: e.target.value })} /></Field>
              <Field label="Catatan"><input className="input" maxLength={200} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} /></Field>
            </div>
          </details>
          {error && <Notice>{error}</Notice>}
          <button className="btn btn-main w-full" disabled={busy || !f.itemId || !f.qty}>Catat</button>
        </form>
      )}
      {data.logs.length > 0 && (
        <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
          {data.logs.map((l) => (
            <li key={l.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
              <span className="min-w-40 flex-1">
                <span className="block font-semibold">{l.name}, {l.qty} {l.unit}</span>
                <span className="block text-sm text-muted">{l.by}, {l.at}{l.expiresOn && `. Kedaluwarsa ${tanggal(l.expiresOn)}`}{l.batch && `. Batch ${l.batch}`}{l.note && `. ${l.note}`}</span>
              </span>
              <button type="button" className="btn btn-quiet px-4" aria-label={`Cetak label ${l.name}`} onClick={() => setLabel(l)}><Printer size={20} aria-hidden /> Label</button>
              {(l.mine || data.reviewer) && <DeleteButton label={`Hapus ${l.name}`} action={async () => { await api.cancelPrep(l.id); await reload(); }} />}
            </li>
          ))}
        </ul>
      )}
      {label && <LabelDialog job={{ sku: data.items.find((i) => i.id === label.itemId)?.sku ?? "", item: label.name, batch: `${label.qty} ${label.unit}`, producedOn: label.producedOn, expiresOn: label.expiresOn, by: label.by, code: label.batch }} onClose={() => setLabel(undefined)} />}
    </section>
  );
}

/** Ketukan pertama meminta kepastian, ketukan kedua menghapus. */
export function DeleteButton({ label, action }: { label: string; action: () => Promise<void> }) {
  const [sure, setSure] = useState(false);
  const { busy, error, run } = useAction();
  return (
    <span className="shrink-0 text-right">
      <button type="button" className={`btn px-4 ${sure ? "btn-danger" : "btn-quiet"}`} aria-label={sure ? `Yakin ${label.toLowerCase()}` : label} disabled={busy} onBlur={() => setSure(false)} onClick={() => (sure ? void run(action) : setSure(true))}>
        {sure ? "Yakin hapus" : "Hapus"}
      </button>
      {error && <span role="alert" className="mt-1 block max-w-48 text-sm text-brick">{error}</span>}
    </span>
  );
}

function CountForm({ data, stage, reload }: { data: StockPage; stage: StockPage["stages"][number]; reload: () => Promise<void> }) {
  const c = stage.count;
  const me = useMe();
  const { jobs } = useOffline();
  const job = jobs.find((j): j is StockJob => j.type === "stock" && j.staffId === me.id && j.body.stage === stage.stage);
  const [v, setV] = useState<Record<string, number | undefined>>(() => ({ ...(job?.body.values ?? c?.values) }));
  const [note, setNote] = useState(job?.body.note ?? c?.note ?? "");
  const { busy, error, run } = useAction();
  if (!stage.canFill) return c ? <div className="card"><Past c={c} data={data} /></div> : <p className="card text-muted">Diisi staf yang bertugas saat {stage.label.toLowerCase()}.</p>;
  const left = data.items.filter((i) => v[i.id] === undefined).length;
  const save = async () => {
    const body = { stage: stage.stage, values: v as Record<string, number>, note, version: c?.version ?? 0 };
    try {
      await api.saveStock(body);
      await reload();
    } catch (e) {
      if (!isOffline(e)) throw e;
      const counts = data.items.map((i) => `${i.name} ${v[i.id]}`).join(", ");
      enqueue({ type: "stock", key: `stok-${data.bizDate}-${stage.stage}`, staffId: me.id, label: `Sisa stok ${stage.label.toLowerCase()} (${counts})`, body });
    }
  };
  const rows = (kind: string) => data.items.filter((i) => i.kind === kind).map((i) => {
    const n = v[i.id];
    const low = n !== undefined && (n === 0 || n < i.minimum);
    return (
      <div key={i.id} className="flex items-center justify-between gap-3 py-2.5">
        <span className="min-w-0"><span className="block font-semibold">{i.name}</span><span className={`block text-sm ${low ? "font-semibold text-brick" : "text-muted"}`}>{i.minimum ? `minimum ${i.minimum} ${i.unit}` : i.unit}</span></span>
        <Stepper label={i.name} value={n} onChange={(x) => setV({ ...v, [i.id]: x })} />
      </div>
    );
  });
  const extra = rows("extra");
  return (
    <form className="card space-y-4" onSubmit={(e) => { e.preventDefault(); void run(save); }}>
      <p className="text-sm text-muted">Hitung yang ada di kulkas prepare saja. Isi 0 kalau habis.{c && ` Terakhir disimpan ${c.byName}, ${c.at}.`}</p>
      <div className="divide-y divide-line">{rows("prepare")}</div>
      {extra.length > 0 && <div><h3 className="font-bold">Bahan tambahan</h3><div className="divide-y divide-line">{extra}</div></div>}
      <Field label="Catatan"><input className="input" maxLength={300} placeholder="Boleh kosong" value={note} onChange={(e) => setNote(e.target.value)} /></Field>
      {error && <Notice>{error}</Notice>}
      {job && <Notice tone="wait">Tersimpan di perangkat ini, menunggu sinyal.</Notice>}
      {left > 0 && <p className="font-medium">{left} bahan belum diisi.</p>}
      <button className="btn btn-main w-full" disabled={busy || left > 0}>{c ? "Simpan perubahan" : "Simpan stok"}</button>
    </form>
  );
}

function Past({ c, data }: { c: StockCountView; data: StockPage }) {
  return (
    <div className="space-y-1 py-3">
      <p className="font-bold">{c.label}, {tanggal(c.bizDate)}</p>
      <p>{data.items.filter((i) => c.values[i.id] !== undefined).map((i) => `${i.name} ${c.values[i.id]}`).join(", ")}</p>
      <p className="text-sm text-muted">{c.byName}, {c.at}{c.note && `. ${c.note}`}</p>
    </div>
  );
}

export function SupplyCard({ s }: { s: SupplyStatus }) {
  const l = SUPPLY_LEVEL[s.level];
  return (
    <li>
      <Link to={`/stok/${s.id}`} className="flex h-full items-center justify-between gap-3 rounded-2xl border border-line bg-surface p-4 active:bg-line">
        <span className="space-y-1">
          <span className="block text-lg font-bold leading-tight">{s.label}</span>
          <span className="block text-sm text-muted">{s.name}{s.total !== null && `, sisa ${s.total} ${s.unit}`}</span>
          <span className="flex flex-wrap gap-2"><Tag tone={l.tone}>{l.label}</Tag>{s.due && <Tag tone="wait">Waktunya cek pesanan</Tag>}</span>
        </span>
        <ChevronRight className="shrink-0 text-muted" aria-hidden />
      </Link>
    </li>
  );
}
