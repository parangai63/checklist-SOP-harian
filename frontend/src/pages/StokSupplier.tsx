// Satu supplier: stok sekarang, catat restok/return/hitung sisa, riwayat, terjual, dan tagihan.

import { useState } from "react";
import { useParams } from "react-router-dom";
import { api, type SupplyPage } from "../api";
import { rupiah } from "../components/CashForm";
import { ExcelButton } from "../components/ExcelButton";
import { Choice, Field, LoadState, Notice, PageHead, Tag, Toggle, tanggal, useAction, useLoad } from "../components/ui";
import { DeleteButton, SUPPLY_LEVEL, Stepper } from "./Stok";

const addDays = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
const TYPES = [{ id: "in", label: "Restok masuk" }, { id: "return", label: "Return ke supplier" }, { id: "count", label: "Hitung sisa" }];

export default function StokSupplierPage() {
  const { id = "" } = useParams();
  const [range, setRange] = useState<{ from?: string; to?: string }>({});
  const { data, error, reload } = useLoad(() => api.supply(id, range), { key: id });
  const [formKey, setFormKey] = useState(0);
  const pick = (r: typeof range) => {
    setRange(r);
    setTimeout(() => void reload(), 0); // setelah range baru terpasang
  };
  if (!data) return <><PageHead title="Stok supplier" back="/stok" /><LoadState error={error} retry={reload} /></>;
  const s = data.supplier;
  return (
    <div className="space-y-6">
      <PageHead title={s.label} back="/stok" />
      {error && <Notice>{error}</Notice>}
      <section className="card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2"><p className="font-semibold text-muted">{s.name}</p><Tag tone={SUPPLY_LEVEL[s.level].tone}>{SUPPLY_LEVEL[s.level].label}</Tag></div>
        {s.total === null ? <p>Belum pernah dihitung. Catat "Hitung sisa" dulu supaya stoknya bisa dihitung.</p> : (
          <>
            <p className="text-3xl font-bold">{s.total} {s.unit}</p>
            {s.items.length > 1 && (
              <ul className="grid gap-x-6 sm:grid-cols-2">
                {s.items.map((i) => <li key={i.id} className="flex justify-between gap-3 border-b border-line py-2"><span>{i.name}</span><span className={`font-bold ${i.now === 0 ? "text-brick" : ""}`}>{i.now}</span></li>)}
              </ul>
            )}
            <p className="text-sm text-muted">Dihitung {s.counted!.by}, {tanggal(s.counted!.bizDate)} {s.counted!.at}{s.counted!.fromCash && " (tutup kasir)"}, lalu disesuaikan dengan restok dan return sesudahnya.</p>
          </>
        )}
        <p className="text-sm">{s.lastIn ? `Restok terakhir ${tanggal(s.lastIn)}.` : "Belum ada restok yang dicatat."}{s.nextIn && <span className={s.due ? "font-semibold text-gold" : ""}> Perkiraan berikutnya {tanggal(s.nextIn)}.</span>}</p>
      </section>
      <EntryForm key={formKey} data={data} id={id} onDone={async () => { await reload(); setFormKey((k) => k + 1); }} />
      <Report data={data} onPick={pick} />
      <section className="space-y-3">
        <h2 className="text-xl">Riwayat</h2>
        {!data.entries.length ? <p className="card text-muted">Belum ada catatan.</p> : (
          <ul className="divide-y divide-line overflow-hidden glass rounded-2xl">
            {data.entries.map((e) => (
              <li key={e.id} className="flex items-center justify-between gap-3 px-5 py-3">
                <span className="min-w-0">
                  <span className="block font-semibold">{e.label}: {e.total} {s.unit}</span>
                  {s.items.length > 1 && e.items.length > 0 && <span className="block text-[15px]">{e.items.map((i) => `${i.name} ${i.n}`).join(", ")}</span>}
                  <span className="block text-sm text-muted">{tanggal(e.bizDate)} {e.at}, {e.by}{e.fromCash && " (tutup kasir)"}{e.batch && `. Batch ${e.batch}`}{e.note && `. ${e.note}`}</span>
                </span>
                {e.canDelete && <DeleteButton label={`Hapus ${e.label}`} action={async () => { await api.cancelSupplyEntry(e.id); await reload(); }} />}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function EntryForm({ data, id, onDone }: { data: SupplyPage; id: string; onDone: () => Promise<void> }) {
  const s = data.supplier;
  const items = s.items.filter((i) => i.active);
  const [type, setType] = useState("in");
  const [q, setQ] = useState<Record<string, number | undefined>>({});
  const [f, setF] = useState({ batch: "", note: "", late: false, date: data.today, time: "" });
  const { busy, error, run } = useAction();
  const total = items.reduce((n, i) => n + (q[i.id] ?? 0), 0);
  const left = items.filter((i) => q[i.id] === undefined).length;
  return (
    <section className="space-y-3">
      <h2 className="text-xl">Catat</h2>
      <form
        className="card space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          void run(async () => {
            await api.addSupplyEntry(id, { type, quantities: q as Record<string, number>, batch: f.batch, note: f.note, ...(f.late ? { date: f.date, time: f.time } : {}) });
            await onDone();
          });
        }}
      >
        <Choice label="Kejadian" value={type} onChange={(t) => { setType(t); setQ({}); }} options={TYPES} />
        {type === "count" && <p className="text-sm text-muted">Hitung semua yang ada sekarang. Isi 0 kalau habis.</p>}
        <div className="divide-y divide-line">
          {items.map((i) => (
            <div key={i.id} className="flex items-center justify-between gap-3 py-2.5"><span className="font-semibold">{i.name}</span><Stepper label={i.name} max={9999} value={q[i.id]} onChange={(n) => setQ({ ...q, [i.id]: n })} /></div>
          ))}
        </div>
        {type === "in" && items.length === 1 && s.perDelivery > 0 && <button type="button" className="btn btn-quiet" onClick={() => setQ({ [items[0].id]: s.perDelivery })}>Isi {s.perDelivery} {s.unit}, jumlah biasa per kirim</button>}
        {type === "in" && <Field label="Batch atau tanggal kirim"><input className="input" maxLength={40} placeholder="Boleh kosong" value={f.batch} onChange={(e) => setF({ ...f, batch: e.target.value })} /></Field>}
        <Field label="Catatan"><input className="input" maxLength={200} placeholder="Boleh kosong" value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} /></Field>
        {data.reviewer && <Toggle label="Catatan susulan" hint="Untuk kejadian yang terlewat dicatat." checked={f.late} onChange={(late) => setF({ ...f, late })} />}
        {f.late && (
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Tanggal"><input className="input" type="date" required max={data.today} value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></Field>
            <Field label="Jam"><input className="input" type="time" required value={f.time} onChange={(e) => setF({ ...f, time: e.target.value })} /></Field>
          </div>
        )}
        {error && <Notice>{error}</Notice>}
        <p className="font-semibold">Total {total} {s.unit}{type === "count" && left > 0 && `, ${left} jenis belum diisi`}</p>
        <button className="btn btn-main w-full" disabled={busy || (type === "count" ? left > 0 : !total)}>Simpan</button>
      </form>
    </section>
  );
}

function Report({ data, onPick }: { data: SupplyPage; onPick: (r: { from: string; to: string }) => void }) {
  const r = data.report;
  const { today } = data;
  const presets = [{ label: "7 hari", from: addDays(today, -6) }, { label: "30 hari", from: addDays(today, -29) }, { label: "Bulan ini", from: `${today.slice(0, 8)}01` }];
  return (
    <section className="space-y-3">
      <h2 className="text-xl">Terjual{r.bill && " dan tagihan"}</h2>
      <div className="card space-y-4">
        <div className="flex flex-wrap gap-2">{presets.map((p) => <button key={p.label} className={`btn ${r.from === p.from && r.to === today ? "btn-on" : "btn-quiet"}`} onClick={() => onPick({ from: p.from, to: today })}>{p.label}</button>)}</div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Dari"><input className="input" type="date" max={r.to} value={r.from} onChange={(e) => e.target.value && onPick({ from: e.target.value, to: r.to })} /></Field>
          <Field label="Sampai"><input className="input" type="date" min={r.from} max={today} value={r.to} onChange={(e) => e.target.value && onPick({ from: r.from, to: e.target.value })} /></Field>
        </div>
        {!r.pairs ? <p className="text-muted">Belum ada dua hitungan sisa berurutan di rentang ini, jadi yang terjual belum bisa dihitung.</p> : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[15px]">
              <thead className="text-sm text-muted"><tr>{["Jenis", "Masuk", "Return", "Terjual"].map((h, i) => <th key={h} scope="col" className={`py-2 font-semibold ${i ? "pl-3 text-right" : ""}`}>{h}</th>)}</tr></thead>
              <tbody className="divide-y divide-line border-y border-line">
                {r.lines.map((l) => <tr key={l.item}><th scope="row" className="py-2 font-semibold">{l.name}</th><td className="pl-3 text-right">{l.in}</td><td className="pl-3 text-right">{l.returned}</td><td className="pl-3 text-right font-bold">{l.sold}</td></tr>)}
              </tbody>
            </table>
          </div>
        )}
        {r.mismatches.length > 0 && (
          <Notice tone="wait">Hitungan tidak cocok: {r.mismatches.slice(0, 4).map((m) => `${m.name} lebih ${m.extra} (${tanggal(m.bizDate)})`).join(", ")}{r.mismatches.length > 4 && ", dan lainnya"}. Mungkin ada restok yang belum dicatat.</Notice>
        )}
        {r.bill && r.pairs > 0 && <p className="text-lg font-bold">Tagihan supplier: {rupiah(r.bill.total)}</p>}
        {r.bill && r.bill.unpriced.length > 0 && <Notice tone="wait">Belum lengkap, harga belum diisi untuk {r.bill.unpriced.join(", ")}.</Notice>}
        <ExcelButton name={`supplier-${data.supplier.label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${r.from}-${r.to}`} load={() => api.supplyExcel(data.supplier.id, { from: r.from, to: r.to })} />
      </div>
    </section>
  );
}
