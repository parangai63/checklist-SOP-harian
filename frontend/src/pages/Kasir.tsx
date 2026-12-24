import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { api, type CashRow } from "../api";
import { CashSummary } from "../components/CashForm";
import { ExcelButton } from "../components/ExcelButton";
import { Field, LoadState, Notice, PageHead, Tag, monthName, shiftMonth, tanggal, thisMonth, useAction, useLoad } from "../components/ui";
import { STAGE_LABEL } from "../lib";

export default function KasirPage() {
  const [month, setMonth] = useState(thisMonth);
  const { data, error, reload } = useLoad(() => api.cashReport(month), { key: month });
  return (
    <div className="space-y-5">
      <PageHead title="Laporan kasir" back="/lainnya" />
      <div className="flex items-center justify-between gap-3">
        <button className="btn btn-quiet px-3" aria-label="Bulan sebelumnya" onClick={() => setMonth(shiftMonth(month, -1))}><ChevronLeft aria-hidden /></button>
        <p className="text-lg font-bold">{monthName(month)}</p>
        <button className="btn btn-quiet px-3" aria-label="Bulan berikutnya" disabled={month >= thisMonth()} onClick={() => setMonth(shiftMonth(month, 1))}><ChevronRight aria-hidden /></button>
      </div>
      {!!data?.rows.length && !error && <ExcelButton name={`kasir-${month}`} load={() => api.excel("cash", month)} />}
      {!data || error ? <LoadState error={error} retry={reload} /> : !data.rows.length ? (
        <p className="card text-muted">Belum ada laporan kasir di bulan ini.</p>
      ) : data.rows.map((r) => (
        <article key={r.id} className="card space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg">{STAGE_LABEL[r.stage]} {r.shiftLabel.toLowerCase()}, {tanggal(r.bizDate)}</h2>
            <Tag tone={r.status === "approved" ? "ok" : "wait"}>{r.status === "approved" ? "Disetujui" : "Menunggu approval"}</Tag>
          </div>
          <p className="text-sm text-muted">{r.ownerName}</p>
          <CashSummary stage={r.stage} c={r.cash} />
          <ReviewDiff r={r} onDone={reload} />
        </article>
      ))}
    </div>
  );
}

/** Menandai selisih sudah dibaca dan dipahami. */
export function ReviewDiff({ r, onDone }: { r: Pick<CashRow, "id" | "cash" | "own">; onDone: () => Promise<void> }) {
  const [note, setNote] = useState("");
  const { busy, error, run } = useAction();
  if (!r.cash.diff || r.cash.reviewedBy) return null;
  if (r.own) return <p className="text-sm text-muted">Selisih kas yang kamu tutup sendiri harus ditinjau head lain atau admin.</p>;
  return (
    <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); void run(async () => { await api.reviewDiff(r.id, r.cash.diff!, note); await onDone(); }); }}>
      <Field label="Catatan tinjauan"><input className="input" placeholder="Boleh kosong" maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} /></Field>
      {error && <Notice>{error}</Notice>}
      <button className="btn btn-quiet" disabled={busy}>Tandai selisih sudah ditinjau</button>
    </form>
  );
}
