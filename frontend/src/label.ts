// Label prepare untuk printer thermal 58 mm lewat Bluetooth (Chrome di Android atau komputer, halaman HTTPS).
// Isi, lebar, dan alamat layanannya mengikuti app lama yang sudah terbukti jalan di EPPOS RPP02.

const SERVICE = "000018f0-0000-1000-8000-00805f9b34fb";
const WRITE = "00002af1-0000-1000-8000-00805f9b34fb";
const WIDTH = 32;
const CHUNK = 100; // printer murah kehilangan data kalau dikirim lebih besar

export type LabelJob = { sku: string; item: string; batch: string; producedOn: string; expiresOn: string | null; by: string; code: string };

type Characteristic = { writeValue?: (d: Uint8Array) => Promise<void>; writeValueWithoutResponse: (d: Uint8Array) => Promise<void> };
type BtDevice = EventTarget & { name?: string; gatt: { connect: () => Promise<{ getPrimaryService: (s: string) => Promise<{ getCharacteristic: (c: string) => Promise<Characteristic> }> }> } };
const bluetooth = () => (navigator as unknown as { bluetooth?: { requestDevice: (o: object) => Promise<BtDevice> } }).bluetooth;
export const canPrint = () => !!bluetooth();

const ascii = (s: string) => s.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, "-").normalize("NFD").replace(/[^\x20-\x7e]/g, "");
const day = (d: string | null) => (d ? d.split("-").reverse().join("/") : "-");

function row(label: string, value: string) {
  const room = WIDTH - 8;
  const lines: string[] = [];
  let rest = ascii(value) || "-";
  while (rest.length > room) {
    const space = rest.lastIndexOf(" ", room);
    const cut = space < 8 ? room : space;
    lines.push(rest.slice(0, cut));
    rest = rest.slice(cut).trimStart();
  }
  return [...lines, rest].map((l, i) => (i ? " ".repeat(8) : label.padEnd(8)) + l);
}

export function labelLines(j: LabelJob) {
  const bar = "-".repeat(WIDTH);
  return [
    bar, "        KOPI PARANG PREP", bar, ...row("SKU", j.sku), ...row("ITEM", j.item), ...row("BATCH", j.batch), ...row("PROD", day(j.producedOn)), ...row("EXP", day(j.expiresOn)), ...row("PIC", j.by),
    ...(j.code ? row("KODE", j.code) : []), bar, "    Tempelkan pada container",
  ];
}

function bytes(j: LabelJob, copies: number) {
  const out = [0x1b, 0x40];
  const put = (s: string) => out.push(...new TextEncoder().encode(s));
  for (let i = 0; i < copies; i++) {
    for (const l of labelLines(j)) {
      const bold = l.startsWith("EXP ");
      if (bold) out.push(0x1b, 0x45, 1);
      put(`${l}\n`);
      if (bold) out.push(0x1b, 0x45, 0);
    }
    put("\n\n\n");
  }
  return new Uint8Array(out);
}

let printer: Characteristic | null = null;
export const isConnected = () => !!printer;

/** Harus dipanggil langsung dari ketukan tombol, karena browser membuka pemilih perangkat. */
export async function connectPrinter() {
  const dev = await bluetooth()!.requestDevice({ filters: [{ services: [SERVICE] }], optionalServices: [SERVICE] });
  dev.addEventListener("gattserverdisconnected", () => { printer = null; });
  const service = await (await dev.gatt.connect()).getPrimaryService(SERVICE);
  printer = await service.getCharacteristic(WRITE);
}

export async function printLabel(j: LabelJob, copies: number) {
  if (!printer) await connectPrinter();
  const data = bytes(j, copies);
  for (let i = 0; i < data.length; i += CHUNK) {
    if (!printer) throw new Error("Printer terputus di tengah cetakan. Coba lagi.");
    const part = data.slice(i, i + CHUNK);
    await (printer.writeValue ? printer.writeValue(part) : printer.writeValueWithoutResponse(part));
  }
}

export function printerError(e: unknown) {
  const name = (e as { name?: string })?.name;
  if (name === "NotFoundError") return "Belum ada printer yang dipilih. Pastikan printer menyala dan Bluetooth aktif, lalu coba lagi.";
  if (name === "SecurityError" || name === "NotAllowedError") return "Bluetooth diblokir untuk halaman ini. Izinkan Bluetooth di pengaturan Chrome.";
  if (name === "NetworkError") return "Tidak bisa terhubung ke printer. Matikan lalu nyalakan printernya, kemudian coba lagi.";
  return e instanceof Error ? e.message : "Label belum tercetak. Coba lagi.";
}

/** Cadangan tanpa Web Bluetooth: dialog cetak bawaan perangkat dengan kertas 58 mm. */
export function printFromBrowser(j: LabelJob, copies: number) {
  const f = document.createElement("iframe");
  f.style.cssText = "position:fixed;width:0;height:0;border:0";
  document.body.append(f);
  const d = f.contentDocument!;
  const style = d.createElement("style");
  style.textContent = "@page{size:58mm auto;margin:2mm}body{margin:0}pre{font:8.5px/1.35 monospace;margin:0;break-after:page}pre:last-child{break-after:auto}";
  d.head.append(style);
  for (let i = 0; i < copies; i++) {
    const p = d.createElement("pre");
    p.textContent = labelLines(j).join("\n");
    d.body.append(p);
  }
  f.contentWindow!.addEventListener("afterprint", () => f.remove());
  f.contentWindow!.print();
}
