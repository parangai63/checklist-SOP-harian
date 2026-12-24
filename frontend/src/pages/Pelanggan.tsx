// Pelanggan loyal: nama, favorit, alergi, dan ulang tahun. Nomor HP lengkap hanya untuk head dan admin.

import { useState } from "react";
import { Plus } from "lucide-react";
import { api, type Customer, type CustomerPage } from "../api";
import { Dialog, Field, LoadState, Notice, PageHead, Tag, Toggle, tanggal, useAction, useLoad } from "../components/ui";
import { CopyTable } from "../components/CopyTable";
import { DeleteButton } from "./Stok";

const MONTHS = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
const birthday = (b: string) => (b ? `${Number(b.slice(3))} ${MONTHS[Number(b.slice(0, 2)) - 1]}` : "");
const STEP = 30;

export default function PelangganPage() {
  const { data, error, reload } = useLoad(api.customers);
  const [q, setQ] = useState("");
  const [max, setMax] = useState(STEP);
  const [edit, setEdit] = useState<Customer | "new">();
  if (!data) return <><PageHead title="Pelanggan loyal" back="/lainnya" /><LoadState error={error} retry={reload} /></>;
  const s = q.trim().toLowerCase();
  const digits = s.replace(/\D/g, "");
  const found = data.list.filter((c) => !s || [c.name, c.favorite, c.preference, c.allergy].some((x) => x.toLowerCase().includes(s)) || (digits.length > 2 && c.phone.includes(digits)));
  const soon = data.list.filter((c) => c.birthdayIn !== null && c.birthdayIn <= 7).sort((a, b) => a.birthdayIn! - b.birthdayIn!);
  return (
    <div className="space-y-5">
      <PageHead title="Pelanggan loyal" back="/lainnya" action={<button className="btn btn-main" onClick={() => setEdit("new")}><Plus size={20} aria-hidden /> Tambah pelanggan</button>} />
      {error && <Notice>{error}</Notice>}
      {soon.length > 0 && (
        <section className="card space-y-1">
          <h2 className="text-lg">Ulang tahun 7 hari ke depan</h2>
          <ul>{soon.map((c) => <li key={c.id}><span className="font-semibold">{c.name}</span>, {birthday(c.birthday)}{c.birthdayIn === 0 && " (hari ini)"}</li>)}</ul>
        </section>
      )}
      <input className="input" type="search" aria-label="Cari pelanggan" placeholder="Cari nama, nomor, atau minuman" value={q} onChange={(e) => { setQ(e.target.value); setMax(STEP); }} />
      <p className="text-sm text-muted">{data.list.length} pelanggan{!data.reviewer && ". Nomor lengkap hanya terlihat head dan admin"}.</p>
      {!found.length ? <p className="card text-muted">{data.list.length ? "Tidak ada yang cocok." : "Belum ada pelanggan yang dicatat."}</p> : (
        <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
          {found.slice(0, max).map((c) => (
            <li key={c.id}>
              <button className="w-full space-y-1 px-5 py-4 text-left hover:bg-sunk/50" onClick={() => setEdit(c)}>
                <span className="flex flex-wrap items-baseline justify-between gap-2"><span className="text-lg font-bold">{c.name}</span><span className="text-muted">{c.phone}</span></span>
                {(c.favorite || c.preference) && <span className="block">{[c.favorite, c.preference].filter(Boolean).join(", ")}</span>}
                {c.allergy && <Tag tone="bad">Alergi atau pantangan: {c.allergy}</Tag>}
                <span className="block text-sm text-muted">{[c.birthday && `Ulang tahun ${birthday(c.birthday)}`, c.note, `Dicatat ${c.by}, ${tanggal(c.since)}`].filter(Boolean).join(". ")}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {found.length > max && <button className="btn btn-quiet w-full" onClick={() => setMax(max + STEP)}>Tampilkan lagi ({found.length - max})</button>}
      {data.reviewer && data.list.length > 0 && (
        <CopyTable hint="Isinya data pribadi. Simpan di tempat yang aman dan jangan dibagikan ke luar tim." rows={[
          ["Nama", "No. HP", "Ulang tahun", "Favorit", "Preferensi", "Alergi", "Sumber", "Catatan", "Terdaftar", "Dicatat oleh"],
          ...data.list.map((c) => [c.name, c.phone, birthday(c.birthday), c.favorite, c.preference, c.allergy, c.sourceLabel, c.note, c.since, c.by]),
        ]} />
      )}
      {edit && <CustomerForm c={edit === "new" ? undefined : edit} data={data} onClose={() => setEdit(undefined)} onDone={async () => { setEdit(undefined); await reload(); }} />}
    </div>
  );
}

function CustomerForm({ c, data, onClose, onDone }: { c?: Customer; data: CustomerPage; onClose: () => void; onDone: () => Promise<void> }) {
  const [f, setF] = useState({
    name: c?.name ?? "", phone: c && data.reviewer ? c.phone : "", day: c?.birthday ? String(Number(c.birthday.slice(3))) : "", month: c?.birthday.slice(0, 2) ?? "",
    favorite: c?.favorite ?? "", preference: c?.preference ?? "", allergy: c?.allergy ?? "", source: c?.source ?? "", note: c?.note ?? "", consent: !!c,
  });
  const { busy, error, run } = useAction();
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  const save = async () => {
    if (!!f.day !== !!f.month) throw new Error("Isi tanggal dan bulan ulang tahun, atau kosongkan keduanya.");
    const { day, month, ...rest } = f;
    const b = { ...rest, birthday: day ? `${month}-${day.padStart(2, "0")}` : "" };
    await (c ? api.updateCustomer(c.id, { ...b, version: c.version }) : api.createCustomer(b));
    await onDone();
  };
  return (
    <Dialog title={c ? `Ubah ${c.name}` : "Tambah pelanggan"} onClose={onClose}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); void run(save); }}>
        <Field label="Nama"><input className="input" required maxLength={60} value={f.name} onChange={set("name")} /></Field>
        <Field label="No. HP atau WhatsApp" hint={c && !data.reviewer ? `Sekarang ${c.phone}. Kosongkan kalau tidak berubah.` : undefined}>
          <input className="input" type="tel" required={!c || data.reviewer} maxLength={20} placeholder="08xxxxxxxxxx" value={f.phone} onChange={set("phone")} />
        </Field>
        <div className="grid grid-cols-[7rem_1fr] gap-3">
          <Field label="Ulang tahun"><input className="input" type="number" inputMode="numeric" min={1} max={31} placeholder="Tanggal" value={f.day} onChange={set("day")} /></Field>
          <Field label="Bulan"><select className="input" value={f.month} onChange={set("month")}><option value="">Boleh kosong</option>{MONTHS.map((m, i) => <option key={m} value={String(i + 1).padStart(2, "0")}>{m}</option>)}</select></Field>
        </div>
        <Field label="Minuman favorit"><input className="input" maxLength={80} value={f.favorite} onChange={set("favorite")} /></Field>
        <Field label="Preferensi" hint="Misalnya less sugar atau oat milk."><input className="input" maxLength={80} value={f.preference} onChange={set("preference")} /></Field>
        <Field label="Alergi atau pantangan"><input className="input" maxLength={100} value={f.allergy} onChange={set("allergy")} /></Field>
        <Field label="Tahu Kopi Parang dari"><select className="input" value={f.source} onChange={set("source")}><option value="">Belum ditanya</option>{data.sources.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select></Field>
        <Field label="Catatan"><textarea className="input py-3" rows={2} maxLength={300} value={f.note} onChange={set("note")} /></Field>
        {!c && <Toggle label="Pelanggan setuju datanya disimpan" hint="Tanyakan dulu. Dipakai Kopi Parang untuk sapaan dan promo." checked={f.consent} onChange={(consent) => setF({ ...f, consent })} />}
        {error && <Notice>{error}</Notice>}
        <div className="flex flex-wrap justify-between gap-3">
          <button className="btn btn-main flex-1" disabled={busy || !f.consent}>Simpan</button>
          {c && data.reviewer && <DeleteButton label={`Hapus ${c.name}`} action={async () => { await api.removeCustomer(c.id); await onDone(); }} />}
        </div>
      </form>
    </Dialog>
  );
}
