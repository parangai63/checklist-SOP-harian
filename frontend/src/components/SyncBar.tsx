import { useEffect } from "react";
import { api } from "../api";
import { useMe } from "../context/Auth";
import { dismissFailed, flush, useOffline } from "../offline";
import { Notice } from "./ui";

/** Keadaan sinyal dan antrean. Selama ada yang tertahan, dicoba lagi tiap 10 detik. */
export function SyncBar() {
  const me = useMe();
  const { offline, jobs, failed } = useOffline();
  const waiting = jobs.filter((j) => j.staffId === me.id).length;
  const lost = failed.filter((f) => f.staffId === me.id);
  const active = offline || waiting > 0;
  useEffect(() => {
    if (!active) return;
    const retry = () => void (waiting ? flush(me.id) : api.ping().catch(() => {}));
    if (!offline) retry();
    const t = setInterval(retry, 10_000);
    window.addEventListener("online", retry);
    return () => {
      clearInterval(t);
      window.removeEventListener("online", retry);
    };
  }, [active, offline, waiting, me.id]);
  if (!active && !lost.length) return null;
  return (
    <div className="mb-5 space-y-3 print:hidden">
      {offline && <Notice tone="wait">Sinyal terputus. Centang tugas dan sisa stok tetap bisa diisi, lalu terkirim sendiri saat tersambung.{waiting > 0 && ` ${waiting} isian menunggu.`}</Notice>}
      {!offline && waiting > 0 && <Notice tone="wait">Mengirim {waiting} isian yang tertunda…</Notice>}
      {lost.length > 0 && (
        <div role="alert" className="space-y-3 rounded-xl bg-brick-soft px-4 py-3">
          <p className="font-semibold text-brick">{lost.length} isian saat sinyal putus tidak bisa disimpan</p>
          <ul className="space-y-1 text-[15px]">{lost.map((f) => <li key={f.key}><span className="font-semibold">{f.label}</span>. {f.reason}</li>)}</ul>
          <button className="btn btn-quiet" onClick={() => dismissFailed(me.id)}>Mengerti</button>
        </div>
      )}
    </div>
  );
}
