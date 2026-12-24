import { useState } from "react";
import { Link } from "react-router-dom";
import { ChevronRight, Search } from "lucide-react";
import { LEVEL_LABEL } from "../api";
import { useLeave, useMe } from "../context/Auth";
import { menuFor } from "../menu";
import { LabelDialog } from "../components/LabelDialog";
import { Dialog, Notice, today } from "../components/ui";
import { BuatPin } from "./Gerbang";

export function Lainnya() {
  const me = useMe();
  const [q, setQ] = useState("");
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const groups = menuFor(me)
    .map((g) => ({ ...g, items: g.items.filter((i) => words.every((w) => `${i.title} ${i.sub}`.toLowerCase().includes(w))) }))
    .filter((g) => g.items.length > 0);
  return (
    <div className="space-y-6">
      <header className="space-y-4">
        <h1 className="text-[28px] leading-tight">Lainnya</h1>
        <label className="relative block max-w-xl">
          <span className="sr-only">Cari menu</span>
          <Search size={20} aria-hidden className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
          <input type="search" className="input pl-12" placeholder="Cari menu, misalnya stok" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
      </header>
      {!groups.length && <p role="status" className="card text-muted">Menu itu tidak ditemukan. Coba kata lain, misalnya "resep" atau "belanja".</p>}
      {groups.map((g) => (
        <section key={g.id} className="space-y-3">
          <h2 className="text-xl">{g.title}</h2>
          <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {g.items.map(({ to, icon: Icon, title, sub }) => (
              <li key={to}>
                <Link to={to} className="flex h-full min-h-[72px] items-center gap-4 rounded-2xl border border-line bg-surface px-4 py-3 hover:border-leaf active:bg-line">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-leaf-soft text-leaf"><Icon size={22} aria-hidden /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-bold">{title}</span>
                    <span className="block text-sm text-muted">{sub}</span>
                  </span>
                  <ChevronRight className="shrink-0 text-muted" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

export function Profil() {
  const me = useMe();
  const { busy, error, leave } = useLeave();
  const [open, setOpen] = useState(false);
  const [label, setLabel] = useState(false);
  const [saved, setSaved] = useState(false);
  return (
    <>
      <h1 className="text-[28px] leading-tight">{me.name}</h1>
      <p className="mb-5 text-muted">{LEVEL_LABEL[me.level]}{me.canSubHead && " · boleh menjadi head pengganti"}</p>
      <div className="space-y-3">
        {saved && <Notice tone="ok">PIN sudah diganti. Perangkat lain perlu masuk lagi.</Notice>}
        {error && <Notice>{error}</Notice>}
        <div className="flex flex-wrap gap-3">
          <button className="btn btn-quiet" onClick={() => { setSaved(false); setOpen(true); }}>Ganti PIN</button>
          <button
            className="btn btn-main"
            disabled={busy}
            onClick={leave}
          >
            Keluar
          </button>
        </div>
      </div>
      <section className="card mt-6 space-y-3">
        <h2 className="text-lg">Printer label</h2>
        <p className="text-muted">Nyalakan printer, lalu cetak satu label tes untuk memastikan perangkat ini tersambung.</p>
        <button className="btn btn-quiet" onClick={() => setLabel(true)}>Tes printer label</button>
      </section>
      {label && <LabelDialog title="Tes printer" job={{ sku: "TES-01", item: "Tes printer", batch: "1 label", producedOn: today(), expiresOn: today(), by: me.name, code: "" }} onClose={() => setLabel(false)} />}
      {open && (
        <Dialog title="Ganti PIN" onClose={() => setOpen(false)}>
          <BuatPin askOld onDone={() => { setOpen(false); setSaved(true); }} />
        </Dialog>
      )}
    </>
  );
}
