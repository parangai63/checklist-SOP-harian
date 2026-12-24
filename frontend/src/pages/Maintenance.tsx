// Maintenance dan langganan: yang perlu dikerjakan, jadwal berikutnya, dan riwayat.

import { useState } from "react";
import { Plus } from "lucide-react";
import { api, type MaintItem, type MaintPage } from "../api";
import { rupiah } from "../components/CashForm";
import { useMe } from "../context/Auth";
import { Choice, Dialog, Field, LoadState, Notice, PageHead, Tag, tanggal, useAction, useLoad } from "../components/ui";
import { PriceField } from "./AturStok";
import { DeleteButton } from "./Stok";

const DAYS = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
const STATE = { late: { label: "Terlewat", tone: "bad" }, due: { label: "Waktunya", tone: "wait" }, next: { label: "Sebentar lagi", tone: "plain" }, done: { label: "Selesai", tone: "ok" } } as const;
export const dueText = (i: MaintItem) => (i.age === 0 ? "hari ini" : i.age < 0 ? `${-i.age} hari lagi` : `${i.age} hari lalu`);

export default function MaintenancePage() {
  const me = useMe();
  const { data, error, reload } = useLoad(api.maintenance);
  const [done, setDone] = useState<MaintItem>();
  const [edit, setEdit] = useState<MaintItem | "new">();
  if (!data) return <><PageHead title="Maintenance" back="/" /><LoadState error={error} retry={reload} /></>;
  const now = data.items.filter((i) => i.canFinish);
  const later = data.items.filter((i) => !i.canFinish);
  const today = data.items.flatMap((i) => i.doneToday.map((l) => ({ ...l, name: i.name })));
  const close = async () => { setDone(undefined); setEdit(undefined); await reload(); };
  const cancel = (l: { id: string; name: string }) => <DeleteButton label={`Hapus catatan ${l.name}`} action={async () => { await api.cancelMaintenance(l.id); await reload(); }} />;
  return (
    <div className="space-y-6">
      <PageHead title="Maintenance" back="/" action={data.reviewer ? <button className="btn btn-main" onClick={() => setEdit("new")}><Plus size={20} aria-hidden /> Tambah jadwal</button> : undefined} />
      {error && <Notice>{error}</Notice>}
      <section className="space-y-3">
        <h2 className="text-xl">Perlu dikerjakan{now.length > 0 && ` (${now.length})`}</h2>
        {!now.length && <p className="card text-muted">Tidak ada yang perlu dikerjakan sekarang.</p>}
        {now.map((i) => (
          <article key={i.id} className="card space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 className="text-lg font-bold">{i.name}</h3>
                <p className="text-sm text-muted">{i.repeat}. Jadwal {tanggal(i.due!)}, {dueText(i)}.</p>
              </div>
              <span className="flex gap-2">{i.kind === "lg" && <Tag>Langganan</Tag>}<Tag tone={STATE[i.state].tone}>{STATE[i.state].label}</Tag></span>
            </div>
            {i.note && <p>{i.note}</p>}
            {i.missed > 0 && <p className="text-sm font-semibold text-brick">{i.missed} jadwal sebelumnya juga terlewat.</p>}
            <div className="flex flex-wrap gap-3">
              <button className="btn btn-main" onClick={() => setDone(i)}>Tandai selesai</button>
              {data.reviewer && <button className="btn btn-quiet" onClick={() => setEdit(i)}>Ubah jadwal</button>}
            </div>
          </article>
        ))}
        {today.map((l) => (
          <div key={l.id} className="flex items-center justify-between gap-3 rounded-2xl bg-leaf-soft px-5 py-3">
            <p><span className="block font-semibold">{l.name} selesai</span><span className="text-sm text-muted">{l.by}, {l.at}</span></p>
            {(data.reviewer || l.by === me.name) && cancel(l)}
          </div>
        ))}
      </section>
      {later.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-xl">Jadwal berikutnya</h2>
          <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
            {later.map((i) => <li key={i.id}><NextRow i={i} onEdit={data.reviewer ? () => setEdit(i) : undefined} /></li>)}
          </ul>
        </section>
      )}
      {data.logs.length > 0 && (
        <details className="card">
          <summary className="flex min-h-12 cursor-pointer items-center font-semibold">Riwayat pengerjaan</summary>
          <ul className="divide-y divide-line">
            {data.logs.map((l) => (
              <li key={l.id} className="flex items-center justify-between gap-3 py-3">
                <p><span className="block font-semibold">{l.name}</span><span className="block text-sm text-muted">{[tanggal(l.date), l.by, l.vendor, l.cost ? rupiah(l.cost) : "", l.note].filter(Boolean).join(", ")}</span></p>
                {cancel(l)}
              </li>
            ))}
          </ul>
        </details>
      )}
      {done && <DoneDialog i={done} data={data} onClose={() => setDone(undefined)} onDone={close} />}
      {edit && <ItemDialog i={edit === "new" ? undefined : edit} today={data.today} onClose={() => setEdit(undefined)} onDone={close} />}
    </div>
  );
}

function NextRow({ i, onEdit }: { i: MaintItem; onEdit?: () => void }) {
  const Box = onEdit ? "button" : "div";
  return (
    <Box className="flex min-h-[72px] w-full items-center justify-between gap-3 px-5 py-3 text-left" onClick={onEdit}>
      <span>
        <span className="block font-bold">{i.name}</span>
        <span className="block text-sm text-muted">{i.repeat}{i.last && `. Terakhir ${tanggal(i.last)}`}{!!i.cost && `. ${rupiah(i.cost)}`}</span>
      </span>
      <span className="shrink-0 text-right">
        <span className="block font-semibold">{i.due ? tanggal(i.due) : "Selesai"}</span>
        {i.due && <span className="block text-sm text-muted">{dueText(i)}</span>}
      </span>
    </Box>
  );
}

function DoneDialog({ i, data, onClose, onDone }: { i: MaintItem; data: MaintPage; onClose: () => void; onDone: () => Promise<void> }) {
  const [f, setF] = useState({ note: "", date: data.today, cost: i.cost || null, vendor: i.vendor ?? "" });
  const { busy, error, run } = useAction();
  const save = async () => {
    await api.finishMaintenance(i.id, { due: i.due!, note: f.note, ...(data.reviewer ? { date: f.date, cost: f.cost ?? 0, vendor: f.vendor } : {}) });
    await onDone();
  };
  return (
    <Dialog title={`${i.name} selesai`} onClose={onClose}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); void run(save); }}>
        <Field label="Catatan" hint="Boleh kosong."><input className="input" maxLength={300} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} /></Field>
        {data.reviewer && (
          <>
            <Field label="Tanggal dikerjakan"><input className="input" type="date" required max={data.today} value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></Field>
            <PriceField label="Biaya (Rp)" hint="Boleh kosong." value={f.cost} onChange={(cost) => setF({ ...f, cost })} />
            <Field label="Vendor atau toko"><input className="input" maxLength={60} value={f.vendor} onChange={(e) => setF({ ...f, vendor: e.target.value })} /></Field>
          </>
        )}
        {error && <Notice>{error}</Notice>}
        <button className="btn btn-main w-full" disabled={busy}>Simpan</button>
      </form>
    </Dialog>
  );
}

function ItemDialog({ i, today, onClose, onDone }: { i?: MaintItem; today: string; onClose: () => void; onDone: () => Promise<void> }) {
  const [f, setF] = useState({
    kind: i?.kind ?? "mt", name: i?.name ?? "", unit: i?.unit ?? "m", every: i?.every || 1, firstDue: i?.firstDue ?? today, weekday: i?.weekday ?? null, window: i?.window ?? 0, cost: i?.cost || null, vendor: i?.vendor ?? "", note: i?.note ?? "",
  });
  const { busy, error, run } = useAction();
  const save = async () => {
    const b = { ...f, cost: f.cost ?? 0 };
    await (i ? api.updateMaintenance(i.id, { ...b, version: i.version! }) : api.createMaintenance(b));
    await onDone();
  };
  return (
    <Dialog title={i ? `Ubah ${i.name}` : "Tambah jadwal"} onClose={onClose}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); void run(save); }}>
        <Choice label="Jenis" value={f.kind} onChange={(kind) => setF({ ...f, kind })} options={[{ id: "mt", label: "Maintenance", hint: "Terlihat semua staf" }, { id: "lg", label: "Langganan", hint: "Hanya head dan admin" }]} />
        <Field label="Nama"><input className="input" required maxLength={60} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
        <Choice label="Diulang" value={f.unit || "once"} onChange={(u) => setF({ ...f, unit: u === "once" ? "" : u, weekday: u === "m" ? f.weekday : null })} options={[{ id: "d", label: "Tiap beberapa hari" }, { id: "m", label: "Tiap beberapa bulan" }, { id: "once", label: "Sekali saja" }]} />
        <div className="grid grid-cols-2 gap-3">
          {f.unit && <Field label={f.unit === "m" ? "Setiap (bulan)" : "Setiap (hari)"}><input className="input" type="number" min={1} max={f.unit === "m" ? 24 : 365} required value={f.every} onChange={(e) => setF({ ...f, every: Number(e.target.value) })} /></Field>}
          <Field label={f.unit ? "Jatuh tempo pertama" : "Jatuh tempo"}><input className="input" type="date" required value={f.firstDue} onChange={(e) => setF({ ...f, firstDue: e.target.value })} /></Field>
        </div>
        {f.unit === "m" && (
          <Field label="Geser ke hari" hint="Misalnya selalu hari Minggu sesudah tanggalnya.">
            <select className="input" value={f.weekday ?? ""} onChange={(e) => setF({ ...f, weekday: e.target.value === "" ? null : Number(e.target.value) })}>
              <option value="">Sesuai tanggal</option>
              {DAYS.map((d, n) => <option key={d} value={n}>{d}</option>)}
            </select>
          </Field>
        )}
        <Field label="Waktu mengerjakan (hari)" hint="Lewat dari ini ditandai terlewat. 0 berarti otomatis, paling lama 7 hari."><input className="input" type="number" min={0} max={60} required value={f.window} onChange={(e) => setF({ ...f, window: Number(e.target.value) })} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <PriceField label="Biaya biasanya (Rp)" value={f.cost} onChange={(cost) => setF({ ...f, cost })} />
          <Field label="Vendor"><input className="input" maxLength={60} value={f.vendor} onChange={(e) => setF({ ...f, vendor: e.target.value })} /></Field>
        </div>
        <Field label="Catatan"><textarea className="input py-3" rows={2} maxLength={300} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} /></Field>
        {error && <Notice>{error}</Notice>}
        <div className="flex flex-wrap justify-between gap-3">
          <button className="btn btn-main flex-1" disabled={busy}>Simpan</button>
          {i && <DeleteButton label={`Hapus ${i.name}`} action={async () => { await api.updateMaintenance(i.id, { remove: true, version: i.version! }); await onDone(); }} />}
        </div>
      </form>
    </Dialog>
  );
}
