import { useState } from "react";
import { canPrint, isConnected, labelLines, printFromBrowser, printLabel, printerError, type LabelJob } from "../label";
import { Stepper } from "../pages/Stok";
import { Dialog, Notice } from "./ui";

export function LabelDialog({ job, title = "Cetak label", onClose }: { job: LabelJob; title?: string; onClose: () => void }) {
  const [copies, setCopies] = useState<number | undefined>(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");
  const direct = canPrint();
  const print = async () => {
    setBusy(true);
    setError("");
    setDone("");
    try {
      await printLabel(job, copies!);
      setDone(`${copies} label sudah dikirim ke printer.`);
    } catch (e) {
      setError(printerError(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Dialog title={title} onClose={onClose}>
      <div className="space-y-4">
        <pre aria-label="Contoh label" className="overflow-x-auto rounded-xl border border-line bg-white p-4 text-[13px] leading-snug">{labelLines(job).join("\n")}</pre>
        <div className="flex items-center justify-between gap-3"><span className="font-semibold">Jumlah label</span><Stepper label="Jumlah label" max={30} value={copies} onChange={setCopies} /></div>
        {!direct && <Notice tone="wait">Browser ini tidak bisa menyambung ke printer Bluetooth. Pakai Chrome di Android, atau cetak lewat perangkat.</Notice>}
        {error && <Notice>{error}</Notice>}
        {done && <Notice tone="ok">{done}</Notice>}
        {direct && <button className="btn btn-main w-full" disabled={busy || !copies} onClick={() => void print()}>{busy ? "Mencetak…" : isConnected() ? "Cetak" : "Pilih printer dan cetak"}</button>}
        <button className={`btn w-full ${direct ? "btn-quiet" : "btn-main"}`} disabled={busy || !copies} onClick={() => printFromBrowser(job, copies!)}>Cetak lewat perangkat</button>
      </div>
    </Dialog>
  );
}
