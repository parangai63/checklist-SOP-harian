// Cek keliling dan refill. Potongannya juga dipakai di halaman area (dari QR).

import { useState } from "react";
import { Check } from "lucide-react";
import { api, type PatrolCheck, type RefillArea, type RoundsPage } from "../api";
import { Dialog, Field, LoadState, Notice, PageHead, Tag, tanggal, useAction, useLoad, type Tone } from "../components/ui";
import { DeleteButton } from "./Stok";

type Act = (fn: () => Promise<unknown>) => void;
type Target = { area: string; label: string; slot: number | null };
const STATUS: Record<RoundsPage["rounds"][number]["status"], { label: string; tone: Tone }> = {
  done: { label: "Selesai", tone: "ok" }, soon: { label: "Nanti", tone: "plain" }, open: { label: "Waktunya cek", tone: "wait" },
  late: { label: "Terlambat", tone: "bad" }, missed: { label: "Terlewat", tone: "bad" },
};
const findingText = (c: PatrolCheck) => [...c.issues, c.note].filter(Boolean).join(", ");

/** Data, tindakan, dan dialog temuan yang sama untuk halaman keliling dan halaman area. */
function useRounds() {
  const { data, error, reload } = useLoad(api.rounds, { every: 20 });
  const { busy, error: actionError, run } = useAction();
  const [target, setTarget] = useState<Target>();
  const act: Act = (fn) => void run(async () => { try { await fn(); } finally { await reload(); } });
  const dialog = target && data && (
    <FindingDialog t={target} issues={data.issues[target.area]} onClose={() => setTarget(undefined)} onSaved={async () => { setTarget(undefined); await reload(); }} />
  );
  return { data, error, reload, busy, actionError, act, setTarget, dialog };
}

export default function KelilingPage() {
  const { data, error, reload, busy, actionError, act, setTarget, dialog } = useRounds();
  const [shift, setShift] = useState("");
  if (!data) return <><PageHead title="Keliling dan refill" back="/" /><LoadState error={error} retry={reload} /></>;
  const refill = data.refill.find((r) => r.shift === shift) ?? data.refill[data.refill.length - 1];
  return (
    <div className="space-y-6">
      <PageHead title="Keliling dan refill" back="/" />
      {!data.onDuty && <Notice tone="wait">{data.reviewer ? "Kamu belum absen masuk. Hasil cek bisa dilihat, dan temuan bisa ditandai sudah dibenahi." : "Absen masuk dulu untuk mengisi."}</Notice>}
      {(actionError || error) && <Notice>{actionError || error}</Notice>}
      <Findings list={data.findings} today={data.bizDate} canFix={data.canFix} reload={reload} />

      <section className="space-y-3">
        <h2 className="text-xl">Jadwal hari ini</h2>
        {!data.rounds.length && <p className="card text-muted">Tidak ada jadwal keliling hari ini.</p>}
        {data.rounds.map((r) => (
          <details key={`${r.slot}-${r.status}`} className="rounded-2xl border border-line bg-surface" open={r.status === "open" || r.status === "late"}>
            <summary className="flex min-h-16 cursor-pointer items-center justify-between gap-3 px-5 py-3">
              <span>
                <span className="block text-lg font-bold">{r.time}</span>
                <span className="block text-sm text-muted">{r.done} dari {r.total} area{(r.status === "open" || r.status === "late") && `, isi sebelum ${r.status === "open" ? r.onTime : r.until}`}</span>
              </span>
              <span className="shrink-0"><Tag tone={STATUS[r.status].tone}>{STATUS[r.status].label}</Tag></span>
            </summary>
            <ul className="divide-y divide-line border-t border-line">
              {r.areas.map((a) => (
                <li key={a.area} className="px-5 py-4">
                  <CheckRow title={a.label} check={a.check} canFill={a.canFill} empty={a.status === "missed" ? "Terlewat. Head bisa mengisi susulan." : a.status === "soon" ? `Dibuka jam ${r.time}.` : "Belum dicek."}
                    busy={busy} onOk={() => act(() => api.addRound({ area: a.area, slot: r.slot, ok: true }))} onFinding={() => setTarget({ area: a.area, label: a.label, slot: r.slot })} reload={reload} />
                </li>
              ))}
            </ul>
          </details>
        ))}
      </section>

      {data.headChecks.map((h) => <HeadCheck key={h.area} h={h} busy={busy} act={act} setTarget={setTarget} reload={reload} />)}

      {refill && (
        <section className="space-y-3">
          <h2 className="text-xl">Refill shift {refill.label.toLowerCase()}</h2>
          <p className="text-muted">Boleh diisi saat sisa sekitar 3/4. Wajib diisi saat sisa sekitar setengah. Ketuk barang yang baru kamu isi.</p>
          {data.refill.length > 1 && (
            <div className="flex gap-2">{data.refill.map((r) => <button key={r.shift} aria-pressed={r === refill} className={`btn ${r === refill ? "bg-espresso text-paper" : "btn-quiet"}`} onClick={() => setShift(r.shift)}>{r.label}</button>)}</div>
          )}
          {refill.areas.map((a) => <RefillCard key={a.area} a={a} shift={refill.shift} canFill={refill.canFill} busy={busy} act={act} />)}
        </section>
      )}
      {dialog}
    </div>
  );
}

/** Di halaman area: temuan terbuka, keliling yang waktunya sekarang, dan papan refill area itu. */
export function AreaRounds({ area, shift }: { area: string; shift: string }) {
  const { data, reload, busy, actionError, act, setTarget, dialog } = useRounds();
  if (!data) return null;
  const due = data.rounds.flatMap((r) => r.areas.filter((a) => a.area === area && a.canFill && a.status !== "missed").map((a) => ({ ...a, slot: r.slot, time: r.time })));
  const refill = data.refill.find((r) => r.shift === shift);
  const board = refill?.areas.find((a) => a.area === area);
  const head = data.headChecks.find((h) => h.area === area && h.canFill);
  return (
    <div className="space-y-4 empty:hidden">
      {actionError && <Notice>{actionError}</Notice>}
      <Findings list={data.findings.filter((f) => f.area === area)} today={data.bizDate} canFix={data.canFix} reload={reload} />
      {due.map((a) => (
        <section key={a.slot} className="card">
          <CheckRow title={`Cek keliling ${a.time}`} check={null} canFill empty="Lihat keadaan area ini sekarang." busy={busy} reload={reload}
            onOk={() => act(() => api.addRound({ area, slot: a.slot, ok: true }))} onFinding={() => setTarget({ area, label: a.label, slot: a.slot })} />
        </section>
      ))}
      {head && <HeadCheck h={head} busy={busy} act={act} setTarget={setTarget} reload={reload} />}
      {board && refill && <RefillCard a={board} shift={shift} canFill={refill.canFill} busy={busy} act={act} title="Refill" />}
      {dialog}
    </div>
  );
}

function CheckRow({ title, check, canFill, empty, busy, onOk, onFinding, reload }: {
  title: string; check: PatrolCheck | null; canFill: boolean; empty: string; busy: boolean; onOk: () => void; onFinding: () => void; reload: () => Promise<void>;
}) {
  return (
    <div className="space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-bold">{title}</h3>
          {check ? <CheckInfo c={check} /> : <p className="text-sm text-muted">{empty}</p>}
        </div>
        {check?.canDelete && <DeleteButton label={`Hapus cek ${title}`} action={async () => { await api.cancelRound(check.id); await reload(); }} />}
      </div>
      {canFill && (
        <div className="grid grid-cols-2 gap-3">
          <button className="btn btn-main" disabled={busy} onClick={onOk}>Semua rapi</button>
          <button className="btn btn-quiet" disabled={busy} onClick={onFinding}>Ada temuan</button>
        </div>
      )}
    </div>
  );
}

function CheckInfo({ c }: { c: PatrolCheck }) {
  return (
    <>
      {c.ok ? <p className="font-semibold text-leaf">Rapi</p> : <p className={`break-words font-semibold ${c.fixedAt ? "" : "text-brick"}`}>{findingText(c)}</p>}
      <p className="text-sm text-muted">{c.by}, {c.at}{c.late && ", telat"}{c.fixedAt && `. Dibenahi ${c.fixedBy}, ${c.fixedAt}`}</p>
    </>
  );
}

function HeadCheck({ h, busy, act, setTarget, reload }: { h: RoundsPage["headChecks"][number]; busy: boolean; act: Act; setTarget: (t: Target) => void; reload: () => Promise<void> }) {
  const enough = h.checks.length >= h.minimum;
  return (
    <section className="card space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl">Cek {h.label.toLowerCase()} oleh head</h2>
        <Tag tone={enough ? "ok" : "wait"}>{h.checks.length} dari {h.minimum}</Tag>
      </div>
      <p className="text-sm text-muted">Minimal {h.minimum} kali di shift {h.shiftLabel.toLowerCase()}, waktunya bebas.</p>
      {h.checks.length > 0 && (
        <ul className="divide-y divide-line">
          {h.checks.map((c) => (
            <li key={c.id} className="flex items-start justify-between gap-3 py-3">
              <div className="min-w-0"><CheckInfo c={c} /></div>
              {c.canDelete && <DeleteButton label={`Hapus cek ${c.time}`} action={async () => { await api.cancelRound(c.id); await reload(); }} />}
            </li>
          ))}
        </ul>
      )}
      {h.canFill && (
        <div className="grid grid-cols-2 gap-3">
          <button className="btn btn-main" disabled={busy} onClick={() => act(() => api.addRound({ area: h.area, slot: null, ok: true }))}>Semua rapi</button>
          <button className="btn btn-quiet" disabled={busy} onClick={() => setTarget({ area: h.area, label: h.label, slot: null })}>Ada temuan</button>
        </div>
      )}
    </section>
  );
}

export function Findings({ list, today, canFix, reload }: { list: PatrolCheck[]; today: string; canFix: boolean; reload: () => Promise<void> }) {
  const { busy, error, run } = useAction();
  if (!list.length) return null;
  return (
    <section className="space-y-3">
      <h2 className="text-xl">Temuan belum dibenahi ({list.length})</h2>
      {error && <Notice>{error}</Notice>}
      {list.map((c) => (
        <article key={c.id} className="card space-y-3">
          <div>
            <h3 className="font-bold">{c.areaLabel}</h3>
            <p className="break-words font-semibold text-brick">{findingText(c)}</p>
            <p className="text-sm text-muted">Dicatat {c.by}, {c.bizDate !== today && `${tanggal(c.bizDate)} `}{c.at}</p>
          </div>
          {canFix && <button className="btn btn-main" disabled={busy} onClick={() => void run(async () => { try { await api.fixRound(c.id); } finally { await reload(); } })}>Sudah dibenahi</button>}
        </article>
      ))}
    </section>
  );
}

function RefillCard({ a, shift, canFill, busy, act, title }: { a: RefillArea; shift: string; canFill: boolean; busy: boolean; act: Act; title?: string }) {
  const set = (item: string, on: boolean) => act(() => api.setRefill({ area: a.area, shift, item, on }));
  return (
    <section className="card space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-lg font-bold">{title ?? a.label}</h3>
        <Tag tone={a.checked ? "ok" : "plain"}>{a.checked ? `Dicek ${a.checked.by}, ${a.checked.at}` : "Belum dicek"}</Tag>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {a.items.map((i) => (
          <button key={i.name} type="button" aria-pressed={!!i.filled} disabled={!canFill || busy} onClick={() => set(i.name, !i.filled)}
            className={`flex min-h-14 items-center justify-between gap-3 rounded-xl border-2 px-4 py-2 text-left ${i.filled ? "border-leaf bg-leaf-soft" : "border-line"}`}>
            <span className="min-w-0">
              <span className="block break-words font-semibold">{i.name}</span>
              {i.filled && <span className="block text-sm text-muted">Diisi {i.filled.by}, {i.filled.at}</span>}
            </span>
            {i.filled && <Check className="shrink-0 text-leaf" aria-hidden />}
          </button>
        ))}
      </div>
      {canFill && (a.checked
        ? <button className="btn w-full text-muted underline" disabled={busy} onClick={() => set("", false)}>Batalkan cek refill</button>
        : <button className="btn btn-main w-full" disabled={busy} onClick={() => set("", true)}>{a.items.some((i) => i.filled) ? "Sudah cek refill" : "Sudah dicek, semua masih cukup"}</button>)}
    </section>
  );
}

function FindingDialog({ t, issues, onClose, onSaved }: { t: Target; issues: string[]; onClose: () => void; onSaved: () => Promise<void> }) {
  const [pick, setPick] = useState<string[]>([]);
  const [note, setNote] = useState("");
  const { busy, error, run } = useAction();
  return (
    <Dialog title={`Temuan di ${t.label.toLowerCase()}`} onClose={onClose}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); void run(async () => { await api.addRound({ area: t.area, slot: t.slot, ok: false, issues: pick, note }); await onSaved(); }); }}>
        {issues.length > 0 && (
          <fieldset>
            <legend className="mb-2 font-semibold">Apa yang ditemukan?</legend>
            <div className="grid grid-cols-2 gap-2">
              {issues.map((i) => {
                const on = pick.includes(i);
                return <button key={i} type="button" aria-pressed={on} onClick={() => setPick(on ? pick.filter((x) => x !== i) : [...pick, i])} className={`min-h-14 rounded-xl border-2 px-3 py-2 text-left font-semibold leading-tight ${on ? "border-leaf bg-leaf-soft" : "border-line bg-surface"}`}>{i}</button>;
              })}
            </div>
          </fieldset>
        )}
        <Field label="Catatan" hint="Misalnya letaknya. Boleh dikosongkan kalau sudah memilih temuan.">
          <textarea className="input py-3" rows={2} maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} />
        </Field>
        {error && <Notice>{error}</Notice>}
        <button className="btn btn-main w-full" disabled={busy || (!pick.length && !note.trim())}>Simpan temuan</button>
      </form>
    </Dialog>
  );
}
