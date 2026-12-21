// Istirahat shift sore di halaman Tugas.

import { useState } from "react";
import { api, type RestPerson, type RestView } from "../api";
import { Notice, Tag, useAction } from "./ui";

const left = (p: RestPerson) => (p.left >= 0 ? `sisa ${p.left} menit` : `lewat ${-p.left} menit`);

export function RestCard({ rest, reload }: { rest: RestView; reload: () => Promise<void> }) {
  const { busy, error, run } = useAction();
  const [sure, setSure] = useState("");
  const { me } = rest;
  const act = (fn: () => Promise<unknown>) => void run(async () => { try { await fn(); setSure(""); } finally { await reload(); } });
  return (
    <section className="card space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl">Istirahat</h2>
        {me.state === "resting" && <Tag tone={me.left < 0 ? "bad" : "wait"}>{left(me)}</Tag>}
        {me.state === "done" && <Tag tone="ok">Sudah</Tag>}
      </div>
      {error && <Notice>{error}</Notice>}
      {me.state === "none" && (
        <>
          <p className="text-muted">{me.block || `Jatahmu ${rest.minutes} menit, sekali di shift ini.`}</p>
          <button className="btn btn-main h-14 w-full text-lg" disabled={busy || !!me.block} onClick={() => act(() => api.startRest())}>Mulai istirahat</button>
        </>
      )}
      {me.state === "resting" && (
        <>
          <p className="text-muted">Mulai jam {me.from}{me.allowedBy && `, diizinkan ${me.allowedBy}`}. Tekan tombol ini saat kamu kembali.</p>
          <button className="btn btn-main h-14 w-full text-lg" disabled={busy} onClick={() => act(() => api.endRest())}>Selesai istirahat</button>
        </>
      )}
      {me.state === "done" && <p className="text-muted">Jam {me.from} sampai {me.to}, {me.minutes} menit.</p>}
      {rest.others.length > 0 && (
        <ul className="divide-y divide-line border-t border-line">
          {rest.others.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
              <span>
                <span className="block font-semibold">{p.name}</span>
                <span className={`block text-sm ${p.state === "resting" && p.left < 0 ? "text-brick" : "text-muted"}`}>
                  {p.state === "none" ? "Belum istirahat" : p.state === "done" ? `Sudah, ${p.from} sampai ${p.to}` : `Sedang istirahat sejak ${p.from}, ${left(p)}`}
                </span>
              </span>
              {p.canAllow && (
                <button className={`btn ${sure === p.id ? "btn-main" : "btn-quiet"}`} disabled={busy} onBlur={() => setSure("")} onClick={() => (sure === p.id ? act(() => api.startRest(p.id)) : setSure(p.id))}>
                  {sure === p.id ? "Yakin, mulai sekarang" : "Izinkan istirahat"}
                </button>
              )}
              {sure === p.id && p.block && <span className="w-full text-sm font-medium text-gold">Bar akan kosong. Pastikan ada yang menggantikan.</span>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
