// Raport kedai untuk head dan admin, dan raport per orang. Staf membuka raportnya sendiri.

import { useState } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { api, type Raport, type Score } from "../api";
import { CopyReport } from "../components/CashForm";
import { Choice, Field, LoadState, Notice, PageHead, Tag, durasi, monthName, tanggal, useLoad, type Tone } from "../components/ui";
import { RUN_STATUS } from "../lib";

const KINDS = [{ id: "d", label: "Harian" }, { id: "w", label: "Mingguan" }, { id: "m", label: "Bulanan" }];
const BEFORE: Record<string, string> = { d: "hari sebelumnya", w: "minggu sebelumnya", m: "bulan sebelumnya" };
const title = (d: Raport) => (d.kind === "m" ? monthName(d.from.slice(0, 7)) : d.kind === "w" ? `${tanggal(d.from)} sampai ${tanggal(d.to)}` : tanggal(d.from));
const tone = (p: number | null): Tone => (p === null ? "plain" : p >= 85 ? "ok" : p >= 60 ? "wait" : "bad");
const pct = (p: number | null) => (p === null ? "Belum ada" : `${p}%`);
const parts = (s: Score) => [s.unsent > 0 && `${s.unsent} area belum dikirim`, s.late > 0 && `${s.late} terlambat`, s.returned > 0 && `${s.returned} kali dikembalikan`].filter(Boolean).join(", ");

export default function RaportPage() {
  const [period, setPeriod] = useState("d");
  const [date, setDate] = useState("");
  const [staffId, setStaff] = useState("");
  const { data, error, reload } = useLoad(() => api.raport({ period, date, staffId }), { key: `${period}|${date}|${staffId}` });
  const [people, setPeople] = useState<Raport["people"]>([]);
  if (data?.people.length && data.people.length !== people.length) setPeople(data.people);
  return (
    <div className="space-y-5">
      <PageHead title={people.length ? "Raport" : "Raport saya"} back="/lainnya" />
      <Choice label="Rentang" value={period} onChange={setPeriod} options={KINDS} />
      {people.length > 0 && (
        <Field label="Tampilkan">
          <select className="input" value={staffId} onChange={(e) => setStaff(e.target.value)}><option value="">Seluruh kedai</option>{people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
        </Field>
      )}
      {!data || error ? <LoadState error={error} retry={reload} /> : (
        <>
          <div className="flex items-center justify-between gap-3">
            <button className="btn btn-quiet px-3" aria-label="Sebelumnya" onClick={() => setDate(data.prev)}><ChevronLeft aria-hidden /></button>
            <p className="text-center text-lg font-bold">{title(data)}</p>
            <button className="btn btn-quiet px-3" aria-label="Berikutnya" disabled={!data.next} onClick={() => setDate(data.next!)}><ChevronRight aria-hidden /></button>
          </div>
          {data.shop && <Shop d={data} s={data.shop} />}
          {data.own && <Own d={data} o={data.own} />}
        </>
      )}
    </div>
  );
}

const Bar = ({ p }: { p: number | null }) => (
  <span className="block h-2 overflow-hidden rounded-full bg-sunk" aria-hidden><span className={`block h-full rounded-full ${{ ok: "bg-leaf", wait: "bg-gold", bad: "bg-brick", plain: "bg-line" }[tone(p)]}`} style={{ width: `${p ?? 0}%` }} /></span>
);

function ScoreRow({ name, s }: { name: string; s: Score }) {
  return (
    <li className="space-y-1.5 px-5 py-3">
      <div className="flex items-baseline justify-between gap-3"><span className="font-bold">{name}</span><span className="text-lg font-bold">{pct(s.percent)}</span></div>
      <Bar p={s.percent} />
      <p className="text-sm text-muted">{s.done} dari {s.total} tugas{parts(s) && `. ${parts(s)}`}</p>
    </li>
  );
}

function Shop({ d, s }: { d: Raport; s: NonNullable<Raport["shop"]> }) {
  const trend = s.percent !== null && s.before !== null ? s.percent - s.before : null;
  const none = s.cards.filter((c) => c.empty).map((c) => c.title.toLowerCase());
  return (
    <>
      <section className="card space-y-3">
        <h2 className="text-lg">Checklist selesai</h2>
        <p className="text-5xl font-bold tracking-tight">{s.percent === null ? "Belum ada" : `${s.percent}%`}</p>
        {s.percent !== null && <Bar p={s.percent} />}
        <p className="text-muted">
          {s.total ? `${s.done} dari ${s.total} tugas${parts(s) ? `. ${parts(s)}` : ""}.` : "Belum ada area yang jatuh tempo di rentang ini."}
          {trend !== null && ` ${trend === 0 ? "Sama seperti" : `${trend > 0 ? "Naik" : "Turun"} ${Math.abs(trend)} poin dari`} ${BEFORE[d.kind]}.`}
        </p>
        {s.unsentList.length > 0 && <div><h3 className="font-bold">Belum dikirim</h3><ul className="list-disc pl-5">{s.unsentList.map((x) => <li key={x}>{x}</li>)}</ul></div>}
      </section>

      <ul className="grid gap-3 sm:grid-cols-2">
        {s.cards.filter((c) => !c.empty).map((c) => (
          <li key={c.title}>
            <Link to={c.to} className="flex h-full flex-col gap-1 rounded-2xl border border-line bg-surface p-4 active:bg-line">
              <span className="flex items-center justify-between gap-2"><span className="font-semibold text-muted">{c.title}</span>{(c.tone === "bad" || c.tone === "wait") && <Tag tone={c.tone}>Perlu dicek</Tag>}</span>
              <span className="text-xl font-bold leading-tight">{c.value}</span>
              {c.detail && <span className="text-sm text-muted">{c.detail}.</span>}
            </Link>
          </li>
        ))}
      </ul>
      {none.length > 0 && <p className="text-muted">Tidak ada catatan untuk: {none.join(", ")}.</p>}

      {s.areas.length > 0 && <section className="space-y-3"><h2 className="text-xl">Per area</h2><ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">{s.areas.map((a) => <ScoreRow key={a.area} name={a.label} s={a} />)}</ul></section>}
      {d.kind !== "d" && s.days.length > 0 && <section className="space-y-3"><h2 className="text-xl">Per hari</h2><ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">{s.days.map((x) => <ScoreRow key={x.date} name={tanggal(x.date)} s={x} />)}</ul></section>}

      {s.team.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-xl">Per orang</h2>
          <p className="text-sm text-muted">Untuk melihat pola dan siapa yang butuh bantuan, bukan untuk membandingkan.</p>
          <div className="overflow-x-auto rounded-2xl border border-line bg-surface">
            <table className="w-full whitespace-nowrap text-left text-[15px]">
              <thead className="text-sm text-muted"><tr>{["Nama", "Hadir", "Jam kerja", "Telat", "Tugas", "Area", "Dikembalikan"].map((h, i) => <th key={h} scope="col" className={`py-3 font-semibold ${i ? "px-3 text-right" : "px-5"}`}>{h}</th>)}</tr></thead>
              <tbody className="divide-y divide-line border-t border-line">
                {s.team.map((p) => (
                  <tr key={p.id}>
                    <th scope="row" className="px-5 py-3 font-bold">{p.name}</th>
                    <td className="px-3 text-right tabular-nums">{p.days} hari</td><td className="px-3 text-right tabular-nums">{durasi(p.minutes)}</td>
                    {[p.late, p.ticks, p.areas, p.returned].map((n, i) => <td key={i} className="px-3 text-right tabular-nums">{n}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
      <CopyReport key={d.from + d.kind} text={shopText(d, s)} />
    </>
  );
}

const shopText = (d: Raport, s: NonNullable<Raport["shop"]>) => [
  `*Raport ${KINDS.find((k) => k.id === d.kind)!.label.toLowerCase()} Kopi Parang*`, title(d), "",
  `Checklist: ${pct(s.percent)}${s.total ? ` (${s.done} dari ${s.total} tugas)` : ""}`, ...(parts(s) ? [parts(s)] : []), "",
  ...s.cards.filter((c) => !c.empty).map((c) => `${c.title}: ${c.value}${c.detail ? `. ${c.detail}` : ""}`),
].join("\n");

const Stat = ({ name, value, note }: { name: string; value: string; note?: string }) => (
  <li className="rounded-2xl border border-line bg-surface p-4"><span className="block font-semibold text-muted">{name}</span><span className="block text-xl font-bold">{value}</span>{note && <span className="block text-sm text-muted">{note}</span>}</li>
);

function Own({ d, o }: { d: Raport; o: NonNullable<Raport["own"]> }) {
  return (
    <>
      <h2 className="text-xl">{d.person!.name}</h2>
      <ul className="grid gap-3 sm:grid-cols-2">
        <Stat name="Hadir" value={`${o.days} hari`} note={o.late ? `${o.late} kali telat masuk` : o.days ? "Selalu tepat waktu" : undefined} />
        <Stat name="Jam kerja" value={durasi(o.minutes)} note={o.open ? `${o.open} absen belum ada jam keluar, jadi belum dihitung` : o.attendance.some((a) => !a.out) ? "Hari ini dihitung setelah absen keluar" : undefined} />
        <Stat name="Tugas dicentang" value={`${o.ticks}`} />
        <Stat name="Area yang dipegang" value={`${o.areas}`} note={[o.lateAreas && `${o.lateAreas} terlambat dikirim`, o.returned && `${o.returned} kali dikembalikan`].filter(Boolean).join(", ") || undefined} />
      </ul>
      {o.others.length > 0 && <ul className="card space-y-1">{o.others.map((x) => <li key={x.title} className="flex justify-between gap-3"><span>{x.title}</span><span className="font-semibold">{x.detail}</span></li>)}</ul>}
      {!o.days && !o.areas && <Notice tone="wait">Belum ada catatan di rentang ini.</Notice>}
      {o.patterns && (
        <section className="card space-y-2">
          <h3 className="text-lg font-bold">Pola 30 hari terakhir</h3>
          {o.patterns.length
            ? <ul className="divide-y divide-line">{o.patterns.map((p) => <li key={p.title} className="py-2"><span className="block font-semibold">{p.title}, {p.dates.length} hari</span><span className="block text-sm text-muted">{p.dates.map((x) => tanggal(x)).join("; ")}</span></li>)}</ul>
            : <p>Tidak ada yang sering berulang.</p>}
          <p className="text-sm text-muted">Muncul kalau terjadi di 3 hari dalam satu minggu. Hanya head dan admin yang melihat ini. Pakai untuk menanyakan kendalanya, bukan untuk menilai.</p>
        </section>
      )}
      {o.attendance.length > 0 && (
        <details className="card" open={d.kind !== "m"}>
          <summary className="flex min-h-12 cursor-pointer items-center font-semibold">Kehadiran ({o.attendance.length})</summary>
          <ul className="divide-y divide-line">{o.attendance.map((a, i) => <li key={i} className="flex flex-wrap items-center justify-between gap-2 py-3"><span><span className="block font-semibold">{tanggal(a.date)}</span><span className="text-sm text-muted">{a.in} sampai {a.out ?? "belum keluar"}{a.minutes !== null && `, ${durasi(a.minutes)}`}</span></span>{a.late && <Tag tone="bad">Telat</Tag>}{a.autoOut && <Tag tone="wait">Keluar otomatis</Tag>}</li>)}</ul>
        </details>
      )}
      {o.runs.length > 0 && (
        <details className="card">
          <summary className="flex min-h-12 cursor-pointer items-center font-semibold">Area yang dipegang ({o.runs.length})</summary>
          <ul className="divide-y divide-line">{o.runs.map((r) => <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-3"><span><span className="block font-semibold">{r.title}</span><span className="text-sm text-muted">{tanggal(r.date)}{r.late && ", terlambat"}{r.returns > 0 && `, dikembalikan ${r.returns}x`}</span></span><Tag tone={RUN_STATUS[r.status].tone}>{RUN_STATUS[r.status].label}</Tag></li>)}</ul>
        </details>
      )}
    </>
  );
}
