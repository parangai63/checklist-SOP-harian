import { useEffect, useState } from "react";
import { Camera, Image as ImageIcon, X } from "lucide-react";
import { api, errorText } from "../api";
import { Dialog, LoadState, Notice } from "./ui";

const MAX_SIDE = 1400;
const MAX_BASE64 = 700_000; // sedikit di bawah batas server

async function openImage(file: File): Promise<{ source: CanvasImageSource; width: number; height: number; close: () => void }> {
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.src = url;
  try {
    await img.decode();
  } catch {
    URL.revokeObjectURL(url);
    throw new Error("Foto tidak bisa dibuka. Coba ambil ulang.");
  }
  return { source: img, width: img.naturalWidth, height: img.naturalHeight, close: () => URL.revokeObjectURL(url) };
}

/** Mengecilkan foto supaya hemat kuota. Gambar ulang di kanvas juga membuang data lokasi dari foto. */
async function shrink(file: File): Promise<string> {
  const img = await openImage(file);
  try {
    for (const [side, quality] of [[MAX_SIDE, 0.75], [MAX_SIDE, 0.55], [1000, 0.5]]) {
      const scale = Math.min(1, side / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.max(1, Math.round(img.width * scale));
      c.height = Math.max(1, Math.round(img.height * scale));
      const ctx = c.getContext("2d");
      if (!ctx) break;
      ctx.fillStyle = "#fff"; // PNG transparan tidak menjadi hitam
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.drawImage(img.source, 0, 0, c.width, c.height);
      const data = c.toDataURL("image/jpeg", quality).split(",")[1];
      if (data && data.length <= MAX_BASE64) return data;
    }
  } finally {
    img.close();
  }
  throw new Error("Foto terlalu besar. Coba ambil ulang dari lebih dekat.");
}

/** `value` adalah JPEG base64 tanpa awalan. */
export function PhotoInput({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <div className="space-y-2">
      {value ? (
        <div className="relative">
          <img src={`data:image/jpeg;base64,${value}`} alt={label} className="max-h-72 w-full rounded-xl bg-sunk object-contain" />
          <button type="button" className="btn btn-quiet absolute right-2 top-2 px-3" aria-label="Hapus foto" onClick={() => onChange("")}><X size={20} aria-hidden /></button>
        </div>
      ) : (
        <label className={`btn btn-quiet w-full cursor-pointer focus-within:ring-4 focus-within:ring-accent/40 ${busy ? "opacity-60" : ""}`}>
          <Camera size={20} aria-hidden /> {busy ? "Menyiapkan foto…" : label}
          <input
            type="file" accept="image/*" className="sr-only" disabled={busy}
            onChange={async (e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (!file) return;
              setBusy(true);
              setError("");
              try {
                onChange(await shrink(file));
              } catch (x) {
                setError(errorText(x));
              } finally {
                setBusy(false);
              }
            }}
          />
        </label>
      )}
      {error && <Notice>{error}</Notice>}
    </div>
  );
}

export function PhotoButton({ id, title }: { id: string; title: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="btn btn-quiet" onClick={() => setOpen(true)}><ImageIcon size={20} aria-hidden /> Lihat foto</button>
      {open && <Dialog title={title} onClose={() => setOpen(false)}><Viewer id={id} title={title} /></Dialog>}
    </>
  );
}

/** Foto butuh token masuk, jadi diambil lewat api lalu ditampilkan sebagai blob. */
function Viewer({ id, title }: { id: string; title: string }) {
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");
  const [turn, setTurn] = useState(0);
  useEffect(() => {
    let alive = true;
    let made = "";
    setError("");
    api.photo(id).then((b) => {
      if (!alive) return;
      made = URL.createObjectURL(b);
      setUrl(made);
    }, (e) => alive && setError(errorText(e)));
    return () => {
      alive = false;
      if (made) URL.revokeObjectURL(made);
    };
  }, [id, turn]);
  if (!url) return <LoadState error={error} retry={() => setTurn((t) => t + 1)} />;
  return <a href={url} target="_blank" rel="noreferrer"><img src={url} alt={title} className="w-full rounded-xl" /></a>;
}
