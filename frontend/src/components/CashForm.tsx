// Isian buka dan tutup kasir. Angka dihitung ulang di server; hitungan di sini hanya untuk tampilan.

import { useState, type ReactNode } from "react";
import { Plus, X } from "lucide-react";
import { api, type Cash, type CashInput, type CashSetup, type Run } from "../api";
import { Choice, Field, Notice, useAction } from "./ui";

export const rupiah = (n: number | null | undefined) => (n === null || n === undefined ? "-" : `${n < 0 ? "-" : ""}Rp${Math.abs(n).toLocaleString("id-ID")}`);
export const diffText = (d: number | null) => (d === null ? "Belum bisa dihitung" : d === 0 ? "Pas" : `${d < 0 ? "Kurang" : "Lebih"} ${rupiah(Math.abs(d))}`);

type Money = "counted" | "tunai" | "edc" | "qris" | "compliment" | "tagihan";
const total = (l: { amount: number | null }[]) => l.reduce((n, p) => n + (p.amount ?? 0), 0);

function MoneyInput({ label, hint, value, onChange }: { label: string; hint?: string; value: number | null; onChange: (v: number | null) => void }) {
  return (
    <Field label={label} hint={hint}>
      <input
        className="input"
        inputMode="numeric"
        autoComplete="off"
        placeholder="0"
        value={value === null ? "" : value.toLocaleString("id-ID")}
        onChange={(e) => {
          const d = e.target.value.replace(/\D/g, "").slice(0, 9);
          onChange(d ? Number(d) : null);
        }}
      />
    </Field>
  );
}

const Line = ({ label, children, strong }: { label: string; children: ReactNode; strong?: boolean }) => (
  <div className={`flex justify-between gap-4 py-2 ${strong ? "text-lg font-bold" : ""}`}><dt>{label}</dt><dd className="text-right">{children}</dd></div>
);

export function CashForm({ run, setup, onSaved, onDirty }: { run: Run; setup: CashSetup; onSaved: () => Promise<void>; onDirty: (d: boolean) => void }) {
  const closing = run.stage === "tk";
  const c = run.cash;
  const [f, setF] = useState(() => ({
    counted: c?.counted ?? null, tunai: c?.tunai ?? null, edc: c?.edc ?? null, qris: c?.qris ?? null, compliment: c?.compliment ?? null, tagihan: c?.tagihan ?? null,
    purchases: (c?.purchases ?? []) as { name: string; amount: number | null }[], supplies: c?.supplies ?? {}, change: c?.change ?? "", battery: c?.battery ?? "", note: c?.note ?? "",
  }));
  const [dirty, setDirty] = useState(false);
  const { busy, error, run: act } = useAction();
  const set = (p: Partial<typeof f>) => {
    setF({ ...f, ...p });
    setDirty(true);
    onDirty(true);
  };
  const money = (k: Money, label: string, hint?: string) => <MoneyInput label={label} hint={hint} value={f[k]} onChange={(v) => set({ [k]: v })} />;
  const deposit = f.counted === null ? null : f.counted - setup.float;
  const diff = !closing ? deposit : deposit === null || f.tunai === null ? null : deposit - (f.tunai - total(f.purchases));

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        const body: CashInput = { ...f, purchases: f.purchases as CashInput["purchases"], version: c?.version ?? 0 };
        void act(async () => {
          await api.saveCash(run.id, body);
          onDirty(false);
          await onSaved();
        });
      }}
    >
      <section className="card space-y-4">
        <h2 className="text-lg">{closing ? "Penjualan dan kas" : "Kas di laci"}</h2>
        {closing && (
          <>
            <p className="text-sm text-muted">Salin totalnya dari laporan tutup shift Runchise.</p>
            <div className="grid gap-4 sm:grid-cols-3">{money("tunai", "Tunai")}{money("edc", "EDC")}{money("qris", "QRIS")}</div>
            <div className="grid gap-4 sm:grid-cols-2">{money("compliment", "Compliment", "Kosongkan kalau tidak ada.")}{money("tagihan", "Tagihan", "Kosongkan kalau tidak ada.")}</div>
          </>
        )}
        {money("counted", "Kas fisik di laci, setelah dihitung", `Termasuk modal ${rupiah(setup.float)}.`)}
      </section>

      {closing && (
        <section className="card space-y-3">
          <h2 className="text-lg">Pembelian dari uang kasir</h2>
          {f.purchases.map((p, i) => {
            const change = (x: Partial<typeof p>) => set({ purchases: f.purchases.map((q, j) => (j === i ? { ...q, ...x } : q)) });
            return (
              <div key={i} className="flex items-end gap-2">
                <div className="grid flex-1 grid-cols-2 gap-2">
                  <Field label="Barang"><input className="input" required maxLength={40} value={p.name} onChange={(e) => change({ name: e.target.value })} /></Field>
                  <MoneyInput label="Nominal" value={p.amount} onChange={(amount) => change({ amount })} />
                </div>
                <button type="button" className="btn btn-quiet px-3" aria-label={`Hapus ${p.name || "baris"}`} onClick={() => set({ purchases: f.purchases.filter((_, j) => j !== i) })}><X size={20} aria-hidden /></button>
              </div>
            );
          })}
          <button type="button" className="btn btn-quiet" onClick={() => set({ purchases: [...f.purchases, { name: "", amount: null }] })}><Plus size={20} aria-hidden /> Tambah pembelian</button>
        </section>
      )}

      <section className="card" aria-live="polite">
        <dl className="divide-y divide-line">
          {closing && <Line label="Settlement (EDC dan QRIS)">{rupiah((f.edc ?? 0) + (f.qris ?? 0))}</Line>}
          {closing && <Line label="Setoran tunai">{rupiah(deposit)}</Line>}
          {closing && <Line label="Seharusnya disetor">{f.tunai === null ? "-" : rupiah(f.tunai - total(f.purchases))}</Line>}
          <Line label="Selisih" strong><span className={diff ? "text-brick" : diff === 0 ? "text-leaf" : ""}>{diffText(diff)}</span></Line>
        </dl>
      </section>

      {setup.supplies.map((s) => (
        <section key={s.id} className="card space-y-3">
          <h2 className="text-lg">Sisa {s.label}</h2>
          <p className="text-sm text-muted">Dalam {s.unit}. Isi 0 kalau habis.</p>
          <div className="space-y-2">
            {s.items.map((i) => (
              <label key={i.id} className="flex items-center justify-between gap-3">
                <span className="font-medium">{i.name}</span>
                <input
                  className="input w-24 shrink-0 text-center"
                  inputMode="numeric"
                  value={f.supplies[i.id] ?? ""}
                  onChange={(e) => {
                    const { [i.id]: _, ...rest } = f.supplies;
                    const d = e.target.value.replace(/\D/g, "").slice(0, 4);
                    set({ supplies: d ? { ...rest, [i.id]: Number(d) } : rest });
                  }}
                />
              </label>
            ))}
          </div>
        </section>
      ))}

      <section className="card space-y-4">
        <Choice label="Pecahan untuk kembalian" value={f.change} onChange={(change) => set({ change })} options={[{ id: "ok", label: "Aman" }, { id: "tukar", label: "Perlu tukar" }]} />
        {!closing && <Choice label="Baterai kasir, EDC, dan HP" value={f.battery} onChange={(battery) => set({ battery })} options={[{ id: "ok", label: "Aman" }, { id: "cas", label: "Perlu dicas" }]} />}
        <Field label={diff ? "Catatan alasan selisih (wajib)" : "Catatan"}>
          <textarea className="input py-3" rows={2} maxLength={300} value={f.note} onChange={(e) => set({ note: e.target.value })} />
        </Field>
        {error && <Notice>{error}</Notice>}
        {c && !dirty && <Notice tone="ok">Isian kasir tersimpan.</Notice>}
        <button className="btn btn-main w-full" disabled={busy}>{busy ? "Menyimpan…" : "Simpan isian kasir"}</button>
      </section>
    </form>
  );
}

/** Ringkasan angka untuk head dan laporan. */
export function CashSummary({ stage, c }: { stage: string; c: Cash }) {
  return (
    <div className="space-y-1 text-[15px]">
      <p className={`text-lg font-bold ${c.diff ? "text-brick" : "text-leaf"}`}>Selisih: {diffText(c.diff)}</p>
      {stage === "tk" ? (
        <p>Tunai {rupiah(c.tunai)}, EDC {rupiah(c.edc)}, QRIS {rupiah(c.qris)}, setoran {rupiah(c.counted === null ? null : c.counted - c.float)}.</p>
      ) : (
        <p>Kas di laci {rupiah(c.counted)}, modal {rupiah(c.float)}.</p>
      )}
      {c.purchases.length > 0 && <p>Pembelian: {c.purchases.map((p) => `${p.name} ${rupiah(p.amount)}`).join(", ")}.</p>}
      {c.change === "tukar" && <p className="font-semibold text-gold">Pecahan kembalian perlu ditukar.</p>}
      {c.note && <p>Catatan: {c.note}</p>}
      {c.reviewedBy && <p className="text-muted">Selisih ditinjau {c.reviewedBy}{c.reviewNote && `: ${c.reviewNote}`}</p>}
    </div>
  );
}

/** Teks laporan untuk grup WhatsApp, mengikuti format app lama. */
export function cashText(r: { bizDate: string; shiftLabel: string; ownerName: string }, c: Cash, supplies: CashSetup["supplies"]) {
  const n = (v: number | null) => (v ? v.toLocaleString("en-US") : "-");
  const [, m, d] = r.bizDate.split("-");
  const deposit = (c.counted ?? 0) - c.float;
  const lines = [
    `Tanggal ${d}/${m}`, `Shift ${r.shiftLabel.toLowerCase()} ( ${r.ownerName} )`, `Modal = ${n(c.float)}`, "",
    `Tunai = ${n(c.tunai)}`, `Edc = ${n(c.edc)}`, `Qris = ${n(c.qris)}`, `Settlement = ${n((c.edc ?? 0) + (c.qris ?? 0))}`, "",
    `Compliment = ${n(c.compliment)}`, `Tagihan = ${n(c.tagihan)}`, "", `Setoran Tunai = ${n(deposit)}`, `Selisih = ${n(c.diff)}`,
  ];
  if (c.purchases.length) lines.push("", "Pembelian operasional:", ...c.purchases.map((p) => `- ${p.name} = ${n(p.amount)}`));
  lines.push("", `Pecahan kembalian = ${c.change === "tukar" ? "perlu tukar" : "aman"}`);
  if (c.note) lines.push(`Catatan = ${c.note}`);
  for (const s of supplies) {
    lines.push("", `Sisa ${s.label} = ${s.items.reduce((t, i) => t + (c.supplies[i.id] ?? 0), 0)} ${s.unit}`);
    if (s.items.length > 1) lines.push(...s.items.map((i) => `- ${i.name.toLowerCase()} ${c.supplies[i.id] ?? 0}`));
  }
  return lines.join("\n");
}

export function CopyReport({ text }: { text: string }) {
  const [state, setState] = useState("");
  return (
    <section className="card space-y-3">
      <h2 className="text-lg">Teks untuk grup WhatsApp</h2>
      <textarea className="input py-3 text-sm" rows={10} readOnly value={text} aria-label="Teks laporan" onFocus={(e) => e.target.select()} />
      <button
        type="button"
        className="btn btn-quiet"
        onClick={() => navigator.clipboard?.writeText(text).then(() => setState("Tersalin."), () => setState("Tidak bisa menyalin otomatis. Tekan lama teksnya lalu pilih Salin.")) ?? setState("Tekan lama teksnya lalu pilih Salin.")}
      >
        Salin teks
      </button>
      {state && <p role="status" className="text-sm text-muted">{state}</p>}
    </section>
  );
}
