import { useCallback, useEffect, useState } from "react";
import { Delete } from "lucide-react";

/** Sama dengan PIN_LENGTH di backend/src/lib/secret.ts. */
export const PIN_LENGTH = 8;

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "hapus"];

/**
 * Papan angka besar. Angka dicatat saat tombol DITEKAN, bukan saat dilepas: event click hilang
 * kalau jari bergeser atau dua jempol menekan hampir bersamaan. Keyboard fisik dibaca dari window,
 * jadi tetap berfungsi di mana pun fokusnya.
 */
export function PinPad({ label, submitLabel, busy = false, onSubmit }: { label: string; submitLabel: string; busy?: boolean; onSubmit: (pin: string) => void }) {
  const [pin, setPin] = useState("");
  const full = pin.length === PIN_LENGTH;

  const press = useCallback(
    (k: string) => {
      if (busy) return;
      setPin((p) => (k === "hapus" ? p.slice(0, -1) : p.length < PIN_LENGTH ? p + k : p));
    },
    [busy],
  );
  const submit = useCallback(() => {
    if (!full || busy) return;
    onSubmit(pin);
    setPin("");
  }, [full, busy, pin, onSubmit]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (/^\d$/.test(e.key) && !e.repeat) press(e.key);
      else if (e.key === "Backspace") press("hapus");
      // Enter di atas tombol sudah menekan tombol itu sendiri.
      else if (e.key === "Enter" && !(e.target instanceof HTMLButtonElement)) submit();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [press, submit]);

  return (
    <div className="space-y-4">
      <div className="text-center">
        <p className="font-semibold">{label}</p>
        <div role="status" aria-label={`${pin.length} dari ${PIN_LENGTH} angka terisi`} className="mt-2 flex h-14 items-center justify-center gap-3 rounded-2xl border border-line bg-surface">
          {Array.from({ length: PIN_LENGTH }, (_, i) => (
            <span key={i} className={`h-4 w-4 rounded-full border-2 ${i < pin.length ? "border-ink bg-ink" : "border-muted/50"}`} />
          ))}
        </div>
      </div>
      <div className="grid select-none grid-cols-3 gap-3">
        {KEYS.map((k) =>
          k ? (
            <button
              key={k}
              type="button"
              disabled={busy}
              aria-label={k === "hapus" ? "Hapus satu angka" : undefined}
              className="grid h-16 touch-none place-items-center rounded-2xl border border-line bg-surface text-2xl font-semibold active:bg-line disabled:opacity-50"
              onPointerDown={(e) => e.button === 0 && press(k)}
              onMouseDown={(e) => e.preventDefault()} // fokus tidak pindah ke tombol angka
              onClick={(e) => e.detail === 0 && press(k)} // Enter/Spasi atau pembaca layar, tanpa pointer
            >
              {k === "hapus" ? <Delete size={26} aria-hidden /> : k}
            </button>
          ) : (
            <span key="kosong" />
          ),
        )}
      </div>
      <button type="button" className="btn btn-main h-14 w-full text-lg" disabled={!full || busy} onClick={submit}>
        {busy ? "Memeriksa…" : submitLabel}
      </button>
    </div>
  );
}
