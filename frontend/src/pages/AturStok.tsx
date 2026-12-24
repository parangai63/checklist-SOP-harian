// Pengaturan admin untuk bahan prepare dan supplier.

import { useState } from "react";
import { Plus, X } from "lucide-react";
import { api, type StockItem, type Supplier } from "../api";
import { rupiah } from "../components/CashForm";
import { Choice, Dialog, Field, LoadState, Notice, PageHead, Tag, Toggle, useAction, useLoad } from "../components/ui";

const DAYS: [string, string][] = [["1", "Sen"], ["2", "Sel"], ["3", "Rab"], ["4", "Kam"], ["5", "Jum"], ["6", "Sab"], ["0", "Min"]];
const NumberField = ({ label, hint, value, max, onChange }: { label: string; hint?: string; value: number; max: number; onChange: (v: number) => void }) => (
  <Field label={label} hint={hint}><input className="input" type="number" inputMode="numeric" min={0} max={max} required value={value} onChange={(e) => onChange(Number(e.target.value))} /></Field>
);
export const PriceField = ({ label, hint, value, onChange }: { label: string; hint?: string; value: number | null; onChange: (v: number | null) => void }) => (
  <Field label={label} hint={hint}>
    <input className="input" inputMode="numeric" value={value === null ? "" : value.toLocaleString("id-ID")} onChange={(e) => { const d = e.target.value.replace(/\D/g, "").slice(0, 8); onChange(d ? Number(d) : null); }} />
  </Field>
);

export function AturBahanPage() {
  const { data, error, reload } = useLoad(api.stockItems);
  const [edit, setEdit] = useState<StockItem | "new">();
  return (
    <div className="space-y-5">
      <PageHead title="Bahan prepare" back="/lainnya" action={<button className="btn btn-main" onClick={() => setEdit("new")}><Plus size={20} aria-hidden /> Tambah bahan</button>} />
      <p className="text-muted">Kalau sisa saat closing di bawah minimum, bahan itu masuk daftar "Perlu dibuat". Tanpa minimum, bahan hanya ditandai kalau habis.</p>
      {!data || error ? <LoadState error={error} retry={reload} /> : (
        <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
          {data.map((i) => (
            <li key={i.id}>
              <button className="flex min-h-[72px] w-full flex-wrap items-center justify-between gap-2 px-5 py-3 text-left hover:bg-sunk/50" onClick={() => setEdit(i)}>
                <span>
                  <span className={`block font-bold ${i.active ? "" : "text-muted"}`}>{i.name}</span>
                  <span className="block text-sm text-muted">
                    {i.minimum ? `minimum ${i.minimum} ${i.unit}` : `${i.unit}, tanpa minimum`}{i.shelfDays > 0 && `, tahan ${i.shelfDays} hari`}{i.targetDays && `, target ${DAYS.filter(([d]) => i.targetDays.includes(d)).map(([, n]) => n).join(" ")}`}
                  </span>
                </span>
                <span className="flex gap-2">{i.kind === "extra" && <Tag>Tambahan</Tag>}{!i.active && <Tag>Nonaktif</Tag>}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {edit && <ItemForm item={edit === "new" ? undefined : edit} onClose={() => setEdit(undefined)} onDone={() => { setEdit(undefined); void reload(); }} />}
    </div>
  );
}

function ItemForm({ item, onClose, onDone }: { item?: StockItem; onClose: () => void; onDone: () => void }) {
  const [f, setF] = useState({ name: item?.name ?? "", unit: item?.unit ?? "batch", kind: item?.kind ?? "prepare", minimum: item?.minimum ?? 0, shelfDays: item?.shelfDays ?? 0, targetDays: item?.targetDays ?? "", sku: item?.sku ?? "", active: item?.active ?? true });
  const { busy, error, run } = useAction();
  return (
    <Dialog title={item ? `Ubah ${item.name}` : "Tambah bahan"} onClose={onClose}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); void run(async () => { await (item ? api.updateStockItem(item.id, { ...f, version: item.version }) : api.createStockItem(f)); onDone(); }); }}>
        <Field label="Nama"><input className="input" required maxLength={40} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
        <Choice label="Jenis" value={f.kind} onChange={(kind) => setF({ ...f, kind })} options={[{ id: "prepare", label: "Dibuat sendiri" }, { id: "extra", label: "Bahan tambahan" }]} />
        <div className="grid grid-cols-2 gap-3">
          <Field label="Satuan"><input className="input" required maxLength={12} value={f.unit} onChange={(e) => setF({ ...f, unit: e.target.value })} /></Field>
          <NumberField label="Minimum" max={999} value={f.minimum} onChange={(minimum) => setF({ ...f, minimum })} />
        </div>
        {f.kind === "prepare" && (
          <>
            <NumberField label="Umur simpan (hari)" hint="0 kalau tidak perlu menghitung tanggal kedaluwarsa." max={365} value={f.shelfDays} onChange={(shelfDays) => setF({ ...f, shelfDays })} />
            <Field label="Kode di label" hint="Kosongkan untuk kode otomatis."><input className="input" maxLength={20} value={f.sku} onChange={(e) => setF({ ...f, sku: e.target.value })} /></Field>
            <fieldset>
              <legend className="mb-2 font-semibold">Target dibuat sebelum 10.00</legend>
              <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
                {DAYS.map(([d, n]) => {
                  const on = f.targetDays.includes(d);
                  return <button key={d} type="button" aria-pressed={on} className={`btn px-2 ${on ? "bg-leaf text-white" : "btn-quiet"}`} onClick={() => setF({ ...f, targetDays: on ? f.targetDays.replace(d, "") : f.targetDays + d })}>{n}</button>;
                })}
              </div>
            </fieldset>
          </>
        )}
        {item && <Toggle label="Masih dipakai" hint="Bahan nonaktif tidak perlu dihitung. Riwayatnya tetap ada." checked={f.active} onChange={(active) => setF({ ...f, active })} />}
        {error && <Notice>{error}</Notice>}
        <button className="btn btn-main w-full" disabled={busy}>Simpan</button>
      </form>
    </Dialog>
  );
}

export function AturSupplierPage() {
  const { data, error, reload } = useLoad(api.suppliers);
  const [edit, setEdit] = useState<Supplier | "new">();
  return (
    <div className="space-y-5">
      <PageHead title="Supplier" back="/lainnya" action={<button className="btn btn-main" onClick={() => setEdit("new")}><Plus size={20} aria-hidden /> Tambah supplier</button>} />
      <p className="text-muted">Jenis barang di sini juga menjadi daftar sisa yang wajib dihitung saat tutup kasir. Harga hanya terlihat oleh head dan admin.</p>
      {!data || error ? <LoadState error={error} retry={reload} /> : (
        <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
          {data.map((s) => {
            const items = s.items.filter((i) => i.active);
            return (
              <li key={s.id}>
                <button className="flex min-h-[72px] w-full items-center justify-between gap-3 px-5 py-3 text-left hover:bg-sunk/50" onClick={() => setEdit(s)}>
                  <span>
                    <span className="block font-bold">{s.label} ({s.name})</span>
                    <span className="block text-sm text-muted">{items.length} jenis{s.intervalDays > 0 && `, restok tiap ${s.intervalDays} hari`}, minimum {s.minimum} {s.unit}</span>
                    <span className={`block text-sm ${s.price === null && items.some((i) => i.price === null) ? "font-semibold text-gold" : "text-muted"}`}>{s.price !== null ? `Harga umum ${rupiah(s.price)}` : items.some((i) => i.price === null) ? "Harga belum lengkap" : "Harga per jenis"}</span>
                  </span>
                  {!s.active && <Tag>Nonaktif</Tag>}
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {edit && <SupplierForm s={edit === "new" ? undefined : edit} onClose={() => setEdit(undefined)} onDone={() => { setEdit(undefined); void reload(); }} />}
    </div>
  );
}

function SupplierForm({ s, onClose, onDone }: { s?: Supplier; onClose: () => void; onDone: () => void }) {
  const [f, setF] = useState({ name: s?.name ?? "", label: s?.label ?? "", unit: s?.unit ?? "pcs", intervalDays: s?.intervalDays ?? 0, minimum: s?.minimum ?? 0, perDelivery: s?.perDelivery ?? 0, price: s?.price ?? null, active: s?.active ?? true });
  const [items, setItems] = useState(() => s?.items.filter((i) => i.active) ?? [{ id: "", name: "", price: null, active: true }]);
  const { busy, error, run } = useAction();
  const change = (n: number, x: Partial<(typeof items)[number]>) => setItems(items.map((i, j) => (j === n ? { ...i, ...x } : i)));
  return (
    <Dialog title={s ? `Ubah ${s.name}` : "Tambah supplier"} onClose={onClose}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); void run(async () => { await (s ? api.updateSupplier(s.id, { ...f, items, version: s.version }) : api.createSupplier({ ...f, items })); onDone(); }); }}>
        <Field label="Nama supplier"><input className="input" required maxLength={30} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Jenis barang"><input className="input" required maxLength={20} placeholder="Pastry" value={f.label} onChange={(e) => setF({ ...f, label: e.target.value })} /></Field>
          <Field label="Satuan"><input className="input" required maxLength={10} value={f.unit} onChange={(e) => setF({ ...f, unit: e.target.value })} /></Field>
          <NumberField label="Restok tiap (hari)" max={60} value={f.intervalDays} onChange={(intervalDays) => setF({ ...f, intervalDays })} />
          <NumberField label="Minimum total" max={999} value={f.minimum} onChange={(minimum) => setF({ ...f, minimum })} />
        </div>
        {items.length === 1 && <NumberField label="Jumlah biasa per kirim" hint="Untuk isian cepat saat restok. 0 kalau tidak tetap." max={999} value={f.perDelivery} onChange={(perDelivery) => setF({ ...f, perDelivery })} />}
        <PriceField label={`Harga beli umum per ${f.unit || "satuan"} (Rp)`} hint="Dipakai untuk jenis yang harganya dikosongkan." value={f.price} onChange={(price) => setF({ ...f, price })} />
        <fieldset className="space-y-3">
          <legend className="font-semibold">Jenis yang dititipkan</legend>
          {items.map((i, n) => (
            <div key={i.id || n} className="flex items-end gap-2">
              <div className="grid flex-1 grid-cols-[3fr_2fr] gap-2">
                <Field label="Nama"><input className="input" required maxLength={40} value={i.name} onChange={(e) => change(n, { name: e.target.value })} /></Field>
                <PriceField label="Harga" value={i.price} onChange={(price) => change(n, { price })} />
              </div>
              <button type="button" className="btn btn-quiet px-3" aria-label={`Hapus ${i.name || "baris"}`} disabled={items.length === 1} onClick={() => setItems(items.filter((_, j) => j !== n))}><X size={20} aria-hidden /></button>
            </div>
          ))}
          <button type="button" className="btn btn-quiet" onClick={() => setItems([...items, { id: "", name: "", price: null, active: true }])}><Plus size={20} aria-hidden /> Tambah jenis</button>
        </fieldset>
        {s && <Toggle label="Masih dipakai" hint="Supplier nonaktif tidak muncul di stok dan tutup kasir." checked={f.active} onChange={(active) => setF({ ...f, active })} />}
        {error && <Notice>{error}</Notice>}
        <button className="btn btn-main w-full" disabled={busy}>Simpan</button>
      </form>
    </Dialog>
  );
}
