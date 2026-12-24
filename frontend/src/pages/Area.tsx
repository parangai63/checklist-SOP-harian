// Mengerjakan satu area pada satu tahap: mulai, centang, beri alasan, kirim.

import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Check, X } from "lucide-react";
import { api, errorText, type RunTask, type TickInput } from "../api";
import { useMe } from "../context/Auth";
import { Dialog, LoadState, Notice, PageHead, Tag, useAction, useLoad } from "../components/ui";
import { CashForm, CashSummary, CopyReport, cashText } from "../components/CashForm";
import { enqueue, isOffline, useOffline, type TickJob } from "../offline";
import { AREA_LABEL, RUN_STATUS, STAGE_LABEL } from "../lib";
import { AreaRounds } from "./Keliling";

const REASONS = ["Bahan habis", "Alat rusak", "Kurang waktu", "Kurang orang", "Lupa"];
const SHIFT_STAGES: Record<string, string[]> = { pg: ["op", "cp"], sr: ["sw", "cl"], ksr: ["bk", "tk"] };

export default function AreaPage() {
  const me = useMe();
  const p = useParams();
  const def = { shift: p.shift!, stage: p.stage!, area: p.area! };
  const { data, error, reload } = useLoad(() => api.run(def), { key: JSON.stringify(def), every: 15 });
  const { busy, error: actionError, run: act } = useAction();
  const [sending, setSending] = useState<Record<string, TickInput>>({}); // centang yang sedang dikirim, tampil seketika
  const [tickError, setTickError] = useState("");
  const [skip, setSkip] = useState<RunTask>();
  const [early, setEarly] = useState(false);
  const [onlyLeft, setOnlyLeft] = useState(false);
  const [cashDirty, setCashDirty] = useState(false);
  const { jobs } = useOffline();
  const here = JSON.stringify(def);
  const queued = jobs.filter((j): j is TickJob => j.type === "tick" && j.staffId === me.id && JSON.stringify(j.run) === here);
  useEffect(() => {
    if (!queued.length) void reload(); // antrean terkirim: ambil keadaan server
  }, [queued.length, reload]);

  if (!data) return <><PageHead title="Checklist" back="/" /><LoadState error={error} retry={reload} /></>;
  const { run } = data;
  const mine = run?.ownerId === me.id;
  const frozen = run?.status === "submitted" || run?.status === "approved";
  const editable = !data.block && !frozen && (!!run || data.free);
  const tasks: RunTask[] = data.tasks.map((t) => {
    const s = sending[t.id] ?? queued.find((j) => j.taskId === t.id)?.change;
    return s ? { ...t, tick: s.status ? { done: s.status === "done", reason: s.reason ?? null, by: me.name, at: "" } : null } : t;
  });
  const left = tasks.filter((t) => !t.tick).length;
  const groups = [...new Set(tasks.map((t) => t.group))];
  const andReload = (fn: () => Promise<unknown>) =>
    act(async () => {
      try {
        await fn();
      } finally {
        await reload();
      }
    });

  const change = async (t: RunTask, c: TickInput) => {
    setSending((s) => ({ ...s, [t.id]: c }));
    setTickError("");
    try {
      let id = run?.id;
      if (!id) { // tugas pribadi dan rutin dimulai sendiri saat pertama dicentang
        await api.startRun(def);
        id = (await api.run(def)).run!.id;
      }
      await api.tick(id, t.id, c);
    } catch (e) {
      if (isOffline(e)) enqueue({ type: "tick", key: `${here}${t.id}`, staffId: me.id, label: `${data.title}: ${t.title}`, run: def, runId: run?.id, taskId: t.id, change: c });
      else setTickError(`"${t.title}" belum tersimpan. ${errorText(e)}`);
    }
    await reload();
    setSending(({ [t.id]: _, ...rest }) => rest);
  };

  return (
    <div className="space-y-4">
      <PageHead title={data.title} back="/" />
      {!data.free && (
        <nav aria-label="Tahap" className="flex gap-2">
          {SHIFT_STAGES[def.area === "ksr" ? "ksr" : def.shift]?.map((s) => (
            <Link key={s} replace to={`/tugas/${def.shift}/${s}/${def.area}`} aria-current={s === def.stage ? "page" : undefined}
              className={`btn ${s === def.stage ? "bg-espresso text-paper" : "btn-quiet"}`}>
              {STAGE_LABEL[s]}
            </Link>
          ))}
        </nav>
      )}
      <section className="card space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          {run && !data.free && <Tag tone={RUN_STATUS[run.status].tone}>{RUN_STATUS[run.status].label}</Tag>}
          {run?.early && <Tag tone="wait">Diisi lebih awal</Tag>}
          {run?.late && <Tag tone="bad">Terlambat dikirim</Tag>}
          <span className="font-semibold">{tasks.length - left} dari {tasks.length} tugas</span>
        </div>
        <p className="text-sm text-muted">
          Shift {data.shiftLabel.toLowerCase()}{data.due && `, batas kirim ${data.due}`}.
          {run && !data.free && ` Penanggung jawab ${run.ownerName}, mulai ${run.startedAt}.`}
          {run && run.helpers.length > 0 && !data.free && ` Dibantu ${run.helpers.join(", ")}.`}
        </p>
        {run?.status === "returned" && <Notice>Dikembalikan {run.reviewedBy}: {run.reviewNote}</Notice>}
        {run?.status === "submitted" && <Notice tone="wait">Dikirim jam {run.submittedAt}. Menunggu head memeriksa.</Notice>}
        {run?.status === "approved" && <Notice tone="ok">Disetujui {run.reviewedBy}{run.selfReview && !run.confirmedBy && ", menunggu konfirmasi admin"}.</Notice>}
        {data.block && <Notice tone="wait">{data.block}</Notice>}
        {data.handover && <Link to={`/serah-terima/${def.shift}`} className="btn btn-main w-full">Baca serah terima</Link>}
        {(actionError || error) && <Notice>{actionError || error}</Notice>}

        {!run && !data.free && !data.block && tasks.length > 0 && (early && data.opens ? (
          <div className="space-y-3">
            <Notice tone="wait">Tahap ini baru dibuka jam {data.opens}. Kalau tetap dimulai, akan tercatat diisi lebih awal.</Notice>
            <div className="flex flex-wrap gap-3">
              <button className="btn btn-main" disabled={busy} onClick={() => andReload(() => api.startRun(def))}>Tetap mulai</button>
              <button className="btn btn-quiet" onClick={() => setEarly(false)}>Batal</button>
            </div>
          </div>
        ) : (
          <button className="btn btn-main h-14 w-full text-lg" disabled={busy} onClick={() => (data.opens ? setEarly(true) : andReload(() => api.startRun(def)))}>
            Mulai mengerjakan
          </button>
        ))}
        {run && !mine && !data.free && editable && (
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-sm">Kamu bisa ikut mencentang. Namamu tercatat sebagai pembantu.</p>
            {data.isHead && <button className="btn btn-quiet" disabled={busy} onClick={() => andReload(() => api.takeOver(run.id))}>Ambil alih area ini</button>}
          </div>
        )}
        {run && mine && !data.free && editable && run.status === "working" && tasks.length === left && !run.cash && (
          <button className="btn btn-quiet" disabled={busy} onClick={() => andReload(() => api.cancelRun(run.id))}>Salah tekan, batalkan mulai</button>
        )}
      </section>

      {data.stockReminder && !data.block && (
        <section className="card space-y-3">
          <p className="font-semibold">Sisa stok prepare belum diisi.</p>
          <p className="text-sm text-muted">Hitung sebelum shift selesai, supaya shift berikutnya tahu apa yang perlu dibuat.</p>
          <Link to="/stok" className="btn btn-quiet">Isi stok prepare</Link>
        </section>
      )}

      {run && data.cashSetup && (editable && mine
        ? <CashForm key={run.cash?.version ?? 0} run={run} setup={data.cashSetup} onSaved={reload} onDirty={setCashDirty} />
        : run.cash && <section className="card"><CashSummary stage={def.stage} c={run.cash} /></section>)}
      {run?.cash && def.stage === "tk" && !cashDirty && run.cash.diff !== null && data.cashSetup && <CopyReport text={cashText(run, run.cash, data.cashSetup.supplies)} />}

      {!data.free && <Link to={`/dokumen/sop?cari=${encodeURIComponent(AREA_LABEL[def.area].replace("Umum: ", ""))}`} className="btn btn-quiet">Buka SOP</Link>}

      {editable && left > 0 && left < tasks.length && (
        <label className="flex min-h-12 cursor-pointer items-center gap-3 font-semibold">
          <input type="checkbox" className="h-6 w-6 accent-leaf" checked={onlyLeft} onChange={(e) => setOnlyLeft(e.target.checked)} /> Tampilkan yang belum saja ({left})
        </label>
      )}

      {groups.map((g) => {
        const list = tasks.filter((t) => t.group === g && (!onlyLeft || !t.tick));
        if (!list.length) return null;
        return (
          <section key={g}>
            <h2 className="mb-2 text-lg">{g}</h2>
            <ul className="divide-y divide-line overflow-hidden glass rounded-2xl">
              {list.map((t) => (
                <TaskRow key={t.id} t={t} editable={editable} busy={!!sending[t.id]} queued={queued.some((j) => j.taskId === t.id)} onToggle={() => void change(t, { status: t.tick?.done ? "" : "done" })} onSkip={() => setSkip(t)} />
              ))}
            </ul>
          </section>
        );
      })}

      {tickError && <div className="sticky bottom-[calc(6rem+env(safe-area-inset-bottom))] z-10 lg:bottom-4"><Notice>{tickError}</Notice></div>}

      {run && mine && editable && !data.free && (
        <section className="card space-y-3">
          {left > 0 && <p className="font-medium">{left} tugas belum dicentang atau belum diberi alasan.</p>}
          {queued.length > 0 && <p className="font-medium">{queued.length} centang menunggu sinyal. Bisa dikirim setelah tersambung.</p>}
          {cashDirty && <p className="font-medium">Simpan isian kasir dulu sebelum mengirim.</p>}
          <button className="btn btn-main h-14 w-full text-lg" disabled={busy || cashDirty || left > 0 || queued.length > 0 || Object.keys(sending).length > 0} onClick={() => andReload(() => api.submitRun(run.id))}>
            {run.status === "returned" ? "Kirim ulang" : "Kirim untuk diperiksa"}
          </button>
        </section>
      )}
      {!data.free && !data.block && <AreaRounds area={def.area} shift={def.shift} />}
      {frozen && <Link to="/" className="btn btn-main w-full">Ke daftar area</Link>}

      {skip && <SkipDialog task={skip} onClose={() => setSkip(undefined)} onPick={(c) => { setSkip(undefined); void change(skip, c); }} />}
    </div>
  );
}

function TaskRow({ t, editable, busy, queued, onToggle, onSkip }: { t: RunTask; editable: boolean; busy: boolean; queued: boolean; onToggle: () => void; onSkip: () => void }) {
  const done = !!t.tick?.done;
  const skipped = !!t.tick && !t.tick.done;
  return (
    <li className="flex items-stretch">
      <button
        type="button"
        role="checkbox"
        aria-checked={done}
        disabled={!editable || busy}
        onClick={onToggle}
        className="flex min-h-16 min-w-0 flex-1 items-center gap-4 px-4 py-3 text-left enabled:active:bg-sunk"
      >
        <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg border-2 ${done ? "border-leaf bg-leaf text-white" : skipped ? "border-brick bg-brick-soft text-brick" : "border-muted/60"}`}>
          {done ? <Check size={22} strokeWidth={3} aria-hidden /> : skipped ? <X size={20} strokeWidth={3} aria-hidden /> : null}
        </span>
        <span className="min-w-0">
          <span className={`block break-words font-semibold ${done ? "text-muted" : ""}`}>{t.title}</span>
          {t.hint && <span className="block break-words text-sm text-muted">{t.hint}</span>}
          {skipped && <span className="block text-sm font-semibold text-brick">Tidak dikerjakan: {t.tick!.reason}</span>}
          {t.tick && <span className="block text-sm text-muted">{busy ? "Menyimpan…" : queued ? "Menunggu sinyal" : `${t.tick.by}, ${t.tick.at}`}</span>}
        </span>
      </button>
      {editable && !done && (
        <button type="button" disabled={busy} onClick={onSkip} className="w-20 shrink-0 border-l border-line px-2 text-sm font-semibold text-muted active:bg-sunk">
          {skipped ? "Ubah" : "Tidak bisa"}
        </button>
      )}
    </li>
  );
}

function SkipDialog({ task, onClose, onPick }: { task: RunTask; onClose: () => void; onPick: (c: TickInput) => void }) {
  const [other, setOther] = useState("");
  return (
    <Dialog title="Kenapa tidak dikerjakan?" onClose={onClose}>
      <p className="mb-4 text-muted">{task.title}</p>
      <div className="grid grid-cols-2 gap-3">
        {REASONS.map((r) => <button key={r} className="btn btn-quiet" onClick={() => onPick({ status: "skipped", reason: r })}>{r}</button>)}
      </div>
      <form
        className="mt-4 flex gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (other.trim()) onPick({ status: "skipped", reason: other.trim() });
        }}
      >
        <input className="input" aria-label="Alasan lain" placeholder="Alasan lain" maxLength={160} value={other} onChange={(e) => setOther(e.target.value)} />
        <button className="btn btn-main" disabled={!other.trim()}>Simpan</button>
      </form>
      {task.tick && <button className="btn btn-quiet mt-4 w-full" onClick={() => onPick({ status: "" })}>Kosongkan lagi</button>}
    </Dialog>
  );
}
