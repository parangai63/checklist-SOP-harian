// Resep, SOP, beans, dan materi belajar: satu pembaca dan satu penyunting untuk semua jenis.

import { useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { ChevronLeft, ChevronRight, Lock, Pencil, Plus, X } from "lucide-react";
import { api, type Doc, type DocBody, type DocList } from "../api";
import { Choice, Field, LoadState, Notice, PageHead, Tag, Toggle, tanggal, useAction, useLoad, waktu } from "../components/ui";
import { DeleteButton } from "./Stok";

const KINDS: [string, string][] = [["rm", "Resep menu"], ["pp", "Resep prepare"], ["sop", "SOP"], ["bean", "Beans"], ["learn", "Belajar kopi"], ["kp", "Produk"]];
const EMPTY: DocBody = { info: [], ingredients: [], sections: [], note: "" };
const isRecipe = (kind: string) => kind === "rm" || kind === "pp";
const haystack = ({ title, group, body: b }: Doc) =>
  [title, group, b.note, ...b.info.map((i) => i.value), ...b.ingredients.map((i) => i.name), ...b.sections.flatMap((s) => [s.title, ...s.items.map((i) => i.text)])].join(" ").toLowerCase();
const subtitle = (d: Doc, kind: string) => (isRecipe(kind) ? d.body.ingredients.map((i) => i.name).join(", ") : kind === "bean" || kind === "learn" ? d.body.info[0]?.value ?? "" : "");

export default function DokumenPage() {
  const { kind = "rm" } = useParams();
  const { data, error, reload } = useLoad(() => api.docs(kind), { key: kind });
  const [params, setParams] = useSearchParams();
  const [edit, setEdit] = useState<Doc | "new">();
  const search = params.get("cari") ?? "";
  const doc = data?.docs.find((d) => d.id === params.get("id"));
  const show = (id: string) => {
    setEdit(undefined);
    setParams({ ...(search ? { cari: search } : {}), ...(id ? { id } : {}) });
    window.scrollTo(0, 0);
  };

  if (!data || data.kind !== kind) return <><PageHead title="Resep dan panduan" back="/lainnya" /><LoadState error={error} retry={reload} /></>;
  if (edit) return <Editor key={edit === "new" ? "new" : edit.id} data={data} doc={edit === "new" ? undefined : edit} onClose={() => setEdit(undefined)} onDone={async (id) => { await reload(); show(id); }} />;
  if (doc && !doc.locked) return <Reader d={doc} data={data} onBack={() => show("")} onEdit={() => { setEdit(doc); window.scrollTo(0, 0); }} />;

  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  const group = data.docs.filter((d) => d.group.toLowerCase() === search.trim().toLowerCase());
  const list = group.length ? group : data.docs.filter((d) => { const h = haystack(d); return words.every((w) => h.includes(w)); });
  return (
    <div className="space-y-5">
      <PageHead title="Resep dan panduan" back="/lainnya" action={data.canEdit ? <button className="btn btn-main" onClick={() => setEdit("new")}><Plus size={20} aria-hidden /> Tambah</button> : undefined} />
      <nav aria-label="Jenis" className="flex flex-wrap gap-2">
        {KINDS.map(([id, label]) => <Link key={id} replace to={`/dokumen/${id}`} aria-current={id === kind ? "page" : undefined} className={`btn px-4 ${id === kind ? "bg-espresso text-paper" : "btn-quiet"}`}>{label}</Link>)}
      </nav>
      {error && <Notice>{error}</Notice>}
      {data.learners.length > 0 && <Learners list={data.learners} reload={reload} />}
      {data.docs.length > 0 && <input className="input" type="search" aria-label={`Cari ${data.label.toLowerCase()}`} placeholder={isRecipe(kind) ? "Cari nama atau bahan" : "Cari"} value={search} onChange={(e) => setParams(e.target.value ? { cari: e.target.value } : {}, { replace: true })} />}
      {!list.length && <p className="card text-muted">{data.docs.length ? "Tidak ada yang cocok." : data.canEdit ? "Belum ada isinya. Tekan Tambah untuk membuat yang pertama." : "Belum ada isinya. Head atau admin yang mengisi."}</p>}
      {[...new Set(list.map((d) => d.group))].map((g) => (
        <section key={g} className="space-y-2">
          <h2 className="text-lg">{g || "Lainnya"}</h2>
          {list.some((d) => d.group === g && d.locked) && <p className="text-sm text-muted">Dibuka head untuk yang sudah membaca Level 1.</p>}
          <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
            {list.filter((d) => d.group === g).map((d) => (
              <li key={d.id}>
                <button className="flex min-h-16 w-full items-center justify-between gap-3 px-5 py-3 text-left active:bg-sunk disabled:text-muted" disabled={d.locked} onClick={() => show(d.id)}>
                  <span className="min-w-0">
                    <span className="block font-bold">{d.title}</span>
                    {subtitle(d, kind) && <span className="block truncate text-sm text-muted">{subtitle(d, kind)}</span>}
                  </span>
                  {d.locked ? <Lock className="shrink-0 text-muted" size={20} aria-label="Belum dibuka" /> : d.blank ? <span className="shrink-0"><Tag>Belum diisi</Tag></span> : <ChevronRight className="shrink-0 text-muted" aria-hidden />}
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

function Learners({ list, reload }: { list: DocList["learners"]; reload: () => Promise<void> }) {
  const { error, run } = useAction();
  const open = list.filter((s) => s.learnAll).length;
  return (
    <details className="card">
      <summary className="flex min-h-12 cursor-pointer items-center font-semibold">Siapa yang boleh membuka Level 2 dan 3 ({open} dari {list.length})</summary>
      <p className="text-sm text-muted">Level 1 terbuka untuk semua. Buka lanjutannya kalau orangnya sudah siap.</p>
      {error && <Notice>{error}</Notice>}
      <ul className="divide-y divide-line">{list.map((s) => <li key={s.id} className="py-1"><Toggle label={s.name} checked={s.learnAll} onChange={(v) => void run(async () => { await api.setLearner(s.id, v); await reload(); })} /></li>)}</ul>
    </details>
  );
}

function ProcessCard({ p, setup }: { p: Record<string, string>; setup: DocList["process"] }) {
  const rows = [...setup.map((x) => [x.label, x.options.find((o) => o.id === p[x.id])?.label]), ["Waktu dan suhu fermentasi", p.tv], ["Pengeringan", p.dr]].filter(([, v]) => v);
  return (
    <section className="card space-y-3">
      <h2 className="text-lg">Kartu proses</h2>
      {rows.length > 0 && <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">{rows.map(([k, v]) => <div key={k}><dt className="text-sm text-muted">{k}</dt><dd className="font-semibold">{v}</dd></div>)}</dl>}
      <p className="text-sm text-muted">{p.si ? `Berdasarkan info ${p.si}` : "Sumber infonya belum dicatat"}{p.sd && `, ${tanggal(p.sd)}`}. Bukan hasil uji kami.</p>
    </section>
  );
}

/** Ngulik: catatan tim tentang satu beans. */
function Notes({ id }: { id: string }) {
  const { data, error, reload } = useLoad(() => api.beanNotes(id), { key: id });
  const [f, setF] = useState({ kind: "cp", text: "", hidden: false });
  const act = useAction();
  if (!data) return <LoadState error={error} retry={reload} />;
  return (
    <section className="space-y-3">
      <div><h2 className="text-xl">Ngulik</h2><p className="text-muted">Hasil cicipan, ide, atau pertanyaan tamu tentang beans ini.</p></div>
      <form className="card space-y-4" onSubmit={(e) => { e.preventDefault(); void act.run(async () => { await api.addBeanNote(id, f); setF({ ...f, text: "", hidden: false }); await reload(); }); }}>
        <Choice label="Jenis catatan" value={f.kind} onChange={(kind) => setF({ ...f, kind })} options={data.kinds} />
        <Field label="Catatan"><textarea className="input py-3" rows={3} maxLength={400} value={f.text} onChange={(e) => setF({ ...f, text: e.target.value })} /></Field>
        <Toggle label="Hanya untuk head dan admin" hint="Staf lain tidak melihat catatan ini." checked={f.hidden} onChange={(hidden) => setF({ ...f, hidden })} />
        {act.error && <Notice>{act.error}</Notice>}
        <button className="btn btn-main" disabled={act.busy || !f.text.trim()}>Simpan catatan</button>
      </form>
      {data.notes.length > 0 && (
        <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
          {data.notes.map((n) => (
            <li key={n.id} className="flex items-start justify-between gap-3 px-5 py-4">
              <div className="min-w-0 space-y-1">
                <p className="flex flex-wrap gap-2"><Tag>{n.kind}</Tag>{n.hidden && <Tag tone="wait">Hanya head dan admin</Tag>}</p>
                <p className="whitespace-pre-wrap break-words">{n.text}</p>
                <p className="text-sm text-muted">{n.by}, {waktu(n.at)}</p>
              </div>
              {n.canDelete && <DeleteButton label={`Hapus catatan ${n.by}`} action={async () => { await api.deleteBeanNote(n.id); await reload(); }} />}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Reader({ d, data, onBack, onEdit }: { d: Doc; data: DocList; onBack: () => void; onEdit: () => void }) {
  const [past, setPast] = useState(false);
  const b = d.body;
  const steps = data.kind === "sop" || isRecipe(data.kind);
  const List = steps ? "ol" : "ul";
  return (
    <div className="space-y-5">
      <header className="space-y-1">
        <button className="-ml-2 inline-flex min-h-12 items-center gap-1 rounded-xl px-2 font-semibold text-muted" onClick={onBack}><ChevronLeft size={20} aria-hidden /> Ke daftar</button>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-[28px] leading-tight">{d.title}</h1>
            <p className="text-muted">{[data.label, d.group].filter(Boolean).join(", ")}</p>
          </div>
          {data.canEdit && <button className="btn btn-quiet" onClick={onEdit}><Pencil size={18} aria-hidden /> Ubah</button>}
        </div>
      </header>
      {d.blank && <Notice tone="wait">Belum diisi. {data.canEdit ? "Tekan Ubah untuk mengisinya." : "Head atau admin yang mengisi."}</Notice>}
      {b.info.length > 0 && <dl className="card grid gap-x-6 gap-y-3 sm:grid-cols-2">{b.info.map((i) => <div key={i.label}><dt className="text-sm text-muted">{i.label}</dt><dd className="font-semibold">{i.value}</dd></div>)}</dl>}
      {b.process && <ProcessCard p={b.process} setup={data.process} />}
      {b.ingredients.length > 0 && (
        <section className="card">
          <h2 className="mb-1 text-lg">Bahan</h2>
          <ul className="divide-y divide-line">
            {b.ingredients.map((i, n) => <li key={n} className="flex items-baseline justify-between gap-4 py-2.5 text-lg"><span>{i.name}</span><span className="shrink-0 font-bold">{i.qty} {i.unit}</span></li>)}
          </ul>
        </section>
      )}
      {b.sections.map((s, n) => (
        <section key={n} className="card space-y-2">
          {s.title && <h2 className="text-lg">{s.title}</h2>}
          <List className={`space-y-2 ${s.items.length > 1 ? `${steps ? "list-decimal" : "list-disc"} pl-5 marker:text-muted` : ""}`}>
            {s.items.map((i, k) => (
              <li key={k} className="break-words">
                {i.text}
                {i.hint && (/^https?:\/\//.test(i.hint)
                  ? <a className="block break-all py-3 text-sm text-leaf underline" href={i.hint} target="_blank" rel="noreferrer">{i.hint}</a>
                  : <span className="block text-sm text-muted">{i.hint}</span>)}
              </li>
            ))}
          </List>
        </section>
      ))}
      {b.note && <section className="card"><h2 className="text-lg">Catatan</h2><p className="whitespace-pre-wrap">{b.note}</p></section>}
      {d.updatedAt && <p className="text-sm text-muted">Terakhir diubah {d.updatedBy}, {waktu(d.updatedAt)}.</p>}
      {past ? <Past id={d.id} /> : <button className="btn btn-quiet" onClick={() => setPast(true)}>Riwayat perubahan</button>}
      {data.kind === "bean" && <Notes id={d.id} />}
    </div>
  );
}

function Past({ id }: { id: string }) {
  const { data, error, reload } = useLoad(() => api.docHistory(id));
  if (!data) return <LoadState error={error} retry={reload} />;
  return (
    <section className="space-y-2">
      <h2 className="text-lg">Riwayat perubahan</h2>
      {!data.length ? <p className="card text-muted">Belum pernah diubah sejak isi awal.</p> : (
        <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
          {data.map((h) => (
            <li key={h.id} className="px-5 py-3">
              <p className="font-semibold">{h.reason}</p>
              <p className="break-words text-[15px]">{h.summary}</p>
              <p className="text-sm text-muted">{h.byName}, {waktu(h.at)}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

// Di penyunting, satu baris = satu langkah. Keterangan kecil ditulis setelah " | ".
type SectionDraft = { title: string; text: string };
const toLines = (s: DocBody["sections"][number]): SectionDraft => ({ title: s.title, text: s.items.map((i) => (i.hint ? `${i.text} | ${i.hint}` : i.text)).join("\n") });
const fromLines = (s: SectionDraft) => ({
  title: s.title,
  items: s.text.split("\n").map((l) => {
    const at = l.lastIndexOf(" | ");
    return at < 0 ? { text: l.trim(), hint: "" } : { text: l.slice(0, at).trim(), hint: l.slice(at + 3).trim() };
  }).filter((i) => i.text),
});

function Editor({ data, doc, onClose, onDone }: { data: DocList; doc?: Doc; onClose: () => void; onDone: (id: string) => Promise<void> }) {
  const b = doc?.body ?? EMPTY;
  const [f, setF] = useState({ title: doc?.title ?? "", group: doc?.group ?? "", note: b.note, itemId: b.itemId ?? "", reason: "" });
  const [info, setInfo] = useState(b.info);
  const [items, setItems] = useState(b.ingredients);
  const [sections, setSections] = useState<SectionDraft[]>(() => (b.sections.length ? b.sections.map(toLines) : [{ title: "Langkah", text: "" }]));
  const [process, setProcess] = useState<Record<string, string>>(b.process ?? {});
  const [removing, setRemoving] = useState(false);
  const { busy, error, run } = useAction();
  const recipe = isRecipe(data.kind);
  const needReason = !!doc && !doc.blank;

  const save = async () => {
    const body = { info, ingredients: items, sections: sections.map(fromLines), note: f.note, itemId: f.itemId, process };
    if (!doc) return onDone((await api.createDoc({ kind: data.kind, title: f.title, group: f.group, body })).id);
    await api.updateDoc(doc.id, { title: f.title, group: f.group, body, reason: f.reason, version: doc.version });
    await onDone(doc.id);
  };
  const remove = async () => {
    await api.updateDoc(doc!.id, { remove: true, reason: f.reason, version: doc!.version });
    await onDone("");
  };
  const at = <T,>(l: T[], set: (l: T[]) => void, i: number, what: string) => ({
    up: (c: Partial<T>) => set(l.map((x, j) => (j === i ? { ...x, ...c } : x))),
    drop: <button type="button" className="btn btn-quiet px-3" aria-label={`Hapus ${what} ${i + 1}`} onClick={() => set(l.filter((_, j) => j !== i))}><X size={20} aria-hidden /></button>,
  });
  return (
    <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); void run(save); }}>
      <h1 className="text-[28px] leading-tight">{doc ? `Ubah ${doc.title}` : `${data.label} baru`}</h1>
      <section className="card grid gap-4 sm:grid-cols-2">
        <Field label="Nama"><input className="input" required maxLength={80} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
        <Field label="Kelompok" hint={data.kind === "learn" ? "Kelompok yang diawali Level 2 atau Level 3 terkunci sampai dibuka head." : undefined}><input className="input" maxLength={60} list="kelompok" value={f.group} onChange={(e) => setF({ ...f, group: e.target.value })} /></Field>
        <datalist id="kelompok">{[...new Set(data.docs.map((d) => d.group))].map((g) => <option key={g} value={g} />)}</datalist>
        {data.kind === "pp" && (
          <Field label="Bahan di halaman stok" hint="Supaya resep ini bisa dibuka dari daftar yang perlu dibuat.">
            <select className="input" value={f.itemId} onChange={(e) => setF({ ...f, itemId: e.target.value })}>
              <option value="">Tidak dikaitkan</option>
              {data.items.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
            </select>
          </Field>
        )}
      </section>
      <section className="card space-y-3">
        <h2 className="text-lg">Keterangan singkat</h2>
        {info.map((x, i) => {
          const { up, drop } = at(info, setInfo, i, "keterangan");
          return (
            <div key={i} className="flex gap-2">
              <input className="input min-w-0 flex-1 px-3" aria-label={`Judul keterangan ${i + 1}`} placeholder={recipe ? "Hasil" : "Judul"} maxLength={60} value={x.label} onChange={(e) => up({ label: e.target.value })} />
              <input className="input min-w-0 flex-[2] px-3" aria-label={`Isi keterangan ${i + 1}`} placeholder={recipe ? "1 porsi" : "Isi"} maxLength={500} value={x.value} onChange={(e) => up({ value: e.target.value })} />
              {drop}
            </div>
          );
        })}
        <button type="button" className="btn btn-quiet" onClick={() => setInfo([...info, { label: "", value: "" }])}><Plus size={20} aria-hidden /> Tambah keterangan</button>
      </section>
      {data.kind === "bean" && (
        <section className="card grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2"><h2 className="text-lg">Kartu proses</h2><p className="text-sm text-muted">Isi dari info roaster atau produsen. Kosongkan yang tidak relevan.</p></div>
          {data.process.map((x) => (
            <Field key={x.id} label={x.label}>
              <select className="input" value={process[x.id] ?? ""} onChange={(e) => setProcess({ ...process, [x.id]: e.target.value })}>
                <option value="">Tidak diisi</option>
                {x.options.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
              </select>
            </Field>
          ))}
          {[["tv", "Waktu dan suhu fermentasi", "72 jam, 18 derajat"], ["dr", "Pengeringan", "Raised bed, 14 hari"], ["si", "Sumber info", "Kemasan roaster"]].map(([k, label, hint]) => (
            <Field key={k} label={label}><input className="input" maxLength={120} placeholder={hint} value={process[k] ?? ""} onChange={(e) => setProcess({ ...process, [k]: e.target.value })} /></Field>
          ))}
          <Field label="Tanggal info"><input className="input" type="date" value={process.sd ?? ""} onChange={(e) => setProcess({ ...process, sd: e.target.value })} /></Field>
        </section>
      )}
      {(recipe || items.length > 0) && (
        <section className="card space-y-3">
          <h2 className="text-lg">Bahan</h2>
          {items.map((x, i) => {
            const { up, drop } = at(items, setItems, i, "bahan");
            return (
              <div key={i} className="flex gap-2">
                <input className="input min-w-0 flex-[3] px-3" aria-label={`Nama bahan ${i + 1}`} placeholder="Bahan" maxLength={60} value={x.name} onChange={(e) => up({ name: e.target.value })} />
                <input className="input min-w-0 flex-1 px-3" aria-label={`Jumlah bahan ${i + 1}`} placeholder="30" maxLength={20} value={x.qty} onChange={(e) => up({ qty: e.target.value })} />
                <input className="input min-w-0 flex-1 px-3" aria-label={`Satuan bahan ${i + 1}`} placeholder="ml" maxLength={12} value={x.unit} onChange={(e) => up({ unit: e.target.value })} />
                {drop}
              </div>
            );
          })}
          <button type="button" className="btn btn-quiet" onClick={() => setItems([...items, { name: "", qty: "", unit: "" }])}><Plus size={20} aria-hidden /> Tambah bahan</button>
        </section>
      )}
      {sections.map((s, i) => {
        const { up, drop } = at(sections, setSections, i, "bagian");
        return (
          <section key={i} className="card space-y-3">
            <div className="flex gap-2"><input className="input min-w-0 flex-1 font-bold" aria-label={`Judul bagian ${i + 1}`} placeholder="Judul bagian" maxLength={160} value={s.title} onChange={(e) => up({ title: e.target.value })} />{drop}</div>
            <Field label="Isi" hint="Satu baris satu langkah. Keterangan kecil ditulis setelah tanda | di baris yang sama.">
              <textarea className="input py-3" rows={Math.min(14, Math.max(4, s.text.split("\n").length + 1))} value={s.text} onChange={(e) => up({ text: e.target.value })} />
            </Field>
          </section>
        );
      })}
      <button type="button" className="btn btn-quiet" onClick={() => setSections([...sections, { title: "", text: "" }])}><Plus size={20} aria-hidden /> Tambah bagian</button>
      <section className="card space-y-4">
        <Field label="Catatan"><textarea className="input py-3" rows={2} maxLength={1000} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} /></Field>
        {(needReason || removing) && (
          <Field label={removing ? "Kenapa dihapus?" : "Apa alasan perubahannya?"} hint="Tersimpan di riwayat bersama namamu.">
            <input className="input" required maxLength={200} value={f.reason} onChange={(e) => setF({ ...f, reason: e.target.value })} />
          </Field>
        )}
        {error && <Notice>{error}</Notice>}
        {removing ? (
          <div className="flex flex-wrap gap-3">
            <button type="button" className="btn btn-danger" disabled={busy || !f.reason.trim()} onClick={() => void run(remove)}>Yakin hapus</button>
            <button type="button" className="btn btn-quiet" onClick={() => setRemoving(false)}>Batal hapus</button>
          </div>
        ) : (
          <div className="flex flex-wrap gap-3">
            <button className="btn btn-main" disabled={busy || !f.title.trim() || (needReason && !f.reason.trim())}>Simpan</button>
            <button type="button" className="btn btn-quiet" onClick={onClose}>Batal</button>
            {doc && <button type="button" className="btn text-brick underline" onClick={() => setRemoving(true)}>Hapus dokumen ini</button>}
          </div>
        )}
      </section>
    </form>
  );
}
