// Penulis berkas Excel (.xlsx) sederhana: beberapa lembar, baris judul beku, saringan, dan baris total. Fungsi murni.
// Teks selalu ditulis sebagai teks, jadi isian yang diawali "=" tidak pernah dijalankan sebagai rumus.

import { deflateRawSync } from "zlib";

/** date: teks YYYY-MM-DD, ditulis sebagai tanggal Excel. `total`: dijumlahkan di baris paling bawah. */
export type Column = { title: string; width: number; type?: "text" | "number" | "money" | "date"; total?: boolean };
export type Cell = string | number | null | undefined;
export type Sheet = { name: string; columns: Column[]; rows: Cell[][] };

const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const MAIN = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
const REL = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const PKG = "http://schemas.openxmlformats.org/package/2006";
const TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml";

/** Karakter kendali dan separuh emoji membuat Excel menolak seluruh berkas. */
const esc = (s: string) =>
  s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]|[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g, "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const letter = (i: number): string => (i < 26 ? "" : letter(Math.floor(i / 26) - 1)) + String.fromCharCode(65 + (i % 26));
const serial = (d: string) => Date.parse(`${d}T00:00:00Z`) / 86_400_000 + 25_569;

// Urutan <xf> di STYLES.
const STYLE = { text: 0, number: 0, money: 2, date: 3 } as const;
const TITLE = 1;
const TOTAL = { text: 4, number: 4, money: 5, date: 4 } as const;
const STYLES = `${HEAD}<styleSheet xmlns="${MAIN}"><numFmts count="2"><numFmt numFmtId="164" formatCode="#,##0;[Red]\\-#,##0"/><numFmt numFmtId="165" formatCode="dd/mm/yyyy"/></numFmts>`
  + '<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>'
  + '<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFEFE6D8"/></patternFill></fill></fills>'
  + '<borders count="2"><border/><border><left/><right/><top style="thin"/><bottom/></border></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="6">'
  + '<xf/><xf fontId="1" fillId="2" applyFont="1" applyFill="1"/><xf numFmtId="164" applyNumberFormat="1"/><xf numFmtId="165" applyNumberFormat="1"/>'
  + '<xf fontId="1" borderId="1" applyFont="1" applyBorder="1"/><xf numFmtId="164" fontId="1" borderId="1" applyNumberFormat="1" applyFont="1" applyBorder="1"/></cellXfs></styleSheet>';

function cellXml(ref: string, v: Cell, style: number, isDate = false) {
  if (v === null || v === undefined || v === "") return "";
  if (typeof v === "number") return `<c r="${ref}" s="${style}"><v>${v}</v></c>`;
  if (isDate) return `<c r="${ref}" s="${style}"><v>${serial(v)}</v></c>`;
  return `<c r="${ref}" s="${style}" t="inlineStr"><is><t xml:space="preserve">${esc(v)}</t></is></c>`;
}

function sheetXml({ columns, rows }: Sheet) {
  const row = (n: number, cells: string[]) => `<row r="${n}">${cells.join("")}</row>`;
  const last = rows.length + 1;
  const body = [
    row(1, columns.map((c, i) => cellXml(`${letter(i)}1`, c.title, TITLE))),
    ...rows.map((r, y) => row(y + 2, columns.map((c, i) => cellXml(`${letter(i)}${y + 2}`, r[i], STYLE[c.type ?? "text"], c.type === "date")))),
  ];
  // SUBTOTAL ikut berubah saat barisnya disaring.
  if (rows.length && columns.some((c) => c.total)) {
    body.push(row(last + 1, columns.map((c, i) => {
      const ref = `${letter(i)}${last + 1}`;
      const style = TOTAL[c.type ?? "text"];
      if (!c.total) return i ? `<c r="${ref}" s="${style}"/>` : cellXml(ref, "Total", style);
      const sum = rows.reduce((n, r) => n + (typeof r[i] === "number" ? (r[i] as number) : 0), 0);
      return `<c r="${ref}" s="${style}"><f>SUBTOTAL(9,${letter(i)}2:${letter(i)}${last})</f><v>${sum}</v></c>`;
    })));
  }
  return `${HEAD}<worksheet xmlns="${MAIN}"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>`
    + `<cols>${columns.map((c, i) => `<col min="${i + 1}" max="${i + 1}" width="${c.width}" customWidth="1"/>`).join("")}</cols><sheetData>${body.join("")}</sheetData>`
    + `${rows.length ? `<autoFilter ref="A1:${letter(columns.length - 1)}${last}"/>` : ""}</worksheet>`;
}

export function makeXlsx(sheets: Sheet[]) {
  const list = (f: (s: Sheet, n: number) => string) => sheets.map((s, i) => f(s, i + 1)).join("");
  return zip([
    ["[Content_Types].xml", `${HEAD}<Types xmlns="${PKG}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>`
      + `<Override PartName="/xl/workbook.xml" ContentType="${TYPE}.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="${TYPE}.styles+xml"/>`
      + `${list((_, n) => `<Override PartName="/xl/worksheets/sheet${n}.xml" ContentType="${TYPE}.worksheet+xml"/>`)}</Types>`],
    ["_rels/.rels", `${HEAD}<Relationships xmlns="${PKG}/relationships"><Relationship Id="rId1" Type="${REL}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ["xl/workbook.xml", `${HEAD}<workbook xmlns="${MAIN}" xmlns:r="${REL}"><sheets>${list((s, n) => `<sheet name="${esc(s.name)}" sheetId="${n}" r:id="rId${n}"/>`)}</sheets></workbook>`],
    ["xl/_rels/workbook.xml.rels", `${HEAD}<Relationships xmlns="${PKG}/relationships">${list((_, n) => `<Relationship Id="rId${n}" Type="${REL}/worksheet" Target="worksheets/sheet${n}.xml"/>`)}`
      + `<Relationship Id="rId${sheets.length + 1}" Type="${REL}/styles" Target="styles.xml"/></Relationships>`],
    ["xl/styles.xml", STYLES],
    ...sheets.map((s, i): [string, string] => [`xl/worksheets/sheet${i + 1}.xml`, sheetXml(s)]),
  ]);
}

// ---------- zip ----------

const CRC = Array.from({ length: 256 }, (_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
  return n >>> 0;
});
const crc32 = (b: Buffer) => {
  let c = 0xffffffff;
  for (const x of b) c = CRC[(c ^ x) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};

function zip(files: [string, string][]) {
  const parts: Buffer[] = [];
  const index: Buffer[] = [];
  let offset = 0;
  for (const [path, content] of files) {
    const name = Buffer.from(path);
    const raw = Buffer.from(content);
    const data = deflateRawSync(raw);
    // Isi yang sama dipakai di kepala berkas dan di daftar isi: versi, bendera, deflate, jam, tanggal (1 Jan 1980), CRC, ukuran.
    const info = Buffer.alloc(26);
    [20, 0, 8, 0, 33].forEach((v, i) => info.writeUInt16LE(v, i * 2));
    [crc32(raw), data.length, raw.length].forEach((v, i) => info.writeUInt32LE(v, 10 + i * 4));
    info.writeUInt16LE(name.length, 22);
    const tail = Buffer.alloc(14);
    tail.writeUInt32LE(offset, 10);
    parts.push(Buffer.from("PK\x03\x04"), info, name, data);
    index.push(Buffer.from("PK\x01\x02\x14\x00"), info, tail, name);
    offset += 4 + info.length + name.length + data.length;
  }
  const dir = Buffer.concat(index);
  const end = Buffer.alloc(22);
  end.write("PK\x05\x06");
  end.writeUInt16LE(files.length, 8);
  end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(dir.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...parts, dir, end]);
}
