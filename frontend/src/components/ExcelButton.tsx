import { useState } from "react";
import { Download } from "lucide-react";
import { useMe } from "../context/Auth";
import { saveFile } from "../lib";
import { Notice, useAction } from "./ui";

/** Unduhan Excel untuk head dan admin. Head pengganti tidak mendapat tombolnya; server juga menolaknya. */
export function ExcelButton({ name, load, label = "Unduh Excel" }: { name: string; load: () => Promise<Blob>; label?: string }) {
  const me = useMe();
  const [done, setDone] = useState("");
  const { busy, error, run } = useAction();
  if (me.level !== "admin" && me.level !== "head") return null;
  const file = `${name}.xlsx`;
  return (
    <div className="space-y-2">
      <button type="button" className="btn btn-quiet w-full sm:w-auto" disabled={busy} onClick={() => { setDone(""); void run(async () => { saveFile(await load(), file); setDone(file); }); }}>
        <Download size={20} aria-hidden /> {busy ? "Menyiapkan…" : label}
      </button>
      {error && <Notice>{error}</Notice>}
      {done === file && <Notice tone="ok">{file} sudah diunduh. Cek di folder unduhan.</Notice>}
    </div>
  );
}
