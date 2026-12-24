// Untuk head dan admin: yang menunggu keputusan, siapa yang hadir, dan kemajuan area.

import { useState } from "react";
import { Link } from "react-router-dom";
import { api, type Dashboard, type Run } from "../api";
import { Dialog, Field, LoadState, Notice, Tag, tanggal, useAction, useLoad } from "../components/ui";
import { CashSummary, rupiah } from "../components/CashForm";
import { SupplyCard, needText } from "./Stok";
import { EventsNow } from "./Info";
import { Findings } from "./Keliling";
import { dueText } from "./Maintenance";
import { ReportCard } from "./Laporan";
import { ReviewDiff } from "./Kasir";
import { RUN_STATUS, presenceText } from "../lib";

export default function DashboardPage() {
  const { data, error, reload } = useLoad(api.dashboard, { every: 20 });
  const { busy, error: actionError, run } = useAction();
  const [back, setBack] = useState<Run>();
  if (!data) return <LoadState error={error} retry={reload} />;
  const act = (fn: () => Promise<unknown>) =>
    void run(async () => {
      try {
        await fn();
      } finally {
        await reload();
      }
    });
  const todo = data.queue.length + data.selfReviews.length + data.attention.length + data.cashDiffs.length + data.purchases.length;
  return (
    <div className="space-y-6">
      <header>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-[28px] leading-tight">Dashboard</h1>
            <p className="text-muted">{tanggal(data.bizDate)}</p>
          </div>
          <Link to="/raport" className="btn btn-quiet">Buka raport</Link>
        </div>
        <nav aria-label="Lompat ke bagian" className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Jump to="keputusan" label="Perlu keputusan" n={todo} alert />
          <Jump to="kendala" label="Kendala" n={data.problems.length} alert />
          <Jump to="stok" label="Stok perlu dicek" n={data.supplies.length + data.stock.needs.length} alert />
          <Jump to="hadir" label="Hadir" n={data.present.length} />
        </nav>
      </header>
      {(actionError || error) && <Notice>{actionError || error}</Notice>}
      {data.dayNote && <Notice tone="wait">{data.dayNote.closed && "Kedai libur hari ini. "}{data.dayNote.note}</Notice>}
      {!data.placeSet && (
        <Notice tone="wait">
          Titik kedai belum diatur, jadi semua absen dari HP pribadi perlu dikonfirmasi.{" "}
          {data.isAdmin ? <Link className="underline" to="/lokasi">Atur titik kedai</Link> : "Minta admin mengaturnya."}
        </Notice>
      )}

      <section id="keputusan" className="scroll-mt-24 space-y-3">
        <h2 className="text-xl">Perlu keputusan{todo > 0 && ` (${todo})`}</h2>
        {!todo && <p className="card text-muted">Tidak ada yang menunggu.</p>}
        {data.queue.map((r) => (
          <article key={r.id} className="card space-y-3">
            <RunInfo r={r} today={data.bizDate} />
            {r.own && r.canReview && <p className="text-sm font-medium text-gold">Ini area yang kamu kerjakan sendiri.{!data.isAdmin && " Kalau disetujui, admin perlu mengonfirmasi."}</p>}
            {r.canReview ? (
              <div className="flex flex-wrap gap-3">
                <button className="btn btn-main" disabled={busy} onClick={() => act(() => api.reviewRun(r.id, true))}>Setujui</button>
                <button className="btn btn-quiet" disabled={busy} onClick={() => setBack(r)}>Kembalikan</button>
              </div>
            ) : (
              <p className="text-sm text-muted">Absen sebagai head di shift {r.shiftLabel.toLowerCase()} untuk menilainya.</p>
            )}
          </article>
        ))}
        {data.selfReviews.map((r) => (
          <article key={r.id} className="card space-y-3">
            <RunInfo r={r} today={data.bizDate} />
            <p className="text-sm font-medium text-gold">Disetujui {r.reviewedBy}, yang juga mengerjakannya.</p>
            <button className="btn btn-main" disabled={busy} onClick={() => act(() => api.confirmRun(r.id))}>Konfirmasi</button>
          </article>
        ))}
        {data.cashDiffs.map((r) => (
          <article key={`kas-${r.id}`} className="card space-y-3">
            <h3 className="text-lg font-bold">Selisih kas {r.shiftLabel.toLowerCase()}, {tanggal(r.bizDate)}</h3>
            <p className="text-[15px] text-muted">{r.title}. {r.ownerName}.</p>
            {r.cash && <CashSummary stage={r.stage} c={r.cash} />}
            {r.cash && <ReviewDiff r={{ id: r.id, cash: r.cash, own: r.own }} onDone={reload} />}
          </article>
        ))}
        {data.purchases.map((r) => <ReportCard key={r.id} r={r} today={data.bizDate} onDone={reload} />)}
        {data.attention.map((a) => <AttentionCard key={a.id} a={a} busy={busy} act={act} today={data.bizDate} />)}
      </section>

      <EventsNow list={data.events} today={data.bizDate} reload={reload} />

      {data.problems.length > 0 && (
        <section id="kendala" className="scroll-mt-24 space-y-3">
          <h2 className="text-xl">Kendala belum selesai ({data.problems.length})</h2>
          {data.problems.map((r) => <ReportCard key={r.id} r={r} today={data.bizDate} onDone={reload} />)}
        </section>
      )}

      <Findings list={data.rounds.findings} today={data.bizDate} canFix reload={reload} />
      {data.rounds.missed.length > 0 && <Notice tone="wait">Keliling terlewat: {data.rounds.missed.join(", ")}. <Link className="underline" to="/keliling">Buka keliling</Link></Notice>}

      {data.coffee.missing.length > 0 && <Notice tone="wait">Espresso belum dikalibrasi: {data.coffee.missing.join(", ")}.</Notice>}
      {data.coffee.noted.length > 0 && <Notice tone="wait">Ada catatan rasa: {data.coffee.noted.join(", ")}. <Link className="underline" to="/kalibrasi">Buka kalibrasi</Link></Notice>}
      {data.coffee.waiting.length > 0 && <Notice tone="wait">Kalibrasi belum dicicip rekan: {data.coffee.waiting.join(", ")}.</Notice>}
      {data.maintenance.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-xl">Maintenance ({data.maintenance.length})</h2>
          <div className="card space-y-3">
            <ul className="space-y-1">{data.maintenance.map((i) => <li key={i.id} className={i.state === "late" ? "text-brick" : ""}><span className="font-semibold">{i.name}</span>, jadwal {dueText(i)}</li>)}</ul>
            <Link to="/maintenance" className="btn btn-quiet">Buka maintenance</Link>
          </div>
        </section>
      )}

      {data.wallet.filled && data.wallet.low && <Notice tone="wait">Saldo dompet belanja tinggal {rupiah(data.wallet.balance)}. <Link className="underline" to="/laporan">Isi dompet</Link></Notice>}

      {(data.supplies.length > 0 || data.stock.needs.length > 0) && (
        <section id="stok" className="scroll-mt-24 space-y-3">
          <h2 className="text-xl">Stok perlu dicek</h2>
          {data.stock.needs.length > 0 && (
            <div className="card space-y-2">
              <ul className="space-y-1">{data.stock.needs.slice(0, 6).map((n) => <li key={n.id}><span className="font-semibold">{n.name}</span>: {needText(n)}</li>)}</ul>
              <Link to="/stok" className="btn btn-quiet">{data.stock.needs.length > 6 ? `Lihat semua (${data.stock.needs.length})` : "Buka stok prepare"}</Link>
            </div>
          )}
          {data.supplies.length > 0 && <ul className="grid gap-3 sm:grid-cols-2">{data.supplies.map((s) => <SupplyCard key={s.id} s={s} />)}</ul>}
        </section>
      )}

      <section id="hadir" className="scroll-mt-24 space-y-3">
        <h2 className="text-xl">Hadir hari ini ({data.present.length})</h2>
        {!data.present.length ? (
          <p className="card text-muted">Belum ada yang absen.</p>
        ) : (
          <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
            {data.present.map((a) => (
              <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3">
                <span>
                  <span className="block font-bold">{a.name}</span>
                  <span className="block text-sm text-muted">{a.job}, {a.position}</span>
                </span>
                <span className="flex flex-wrap items-center gap-2 text-[15px]">
                  {data.rounds.resting.includes(a.id) && <Tag tone="wait">Istirahat</Tag>}
                  {a.late && <Tag tone="bad">Telat</Tag>}
                  {a.autoOut && <Tag tone="wait">Lupa absen keluar</Tag>}
                  {a.clockIn}{a.clockOut ? ` sampai ${a.clockOut}` : ""}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {data.boards.map((b) => <Progress key={b.shift} b={b} />)}
      {back && <ReturnDialog r={back} onClose={() => setBack(undefined)} onDone={() => { setBack(undefined); void reload(); }} />}
    </div>
  );
}

/** Jumlah sekilas. Ditekan: layar turun ke bagiannya. Nol berarti tidak ada yang perlu dibuka. */
function Jump({ to, label, n, alert }: { to: string; label: string; n: number; alert?: boolean }) {
  return (
    <button
      type="button"
      disabled={!n}
      onClick={() => document.getElementById(to)?.scrollIntoView({ block: "start" })}
      className={`flex min-h-[72px] flex-col justify-center rounded-2xl border px-4 py-3 text-left ${n && alert ? "border-gold/40 bg-gold-soft text-gold" : "border-line bg-surface"} ${n ? "hover:border-leaf" : ""}`}
    >
      <span className="text-2xl font-bold leading-tight">{n}</span>
      <span className="text-sm font-semibold">{label}</span>
    </button>
  );
}

function RunInfo({ r, today }: { r: Run; today: string }) {
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-lg font-bold">{r.title}</h3>
        <span className="flex flex-wrap gap-2">
          {r.late && <Tag tone="bad">Terlambat</Tag>}
          {r.early && <Tag tone="wait">Diisi lebih awal</Tag>}
          {r.returns > 0 && <Tag tone="wait">Pernah dikembalikan {r.returns}x</Tag>}
        </span>
      </div>
      <p className="text-[15px] text-muted">
        Shift {r.shiftLabel.toLowerCase()}{r.bizDate !== today && `, ${tanggal(r.bizDate)}`}. {r.ownerName}{r.helpers.length > 0 && `, dibantu ${r.helpers.join(", ")}`}. Dikirim {r.submittedAt}.
      </p>
      <p className="font-semibold">{r.done} dari {r.total} tugas selesai</p>
      {r.cash && <CashSummary stage={r.stage} c={r.cash} />}
      {r.skipped.length > 0 && (
        <ul className="space-y-1 text-[15px]">
          {r.skipped.map((s, i) => <li key={i}><span className="font-semibold text-brick">{s.reason}:</span> {s.title}</li>)}
        </ul>
      )}
    </div>
  );
}

function AttentionCard({ a, busy, act, today }: { a: Dashboard["attention"][number]; busy: boolean; act: (fn: () => Promise<unknown>) => void; today: string }) {
  const extend = a.extend === "pending" && !a.clockOut;
  return (
    <article className="card space-y-3">
      <div>
        <h3 className="text-lg font-bold">{a.name}</h3>
        <p className="text-[15px] text-muted">{a.bizDate !== today && `${tanggal(a.bizDate)}, `}{a.job}, {a.position}, masuk {a.clockIn}</p>
      </div>
      {extend && (
        <>
          <p className="font-medium">Minta lanjut ke shift sore.</p>
          <div className="flex flex-wrap gap-3">
            <button className="btn btn-main" disabled={busy} onClick={() => act(() => api.decideExtend(a.id, true))}>Setujui lanjut</button>
            <button className="btn btn-quiet" disabled={busy} onClick={() => act(() => api.decideExtend(a.id, false))}>Tolak</button>
          </div>
        </>
      )}
      {a.needsCheck && (
        <>
          <p className="font-medium">{presenceText(a)}.</p>
          {a.own
            ? <p className="text-sm text-muted">Absenmu sendiri harus dikonfirmasi orang lain.</p>
            : <button className="btn btn-main" disabled={busy} onClick={() => act(() => api.confirmPresence(a.id))}>Benar ada di kedai</button>}
        </>
      )}
      {a.forgotOut && <p className="font-medium">Belum absen keluar. <Link className="text-leaf underline" to="/absensi">Isi jam keluarnya</Link></p>}
    </article>
  );
}

function Progress({ b }: { b: Dashboard["boards"][number] }) {
  return (
    <section className="space-y-3">
      <h2 className="text-xl">Area shift {b.label.toLowerCase()}</h2>
      <div className="overflow-x-auto rounded-2xl border border-line bg-surface">
        <table className="w-full text-left text-[15px]">
          <thead className="text-sm text-muted">
            <tr>
              <th scope="col" className="px-5 py-3 font-semibold">Area</th>
              {b.areas[0]?.stages.map((s) => <th key={s.stage} scope="col" className="px-3 py-3 font-semibold">{s.label}</th>)}
            </tr>
          </thead>
          <tbody className="divide-y divide-line border-t border-line">
            {b.areas.map((a) => (
              <tr key={a.area}>
                <th scope="row" className="px-5 py-3 font-bold">{a.label}{a.area === "ksr" && <span className="block text-sm font-normal text-muted">buka, tutup</span>}</th>
                {b.areas[0].stages.map(({ stage }, i) => {
                  const s = a.area === "ksr" ? a.stages[i] : a.stages.find((x) => x.stage === stage);
                  const st = s?.run && RUN_STATUS[s.run.status];
                  return (
                    <td key={stage} className="px-3 py-3">
                      {!s ? <span className="text-muted">Tidak ada</span> : s.run && st ? (
                        <><Tag tone={st.tone}>{st.label}</Tag><span className="mt-1 block text-sm text-muted">{s.run.done + s.run.skipped.length} dari {s.total}, {s.run.ownerName}</span></>
                      ) : <span className="text-muted">Belum</span>}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function ReturnDialog({ r, onClose, onDone }: { r: Run; onClose: () => void; onDone: () => void }) {
  const [note, setNote] = useState("");
  const { busy, error, run } = useAction();
  return (
    <Dialog title={`Kembalikan ${r.title}`} onClose={onClose}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); void run(async () => { await api.reviewRun(r.id, false, note); onDone(); }); }}>
        <Field label="Apa yang masih kurang?" hint="Catatan ini dibaca staf di layar area.">
          <textarea className="input py-3" rows={3} required maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} />
        </Field>
        {error && <Notice>{error}</Notice>}
        <button className="btn btn-main w-full" disabled={busy || !note.trim()}>Kembalikan</button>
      </form>
    </Dialog>
  );
}
