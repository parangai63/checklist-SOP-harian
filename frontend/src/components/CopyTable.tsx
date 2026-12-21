import { useState } from "react";

const cell = (v: string) => {
  const s = v.replace(/[\t\r\n]+/g, " ");
  return /^[=+\-@]/.test(s) ? `'${s}` : s; // supaya spreadsheet tidak menganggapnya rumus
};

/** Menyalin tabel untuk ditempel ke Google Sheets atau Excel. */
export function CopyTable({ rows, hint }: { rows: string[][]; hint?: string }) {
  const [state, setState] = useState("");
  const [open, setOpen] = useState(false);
  const text = rows.map((r) => r.map(cell).join("\t")).join("\n");
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setState("Tersalin. Tempel di Google Sheets atau Excel.");
    } catch {
      setOpen(true);
      setState("Tidak bisa menyalin otomatis. Tekan lama teksnya lalu pilih Salin.");
    }
  };
  return (
    <div className="space-y-2">
      <button type="button" className="btn btn-quiet" onClick={() => void copy()}>Salin tabel</button>
      {hint && <p className="text-sm text-muted">{hint}</p>}
      {state && <p role="status" className="text-sm font-medium">{state}</p>}
      {open && <textarea className="input py-3 text-sm" rows={6} readOnly aria-label="Isi tabel" value={text} onFocus={(e) => e.target.select()} />}
    </div>
  );
}
