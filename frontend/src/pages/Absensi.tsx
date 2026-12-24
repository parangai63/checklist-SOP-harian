import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { api, type Attendance } from "../api";
import { useMe } from "../context/Auth";
import { CopyTable } from "../components/CopyTable";
import { ExcelButton } from "../components/ExcelButton";
import { Choice, Dialog, Field, LoadState, Notice, PageHead, Tag, durasi, monthName, shiftMonth, tanggal, thisMonth, today, useAction, useLoad } from "../components/ui";
import { presenceText } from "../lib";

/** Sejak tanggal 29, siklus bulan berikutnya sudah berjalan. */
const thisCycle = () => shiftMonth(thisMonth(), Number(today().slice(8)) >= 29 ? 1 : 0);

export default function AbsensiPage() {
  const me = useMe();
  const [month, setMonth] = useState(thisMonth);
  const [staffId, setStaffId] = useState("");
  const [cycle, setCycle] = useState(false);
  const { data, error, reload } = useLoad(() => api.attendance(month, staffId, cycle), { key: `${month}|${staffId}|${cycle}` });
  const last = cycle ? thisCycle() : thisMonth();
  const [fix, setFix] = useState<Attendance>();
  return (
    <div className="space-y-5">
      <PageHead title="Absensi" back="/lainnya" />
      <Choice label="Hitungan" value={cycle ? "c" : "m"} onChange={(v) => { setCycle(v === "c"); setMonth(v === "c" ? thisCycle() : thisMonth()); }} options={[{ id: "m", label: "Per bulan", hint: "Tanggal 1 sampai akhir" }, { id: "c", label: "Siklus gaji", hint: "Tanggal 29 sampai 28" }]} />
      <div className="flex items-center justify-between gap-3">
        <button className="btn btn-quiet px-3" aria-label="Bulan sebelumnya" onClick={() => setMonth(shiftMonth(month, -1))}><ChevronLeft aria-hidden /></button>
        <p className="text-center text-lg font-bold">{monthName(month)}{cycle && data && <span className="block text-sm font-normal text-muted">{tanggal(data.from)} sampai {tanggal(data.to)}</span>}</p>
        <button className="btn btn-quiet px-3" aria-label="Bulan berikutnya" disabled={month >= last} onClick={() => setMonth(shiftMonth(month, 1))}><ChevronRight aria-hidden /></button>
      </div>
      {!data || error ? (
        <LoadState error={error} retry={reload} />
      ) : (
        <>
          {data.canFix && (
            <Field label="Tampilkan">
              <select className="input" value={staffId} onChange={(e) => setStaffId(e.target.value)}>
                <option value="">Semua staf</option>
                {data.staff.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </Field>
          )}
          {data.rows.length > 0 && (
            <ExcelButton
              name={`absensi-${cycle ? "siklus-" : ""}${month}${staffId ? `-${(data.staff.find((s) => s.id === staffId)?.name ?? "staf").toLowerCase().replace(/[^a-z0-9]+/g, "-")}` : ""}`}
              load={() => api.attendanceExcel(month, staffId, cycle)}
            />
          )}
          {!data.rows.length && <p className="card text-muted">Belum ada absensi di rentang ini.</p>}
          {data.summary.length > 0 && (
            <ul className="grid gap-3 sm:grid-cols-2">
              {data.summary.map((s) => (
                <li key={s.staffId} className="card">
                  <p className="font-bold">{s.name}</p>
                  <p className="text-2xl font-bold">{durasi(s.minutes)}</p>
                  <p className="text-sm text-muted">{s.days} hari kerja{s.late > 0 && `, ${s.late} kali telat`}</p>
                  {s.open > 0 && <p className="text-sm font-medium text-gold">{s.open} absen belum ada jam keluar, jadi belum dihitung.</p>}
                  {s.check > 0 && <p className="text-sm font-medium text-gold">{s.check} absen belum dikonfirmasi lokasinya.</p>}
                </li>
              ))}
            </ul>
          )}
          {data.canFix && data.summary.length > 0 && (
            <CopyTable hint="Hanya hari dan jam. Hitungan gaji tidak dibuat di aplikasi ini." rows={[
              [cycle ? "Siklus" : "Bulan", "Nama", "Hari kerja", "Total jam", "Total menit", "Telat", "Belum ada jam keluar"],
              ...data.summary.map((s) => [cycle ? `${data.from} sampai ${data.to}` : monthName(month), s.name, String(s.days), durasi(s.minutes), String(s.minutes), String(s.late), String(s.open)]),
            ]} />
          )}
          {data.rows.length > 0 && (
            <ul className="divide-y divide-line overflow-hidden glass rounded-2xl">
              {data.rows.map((a) => (
                <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                  <div className="min-w-0 space-y-1">
                    <p className="font-bold">{tanggal(a.bizDate)}{data.canFix && `, ${a.name}`}</p>
                    <p>{a.clockIn} sampai {a.clockOut ?? "belum keluar"}{a.minutes !== null && ` (${durasi(a.minutes)})`}</p>
                    <p className="text-sm text-muted">{a.job}, {a.position}. {presenceText(a)}.{a.checkedBy && ` Dikonfirmasi ${a.checkedBy}.`}</p>
                    {a.fixNote && <p className="text-sm text-muted">Diperbaiki: {a.fixNote}</p>}
                    <p className="flex flex-wrap gap-2 empty:hidden">
                      {a.late && <Tag tone="bad">Telat</Tag>}
                      {a.autoOut && <Tag tone="wait">Keluar otomatis</Tag>}
                      {a.forgotOut && <Tag tone="bad">Lupa absen keluar</Tag>}
                      {a.needsCheck && <Tag tone="wait">Lokasi belum dikonfirmasi</Tag>}
                      {a.extend === "ok" && <Tag tone="ok">Lanjut sore</Tag>}
                    </p>
                  </div>
                  {data.canFix && a.staffId !== me.id && <button className="btn btn-quiet" onClick={() => setFix(a)}>Perbaiki</button>}
                </li>
              ))}
            </ul>
          )}
        </>
      )}
      {fix && <FixDialog a={fix} onClose={() => setFix(undefined)} onDone={() => { setFix(undefined); void reload(); }} />}
    </div>
  );
}

function FixDialog({ a, onClose, onDone }: { a: Attendance; onClose: () => void; onDone: () => void }) {
  const oldIn = a.clockIn.replace(".", ":");
  const oldOut = a.clockOut?.replace(".", ":") ?? "";
  const [clockIn, setIn] = useState(oldIn);
  const [clockOut, setOut] = useState(oldOut);
  const [reason, setReason] = useState("");
  const { busy, error, run } = useAction();
  return (
    <Dialog title={`Perbaiki absen ${a.name}`} onClose={onClose}>
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          void run(async () => {
            // Hanya kirim jam yang diubah, supaya detik aslinya tidak ikut hilang.
            await api.fixAttendance(a.id, { ...(clockIn !== oldIn ? { clockIn } : {}), ...(clockOut !== oldOut ? { clockOut } : {}), reason, version: a.version });
            onDone();
          });
        }}
      >
        <p className="text-muted">{tanggal(a.bizDate)}, {a.job}. Jam 00.00 sampai 02.59 dihitung lewat tengah malam di hari yang sama.</p>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Jam masuk"><input className="input" type="time" required value={clockIn} onChange={(e) => setIn(e.target.value)} /></Field>
          <Field label="Jam keluar"><input className="input" type="time" required={!!oldOut} value={clockOut} onChange={(e) => setOut(e.target.value)} /></Field>
        </div>
        <Field label="Alasan" hint="Terlihat oleh staf dan tercatat di riwayat.">
          <input className="input" required maxLength={120} value={reason} onChange={(e) => setReason(e.target.value)} />
        </Field>
        {error && <Notice>{error}</Notice>}
        <button className="btn btn-main w-full" disabled={busy || !reason.trim()}>Simpan</button>
      </form>
    </Dialog>
  );
}
