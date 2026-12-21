import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api, type HandoverPage, type ShiftSummary } from "../api";
import { diffText, rupiah } from "../components/CashForm";
import { needText } from "./Stok";
import { Field, LoadState, Notice, PageHead, tanggal, useAction, useLoad } from "../components/ui";

const BAR_ONLY = ["grinder", "mesin", "beans", "kualitas", "penyesuaian"];

export default function SerahTerimaPage() {
  const { shift = "" } = useParams();
  const navigate = useNavigate();
  const { data, error, reload } = useLoad(() => api.handover(shift), { key: shift });
  const { busy, error: actionError, run } = useAction();
  if (!data) return <><PageHead title="Serah terima" back="/" /><LoadState error={error} retry={reload} /></>;
  const { from } = data;
  const notes = from?.notes.filter((n) => n.value) ?? [];
  return (
    <div className="space-y-6">
      <PageHead title="Serah terima" back="/" />
      <section className="space-y-3">
        <h2 className="text-xl">{from ? `Dari shift ${from.label.toLowerCase()}, ${tanggal(from.bizDate)}` : "Dari shift sebelumnya"}</h2>
        {!from ? (
          <p className="card text-muted">Belum ada shift sebelumnya yang tercatat.</p>
        ) : (
          <>
            {notes.length > 0 ? (
              <div className="card space-y-4">
                {notes.map((n) => (
                  <div key={n.id}>
                    <h3 className={`font-bold ${n.head ? "text-gold" : ""}`}>{n.label}</h3>
                    <p className="whitespace-pre-wrap break-words text-lg leading-snug">{n.value}</p>
                  </div>
                ))}
                <p className="text-sm text-muted">Terakhir disimpan {from.byName}, {from.at}</p>
              </div>
            ) : (
              <p className="card text-muted">Shift ini tidak meninggalkan catatan.</p>
            )}
            <Summary s={from.summary} />
          </>
        )}
        {actionError && <Notice>{actionError}</Notice>}
        {data.needRead && (
          <button className="btn btn-main h-14 w-full text-lg" disabled={busy} onClick={() => void run(async () => { await api.readHandover(shift); navigate("/"); })}>
            Sudah saya baca
          </button>
        )}
      </section>
      {!data.needRead && <OwnNotes key={data.own.version} data={data} reload={reload} />}
    </div>
  );
}

function Summary({ s }: { s: ShiftSummary }) {
  const clean = !s.unfinished.length && !s.returned.length && !s.skipped.length;
  return (
    <div className="card space-y-4">
      <h3 className="text-lg font-bold">{s.done} dari {s.total} tugas selesai</h3>
      {clean && <p className="text-leaf">Semua area sudah dikirim.</p>}
      {s.cash && (
        <p>
          <span className="font-semibold">Kas: <span className={s.cash.diff ? "text-brick" : ""}>{diffText(s.cash.diff)}</span></span>
          {s.cash.note && `. ${s.cash.note}`}{s.cash.change === "tukar" && " Pecahan perlu ditukar."}
        </p>
      )}
      {s.coffee.recipes.length > 0 && <List title="Resep kopi yang berlaku" items={s.coffee.recipes.map((x) => [x.title, x.detail])} />}
      {s.coffee.missing.length > 0 && <p><span className="font-semibold">Tidak dikalibrasi pagi:</span> {s.coffee.missing.join(", ")}.</p>}
      {s.coffee.waiting.length > 0 && <p><span className="font-semibold">Belum dicicip rekan:</span> {s.coffee.waiting.join(", ")}.</p>}
      {!s.stock ? <p className="text-muted">Sisa stok prepare belum diisi.</p>
        : s.stock.needs.length > 0 ? <List title="Stok perlu dibuat atau disiapkan" items={s.stock.needs.map((n) => [n.name, needText(n)])} />
        : <p>Stok prepare cukup.</p>}
      {s.stock?.note && <p>Catatan stok: {s.stock.note}</p>}
      {s.rounds.findings.length > 0 && <List title="Temuan keliling belum dibenahi" items={s.rounds.findings.map((x) => [x.title, x.detail])} />}
      {s.rounds.missed.length > 0 && <p><span className="font-semibold">Keliling tidak terisi:</span> {s.rounds.missed.join(", ")}.</p>}
      {s.rounds.refilled.length > 0 && <List title="Sudah diisi ulang" items={s.rounds.refilled.map((x) => [x.title, x.detail])} />}
      {s.rounds.unchecked.length > 0 && <p><span className="font-semibold">Refill belum dicek:</span> {s.rounds.unchecked.join(", ")}.</p>}
      {s.reports.problems.length > 0 && <List title="Kendala belum selesai" items={s.reports.problems.map((x) => [x.title, x.detail])} />}
      {s.reports.items.length > 0 && <List title="Dicatat di shift ini" items={s.reports.items.map((x) => [x.title, x.detail])} />}
      {s.reports.balance !== null && <p>Saldo dompet belanja sekarang {rupiah(s.reports.balance)}.</p>}
      {s.returned.length > 0 && <List title="Dikembalikan, belum diperbaiki" items={s.returned.map((r) => [r.title, r.note ?? ""])} />}
      {s.unfinished.length > 0 && <List title="Belum dikirim" items={s.unfinished.map((u) => [u.title, u.left ? `${u.left} dari ${u.total} tugas belum` : "tinggal dikirim"])} />}
      {s.skipped.length > 0 && <List title="Tidak dikerjakan" items={s.skipped.map((x) => [x.title, `${x.reason} (${x.area})`])} />}
    </div>
  );
}

const List = ({ title, items }: { title: string; items: [string, string][] }) => (
  <div>
    <h4 className="font-bold">{title}</h4>
    <ul className="mt-1 space-y-1.5">
      {items.map(([a, b], i) => <li key={i}>{a}<span className="block text-sm text-muted">{b}</span></li>)}
    </ul>
  </div>
);

function OwnNotes({ data, reload }: { data: HandoverPage; reload: () => Promise<void> }) {
  const [v, setV] = useState(() => Object.fromEntries(data.own.notes.map((n) => [n.id, n.value])));
  const [saved, setSaved] = useState(false);
  const { busy, error, run } = useAction();
  const field = (n: HandoverPage["own"]["notes"][number]) => {
    const closed = n.head && !data.isHead;
    return (
      <Field key={n.id} label={n.label} hint={closed ? "Diisi head yang bertugas." : undefined}>
        <textarea className="input py-3 disabled:opacity-60" rows={2} maxLength={600} disabled={closed} value={v[n.id]} onChange={(e) => { setSaved(false); setV({ ...v, [n.id]: e.target.value }); }} />
      </Field>
    );
  };
  return (
    <section className="space-y-3">
      <h2 className="text-xl">Untuk shift berikutnya</h2>
      <p className="text-muted">Tugas yang belum selesai, area yang dikembalikan, selisih kas, resep kopi, stok prepare, keliling, refill, dan laporan ikut otomatis. Di sini cukup catatan tambahan dari shift {data.shiftLabel.toLowerCase()}.</p>
      <form
        className="card space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          void run(async () => {
            await api.saveHandover(data.shift, v, data.own.version);
            setSaved(true);
            await reload();
          });
        }}
      >
        {data.own.notes.filter((n) => !BAR_ONLY.includes(n.id)).map(field)}
        <details open={data.own.notes.some((n) => BAR_ONLY.includes(n.id) && n.value)}>
          <summary className="flex min-h-12 cursor-pointer items-center font-semibold">Catatan bar: grinder, mesin, beans</summary>
          <div className="space-y-4 pt-2">{data.own.notes.filter((n) => BAR_ONLY.includes(n.id)).map(field)}</div>
        </details>
        {error && <Notice>{error}</Notice>}
        {saved && <Notice tone="ok">Catatan tersimpan.</Notice>}
        {!saved && data.own.byName && <p className="text-sm text-muted">Terakhir disimpan {data.own.byName}, {data.own.at}</p>}
        <button className="btn btn-main w-full" disabled={busy}>Simpan catatan</button>
      </form>
    </section>
  );
}
