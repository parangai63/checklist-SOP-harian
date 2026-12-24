// Laporan harian: belanja dan dompet, barang rusak, kendala, dan waste.

import { useState, type ReactNode } from "react";
import { useSearchParams } from "react-router-dom";
import { ChevronLeft, ChevronRight, CircleAlert, PackageX, ShoppingBasket, Trash2 } from "lucide-react";
import { api, type ReportPage, type ReportRow } from "../api";
import { rupiah } from "../components/CashForm";
import { ExcelButton } from "../components/ExcelButton";
import { PhotoButton, PhotoInput } from "../components/Photo";
import { Choice, Dialog, Field, LoadState, Notice, PageHead, Tag, monthName, shiftMonth, tanggal, thisMonth, useAction, useLoad, type Tone } from "../components/ui";
import { PriceField } from "./AturStok";
import { DeleteButton, Stepper } from "./Stok";

type Form = "bl" | "rs" | "kd" | "ws" | "dp";
const CREATE: { id: Form; icon: typeof CircleAlert; label: string; sub: string }[] = [
  { id: "bl", icon: ShoppingBasket, label: "Belanja", sub: "Pakai uang dompet" },
  { id: "kd", icon: CircleAlert, label: "Kendala", sub: "Misalnya AC bocor" },
  { id: "rs", icon: PackageX, label: "Barang rusak", sub: "Pecah atau hilang" },
  { id: "ws", icon: Trash2, label: "Waste", sub: "Bahan atau menu terbuang" },
];
const STATUS: Record<string, { label: string; tone: Tone }> = {
  waiting: { label: "Menunggu", tone: "wait" }, approved: { label: "Disetujui", tone: "ok" }, rejected: { label: "Ditolak", tone: "bad" },
  open: { label: "Belum selesai", tone: "wait" }, done: { label: "Selesai", tone: "ok" },
};
const FILTER = [["", "Semua"], ["bl", "Belanja"], ["kd", "Kendala"], ["rs", "Barang rusak"], ["ws", "Waste"], ["dp", "Dompet"]];

export default function LaporanPage() {
  const [month, setMonth] = useState(thisMonth);
  const [type, setType] = useState("");
  const [limit, setLimit] = useState(20);
  const [params] = useSearchParams();
  const [form, setForm] = useState<Form | undefined>(() => CREATE.find((c) => c.id === params.get("buat"))?.id); // tautan dari halaman kalibrasi
  const [saved, setSaved] = useState("");
  const { data, error, reload } = useLoad(() => api.reports(month), { key: month });
  const head = <PageHead title="Laporan dan belanja" back="/" />;
  if (!data) return <>{head}<LoadState error={error} retry={reload} /></>;
  const rows = data.list.filter((r) => !type || r.type === type);
  const goMonth = (n: number) => { setMonth(shiftMonth(month, n)); setLimit(20); };
  const w = data.wallet;
  return (
    <div className="space-y-6">
      {head}
      {error && <Notice>{error}</Notice>}
      {saved && <Notice tone="ok">{saved}</Notice>}
      <section className="card space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg">Dompet belanja</h2>{w.filled && w.low && <Tag tone={w.balance < 0 ? "bad" : "wait"}>{w.balance < 0 ? "Kurang" : "Saldo menipis"}</Tag>}</div>
        <p className={`text-3xl font-bold ${w.balance < 0 ? "text-brick" : ""}`}>{w.filled || w.balance ? rupiah(w.balance) : "Belum diisi"}</p>
        <p className="text-sm text-muted">{w.balance < 0 ? "Belanja sudah melebihi isi dompet." : w.filled ? "Setiap belanja langsung memotong saldo ini." : "Head atau admin perlu mencatat isi dompet dulu."}</p>
        {data.reviewer && <button className="btn btn-quiet" onClick={() => setForm("dp")}>Isi atau ambil uang</button>}
      </section>

      <section className="space-y-3">
        <h2 className="text-xl">Buat laporan</h2>
        {!data.canAdd ? <p className="card text-muted">Absen masuk dulu untuk membuat laporan.</p> : (
          <div className="grid grid-cols-2 gap-3">
            {CREATE.map(({ id, icon: Icon, label, sub }) => (
              <button key={id} className="flex min-h-[104px] flex-col items-start gap-2 glass rounded-2xl p-4 text-left active:bg-line" onClick={() => { setSaved(""); setForm(id); }}>
                <Icon className="text-accent" aria-hidden />
                <span><span className="block text-lg font-bold leading-tight">{label}</span><span className="block text-sm text-muted">{sub}</span></span>
              </button>
            ))}
          </div>
        )}
      </section>

      {data.waiting.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-xl">Belanja menunggu persetujuan ({data.waiting.length})</h2>
          {data.waiting.map((r) => <ReportCard key={r.id} r={r} today={data.today} onDone={reload} />)}
        </section>
      )}
      <section className="space-y-3">
        <h2 className="text-xl">Kendala belum selesai{data.problems.length > 0 && ` (${data.problems.length})`}</h2>
        {!data.problems.length && <p className="card text-muted">Tidak ada kendala terbuka.</p>}
        {data.problems.map((r) => <ReportCard key={r.id} r={r} today={data.today} onDone={reload} />)}
      </section>

      <section className="space-y-3">
        <h2 className="text-xl">Catatan bulanan</h2>
        <div className="flex items-center justify-between gap-3">
          <button className="btn btn-quiet px-3" aria-label="Bulan sebelumnya" onClick={() => goMonth(-1)}><ChevronLeft aria-hidden /></button>
          <p className="text-lg font-bold">{monthName(month)}</p>
          <button className="btn btn-quiet px-3" aria-label="Bulan berikutnya" disabled={month >= thisMonth()} onClick={() => goMonth(1)}><ChevronRight aria-hidden /></button>
        </div>
        <dl className="card grid grid-cols-2 gap-x-6 gap-y-3">
          {([["Belanja", rupiah(data.totals.spent)], ["Barang rusak", `${data.totals.broken} buah`], ["Kendala", `${data.totals.problems}`], ["Beans untuk kalibrasi", `${data.totals.beans.toLocaleString("id-ID")} g`], ["Waste menu", `${data.totals.menu} pcs`]]).map(([k, v]) => (
            <div key={k}><dt className="text-sm text-muted">{k}</dt><dd className="text-lg font-bold">{v}</dd></div>
          ))}
        </dl>
        <div className="grid gap-3 sm:flex sm:flex-wrap">
          <ExcelButton label="Excel belanja dan dompet" name={`belanja-dompet-${month}`} load={() => api.excel("purchases", month)} />
          <ExcelButton label="Excel waste dan barang rusak" name={`waste-barang-rusak-${month}`} load={() => api.excel("waste", month)} />
        </div>
        <Field label="Tampilkan">
          <select className="input" value={type} onChange={(e) => { setType(e.target.value); setLimit(20); }}>{FILTER.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select>
        </Field>
        {!rows.length ? <p className="card text-muted">Belum ada catatan.</p> : (
          <ul className="divide-y divide-line overflow-hidden glass rounded-2xl">
            {rows.slice(0, limit).map((r) => <li key={r.id} className="px-5 py-4"><ReportBody r={r} today={data.today} onDone={reload} history /></li>)}
          </ul>
        )}
        {rows.length > limit && <button className="btn btn-quiet w-full" onClick={() => setLimit(limit + 30)}>Tampilkan lagi ({rows.length - limit})</button>}
      </section>

      {form && (data.canAdd || form === "dp") && <ReportForm type={form} data={data} onClose={() => setForm(undefined)} onDone={async (msg) => { setForm(undefined); setSaved(msg); window.scrollTo(0, 0); await reload(); }} />}
    </div>
  );
}

export const ReportCard = (p: { r: ReportRow; today: string; onDone: () => Promise<void> }) => <article className="card"><ReportBody {...p} /></article>;

function ReportBody({ r, today, onDone, history }: { r: ReportRow; today: string; onDone: () => Promise<void>; history?: boolean }) {
  const [ask, setAsk] = useState<"reject" | "solve">();
  const { busy, error, run } = useAction();
  const st = STATUS[r.status];
  const act = (fn: () => Promise<void>) => void run(async () => { await fn(); await onDone(); });
  const remove = () => (r.type === "bl" ? api.cancelPurchase(r.id) : r.type === "dp" ? api.cancelWallet(r.id) : api.cancelReport(r.id));
  return (
    <div className="space-y-3">
      <div>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <p className="text-sm font-semibold text-muted">{r.label}</p>
          {st && <Tag tone={st.tone}>{st.label}</Tag>}
        </div>
        <p className="break-words text-lg font-bold leading-snug">{r.title}{r.amount !== null && <span className="block">{rupiah(r.amount)}</span>}</p>
        {r.detail && <p>{r.detail}</p>}
        {r.note && <p className="whitespace-pre-wrap break-words">{r.note}</p>}
        <p className="text-sm text-muted">{r.by}, {r.bizDate !== today && `${tanggal(r.bizDate)} `}{r.at}</p>
        {r.reviewedBy && <p className="text-sm text-muted">{st?.label} oleh {r.reviewedBy}{r.reviewNote && `: ${r.reviewNote}`}</p>}
      </div>
      {error && <Notice>{error}</Notice>}
      <div className="flex flex-wrap gap-3 empty:hidden">
        {r.photoId && <PhotoButton id={r.photoId} title={r.title} />}
        {r.type === "bl" && r.status === "waiting" && r.canReview && <button className="btn btn-main" disabled={busy} onClick={() => act(() => api.reviewPurchase(r.id, true))}>Setujui</button>}
        {r.type === "bl" && r.canReview && r.status !== "rejected" && <button className="btn btn-quiet" disabled={busy} onClick={() => setAsk("reject")}>{r.status === "waiting" ? "Tolak" : "Ubah jadi ditolak"}</button>}
        {r.type === "bl" && r.canReview && r.status === "rejected" && <button className="btn btn-quiet" disabled={busy} onClick={() => act(() => api.reviewPurchase(r.id, true))}>Ubah jadi disetujui</button>}
        {r.type === "kd" && r.canReview && (r.status === "open"
          ? <button className="btn btn-main" disabled={busy} onClick={() => setAsk("solve")}>Tandai selesai</button>
          : history && <button className="btn btn-quiet" disabled={busy} onClick={() => act(() => api.solveReport(r.id, false))}>Buka lagi</button>)}
        {r.canDelete && <DeleteButton label={`Hapus ${r.label}`} action={async () => { await remove(); await onDone(); }} />}
      </div>
      {r.type === "bl" && r.status === "waiting" && r.own && !r.canReview && <p className="text-sm text-muted">Belanjamu sendiri dinilai head lain atau admin.</p>}
      {ask && (
        <NoteDialog
          title={ask === "reject" ? `Tolak belanja ${r.title}` : "Kendala selesai"} label={ask === "reject" ? "Alasan menolak" : "Bagaimana penyelesaiannya?"} required={ask === "reject"}
          hint={ask === "reject" ? `${rupiah(r.amount)} kembali ke saldo dompet.` : "Boleh kosong."} button={ask === "reject" ? "Tolak belanja" : "Tandai selesai"}
          onClose={() => setAsk(undefined)} onSave={async (note) => { await (ask === "reject" ? api.reviewPurchase(r.id, false, note) : api.solveReport(r.id, true, note)); setAsk(undefined); await onDone(); }}
        />
      )}
    </div>
  );
}

function NoteDialog({ title, label, hint, button, required, onClose, onSave }: { title: string; label: string; hint: string; button: string; required: boolean; onClose: () => void; onSave: (note: string) => Promise<void> }) {
  const [note, setNote] = useState("");
  const { busy, error, run } = useAction();
  return (
    <Dialog title={title} onClose={onClose}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); void run(() => onSave(note)); }}>
        <Field label={label} hint={hint}><textarea className="input py-3" rows={2} maxLength={200} required={required} value={note} onChange={(e) => setNote(e.target.value)} /></Field>
        {error && <Notice>{error}</Notice>}
        <button className="btn btn-main w-full" disabled={busy || (required && !note.trim())}>{button}</button>
      </form>
    </Dialog>
  );
}

// ---------- formulir ----------

// crypto.randomUUID tidak tersedia saat dibuka lewat alamat http di jaringan kedai.
const newKey = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");
const FORM_TITLE: Record<Form, string> = { bl: "Belanja", kd: "Kendala", rs: "Barang rusak", ws: "Waste", dp: "Dompet belanja" };
const WASTE = [{ id: "ke", label: "Kalibrasi espresso" }, { id: "kf", label: "Kalibrasi filter" }, { id: "wm", label: "Waste menu" }, { id: "wp", label: "Waste prepare" }];

function ReportForm({ type, data, onClose, onDone }: { type: Form; data: ReportPage; onClose: () => void; onDone: (msg: string) => Promise<void> }) {
  const [key] = useState(newKey);
  const [f, setF] = useState({ item: "", itemId: "", amount: null as number | null, qty: 1 as number | undefined, dose: "", area: "", note: "", photo: "", kind: "ke", reason: "", move: "in" });
  const { busy, error, run } = useAction();
  const set = (x: Partial<typeof f>) => setF({ ...f, ...x });
  const dose = Number(f.dose.replace(",", "."));
  const left = data.wallet.balance - (f.amount ?? 0);
  const areas = <Choice label="Area" value={f.area} onChange={(area) => set({ area: area === f.area ? "" : area })} options={data.areas} />;
  const note = (label: string, hint?: string, required = false) => (
    <Field label={label} hint={hint}><textarea className="input py-3" rows={2} maxLength={300} required={required} value={f.note} onChange={(e) => set({ note: e.target.value })} /></Field>
  );
  const qty = (label: string) => <div className="flex items-center justify-between gap-3"><span className="font-semibold">{label}</span><Stepper label={label} value={f.qty} onChange={(q) => set({ qty: q })} /></div>;
  const item = (label: string, max = 60, placeholder = "") => <Field label={label}><input className="input" required maxLength={max} placeholder={placeholder} value={f.item} onChange={(e) => set({ item: e.target.value })} /></Field>;

  let ready = true;
  let fields: ReactNode;
  if (type === "bl") {
    ready = !!f.item.trim() && !!f.amount && (!!f.photo || !!f.note.trim());
    fields = (
      <>
        <p className="text-sm text-muted">Belanja yang dibayar dari laci kasir dicatat di tutup kasir, bukan di sini.</p>
        {item("Beli apa", 80, "Susu, es batu")}
        <PriceField label="Nominal (Rp)" value={f.amount} onChange={(amount) => set({ amount })} />
        <PhotoInput label="Ambil foto nota" value={f.photo} onChange={(photo) => set({ photo })} />
        {note("Catatan", f.photo ? "Toko atau keterangan lain. Boleh kosong." : "Kalau tidak ada nota, tulis alasannya di sini.")}
        {!!f.amount && <p className={`font-semibold ${left < 0 ? "text-brick" : ""}`}>Saldo dompet menjadi {rupiah(left)}.</p>}
      </>
    );
  } else if (type === "dp") {
    ready = !!f.amount && (f.move === "in" || !!f.note.trim());
    fields = (
      <>
        <Choice label="Kejadian" value={f.move} onChange={(move) => set({ move })} options={[{ id: "in", label: "Isi dompet" }, { id: "out", label: "Ambil uang" }]} />
        <PriceField label="Nominal (Rp)" value={f.amount} onChange={(amount) => set({ amount })} />
        {note(f.move === "in" ? "Catatan" : "Alasan mengambil uang", f.move === "in" ? "Boleh kosong." : undefined, f.move === "out")}
        {!!f.amount && <p className="font-semibold">Saldo menjadi {rupiah(data.wallet.balance + (f.move === "in" ? f.amount : -f.amount))}.</p>}
      </>
    );
  } else if (type === "kd") {
    ready = !!f.note.trim();
    fields = <>{note("Apa masalahnya?", undefined, true)}{areas}<PhotoInput label="Tambah foto" value={f.photo} onChange={(photo) => set({ photo })} /></>;
  } else if (type === "rs") {
    ready = !!f.item.trim() && !!f.qty;
    fields = <>{item("Barang apa", 60, "Gelas, piring")}{qty("Jumlah")}{areas}{note("Catatan", "Penyebab atau keterangan lain. Boleh kosong.")}<PhotoInput label="Tambah foto" value={f.photo} onChange={(photo) => set({ photo })} /></>;
  } else {
    const beans = f.kind === "ke" || f.kind === "kf";
    const used = data.suggest[f.kind] ?? [];
    ready = (f.kind === "wp" ? !!f.itemId : !!f.item.trim()) && (f.kind === "kf" ? dose > 0 : !!f.qty) && (beans || !!f.reason);
    fields = (
      <>
        <Choice label="Jenis" value={f.kind} onChange={(kind) => set({ kind, item: "", itemId: "", reason: "", qty: 1 })} options={WASTE} />
        {f.kind === "wp" ? (
          <Field label="Bahan prepare">
            <select className="input" required value={f.itemId} onChange={(e) => set({ itemId: e.target.value })}>
              <option value="">Pilih bahan</option>{data.items.map((i) => <option key={i.id} value={i.id}>{i.name} ({i.unit})</option>)}
            </select>
          </Field>
        ) : item(beans ? "Nama beans" : "Nama menu", 60, beans ? "" : "Americano, croissant")}
        {f.kind !== "wp" && used.length > 0 && (
          <div className="flex flex-wrap gap-2" aria-label="Pilihan sebelumnya">{used.map((u) => <button key={u} type="button" aria-pressed={f.item === u} className={`btn px-4 ${f.item === u ? "btn-on" : "btn-quiet"}`} onClick={() => set({ item: u })}>{u}</button>)}</div>
        )}
        {f.kind === "kf" ? <Field label="Dose (gram)"><input className="input" inputMode="decimal" required placeholder="15" value={f.dose} onChange={(e) => set({ dose: e.target.value.replace(/[^\d.,]/g, "").slice(0, 5) })} /></Field>
          : qty(f.kind === "ke" ? "Jumlah pull shot" : "Jumlah")}
        {f.kind === "ke" && <p className="text-sm text-muted">Dihitung {data.gramPerShot} g per pull shot{f.qty ? `, jadi sekitar ${f.qty * data.gramPerShot} g` : ""}.</p>}
        {f.kind === "wp" && <p className="text-sm text-muted">Stok bahan ini ikut berkurang.</p>}
        {!beans && <Choice label="Alasan" value={f.reason} onChange={(reason) => set({ reason })} options={data.reasons} />}
        {note("Catatan", "Boleh kosong.")}
      </>
    );
  }
  const save = async () => {
    const n = { note: f.note, photo: f.photo };
    if (type === "bl") await api.addPurchase({ key, item: f.item, amount: f.amount!, ...n });
    else if (type === "dp") await api.addWallet({ type: f.move, amount: f.amount!, note: f.note });
    else if (type === "ws") await api.addReport({ type, kind: f.kind, item: f.item, itemId: f.itemId, qty: f.kind === "kf" ? dose : f.qty, reason: f.reason, note: f.note });
    else await api.addReport({ type, item: f.item, qty: f.qty, area: f.area, ...n });
    await onDone(type === "bl" ? "Belanja tersimpan dan menunggu persetujuan." : type === "dp" ? "Saldo dompet diperbarui." : `${FORM_TITLE[type]} tersimpan.`);
  };
  return (
    <Dialog title={FORM_TITLE[type]} onClose={onClose}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); void run(save); }}>
        {fields}
        {error && <Notice>{error}</Notice>}
        <button className="btn btn-main w-full" disabled={busy || !ready}>Simpan</button>
      </form>
    </Dialog>
  );
}
