import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, X } from "lucide-react";
import { errorText } from "../api";
import { useMe } from "../context/Auth";
import { homeFor } from "../menu";

export function Notice({ tone = "bad", children }: { tone?: "bad" | "ok" | "wait"; children: ReactNode }) {
  const color = { bad: "bg-brick-soft text-brick", ok: "bg-leaf-soft text-leaf", wait: "bg-gold-soft text-gold" }[tone];
  return (
    <p role={tone === "bad" ? "alert" : "status"} className={`rounded-xl border border-white/70 px-4 py-3 text-[15px] font-medium ${color}`}>
      {children}
    </p>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-[15px] font-semibold">{label}</span>
      {children}
      {hint && <span className="block text-sm text-muted">{hint}</span>}
    </label>
  );
}

export function Toggle({ label, hint, checked, onChange }: { label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex min-h-12 cursor-pointer items-center gap-3">
      <input type="checkbox" className="h-6 w-6 shrink-0 accent-accent" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>
        <span className="block font-semibold">{label}</span>
        {hint && <span className="block text-sm text-muted">{hint}</span>}
      </span>
    </label>
  );
}

/** Judul halaman turunan. "Kembali" menuju halaman utama yang terakhir dibuka; `back` dipakai kalau belum ada. */
export function PageHead({ title, back, action }: { title: string; back: string; action?: ReactNode }) {
  const me = useMe();
  const to = back === "/" || back === "/lainnya" ? homeFor(me, back) : back;
  return (
    <header className="mb-5 space-y-1">
      <Link to={to} className="-ml-2 inline-flex min-h-12 items-center gap-1 rounded-xl px-2 font-semibold text-muted hover:bg-sunk">
        <ChevronLeft size={20} aria-hidden /> Kembali
      </Link>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[28px] leading-tight">{title}</h1>
        {action}
      </div>
    </header>
  );
}

export function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
    // Bawaan browser memfokuskan tombol tutup, sehingga Enter menutup dialog.
    ref.current?.focus();
  }, []);
  return (
    <dialog
      ref={ref}
      tabIndex={-1}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className="m-auto mb-0 max-h-[92dvh] w-full max-w-lg overflow-y-auto glass-sheet rounded-t-[20px] p-5 text-ink outline-none backdrop:bg-espresso/50 sm:mb-auto sm:rounded-[20px]"
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-xl">{title}</h2>
        <button type="button" className="grid h-12 w-12 place-items-center rounded-xl hover:bg-sunk" onClick={onClose} aria-label="Tutup">
          <X size={22} aria-hidden />
        </button>
      </div>
      {children}
    </dialog>
  );
}

/**
 * Memuat data halaman. `key` berubah = muat ulang dari awal. `every` (detik) = segarkan berkala
 * selama layar terlihat, supaya pekerjaan orang lain ikut tampil.
 */
export function useLoad<T>(fn: () => Promise<T>, { key = "", every = 0 } = {}) {
  const [data, setData] = useState<T>();
  const [error, setError] = useState("");
  const call = useRef(fn);
  call.current = fn;
  const turn = useRef(0);
  const reload = useCallback(async () => {
    const mine = ++turn.current; // jawaban lama yang datang terlambat diabaikan
    try {
      const d = await call.current();
      if (mine !== turn.current) return;
      setData(d);
      setError("");
    } catch (e) {
      if (mine === turn.current) setError(errorText(e));
    }
  }, []);
  useEffect(() => {
    setData(undefined);
    void reload();
  }, [reload, key]);
  useEffect(() => {
    if (!every) return;
    const refresh = () => document.visibilityState === "visible" && void reload();
    const t = setInterval(refresh, every * 1000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [every, reload]);
  return { data, error, reload };
}

export function LoadState({ error, retry }: { error: string; retry: () => void }) {
  if (!error) return <p className="py-10 text-center text-muted">Memuat…</p>;
  return (
    <div className="space-y-3">
      <Notice>{error}</Notice>
      <button className="btn btn-quiet" onClick={retry}>Coba lagi</button>
    </div>
  );
}

export const waktu = (iso: string) =>
  new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));

/** Menjalankan satu tindakan: menahan tekan ganda dan menampilkan pesan gagal. */
export function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setError("");
    try {
      await fn();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };
  return { busy, error, run };
}

const TONE = { plain: "bg-sunk text-ink", ok: "bg-leaf-soft text-leaf", wait: "bg-gold-soft text-gold", bad: "bg-brick-soft text-brick" };
export type Tone = keyof typeof TONE;
export const Tag = ({ tone = "plain", children }: { tone?: Tone; children: ReactNode }) => (
  <span className={`inline-block rounded-full border border-white/70 px-3 py-1 text-sm font-semibold ${TONE[tone]}`}>{children}</span>
);

type Option = { id: string; label: string; hint?: string; disabled?: boolean };
export function Choice({ label, value, options, onChange }: { label: string; value: string; options: Option[]; onChange: (v: string) => void }) {
  return (
    <fieldset>
      <legend className="mb-2 font-semibold">{label}</legend>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {options.map((o) => (
          <button
            key={o.id}
            type="button"
            aria-pressed={value === o.id}
            disabled={o.disabled}
            onClick={() => onChange(o.id)}
            className={`min-h-14 rounded-xl border-2 px-3 py-2 text-left leading-tight disabled:opacity-50 ${value === o.id ? "border-accent bg-accent-soft" : "border-accent/20 bg-surface/70"}`}
          >
            <span className="block font-semibold">{o.label}</span>
            {o.hint && <span className="block text-sm text-muted">{o.hint}</span>}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

const HARI = new Intl.DateTimeFormat("id-ID", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short" });
export const tanggal = (d: string) => HARI.format(new Date(`${d}T00:00:00Z`));
export const durasi = (min: number) => `${Math.floor(min / 60)} jam ${min % 60} menit`;

export const today = () => new Date(Date.now() + 4 * 3600_000).toISOString().slice(0, 10); // WIB, hari berganti jam 03.00
export const thisMonth = () => today().slice(0, 7);
export const shiftMonth = (m: string, n: number) => {
  const [y, mo] = m.split("-").map(Number);
  return new Date(Date.UTC(y, mo - 1 + n, 1)).toISOString().slice(0, 7);
};
export const monthName = (m: string) => new Intl.DateTimeFormat("id-ID", { timeZone: "UTC", month: "long", year: "numeric" }).format(new Date(`${m}-01T00:00:00Z`));
