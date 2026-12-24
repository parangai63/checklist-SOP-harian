// Event, meeting, reservasi, task, dan pengumuman.

import { useState } from "react";
import { Link } from "react-router-dom";
import { Plus } from "lucide-react";
import { api, type EventItem, type EventPage } from "../api";
import { Choice, Dialog, Field, LoadState, Notice, PageHead, Tag, Toggle, tanggal, useAction, useLoad } from "../components/ui";
import { hm } from "../lib";
import { DeleteButton } from "./Stok";

const KINDS = [
  { id: "ev", label: "Event" }, { id: "mt", label: "Meeting" }, { id: "rs", label: "Reservasi" }, { id: "tk", label: "Task", hint: "Punya batas waktu" }, { id: "an", label: "Pengumuman", hint: "Tampil 3 hari" },
];
const nextDay = (d: string) => new Date(Date.parse(d) + 86_400_000).toISOString().slice(0, 10);
const when = (e: EventItem, today: string) => [e.kind === "tk" && "batas", e.date === today ? "hari ini" : e.date === nextDay(today) ? "besok" : tanggal(e.date), e.time].filter(Boolean).join(" ");

export default function InfoPage() {
  const { data, error, reload } = useLoad(api.events, { every: 60 });
  const [edit, setEdit] = useState<EventItem | "new">();
  if (!data) return <><PageHead title="Event dan pengumuman" back="/" /><LoadState error={error} retry={reload} /></>;
  return (
    <div className="space-y-6">
      <PageHead title="Event dan pengumuman" back="/" action={<button className="btn btn-main" onClick={() => setEdit("new")}><Plus size={20} aria-hidden /> {data.reviewer ? "Tambah" : "Catat reservasi"}</button>} />
      {error && <Notice>{error}</Notice>}
      <section className="space-y-3">
        <h2 className="text-xl">Akan datang dan task terbuka</h2>
        {!data.open.length && <p className="card text-muted">Belum ada yang dijadwalkan.</p>}
        {data.open.map((e) => <div key={e.id} className="card"><EventCard e={e} today={data.today} reload={reload} onEdit={() => setEdit(e)} /></div>)}
      </section>
      {data.past.length > 0 && (
        <details className="card">
          <summary className="flex min-h-12 cursor-pointer items-center font-semibold">Yang sudah lewat ({data.past.length})</summary>
          <div className="divide-y divide-line">{data.past.map((e) => <div key={e.id} className="py-4"><EventCard e={e} today={data.today} reload={reload} past onEdit={() => setEdit(e)} /></div>)}</div>
        </details>
      )}
      {edit && <EventForm e={edit === "new" ? undefined : edit} data={data} onClose={() => setEdit(undefined)} onDone={async () => { setEdit(undefined); await reload(); }} />}
    </div>
  );
}

export function EventCard({ e, today, reload, onEdit, past = false }: { e: EventItem; today: string; reload: () => Promise<void>; onEdit?: () => void; past?: boolean }) {
  const { busy, error, run } = useAction();
  const act = (fn: () => Promise<unknown>) => void run(async () => { await fn(); await reload(); });
  const finish = e.canFinish && !e.doneBy;
  return (
    <article className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <Tag>{e.label}</Tag>
        {e.important && <Tag tone="bad">Penting</Tag>}
        {e.overdue && <Tag tone="bad">Lewat batas</Tag>}
        {e.doneBy && <Tag tone="ok">Selesai</Tag>}
      </div>
      <div>
        <h3 className="text-lg font-bold leading-snug">{e.title}</h3>
        <p className="text-[15px] text-muted first-letter:uppercase">{when(e, today)}{e.shiftLabel && `. Shift ${e.shiftLabel.toLowerCase()}`}</p>
      </div>
      {e.kind === "rs" && <p>{[`Atas nama ${e.guest}`, `${e.guests} orang`].join(", ")}{e.phone && <>. <a className="inline-flex min-h-12 items-center font-semibold text-accent underline underline-offset-4" href={`tel:${e.phone}`}>{e.phone}</a></>}</p>}
      {e.place && <p>Tempat: {e.place}</p>}
      {e.kind === "tk" && !e.doneBy && <p>Penanggung jawab: {e.assigneeName ?? "siapa saja"}</p>}
      {e.doneBy && <p>Diselesaikan {e.doneBy}{e.doneAt && `, ${tanggal(e.doneAt)}`}</p>}
      {e.note && <p className="whitespace-pre-wrap break-words">{e.note}</p>}
      {onEdit && <p className="text-sm text-muted">Dibuat {e.by}. Dibaca {e.readCount} dari {e.readers} orang{e.unreadBy.length > 0 && !past && `, belum: ${e.unreadBy.join(", ")}`}.</p>}
      {error && <Notice>{error}</Notice>}
      <div className="flex flex-wrap gap-3 empty:hidden">
        {!e.read && !past && <button className="btn btn-main" disabled={busy} onClick={() => act(() => api.readEvents([e.id]))}>Sudah saya baca</button>}
        {finish && <button className={`btn ${e.read ? "btn-main" : "btn-quiet"}`} disabled={busy} onClick={() => act(() => api.finishEvent(e.id, true))}>Task selesai</button>}
        {onEdit && e.canFinish && e.doneBy && <button className="btn btn-quiet" disabled={busy} onClick={() => act(() => api.finishEvent(e.id, false))}>Buka lagi</button>}
        {onEdit && e.canEdit && <button className="btn btn-quiet" onClick={onEdit}>Ubah</button>}
      </div>
    </article>
  );
}

/** Sorotan di halaman Tugas dan Dashboard. Yang belum dibaca tampil lebih dulu. */
export function EventsNow({ list, today, reload }: { list: EventItem[]; today: string; reload: () => Promise<void> }) {
  if (!list.length) return null;
  const unread = list.filter((e) => !e.read).length;
  const sorted = [...list].sort((a, b) => Number(a.read) - Number(b.read) || Number(b.important) - Number(a.important));
  return (
    <section className="space-y-3">
      <h2 className="text-xl">Perhatian{unread > 0 && ` (${unread} belum dibaca)`}</h2>
      <div className="card divide-y divide-line py-1">
        {sorted.slice(0, 5).map((e) => <div key={e.id} className="py-4"><EventCard e={e} today={today} reload={reload} /></div>)}
        <Link to="/info" className="flex min-h-14 items-center font-semibold text-accent underline underline-offset-4">{list.length > 5 ? `Lihat ${list.length - 5} lainnya` : "Semua event dan pengumuman"}</Link>
      </div>
    </section>
  );
}

function EventForm({ e, data, onClose, onDone }: { e?: EventItem; data: EventPage; onClose: () => void; onDone: () => Promise<void> }) {
  const [f, setF] = useState({
    kind: e?.kind ?? (data.reviewer ? "ev" : "rs"), title: e && e.title !== `Reservasi ${e.guest}` ? e.title : "", date: e?.date ?? data.today, start: e?.start == null ? "" : hm(e.start), end: e?.end == null ? "" : hm(e.end),
    shift: e?.shift ?? "", important: e?.important ?? false, note: e?.note ?? "", guest: e?.guest ?? "", guests: e?.guests ? String(e.guests) : "", phone: e?.phone ?? "", place: e?.place ?? "", assigneeId: e?.assigneeId ?? "",
  });
  const { busy, error, run } = useAction();
  const set = (k: keyof typeof f) => (x: { target: { value: string } }) => setF({ ...f, [k]: x.target.value });
  const save = async () => {
    const b = { ...f, guests: Number(f.guests) || 0 };
    await (e ? api.updateEvent(e.id, { ...b, version: e.version }) : api.createEvent(b));
    await onDone();
  };
  const rs = f.kind === "rs";
  const timed = f.kind !== "an";
  const label = KINDS.find((k) => k.id === f.kind)!.label.toLowerCase();
  return (
    <Dialog title={e ? `Ubah ${label}` : data.reviewer ? "Tambah" : "Catat reservasi"} onClose={onClose}>
      <form className="space-y-4" onSubmit={(x) => { x.preventDefault(); void run(save); }}>
        {!e && data.reviewer && <Choice label="Jenis" value={f.kind} onChange={(kind) => setF({ ...f, kind })} options={KINDS} />}
        {rs ? (
          <>
            <div className="grid grid-cols-[1fr_7rem] gap-3">
              <Field label="Atas nama"><input className="input" required maxLength={60} value={f.guest} onChange={set("guest")} /></Field>
              <Field label="Orang"><input className="input" type="number" inputMode="numeric" min={1} max={500} required value={f.guests} onChange={set("guests")} /></Field>
            </div>
            <Field label="No. HP" hint="Boleh kosong."><input className="input" type="tel" maxLength={20} value={f.phone} onChange={set("phone")} /></Field>
          </>
        ) : <Field label="Judul"><input className="input" required maxLength={80} value={f.title} onChange={set("title")} /></Field>}
        <Field label={f.kind === "tk" ? "Batas waktu" : f.kind === "an" ? "Mulai tampil" : "Tanggal"}><input className="input" type="date" required min={e ? undefined : data.today} value={f.date} onChange={set("date")} /></Field>
        {timed && (
          <div className="grid grid-cols-2 gap-3">
            <Field label={f.kind === "tk" ? "Jam" : "Jam mulai"}><input className="input" type="time" value={f.start} onChange={set("start")} /></Field>
            {f.kind !== "tk" && <Field label="Jam selesai"><input className="input" type="time" value={f.end} onChange={set("end")} /></Field>}
          </div>
        )}
        {f.kind === "tk" ? (
          <Field label="Penanggung jawab">
            <select className="input" value={f.assigneeId} onChange={set("assigneeId")}><option value="">Siapa saja</option>{data.people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
          </Field>
        ) : f.kind !== "an" && <Field label={rs ? "Meja atau area" : "Tempat"} hint="Boleh kosong."><input className="input" maxLength={60} value={f.place} onChange={set("place")} /></Field>}
        <Choice label="Untuk siapa" value={f.shift || "all"} onChange={(s) => setF({ ...f, shift: s === "all" ? "" : s })} options={[{ id: "all", label: "Semua shift" }, { id: "pg", label: "Shift pagi" }, { id: "sr", label: "Shift sore" }]} />
        {f.kind !== "an" && <Toggle label="Penting" hint="Tampil di halaman Tugas sejak 3 hari sebelumnya." checked={f.important} onChange={(important) => setF({ ...f, important })} />}
        <Field label="Catatan" hint={e ? "Kalau isinya berubah, semua orang diminta membaca ulang." : "Boleh kosong."}><textarea className="input py-3" rows={3} maxLength={500} value={f.note} onChange={set("note")} /></Field>
        {error && <Notice>{error}</Notice>}
        <div className="flex flex-wrap justify-between gap-3">
          <button className="btn btn-main flex-1" disabled={busy}>Simpan</button>
          {e && <DeleteButton label={`Hapus ${e.title}`} action={async () => { await api.updateEvent(e.id, { remove: true, version: e.version }); await onDone(); }} />}
        </div>
      </form>
    </Dialog>
  );
}
