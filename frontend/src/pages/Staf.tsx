import { useState } from "react";
import { Plus } from "lucide-react";
import { LEVEL_LABEL, api, errorText, type Level, type Staff } from "../api";
import { useAuth, useMe } from "../context/Auth";
import { Dialog, Field, LoadState, Notice, PageHead, Toggle, useLoad } from "../components/ui";

type Shown = { name: string; pin: string };

export default function StafPage() {
  const { data, error, reload } = useLoad(api.staff);
  const [edit, setEdit] = useState<Staff | "new">();
  const [pin, setPin] = useState<Shown>();
  const done = (p?: Shown) => {
    setEdit(undefined);
    setPin(p);
    void reload();
  };
  return (
    <>
      <PageHead title="Staf" back="/lainnya" action={<button className="btn btn-main" onClick={() => setEdit("new")}><Plus size={20} aria-hidden /> Tambah staf</button>} />
      {!data || error ? (
        <LoadState error={error} retry={reload} />
      ) : (
        <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
          {data.map((s) => (
            <li key={s.id}>
              <button className="flex min-h-[72px] w-full flex-wrap items-center justify-between gap-x-4 gap-y-2 px-5 py-3 text-left hover:bg-sunk/50" onClick={() => setEdit(s)}>
                <span className="min-w-0">
                  <span className={`block break-words font-bold ${s.active ? "" : "text-muted"}`}>{s.name}</span>
                  <span className="block text-sm text-muted">{LEVEL_LABEL[s.level]}{s.canSubHead && " · head pengganti"}</span>
                </span>
                <span className="flex flex-wrap gap-2">
                  {!s.active && <Tag className="bg-sunk text-muted">Nonaktif</Tag>}
                  {s.active && s.locked && <Tag className="bg-brick-soft text-brick">Terkunci</Tag>}
                  {s.active && s.mustChangePin && <Tag className="bg-gold-soft text-gold">Belum ganti PIN awal</Tag>}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {edit && <StafForm staff={edit === "new" ? undefined : edit} onClose={() => setEdit(undefined)} onDone={done} />}
      {pin && (
        <Dialog title={`PIN awal ${pin.name}`} onClose={() => setPin(undefined)}>
          <p className="rounded-2xl border border-line bg-surface py-6 text-center text-4xl font-bold tracking-[0.2em]">{pin.pin}</p>
          <p className="my-4 text-muted">Sampaikan langsung ke orangnya. PIN ini hanya tampil sekali dan wajib diganti saat masuk pertama.</p>
          <button className="btn btn-main w-full" onClick={() => setPin(undefined)}>Sudah dicatat</button>
        </Dialog>
      )}
    </>
  );
}

const Tag = ({ className, children }: { className: string; children: string }) => (
  <span className={`rounded-lg px-2.5 py-1 text-sm font-semibold ${className}`}>{children}</span>
);

function StafForm({ staff, onClose, onDone }: { staff?: Staff; onClose: () => void; onDone: (pin?: Shown) => void }) {
  const me = useMe();
  const { setMe } = useAuth();
  const [name, setName] = useState(staff?.name ?? "");
  const [level, setLevel] = useState<Level>(staff?.level ?? "junior");
  const [canSubHead, setCanSubHead] = useState(staff?.canSubHead ?? false);
  const [confirm, setConfirm] = useState<"reset" | "off">();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const self = staff?.id === me.id;
  const subAllowed = level === "senior" || level === "junior";

  const run = async (fn: () => Promise<Shown | undefined>) => {
    setBusy(true);
    setError("");
    try {
      onDone(await fn());
    } catch (e) {
      setError(errorText(e));
      setBusy(false);
      setConfirm(undefined);
    }
  };
  const toggleActive = () => run(async () => {
    await api.updateStaff(staff!.id, { active: !staff!.active, version: staff!.version });
    return undefined;
  });

  return (
    <Dialog title={staff ? `Ubah ${staff.name}` : "Tambah staf"} onClose={onClose}>
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          void run(async () => {
            const b = { name, level, canSubHead: subAllowed && canSubHead };
            if (!staff) {
              const r = await api.createStaff(b);
              return { name: r.staff.name, pin: r.pin };
            }
            const updated = await api.updateStaff(staff.id, { ...b, version: staff.version });
            if (self) setMe(updated);
            return undefined;
          });
        }}
      >
        <Field label="Nama">
          <input className="input" required maxLength={40} value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label="Level">
          <select className="input" value={level} onChange={(e) => setLevel(e.target.value as Level)}>
            {(Object.keys(LEVEL_LABEL) as Level[]).map((l) => <option key={l} value={l}>{LEVEL_LABEL[l]}</option>)}
          </select>
        </Field>
        {subAllowed && <Toggle label="Boleh menjadi head pengganti" hint="Hanya dipakai saat tidak ada head di shift itu." checked={canSubHead} onChange={setCanSubHead} />}
        {error && <Notice>{error}</Notice>}
        <button className="btn btn-main w-full" disabled={busy}>{staff ? "Simpan" : "Tambah dan buat PIN awal"}</button>
      </form>

      {staff && !self && (
        <div className="mt-5 space-y-3 border-t border-line pt-5">
          {confirm ? (
            <>
              <p className="font-medium">
                {confirm === "reset"
                  ? `Buat PIN awal baru untuk ${staff.name}? PIN lamanya tidak berlaku lagi dan sesinya langsung dikeluarkan.`
                  : `Nonaktifkan ${staff.name}? Akun ini langsung keluar dan tidak bisa masuk. Riwayatnya tetap tersimpan.`}
              </p>
              <div className="flex flex-wrap gap-3">
                <button
                  className={`btn ${confirm === "off" ? "btn-danger" : "btn-main"}`}
                  disabled={busy}
                  onClick={() => (confirm === "off" ? toggleActive() : run(async () => ({ name: staff.name, pin: (await api.resetPin(staff.id)).pin })))}
                >
                  {confirm === "reset" ? "Reset PIN" : "Nonaktifkan"}
                </button>
                <button className="btn btn-quiet" disabled={busy} onClick={() => setConfirm(undefined)}>Batal</button>
              </div>
            </>
          ) : (
            <div className="flex flex-wrap gap-3">
              <button className="btn btn-quiet" disabled={busy} onClick={() => setConfirm("reset")}>Reset PIN</button>
              <button className="btn btn-quiet" disabled={busy} onClick={() => (staff.active ? setConfirm("off") : toggleActive())}>
                {staff.active ? "Nonaktifkan" : "Aktifkan lagi"}
              </button>
            </div>
          )}
        </div>
      )}
    </Dialog>
  );
}
