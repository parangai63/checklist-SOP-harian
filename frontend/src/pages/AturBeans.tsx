// Head dan admin: beans espresso yang dikalibrasi dan resep standar filter.

import { useState } from "react";
import { Plus } from "lucide-react";
import { api, type CoffeeLineSetup } from "../api";
import { Dialog, Field, LoadState, Notice, PageHead, Tag, Toggle, useAction, useLoad } from "../components/ui";
import { Num, fromDraft, toDraft } from "./Kalibrasi";

export default function AturBeansPage() {
  const { data, error, reload } = useLoad(api.coffeeLines);
  const [edit, setEdit] = useState<CoffeeLineSetup | "new">();
  return (
    <div className="space-y-5">
      <PageHead title="Beans dan resep filter" back="/kalibrasi" action={<button className="btn btn-main" onClick={() => setEdit("new")}><Plus size={20} aria-hidden /> Tambah espresso</button>} />
      <p className="text-muted">Beans harian wajib dikalibrasi tiap pagi. Filter memakai satu resep untuk semua beans.</p>
      {!data || error ? <LoadState error={error} retry={reload} /> : (
        <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
          {data.map((l) => (
            <li key={l.id}>
              <button className="flex min-h-[72px] w-full flex-wrap items-center justify-between gap-2 px-5 py-3 text-left hover:bg-sunk/50" onClick={() => setEdit(l)}>
                <span>
                  <span className={`block font-bold ${l.active ? "" : "text-muted"}`}>{l.name}</span>
                  <span className="block text-sm text-muted">{l.type === "fil" ? (l.standard.dose ? "Resep standar sudah diisi" : "Resep standar belum diisi") : l.note || "Espresso"}</span>
                </span>
                <span className="flex gap-2">{l.regular && <Tag tone="ok">Harian</Tag>}{!l.active && <Tag>Nonaktif</Tag>}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {edit && <LineForm l={edit === "new" ? undefined : edit} onClose={() => setEdit(undefined)} onDone={async () => { setEdit(undefined); await reload(); }} />}
    </div>
  );
}

function LineForm({ l, onClose, onDone }: { l?: CoffeeLineSetup; onClose: () => void; onDone: () => Promise<void> }) {
  const [f, setF] = useState({ name: l?.name ?? "", regular: l?.regular ?? false, active: l?.active ?? true, note: l?.note ?? "" });
  const [r, setR] = useState(() => toDraft(l?.standard));
  const { busy, error, run } = useAction();
  const set = (k: keyof typeof r) => (v: string) => setR({ ...r, [k]: v });
  const save = async () => {
    const b = { ...f, standard: fromDraft(r) };
    await (l ? api.updateCoffeeLine(l.id, { ...b, version: l.version }) : api.createCoffeeLine(b));
    await onDone();
  };
  return (
    <Dialog title={l ? `Ubah ${l.name}` : "Tambah espresso"} onClose={onClose}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); void run(save); }}>
        <Field label="Nama"><input className="input" required maxLength={40} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
        {l?.type === "fil" ? (
          <fieldset className="space-y-2">
            <legend className="font-semibold">Resep standar</legend>
            <div className="grid grid-cols-2 gap-3">
              <Num label="Klik grinder" value={r.grind} onChange={set("grind")} />
              <Num label="Kopi" unit="g" value={r.dose} onChange={set("dose")} />
              <Num label="Air" unit="ml" value={r.water} onChange={set("water")} />
              <Num label="Suhu" unit="°C" value={r.temp} onChange={set("temp")} />
              {l.id === "r_ice" && <Num label="Es" unit="g" value={r.ice} onChange={set("ice")} />}
              <Num label="Waktu total" unit="menit" value={r.time} onChange={(v) => set("time")(v.replace(",", "."))} />
            </div>
          </fieldset>
        ) : <Toggle label="Beans harian" hint="Wajib dikalibrasi tiap pagi." checked={f.regular} onChange={(regular) => setF({ ...f, regular })} />}
        <Field label="Catatan"><input className="input" maxLength={300} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} /></Field>
        {l && <Toggle label="Dipakai" hint="Kalau dimatikan, tidak tampil di kalibrasi. Riwayatnya tetap ada." checked={f.active} onChange={(active) => setF({ ...f, active })} />}
        {error && <Notice>{error}</Notice>}
        <button className="btn btn-main w-full" disabled={busy}>Simpan</button>
      </form>
    </Dialog>
  );
}
