// Halaman utama staf: absen masuk dan keluar, lalu papan area shift yang sedang dijalani.

import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { api, type AreaBoard, type JobOption, type Progress, type Today } from "../api";
import { useAuth, useMe } from "../context/Auth";
import { Choice, Dialog, LoadState, Notice, Tag, tanggal, useAction, useLoad } from "../components/ui";
import { PinPad } from "../components/PinPad";
import { EventsNow } from "./Info";
import { RestCard } from "../components/RestCard";
import { AREA_LABEL, RUN_STATUS, readLocation } from "../lib";

/** Yang perlu dikerjakan dulu: dikembalikan, lalu tahap menurut jam. */
const pickStage = (a: AreaBoard) =>
  a.stages.find((s) => s.run?.status === "returned") ?? a.stages.find((s) => s.stage === a.current) ?? a.stages[a.stages.length - 1];

const OTHER_QR: Record<string, string> = { kal: "/kalibrasi", kop: "/dokumen/bean" };

export default function TugasPage() {
  const me = useMe();
  const { setMe } = useAuth();
  const { data, error, reload } = useLoad(api.today, { every: 20 });
  const reviewer = data?.reviewer ?? me.reviewer;
  // Menjadi atau selesai menjadi head pengganti: menu Dashboard ikut muncul atau hilang.
  useEffect(() => {
    if (reviewer !== me.reviewer) setMe({ reviewer });
  }, [reviewer, me.reviewer, setMe]);
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const [shiftPick, setShiftPick] = useState("");
  const area = params.get("area") ?? "";
  const boards = data?.boards ?? [];
  const board = boards.find((b) => b.shift === shiftPick) ?? boards[boards.length - 1];
  const target = area ? board?.areas.find((a) => a.area === area) : undefined;
  const targetPath = target && board ? `/tugas/${board.shift}/${pickStage(target).stage}/${area}` : "";

  // Datang dari QR area: langsung buka area itu setelah absen.
  useEffect(() => {
    if (targetPath) navigate(targetPath, { replace: true });
  }, [targetPath, navigate]);

  // QR kalibrasi dan QR kopi bukan checklist, jadi tidak perlu absen dulu.
  if (OTHER_QR[area]) return <Navigate to={OTHER_QR[area]} replace />;
  if (!data) return <LoadState error={error} retry={reload} />;
  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-[28px] leading-tight">Halo, {me.name}</h1>
        <p className="text-muted">{tanggal(data.bizDate)}</p>
      </header>
      {data.dayNote && <Notice tone="wait">{data.dayNote.closed && "Kedai libur hari ini. "}{data.dayNote.note}</Notice>}
      {error && <Notice>{error}</Notice>}
      <EventsNow list={data.events} today={data.bizDate} reload={reload} />
      {area && !data.duty && <Notice tone="wait">QR {AREA_LABEL[area] ?? "area"} terbaca. Absen masuk dulu, lalu areanya terbuka.</Notice>}
      {area && board && !target && (
        <div className="space-y-2">
          <Notice tone="wait">{area === "hd" ? "QR ini khusus head yang bertugas." : `Bagian ${AREA_LABEL[area] ?? "ini"} belum tersedia di versi ini.`}</Notice>
          <button className="btn btn-quiet" onClick={() => setParams({}, { replace: true })}>Tutup pesan</button>
        </div>
      )}

      {data.duty
        ? <DutyCard data={data} duty={data.duty} reload={reload} />
        : data.checkIn && <CheckIn options={data.checkIn} earlier={data.earlier} reload={reload} />}

      {data.duty && data.rounds.due && (
        <section className="card space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl">Waktunya cek keliling {data.rounds.due.time}</h2>
            {data.rounds.due.late && <Tag tone="bad">Terlambat</Tag>}
          </div>
          <p className="text-muted">Belum dicek: {data.rounds.due.areas.join(", ")}.</p>
          <Link to="/keliling" className="btn btn-main h-14 w-full text-lg">Mulai cek keliling</Link>
        </section>
      )}
      {data.duty && data.coffee.missing.length > 0 && (
        <section className="card space-y-3">
          <h2 className="text-xl">Espresso belum dikalibrasi</h2>
          <p className="text-muted">{data.coffee.missing.join(" dan ")}.</p>
          <Link to="/kalibrasi" className="btn btn-main h-14 w-full text-lg">Isi kalibrasi</Link>
        </section>
      )}
      {data.rest && <RestCard rest={data.rest} reload={reload} />}

      {board && (
        <>
          {boards.length > 1 && <Choice label="Shift" value={board.shift} options={boards.map((b) => ({ id: b.shift, label: b.label }))} onChange={setShiftPick} />}
          {board.locked && <Notice tone="wait">Shift {board.label.toLowerCase()} sudah ditutup. Isinya hanya bisa dilihat.</Notice>}
          {board.handover && (
            <section className="card space-y-3">
              <h2 className="text-xl">Baca serah terima dulu</h2>
              <p className="text-muted">Ada catatan dari shift {board.handover.label.toLowerCase()}, {tanggal(board.handover.bizDate)}. Checklist terbuka setelah kamu membacanya.</p>
              <Link to={`/serah-terima/${board.shift}`} className="btn btn-main h-14 w-full text-lg">Baca serah terima</Link>
            </section>
          )}
          <section className="space-y-3">
            <h2 className="text-xl">Area shift {board.label.toLowerCase()}</h2>
            <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {board.areas.map((a) => <AreaCard key={a.area} a={a} shift={board.shift} minutes={data.minutes} />)}
            </ul>
          </section>
          {data.learn && (
            <Link to={`/dokumen/learn?id=${encodeURIComponent(data.learn.id)}`} className="flex items-center justify-between gap-3 rounded-2xl bg-leaf-soft p-4">
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-leaf">Belajar kopi hari ini</span>
                <span className="block text-lg font-bold">{data.learn.title}</span>
                <span className="block text-sm">{data.learn.text}</span>
              </span>
              <ChevronRight className="shrink-0 text-leaf" aria-hidden />
            </Link>
          )}
          <section className="space-y-3">
            <h2 className="text-xl">Tugas lain</h2>
            <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              <FreeCard to={`/serah-terima/${board.shift}`} title="Serah terima" sub="Baca atau tulis catatan shift" />
              <FreeCard to="/keliling" title="Keliling dan refill" sub={data.rounds.findings ? `${data.rounds.findings} temuan belum dibenahi` : data.rounds.next ? `Keliling berikutnya ${data.rounds.next}` : "Cek area dan isi ulang perlengkapan"} />
              <FreeCard to="/kalibrasi" title="Kalibrasi" sub={data.coffee.noted.length ? `Ada catatan rasa: ${data.coffee.noted.join(", ")}` : data.coffee.waiting.length ? `Perlu dicicip: ${data.coffee.waiting.join(", ")}` : "Resep espresso dan filter hari ini"} />
              <FreeCard to="/dokumen/rm" title="Resep dan panduan" sub="Resep, SOP, beans, dan belajar kopi" />
              <FreeCard to="/maintenance" title="Maintenance" sub={data.maintenance.todo ? `Perlu dikerjakan: ${data.maintenance.names.join(", ")}${data.maintenance.todo > 3 ? `, dan ${data.maintenance.todo - 3} lagi` : ""}` : "Tidak ada yang jatuh tempo"} />
              <FreeCard to="/stok" title="Prepare dan stok" sub={!data.stock.counted ? "Stok belum pernah dihitung" : data.stock.needs ? `${data.stock.needs} bahan perlu dibuat` : "Semua bahan cukup"} />
              <FreeCard to="/info" title="Event dan pengumuman" sub={data.events.length ? `${data.events.length} perlu diperhatikan` : "Event, reservasi, dan task"} />
              <FreeCard to="/laporan" title="Laporan dan belanja" sub={data.reports.rejected ? `${data.reports.rejected} belanjamu ditolak, cek alasannya` : data.reports.problems ? `${data.reports.problems} kendala belum selesai` : "Belanja, kendala, barang rusak, waste"} />
              <FreeCard to={`/tugas/${board.shift}/pri/pri`} title="Tugas pribadi" p={board.personal} />
              {board.routine && <FreeCard to={`/tugas/${board.shift}/ru/all`} title="Rutin harian head" p={board.routine} />}
            </ul>
          </section>
        </>
      )}
    </div>
  );
}

function AreaCard({ a, shift, minutes }: { a: AreaBoard; shift: string; minutes: number }) {
  const s = pickStage(a);
  const filled = s.run ? s.run.done + s.run.skipped.length : 0;
  const st = s.run && RUN_STATUS[s.run.status];
  const note = s.run ? s.run.ownerName : minutes < s.opensMin ? `dibuka ${s.opens}` : s.due ? `batas ${s.due}` : "";
  return (
    <li>
      <Link to={`/tugas/${shift}/${s.stage}/${a.area}`} className="flex h-full flex-col justify-between gap-3 rounded-2xl border border-line bg-surface p-4 hover:border-leaf active:bg-line">
        <span className="flex items-start justify-between gap-2">
          <span>
            <span className="block text-lg font-bold leading-tight">{a.label}</span>
            <span className="block text-sm text-muted">{s.label}{note && `, ${note}`}</span>
          </span>
          <Tag tone={st?.tone}>{st?.label ?? "Belum"}</Tag>
        </span>
        <span className="space-y-1.5">
          <span className="block text-sm font-semibold">{filled} dari {s.total} tugas</span>
          <span className="block h-2 overflow-hidden rounded-full bg-sunk" aria-hidden>
            <span className="block h-full rounded-full bg-leaf" style={{ width: `${s.total ? Math.round((filled / s.total) * 100) : 0}%` }} />
          </span>
        </span>
      </Link>
    </li>
  );
}

const FreeCard = ({ to, title, p, sub }: { to: string; title: string; p?: Progress; sub?: string }) => (
  <li>
    <Link to={to} className="flex min-h-[72px] items-center justify-between gap-3 rounded-2xl border border-line bg-surface px-4 py-3 hover:border-leaf active:bg-line">
      <span>
        <span className="block font-bold">{title}</span>
        <span className="block text-sm text-muted">{p ? `${p.done} dari ${p.total} selesai` : sub}</span>
      </span>
      <ChevronRight className="shrink-0 text-muted" aria-hidden />
    </Link>
  </li>
);

function CheckIn({ options, earlier, reload }: { options: JobOption[]; earlier: Today["earlier"]; reload: () => Promise<void> }) {
  const me = useMe();
  const { busy, error, run } = useAction();
  const open = options.filter((o) => !o.block);
  // Pilihan awal: jam kerja terbuka yang mulainya paling akhir, misalnya Sore pada jam 14.45.
  const [pick, setPick] = useState("");
  const [pos, setPos] = useState("");
  const job = open.find((o) => o.id === pick) ?? open[open.length - 1];
  const position = job?.positions.some((p) => p.id === pos) ? pos : "";
  return (
    <section className="card space-y-5">
      <div>
        <h2 className="text-xl">Absen masuk</h2>
        {earlier.map((a) => (
          <p key={a.id} className="text-sm text-muted">
            Tadi {a.job}, {a.clockIn} sampai {a.clockOut}{a.autoOut && ", ditutup otomatis karena lupa absen keluar"}.
          </p>
        ))}
      </div>
      <Choice label="Jam kerja" value={job?.id ?? ""} onChange={setPick} options={options.map((o) => ({ id: o.id, label: o.label, hint: o.block || o.hours, disabled: !!o.block }))} />
      {!job ? (
        <Notice tone="wait">Belum ada jam kerja yang bisa dipilih sekarang.</Notice>
      ) : (
        <>
          <Choice label="Posisi hari ini" value={position} onChange={setPos} options={job.positions} />
          {job.late && <Notice tone="wait">Sudah lewat 15 menit dari jam masuk {job.label}, jadi akan ditandai telat.</Notice>}
          {!me.shopDevice && <p className="text-sm text-muted">Saat tombol ditekan, lokasimu dibaca sekali untuk memastikan kamu di kedai. Yang disimpan hanya jaraknya.</p>}
          {error && <Notice>{error}</Notice>}
          <button
            className="btn btn-main h-14 w-full text-lg"
            disabled={!position || busy}
            onClick={() => run(async () => {
              await api.checkIn({ jobHour: job.id, position, location: me.shopDevice ? null : await readLocation() });
              await reload();
            })}
          >
            {busy ? (me.shopDevice ? "Menyimpan…" : "Membaca lokasi…") : position ? "Absen masuk" : "Pilih posisi dulu"}
          </button>
        </>
      )}
    </section>
  );
}

function DutyCard({ data, duty: a, reload }: { data: Today; duty: NonNullable<Today["duty"]>; reload: () => Promise<void> }) {
  const me = useMe();
  const [open, setOpen] = useState<"out" | "cancel">();
  const extend = useAction();
  const { busy, error, run } = useAction();
  const unsent = data.boards
    .flatMap((b) => b.areas.flatMap((x) => x.stages.map((s) => s.run)))
    .flatMap((r) => (r && r.ownerId === me.id && (r.status === "working" || r.status === "returned") ? [r.title] : []));
  return (
    <section className="card space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-lg font-bold">{a.job}, {a.position}</p>
          <p className="text-sm text-muted">Masuk {a.clockIn}</p>
        </div>
        <button className="btn btn-quiet" onClick={() => setOpen("out")}>Absen keluar</button>
      </div>
      <div className="flex flex-wrap gap-2 empty:hidden">
        {a.late && <Tag tone="bad">Telat masuk</Tag>}
        {a.needsCheck && <Tag tone="wait">Lokasi menunggu konfirmasi head</Tag>}
        {a.extend === "pending" && <Tag tone="wait">Lanjut sore menunggu persetujuan</Tag>}
        {a.extend === "ok" && <Tag tone="ok">Lanjut sore disetujui {a.extendBy}</Tag>}
        {a.extend === "rejected" && <Tag tone="bad">Lanjut sore ditolak {a.extendBy}</Tag>}
      </div>
      {a.canExtend && (
        <button className="btn btn-quiet" disabled={extend.busy} onClick={() => extend.run(async () => { await api.requestExtend(); await reload(); })}>
          Ajukan lanjut ke sore
        </button>
      )}
      {extend.error && <Notice>{extend.error}</Notice>}
      {open && (
        <Dialog title={open === "out" ? "Absen keluar" : "Batalkan absen masuk"} onClose={() => setOpen(undefined)}>
          <div className="space-y-4">
            {open === "out" && unsent.length > 0 && <Notice tone="wait">Belum dikirim: {unsent.join("; ")}. Kirim dulu, atau minta head mengambil alih.</Notice>}
            {error && <Notice>{error}</Notice>}
            <PinPad
              label="Masukkan PIN"
              submitLabel={open === "out" ? "Absen keluar" : "Batalkan absen"}
              busy={busy}
              onSubmit={(pin) => void run(async () => {
                if (open === "out") await api.checkOut(pin, me.shopDevice ? null : await readLocation());
                else await api.cancelCheckIn(pin);
                setOpen(undefined);
                await reload();
              })}
            />
            {open === "out" && <button className="btn w-full text-muted underline" disabled={busy} onClick={() => setOpen("cancel")}>Salah pilih shift atau posisi?</button>}
          </div>
        </Dialog>
      )}
    </section>
  );
}
