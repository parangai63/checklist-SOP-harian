import { useState } from "react";
import { Plus } from "lucide-react";
import { api, type Task } from "../api";
import { Dialog, Field, LoadState, Notice, PageHead, Tag, tanggal, useAction, useLoad } from "../components/ui";
import { AREA_LABEL, STAGE_LABEL } from "../lib";

const AREAS = ["bar", "gst", "km", "dpr", "hlm", "hd", "ksr", "pri"];
const STAGES: Record<string, string[]> = { ksr: ["bk", "tk"], pri: ["op", "sw", "cl"] };
const stagesOf = (area: string) => STAGES[area] ?? ["op", "cp", "sw", "cl", "ru"];
const day = (n: number) => new Date(Date.now() + 4 * 3600_000 + n * 86_400_000).toISOString().slice(0, 10); // hari kerja WIB

export default function KelolaTugasPage() {
  const { data, error, reload } = useLoad(api.tasks);
  const [area, setArea] = useState("bar");
  const [stage, setStage] = useState("op");
  const [edit, setEdit] = useState<Task | "new">();
  const list = data?.filter((t) => t.area === area && t.stage === stage) ?? [];
  const groups = [...new Set(list.map((t) => t.group))];
  return (
    <div className="space-y-5">
      <PageHead title="Daftar tugas" back="/lainnya" action={<button className="btn btn-main" disabled={!data} onClick={() => setEdit("new")}><Plus size={20} aria-hidden /> Tambah tugas</button>} />
      <div className="grid grid-cols-2 gap-3">
        <Field label="Area">
          <select className="input" value={area} onChange={(e) => { setArea(e.target.value); if (!stagesOf(e.target.value).includes(stage)) setStage(stagesOf(e.target.value)[0]); }}>
            {AREAS.map((a) => <option key={a} value={a}>{AREA_LABEL[a]}</option>)}
          </select>
        </Field>
        <Field label="Tahap">
          <select className="input" value={stage} onChange={(e) => setStage(e.target.value)}>
            {stagesOf(area).map((s) => <option key={s} value={s}>{STAGE_LABEL[s]}</option>)}
          </select>
        </Field>
      </div>
      {!data || error ? <LoadState error={error} retry={reload} /> : (
        <>
          <p className="text-muted">{list.length} tugas</p>
          {groups.map((g) => (
            <section key={g}>
              <h2 className="mb-2 text-lg">{g}</h2>
              <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
                {list.filter((t) => t.group === g).map((t) => (
                  <li key={t.id}>
                    <button className="flex min-h-14 w-full flex-wrap items-center justify-between gap-2 px-5 py-3 text-left hover:bg-sunk/50" onClick={() => setEdit(t)}>
                      <span className="min-w-0">
                        <span className="block font-semibold">{t.title}</span>
                        {t.hint && <span className="block text-sm text-muted">{t.hint}</span>}
                      </span>
                      <span className="flex flex-wrap gap-2">
                        {t.fromDate && t.fromDate > day(0) && <Tag tone="ok">Mulai {tanggal(t.fromDate)}</Tag>}
                        {t.toDate && <Tag tone="wait">Dihapus mulai {tanggal(t.toDate)}</Tag>}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </>
      )}
      {edit && <TaskForm task={edit === "new" ? undefined : edit} area={area} stage={stage} groups={groups} onClose={() => setEdit(undefined)} onDone={() => { setEdit(undefined); void reload(); }} />}
    </div>
  );
}

function TaskForm({ task, area, stage, groups, onClose, onDone }: { task?: Task; area: string; stage: string; groups: string[]; onClose: () => void; onDone: () => void }) {
  const [f, setF] = useState({ title: task?.title ?? "", hint: task?.hint ?? "", group: task?.group ?? groups[0] ?? "" });
  const [date, setDate] = useState(day(1));
  const { busy, error, run } = useAction();
  const save = (fn: () => Promise<unknown>) => void run(async () => { await fn(); onDone(); });
  const bind = (k: keyof typeof f) => ({ value: f[k], onChange: (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value }) });
  return (
    <Dialog title={task ? "Ubah tugas" : `Tambah tugas ${AREA_LABEL[area]}, ${STAGE_LABEL[stage]}`} onClose={onClose}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); save(() => (task ? api.updateTask(task.id, { ...f, version: task.version }) : api.createTask({ area, stage, ...f, date }))); }}>
        <Field label="Tugas"><input className="input" required maxLength={160} {...bind("title")} /></Field>
        <Field label="Petunjuk" hint="Boleh kosong."><input className="input" maxLength={240} {...bind("hint")} /></Field>
        <Field label="Kelompok">
          <input className="input" required maxLength={80} list="kelompok" {...bind("group")} />
          <datalist id="kelompok">{groups.map((g) => <option key={g} value={g} />)}</datalist>
        </Field>
        {!task && <Field label="Berlaku mulai"><input className="input" type="date" required min={day(0)} value={date} onChange={(e) => setDate(e.target.value)} /></Field>}
        {error && <Notice>{error}</Notice>}
        <button className="btn btn-main w-full" disabled={busy}>{task ? "Simpan" : "Tambah"}</button>
      </form>
      {task && (
        <div className="mt-5 space-y-3 border-t border-line pt-5">
          {task.toDate ? (
            <button className="btn btn-quiet w-full" disabled={busy} onClick={() => save(() => api.endTask(task.id, null, task.version))}>Batalkan penghapusan</button>
          ) : (
            <>
              <Field label="Hapus mulai" hint="Checklist hari sebelumnya tidak berubah."><input className="input" type="date" min={day(0)} value={date} onChange={(e) => setDate(e.target.value)} /></Field>
              <button className="btn btn-danger w-full" disabled={busy || !date} onClick={() => save(() => api.endTask(task.id, date, task.version))}>Hapus tugas</button>
            </>
          )}
        </div>
      )}
    </Dialog>
  );
}
