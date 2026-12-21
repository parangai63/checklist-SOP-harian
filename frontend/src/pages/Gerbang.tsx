// Layar sebelum masuk: daftarkan perangkat, pilih nama, isi PIN, dan buat PIN baru.

import { useState, type ReactNode } from "react";
import { ChevronLeft } from "lucide-react";
import { LEVEL_LABEL, api, errorText, type LoginName } from "../api";
import { useAuth, useMe } from "../context/Auth";
import { useOffline } from "../offline";
import { Field, LoadState, Notice, useLoad } from "../components/ui";
import { PIN_LENGTH, PinPad } from "../components/PinPad";

export function GateFrame({ children }: { children: ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center gap-6 px-5 py-8">
      <div className="flex items-center gap-3">
        <img src="/logo-hitam.png" alt="" width={56} height={56} />
        <div>
          <p className="text-lg font-bold leading-tight">Kopi Parang</p>
          <p className="text-muted">Operasional</p>
        </div>
      </div>
      {children}
    </main>
  );
}

export function DaftarPerangkat() {
  const { registered } = useAuth();
  const [code, setCode] = useState("");
  const [label, setLabel] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <GateFrame>
      <div className="space-y-1">
        <h1 className="text-[28px] leading-tight">Daftarkan perangkat ini</h1>
        <p className="text-muted">Cukup sekali untuk tiap HP atau tablet. Minta kode kedai ke admin.</p>
      </div>
      <form
        className="space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setError("");
          try {
            registered((await api.registerDevice(code, label)).deviceToken);
          } catch (err) {
            setError(errorText(err));
            setCode("");
            setBusy(false);
          }
        }}
      >
        <Field label="Kode kedai">
          <input className="input" type="password" autoComplete="off" required value={code} onChange={(e) => setCode(e.target.value)} />
        </Field>
        <Field label="Nama perangkat" hint="Contoh: Tablet bar, atau HP pribadi">
          <input className="input" required maxLength={40} value={label} onChange={(e) => setLabel(e.target.value)} />
        </Field>
        {error && <Notice>{error}</Notice>}
        <button className="btn btn-main w-full" disabled={busy}>{busy ? "Memeriksa…" : "Daftarkan"}</button>
      </form>
    </GateFrame>
  );
}

export function Masuk({ notice }: { notice?: string }) {
  const { signedIn } = useAuth();
  const { data, error, reload } = useLoad(api.names);
  const { jobs } = useOffline();
  const unsent = data?.filter((n) => jobs.some((j) => j.staffId === n.id)).map((n) => n.name) ?? [];
  const [who, setWho] = useState<LoginName>();
  const [wrong, setWrong] = useState("");
  const [busy, setBusy] = useState(false);

  if (who) {
    return (
      <GateFrame>
        <div>
          <button type="button" className="-ml-2 inline-flex min-h-12 items-center gap-1 rounded-xl px-2 font-semibold text-muted" onClick={() => { setWho(undefined); setWrong(""); }}>
            <ChevronLeft size={20} aria-hidden /> Ganti nama
          </button>
          <h1 className="text-[28px] leading-tight">Halo, {who.name}</h1>
        </div>
        {wrong && <Notice>{wrong}</Notice>}
        <PinPad
          label="Masukkan PIN"
          submitLabel="Masuk"
          busy={busy}
          onSubmit={async (pin) => {
            setBusy(true);
            setWrong("");
            try {
              const r = await api.login(who.id, pin);
              signedIn(r.token, r.staff);
            } catch (e) {
              setWrong(errorText(e));
              setBusy(false);
            }
          }}
        />
      </GateFrame>
    );
  }
  return (
    <GateFrame>
      <h1 className="text-[28px] leading-tight">Siapa yang masuk?</h1>
      {notice && <Notice tone="wait">{notice}</Notice>}
      {unsent.length > 0 && <Notice tone="wait">Isian {unsent.join(" dan ")} saat sinyal putus belum terkirim. Masuk lagi di perangkat ini supaya terkirim.</Notice>}
      {!data ? (
        <LoadState error={error} retry={reload} />
      ) : (
        <ul className="grid grid-cols-2 gap-3">
          {data.map((s) => (
            <li key={s.id}>
              <button type="button" className="flex h-full min-h-20 w-full flex-col justify-center rounded-2xl bg-surface px-4 py-3 text-left active:bg-line" onClick={() => setWho(s)}>
                <span className="break-words text-lg font-bold leading-tight">{s.name}</span>
                <span className="text-sm text-muted">{LEVEL_LABEL[s.level]}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </GateFrame>
  );
}

/** Dipakai untuk PIN awal (wajib) dan Ganti PIN dari Profil (dengan PIN lama). */
export function BuatPin({ askOld, onDone }: { askOld?: boolean; onDone?: () => void }) {
  const { setMe } = useAuth();
  const [oldPin, setOldPin] = useState("");
  const [first, setFirst] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const step = askOld && !oldPin ? "old" : !first ? "new" : "repeat";
  const restart = (message: string) => {
    setOldPin("");
    setFirst("");
    setError(message);
  };
  return (
    <div className="space-y-4">
      {error && <Notice>{error}</Notice>}
      <PinPad
        key={step}
        label={{ old: "PIN lama", new: `PIN baru, ${PIN_LENGTH} angka`, repeat: "Ulangi PIN baru" }[step]}
        submitLabel={step === "repeat" ? "Simpan PIN" : "Lanjut"}
        busy={busy}
        onSubmit={async (pin) => {
          setError("");
          if (step === "old") return setOldPin(pin);
          if (step === "new") return setFirst(pin);
          if (pin !== first) {
            setFirst("");
            return setError("Kedua PIN belum sama. Ulangi dari PIN baru.");
          }
          setBusy(true);
          try {
            setMe(await api.changePin(pin, askOld ? oldPin : undefined));
            onDone?.();
          } catch (e) {
            restart(errorText(e));
            setBusy(false);
          }
        }}
      />
    </div>
  );
}

export function PinAwal() {
  const me = useMe();
  return (
    <GateFrame>
      <div className="space-y-1">
        <h1 className="text-[28px] leading-tight">Buat PIN baru, {me.name}</h1>
        <p className="text-muted">PIN awal hanya untuk sekali masuk. Pilih PIN yang hanya kamu yang tahu.</p>
      </div>
      <BuatPin />
    </GateFrame>
  );
}
