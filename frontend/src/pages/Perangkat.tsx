import { useState, type ReactNode } from "react";
import { api, errorText, type Device } from "../api";
import { useAuth } from "../context/Auth";
import { Dialog, LoadState, Notice, PageHead, Toggle, useAction, useLoad, waktu } from "../components/ui";

export default function PerangkatPage() {
  const { retry } = useAuth();
  const { data, error, reload } = useLoad(api.devices);
  const [target, setTarget] = useState<Device>();
  const kind = useAction();
  return (
    <>
      <PageHead title="Perangkat" back="/lainnya" />
      {kind.error && <div className="mb-4"><Notice>{kind.error}</Notice></div>}
      {!data || error ? (
        <LoadState error={error} retry={reload} />
      ) : (
        <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
          {data.map((d) => (
            <li key={d.id} className="flex min-h-[72px] flex-wrap items-center justify-between gap-3 px-5 py-3">
              <span className="min-w-0">
                <span className="block break-words font-bold">{d.label}{d.current && " (perangkat ini)"}</span>
                <span className="block text-sm text-muted">Terakhir dipakai {waktu(d.lastSeenAt)}</span>
              </span>
              <Toggle
                label="Milik kedai"
                hint="Absen tanpa GPS, terkunci setelah 5 menit didiamkan."
                checked={d.isShop}
                onChange={(v) => void kind.run(async () => {
                  await api.setDeviceKind(d.id, v);
                  if (d.current) retry(); // aturan kunci dan absen di perangkat ini ikut berubah
                  else await reload();
                })}
              />
              {!d.current && <button className="btn btn-quiet" onClick={() => setTarget(d)}>Cabut akses</button>}
            </li>
          ))}
        </ul>
      )}
      {target && (
        <ActionDialog
          title={`Cabut akses ${target.label}?`}
          label="Cabut akses"
          danger
          onClose={() => setTarget(undefined)}
          action={async () => {
            await api.revokeDevice(target.id);
            setTarget(undefined);
            void reload();
          }}
        >
          <p className="text-muted">Siapa pun yang sedang masuk di perangkat itu langsung keluar. Perangkat itu masih bisa dipakai masuk dengan PIN. Kalau HP hilang atau PIN diketahui orang lain, reset juga PIN-nya di halaman Staf.</p>
        </ActionDialog>
      )}
    </>
  );
}

function ActionDialog(p: { title: string; label: string; danger?: boolean; onClose: () => void; action: () => Promise<void>; children: ReactNode }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <Dialog title={p.title} onClose={p.onClose}>
      <form
        className="space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setError("");
          try {
            await p.action();
          } catch (err) {
            setError(errorText(err));
            setBusy(false);
          }
        }}
      >
        {p.children}
        {error && <Notice>{error}</Notice>}
        <div className="flex flex-wrap gap-3">
          <button className={`btn ${p.danger ? "btn-danger" : "btn-main"}`} disabled={busy}>{p.label}</button>
          <button type="button" className="btn btn-quiet" disabled={busy} onClick={p.onClose}>Batal</button>
        </div>
      </form>
    </Dialog>
  );
}
