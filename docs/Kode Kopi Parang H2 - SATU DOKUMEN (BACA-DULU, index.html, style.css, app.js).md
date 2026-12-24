# **Kopi Parang \- Kode Web App (Paket H2) \- satu dokumen**

## **BACA-DULU**

KOPI PARANG \- SISTEM TIGA DIRI (Paket H2, 9 Des 2026\)  
Kode tampilan lengkap untuk tim IT.

ISI  
1\. index.html  : kerangka halaman (95 baris)  
2\. style.css   : semua tampilan/CSS (847 baris)  
3\. app.js      : semua logika aplikasi (8892 baris, JavaScript biasa, tanpa framework)  
   Tiga file di atas harus ada di folder yang sama. Buka index.html.  
4\. KopiParang\_SistemTigaDiri\_Paket-H2\_utuh.html : isi yang sama, digabung jadi SATU file  
   (CSS dan JS di dalam). Ini bentuk yang dipakai di Google Apps Script.

YANG TIDAK ADA DI PAKET INI  
\- File server Google Apps Script (.gs: Kode, Data, Simpan, Arsip, Raport). Minta ke pemilik.  
\- Data kedai (file JSON di Drive) dan arsip bulanan. Diekspor pemilik saat hari pindah.  
\- Kode kedai (ACCESS\_CODE). Dikirim pemilik lewat jalur aman, jangan di grup.  
\- PIN awal staf: diganti placeholder GANTI-PIN-AWAL di file ini. Nilai aslinya dari pemilik.

CARA KERJA SINGKAT  
\- Tampilan memanggil server lewat google.script.run dengan 6 fungsi:  
  loadData, saveData, listArchive, loadArchive, cadanganSekarang, cadanganJikaPerlu.  
  Cari "google.script.run" di app.js (6 tempat).  
\- Di luar Apps Script (halaman dibuka biasa), SYNC=false dan app hanya menyimpan di browser  
  (localStorage), tidak ada sinkron antar perangkat. Untuk server sendiri, 6 panggilan itu  
  perlu diganti ke API server IT.  
\- Data hidup \= satu objek JSON (schema, cfg, staff, tasks, days, rv, kn, sm).  
  Gabung data: cap waktu 'u' paling baru menang, per butir.  
\- Sumber luar yang dimuat dari internet: font Plus Jakarta Sans (Google Fonts) dan  
  qrcodejs (cdnjs, untuk QR di menu Perencana).

YANG TIDAK BOLEH BERUBAH  
\- id area (bar, gst, km, dpr, hlm, ksr, hd) karena sudah ada di QR cetakan,  
  id tugas, id staf, dan awalan kunci data (b\_ r\_ p\_ e\_ s\_ x\_ l\_ m\_ n\_).

CATATAN JUJUR  
\- Semua tes yang pernah dijalankan adalah simulasi di browser (Chromium/Playwright),  
  bukan di server Apps Script asli atau tablet di kedai.  
\- PIN dicek di sisi perangkat. QR dan absen tidak membuktikan staf benar-benar di kedai.  
\- Dokumen penjelasan lengkap untuk IT: "Serah Terima Web App Kopi Parang untuk Tim IT".

## **index.html (kerangka halaman, 95 baris)**

\<\!doctype html\>  
\<html lang="id"\>  
\<head\>  
\<meta charset="utf-8"\>  
\<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"\>  
\<title\>Kopi Parang Checklist\</title\>  
\<link rel="preconnect" href="https\://fonts.googleapis.com"\>  
\<link rel="preconnect" href="https\://fonts.gstatic.com" crossorigin\>  
\<link rel="stylesheet" href="https\://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800\&display=swap"\>  
\<link rel="stylesheet" href="style.css"\>  
\</head\>

\<body\>  
\<div class="app" id="lockwrap"\>  
\<div class="lock" id="gate" hidden\>  
  \<div\>\<p class="eyebrow"\>Kopi Parang\</p\>\<h1\>Kode kedai\</h1\>\</div\>  
  \<p class="small muted"\>Masukkan kode kedai untuk membuka data. Tanya head kalau belum punya.\</p\>  
  \<label class="f"\>Kode\<input type="password" id="gateKode" autocomplete="off" maxlength="60"\>\</label\>  
  \<div class="btnrow"\>\<button type="button" class="btn" id="gateGo"\>Buka\</button\>\</div\>  
  \<p class="small" id="gateMsg" style="color:var(--miss)"\>\</p\>  
\</div\>  
\<div class="lock" id="lock" hidden\>  
  \<div\>\<p class="eyebrow"\>Kopi Parang\</p\>\<h1\>Masuk\</h1\>\</div\>  
  \<p class="small muted" id="lgHint"\>Pilih nama lo, lalu masukkan PIN.\</p\>  
  \<label class="f"\>Nama\<select id="lgName"\>\</select\>\</label\>  
  \<label class="f"\>\<span id="lgPinLabel"\>PIN\</span\>\<input type="password" id="lgPin" autocomplete="off" maxlength="24"\>\</label\>  
  \<label class="f" id="lgNewWrap" hidden\>Ulangi PIN baru\<input type="password" id="lgPin2" autocomplete="off" maxlength="24"\>\</label\>  
  \<div class="btnrow"\>\<button type="button" class="btn" id="lgGo"\>Masuk\</button\>\</div\>  
  \<p class="small" id="lgMsg" style="color:var(--miss)"\>\</p\>  
  \<p class="status-line"\>\<span id="lgSync"\>\</span\>\</p\>  
\</div\>  
\</div\>  
\<div class="app" id="app" hidden\>  
  \<div class="side"\>  
    \<header class="head"\>  
      \<div class="brand"\>\<i class="mark" aria-hidden="true"\>\</i\>\<p class="eyebrow" id="hEye"\>Kopi Parang\</p\>\</div\>  
      \<h1 id="hTitle"\>Memuat…\</h1\>  
      \<div class="meta"\>\<span id="hWho"\>\</span\>\<span class="chip" id="hShift"\>\</span\>\<span id="hDate"\>\</span\>\</div\>  
      \<button type="button" class="btn quiet back" id="bBack" hidden\>\</button\>  
    \</header\>  
    \<nav class="tabs" role="tablist" aria-label="Peran"\>  
      \<button role="tab" id="t-home" data-tab="home" hidden aria-selected="true"\>\<svg viewBox="0 0 24 24" aria-hidden="true"\>\<path d="M4 11l8-7 8 7v9H4z"/\>\</svg\>\<b\>Beranda\</b\>\<span\>ringkasan shift\</span\>\</button\>  
      \<button role="tab" id="t-kerja" data-tab="kerja" hidden aria-selected="false" tabindex="-1"\>\<svg viewBox="0 0 24 24" aria-hidden="true"\>\<rect x="5" y="4" width="14" height="17" rx="2.5"/\>\<path d="M9 4.5h6v2.5H9z"/\>\<path d="m8.8 13.2 2.2 2.2 4.2-4.4"/\>\</svg\>\<b\>Checklist\</b\>\<span\>kerjakan dan centang\</span\>\<i class="dot" id="kDot" hidden\>\</i\>\</button\>  
      \<button role="tab" id="t-kasir" data-tab="kasir" hidden aria-selected="false" tabindex="-1"\>\<svg viewBox="0 0 24 24" aria-hidden="true"\>\<path d="M6 3.5h12v17l-2.4-1.6-2.4 1.6-2.4-1.6-2.4 1.6L6 20.5z"/\>\<path d="M9 8.5h6M9 12h6"/\>\</svg\>\<b\>Kasir\</b\>\<span\>buka, tutup, laporan\</span\>\</button\>  
      \<button role="tab" id="t-kopi" data-tab="kopi" hidden aria-selected="false" tabindex="-1"\>\<svg viewBox="0 0 24 24" aria-hidden="true"\>\<path d="M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z"/\>\<path d="M16 10h1.5a2.5 2.5 0 0 1 0 5H16"/\>\<path d="M8 3.5c0 1.2 1 1.2 1 2.4M12 3.5c0 1.2 1 1.2 1 2.4"/\>\</svg\>\<b\>Kopi\</b\>\<span\>beans, resep\</span\>\</button\>  
      \<button role="tab" id="t-sop" data-tab="sop" hidden aria-selected="false" tabindex="-1"\>\<svg viewBox="0 0 24 24" aria-hidden="true"\>\<path d="M5 4.5h9a3 3 0 0 1 3 3V20H8a3 3 0 0 1-3-3z"/\>\<path d="M5 17a3 3 0 0 1 3-3h9"/\>\<path d="M9 8h5"/\>\</svg\>\<b\>SOP\</b\>\<span\>buku saku\</span\>\</button\>  
      \<button role="tab" id="t-stok" data-tab="stok" aria-selected="false" tabindex="-1" hidden\>\<b\>Info stok\</b\>\</button\>  
      \<button role="tab" id="t-laporan" data-tab="laporan" aria-selected="false" tabindex="-1" hidden\>\<b\>Laporan\</b\>\</button\>  
      \<button role="tab" id="t-raport" data-tab="raport" aria-selected="false" tabindex="-1" hidden\>\<b\>Raport\</b\>\</button\>  
      \<button role="tab" id="t-px" data-tab="px" hidden aria-selected="false" tabindex="-1"\>\<b\>Raport personal\</b\>\</button\>  
      \<button role="tab" id="t-periksa" data-tab="periksa" hidden aria-selected="false" tabindex="-1"\>\<svg viewBox="0 0 24 24" aria-hidden="true"\>\<path d="M12 3.2 5 6v5.6c0 4.2 2.9 7.6 7 9.2 4.1-1.6 7-5 7-9.2V6z"/\>\<path d="m9 12.2 2.1 2.1 3.9-4"/\>\</svg\>\<b\>Pemeriksa\</b\>\<span\>approval dan raport\</span\>\<i class="dot" id="pDot" hidden\>\</i\>\</button\>  
      \<button role="tab" id="t-atur" data-tab="atur" hidden aria-selected="false" tabindex="-1"\>\<svg viewBox="0 0 24 24" aria-hidden="true"\>\<path d="M5 7h8M17 7h2M5 17h2M11 17h8"/\>\<circle cx="15" cy="7" r="2"/\>\<circle cx="9" cy="17" r="2"/\>\</svg\>\<b\>Perencana\</b\>\<span\>staf, tugas, QR\</span\>\</button\>  
      \<button role="tab" id="t-kal" data-tab="kal" aria-selected="false" tabindex="-1" hidden\>\<b\>Kalibrasi\</b\>\</button\>  
      \<button role="tab" id="t-bel" data-tab="bel" aria-selected="false" tabindex="-1" hidden\>\<b\>Belajar\</b\>\</button\>  
      \<button role="tab" id="t-lain" data-tab="lain" aria-selected="false" tabindex="-1" hidden\>\<b\>Lainnya\</b\>\</button\>  
      \<button role="tab" id="t-profil" data-tab="profil" aria-selected="false" tabindex="-1" hidden\>\<b\>Profil\</b\>\</button\>  
      \<button role="tab" id="g-dash" data-grp="dash" aria-selected="false" tabindex="-1" hidden\>\<svg viewBox="0 0 24 24" aria-hidden="true"\>\<path d="M5 20V10M12 20V4M19 20v-7"/\>\</svg\>\<b\>Dashboard\</b\>\<span\>raport dan approval\</span\>\<em class="dot" id="gDot" hidden\>\</em\>\</button\>  
      \<button role="tab" id="g-tugas" data-grp="tugas" aria-selected="false" tabindex="-1" hidden\>\<svg viewBox="0 0 24 24" aria-hidden="true"\>\<rect x="5" y="4" width="14" height="17" rx="2.5"/\>\<path d="M9 4.5h6v2.5H9z"/\>\<path d="m8.8 13.2 2.2 2.2 4.2-4.4"/\>\</svg\>\<b\>Tugas\</b\>\<span\>checklist shift ini\</span\>\</button\>  
      \<button role="tab" id="g-lain" data-grp="lain" aria-selected="false" tabindex="-1" hidden\>\<svg viewBox="0 0 24 24" aria-hidden="true"\>\<path d="M4 7h16M4 12h16M4 17h16"/\>\</svg\>\<b\>Lainnya\</b\>\<span\>kasir, kopi, SOP, stok\</span\>\</button\>  
      \<button role="tab" id="g-profil" data-grp="profil" aria-selected="false" tabindex="-1" hidden\>\<svg viewBox="0 0 24 24" aria-hidden="true"\>\<circle cx="12" cy="8" r="4"/\>\<path d="M4 20c1-4 4-6 8-6s7 2 8 6"/\>\</svg\>\<b\>Profil\</b\>\<span\>akun dan keluar\</span\>\</button\>  
    \</nav\>  
    \<section class="tools" aria-label="Akun"\>  
      \<div class="toolrow"\>  
        \<button type="button" class="btn quiet" id="bTheme"\>Tema: ikut sistem\</button\>  
        \<button type="button" class="btn quiet" id="bPin"\>Ganti PIN\</button\>  
        \<button type="button" class="btn quiet" id="bOut"\>Keluar\</button\>  
      \</div\>  
      \<p class="status-line"\>\<span id="storeNote"\>Tersimpan di browser ini.\</span\> \<span id="sync"\>\</span\>\</p\>  
      \<p class="status-line small muted" id="verLine"\>\</p\>  
    \</section\>  
  \</div\>  
  \<div id="bannerBox"\>\<div id="banner" hidden\>\</div\>\<div id="verBar" class="banner gold" hidden\>\</div\>\<div id="offBar" class="banner gold" hidden\>\</div\>\</div\>  
  \<div id="simBar" class="simbar" hidden\>\</div\>  
  \<main\>  
    \<section class="panel" id="p-home" role="tabpanel"\>\<div id="home" class="panel"\>\</div\>\</section\>  
    \<section class="panel" id="p-kerja" role="tabpanel" hidden\>\<div id="kerja" class="panel"\>\</div\>\</section\>  
    \<section class="panel" id="p-kasir" role="tabpanel" hidden\>\<div id="kasir" class="panel"\>\</div\>\</section\>  
    \<section class="panel" id="p-kopi" role="tabpanel" hidden\>\<div id="kopi" class="panel"\>\</div\>\</section\>  
    \<section class="panel" id="p-sop" role="tabpanel" hidden\>\<div id="sop" class="panel"\>\</div\>\</section\>  
    \<section class="panel" id="p-stok" role="tabpanel" hidden\>\<div id="stok" class="panel"\>\</div\>\</section\>  
    \<section class="panel" id="p-laporan" role="tabpanel" hidden\>\<div id="laporan" class="panel"\>\</div\>\</section\>  
    \<section class="panel" id="p-raport" role="tabpanel" hidden\>\<div id="raport" class="panel"\>\</div\>\</section\>  
    \<section class="panel" id="p-kal" role="tabpanel" hidden\>\<div id="kal" class="panel"\>\</div\>\</section\>  
    \<section class="panel" id="p-bel" role="tabpanel" hidden\>\<div id="bel" class="panel"\>\</div\>\</section\>  
    \<section class="panel" id="p-lain" role="tabpanel" hidden\>\<div id="lain" class="panel"\>\</div\>\</section\>  
    \<section class="panel" id="p-profil" role="tabpanel" hidden\>\<div id="profil" class="panel"\>\</div\>\</section\>  
    \<section class="panel" id="p-periksa" role="tabpanel" hidden\>\<div id="periksa" class="panel"\>\</div\>\</section\>  
    \<section class="panel" id="p-px" role="tabpanel" hidden\>\<div id="px" class="panel"\>\</div\>\</section\>  
    \<section class="panel" id="p-atur" role="tabpanel" hidden\>\<div id="atur" class="panel"\>\</div\>\</section\>  
  \</main\>  
\</div\>  
\<script src="app.js"\>\</script\>  
\</body\>  
\</html\>

## **style.css (847 baris)**

/\* Kopi Parang: hijau daun kopi di atas abu kehijauan yang tenang, header cokelat espresso bermotif parang.  
   Emas sogan dipakai hanya untuk "menunggu". Merah bata hanya untuk yang terlewat atau ditolak. \*/  
:root{  
  \--paper:\#ECEFEC; \--surface:\#FFFFFF; \--ink:\#1F1A16; \--muted:\#5C655F; \--line:\#D5DBD6; \--line-2:\#C2CAC4;  
  \--accent:\#1B6A50; \--accent-ink:\#FFFFFF; \--accent-soft:\#DAEDE3; \--accent-faint:\#EEF6F1;  
  \--gold:\#A8680F; \--gold-soft:\#F8EBCD; \--gold-ink:\#5B3A05;  
  \--miss:\#B0402E; \--miss-soft:\#F7E1DB;  
  \--brand:\#2A1D17; \--brand-2:\#3A2A21; \--brand-ink:\#F6EEE6; \--brand-muted:\#CDBBAA;  
  \--shadow:0 1px 2px rgba(42,29,23,.06),0 6px 18px rgba(42,29,23,.06);  
  \--parang:url("data:image/svg+xml,%3Csvg xmlns='http\://www\.w3.org/2000/svg' width='72' height='72'%3E%3Cdefs%3E%3Cpattern id='p' width='36' height='36' patternUnits='userSpaceOnUse' patternTransform='rotate(-38)'%3E%3Cpath d='M-2 9c6-9 12-9 18 0s12 9 18 0 12-9 18 0' fill='none' stroke='white' stroke-width='2.2' stroke-opacity='.10'/%3E%3Cpath d='M-2 27c6-9 12-9 18 0s12 9 18 0 12-9 18 0' fill='none' stroke='white' stroke-width='2.2' stroke-opacity='.10'/%3E%3C/pattern%3E%3C/defs%3E%3Crect width='72' height='72' fill='url(%23p)'/%3E%3C/svg%3E");  
  \--f:"Plus Jakarta Sans","Segoe UI",system-ui,-apple-system,Roboto,sans-serif;  
  color-scheme:light;  
}  
@media (prefers-color-scheme: dark){  
  :root:not(\[data-theme="light"\]){  
    \--paper:\#13100E; \--surface:\#1E1A17; \--ink:\#EEE8E1; \--muted:\#A8A097; \--line:\#352E28; \--line-2:\#463D35;  
    \--accent:\#5FC29E; \--accent-ink:\#0B1A13; \--accent-soft:\#1D3A2F; \--accent-faint:\#18281F;  
    \--gold:\#E3AE4A; \--gold-soft:\#3A2B0E; \--gold-ink:\#F4D99D;  
    \--miss:\#EE8C79; \--miss-soft:\#3B211B;  
    \--brand:\#1B120D; \--brand-2:\#2A1D15; \--brand-ink:\#F2E8DD; \--brand-muted:\#BBA894;  
    \--shadow:0 1px 2px rgba(0,0,0,.4),0 6px 18px rgba(0,0,0,.3);  
    color-scheme:dark;  
  }  
}  
:root\[data-theme="dark"\]{  
  \--paper:\#13100E; \--surface:\#1E1A17; \--ink:\#EEE8E1; \--muted:\#A8A097; \--line:\#352E28; \--line-2:\#463D35;  
  \--accent:\#5FC29E; \--accent-ink:\#0B1A13; \--accent-soft:\#1D3A2F; \--accent-faint:\#18281F;  
  \--gold:\#E3AE4A; \--gold-soft:\#3A2B0E; \--gold-ink:\#F4D99D;  
  \--miss:\#EE8C79; \--miss-soft:\#3B211B;  
  \--brand:\#1B120D; \--brand-2:\#2A1D15; \--brand-ink:\#F2E8DD; \--brand-muted:\#BBA894;  
  \--shadow:0 1px 2px rgba(0,0,0,.4),0 6px 18px rgba(0,0,0,.3);  
  color-scheme:dark;  
}  
\*,\*::before,\*::after{box-sizing:border-box}  
html{-webkit-text-size-adjust:100%;padding-top:env(safe-area-inset-top,0px)}  
body{margin:0;background:var(--paper);color:var(--ink);font-family:var(--f);font-size:16px;line-height:1.5;-webkit-font-smoothing:antialiased;font-variant-numeric:tabular-nums}  
body::before{content:"";position:fixed;inset:0 0 auto;height:env(safe-area-inset-top,0px);z-index:40;background:var(--brand)}  
\[hidden\]{display:none\!important}  
h1,h2,h3{font-family:var(--f);font-weight:700;line-height:1.2;margin:0;text-wrap:balance;letter-spacing:-0.015em}  
p{margin:0}  
button,select,input,textarea{font:inherit;color:inherit}  
.eyebrow{font-size:13px;font-weight:600;color:var(--muted)}  
.muted{color:var(--muted)}  
.small{font-size:14px}  
:focus-visible{outline:3px solid color-mix(in srgb,var(--accent) 55%,transparent);outline-offset:2px}

/\* \---------- kerangka \---------- \*/  
.app{max-width:760px;margin:0 auto;padding-left:max(16px,env(safe-area-inset-left,0px));padding-right:max(16px,env(safe-area-inset-right,0px));padding-block:14px calc(110px \+ env(safe-area-inset-bottom,0px));  
  display:grid;grid-template-columns:minmax(0,1fr);grid-template-areas:"head" "banner" "main" "tools";gap:0}  
.side{display:contents}  
.head{grid-area:head;display:grid;gap:8px;padding:14px 16px 14px;margin-bottom:16px;border-radius:22px;color:var(--brand-ink);  
  background:var(--parang),linear-gradient(150deg,var(--brand-2),var(--brand));background-size:72px 72px,auto;box-shadow:var(--shadow)}  
.brand{display:flex;align-items:center;gap:9px}  
.brand .mark{width:26px;height:26px;border-radius:8px;background:var(--parang),var(--accent);background-size:26px 26px,auto;box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.25)}  
.head .eyebrow{color:var(--brand-muted);font-weight:700;font-size:14px;letter-spacing:.01em}  
.head h1{font-size:clamp(22px,6vw,30px);font-weight:800;color:var(--brand-ink)}  
.meta{display:flex;flex-wrap:wrap;gap:6px 8px;align-items:center;font-size:13px;color:var(--brand-muted)}  
.meta\>\*{display:inline-flex;align-items:center;border-radius:999px;padding:3px 11px;background:rgba(255,255,255,.1);color:var(--brand-ink);font-weight:500;white-space:nowrap}  
.meta .chip{border:0;background:rgba(255,255,255,.18);color:\#fff;font-weight:700}  
.chip{display:inline-flex;align-items:center;gap:6px;border:1px solid var(--line);border-radius:999px;padding:2px 11px;font-size:12.5px;font-weight:600;color:var(--ink);background:var(--surface)}  
\#bannerBox{grid-area:banner}  
main{grid-area:main;min-width:0}  
.tools{grid-area:tools}

/\* tab bawah (HP/tablet), sidebar (layar lebar) \*/  
nav.tabs{position:fixed;left:0;right:0;bottom:0;z-index:30;display:grid;gap:4px;background:color-mix(in srgb,var(--surface) 94%,transparent);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);  
  border-top:1px solid var(--line);padding:6px max(10px,env(safe-area-inset-left,0px)) calc(6px \+ env(safe-area-inset-bottom,0px));box-shadow:0 \-8px 24px rgba(0,0,0,.07)}  
nav.tabs button{position:relative;appearance:none;background:none;border:0;border-radius:14px;padding:7px 2px 6px;cursor:pointer;color:var(--muted);min-width:0;display:grid;justify-items:center;gap:2px;font-family:var(--f)}  
nav.tabs svg{width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}  
nav.tabs b{display:block;font-size:11.5px;font-weight:700;color:inherit;letter-spacing:0}  
nav.tabs span{display:none}  
nav.tabs button\[aria-selected="true"\]{color:var(--accent);background:var(--accent-soft)}  
nav.tabs button:focus-visible{outline-offset:-2px}  
nav.tabs .dot{position:absolute;top:3px;right:calc(50% \- 22px);min-width:18px;height:18px;padding:0 5px;border-radius:9px;background:var(--gold);color:\#fff;font-size:11px;font-weight:700;line-height:18px;text-align:center;font-style:normal;box-shadow:0 0 0 2px var(--surface)}

.banner{border:1px solid var(--miss);background:var(--miss-soft);color:var(--ink);border-radius:var(--r-sm,12px);padding:12px 14px;font-size:14px;margin-bottom:16px}  
.banner.gold{border-color:\#d9b25a;background:\#fbf1d6}  
.banner.info{border-color:var(--accent);background:var(--accent-soft)}

.tools{display:grid;gap:12px;margin-top:34px;padding-top:16px;border-top:1px solid var(--line)}  
.toolrow{display:flex;flex-wrap:wrap;gap:8px;align-items:center}  
.status-line{font-size:12.5px;color:var(--muted)}  
\#exportBox{width:100%;font-size:12px;min-height:120px}

/\* \---------- panel dan bentuk dasar \---------- \*/  
.panel{display:grid;gap:14px}  
.part{display:grid;gap:10px;padding-top:6px;align-content:start;min-width:0}  
.part h3{font-size:18px}  
.part .q{color:var(--muted);font-size:14px;margin-top:-4px;max-width:62ch}  
label.f{display:grid;gap:6px;font-size:13.5px;font-weight:600;color:var(--muted);min-width:0}  
input\[type=text\],input\[type=date\],input\[type=password\],input\[type=number\],input\[type=time\],select,textarea{width:100%;font-size:16px;font-weight:500;color:var(--ink);background:var(--surface);border:1.5px solid var(--line);border-radius:12px;padding:11px 13px;min-width:0;max-width:100%;transition:border-color .15s,box-shadow .15s}  
input\[type=password\]{letter-spacing:.18em}  
input:focus,select:focus,textarea:focus{outline:0;border-color:var(--accent);box-shadow:0 0 0 3px color-mix(in srgb,var(--accent) 22%,transparent)}  
select{min-height:48px}  
textarea{resize:vertical;min-height:70px;line-height:1.45}  
input::placeholder,textarea::placeholder{color:var(--muted);opacity:.7;font-weight:400}  
input:disabled,textarea:disabled,select:disabled{opacity:.6;background:var(--paper)}  
.row2{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:10px}  
@media (max-width:460px){.row2{grid-template-columns:minmax(0,1fr)}}  
.chk{display:flex;gap:10px;align-items:flex-start;font-size:15px;font-weight:500;cursor:pointer}  
.chk input{width:22px;height:22px;margin:1px 0 0;accent-color:var(--accent);flex:none}

.btn{appearance:none;font-weight:700;font-size:15px;border-radius:12px;padding:12px 18px;min-height:46px;cursor:pointer;border:1.5px solid var(--accent);background:var(--accent);color:var(--accent-ink);line-height:1.2;box-shadow:0 1px 0 rgba(0,0,0,.08);transition:transform .08s,filter .15s}  
.btn:active{transform:scale(.98)}  
.btn:hover{filter:brightness(1.06)}  
.btn.ghost{background:transparent;color:var(--accent);box-shadow:none}  
.btn.quiet{background:var(--surface);color:var(--ink);border-color:var(--line-2);font-weight:600;font-size:14px;padding:9px 14px;min-height:42px;box-shadow:none}  
.btn.danger{background:var(--miss);border-color:var(--miss);color:\#fff}  
.btn:disabled{opacity:.45;cursor:not-allowed;filter:none;transform:none}  
.btnrow{display:flex;flex-wrap:wrap;gap:10px;align-items:center}  
.saved{font-size:13px;color:var(--muted)}  
.empty{color:var(--muted);font-size:14.5px;padding:18px 14px;text-align:center;border:1.5px dashed var(--line-2);border-radius:var(--r,16px);background:color-mix(in srgb,var(--surface) 60%,transparent)}  
.back{justify-self:start}

.calhead{display:flex;align-items:center;justify-content:space-between;gap:10px}  
.calhead\>div{min-width:0;text-align:center}  
.calhead h2{font-size:clamp(19px,5vw,24px)}  
.round{appearance:none;border:1.5px solid var(--line-2);background:var(--surface);color:var(--ink);border-radius:999px;width:44px;height:44px;cursor:pointer;flex:none;font-size:18px}  
.round:disabled{opacity:.35;cursor:default}

.seg{display:flex;gap:4px;background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:4px;overflow-x:auto;scrollbar-width:none}  
.seg::-webkit-scrollbar{display:none}  
.seg button{appearance:none;flex:1 0 auto;border:0;background:transparent;border-radius:10px;padding:9px 12px;min-height:40px;cursor:pointer;font-size:14px;font-weight:700;color:var(--muted);white-space:nowrap}  
.seg button\[aria-pressed="true"\]{background:var(--accent);color:var(--accent-ink);box-shadow:0 1px 3px rgba(0,0,0,.18)}

.chips{display:flex;flex-wrap:wrap;gap:8px}  
.chips button{appearance:none;border:1.5px solid var(--line-2);background:var(--surface);color:var(--ink);border-radius:999px;padding:9px 15px;min-height:42px;cursor:pointer;font-size:14px;font-weight:600;min-width:0;transition:background .12s,border-color .12s}  
.chips button\[aria-pressed="true"\]{border-color:var(--accent);background:var(--accent-soft);color:var(--accent);font-weight:700}  
.chips button:disabled{opacity:.45;cursor:not-allowed}

/\* kartu \*/  
.card{background:var(--surface);border:1px solid var(--line);border-radius:var(--r,16px);padding:16px;display:grid;gap:11px;min-width:0;box-shadow:var(--shadow)}  
.card.warn{border-color:color-mix(in srgb,var(--miss) 55%,var(--line));background:var(--miss-soft)}  
.card.ok{border-color:color-mix(in srgb,var(--accent) 55%,var(--line));background:var(--accent-faint)}  
.card h3{font-size:18px}  
details.card\>summary{list-style:none;cursor:pointer;display:flex;align-items:center;gap:10px;flex-wrap:wrap;font-size:16px}  
details.card\>summary::-webkit-details-marker{display:none}  
details.card\>summary::after{content:"";margin-left:auto;width:9px;height:9px;border-right:2px solid var(--muted);border-bottom:2px solid var(--muted);transform:rotate(45deg);transition:transform .15s}  
details.card\[open\]\>summary::after{transform:rotate(-135deg)}  
.who{display:flex;flex-wrap:wrap;gap:8px 10px;align-items:center}  
.who b,.who h3{font-weight:700}

/\* kartu area \*/  
.acard{position:relative;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:6px 12px;align-items:center;background:var(--surface);border:1px solid var(--line);border-radius:var(--r,16px);padding:14px 16px 14px 22px;cursor:pointer;text-align:left;width:100%;appearance:none;color:inherit;box-shadow:var(--shadow);overflow:hidden;transition:transform .08s}  
.acard:active{transform:scale(.992)}  
.acard::before{content:"";position:absolute;left:0;top:0;bottom:0;width:6px;background:var(--line-2)}  
.acard.s-kerja::before{background:var(--accent)}  
.acard.s-ajukan::before{background:var(--gold)}  
.acard.s-setuju::before{background:var(--accent)}  
.acard.s-kembali::before{background:var(--miss)}  
.acard b{font-size:17px;font-weight:700}  
.acard small{display:block;color:var(--muted);font-size:13px;font-weight:500}  
.acard .bar{grid-column:1 / \-1;height:7px;border-radius:99px;background:var(--line);overflow:hidden}  
.acard .bar i{display:block;height:100%;background:var(--accent);border-radius:99px;transition:width .3s}  
.acard.s-ajukan .bar i{background:var(--gold)}  
.acard.dis{opacity:.55;cursor:default}  
.st{display:inline-flex;align-items:center;font-size:12px;font-weight:700;padding:3px 10px;border-radius:999px;border:1px solid var(--line-2);color:var(--muted);white-space:nowrap;background:var(--surface)}  
.st.kerja{border-color:transparent;background:var(--accent-soft);color:var(--accent)}  
.st.ajukan{border-color:transparent;background:var(--gold-soft);color:var(--gold-ink)}  
.st.setuju{border-color:transparent;background:var(--accent);color:var(--accent-ink)}  
.st.kembali{border-color:transparent;background:var(--miss);color:\#fff}  
.st.late{border-color:color-mix(in srgb,var(--miss) 60%,transparent);color:var(--miss);background:transparent}  
.cnt{font-size:13px;font-weight:700;flex:none;min-width:34px;text-align:right}

/\* daftar tugas \*/  
.grp{background:var(--surface);border:1px solid var(--line);border-radius:var(--r,16px);overflow:hidden;box-shadow:var(--shadow)}  
.grp\>summary{list-style:none;cursor:pointer;display:flex;align-items:center;gap:10px;padding:13px 16px;min-height:50px;background:color-mix(in srgb,var(--accent-faint) 70%,var(--surface))}  
.grp\>summary::-webkit-details-marker{display:none}  
.chev{width:8px;height:8px;border-right:2px solid var(--muted);border-bottom:2px solid var(--muted);transform:rotate(-45deg);transition:transform .15s;flex:none}  
details\[open\]\>summary .chev{transform:rotate(45deg)}  
.gt{flex:1;min-width:0;font-weight:700;font-size:15.5px;text-wrap:balance}  
.grp.complete .gt{color:var(--muted)}  
.grp.complete .cnt{color:var(--accent)}  
.trow{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:4px 14px;align-items:start;padding:12px 16px;border-top:1px solid var(--line)}  
.cb{appearance:none;flex:none;width:30px;height:30px;border:2px solid var(--line-2);border-radius:10px;background:var(--surface);cursor:pointer;display:grid;place-items:center;padding:0;margin-top:0;color:transparent;font-size:17px;line-height:1;font-weight:800;transition:background .12s,border-color .12s,transform .08s}  
.cb:active{transform:scale(.92)}  
.st-o .cb{background:var(--accent);border-color:var(--accent);color:var(--accent-ink)}  
.st-n .cb{background:var(--miss-soft);border-color:var(--miss);color:var(--miss)}  
.cb:disabled{cursor:default}  
.tx{min-width:0;display:grid;gap:2px;padding-top:3px}  
.tx .main{font-weight:600;overflow-wrap:anywhere}  
.tx .hint{font-size:13px;color:var(--muted);overflow-wrap:anywhere}  
.tx .meta2{font-size:12px;color:var(--muted);overflow-wrap:anywhere}  
.st-o .main{color:var(--muted);text-decoration:line-through;text-decoration-thickness:1px}  
.st-n .meta2{color:var(--miss);font-weight:600}  
.cicil{color:var(--accent);font-weight:600}  
.more{appearance:none;border:1.5px solid var(--line);background:transparent;border-radius:10px;width:38px;height:38px;cursor:pointer;color:var(--muted);font-size:17px;line-height:1}  
.more:disabled{opacity:.3}  
.opts{grid-column:1 / \-1;display:grid;gap:8px;padding:8px 0 4px}  
.opts .btnrow{gap:6px}  
.opts .btn{padding:8px 12px;font-size:13.5px;min-height:40px}  
.opts .btn.n\[aria-pressed="true"\]{background:var(--miss);border-color:var(--miss);color:\#fff}  
.gname{font-size:12.5px;font-weight:700;color:var(--muted);padding:10px 16px 0}  
.note{font-size:14.5px;white-space:pre-wrap;overflow-wrap:anywhere}  
.edit{grid-column:1 / \-1;display:grid;gap:10px;padding:12px;background:var(--accent-faint);border:1px solid color-mix(in srgb,var(--accent) 40%,var(--line));border-radius:14px}

/\* daftar bergaya titik \*/  
.mlist{list-style:none;margin:0;padding:0;display:grid;gap:8px}  
.mlist li{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:8px;align-items:start;font-size:14.5px;overflow-wrap:anywhere}  
.mlist li .why{display:block;font-size:13px;color:var(--muted)}  
.mlist .badge{font-size:11.5px;font-weight:700;padding:2px 9px;border-radius:999px;background:var(--accent-soft);color:var(--accent);height:fit-content;white-space:nowrap}  
.mlist .badge.n{background:var(--miss-soft);color:var(--miss)}  
.mini{appearance:none;border:1.5px solid var(--line-2);background:var(--surface);border-radius:10px;min-width:36px;height:36px;padding:0 8px;cursor:pointer;font-size:16px;font-weight:700;color:var(--muted)}  
.rank{list-style:none;margin:0;padding:0;display:grid;gap:2px}  
.rank li{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 10px;font-size:15px;border-bottom:1px solid var(--line);padding:9px 0;overflow-wrap:anywhere}  
.rank li:last-child{border-bottom:0}  
.rank li small{grid-column:1 / \-1;color:var(--muted);font-size:13px}  
.rank li b{font-weight:700;font-size:13px;text-align:right}

/\* cek keliling \*/  
.kelstrip{display:grid;grid-template-columns:repeat(auto-fit,minmax(78px,1fr));gap:8px;margin:10px 0}  
.kt{appearance:none;font-family:inherit;color:var(--ink);border:1.5px solid var(--line-2);background:var(--surface);border-radius:14px;padding:9px 6px;display:grid;gap:1px;text-align:center;cursor:pointer;min-height:64px}  
.kt b{font-size:17px;font-weight:800}  
.kt small{font-size:11.5px;color:var(--muted);font-weight:600}  
.kt small.kn{font-weight:500;opacity:.85}  
.kt\[aria-pressed="true"\]{border-color:var(--accent);box-shadow:0 0 0 2px var(--accent-soft)}  
.kt-open{background:var(--accent-soft)}  
.kt-late{background:var(--gold-soft)}  
.kt-done{background:var(--accent-faint)}  
.kt-missed{opacity:.7}  
.kt-open small:not(.kn),.kt-done small:not(.kn){color:var(--accent)}  
.kt-late small:not(.kn){color:var(--gold-ink)}  
.kt-missed small:not(.kn){color:var(--miss)}  
/\* refill, ronde, prepare, kasir \*/  
.refill .chips button{min-height:44px}  
.rrow{display:grid;gap:8px;padding:12px 14px 12px 18px;border:1px solid var(--line);border-radius:14px;background:var(--surface);position:relative;overflow:hidden}  
.rrow::before{content:"";position:absolute;left:0;top:0;bottom:0;width:5px;background:var(--gold)}  
.rrow.ok::before{background:var(--accent)}  
.rrow.tm::before{background:var(--miss)}  
.rrow.ms::before{background:var(--line-2)}  
.rrow .btnrow .btn{flex:1 1 140px}  
.kas .fgrp,.fgrp{display:grid;gap:8px}  
.kas label.mf{gap:5px}  
.kas label.mf small{font-weight:500;min-height:1.3em}  
.kasstat{font-weight:600}  
.okk{color:var(--accent)}  
.bad{color:var(--miss)}  
.calc{display:grid;gap:0;border:1px solid var(--line);border-radius:14px;overflow:hidden;background:var(--accent-faint)}  
.calc .line{display:flex;justify-content:space-between;gap:10px;padding:10px 14px;font-size:14.5px;border-bottom:1px solid var(--line)}  
.calc .line:last-of-type{border-bottom:0;font-size:16px}  
.calc .line b{font-weight:800}  
.calc \#kasTip{margin:0;padding:10px 14px;border-top:1px solid var(--line)}  
.calc .line.okk b{color:var(--accent)}  
.calc .line.bad b{color:var(--miss)}  
.kas .sup{padding:12px;border:1px solid var(--line);border-radius:14px;background:var(--paper)}  
textarea.prev{font-size:14px;line-height:1.5;background:var(--paper);min-height:200px}  
.kassum{display:grid;gap:4px}  
.kasrev{display:grid;gap:8px;margin-top:6px}  
.kasrev .btn,.kasrev input{min-height:48px}

/\* tabel dan grafik \*/  
.big{font-size:clamp(42px,12vw,60px);font-weight:800;line-height:1;letter-spacing:-.03em}  
.brow{display:grid;grid-template-columns:5.5em minmax(0,1fr) auto;gap:10px;align-items:center;font-size:14px}  
.brow .t{height:10px;border-radius:99px;background:var(--line);overflow:hidden}  
.brow .t i{display:block;height:100%;background:var(--accent);border-radius:99px}  
.brow .v{font-size:12.5px;font-weight:600;white-space:nowrap}  
.cmpwrap{overflow-x:auto}  
table.mx{width:100%;border-collapse:separate;border-spacing:4px;min-width:430px;font-size:13px}  
table.mx th{font-weight:600;font-size:12px;color:var(--muted);text-align:center;padding:2px}  
table.mx th.rl,table.mx td.rl{text-align:left;font-size:13px;color:var(--ink);white-space:nowrap}  
table.mx td{text-align:center;border-radius:9px;border:1px solid var(--line);background:var(--surface);padding:8px 2px;font-size:12.5px;font-weight:600}  
table.mx td.rl{border:0;background:none;padding:8px 6px 8px 0;font-weight:600}  
table.mx td.fut{opacity:.4}  
.b-full{background:var(--accent)\!important;border-color:var(--accent)\!important;color:var(--accent-ink)\!important}  
.b-half{background:var(--accent-soft)\!important;border-color:var(--accent)\!important;color:var(--ink)\!important}  
.b-some{background:var(--accent-faint)\!important;border-color:var(--accent)\!important;border-style:dashed\!important;color:var(--ink)\!important}  
.b-none{background:var(--miss-soft)\!important;border-color:var(--miss)\!important;color:var(--miss)\!important}  
.cal{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:6px}  
.cal .wd{font-size:12px;font-weight:600;color:var(--muted);text-align:center}  
.cal button{appearance:none;font-size:13px;font-weight:700;aspect-ratio:1;width:100%;border-radius:10px;border:1px solid var(--line);background:var(--surface);color:var(--ink);cursor:pointer;display:grid;place-items:center;align-content:center;gap:0;padding:0;min-width:0;line-height:1.15}  
.cal button small{font-size:10px;font-weight:600;opacity:.85}  
.cal button:disabled{opacity:.35;cursor:default}  
.cal button.today{box-shadow:inset 0 \-4px 0 var(--gold)}  
.tallies{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}  
.tallies div{display:grid;gap:2px;min-width:0}  
.tallies b{font-size:26px;font-weight:800;line-height:1.05}  
.tallies span{font-size:12.5px;color:var(--muted);font-weight:500}  
table.rp{width:100%;border-collapse:collapse;font-size:13px}  
table.rp th{font-weight:700;font-size:12px;color:var(--muted);text-align:left;padding:6px;border-bottom:1.5px solid var(--line)}  
table.rp td{padding:7px 6px;border-bottom:1px solid var(--line);vertical-align:top;overflow-wrap:anywhere}  
.streak{display:flex;gap:20px;flex-wrap:wrap}  
.streak div{display:grid;gap:0}  
.streak b{font-size:34px;font-weight:800;line-height:1.05}  
.streak span{font-size:12.5px;color:var(--muted)}  
.qrbox{display:grid;gap:8px;justify-items:start}  
.qrbox canvas,.qrbox img{max-width:150px;height:auto}  
.qrbox code{font-size:11px;word-break:break-all;color:var(--muted)}

/\* masuk \*/  
\#lockwrap{min-height:100vh;display:grid;align-content:center;padding-block:24px}  
.lock{display:grid;gap:16px;max-width:420px;margin:0 auto;width:100%;padding:26px 22px 22px;border-radius:24px;background:var(--surface);border:1px solid var(--line);box-shadow:var(--shadow);position:relative;overflow:hidden}  
.lock::before{content:"";position:absolute;inset:0 0 auto;height:96px;background:var(--parang),linear-gradient(150deg,var(--brand-2),var(--brand));background-size:72px 72px,auto}  
.lock\>\*{position:relative}  
.lock\>div:first-child{height:70px;display:grid;align-content:end;margin-bottom:8px}  
.lock .eyebrow{color:var(--brand-muted);font-weight:700}  
.lock h1{font-size:clamp(28px,8vw,34px);font-weight:800;color:var(--brand-ink)}  
.pins{display:grid;gap:10px}

@media (min-width:600px){  
  nav.tabs span{display:block;font-size:11px;color:inherit;opacity:.75;font-weight:500}  
}  
@media (min-width:1100px){  
  .app{max-width:1440px;grid-template-columns:320px minmax(0,1fr);grid-template-areas:"side banner" "side main";grid-template-rows:auto 1fr;column-gap:40px;padding-top:28px;padding-bottom:48px}  
  .side{display:flex;flex-direction:column;gap:18px;grid-area:side;position:sticky;top:20px;align-self:start;max-height:calc(100vh \- 40px);overflow-y:auto;padding:20px;border-radius:26px;color:var(--brand-ink);  
    background:var(--parang),linear-gradient(160deg,var(--brand-2),var(--brand));background-size:72px 72px,auto;box-shadow:var(--shadow)}  
  .app\>.lock{grid-column:1/-1;justify-self:center;margin-top:8vh}  
  .head{padding:0;margin:0;background:none;box-shadow:none;border-radius:0}  
  nav.tabs{position:static;display:grid\!important;grid-template-columns:minmax(0,1fr)\!important;background:none;border:0;box-shadow:none;padding:0;backdrop-filter:none;-webkit-backdrop-filter:none;gap:6px}  
  nav.tabs button{grid-template-columns:auto 1fr;justify-items:start;align-items:center;column-gap:12px;padding:11px 14px;text-align:left;color:var(--brand-muted);border-radius:14px}  
  nav.tabs svg{grid-row:1 / 3}  
  nav.tabs b{font-size:15.5px}  
  nav.tabs span{display:block;font-size:12px;opacity:.8}  
  nav.tabs button:hover{background:rgba(255,255,255,.08)}  
  nav.tabs button\[aria-selected="true"\]{background:rgba(255,255,255,.16);color:\#fff}  
  nav.tabs .dot{top:50%;right:14px;transform:translateY(-50%);box-shadow:none}  
  .side .tools{margin-top:auto;border-top-color:rgba(255,255,255,.18)}  
  .side .status-line{color:var(--brand-muted)}  
  .side .btn.quiet{background:rgba(255,255,255,.1);color:var(--brand-ink);border-color:rgba(255,255,255,.2)}  
  main{padding-top:6px;max-width:1000px}  
}  
@media (prefers-reduced-motion:reduce){\*{transition:none\!important}}  
@media print{.tools,nav.tabs{display:none}}

/\* \---- Kopi: knowledge, resep, kalibrasi \---- \*/  
:root{--ice-bg:\#DDEBF3;--ice-ink:\#1D4C66;--kp-p0:\#6B4F3A;--kp-p1:\#1B6A50;--kp-p2:\#2F8466;--kp-p3:\#4A9D80;--kp-p4:\#8A918C}  
@media (prefers-color-scheme: dark){:root:not(\[data-theme="light"\]){--ice-bg:\#1B3340;--ice-ink:\#A9D3EA}}  
:root\[data-theme="dark"\]{--ice-bg:\#1B3340;--ice-ink:\#A9D3EA}  
.kp-pr{display:grid;grid-template-columns:84px minmax(0,1fr) 16px;gap:7px 10px;align-items:center;font-size:13.5px}  
.kp-pr b{text-align:right;font-size:13px}  
.kp-seg{display:flex;gap:3px}.kp-seg i{flex:1;height:9px;border-radius:3px;background:var(--line)}.kp-seg i.on{background:var(--accent)}  
.kp-big{display:grid;grid-template-columns:repeat(auto-fit,minmax(74px,1fr));gap:7px}  
.kp-big div{background:var(--accent-faint);border-radius:12px;padding:9px 4px;text-align:center;min-width:0}  
.kp-big b{display:block;font-size:19px;line-height:1.15;overflow-wrap:anywhere}.kp-big span{font-size:11.5px;color:var(--muted)}  
.kp-hc{display:grid;grid-template-columns:1fr 1fr;gap:8px}.kp-hc div{border-radius:12px;padding:10px;font-size:13.5px}  
.kp-hot{background:var(--gold-soft);color:var(--gold-ink)}.kp-ice{background:var(--ice-bg);color:var(--ice-ink)}  
.kp-hc .lv0{opacity:.55}  
.kp-tags{display:inline-flex;flex-wrap:wrap;gap:6px;align-items:center}  
.kp-tag{font-size:11.5px;font-weight:700;padding:3px 9px;border-radius:999px;background:var(--accent-faint);color:var(--ink);border:1px solid var(--line)}  
.kp-tag.hot{background:var(--gold-soft);color:var(--gold-ink);border-color:transparent}.kp-tag.ice{background:var(--ice-bg);color:var(--ice-ink);border-color:transparent}.kp-tag.nv{background:var(--miss-soft);color:var(--miss);border-color:transparent}  
.kp-say{margin:0;background:var(--accent-faint);border-left:3px solid var(--accent);padding:9px 12px;border-radius:0 10px 10px 0;font-size:14px;font-style:italic}  
.kp-res .kp-rh{display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:17px}  
.kp-cmp{display:grid;grid-template-columns:1fr 1fr;gap:12px}.kp-cmp\>div{display:grid;gap:8px;align-content:start;min-width:0}  
.kp-grp{margin:6px 4px 0;font-size:13px;font-weight:700;color:var(--muted)}  
.kp-lst{padding:4px 14px;gap:0}  
.kp-row{appearance:none;border:0;border-top:1px solid var(--line);background:transparent;width:100%;text-align:left;display:flex;justify-content:space-between;align-items:center;gap:10px;padding:12px 0;cursor:pointer;color:var(--ink);font-family:var(--f);min-height:52px}  
.kp-row:first-child{border-top:0}  
.kp-t{display:grid;gap:2px;min-width:0}.kp-t b{font-size:15.5px}.kp-t small{font-size:12.5px;color:var(--muted);overflow-wrap:anywhere}  
.kp-top h2{font-size:22px;margin:2px 0}  
.kp-tl{display:grid;gap:0}  
.kp-tl\>div{display:grid;grid-template-columns:26px minmax(0,1fr);gap:10px;padding-bottom:12px;position:relative}  
.kp-tl\>div:before{content:"";position:absolute;left:12px;top:26px;bottom:0;width:2px;background:var(--line)}.kp-tl\>div:last-child:before{display:none}  
.kp-tl i{width:24px;height:24px;border-radius:50%;background:var(--accent-soft);color:var(--accent);font-style:normal;font-size:12px;font-weight:800;display:grid;place-items:center}  
.kp-tl b{font-size:14.5px}.kp-tl p{margin:2px 0 0;font-size:13.5px;overflow-wrap:anywhere}.kp-eff{color:var(--muted)}  
.kp-hist\>div:before{left:5px;top:16px}.kp-hist\>div{grid-template-columns:14px minmax(0,1fr)}  
.kp-hist i{width:12px;height:12px;margin-top:4px;background:var(--accent)}.kp-hist i.dm{background:var(--gold)}.kp-hist i.dr{background:var(--miss)}.kp-hist i.dx{background:var(--line-2)}  
.kp-dif{display:inline-block;background:var(--gold-soft);color:var(--gold-ink);font-weight:700;border-radius:6px;padding:0 7px;font-size:12px;margin-right:6px}  
.kp-ul{margin:0;padding-left:20px;display:grid;gap:5px;font-size:14px;overflow-wrap:anywhere}  
.kp-kam{display:grid;gap:3px;padding:8px 0;border-top:1px solid var(--line)}.kp-kam:first-child{border-top:0}.kp-kam p{margin:0}  
.kp-term{border-style:dashed\!important}  
.kp-tb{width:100%;border-collapse:collapse;font-size:13.5px}.kp-tb th,.kp-tb td{padding:7px 4px;border-bottom:1px solid var(--line);text-align:left}.kp-tb th{font-size:12px;color:var(--muted);font-weight:600}  
.kp-vl{font-size:11px;font-weight:800;border-radius:6px;padding:2px 7px;background:var(--line);color:var(--muted)}.kp-vl.O{background:var(--accent-soft);color:var(--accent)}  
.kp-pour{display:flex;height:34px;border-radius:10px;overflow:hidden;font-size:11.5px;font-weight:700;color:\#fff}.kp-pour span{display:flex;align-items:center;justify-content:center;min-width:0;overflow:hidden}  
.kp-prow{display:grid;gap:8px;padding:10px;border:1px solid var(--line);border-radius:12px;position:relative}.kp-prow .mini{position:absolute;top:6px;right:6px}  
.kp-kc{display:flex;flex-direction:column;gap:8px}  
.kp-kc .who{align-items:flex-start}  
.kp-kc .btnrow{margin:0}  
.kp-kg{display:flex;flex-direction:column;gap:10px;margin-top:6px}  
.kp-kgd\>summary{cursor:pointer;font-weight:600;padding:10px 4px}  
.kp-kgd\>.card{margin-top:10px}  
.kp-pr3{display:grid;grid-template-columns:minmax(0,1.7fr) minmax(0,.8fr) minmax(0,.9fr) 36px;gap:6px;align-items:center;margin-bottom:6px}  
.kp-prs{display:flex;flex-direction:column}  
.kp-prh{margin:4px 0 8px}  
.kp-krow{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px 10px;padding:10px 0;border-top:1px solid var(--line)}  
.kp-kl{display:grid;gap:2px;min-width:0;flex:1 1 100%}.kp-kl small{font-size:12.5px;color:var(--muted);overflow-wrap:anywhere}.kp-kl .kp-cur{color:var(--ink)}  
.kp-kr{display:flex;align-items:center;gap:8px;flex:1 1 100%;flex-wrap:wrap;justify-content:space-between}  
.kp-kform{border-color:var(--accent)}  
.kp-tsp{display:grid;grid-template-columns:96px minmax(0,1fr);gap:8px;align-items:center;font-size:14px}  
.kp-tsb{display:flex;gap:6px}.kp-tsb button{appearance:none;flex:1;border:1.5px solid var(--line-2);background:var(--surface);color:var(--ink);border-radius:10px;min-height:40px;font-size:13px;font-weight:600;cursor:pointer;font-family:var(--f)}  
.kp-tsb button\[aria-pressed="true"\]{border-color:var(--accent);background:var(--accent-soft);color:var(--accent);font-weight:800}  
.kp-tsw{display:grid;gap:6px}.kp-ts{display:grid;grid-template-columns:96px repeat(3,1fr);gap:5px;align-items:center;font-size:13.5px}  
.kp-ts i{font-style:normal;text-align:center;font-size:11.5px;padding:5px 2px;border-radius:7px;background:var(--line);color:var(--muted)}.kp-ts i.on{background:var(--accent);color:var(--accent-ink);font-weight:800}.kp-ts i.on.k,.kp-ts i.on.b{background:var(--gold);color:\#fff}

/\* \---- Gaya hangat: krem, espresso, hijau daun. Bersih seperti iOS, satu aksen. \---- \*/  
:root{  
  \--paper:\#F2EBE1;--surface:\#FFFDF9;--ink:\#2B211A;--muted:\#85766A;--line:\#E8DDCF;--line-2:\#D9CBB9;  
  \--accent:\#2F6B4F;--accent-ink:\#FFFFFF;--accent-soft:\#DDEBE1;--accent-faint:\#F5F1E8;  
  \--gold:\#A8680F;--gold-soft:\#FBEFD3;--gold-ink:\#5B3A05;--miss:\#B0402E;--miss-soft:\#F9E4DE;  
  \--brand:\#2B1F18;--brand-2:\#3A2B21;--shadow:0 1px 2px rgba(60,40,20,.05),0 4px 14px rgba(60,40,20,.06);--r:18px;--r-sm:12px;  
  \--dock:rgba(255,253,249,.82);--tile:\#FFFDF9;  
}  
@media (prefers-color-scheme: dark){:root:not(\[data-theme="light"\]){  
  \--paper:\#14100D;--surface:\#211B17;--ink:\#F1E9DF;--muted:\#A99C8F;--line:\#352D26;--line-2:\#473D34;  
  \--accent:\#6CC29B;--accent-ink:\#0B1A13;--accent-soft:\#1F3A2E;--accent-faint:\#1A2620;--dock:rgba(33,27,23,.85);--tile:\#2A231E;--brand:\#3A2C22;--shadow:0 1px 2px rgba(0,0,0,.4),0 4px 14px rgba(0,0,0,.3)}}  
:root\[data-theme="dark"\]{  
  \--paper:\#14100D;--surface:\#211B17;--ink:\#F1E9DF;--muted:\#A99C8F;--line:\#352D26;--line-2:\#473D34;  
  \--accent:\#6CC29B;--accent-ink:\#0B1A13;--accent-soft:\#1F3A2E;--accent-faint:\#1A2620;--dock:rgba(33,27,23,.85);--tile:\#2A231E;--brand:\#3A2C22;--shadow:0 1px 2px rgba(0,0,0,.4),0 4px 14px rgba(0,0,0,.3)}  
@property \--p{syntax:'\<number\>';inherits:false;initial-value:0}  
.panel.in{animation:pin .22s ease-out}  
@keyframes pin{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}  
.btn,.chips button,.seg button,.hm-tile,.hm-w,.hm-strip,nav.tabs button{transition:transform .12s ease,background-color .15s,color .15s,opacity .15s}  
.card{border-color:transparent}  
@media (max-width:1099px){  
  .head{background:none;box-shadow:none;color:var(--ink);padding:4px 4px 2px;margin-bottom:8px;border-radius:0;gap:4px}  
  .head .eyebrow{color:var(--muted)}  
  .head h1{color:var(--ink);font-size:clamp(28px,8vw,34px);font-weight:700;letter-spacing:-.03em}  
  .brand .mark{background:var(--accent);box-shadow:none;border-radius:7px;width:22px;height:22px}  
  .meta{color:var(--muted)}  
  .meta\>\*{background:color-mix(in srgb,var(--ink) 7%,transparent);color:var(--ink);font-weight:500}  
  .meta .chip{background:var(--accent-soft);color:var(--accent);border:0}  
  body::before{background:var(--paper)}  
  body.on-home .head{display:none}  
  .app{padding-bottom:calc(120px \+ env(safe-area-inset-bottom,0px))}  
  nav.tabs{left:12px;right:12px;bottom:calc(12px \+ env(safe-area-inset-bottom,0px));border:0;border-radius:28px;background:var(--dock);padding:8px 10px;box-shadow:0 10px 30px rgba(40,25,10,.18);backdrop-filter:saturate(160%) blur(18px);-webkit-backdrop-filter:saturate(160%) blur(18px)}  
  nav.tabs button{border-radius:20px;padding:7px 2px 6px}  
  nav.tabs b{font-size:10.5px;font-weight:600}  
  nav.tabs button\[aria-selected="true"\]{background:var(--accent);color:var(--accent-ink)}  
  nav.tabs .dot{top:1px;right:calc(50% \- 26px)}  
}  
.btn:active,.hm-tile:active,.hm-w:active,.hm-strip:active{transform:scale(.97)}  
.seg{background:color-mix(in srgb,var(--ink) 8%,transparent);border:0;border-radius:12px;padding:3px}  
.seg button{color:var(--ink);border-radius:9px}  
.seg button\[aria-pressed="true"\]{background:var(--surface);color:var(--ink);box-shadow:0 1px 3px rgba(0,0,0,.14)}  
.chips button{background:color-mix(in srgb,var(--ink) 7%,transparent);border-color:transparent}  
.chips button\[aria-pressed="true"\]{background:var(--accent);color:var(--accent-ink)}  
.btn.quiet{background:color-mix(in srgb,var(--ink) 7%,transparent);border-color:transparent}

/\* \---- Beranda \---- \*/  
\#home{gap:0}  
.hm-top{display:flex;justify-content:space-between;align-items:center;gap:10px;margin:4px 2px 12px}  
.hm-date{font-size:13.5px;font-weight:600;color:var(--muted)}  
.hm-streak{display:inline-flex;align-items:center;gap:5px;background:var(--surface);color:var(--gold);font-weight:700;font-size:13px;border-radius:999px;padding:5px 11px;box-shadow:var(--shadow)}  
.hm-sic{display:inline-flex}.hm-sic svg{width:16px;height:16px;fill:currentColor;stroke:none}  
.hm-hi{font-size:clamp(28px,8vw,34px);font-weight:700;letter-spacing:-.03em;line-height:1.1;margin:0 2px}  
.hm-sub{font-size:14.5px;color:var(--muted);margin:6px 2px 16px}  
.hm-row{display:grid;grid-template-columns:1.2fr 1fr;gap:12px}  
.hm-w{appearance:none;border:0;text-align:left;cursor:pointer;border-radius:26px;padding:16px;min-height:158px;display:flex;flex-direction:column;justify-content:space-between;gap:8px;font:inherit;position:relative}  
.hm-w small{display:block;font-size:12.5px;font-weight:600;opacity:.72}  
.hm-w b{display:block;font-size:18px;line-height:1.22;letter-spacing:-.015em;font-weight:650;margin-top:3px}  
.hm-w.dk{background:var(--brand);color:\#F6EEE4}  
.hm-w.lt{background:var(--surface);color:var(--ink);box-shadow:var(--shadow)}  
.hm-go{align-self:flex-start;background:rgba(255,255,255,.16);border-radius:999px;padding:7px 13px;font-size:13px;font-weight:700}  
.hm-ring{--p:0;width:70px;height:70px;border-radius:50%;background:conic-gradient(\#C9A27E calc(var(--p)\*1%),rgba(255,255,255,.15) 0);display:grid;place-items:center;align-self:flex-end;transition:--p .8s ease}  
.hm-ring i{width:53px;height:53px;border-radius:50%;background:var(--brand);display:grid;place-items:center;font-style:normal;font-weight:700;font-size:15px}  
.hm-pill{align-self:flex-start;background:var(--gold-soft);color:var(--gold-ink);font-size:12.5px;font-weight:700;padding:6px 12px;border-radius:999px}  
.hm-pill.ok{background:var(--accent-soft);color:var(--accent)}  
.hm-strip{appearance:none;border:0;width:100%;text-align:left;cursor:pointer;font:inherit;color:var(--ink);display:flex;gap:12px;align-items:center;background:color-mix(in srgb,var(--accent) 11%,var(--surface));border-radius:22px;padding:13px 15px;margin:12px 0 16px}  
.hm-strip.warn{background:var(--gold-soft)}  
.hm-sic2{width:38px;height:38px;border-radius:12px;background:var(--accent);color:var(--accent-ink);display:grid;place-items:center;flex:none}  
.hm-strip.warn .hm-sic2{background:var(--gold);color:\#fff}  
.hm-sic2 svg{width:21px;height:21px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}  
.hm-st b{display:block;font-size:15px;font-weight:650}.hm-st small{font-size:12.8px;color:var(--muted)}  
.hm-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:18px 8px;padding:6px 0 4px}  
.hm-tile{appearance:none;border:0;background:none;cursor:pointer;font:inherit;color:var(--ink);display:grid;justify-items:center;gap:7px;font-size:12px;font-weight:600;position:relative;padding:0}  
.hm-u{width:62px;height:62px;border-radius:19px;background:var(--tile);display:grid;place-items:center;box-shadow:0 1px 0 rgba(255,255,255,.6) inset,var(--shadow);color:var(--accent)}  
.hm-tile\[data-go="kerja"\] .hm-u{background:var(--accent);color:var(--accent-ink)}  
.hm-tile\[data-go="kal"\] .hm-u{background:var(--brand);color:\#F6EEE4}  
.hm-ic svg{width:28px;height:28px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round;display:block}  
.hm-tile em{position:absolute;top:-4px;right:calc(50% \- 38px);background:var(--gold);color:\#fff;font-size:11px;font-style:normal;font-weight:700;border-radius:999px;min-width:19px;height:19px;display:grid;place-items:center;padding:0 5px}  
@media (max-width:359px){.hm-row{grid-template-columns:minmax(0,1fr)}.hm-grid{grid-template-columns:repeat(3,minmax(0,1fr))}}  
@media (prefers-reduced-motion:reduce){.panel.in{animation:none}.hm-ring{transition:none}}

/\* \---- SOP buku saku \---- \*/  
.sp-head h2{font-size:22px}  
.sp-list{display:grid;gap:10px}  
.sp-card{appearance:none;text-align:left;display:grid;gap:3px;background:var(--surface);border:1px solid var(--line);border-radius:var(--r,16px);padding:13px 15px;cursor:pointer;color:inherit;font-family:var(--f);min-width:0}  
.sp-card b{font-size:16px}  
.sp-card small{color:var(--muted);font-size:12.5px}  
.sp-card span{font-size:13.5px;color:var(--muted);overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}  
.sp-card.off{opacity:.55}  
.sp-card:active{transform:scale(.99)}  
.sp-sec{display:grid;gap:4px;padding-top:8px;border-top:1px solid var(--line)}  
.sp-sec p{margin:0}  
.sp-g{margin:12px 0 2px;font-size:14px;color:var(--accent)}  
.sp-st{display:grid;grid-template-columns:28px 1fr;gap:8px;align-items:start;padding:7px 0;border-bottom:1px dashed var(--line)}  
.sp-st i{font-style:normal;font-size:12px;font-weight:700;color:var(--accent);background:var(--accent-soft);border-radius:50%;width:24px;height:24px;display:grid;place-items:center}  
.sp-st span{font-size:15px;line-height:1.4}  
.sp-st small{display:block;color:var(--muted);font-size:13px;margin-top:2px}  
\#spSt{font-family:ui-monospace,Menlo,Consolas,monospace;font-size:13.5px;line-height:1.45}  
/\* Info stok dan Laporan \*/  
.sk-head{margin:2px 2px 8px}  
.sk-row{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;align-items:center;padding:8px 0;border-top:1px solid var(--line)}  
.sk-row:first-of-type{border-top:0}  
.sk-n{font-weight:600;font-size:15px}  
.sk-c{display:flex;gap:6px;align-items:center}  
.sk-c input{width:64px;text-align:center;min-height:44px;font-size:17px;font-weight:700}  
.sk-b{appearance:none;border:1.5px solid var(--line-2);background:var(--surface);color:var(--ink);border-radius:12px;width:44px;height:44px;font-size:22px;font-weight:700;cursor:pointer}  
.sk-last{padding:8px 0;border-top:1px solid var(--line)}  
.sk-last:first-of-type{border-top:0}  
.sk-out{color:var(--miss);font-weight:700}  
.lap-sal{font-size:30px;font-weight:700;letter-spacing:-.02em;margin:2px 0}  
.lap-row{padding:10px 0;border-top:1px solid var(--line);display:grid;gap:6px}  
.lap-row:first-of-type{border-top:0}  
/\* menu area di Checklist \*/  
.amenu-h{margin:14px 2px 8px;font-size:16px}  
.amenu{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}  
.amenu .acard{grid-template-columns:minmax(0,1fr);align-content:start;min-height:112px;padding:14px 14px 14px 20px}  
.amenu .acard .st{justify-self:start}  
.amenu .acard .kcue{color:var(--gold-ink,var(--gold));font-weight:700}  
.amenu .acard.to-kasir::before{background:var(--gold)}  
.tabs2{margin:2px 0 4px}  
.tabs2 button{padding:9px 13px}  
.tabs2 button.ea:not(\[aria-pressed="true"\]){opacity:.55}  
.tabs2 button.now{border-color:var(--gold);box-shadow:0 0 0 2px var(--gold-soft)}

\#p-raport,\#raport,\#raport\>\*{min-width:0;max-width:100%}  
.rp-h{font-size:17px;margin:18px 0 8px}  
.rp-wrap{min-width:0;max-width:100%}  
.rp-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}  
.rp-card{appearance:none;text-align:left;font:inherit;color:var(--ink);background:var(--surface);border:1px solid var(--line);border-radius:18px;padding:13px 14px;display:grid;gap:3px;align-content:start;min-height:112px}  
button.rp-card{cursor:pointer}  
.rp-card small{font-size:12.5px;font-weight:600;color:var(--muted)}  
.rp-card b{font-size:21px;font-weight:700;letter-spacing:-.01em;line-height:1.2;overflow-wrap:anywhere}  
.rp-card span{font-size:12.5px;color:var(--muted);line-height:1.35}  
.rp-card.warn{border-color:\#D9A99C;background:color-mix(in srgb,\#C0432B 7%,var(--surface))}  
.rp-menu{display:grid;gap:8px}  
.rp-mi{appearance:none;text-align:left;font:inherit;color:var(--ink);background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:11px 14px;display:grid;gap:1px;cursor:pointer;min-height:56px}  
.rp-mi small{color:var(--muted);font-size:12.5px}  
.rp-dates{display:flex;gap:10px;flex-wrap:wrap;margin:8px 0 2px}  
.rp-dates label{display:grid;gap:3px;font-size:12.5px;font-weight:600;color:var(--muted)}  
.rp-dates input{font:inherit;color:var(--ink);background:var(--surface);border:1.5px solid var(--line-2);border-radius:12px;padding:8px 10px;min-height:42px}  
.rp-sum{margin:2px 0;font-size:14.5px}  
.rp-tools{display:grid;gap:8px;margin:10px 0 4px}  
.rp-tools input{font:inherit;color:var(--ink);background:var(--surface);border:1.5px solid var(--line-2);border-radius:12px;padding:10px 12px;min-height:44px;width:100%;box-sizing:border-box}  
.rp-scroll{overflow-x:auto;border:1px solid var(--line);border-radius:14px;background:var(--surface);margin-top:8px}  
.rp-t{border-collapse:collapse;width:100%;font-size:13.5px}  
.rp-t th{position:sticky;top:0;background:var(--accent-faint);text-align:left;white-space:nowrap;border-bottom:1px solid var(--line)}  
.rp-th{appearance:none;border:0;background:transparent;font:inherit;font-weight:700;color:var(--ink);padding:9px 10px;cursor:pointer;min-height:40px}  
.rp-t td{padding:8px 10px;border-top:1px solid var(--line);vertical-align:top}  
.rp-t td.c-n,.rp-t td.c-r,.rp-t td.c-p{text-align:right;white-space:nowrap}  
.rp-t td.c-d{white-space:nowrap}  
\#rpCopyBox{width:100%;box-sizing:border-box;font:12px/1.4 ui-monospace,monospace}  
@media (max-width:340px){.rp-grid{grid-template-columns:1fr}}

.mg-row{padding:10px 0;border-top:1px solid var(--line);display:grid;gap:6px}  
.mg-row:first-of-type{border-top:0}  
.mg-f{display:grid;gap:4px;margin:8px 0}  
.mg-f\>span{font-size:12.5px;font-weight:600;color:var(--muted)}  
.mg-f input\[type=text\],.mg-f input\[type=date\]{width:100%;box-sizing:border-box}  
.mg-due.over{color:\#B3361F;font-weight:700}  
.mg-due.soon{color:\#8A5A00;font-weight:600}

/\* \---- ringkas: kepala satu baris, lipatan, chip \---- \*/  
details.fold{margin:0 0 8px}  
details.fold\>summary{cursor:pointer;font-size:13.5px;font-weight:600;color:var(--muted);padding:4px 0;list-style:none}  
details.fold\>summary::-webkit-details-marker{display:none}  
details.fold\>summary::before{content:"";display:inline-block;width:6px;height:6px;border-right:2px solid currentColor;border-bottom:2px solid currentColor;transform:rotate(-45deg);margin-right:9px;vertical-align:2px;transition:transform .15s}  
details.fold\[open\]\>summary::before{transform:rotate(45deg)}  
details.fold\>p{margin:2px 0 6px}  
.lap-empty .lap-sal{font-size:22px}  
.hm-chips{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0 16px}  
.hm-chip{appearance:none;border:0;cursor:pointer;font:inherit;display:inline-flex;align-items:center;gap:7px;border-radius:999px;padding:8px 13px 8px 11px;font-size:13.5px;font-weight:600;background:var(--surface);color:var(--ink);box-shadow:var(--shadow);max-width:100%;text-align:left}  
.hm-chip i{width:9px;height:9px;border-radius:50%;background:var(--accent);flex:none}  
.hm-chip.warn{background:var(--gold-soft);color:var(--gold-ink)}  
.hm-chip.warn i{background:var(--gold)}  
.hm-tile .bd{position:absolute;top:-3px;right:calc(50% \- 40px);width:14px;height:14px;border-radius:50%;background:var(--gold);border:3px solid var(--paper,\#F2EBE1)}  
.ev-pop{position:fixed;inset:0;z-index:90;background:rgba(0,0,0,.45);display:grid;place-items:center;padding:16px}  
.ev-pop-box{max-width:420px;width:100%;max-height:85vh;overflow:auto;display:grid;gap:10px}  
.ev-pop-i{border-top:1px solid var(--line);padding-top:8px;display:grid;gap:2px}  
.pbtn{appearance:none;font:inherit;font-size:12.5px;font-weight:600;padding:4px 10px;border-radius:10px;border:1px solid var(--line);background:var(--surface);color:var(--ink);margin-left:6px}  
.ps-sub{margin:2px 0 10px;flex-wrap:wrap}  
.st-big{font-size:34px;margin:2px 0 6px}.st-big b{font-size:42px;letter-spacing:-0.5px}  
.st-jn{display:grid;grid-template-columns:repeat(auto-fill,minmax(112px,1fr));gap:8px;margin:6px 0 8px}  
.st-j{background:var(--surface);border:1px solid var(--line);border-radius:12px;padding:8px 10px;display:grid;gap:2px}  
.st-j small{font-size:11.5px;color:var(--muted);font-weight:600}.st-j b{font-size:18px}.st-j.z b{color:\#C0432B}  
.st-ln{padding-right:34px;display:grid;grid-template-columns:1fr auto;gap:2px 10px;padding-top:9px;padding-bottom:9px;border-top:1px solid var(--line);align-items:start;position:relative}  
.st-ln:first-of-type{border-top:0}  
.st-ln .st-t{font-weight:700;font-size:14px}.st-ln .st-q{font-weight:600;font-size:14px;text-align:right}  
.st-ln small{grid-column:1/-1;color:var(--muted);font-size:12.5px;line-height:1.35}  
.st-ln.in .st-t{color:\#2F7A46}.st-ln.rt .st-t{color:\#8A5A00}.st-ln.cn .st-t{color:var(--ink)}  
.st-ln .mini{position:absolute;right:0;top:9px}  
.st-bill{font-size:16px;margin:8px 0}.st-bill b{font-size:20px}  
.tablewrap{overflow-x:auto}  
.rp-t tr.tot td{font-weight:700;border-top:2px solid var(--line)}  
.std-list{display:grid;gap:8px;margin:8px 0}  
.std-row{appearance:none;text-align:left;font:inherit;color:var(--ink);background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:11px 14px;display:flex;justify-content:space-between;align-items:center;gap:10px;cursor:pointer;width:100%}  
.std-n{display:grid;gap:2px}.std-n small{color:var(--muted);font-size:12.5px}.std-v{font-size:12.5px;font-weight:700;color:var(--muted)}.std-v.kosong{font-weight:600;padding:4px 10px;border-radius:999px;border:1px dashed var(--line)}.std-prog{margin:4px 0 10px;color:var(--muted)}.std-none{margin:6px 0 10px}  
.std-ing{display:grid;border:1px solid var(--line);border-radius:12px;overflow:hidden;margin:4px 0 10px}  
.std-i{display:flex;justify-content:space-between;gap:10px;padding:8px 12px;border-bottom:1px solid var(--line);font-size:14px}.std-i:last-child{border-bottom:0}  
.std-st{margin:4px 0 10px;padding-left:22px;display:grid;gap:8px;font-size:14.5px;line-height:1.45}  
.std-lg{display:grid;gap:2px;padding:8px 0;border-top:1px solid var(--line);font-size:13.5px}.std-lg small{color:var(--muted)}  
.std-fl{display:grid;gap:8px;margin:4px 0}  
.std-fr{display:grid;grid-template-columns:minmax(0,2fr) minmax(0,1fr) minmax(0,1fr) auto;gap:6px;align-items:center}  
.std-fr.s{grid-template-columns:minmax(0,1fr) auto}  
@media (max-width:420px){.std-fr{grid-template-columns:minmax(0,1fr) minmax(0,1fr) auto}.std-fr input:first-child{grid-column:1/-1}}  
.pt-prev{white-space:pre;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:12px;line-height:1.35;background:\#fff;border:1px dashed var(--line-2);border-radius:10px;padding:10px;overflow-x:auto;margin:6px 0}  
.hc-msg.hd{border-left:5px solid \#C28A00}.hc-msg.hd p{font-size:16px;font-weight:600;line-height:1.4}  
.ho-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}  
@media (min-width:700px){.ho-grid{grid-template-columns:repeat(3,minmax(0,1fr))}}  
.ho-t{display:flex;flex-direction:column;align-items:flex-start;gap:3px;text-align:left;min-height:64px;padding:10px 12px;background:var(--surface);color:inherit;border:1px solid var(--line);border-left:6px solid \#9AA39B;border-radius:12px}  
.ho-t small{font-size:12.5px;color:var(--muted);line-height:1.2}.ho-t b{font-size:16px;line-height:1.25}  
.ho-t.g{border-left-color:\#2F7A55}.ho-t.y{border-left-color:\#CDAA2E}.ho-t.o{border-left-color:\#DD8A2B;background:rgba(221,138,43,.12)}.ho-t.r{border-left-color:\#C0432B;background:rgba(192,67,43,.12)}  
.ho-t.on{outline:2px solid var(--accent);outline-offset:1px}  
.ho-d{grid-column:1/-1;margin:0}.ho-d .who{display:flex;justify-content:space-between;align-items:center;gap:8px}.ho-d h3{margin:0}  
.rp-links{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:12px}.rp-links .ln-apr{margin-bottom:0;padding:12px}.rp-links .ln-t b{font-size:15px}.rp-links .ln-t small{font-size:12.5px}  
.rp-gd{margin:10px 0 0}.rp-gd\>summary{display:flex;align-items:center;gap:8px;min-height:46px;cursor:pointer;list-style:none;font-size:17px;font-weight:700}.rp-gd\>summary::-webkit-details-marker{display:none}  
.rp-gd\>summary .gt{flex:1}.rp-gd\>summary .rp-gn{margin-left:0}.rp-gn.ok{color:var(--muted)}.rp-gd\>.rp-grp{margin-top:6px}  
.px-list{display:grid;gap:8px;margin-top:6px}  
.px-card{appearance:none;text-align:left;font:inherit;color:var(--ink);background:var(--surface);border:1px solid var(--line);border-radius:16px;padding:12px 14px;display:grid;gap:4px;cursor:pointer;width:100%}  
.px-card.fl{border-left:5px solid \#D49A1C}  
.px-h{display:flex;justify-content:space-between;gap:10px;align-items:baseline}  
.px-h b{font-size:16px}.px-h small{color:var(--muted);font-size:12.5px;font-weight:600}  
.px-s{font-size:13.5px;color:var(--muted);line-height:1.4}  
.px-conc h4{margin:0 0 6px;font-size:15px}  
.px-ln{display:grid;grid-template-columns:14px 1fr;gap:9px;align-items:start;padding:7px 0;border-top:1px solid var(--line);font-size:14px;line-height:1.4}  
.px-ln:first-of-type{border-top:0}  
.px-ln i{width:10px;height:10px;border-radius:50%;margin-top:5px;background:\#9AA39B}  
.px-ln.lv-o i{background:\#D49A1C}.px-ln.lv-y i{background:\#E6C766}.px-ln.lv-g i{background:\#4E8A5A}  
.px-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin:12px 0}  
.px-st{background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:9px 10px;display:grid;gap:2px}  
.px-st small{font-size:11.5px;color:var(--muted);font-weight:600}.px-st b{font-size:19px}  
@media (max-width:520px){.px-stats{grid-template-columns:repeat(2,minmax(0,1fr))}}  
.px-days{display:grid;gap:0;background:var(--surface);border:1px solid var(--line);border-radius:16px;overflow:hidden}  
.px-d{display:grid;gap:2px;padding:10px 14px;border-bottom:1px solid var(--line)}.px-d:last-child{border-bottom:0}  
.px-d small{color:var(--muted);font-size:12.5px}.px-n{font-size:13px;color:\#8A5A00;font-weight:600}.px-n.ok{color:var(--muted);font-weight:500}  
.rp-urg{border-left:5px solid var(--line-2);margin:0 0 14px}  
.rp-urg.has{border-left-color:\#C0432B}  
.rp-urg .who{display:flex;justify-content:space-between;align-items:center;gap:10px}  
.rp-urg .who h3{margin:0;font-size:17px}  
.rp-gn{font-style:normal;font-size:12.5px;font-weight:600;color:\#8A5A00;margin-left:10px}  
.rp-ok.rp-grp .rp-card{position:relative;padding-left:34px}  
.rp-grp .rp-card::before{content:"";position:absolute;left:14px;top:15px;width:10px;height:10px;border-radius:50%;background:\#9AA39B}  
.rp-grp .rp-card.lv-r::before{background:\#C0432B}  
.rp-grp .rp-card.lv-o::before{background:\#D49A1C}  
.rp-grp .rp-card.lv-g::before{background:\#4E8A5A}  
.rp-grp .rp-card.warn{background:none;border-color:var(--line)}  
.rp-grp .rp-card.lv-o small,.rp-grp .rp-card.lv-r small{font-weight:700}  
.rp-warn{display:grid;gap:8px}  
.rp-warn .rp-card,.rp-ok .rp-card{display:grid;grid-template-columns:minmax(0,1fr) auto;grid-template-areas:"t v" "s s";gap:2px 12px;align-items:baseline;min-height:0;text-align:left}  
.rp-warn .rp-card{border-radius:16px;padding:12px 14px 12px 34px;position:relative}  
.rp-warn .rp-card::before{content:"";position:absolute;left:14px;top:18px;width:10px;height:10px;border-radius:50%;background:\#C0432B}  
.rp-card small{grid-area:t}.rp-card b{grid-area:v}.rp-card span{grid-area:s}  
.rp-warn .rp-card small{font-size:15px;font-weight:700;color:var(--ink)}  
.rp-warn .rp-card b{font-size:15.5px;text-align:right}  
.rp-ok{background:var(--surface);border:1px solid var(--line);border-radius:16px;overflow:hidden}  
.rp-ok .rp-card{border:0;border-bottom:1px solid var(--line);border-radius:0;background:none;padding:11px 14px;width:100%}  
.rp-ok .rp-card:last-child{border-bottom:0}  
.rp-ok .rp-card span{font-size:12px}  
.rp-ok .rp-card small{font-size:14.5px;font-weight:500}  
.rp-ok .rp-card b{font-size:14.5px;text-align:right}  
@media (max-width:1099px){  
  .head .brand{display:none}  
  .head{padding:2px 4px 0;gap:2px;margin-bottom:10px;min-width:0}  
  .head h1{font-size:clamp(24px,7vw,28px)}  
  .meta{flex-wrap:wrap;gap:0 8px;font-size:13px;color:var(--muted)}  
  .meta\>\*{background:none;padding:0;border-radius:0;font-weight:600;color:var(--muted)}  
  .meta .chip{background:none;color:var(--accent);padding:0}  
  .meta\>\*+\*::before{content:"·";margin-right:8px;font-weight:400;color:var(--muted)}  
  .hd-d{display:none}  
  .card.shiftbar{display:flex;flex-wrap:wrap;align-items:center;gap:8px 10px;padding:12px 14px}  
  .card.shiftbar\>\*{flex:1 1 100%;margin:0}  
  .card.shiftbar\>.who{flex:1 1 0;min-width:0}  
  .card.shiftbar\>.who{gap:6px 8px}  
  .card.shiftbar\>.who b{font-size:15px;white-space:nowrap}  
  .card.shiftbar .win{display:none}  
  .card.shiftbar\>\#bPulang{flex:none;width:auto;min-height:40px;padding:8px 14px}  
}

.outcard{display:flex;flex-direction:column;gap:8px;padding-top:4px}  
.outcard input{width:100%;min-height:46px}  
.simbar{position:sticky;top:0;z-index:30;background:\#FFF3C9;color:\#4A3500;border-bottom:2px solid \#E0A800;padding:8px 14px;display:flex;flex-direction:column;gap:6px}  
:root\[data-theme="dark"\] .simbar{background:\#3A2E08;color:\#FFE9A8}  
@media (prefers-color-scheme:dark){:root:not(\[data-theme="light"\]) .simbar{background:\#3A2E08;color:\#FFE9A8}}  
.simbar .simrow{display:flex;flex-wrap:wrap;align-items:flex-end;gap:6px 8px}  
.simbar .simrow .f{flex:1 1 140px}  
.simbar .btn{min-height:40px;padding:8px 12px}

.jgrid{display:grid;grid-template-columns:1fr;gap:6px;margin:4px 0 8px}  
.jgrid .jrow{display:grid;grid-template-columns:1fr 84px;align-items:center;gap:8px;font-size:15px}  
.jgrid .jrow input{min-height:42px;text-align:right}  
.jgrid .jtot{font-weight:700;margin:2px 0 0}

.hc{padding:14px 14px 12px;display:flex;flex-direction:column;gap:8px}  
.hc-hd{display:flex;justify-content:space-between;align-items:flex-start;gap:10px}  
.hc-hd h3{margin:0}  
.hc-badge{background:\#F8EBC6;color:\#6B4A00;border-radius:999px;padding:5px 12px;font-size:13px;font-weight:700;border:0;white-space:nowrap}  
.hc-badge.ok{background:var(--surface-2,\#EEE);color:var(--muted)}  
:root\[data-theme="dark"\] .hc-badge:not(.ok){background:\#4A3A10;color:\#FFE9A8}  
@media (prefers-color-scheme:dark){:root:not(\[data-theme="light"\]) .hc-badge:not(.ok){background:\#4A3A10;color:\#FFE9A8}}  
.hc-tabs{display:grid;grid-template-columns:1fr 1fr;gap:4px;background:var(--surface-2,\#EEE);border-radius:12px;padding:3px}  
.hc-tabs button{border:0;background:none;min-height:40px;border-radius:10px;font-weight:700;font-size:14.5px;color:var(--muted)}  
.hc-tabs button\[aria-selected="true"\]{background:var(--surface);color:var(--ink);box-shadow:0 1px 3px rgba(0,0,0,.12)}  
.hc-h{margin:6px 0 0;font-size:13px;font-weight:700;color:var(--muted)}  
.hc-row{display:grid;grid-template-columns:14px 1fr auto;align-items:center;gap:10px;width:100%;text-align:left;background:none;border:0;border-bottom:1px solid var(--line);padding:11px 2px;min-height:48px;color:inherit}  
.hc-row:last-of-type{border-bottom:0}  
.hc-row i{width:11px;height:11px;border-radius:50%;background:\#9AA39B;display:block}  
.hc-row.r i{background:\#C0432B}.hc-row.o i{background:\#DD8A2B}.hc-row.y i{background:\#CDAA2E}.hc-row.g i{background:\#2F7A55}  
.hc-row .hc-t{display:flex;flex-direction:column;gap:2px;min-width:0}  
.hc-row .hc-t b{font-size:15.5px;line-height:1.25}  
.hc-row .hc-t small{font-size:13px;color:var(--muted);line-height:1.3}  
.hc-row .hc-go{font-size:13.5px;font-weight:700;color:var(--accent);white-space:nowrap}  
.hc-row.r{background:linear-gradient(90deg,rgba(192,67,43,.10),transparent 70%);border-radius:12px}  
.hc-stok{display:grid;grid-template-columns:1fr auto;gap:8px;align-items:center;background:var(--surface-2,\#F3F2EE);border-left:4px solid \#2F7A55;border-radius:12px;padding:10px 12px}  
.hc-stok.o{border-left-color:\#DD8A2B;background:rgba(221,138,43,.14)}.hc-stok.r{border-left-color:\#C0432B;background:rgba(192,67,43,.12)}.hc-stok.y{border-left-color:\#CDAA2E}.hc-stok.n{border-left-color:\#9AA39B}  
.hc-stok .hc-st{display:flex;flex-direction:column;gap:2px;min-width:0}  
.hc-stok .hc-st b{font-size:14.5px}.hc-stok .hc-st small{font-size:12.5px;color:var(--muted)}  
.hc-stok .hc-sv{font-size:18px;text-align:right}  
.hc-msg{background:\#FBF0CC;color:\#4A3500;border-radius:12px;padding:10px 12px}  
.hc-msg p{margin:4px 0 0}  
:root\[data-theme="dark"\] .hc-msg{background:\#3A2E08;color:\#FFE9A8}  
@media (prefers-color-scheme:dark){:root:not(\[data-theme="light"\]) .hc-msg{background:\#3A2E08;color:\#FFE9A8}}  
.hc-note{text-align:center;margin:0}  
.hc-bar{height:8px;border-radius:99px;background:var(--surface-2,\#EEE);overflow:hidden}.hc-bar i{display:block;height:100%;background:var(--accent)}  
.hc-one{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:10px;width:100%;background:none;border:0;padding:6px 2px;min-height:44px;text-align:left;color:inherit;font-size:14px}  
.hc-one .hc-l{display:flex;align-items:center;gap:8px;min-width:0}.hc-one .hc-r{font-weight:700;text-align:right;white-space:nowrap}  
.hc-ok{width:10px;height:10px;border-radius:50%;background:\#2F7A55;flex:none}  
.hc-lock{background:\#FFF3C9;border:1px solid \#E0A800;color:\#4A3500;display:flex;flex-direction:column;gap:8px}  
:root\[data-theme="dark"\] .hc-lock{background:\#3A2E08;color:\#FFE9A8}  
@media (prefers-color-scheme:dark){:root:not(\[data-theme="light"\]) .hc-lock{background:\#3A2E08;color:\#FFE9A8}}  
.acard.rdl{opacity:.55}  
:root{--surface-2:\#E9EDE9}  
:root\[data-theme="dark"\]{--surface-2:\#2A2420}  
@media (prefers-color-scheme:dark){:root:not(\[data-theme="light"\]){--surface-2:\#2A2420}}  
:root\[data-theme="dark"\] .hc-msg{background:\#3A2B0E;color:\#F4D99D}  
@media (prefers-color-scheme:dark){:root:not(\[data-theme="light"\]) .hc-msg{background:\#3A2B0E;color:\#F4D99D}}  
.sk-set{display:grid;grid-template-columns:1fr 1fr;gap:10px}  
.sk-gh{font-weight:700;color:var(--muted);margin:10px 0 4px}  
.sk-hint{display:block;font-size:12px;color:var(--muted);font-weight:500;min-height:0}  
.sk-hint.low{color:\#A8480F;font-weight:700}  
:root\[data-theme="dark"\] .sk-hint.low{color:\#F0A56E}  
@media (prefers-color-scheme:dark){:root:not(\[data-theme="light"\]) .sk-hint.low{color:\#F0A56E}}  
.sk-low{color:\#A8480F;font-weight:600}  
:root\[data-theme="dark"\] .sk-low{color:\#F0A56E}  
@media (prefers-color-scheme:dark){:root:not(\[data-theme="light"\]) .sk-low{color:\#F0A56E}}  
.sk-need{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px;align-items:center;border-left:4px solid \#DD8A2B;background:rgba(221,138,43,.12);border-radius:12px;padding:10px 12px;margin-top:8px}  
.sk-need.r{border-left-color:\#C0432B;background:rgba(192,67,43,.12)}  
.sk-need .sk-n{display:grid;gap:1px;min-width:0}  
.sk-need .sk-n small{font-size:12px;color:var(--muted)}  
.sk-need .sk-q{font-size:16px;white-space:nowrap}  
.rp-kpis{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin:4px 0 8px}  
.rp-kpi{position:relative;background:var(--surface);border:1px solid var(--line);border-radius:18px;padding:12px 14px 12px;display:grid;gap:2px;align-content:start;min-height:96px}  
.rp-kpi small{font-size:12.5px;font-weight:600;color:var(--muted);padding-right:16px}  
.rp-kpi b{font-size:24px;font-weight:800;letter-spacing:-.015em;line-height:1.15;overflow-wrap:anywhere}  
.rp-kpi span{font-size:12.5px;color:var(--muted);line-height:1.35}  
.rp-kpi .rp-dot{position:absolute;right:12px;top:14px}  
.rp-dot{display:inline-block;width:10px;height:10px;border-radius:50%;background:\#9AA39B;vertical-align:middle}  
.rp-dot.r{background:\#C0432B}.rp-dot.o{background:\#DD8A2B}.rp-dot.g{background:\#2F7A55}.rp-dot.n{background:\#9AA39B}  
.rp-legend{display:flex;flex-wrap:wrap;gap:4px 10px;align-items:center;margin:0 2px 6px}  
.rp-st{font-style:normal;font-size:11px;font-weight:700;padding:2px 8px;border-radius:10px;margin-left:6px;white-space:nowrap}  
.rp-st.r{background:rgba(192,67,43,.15);color:\#A33A25}  
.rp-st.o{background:rgba(221,138,43,.2);color:\#8A5208}  
.rp-st.g{background:rgba(47,122,85,.15);color:\#1F6B4E}  
.rp-st.n{background:var(--surface-2);color:var(--muted)}  
:root\[data-theme="dark"\] .rp-st.r{color:\#F0988A}:root\[data-theme="dark"\] .rp-st.o{color:\#F0B060}:root\[data-theme="dark"\] .rp-st.g{color:\#6FD0A8}  
@media (prefers-color-scheme:dark){:root:not(\[data-theme="light"\]) .rp-st.r{color:\#F0988A}:root:not(\[data-theme="light"\]) .rp-st.o{color:\#F0B060}:root:not(\[data-theme="light"\]) .rp-st.g{color:\#6FD0A8}}  
.rp-card.warn.lv-o{border-color:\#E3C08E;background:color-mix(in srgb,\#DD8A2B 8%,var(--surface))}  
.rp-warn .rp-card.lv-o::before{background:\#DD8A2B}  
.rp-card.nodata{opacity:.85}

/\* navigasi tiga grup, Lainnya dan Profil \*/  
.ln-gh{margin:14px 2px 6px}  
.ln-card{padding:4px 14px}  
.ln-item{position:relative;display:flex;align-items:center;gap:14px;width:100%;min-height:60px;padding:8px 0;border:0;border-top:1px solid var(--line);background:none;text-align:left;font-family:var(--f);color:var(--text);cursor:pointer}  
.ln-item:first-child{border-top:0}  
.ln-ic{flex:none;width:40px;height:40px;border-radius:12px;background:var(--accent-soft);color:var(--accent);display:grid;place-items:center}  
.ln-ic svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}  
.ln-t{flex:1;min-width:0;display:grid;gap:1px}  
.ln-t b{font-size:15.5px}  
.ln-t small{font-size:12.5px;color:var(--muted);line-height:1.35}  
.ln-go{color:var(--muted);font-size:22px;line-height:1}  
.ln-bd{font-style:normal;min-width:22px;height:22px;padding:0 6px;border-radius:11px;background:var(--gold);color:\#fff;font-size:12px;font-weight:700;line-height:22px;text-align:center}  
.ln-item:active{background:var(--accent-soft)}  
\#bBack{margin-top:8px}  
.toolrow{display:none}  
.ln-apr{display:flex;align-items:center;gap:12px;width:100%;text-align:left;border:1px solid var(--line);font-family:var(--f);color:var(--text);cursor:pointer;margin-bottom:12px}  
.ln-apr.has{border-color:var(--gold);background:var(--gold-soft)}

/\* panel kalibrasi \*/  
.kp-cf{display:block;font-size:12.5px;margin-top:3px;padding:3px 8px;border-radius:8px;width:fit-content;max-width:100%}  
.kp-cf.wait{background:var(--gold-soft);color:var(--gold)}  
.kp-cf.ok{background:var(--ok-soft,\#DCEEE4);color:var(--ok,\#1F6B4E)}  
.kp-cf.cat{background:\#F8EBCD;color:\#5B3A05}  
.kp-rc{display:block;font-size:12.5px;color:var(--muted);margin-top:2px}  
.kp-cfrow{padding:8px 0 10px;border-top:1px dashed var(--line);display:grid;gap:8px}  
.kal-num{display:grid;grid-template-columns:48px minmax(0,1fr) 48px;gap:6px;align-items:center}  
.kal-num input{text-align:center;font-size:18px;font-weight:700;min-height:48px}  
.kal-b{min-height:48px;border:0;border-radius:14px;background:var(--accent-soft);color:var(--accent);font-size:22px;font-weight:800;font-family:var(--f);cursor:pointer}  
.kal-b:active{transform:scale(.96)}  
:root\[data-theme="dark"\] .kp-cf.cat{background:\#3A2E14;color:\#F1D79A}  
@media (prefers-color-scheme:dark){:root:not(\[data-theme="light"\]) .kp-cf.cat{background:\#3A2E14;color:\#F1D79A}}  
.cu-cs{display:flex\!important;gap:10px;align-items:flex-start;font-weight:500}.cu-cs input{margin-top:3px;width:20px;height:20px;flex:none}  
.ev-card{border-left:6px solid var(--gold);padding-left:12px}.ev-card.un{border-left-color:var(--miss);background:var(--miss-soft)}  
.ev-row{display:grid;gap:6px;padding:10px 0;border-top:1px solid var(--line)}.ev-row:first-of-type{border-top:0}  
.ev-h{display:flex;flex-wrap:wrap;gap:6px;align-items:center}.ev-t{font-size:16px;line-height:1.3}.ev-n{white-space:pre-wrap}  
.ev-row.pr .ev-t{color:var(--miss)}.ev-row.un{box-shadow:inset 3px 0 0 var(--miss);padding-left:10px}

/\* belajar kopi, kartu proses, Ngulik \*/  
.bel-tag{display:inline-block;font-size:.78rem;font-weight:700;border:1px solid currentColor;border-radius:999px;padding:1px 10px;margin:0 0 8px}  
.bel-kuat{color:var(--accent)}.bel-sedang{color:var(--gold)}.bel-lemah{color:var(--miss)}.bel-alat{color:var(--muted)}  
.bel-card{border-left:4px solid var(--accent)}.bel-b-sedang{border-left-color:var(--gold)}.bel-b-lemah{border-left-color:var(--miss)}.bel-b-alat{border-left-color:var(--muted)}  
.bel-in{font-weight:600}  
.bel-item{display:flex;gap:10px;align-items:flex-start;width:100%;text-align:left;background:transparent;border:0;border-top:1px solid var(--line);padding:10px 2px;font:inherit;color:inherit;cursor:pointer}  
.bel-item:first-of-type{border-top:0}  
.bel-item.lock{opacity:.55;cursor:default}  
.bel-n{flex:0 0 26px;height:26px;border-radius:50%;background:var(--accent-soft);color:var(--accent);font-weight:700;font-size:.8rem;display:flex;align-items:center;justify-content:center}  
.bel-tx{display:flex;flex-direction:column;gap:2px;min-width:0}  
.bel-tx small{overflow-wrap:anywhere}  
.bel-myth{border-top:1px solid var(--line);padding:10px 0}  
.bel-myth:first-of-type{border-top:0}  
.bel-v{font-weight:700;color:var(--miss)}.bel-v.ok{color:var(--gold)}  
.bel-today{border-left:4px solid var(--accent)}  
.kp-ng{display:flex;flex-direction:column;gap:8px}  
.kp-ngr{border-top:1px solid var(--line);padding-top:8px}  
.kp-ngr:first-child{border-top:0;padding-top:0}  
.stp{display:inline-flex;align-items:center;min-height:48px;margin-top:4px;appearance:none;border:0;cursor:pointer;font:inherit;font-size:14px;font-weight:700;color:var(--accent);background:var(--accent-soft);border-radius:99px;padding:0 16px}  
.sub2{margin:6px 0 2px;padding:9px 12px 9px 28px;background:var(--paper);border-radius:12px;font-size:14px;color:var(--ink);line-height:1.55}  
.sub2 small{color:var(--muted)}  
.rgrid{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:10px}  
.rtile{appearance:none;text-align:left;font:inherit;cursor:pointer;background:var(--surface);border:1.5px solid var(--line);border-radius:14px;padding:11px 12px;min-height:76px;color:var(--ink)}  
.rtile b{display:block;font-size:15px;line-height:1.25}  
.rtile small{display:block;color:var(--muted);font-size:12.5px;margin-top:3px}  
.rtile.on{background:var(--accent-soft);border-color:var(--accent)}  
.rtile:disabled{opacity:.6;cursor:default}  
.rule{background:var(--gold-soft);border:1px solid \#E7CF9B;border-radius:12px;padding:10px 12px;font-size:13.5px;color:\#5B3A05;margin:8px 0}  
\#gabCard .btn,\#gabAllCard .btn{min-height:48px}  
\#gabAllCard input\[type=date\]{min-height:48px}  
\#gabAllCard .btnrow,\#gabCard .btnrow{gap:12px}  
.mtrow{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:0 0 16px}  
.mtile{appearance:none;text-align:left;border:1.5px solid var(--line-2);background:var(--surface);color:var(--ink);border-radius:14px;padding:12px 14px;min-height:92px;cursor:pointer;font:inherit;display:flex;flex-direction:column;gap:3px}  
.mtile small{font-size:12.5px;color:var(--muted);font-weight:700}  
.mtile b{font-size:16px;line-height:1.25}  
.mtile span{font-size:13px;color:var(--muted)}  
.mtile.gold{border-color:var(--gold);background:var(--gold-soft)}  
.mtile.bad{border-color:var(--miss);background:var(--miss-soft)}  
.mtpanel .mtitem{padding:12px 0;border-top:1px solid var(--line-2)}  
.mtpanel .mtitem:first-of-type{border-top:0}  
.mtpanel .mtitem .btn{width:100%;min-height:52px;margin-top:6px}  
.mtpanel .mtitem.k-done .btn{min-height:48px}  
.st.mt-miss{border-color:var(--miss);background:var(--miss-soft);color:var(--miss)}  
.st.mt-pend{border-color:transparent;background:var(--gold-soft);color:var(--gold-ink)}  
.st.mt-soon{border-color:var(--line-2);background:var(--surface);color:var(--muted)}  
.st.mt-done{border-color:transparent;background:var(--accent);color:var(--accent-ink)}  
.sktask .btn{width:100%;min-height:52px}  
.sktask.ok{border-color:var(--accent)}  
.abs-nav{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:8px 0 12px}  
.abs-nav .btn{min-height:48px}  
\#absWrap,\#absSum .rp-wrap{overflow-x:auto}  
.abs-t td,.abs-t th{white-space:nowrap;padding:8px 7px;font-size:13px}  
.abs-t td:nth-child(5){white-space:normal;min-width:78px}  
\#absSumTable td,\#absSumTable th{padding:8px 7px;font-size:13px}  
@media(min-width:700px){\#absHint{display:none}}  
.abs-t td:nth-child(6),.abs-t td:nth-child(7){white-space:normal;min-width:120px}  
.abs-warn{color:var(--miss);font-weight:700}  
.abs-t .btn.quiet.abs-eb{min-height:48px;padding:6px 12px;margin-left:6px}  
.abs-editrow td{background:var(--surface-2,var(--paper))}  
.abs-editrow .btn,.abs-t .abs-editrow .btn.quiet{min-height:48px;margin-top:8px}  
.abs-today{margin:6px 0}

## **app.js (8892 baris)**

(function(){  
  'use strict';  
  var \$=function(s){return document.querySelector(s)};  
  var \$\$=function(s){return Array.prototype.slice.call(document.querySelectorAll(s))};  
  function own(o,k){return o&\&Object.prototype.hasOwnProperty.call(o,k)}  
  function pad(n){return (n\<10?'0':'')+n}

  /\* \---------- tanggal & jam (WIB). Hari bisnis berganti jam 03.00 \---------- \*/  
  var HARI=\['Minggu','Senin','Selasa','Rabu','Kamis','Jumat','Sabtu'\];  
  var BLN=\['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'\];  
  var BLNF=\['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'\];  
  var TZ='Asia/Jakarta',dayFmt=null,timeFmt=null;  
  try{dayFmt=new Intl.DateTimeFormat('en-CA',{timeZone:TZ,year:'numeric',month:'2-digit',day:'2-digit'});timeFmt=new Intl.DateTimeFormat('en-GB',{timeZone:TZ,hour:'2-digit',minute:'2-digit',hourCycle:'h23'});}catch(e){}  
  function ymd(d){return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())}  
  function parse(s){var a=s.split('-');return new Date(+a\[0\],+a\[1\]-1,+a\[2\],12)}  
  function validDate(s){return typeof s==='string'&&/^\\d{4}-\\d{2}-\\d{2}\$/.test(s)&\&ymd(parse(s))===s}  
  function addDays(s,n){var d=parse(s);d.setDate(d.getDate()+n);return ymd(d)}  
  function diffDays(a,b){return Math.round((parse(b)-parse(a))/864e5)}  
  function calToday(){var s='';try{s=dayFmt?dayFmt.format(new Date()):'';}catch(e){}return validDate(s)?s:ymd(new Date())}  
  function nowHM(){try{var s=timeFmt.format(new Date()).replace(/^24/,'00');if(/^\\d{2}:\\d{2}\$/.test(s))return s;}catch(e){}var n=new Date();return pad(n.getHours())+':'+pad(n.getMinutes())}  
  var TEST\_CLOCK=null; /\* dipakai uji: {d:'2026-10-29',t:'06:10'} \*/  
  function clockD(){return TEST\_CLOCK?TEST\_CLOCK.d:calToday()}  
  function clockT(){return TEST\_CLOCK?TEST\_CLOCK.t:nowHM()}  
  function minOf(t){var a=(t\|\|'00:00').split(':');return (+a\[0\])\*60+(+a\[1\])}  
  /\* hari bisnis: sebelum 03.00 masih dihitung hari kemarin \*/  
  function today(){var d=clockD();return minOf(clockT())\<180?addDays(d,-1):d}  
  /\* menit sejak awal hari bisnis (lewat tengah malam \= 1440+) \*/  
  function bizMin(t){var m=minOf(t);return m\<180?m+1440:m}  
  function nowBiz(){return bizMin(clockT())}  
  function fmt(s){var d=parse(s);return HARI\[d.getDay()\]+', '+d.getDate()+' '+BLN\[d.getMonth()\]}  
  function fmtShort(s){var d=parse(s);return d.getDate()+' '+BLN\[d.getMonth()\]}  
  function fmtYear(s){var d=parse(s);return d.getDate()+' '+BLN\[d.getMonth()\]+' '+d.getFullYear()}  
  function wday(s){return parse(s).getDay()}  
  function weekStart(s){return addDays(s,-((parse(s).getDay()+6)%7))}  
  function monthStart(s){return s.slice(0,8)+'01'}  
  function monthEnd(s){var d=parse(monthStart(s));d.setMonth(d.getMonth()+1);d.setDate(0);return ymd(d)}  
  function addMonths(s,n){var d=parse(monthStart(s));d.setMonth(d.getMonth()+n);return ymd(d)}  
  function h(tag,attrs){  
    var el=document.createElement(tag);  
    if(attrs)for(var k in attrs){if(\!own(attrs,k))continue;var v=attrs\[k\];if(v==null\|\|v===false)continue;  
      if(k==='text')el.textContent=v;else if(k==='cls')el.className=v;else el.setAttribute(k,v===true?'':v);}  
    for(var i=2;i\<arguments.length;i++){var c=arguments\[i\];if(c==null)continue;el.appendChild(typeof c==='string'?document.createTextNode(c):c);}  
    return el;  
  }  
  function pctTxt(p){return p==null?'–':Math.round(p\*100)+'%'}  
  function pctCls(p){return p==null?'':p\>=.9?'b-full':p\>=.7?'b-half':p\>0?'b-some':'b-none'}

  /\* \---------- konstanta \---------- \*/  
  var SHIFTS=\[{id:'pg',label:'Pagi',win:'06.00 sampai 15.00'},{id:'sr',label:'Sore',win:'15.00 sampai 24.00'}\];  
  var SH={};SHIFTS.forEach(function(s,i){s.i=i;SH\[s.id\]=s;});  
  var TAHAP=\[{id:'pri',label:'Pribadi'},{id:'op',label:'Opening'},{id:'cp',label:'Closing pagi'},{id:'sw',label:'Switch'},{id:'cl',label:'Closing'},{id:'ru',label:'Rutin (head)'},{id:'bk',label:'Buka kasir'},{id:'tk',label:'Tutup kasir'}\];  
  var TH={};TAHAP.forEach(function(t,i){t.i=i;TH\[t.id\]=t;});  
  var AREAS=\[  
    {id:'bar',label:'Bar',grp:'',qr:1},{id:'gst',label:'Guest area',grp:'',qr:1},{id:'km',label:'Kamar mandi',grp:'',qr:1},  
    {id:'dpr',label:'Dapur',grp:'',qr:1},{id:'hlm',label:'Halaman',grp:'',qr:1},  
    {id:'ksr',label:'Kasir',grp:'',qr:1},{id:'hd',label:'Umum: Head',grp:'Umum',qr:1},{id:'pri',label:'Umum: Pribadi',grp:'Umum',qr:0}  
  \];  
  var AR={};AREAS.forEach(function(a,i){a.i=i;AR\[a.id\]=a;});  
  var POS={hb:'Head bar',br:'Bar',rn:'Runner/Dapur',hp:'Head bar (pengganti)',ks:'Kasir'};  
  var ALASAN=\['Bahan habis','Alat rusak','Kurang waktu','Kurang orang','Lupa'\];  
  var LEVEL={head:'Head bar',senior:'Senior bar',junior:'Junior bar'};  
  /\* jam kerja yang dipilih saat absen. Operasional hanya dua: pagi (pg) dan sore (sr). Middle ikut pagi lalu otomatis sore. \*/  
  var JK=\[{id:'pg',label:'Pagi',s:'06:00',e:'15:00',sh:'pg'},{id:'m1',label:'Middle 1',s:'09:00',e:'18:00',sh:'pg'},{id:'m2',label:'Middle 2',s:'13:00',e:'22:00',sh:'pg'},{id:'sr',label:'Sore',s:'15:00',e:'24:00',sh:'sr'}\];  
  var JKM={};JK.forEach(function(j,i){j.i=i;JKM\[j.id\]=j;});  
  /\* jam tahap dan aturan (bisa diubah admin di Perencana \> Jam). Nilai HH:MM; sesudah tengah malam (mis. 01:00) dihitung hari yang sama. \*/  
  var TDEF={kl:'08:00',os:'05:30',op:'07:15',cp:'12:00',ce:'15:30',sw:'14:30',se:'16:30',cs:'20:00',cl:'21:00',cx:'01:00',lk:'16:00',rs:'21:00'};  
  var NDEF={tl:15,rd:20,kw:30,kt:60};  
  function T(k){var v=S.cfg&\&S.cfg\[k\];return (typeof v==='string'&&/^\\d{2}:\\d{2}\$/.test(v))?v:TDEF\[k\];}  
  function NN(k){var v=S.cfg&\&S.cfg\[k\];return (typeof v==='number'&\&v\>0)?v:NDEF\[k\];}  
  function OPENT(){return T('op');}  
  function MODAL(){return (S.cfg&\&S.cfg.mk)\|\|500000;}  
  function thLabel(tp){return TH\[tp\].label;}  
  function hmDot(m){m=m%1440;return pad(Math.floor(m/60))+'.'+pad(m%60);}  
  /\* bawaan yang bisa diubah admin di Atur (disimpan di cfg hanya kalau diubah) \*/  
  var DEF\_ITEMS={  
    gst:\['Tissue meja','Sedotan','Gula sachet','Sendok dan garpu'\],  
    bar:\['Cup dan tutup','Sedotan bar','Lap bersih','Tissue bar','Sarung tangan'\],  
    km:\['Sabun cuci tangan','Tissue toilet','Tissue pengering tangan','Pengharum ruangan','Kantong sampah'\],  
    dpr:\['Sabun cuci piring','Spons','Tissue dapur','Sarung tangan dapur','Kantong sampah'\],  
    hlm:\[\]  
  };  
  /\* Cek Keliling: satu jadwal bersama (09, 11, 17, 20). Tiap area ikut jam yang relevan. Bar: khusus head, tanpa jam tetap (mn \= minimal per shift). \*/  
  var DEF\_RON={  
    gst:{t:\['09:00','11:00','17:00','20:00'\],hd:0,mn:0,is:\['Noda meja','Meja belum dilap','Remah di bawah meja','Set up tidak sesuai','Sampah penuh','Gelas atau piring kosong menumpuk'\]},  
    km:{t:\['09:00','11:00','17:00','20:00'\],hd:0,mn:0,is:\['Kotor','Basah atau licin','Tissue habis','Sabun habis','Bau tidak enak','Lampu mati'\]},  
    bar:{t:\[\],hd:1,mn:2,is:\['Set up belum kembali ke spot','Meja bar belum dilap atau noda bandel','Timbangan belum clear','Area espresso masih ada bubuk atau noda','Alat menumpuk','Bahan berubah bau atau warna'\]},  
    dpr:{t:\['11:00','20:00'\],hd:0,mn:0,is:\['Lantai kotor','Alat menumpuk','Sampah penuh','Bahan tidak tersimpan rapi'\]},  
    hlm:{t:\['11:00'\],hd:0,mn:0,is:\['Sampah','Daun atau kotoran','Meja dan kursi berantakan','Lampu mati'\]}  
  };  
  var DEF\_JN=\['Almond croissant','Almond raisin','Ham n cheese','Coklat kacang','Cinamon sugar','Pain suisse','Pain au chocolate','Sourdough cream cheese','Sourdough cheddar cheese'\];  
  var H\_JN=\['Sourdough cream cheese','Sourdough cheddar cheese'\];  
  /\* mn \= ambang menipis (jumlah total), jn \= jenis yang dihitung satu per satu (kosong \= satu angka), un \= satuan \*/  
  var DEF\_SUP=\[{id:'bs',n:'Buttersome',k:'Pastry',iv:4,mn:6,un:'pcs',jn:DEF\_JN},{id:'ms',n:'Manhattan Sweet',k:'Tiramisu',iv:5,mn:4,un:'porsi',jn:\[\],iq:9}\];  
  var DEF\_PREP=\[{"id":"p1","n":"Coklat Ice Extract","dy":"40"},{"id":"p2","n":"Matcha Ice Extract","dy":"40"},{"id":"p3","n":"Sandikala","dy":"40"},{"id":"p4","n":"Apsara Ice Extract","dy":"40"},{"id":"p5","n":"Simple Syrup Extract","dy":"40"},{"id":"p6","n":"Gula Madu","dy":"40"},{"id":"p7","n":"Strawberry Cordial","dy":"40"},{"id":"p8","n":"Kombucha","dy":"40"},{"id":"p9","n":"Lemon Juice","dy":"40"},{"id":"p10","n":"Earl Grey Tea Extract","dy":"40"},{"id":"p11","n":"Original Tea Extract","dy":"40"},{"id":"p12","n":"Cold foam","dy":"40"}\];  
  var DEF\_SOP=\[{"id":"bar\_op","t":"Bar · Opening","bg":"op","st":\[{"x":"Saklar 1 dan 4 ON","h":"Neon box 'Order Here' dan lampu pojok halaman (selalu nyala)","g":"Kelistrikan bar"},{"x":"Saklar 2 dan 3 ON jika mendung atau mulai gelap","h":"Lampu depan bar dan lampu halaman","g":"Kelistrikan bar"},{"x":"PCB 2 dan 3 ON","h":"Kelistrikan AC","g":"Kelistrikan bar"},{"x":"PCB 4, 5, dan 7 ON","h":"Lampu bar, kelistrikan bar, kelistrikan joglo","g":"Kelistrikan bar"},{"x":"PCB 6 ON hanya saat menyiram tanaman","h":"Pompa air depan","g":"Kelistrikan bar"},{"x":"Ambil remote AC dari laci bar no. 2","h":"","g":"AC, mesin espresso, musik"},{"x":"AC 18°C, kipas full, remote kembali ke laci","h":"","g":"AC, mesin espresso, musik"},{"x":"Isi boiler espresso","h":"Putar knop ke (1)","g":"AC, mesin espresso, musik"},{"x":"Panaskan boiler","h":"Putar knop ke (2)","g":"AC, mesin espresso, musik"},{"x":"Knop steam wand tertutup","h":"Putar ke kanan","g":"AC, mesin espresso, musik"},{"x":"Kalibrasi espresso dan grinder","h":"Shot pertama sebagai uji rasa: dose, waktu ekstraksi, yield","g":"AC, mesin espresso, musik"},{"x":"Catat hasil kalibrasi di log harian","h":"Di luar toleransi: sesuaikan gilingan, uji ulang","g":"AC, mesin espresso, musik"},{"x":"Musik bar ON","h":"Ampli, tab dengan kabel jack, power ampli, subwoofer","g":"AC, mesin espresso, musik"},{"x":"Playlist dan volume sesuai waktu (Pagi)","h":"","g":"AC, mesin espresso, musik"},{"x":"Lap meja bar depan dan belakang","h":"Lap abu-abu \+ chemical, cek pojok dari debu","g":"Meja bar"},{"x":"Bersihkan remah di showcase pastry","h":"Kuas atau tisu kering","g":"Meja bar"},{"x":"Lap kaca showcase dalam dan luar","h":"Dalam: tisu air panas. Luar: lap hijau \+ chemical","g":"Meja bar"},{"x":"Lap baking rack tray, set up pastry sesuai label","h":"","g":"Meja bar"},{"x":"Set up bar belakang","h":"Bar mat, temper, distribution tools, tamper mat, timbangan dekat grinder","g":"Meja bar"},{"x":"Siapkan 2 gelas takar","h":"Satu untuk espresso sisa, satu untuk susu sisa","g":"Meja bar"},{"x":"Pasang gasket group dan screen shower","h":"","g":"Meja bar"},{"x":"Tata gelas di atas mesin sesuai layout","h":"","g":"Meja bar"},{"x":"Knockbox terpasang trash bag","h":"","g":"Meja bar"},{"x":"Set up 2 porong di barmat","h":"Porong 1 sisa espresso, porong 2 sisa susu latte art","g":"Meja bar"},{"x":"Set up lap kerja sesuai warna","h":"Hitam+plester samping knockbox, oranye di atas saucer, hitam di atas mesin (lihat 4.8)","g":"Meja bar"},{"x":"Set up meja bar depan","h":"Menu, tablet kasir, print checker (cek kertas nota), saucer ice dan hot, tea spoon, bell","g":"Meja bar"},{"x":"Refill straw dan tisu kotak bar jika sisa setengah","h":"","g":"Meja bar"},{"x":"Timbangan terpasang","h":"V60 pojok kiri, Blackbird 2 di washer tengah, Blackbird 1 dekat grinder","g":"Meja bar"},{"x":"Tempat sampah bar terpasang trash bag","h":"","g":"Meja bar"},{"x":"Kursi depan bar sejajar dari kanan ke kiri","h":"","g":"Meja bar"},{"x":"Cek sticky note prepare dari closing kemarin","h":"","g":"Prepare bahan bar"},{"x":"Prepare bahan baku sesuai resep","h":"Alat bersih dan tidak beraroma, bilas air panas","g":"Prepare bahan bar"},{"x":"Refill tisu, straw panjang dan pendek, cup dan tutup","h":"","g":"Prepare bahan bar"},{"x":"Refill gula sachet dan dried fruit","h":"Lemon, nanas, apple","g":"Prepare bahan bar"},{"x":"Refill kebutuhan croissant","h":"Paper, kertas minyak, paper bag, tisu origami, garpu dan pisau","g":"Prepare bahan bar"},{"x":"Refill air","h":"Galon espresso, galon Cleo dispenser, water jug dan ketel manual brew","g":"Prepare bahan bar"},{"x":"Refill beans","h":"Manual brew pack. Espresso oleh head bar","g":"Prepare bahan bar"},{"x":"Siapkan es batu kotak dan bulat","h":"","g":"Prepare bahan bar"},{"x":"Cek kertas nota, baterai timbangan, kabel ties","h":"","g":"Prepare bahan bar"},{"x":"Cek chemical","h":"Pel 1/4 : 3/4 air, cuci piring 1/2 : 1/2, kaca 1/4 : 3/4, spray meja bar","g":"Prepare bahan bar"},{"x":"Catat log inventaris bahan baku pagi","h":"Wajib selesai sebelum gerbang dibuka","g":"Prepare bahan bar"},{"x":"Gelas di atas mesin sesuai standar","h":"Latte cup 8 unit, tumpuk maks 3\. Piccolo di sudut kanan","g":"Gelas, manual brew, pastry tools"},{"x":"Gelas di freezer","h":"8 gelas mocktail, 4 Japanese ceramic cup","g":"Gelas, manual brew, pastry tools"},{"x":"Set up manual brew","h":"Min. 2 dripper V60 \+ 2 server, cupping cup di samping timbangan","g":"Gelas, manual brew, pastry tools"},{"x":"Kettle elektrik penuh dan air panas stabil","h":"","g":"Gelas, manual brew, pastry tools"},{"x":"Display beans manual brew","h":"Refill jika sisa 1/4, kartu flavor notes terpasang","g":"Gelas, manual brew, pastry tools"},{"x":"Rak mini perkakas manual brew bersih","h":"","g":"Gelas, manual brew, pastry tools"},{"x":"Alat pastry siap","h":"Paper pastry di wadah akrilik, garpu dan pisau, tisu origami di holder","g":"Gelas, manual brew, pastry tools"},{"x":"Kantong plastik terpasang di sampah bar","h":"","g":"Sampah dan awareness"},{"x":"Showcase, body kulkas, mesin espresso, grinder bersih","h":"Interior kulkas bebas noda syrup","g":"Sampah dan awareness"}\]},{"id":"bar\_sw","t":"Bar · Switch dan Closing pagi","bg":"sw","st":\[{"x":"Kalibrasi espresso dan manual brew","h":"Shot pertama uji rasa, catat di log","g":"Kesiapan dasar"},{"x":"Cek dan prepare ulang bahan","h":"Sandikala, teh, dll jika mendekati habis","g":"Bar"},{"x":"Refill water jug dan ketel manual brew","h":"Ketel tetap panas","g":"Bar"},{"x":"Lap meja bar, cuci dan lap alat yang menumpuk","h":"","g":"Bar"},{"x":"Lap body mesin espresso","h":"Depan, atas, bawah","g":"Bar"},{"x":"Rapikan kulkas dan chiller","h":"Lap sekat kaca, tata ulang FIFO","g":"Bar"},{"x":"Refill non-baku","h":"Sedotan, tisu, cup, dried garnish","g":"Bar"},{"x":"Cek es batu kotak dan bulat","h":"Buat baru jika menipis","g":"Bar"},{"x":"Prepare garpu dan pisau croissant","h":"","g":"Bar"},{"x":"Lap showcase croissant dan kaca bar jika ada noda","h":"","g":"Bar"},{"x":"Cuci asbak","h":"Air mengalir, tanpa spons piring, lap coklat, set di rak asbak guest area","g":"Bar"},{"x":"Showcase, body kulkas, mesin espresso, grinder dilap","h":"","g":"Awareness switch"},{"x":"Interior kulkas bebas noda dan tumpahan","h":"","g":"Awareness switch"},{"x":"Area manual brew bersih dan tertata","h":"","g":"Awareness switch"}\]},{"id":"bar\_cl","t":"Bar · Closing","bg":"cl","st":\[{"x":"Lap semua timbangan","h":"Air hangat","g":"Bar: bersihkan dan simpan"},{"x":"Lap meja bar depan","h":"Chemical","g":"Bar: bersihkan dan simpan"},{"x":"Bersihkan semua washer","h":"Air hangat, lap sampai kering","g":"Bar: bersihkan dan simpan"},{"x":"Masukkan alat kotor ke wastafel","h":"","g":"Bar: bersihkan dan simpan"},{"x":"Lap alat espresso","h":"Tamper, bodi mesin, grinder, distribution tools","g":"Bar: bersihkan dan simpan"},{"x":"Simpan sisa susu dan espresso di kulkas","h":"","g":"Bar: bersihkan dan simpan"},{"x":"Lap meja bar belakang","h":"Lap abu-abu \+ chemical","g":"Bar: bersihkan dan simpan"},{"x":"Lap area belakang grinder dan bawah mesin espresso","h":"","g":"Bar: bersihkan dan simpan"},{"x":"Cuci asbak","h":"Air mengalir, tanpa spons piring, lap coklat, set di rak asbak guest area","g":"Bar: bersihkan dan simpan"},{"x":"Cuci semua alat dan gelas, lap dengan lap hitam","h":"","g":"Mesin espresso"},{"x":"Kosongkan hopper grinder","h":"Biji tidak bermalam di hopper","g":"Mesin espresso"},{"x":"Matikan mesin espresso, lap drip tray","h":"","g":"Mesin espresso"},{"x":"Backflush dan rendam tools (tiap 3 hari)","h":"Portafilter, basket, shower screen. Cek jadwal di sticky note","g":"Mesin espresso"},{"x":"Cuci lap sesuai urutan warna","h":"Hitam, lalu coklat, lalu oranye. Bilas sampai jernih","g":"Lap dan stok"},{"x":"Sikat barmat karet, jemur lap di gantungan outdoor","h":"","g":"Lap dan stok"},{"x":"Lap interior kulkas sebelum masukkan stok","h":"","g":"Lap dan stok"},{"x":"Catat stok bahan baku di Drive Form Stok Operasional","h":"Refill yang habis untuk shift pagi","g":"Lap dan stok"},{"x":"Catat persiapan shift berikutnya di sticky notes","h":"","g":"Lap dan stok"},{"x":"Bersihkan V60 dan area grinder","h":"Grinder kuning, kettle, sisa giling, noda basah","g":"Lap dan stok"},{"x":"Refill non-baku untuk besok","h":"Sedotan, tisu, cup, tisu garpu/pisau, gula sachet, dried fruit, paper croissant, kertas nota, galon Cleo, kabel ties","g":"Lap dan stok"},{"x":"Sapu seluruh area bar","h":"","g":"Bar: pembersihan akhir"},{"x":"Pel area bar","h":"Pel abu-abu \+ chemical, mulai dari depan sambil mundur","g":"Bar: pembersihan akhir"},{"x":"Keluarkan semua sampah bar","h":"","g":"Bar: pembersihan akhir"},{"x":"Lap body kulkas, mesin espresso, showcase croissant","h":"","g":"Bar: pembersihan akhir"},{"x":"Cuci tray oven dan capit","h":"","g":"Bar: pembersihan akhir"},{"x":"Lap kering wastafel belakang","h":"Pakai kanebo","g":"Bar: pembersihan akhir"},{"x":"Kembalikan alat ke spot masing-masing","h":"","g":"Bar: pembersihan akhir"},{"x":"Barang non-bahan baku ke rak no. 2","h":"Solasi, kertas, gunting, obeng, bolpoin","g":"Bar: pembersihan akhir"}\]},{"id":"bar\_ru","t":"Bar · Rutin","bg":"ru","st":\[{"x":"Meja bar dilap; noda bandel dilap pakai chemical","h":"Clean As You Go","g":"Setiap membuat minuman"},{"x":"Bersihkan steam wand, bilas milk jug","h":"Lap oranye setengah basah","g":"Setiap membuat minuman"},{"x":"Semua alat dan bahan kembali ke spot masing-masing","h":"","g":"Setiap membuat minuman"},{"x":"Gramasi pakai timbangan, test rasa dengan cup tester","h":"Target di bawah 5 menit per minuman","g":"Setiap membuat minuman"},{"x":"Timbangan clear dan bersih","h":"","g":"Setiap membuat minuman"},{"x":"Area espresso bersih: bubuk kopi dan noda espresso dilap","h":"","g":"Setiap membuat minuman"},{"x":"Bahan berubah bau, warna, atau rasa: lapor head bar","h":"","g":"Setiap membuat minuman"},{"x":"Rak bawah bar dicek dan dibersihkan minimal 1x","h":"","g":"Bar dan kebersihan"},{"x":"Alat dan bahan kembali ke station asal","h":"","g":"Bar dan kebersihan"},{"x":"Porong 1 dan 2 dikosongkan dan dicuci","h":"Cegah genangan berbau","g":"Bar dan kebersihan"},{"x":"Cucian tidak menumpuk","h":"Pilah wadah besar dulu, bantu rekan mengeringkan","g":"Bar dan kebersihan"},{"x":"Daun kering atau menguning dipotong","h":"Gunakan pisau gagang oranye atau stick knife","g":"Bar dan kebersihan"}\]},{"id":"gst\_op","t":"Guest area · Opening","bg":"op","st":\[{"x":"Musik guest area ON","h":"HP bluetooth ke speaker","g":"AC, mesin espresso, musik"},{"x":"Lap meja dan kursi guest area","h":"Lap abu-abu setengah basah: a-c, atas 1-4, bawah 1-4, F1-F5","g":"Bersih guest area"},{"x":"Sapu dari pojok depan bar sampai kanan bar","h":"Termasuk bawah meja dan kursi","g":"Bersih guest area"},{"x":"Sapu joglo dari depan ke belakang","h":"Kumpulkan ke tangga belakang joglo, angkut dengan kukupan","g":"Bersih guest area"},{"x":"Geser set up a-b-c dan atas 1-4, sapu, tata ulang","h":"","g":"Bersih guest area"},{"x":"Angkut puntung rokok dan plastik","h":"Pakai serokan","g":"Bersih guest area"},{"x":"Sapu depan kamar mandi 1 dan sudut kamar mandi 2","h":"","g":"Bersih guest area"},{"x":"Bersihkan sarang laba-laba","h":"Sapu panjang, luar dan dalam kamar mandi","g":"Bersih guest area"},{"x":"Refill non-baku guest area","h":"Tisu kotak (2 spot), sedotan panjang, gula sachet, tusuk gigi, tisu roll, sabun wastafel depan","g":"Bersih guest area"},{"x":"Set up a, b, c","h":"Satu garis lurus dengan ubin, kursi masuk, simetris ujung ke ujung","g":"Re-set meja dan kursi"},{"x":"Set up atas 4 ke 1","h":"Kursi 4 mepet ubin merah, 2 dan 3 depan pilar (anchor). 1 meja lipat bulat \+ 2 stool coklat, jarak 2 ubin","g":"Re-set meja dan kursi"},{"x":"Set up bawah 1-4","h":"Depan blok kayu. 1 meja bulat lipat \+ 3 stool hitam, masuk kolong simetris","g":"Re-set meja dan kursi"},{"x":"Set up F1-F5","h":"F1 mepet bar. F2-F5: stool hitam \+ 2 stool trailtop. Tidak ada F6","g":"Re-set meja dan kursi"},{"x":"Set up Side Bar 1 dan 2","h":"Pola sama dengan F2-F5, warna pasangan stool seragam","g":"Re-set meja dan kursi"},{"x":"Cek ulang kerapian dari sudut ke sudut","h":"","g":"Re-set meja dan kursi"},{"x":"Saklar lampu depan bar dan samping joglo","h":"Saklar 1 dan 2 di samping pegboard, saklar 3 di sudut kanan atas joglo","g":"Lampu, kipas, olor"},{"x":"Saklar joglo dan lampu tembak","h":"Lampu area atas joglo, lampu tembak di sudut kiri bawah","g":"Lampu, kipas, olor"},{"x":"Nyalakan kipas 1-4","h":"Kiri bawah, kiri atas, kanan atas, kanan bawah joglo","g":"Lampu, kipas, olor"},{"x":"Cek wastafel 2 (guest area)","h":"Tisu roll, sabun (refill jika \<1/2), kantong sampah","g":"Lampu, kipas, olor"},{"x":"Kantong plastik terpasang di sampah guest area","h":"Termasuk rak asbak dan sudut duduk","g":"Sampah dan awareness"},{"x":"Layout stasiun dan guest area sesuai standar","h":"","g":"Sampah dan awareness"}\]},{"id":"gst\_sw","t":"Guest area · Switch dan Closing pagi","bg":"sw","st":\[{"x":"Cek saklar dan PCB","h":"Nyalakan yang belum menyala. AC jangan dimatikan","g":"Kesiapan dasar"},{"x":"Sapu seluruh guest area","h":"Termasuk sudut dan bawah meja kosong","g":"Guest area"},{"x":"Lap semua meja dan kursi kosong","h":"","g":"Guest area"},{"x":"Refine posisi meja dan kursi ke standar","h":"Merapikan, bukan susun dari nol","g":"Guest area"},{"x":"Bersihkan sudut jarang terjangkau","h":"Belakang subwoofer, depan bar, tangga joglo","g":"Guest area"},{"x":"Cek rak asbak, refill tisu, straw, gula sachet","h":"","g":"Guest area"},{"x":"Wastafel siap pakai","h":"Trash bag, sabun, tisu","g":"Guest area"},{"x":"Nyalakan lampu sesuai situasi","h":"Joglo, depan bar, tembak belakang","g":"Guest area"},{"x":"Ganti playlist sesuai shift baru","h":"","g":"Guest area"},{"x":"Layout stasiun dan guest area sesuai standar","h":"","g":"Awareness switch"}\]},{"id":"gst\_cl","t":"Guest area · Closing","bg":"cl","st":\[{"x":"Clean up semua meja dan piring kosong","h":"","g":"Guest area"},{"x":"Cek bawah meja dan kursi bebas sampah","h":"","g":"Guest area"},{"x":"Buang sampah dapur, bar, dan depan bar","h":"","g":"Guest area"},{"x":"Cuci tempat sampah operasional dan pel","h":"","g":"Guest area"},{"x":"Susun kursi dan meja depan bar ke pojok dekat wastafel","h":"","g":"Guest area"},{"x":"Cek kamar mandi dan refill yang kosong","h":"Tisu, sabun, kapur barus, air bak, tempat sampah","g":"Guest area"},{"x":"Siram kamar mandi, tutup bak, gayung di atas bak","h":"","g":"Guest area"},{"x":"Ganti trash bag jika bau atau setengah penuh","h":"","g":"Guest area"}\]},{"id":"gst\_ru","t":"Guest area · Rutin","bg":"ru","st":\[{"x":"Ambil gelas dan piring kosong dengan izin","h":"","g":"Guest area dan serve"},{"x":"Scan area, meja berantakan segera dibersihkan","h":"","g":"Guest area dan serve"},{"x":"Tisu lipat ikut diantar bersama snack","h":"","g":"Guest area dan serve"},{"x":"Kamar mandi dan layout meja dicek berkala","h":"","g":"Guest area dan serve"}\]},{"id":"km\_op","t":"Kamar mandi · Opening","bg":"op","st":\[{"x":"Nyalakan lampu kamar mandi","h":"Saklar kanan atas pintu masuk","g":"Kamar mandi 1 dan 2"},{"x":"Cek air bak","h":"Isi jika tinggal 3/4","g":"Kamar mandi 1 dan 2"},{"x":"Cek kapur barus dan stella","h":"Ganti barus jika sisa 1/4, stella jika tidak harum","g":"Kamar mandi 1 dan 2"},{"x":"Cek tempat sampah","h":"Ganti plastik jika setengah penuh atau bau","g":"Kamar mandi 1 dan 2"},{"x":"Cek tisu dan sabun","h":"Tisu ganti jika habis/basah, sabun refill jika sisa 1/2","g":"Kamar mandi 1 dan 2"},{"x":"Siram area kotor dan closet berbau","h":"","g":"Kamar mandi 1 dan 2"},{"x":"Bersihkan sarang laba-laba di dalam","h":"","g":"Kamar mandi 1 dan 2"},{"x":"Saklar lampu mushola","h":"Saklar 4 dan 5 lampu luar, saklar 6 lampu tanaman depan mushola","g":"Lampu, kipas, olor"},{"x":"Cek wastafel 1 (dekat kamar mandi)","h":"Tisu roll, sabun (refill jika \<1/2), kantong sampah","g":"Lampu, kipas, olor"},{"x":"Kantong plastik terpasang di sampah kamar mandi","h":"","g":"Sampah dan awareness"}\]},{"id":"km\_sw","t":"Kamar mandi · Switch dan Closing pagi","bg":"sw","st":\[{"x":"Sapu dan set up sesuai standar opening","h":"Kapur barus, stella, chemical","g":"Kamar mandi dan mushola"},{"x":"Cek trash bag, tisu, sabun","h":"Ganti jika penuh, basah, atau sisa \<1/2","g":"Kamar mandi dan mushola"},{"x":"Siram area kotor atau bau, bersihkan laba-laba","h":"","g":"Kamar mandi dan mushola"},{"x":"Mushola bersih dari debu dan bau","h":"","g":"Kamar mandi dan mushola"},{"x":"Nyalakan lampu kamar mandi, mushola, pot tanaman","h":"","g":"Kamar mandi dan mushola"},{"x":"Kamar mandi bersih dan tidak berbau","h":"","g":"Awareness switch"}\]},{"id":"km\_cl","t":"Kamar mandi · Closing","bg":"cl","st":\[{"x":"Mengganti tempat sampah jika penuh","h":"","g":"Kamar mandi: tutup"},{"x":"Menyiram dan membersihkan semua area kamar mandi","h":"","g":"Kamar mandi: tutup"},{"x":"Membersihkan sawang kamar mandi","h":"","g":"Kamar mandi: tutup"},{"x":"Menjemur keset kamar mandi","h":"","g":"Kamar mandi: tutup"},{"x":"Refil bak mandi","h":"","g":"Kamar mandi: tutup"},{"x":"Refil tissue","h":"","g":"Kamar mandi: tutup"},{"x":"Refil sabun cuci tangan","h":"","g":"Kamar mandi: tutup"},{"x":"Refil pengharum ruangan","h":"","g":"Kamar mandi: tutup"},{"x":"Refil kapur barus","h":"","g":"Kamar mandi: tutup"},{"x":"Mematikan lampu dan menutup pintu kamar mandi","h":"","g":"Kamar mandi: tutup"}\]},{"id":"dpr\_op","t":"Dapur · Opening","bg":"op","st":\[{"x":"Set up alat dapur","h":"Mangkok dan penyaring minyak, telenan, pisau, saringan \+ tisu dapur","g":"Opening dapur"},{"x":"Set up bumbu dapur","h":"Mangkok seasoning, oregano box, botol saus dan mayo, pepakan, garam, gula salju, chili oil, choco crunch","g":"Opening dapur"},{"x":"Refill saus dan mayonnaise","h":"Isi sampai 3/4 botol jika sisa 1/4","g":"Opening dapur"},{"x":"Refill bumbu pepakan, gula halus churros, parsley","h":"Jika sisa 1/4","g":"Opening dapur"},{"x":"Cek tisu lipat snack","h":"Ambil dari gudang jika sisa 5 pcs","g":"Opening dapur"},{"x":"Cek minyak goreng deep fryer","h":"Kuras dan ganti jika tidak bening atau mengental","g":"Opening dapur"},{"x":"Tata piring saus di atas microwave, cup saus, plate saji","h":"","g":"Opening dapur"},{"x":"Cek stok chiller snack","h":"French fries, pepakan, crinkle, tahu walik, churros","g":"Opening dapur"},{"x":"Cek es batu chiller","h":"Order jika sisa 2 bag","g":"Opening dapur"}\]},{"id":"dpr\_sw","t":"Dapur · Switch dan Closing pagi","bg":"sw","st":\[{"x":"Set up ulang peralatan masak ke spot masing-masing","h":"","g":"Dapur"},{"x":"Cek minyak goreng","h":"Kuras dan ganti jika tidak bening","g":"Dapur"},{"x":"Set up ulang tisu pengering makanan","h":"","g":"Dapur"},{"x":"Cuci dan lap plate dan cup saus","h":"","g":"Dapur"}\]},{"id":"dpr\_cl","t":"Dapur · Closing","bg":"cl","st":\[{"x":"Bahan baku ke rak atas","h":"Saus, mayo, gula bubuk, oregano, coklat/matcha churros, garam","g":"Dapur"},{"x":"Alat kotor ke wastafel belakang","h":"Saringan dan bowl minyak, shaker bowl, pisau","g":"Dapur"},{"x":"Lap kompor dari minyak","h":"Chemical, spons \+ sunlight, lap oranye jika perlu","g":"Dapur"},{"x":"Lap meja kompor biru dan coklat","h":"Lap hijau \+ chemical","g":"Dapur"},{"x":"Bersihkan microwave dan chiller preparasi","h":"Dalam dan luar, lap basah khusus dapur","g":"Dapur"},{"x":"Gosok sink stainless","h":"Spons kawat \+ penghilang lemak, wiper karet ke lubang buang","g":"Dapur"},{"x":"Seka meja semen area sumur","h":"Perkakas non-operasional ke penyimpanan tertutup","g":"Dapur"},{"x":"Cuci semua alat dan piring, tata miring di rak","h":"","g":"Dapur"},{"x":"Sapu dapur dan kukup sampah","h":"","g":"Dapur"},{"x":"Pel dapur dengan pel khusus dapur","h":"Pastikan tidak bau dan tidak licin","g":"Dapur"},{"x":"Alat bar di dapur kembali ke bar","h":"Gelas mocktail, pourer, botol syrup, sendok bar, saucer, strainer","g":"Dapur: cek dan pindahkan"},{"x":"Barang tak terpakai ke gudang","h":"Galon kosong, kardus susu, botol kosong","g":"Dapur: cek dan pindahkan"},{"x":"Sampah dan alat kebersihan ke depan","h":"Pel biru, kotak cuci pel, tempat sampah","g":"Dapur: cek dan pindahkan"},{"x":"Cek ulang wastafel dapur","h":"","g":"Dapur: cek dan pindahkan"},{"x":"Matikan listrik dapur","h":"Dispenser, microwave, kipas pembuangan, lampu dapur, lampu taman","g":"Dapur: cek dan pindahkan"},{"x":"Lapor stok menipis dan kerusakan ke grup","h":"","g":"Dapur: cek dan pindahkan"}\]},{"id":"hlm\_op","t":"Halaman · Opening","bg":"op","st":\[{"x":"Gulung olor rapi, kembalikan ke tempatnya","h":"","g":"Lampu, kipas, olor"},{"x":"Sapu halaman dengan sapu lidi","h":"Sudut dekat bar, belakang dan depan gerbang, belakang tempat sampah halaman","g":"Halaman"},{"x":"Angkut sampah, cek ulang sisa daun","h":"Pengki dan keranjang anyam","g":"Halaman"},{"x":"Nyalakan PCB 6 (pompa air)","h":"","g":"Halaman"},{"x":"Siram tanaman pot","h":"Nozzle shower lembut ke tanah sampai air menetes dari drainase","g":"Halaman"},{"x":"Siram pohon mangga dan tanaman rambat","h":"Area perakaran minimal 2 menit","g":"Halaman"},{"x":"Siram pot belakang joglo","h":"3 gayung penuh per pot","g":"Halaman"},{"x":"Siram tanaman luar pot, basahi halaman dan paving","h":"","g":"Halaman"},{"x":"Rapikan selang","h":"Gulung mengikuti lekuk alami","g":"Halaman"},{"x":"Cek tempat sampah besar","h":"Ganti trash bag jika penuh","g":"Halaman"},{"x":"Area depan kantor dan depan kamar mandi tersapu","h":"","g":"Sampah dan awareness"}\]},{"id":"hlm\_sw","t":"Halaman · Switch dan Closing pagi","bg":"sw","st":\[{"x":"Bersih daun dan sampah di semua sudut","h":"Pohon mangga, belakang gerbang, depan jalan, pojok sampah","g":"Halaman"},{"x":"Tempat sampah besar terpasang trash bag","h":"","g":"Halaman"},{"x":"Nyalakan lampu halaman dan neon box","h":"","g":"Halaman"},{"x":"Siram tanaman depan dan belakang","h":"Tambah jika kemarau ekstrem","g":"Halaman"},{"x":"Potong daun kering atau menguning","h":"","g":"Halaman"}\]},{"id":"hd\_op","t":"Head · Opening","bg":"op","st":\[{"x":"Serah terima shift sebelumnya sudah dibaca","h":"","g":"Cek akhir Opening"},{"x":"Semua area Opening sudah dikirim dan diperiksa","h":"","g":"Cek akhir Opening"},{"x":"Kasir sudah dibuka dan kas pas","h":"","g":"Cek akhir Opening"},{"x":"Papan area dicek: tidak ada area yang tertinggal","h":"","g":"Cek akhir Opening"}\]},{"id":"hd\_sw","t":"Head · Switch","bg":"sw","st":\[{"x":"Serah terima dari pagi sudah dibaca","h":"","g":"Switch sore"},{"x":"Papan area sore dicek: semua area punya penanggung jawab","h":"","g":"Switch sore"},{"x":"Buka kasir sore sudah diperiksa","h":"","g":"Switch sore"}\]},{"id":"hd\_cp","t":"Head · Closing pagi","bg":"sw","st":\[{"x":"Laporan operasional pagi sudah dikirim ke grup WA","h":"Foto dan format yang disediakan. Batas 15.00","g":"Laporan shift pagi"},{"x":"Closing pagi semua area sudah diperiksa","h":"","g":"Laporan shift pagi"},{"x":"Tutup kasir pagi sudah diperiksa","h":"","g":"Laporan shift pagi"}\]},{"id":"hd\_cl","t":"Head · Closing","bg":"cl","st":\[{"x":"Cas tablet, HP musik, timbangan","h":"Layar dimatikan","g":"Final checking"},{"x":"Refill air mineral mesin espresso","h":"Jika kurang dari 3/4","g":"Final checking"},{"x":"Semua wastafel kering dan bersih","h":"","g":"Final checking"},{"x":"Matikan speaker, lampu, listrik non-esensial","h":"Lampu kamar mandi, guest area, taman, joglo","g":"Final checking"},{"x":"Semua siap untuk besok, masalah sudah dilaporkan","h":"","g":"Final checking"}\]},{"id":"hd\_ru","t":"Head · Rutin","bg":"ru","st":\[{"x":"Pesanan diulang, pembayaran clear sebelum lanjut","h":"","g":"Kasir dan layanan"},{"x":"Kembalian dicocokkan dengan nota","h":"","g":"Kasir dan layanan"},{"x":"Checker order lengkap dan diteruskan ke bar/dapur","h":"","g":"Kasir dan layanan"},{"x":"Atur tempo order saat rush hour","h":"Urutan FIFO sesuai checker","g":"Kasir dan layanan"},{"x":"Kas kembalian tetap di atas Rp300.000","h":"","g":"Kasir dan layanan"},{"x":"Reset area","h":"Kursi meja outdoor, barmat, blender jar","g":"Setelah rush hour"},{"x":"Restock mandiri","h":"Sedotan, cup, gula cair, tisu origami, paper filter","g":"Setelah rush hour"},{"x":"General cleaning terjadwal","h":"4 staf shift pagi, 2 staf jam 14.00","g":"Setelah rush hour"}\]},{"id":"ksr\_bk","t":"Kasir · Buka kasir","bg":"ksr","st":\[{"x":"Kas di laci dihitung dan pas sesuai modal","h":"Isi jumlah kas di kolom atas. Kalau tidak pas, tulis alasannya di catatan.","g":"Cek buka kasir"},{"x":"Pecahan kembalian cukup (atau sudah ditukar)","h":"","g":"Cek buka kasir"},{"x":"EDC sudah logon","h":"","g":"Cek buka kasir"},{"x":"Kasir (POS) sudah dibuka","h":"","g":"Cek buka kasir"},{"x":"Baterai kasir, EDC, dan HP aman (sudah dicas bila perlu)","h":"","g":"Cek buka kasir"}\]},{"id":"ksr\_tk","t":"Kasir · Tutup kasir","bg":"ksr","st":\[{"x":"Kas fisik di laci dihitung dan modal dipisahkan","h":"","g":"Tutup kasir"},{"x":"Pecahan untuk shift berikutnya aman (atau perlu tukar sudah dicatat)","h":"","g":"Tutup kasir"},{"x":"Pembelian selama operasional sudah dicatat (es batu, dll, dengan bukti bila ada)","h":"","g":"Tutup kasir"},{"x":"Kalau ada selisih atau kas kurang, alasannya sudah ditulis di catatan","h":"","g":"Tutup kasir"},{"x":"EDC sudah settlement","h":"","g":"Tutup kasir"},{"x":"Laporan tutup kasir dan foto sudah dikirim ke grup WA","h":"Pakai tombol Salin teks laporan, lalu kirim bersama foto.","g":"Laporan"},{"x":"Stok pastry (Buttersome) sudah dilaporkan","h":"","g":"Laporan supplier"},{"x":"Stok tiramisu (Manhattan Sweet) sudah dilaporkan","h":"","g":"Laporan supplier"}\]},{"id":"kl\_all","t":"Kelistrikan semua area","bg":"kl","st":\[{"x":"Saklar 1 dan 4 ON","h":"Neon box 'Order Here' dan lampu pojok halaman (selalu nyala)","g":"Bar · Opening"},{"x":"Saklar 2 dan 3 ON jika mendung atau mulai gelap","h":"Lampu depan bar dan lampu halaman","g":"Bar · Opening"},{"x":"PCB 2 dan 3 ON","h":"Kelistrikan AC","g":"Bar · Opening"},{"x":"PCB 4, 5, dan 7 ON","h":"Lampu bar, kelistrikan bar, kelistrikan joglo","g":"Bar · Opening"},{"x":"PCB 6 ON hanya saat menyiram tanaman","h":"Pompa air depan","g":"Bar · Opening"},{"x":"AC 18°C, kipas full, remote kembali ke laci","h":"","g":"Bar · Opening"},{"x":"Nyalakan lampu kamar mandi","h":"Saklar kanan atas pintu masuk","g":"Kamar mandi · Opening"},{"x":"Saklar lampu depan bar dan samping joglo","h":"Saklar 1 dan 2 di samping pegboard, saklar 3 di sudut kanan atas joglo","g":"Guest area · Opening"},{"x":"Saklar joglo dan lampu tembak","h":"Lampu area atas joglo, lampu tembak di sudut kiri bawah","g":"Guest area · Opening"},{"x":"Saklar lampu mushola","h":"Saklar 4 dan 5 lampu luar, saklar 6 lampu tanaman depan mushola","g":"Kamar mandi · Opening"},{"x":"Nyalakan kipas 1-4","h":"Kiri bawah, kiri atas, kanan atas, kanan bawah joglo","g":"Guest area · Opening"},{"x":"Nyalakan PCB 6 (pompa air)","h":"","g":"Halaman · Opening"},{"x":"Cek saklar dan PCB","h":"Nyalakan yang belum menyala. AC jangan dimatikan","g":"Guest area · Switch"},{"x":"Nyalakan lampu sesuai situasi","h":"Joglo, depan bar, tembak belakang","g":"Guest area · Switch"},{"x":"Nyalakan lampu kamar mandi, mushola, pot tanaman","h":"","g":"Kamar mandi · Switch"},{"x":"Nyalakan lampu halaman dan neon box","h":"","g":"Halaman · Switch"},{"x":"Matikan listrik dapur","h":"Dispenser, microwave, kipas pembuangan, lampu dapur, lampu taman","g":"Dapur · Closing"},{"x":"Matikan speaker, lampu, listrik non-esensial","h":"Lampu kamar mandi, guest area, taman, joglo","g":"Head · Closing"},{"x":"Mematikan lampu dan menutup pintu kamar mandi","h":"","g":"Kamar mandi · Closing"}\]},{"id":"sr\_all","t":"Siram tanaman","bg":"sr","st":\[{"x":"Nyalakan PCB 6 (pompa air)","h":"","g":"Opening"},{"x":"Siram tanaman pot","h":"Nozzle shower lembut ke tanah sampai air menetes dari drainase","g":"Opening"},{"x":"Siram pohon mangga dan tanaman rambat","h":"Area perakaran minimal 2 menit","g":"Opening"},{"x":"Siram pot belakang joglo","h":"3 gayung penuh per pot","g":"Opening"},{"x":"Siram tanaman luar pot, basahi halaman dan paving","h":"","g":"Opening"},{"x":"Rapikan selang","h":"Gulung mengikuti lekuk alami","g":"Opening"},{"x":"Siram tanaman depan dan belakang","h":"Tambah jika kemarau ekstrem","g":"Switch"}\]}\];  
  var LAPT=\['ps','tr','bl','rs','kd','dp','ws'\];  
  var WSK=\['ke','kf','wm','wp'\],WSW=\['tumpah','salah','exp','tester','gosong','kal'\];  
  var MGPD=\[0,1,3,6,12\];  
  var SOPBG=\[\['op','Opening'\],\['sw','Switch'\],\['cl','Closing'\],\['ru','Rutin'\],\['ksr','Kasir'\],\['kl','Kelistrikan'\],\['sr','Siram tanaman'\],\['kb','Kebersihan'\],\['su','Set up'\],\['sc','Soft cleaning'\],\['mn','Minuman'\],\['cu','Clean up'\],\['ot','Lainnya'\]\];  
  var SOPBGI={};SOPBG.forEach(function(b){SOPBGI\[b\[0\]\]=b\[1\];});  
  var DEFAULT=\[{"tp":"op","ar":"pri","g":"Persiapan diri","x":"Datang 06.00 sudah bersepatu","h":"Siap langsung opening"},{"tp":"op","ar":"pri","g":"Persiapan diri","x":"Absen kedatangan digital","h":""},{"tp":"op","ar":"pri","g":"Persiapan diri","x":"Taruh barang di loker, ganti sepatu kerja","h":""},{"tp":"op","ar":"pri","g":"Persiapan diri","x":"Cuci tangan steril dan cek grooming","h":"Apron bersih, rambut rapi, kuku pendek, sepatu hitam tertutup"},{"tp":"op","ar":"pri","g":"Persiapan diri","x":"Baca sticky notes handover shift sebelumnya","h":""},{"tp":"op","ar":"bar","g":"Kelistrikan bar","x":"Saklar 1 dan 4 ON","h":"Neon box 'Order Here' dan lampu pojok halaman (selalu nyala)"},{"tp":"op","ar":"bar","g":"Kelistrikan bar","x":"Saklar 2 dan 3 ON jika mendung atau mulai gelap","h":"Lampu depan bar dan lampu halaman"},{"tp":"op","ar":"bar","g":"Kelistrikan bar","x":"PCB 2 dan 3 ON","h":"Kelistrikan AC"},{"tp":"op","ar":"bar","g":"Kelistrikan bar","x":"PCB 4, 5, dan 7 ON","h":"Lampu bar, kelistrikan bar, kelistrikan joglo"},{"tp":"op","ar":"bar","g":"Kelistrikan bar","x":"PCB 6 ON hanya saat menyiram tanaman","h":"Pompa air depan"},{"tp":"op","ar":"bar","g":"AC, mesin espresso, musik","x":"Ambil remote AC dari laci bar no. 2","h":""},{"tp":"op","ar":"bar","g":"AC, mesin espresso, musik","x":"AC 18°C, kipas full, remote kembali ke laci","h":""},{"tp":"op","ar":"bar","g":"AC, mesin espresso, musik","x":"Isi boiler espresso","h":"Putar knop ke (1)"},{"tp":"op","ar":"bar","g":"AC, mesin espresso, musik","x":"Panaskan boiler","h":"Putar knop ke (2)"},{"tp":"op","ar":"bar","g":"AC, mesin espresso, musik","x":"Knop steam wand tertutup","h":"Putar ke kanan"},{"tp":"op","ar":"bar","g":"AC, mesin espresso, musik","x":"Kalibrasi espresso dan grinder","h":"Shot pertama sebagai uji rasa: dose, waktu ekstraksi, yield"},{"tp":"op","ar":"bar","g":"AC, mesin espresso, musik","x":"Catat hasil kalibrasi di log harian","h":"Di luar toleransi: sesuaikan gilingan, uji ulang"},{"tp":"op","ar":"bar","g":"AC, mesin espresso, musik","x":"Musik bar ON","h":"Ampli, tab dengan kabel jack, power ampli, subwoofer"},{"tp":"op","ar":"gst","g":"AC, mesin espresso, musik","x":"Musik guest area ON","h":"HP bluetooth ke speaker"},{"tp":"op","ar":"bar","g":"AC, mesin espresso, musik","x":"Playlist dan volume sesuai waktu (Pagi)","h":""},{"tp":"op","ar":"bar","g":"Meja bar","x":"Lap meja bar depan dan belakang","h":"Lap abu-abu \+ chemical, cek pojok dari debu"},{"tp":"op","ar":"bar","g":"Meja bar","x":"Bersihkan remah di showcase pastry","h":"Kuas atau tisu kering"},{"tp":"op","ar":"bar","g":"Meja bar","x":"Lap kaca showcase dalam dan luar","h":"Dalam: tisu air panas. Luar: lap hijau \+ chemical"},{"tp":"op","ar":"bar","g":"Meja bar","x":"Lap baking rack tray, set up pastry sesuai label","h":""},{"tp":"op","ar":"bar","g":"Meja bar","x":"Set up bar belakang","h":"Bar mat, temper, distribution tools, tamper mat, timbangan dekat grinder"},{"tp":"op","ar":"bar","g":"Meja bar","x":"Siapkan 2 gelas takar","h":"Satu untuk espresso sisa, satu untuk susu sisa"},{"tp":"op","ar":"bar","g":"Meja bar","x":"Pasang gasket group dan screen shower","h":""},{"tp":"op","ar":"bar","g":"Meja bar","x":"Tata gelas di atas mesin sesuai layout","h":""},{"tp":"op","ar":"bar","g":"Meja bar","x":"Knockbox terpasang trash bag","h":""},{"tp":"op","ar":"bar","g":"Meja bar","x":"Set up 2 porong di barmat","h":"Porong 1 sisa espresso, porong 2 sisa susu latte art"},{"tp":"op","ar":"bar","g":"Meja bar","x":"Set up lap kerja sesuai warna","h":"Hitam+plester samping knockbox, oranye di atas saucer, hitam di atas mesin (lihat 4.8)"},{"tp":"op","ar":"bar","g":"Meja bar","x":"Set up meja bar depan","h":"Menu, tablet kasir, print checker (cek kertas nota), saucer ice dan hot, tea spoon, bell"},{"tp":"op","ar":"bar","g":"Meja bar","x":"Refill straw dan tisu kotak bar jika sisa setengah","h":""},{"tp":"op","ar":"bar","g":"Meja bar","x":"Timbangan terpasang","h":"V60 pojok kiri, Blackbird 2 di washer tengah, Blackbird 1 dekat grinder"},{"tp":"op","ar":"bar","g":"Meja bar","x":"Tempat sampah bar terpasang trash bag","h":""},{"tp":"op","ar":"bar","g":"Meja bar","x":"Kursi depan bar sejajar dari kanan ke kiri","h":""},{"tp":"op","ar":"gst","g":"Bersih guest area","x":"Lap meja dan kursi guest area","h":"Lap abu-abu setengah basah: a-c, atas 1-4, bawah 1-4, F1-F5"},{"tp":"op","ar":"gst","g":"Bersih guest area","x":"Sapu dari pojok depan bar sampai kanan bar","h":"Termasuk bawah meja dan kursi"},{"tp":"op","ar":"gst","g":"Bersih guest area","x":"Sapu joglo dari depan ke belakang","h":"Kumpulkan ke tangga belakang joglo, angkut dengan kukupan"},{"tp":"op","ar":"gst","g":"Bersih guest area","x":"Geser set up a-b-c dan atas 1-4, sapu, tata ulang","h":""},{"tp":"op","ar":"gst","g":"Bersih guest area","x":"Angkut puntung rokok dan plastik","h":"Pakai serokan"},{"tp":"op","ar":"gst","g":"Bersih guest area","x":"Sapu depan kamar mandi 1 dan sudut kamar mandi 2","h":""},{"tp":"op","ar":"gst","g":"Bersih guest area","x":"Bersihkan sarang laba-laba","h":"Sapu panjang, luar dan dalam kamar mandi"},{"tp":"op","ar":"gst","g":"Bersih guest area","x":"Refill non-baku guest area","h":"Tisu kotak (2 spot), sedotan panjang, gula sachet, tusuk gigi, tisu roll, sabun wastafel depan"},{"tp":"op","ar":"km","g":"Kamar mandi 1 dan 2","x":"Nyalakan lampu kamar mandi","h":"Saklar kanan atas pintu masuk"},{"tp":"op","ar":"km","g":"Kamar mandi 1 dan 2","x":"Cek air bak","h":"Isi jika tinggal 3/4"},{"tp":"op","ar":"km","g":"Kamar mandi 1 dan 2","x":"Cek kapur barus dan stella","h":"Ganti barus jika sisa 1/4, stella jika tidak harum"},{"tp":"op","ar":"km","g":"Kamar mandi 1 dan 2","x":"Cek tempat sampah","h":"Ganti plastik jika setengah penuh atau bau"},{"tp":"op","ar":"km","g":"Kamar mandi 1 dan 2","x":"Cek tisu dan sabun","h":"Tisu ganti jika habis/basah, sabun refill jika sisa 1/2"},{"tp":"op","ar":"km","g":"Kamar mandi 1 dan 2","x":"Siram area kotor dan closet berbau","h":""},{"tp":"op","ar":"km","g":"Kamar mandi 1 dan 2","x":"Bersihkan sarang laba-laba di dalam","h":""},{"tp":"op","ar":"gst","g":"Re-set meja dan kursi","x":"Set up a, b, c","h":"Satu garis lurus dengan ubin, kursi masuk, simetris ujung ke ujung"},{"tp":"op","ar":"gst","g":"Re-set meja dan kursi","x":"Set up atas 4 ke 1","h":"Kursi 4 mepet ubin merah, 2 dan 3 depan pilar (anchor). 1 meja lipat bulat \+ 2 stool coklat, jarak 2 ubin"},{"tp":"op","ar":"gst","g":"Re-set meja dan kursi","x":"Set up bawah 1-4","h":"Depan blok kayu. 1 meja bulat lipat \+ 3 stool hitam, masuk kolong simetris"},{"tp":"op","ar":"gst","g":"Re-set meja dan kursi","x":"Set up F1-F5","h":"F1 mepet bar. F2-F5: stool hitam \+ 2 stool trailtop. Tidak ada F6"},{"tp":"op","ar":"gst","g":"Re-set meja dan kursi","x":"Set up Side Bar 1 dan 2","h":"Pola sama dengan F2-F5, warna pasangan stool seragam"},{"tp":"op","ar":"gst","g":"Re-set meja dan kursi","x":"Cek ulang kerapian dari sudut ke sudut","h":""},{"tp":"op","ar":"gst","g":"Lampu, kipas, olor","x":"Saklar lampu depan bar dan samping joglo","h":"Saklar 1 dan 2 di samping pegboard, saklar 3 di sudut kanan atas joglo"},{"tp":"op","ar":"gst","g":"Lampu, kipas, olor","x":"Saklar joglo dan lampu tembak","h":"Lampu area atas joglo, lampu tembak di sudut kiri bawah"},{"tp":"op","ar":"km","g":"Lampu, kipas, olor","x":"Saklar lampu mushola","h":"Saklar 4 dan 5 lampu luar, saklar 6 lampu tanaman depan mushola"},{"tp":"op","ar":"gst","g":"Lampu, kipas, olor","x":"Nyalakan kipas 1-4","h":"Kiri bawah, kiri atas, kanan atas, kanan bawah joglo"},{"tp":"op","ar":"hlm","g":"Lampu, kipas, olor","x":"Gulung olor rapi, kembalikan ke tempatnya","h":""},{"tp":"op","ar":"km","g":"Lampu, kipas, olor","x":"Cek wastafel 1 (dekat kamar mandi)","h":"Tisu roll, sabun (refill jika \<1/2), kantong sampah"},{"tp":"op","ar":"gst","g":"Lampu, kipas, olor","x":"Cek wastafel 2 (guest area)","h":"Tisu roll, sabun (refill jika \<1/2), kantong sampah"},{"tp":"op","ar":"hlm","g":"Halaman","x":"Sapu halaman dengan sapu lidi","h":"Sudut dekat bar, belakang dan depan gerbang, belakang tempat sampah halaman"},{"tp":"op","ar":"hlm","g":"Halaman","x":"Angkut sampah, cek ulang sisa daun","h":"Pengki dan keranjang anyam"},{"tp":"op","ar":"hlm","g":"Halaman","x":"Nyalakan PCB 6 (pompa air)","h":""},{"tp":"op","ar":"hlm","g":"Halaman","x":"Siram tanaman pot","h":"Nozzle shower lembut ke tanah sampai air menetes dari drainase"},{"tp":"op","ar":"hlm","g":"Halaman","x":"Siram pohon mangga dan tanaman rambat","h":"Area perakaran minimal 2 menit"},{"tp":"op","ar":"hlm","g":"Halaman","x":"Siram pot belakang joglo","h":"3 gayung penuh per pot"},{"tp":"op","ar":"hlm","g":"Halaman","x":"Siram tanaman luar pot, basahi halaman dan paving","h":""},{"tp":"op","ar":"hlm","g":"Halaman","x":"Rapikan selang","h":"Gulung mengikuti lekuk alami"},{"tp":"op","ar":"hlm","g":"Halaman","x":"Cek tempat sampah besar","h":"Ganti trash bag jika penuh"},{"tp":"op","ar":"bar","g":"Prepare bahan bar","x":"Cek sticky note prepare dari closing kemarin","h":""},{"tp":"op","ar":"bar","g":"Prepare bahan bar","x":"Prepare bahan baku sesuai resep","h":"Alat bersih dan tidak beraroma, bilas air panas"},{"tp":"op","ar":"bar","g":"Prepare bahan bar","x":"Refill tisu, straw panjang dan pendek, cup dan tutup","h":""},{"tp":"op","ar":"bar","g":"Prepare bahan bar","x":"Refill gula sachet dan dried fruit","h":"Lemon, nanas, apple"},{"tp":"op","ar":"bar","g":"Prepare bahan bar","x":"Refill kebutuhan croissant","h":"Paper, kertas minyak, paper bag, tisu origami, garpu dan pisau"},{"tp":"op","ar":"bar","g":"Prepare bahan bar","x":"Refill air","h":"Galon espresso, galon Cleo dispenser, water jug dan ketel manual brew"},{"tp":"op","ar":"bar","g":"Prepare bahan bar","x":"Refill beans","h":"Manual brew pack. Espresso oleh head bar"},{"tp":"op","ar":"bar","g":"Prepare bahan bar","x":"Siapkan es batu kotak dan bulat","h":""},{"tp":"op","ar":"bar","g":"Prepare bahan bar","x":"Cek kertas nota, baterai timbangan, kabel ties","h":""},{"tp":"op","ar":"bar","g":"Prepare bahan bar","x":"Cek chemical","h":"Pel 1/4 : 3/4 air, cuci piring 1/2 : 1/2, kaca 1/4 : 3/4, spray meja bar"},{"tp":"op","ar":"bar","g":"Prepare bahan bar","x":"Catat log inventaris bahan baku pagi","h":"Wajib selesai sebelum gerbang dibuka"},{"tp":"op","ar":"bar","g":"Gelas, manual brew, pastry tools","x":"Gelas di atas mesin sesuai standar","h":"Latte cup 8 unit, tumpuk maks 3\. Piccolo di sudut kanan"},{"tp":"op","ar":"bar","g":"Gelas, manual brew, pastry tools","x":"Gelas di freezer","h":"8 gelas mocktail, 4 Japanese ceramic cup"},{"tp":"op","ar":"bar","g":"Gelas, manual brew, pastry tools","x":"Set up manual brew","h":"Min. 2 dripper V60 \+ 2 server, cupping cup di samping timbangan"},{"tp":"op","ar":"bar","g":"Gelas, manual brew, pastry tools","x":"Kettle elektrik penuh dan air panas stabil","h":""},{"tp":"op","ar":"bar","g":"Gelas, manual brew, pastry tools","x":"Display beans manual brew","h":"Refill jika sisa 1/4, kartu flavor notes terpasang"},{"tp":"op","ar":"bar","g":"Gelas, manual brew, pastry tools","x":"Rak mini perkakas manual brew bersih","h":""},{"tp":"op","ar":"bar","g":"Gelas, manual brew, pastry tools","x":"Alat pastry siap","h":"Paper pastry di wadah akrilik, garpu dan pisau, tisu origami di holder"},{"tp":"op","ar":"dpr","g":"Opening dapur","x":"Set up alat dapur","h":"Mangkok dan penyaring minyak, telenan, pisau, saringan \+ tisu dapur"},{"tp":"op","ar":"dpr","g":"Opening dapur","x":"Set up bumbu dapur","h":"Mangkok seasoning, oregano box, botol saus dan mayo, pepakan, garam, gula salju, chili oil, choco crunch"},{"tp":"op","ar":"dpr","g":"Opening dapur","x":"Refill saus dan mayonnaise","h":"Isi sampai 3/4 botol jika sisa 1/4"},{"tp":"op","ar":"dpr","g":"Opening dapur","x":"Refill bumbu pepakan, gula halus churros, parsley","h":"Jika sisa 1/4"},{"tp":"op","ar":"dpr","g":"Opening dapur","x":"Cek tisu lipat snack","h":"Ambil dari gudang jika sisa 5 pcs"},{"tp":"op","ar":"dpr","g":"Opening dapur","x":"Cek minyak goreng deep fryer","h":"Kuras dan ganti jika tidak bening atau mengental"},{"tp":"op","ar":"dpr","g":"Opening dapur","x":"Tata piring saus di atas microwave, cup saus, plate saji","h":""},{"tp":"op","ar":"dpr","g":"Opening dapur","x":"Cek stok chiller snack","h":"French fries, pepakan, crinkle, tahu walik, churros"},{"tp":"op","ar":"dpr","g":"Opening dapur","x":"Cek es batu chiller","h":"Order jika sisa 2 bag"},{"tp":"op","ar":"km","g":"Sampah dan awareness","x":"Kantong plastik terpasang di sampah kamar mandi","h":""},{"tp":"op","ar":"gst","g":"Sampah dan awareness","x":"Kantong plastik terpasang di sampah guest area","h":"Termasuk rak asbak dan sudut duduk"},{"tp":"op","ar":"bar","g":"Sampah dan awareness","x":"Kantong plastik terpasang di sampah bar","h":""},{"tp":"op","ar":"bar","g":"Sampah dan awareness","x":"Showcase, body kulkas, mesin espresso, grinder bersih","h":"Interior kulkas bebas noda syrup"},{"tp":"op","ar":"gst","g":"Sampah dan awareness","x":"Layout stasiun dan guest area sesuai standar","h":""},{"tp":"op","ar":"hlm","g":"Sampah dan awareness","x":"Area depan kantor dan depan kamar mandi tersapu","h":""},{"tp":"sw","ar":"pri","g":"Kesiapan dasar","x":"Absen, ganti sepatu kerja, cuci tangan, cek grooming","h":""},{"tp":"sw","ar":"pri","g":"Kesiapan dasar","x":"Baca dan isi sticky notes handover","h":"Kendala teknis, stok kritis, komplain belum selesai"},{"tp":"sw","ar":"gst","g":"Kesiapan dasar","x":"Cek saklar dan PCB","h":"Nyalakan yang belum menyala. AC jangan dimatikan"},{"tp":"cp","ar":"gst","g":"Kesiapan dasar","x":"Cek saklar dan PCB","h":"Nyalakan yang belum menyala. AC jangan dimatikan"},{"tp":"sw","ar":"bar","g":"Kesiapan dasar","x":"Kalibrasi espresso dan manual brew","h":"Shot pertama uji rasa, catat di log"},{"tp":"cp","ar":"bar","g":"Kesiapan dasar","x":"Kalibrasi espresso dan manual brew","h":"Shot pertama uji rasa, catat di log"},{"tp":"sw","ar":"bar","g":"Bar","x":"Cek dan prepare ulang bahan","h":"Sandikala, teh, dll jika mendekati habis"},{"tp":"cp","ar":"bar","g":"Bar","x":"Cek dan prepare ulang bahan","h":"Sandikala, teh, dll jika mendekati habis"},{"tp":"sw","ar":"bar","g":"Bar","x":"Refill water jug dan ketel manual brew","h":"Ketel tetap panas"},{"tp":"cp","ar":"bar","g":"Bar","x":"Refill water jug dan ketel manual brew","h":"Ketel tetap panas"},{"tp":"sw","ar":"bar","g":"Bar","x":"Lap meja bar, cuci dan lap alat yang menumpuk","h":""},{"tp":"cp","ar":"bar","g":"Bar","x":"Lap meja bar, cuci dan lap alat yang menumpuk","h":""},{"tp":"sw","ar":"bar","g":"Bar","x":"Lap body mesin espresso","h":"Depan, atas, bawah"},{"tp":"cp","ar":"bar","g":"Bar","x":"Lap body mesin espresso","h":"Depan, atas, bawah"},{"tp":"sw","ar":"bar","g":"Bar","x":"Rapikan kulkas dan chiller","h":"Lap sekat kaca, tata ulang FIFO"},{"tp":"cp","ar":"bar","g":"Bar","x":"Rapikan kulkas dan chiller","h":"Lap sekat kaca, tata ulang FIFO"},{"tp":"sw","ar":"bar","g":"Bar","x":"Refill non-baku","h":"Sedotan, tisu, cup, dried garnish"},{"tp":"cp","ar":"bar","g":"Bar","x":"Refill non-baku","h":"Sedotan, tisu, cup, dried garnish"},{"tp":"sw","ar":"bar","g":"Bar","x":"Cek es batu kotak dan bulat","h":"Buat baru jika menipis"},{"tp":"cp","ar":"bar","g":"Bar","x":"Cek es batu kotak dan bulat","h":"Buat baru jika menipis"},{"tp":"sw","ar":"bar","g":"Bar","x":"Prepare garpu dan pisau croissant","h":""},{"tp":"cp","ar":"bar","g":"Bar","x":"Prepare garpu dan pisau croissant","h":""},{"tp":"sw","ar":"bar","g":"Bar","x":"Lap showcase croissant dan kaca bar jika ada noda","h":""},{"tp":"cp","ar":"bar","g":"Bar","x":"Lap showcase croissant dan kaca bar jika ada noda","h":""},{"tp":"sw","ar":"bar","g":"Bar","x":"Cuci asbak","h":"Air mengalir, tanpa spons piring, lap coklat, set di rak asbak guest area"},{"tp":"cp","ar":"bar","g":"Bar","x":"Cuci asbak","h":"Air mengalir, tanpa spons piring, lap coklat, set di rak asbak guest area"},{"tp":"sw","ar":"gst","g":"Guest area","x":"Sapu seluruh guest area","h":"Termasuk sudut dan bawah meja kosong"},{"tp":"cp","ar":"gst","g":"Guest area","x":"Sapu seluruh guest area","h":"Termasuk sudut dan bawah meja kosong"},{"tp":"sw","ar":"gst","g":"Guest area","x":"Lap semua meja dan kursi kosong","h":""},{"tp":"cp","ar":"gst","g":"Guest area","x":"Lap semua meja dan kursi kosong","h":""},{"tp":"sw","ar":"gst","g":"Guest area","x":"Refine posisi meja dan kursi ke standar","h":"Merapikan, bukan susun dari nol"},{"tp":"cp","ar":"gst","g":"Guest area","x":"Refine posisi meja dan kursi ke standar","h":"Merapikan, bukan susun dari nol"},{"tp":"sw","ar":"gst","g":"Guest area","x":"Bersihkan sudut jarang terjangkau","h":"Belakang subwoofer, depan bar, tangga joglo"},{"tp":"cp","ar":"gst","g":"Guest area","x":"Bersihkan sudut jarang terjangkau","h":"Belakang subwoofer, depan bar, tangga joglo"},{"tp":"sw","ar":"gst","g":"Guest area","x":"Cek rak asbak, refill tisu, straw, gula sachet","h":""},{"tp":"cp","ar":"gst","g":"Guest area","x":"Cek rak asbak, refill tisu, straw, gula sachet","h":""},{"tp":"sw","ar":"gst","g":"Guest area","x":"Wastafel siap pakai","h":"Trash bag, sabun, tisu"},{"tp":"cp","ar":"gst","g":"Guest area","x":"Wastafel siap pakai","h":"Trash bag, sabun, tisu"},{"tp":"sw","ar":"gst","g":"Guest area","x":"Nyalakan lampu sesuai situasi","h":"Joglo, depan bar, tembak belakang"},{"tp":"cp","ar":"gst","g":"Guest area","x":"Nyalakan lampu sesuai situasi","h":"Joglo, depan bar, tembak belakang"},{"tp":"sw","ar":"gst","g":"Guest area","x":"Ganti playlist sesuai shift baru","h":""},{"tp":"cp","ar":"gst","g":"Guest area","x":"Ganti playlist sesuai shift baru","h":""},{"tp":"sw","ar":"km","g":"Kamar mandi dan mushola","x":"Sapu dan set up sesuai standar opening","h":"Kapur barus, stella, chemical"},{"tp":"cp","ar":"km","g":"Kamar mandi dan mushola","x":"Sapu dan set up sesuai standar opening","h":"Kapur barus, stella, chemical"},{"tp":"sw","ar":"km","g":"Kamar mandi dan mushola","x":"Cek trash bag, tisu, sabun","h":"Ganti jika penuh, basah, atau sisa \<1/2"},{"tp":"cp","ar":"km","g":"Kamar mandi dan mushola","x":"Cek trash bag, tisu, sabun","h":"Ganti jika penuh, basah, atau sisa \<1/2"},{"tp":"sw","ar":"km","g":"Kamar mandi dan mushola","x":"Siram area kotor atau bau, bersihkan laba-laba","h":""},{"tp":"cp","ar":"km","g":"Kamar mandi dan mushola","x":"Siram area kotor atau bau, bersihkan laba-laba","h":""},{"tp":"sw","ar":"km","g":"Kamar mandi dan mushola","x":"Mushola bersih dari debu dan bau","h":""},{"tp":"cp","ar":"km","g":"Kamar mandi dan mushola","x":"Mushola bersih dari debu dan bau","h":""},{"tp":"sw","ar":"km","g":"Kamar mandi dan mushola","x":"Nyalakan lampu kamar mandi, mushola, pot tanaman","h":""},{"tp":"cp","ar":"km","g":"Kamar mandi dan mushola","x":"Nyalakan lampu kamar mandi, mushola, pot tanaman","h":""},{"tp":"sw","ar":"dpr","g":"Dapur","x":"Set up ulang peralatan masak ke spot masing-masing","h":""},{"tp":"cp","ar":"dpr","g":"Dapur","x":"Set up ulang peralatan masak ke spot masing-masing","h":""},{"tp":"sw","ar":"dpr","g":"Dapur","x":"Cek minyak goreng","h":"Kuras dan ganti jika tidak bening"},{"tp":"cp","ar":"dpr","g":"Dapur","x":"Cek minyak goreng","h":"Kuras dan ganti jika tidak bening"},{"tp":"sw","ar":"dpr","g":"Dapur","x":"Set up ulang tisu pengering makanan","h":""},{"tp":"cp","ar":"dpr","g":"Dapur","x":"Set up ulang tisu pengering makanan","h":""},{"tp":"sw","ar":"dpr","g":"Dapur","x":"Cuci dan lap plate dan cup saus","h":""},{"tp":"cp","ar":"dpr","g":"Dapur","x":"Cuci dan lap plate dan cup saus","h":""},{"tp":"sw","ar":"hlm","g":"Halaman","x":"Bersih daun dan sampah di semua sudut","h":"Pohon mangga, belakang gerbang, depan jalan, pojok sampah"},{"tp":"cp","ar":"hlm","g":"Halaman","x":"Bersih daun dan sampah di semua sudut","h":"Pohon mangga, belakang gerbang, depan jalan, pojok sampah"},{"tp":"sw","ar":"hlm","g":"Halaman","x":"Tempat sampah besar terpasang trash bag","h":""},{"tp":"cp","ar":"hlm","g":"Halaman","x":"Tempat sampah besar terpasang trash bag","h":""},{"tp":"sw","ar":"hlm","g":"Halaman","x":"Nyalakan lampu halaman dan neon box","h":""},{"tp":"cp","ar":"hlm","g":"Halaman","x":"Nyalakan lampu halaman dan neon box","h":""},{"tp":"sw","ar":"hlm","g":"Halaman","x":"Siram tanaman depan dan belakang","h":"Tambah jika kemarau ekstrem"},{"tp":"cp","ar":"hlm","g":"Halaman","x":"Siram tanaman depan dan belakang","h":"Tambah jika kemarau ekstrem"},{"tp":"sw","ar":"hlm","g":"Halaman","x":"Potong daun kering atau menguning","h":""},{"tp":"cp","ar":"hlm","g":"Halaman","x":"Potong daun kering atau menguning","h":""},{"tp":"sw","ar":"bar","g":"Awareness switch","x":"Showcase, body kulkas, mesin espresso, grinder dilap","h":""},{"tp":"cp","ar":"bar","g":"Awareness switch","x":"Showcase, body kulkas, mesin espresso, grinder dilap","h":""},{"tp":"sw","ar":"bar","g":"Awareness switch","x":"Interior kulkas bebas noda dan tumpahan","h":""},{"tp":"cp","ar":"bar","g":"Awareness switch","x":"Interior kulkas bebas noda dan tumpahan","h":""},{"tp":"sw","ar":"bar","g":"Awareness switch","x":"Area manual brew bersih dan tertata","h":""},{"tp":"cp","ar":"bar","g":"Awareness switch","x":"Area manual brew bersih dan tertata","h":""},{"tp":"sw","ar":"gst","g":"Awareness switch","x":"Layout stasiun dan guest area sesuai standar","h":""},{"tp":"cp","ar":"gst","g":"Awareness switch","x":"Layout stasiun dan guest area sesuai standar","h":""},{"tp":"sw","ar":"km","g":"Awareness switch","x":"Kamar mandi bersih dan tidak berbau","h":""},{"tp":"cp","ar":"km","g":"Awareness switch","x":"Kamar mandi bersih dan tidak berbau","h":""},{"tp":"sw","ar":"pri","g":"Awareness switch","x":"Masukan atau masalah dilaporkan ke head yang bertugas","h":""},{"tp":"cl","ar":"bar","g":"Bar: bersihkan dan simpan","x":"Lap semua timbangan","h":"Air hangat"},{"tp":"cl","ar":"bar","g":"Bar: bersihkan dan simpan","x":"Lap meja bar depan","h":"Chemical"},{"tp":"cl","ar":"bar","g":"Bar: bersihkan dan simpan","x":"Bersihkan semua washer","h":"Air hangat, lap sampai kering"},{"tp":"cl","ar":"bar","g":"Bar: bersihkan dan simpan","x":"Masukkan alat kotor ke wastafel","h":""},{"tp":"cl","ar":"bar","g":"Bar: bersihkan dan simpan","x":"Lap alat espresso","h":"Tamper, bodi mesin, grinder, distribution tools"},{"tp":"cl","ar":"bar","g":"Bar: bersihkan dan simpan","x":"Simpan sisa susu dan espresso di kulkas","h":""},{"tp":"cl","ar":"bar","g":"Bar: bersihkan dan simpan","x":"Lap meja bar belakang","h":"Lap abu-abu \+ chemical"},{"tp":"cl","ar":"bar","g":"Bar: bersihkan dan simpan","x":"Lap area belakang grinder dan bawah mesin espresso","h":""},{"tp":"cl","ar":"bar","g":"Bar: bersihkan dan simpan","x":"Cuci asbak","h":"Air mengalir, tanpa spons piring, lap coklat, set di rak asbak guest area"},{"tp":"cl","ar":"bar","g":"Mesin espresso","x":"Cuci semua alat dan gelas, lap dengan lap hitam","h":""},{"tp":"cl","ar":"bar","g":"Mesin espresso","x":"Kosongkan hopper grinder","h":"Biji tidak bermalam di hopper"},{"tp":"cl","ar":"bar","g":"Mesin espresso","x":"Matikan mesin espresso, lap drip tray","h":""},{"tp":"cl","ar":"bar","g":"Mesin espresso","x":"Backflush dan rendam tools (tiap 3 hari)","h":"Portafilter, basket, shower screen. Cek jadwal di sticky note"},{"tp":"cl","ar":"bar","g":"Lap dan stok","x":"Cuci lap sesuai urutan warna","h":"Hitam, lalu coklat, lalu oranye. Bilas sampai jernih"},{"tp":"cl","ar":"bar","g":"Lap dan stok","x":"Sikat barmat karet, jemur lap di gantungan outdoor","h":""},{"tp":"cl","ar":"bar","g":"Lap dan stok","x":"Lap interior kulkas sebelum masukkan stok","h":""},{"tp":"cl","ar":"bar","g":"Lap dan stok","x":"Catat stok bahan baku di Drive Form Stok Operasional","h":"Refill yang habis untuk shift pagi"},{"tp":"cl","ar":"bar","g":"Lap dan stok","x":"Catat persiapan shift berikutnya di sticky notes","h":""},{"tp":"cl","ar":"bar","g":"Lap dan stok","x":"Bersihkan V60 dan area grinder","h":"Grinder kuning, kettle, sisa giling, noda basah"},{"tp":"cl","ar":"bar","g":"Lap dan stok","x":"Refill non-baku untuk besok","h":"Sedotan, tisu, cup, tisu garpu/pisau, gula sachet, dried fruit, paper croissant, kertas nota, galon Cleo, kabel ties"},{"tp":"cl","ar":"bar","g":"Bar: pembersihan akhir","x":"Sapu seluruh area bar","h":""},{"tp":"cl","ar":"bar","g":"Bar: pembersihan akhir","x":"Pel area bar","h":"Pel abu-abu \+ chemical, mulai dari depan sambil mundur"},{"tp":"cl","ar":"bar","g":"Bar: pembersihan akhir","x":"Keluarkan semua sampah bar","h":""},{"tp":"cl","ar":"bar","g":"Bar: pembersihan akhir","x":"Lap body kulkas, mesin espresso, showcase croissant","h":""},{"tp":"cl","ar":"bar","g":"Bar: pembersihan akhir","x":"Cuci tray oven dan capit","h":""},{"tp":"cl","ar":"bar","g":"Bar: pembersihan akhir","x":"Lap kering wastafel belakang","h":"Pakai kanebo"},{"tp":"cl","ar":"bar","g":"Bar: pembersihan akhir","x":"Kembalikan alat ke spot masing-masing","h":""},{"tp":"cl","ar":"bar","g":"Bar: pembersihan akhir","x":"Barang non-bahan baku ke rak no. 2","h":"Solasi, kertas, gunting, obeng, bolpoin"},{"tp":"cl","ar":"dpr","g":"Dapur","x":"Bahan baku ke rak atas","h":"Saus, mayo, gula bubuk, oregano, coklat/matcha churros, garam"},{"tp":"cl","ar":"dpr","g":"Dapur","x":"Alat kotor ke wastafel belakang","h":"Saringan dan bowl minyak, shaker bowl, pisau"},{"tp":"cl","ar":"dpr","g":"Dapur","x":"Lap kompor dari minyak","h":"Chemical, spons \+ sunlight, lap oranye jika perlu"},{"tp":"cl","ar":"dpr","g":"Dapur","x":"Lap meja kompor biru dan coklat","h":"Lap hijau \+ chemical"},{"tp":"cl","ar":"dpr","g":"Dapur","x":"Bersihkan microwave dan chiller preparasi","h":"Dalam dan luar, lap basah khusus dapur"},{"tp":"cl","ar":"dpr","g":"Dapur","x":"Gosok sink stainless","h":"Spons kawat \+ penghilang lemak, wiper karet ke lubang buang"},{"tp":"cl","ar":"dpr","g":"Dapur","x":"Seka meja semen area sumur","h":"Perkakas non-operasional ke penyimpanan tertutup"},{"tp":"cl","ar":"dpr","g":"Dapur","x":"Cuci semua alat dan piring, tata miring di rak","h":""},{"tp":"cl","ar":"dpr","g":"Dapur","x":"Sapu dapur dan kukup sampah","h":""},{"tp":"cl","ar":"dpr","g":"Dapur","x":"Pel dapur dengan pel khusus dapur","h":"Pastikan tidak bau dan tidak licin"},{"tp":"cl","ar":"dpr","g":"Dapur: cek dan pindahkan","x":"Alat bar di dapur kembali ke bar","h":"Gelas mocktail, pourer, botol syrup, sendok bar, saucer, strainer"},{"tp":"cl","ar":"dpr","g":"Dapur: cek dan pindahkan","x":"Barang tak terpakai ke gudang","h":"Galon kosong, kardus susu, botol kosong"},{"tp":"cl","ar":"dpr","g":"Dapur: cek dan pindahkan","x":"Sampah dan alat kebersihan ke depan","h":"Pel biru, kotak cuci pel, tempat sampah"},{"tp":"cl","ar":"dpr","g":"Dapur: cek dan pindahkan","x":"Cek ulang wastafel dapur","h":""},{"tp":"cl","ar":"dpr","g":"Dapur: cek dan pindahkan","x":"Matikan listrik dapur","h":"Dispenser, microwave, kipas pembuangan, lampu dapur, lampu taman"},{"tp":"cl","ar":"dpr","g":"Dapur: cek dan pindahkan","x":"Lapor stok menipis dan kerusakan ke grup","h":""},{"tp":"cl","ar":"gst","g":"Guest area","x":"Clean up semua meja dan piring kosong","h":""},{"tp":"cl","ar":"gst","g":"Guest area","x":"Cek bawah meja dan kursi bebas sampah","h":""},{"tp":"cl","ar":"gst","g":"Guest area","x":"Buang sampah dapur, bar, dan depan bar","h":""},{"tp":"cl","ar":"gst","g":"Guest area","x":"Cuci tempat sampah operasional dan pel","h":""},{"tp":"cl","ar":"gst","g":"Guest area","x":"Susun kursi dan meja depan bar ke pojok dekat wastafel","h":""},{"tp":"cl","ar":"gst","g":"Guest area","x":"Cek kamar mandi dan refill yang kosong","h":"Tisu, sabun, kapur barus, air bak, tempat sampah"},{"tp":"cl","ar":"gst","g":"Guest area","x":"Siram kamar mandi, tutup bak, gayung di atas bak","h":""},{"tp":"cl","ar":"gst","g":"Guest area","x":"Ganti trash bag jika bau atau setengah penuh","h":""},{"tp":"cl","ar":"hd","g":"Final checking","x":"Cas tablet, HP musik, timbangan","h":"Layar dimatikan"},{"tp":"cl","ar":"hd","g":"Final checking","x":"Refill air mineral mesin espresso","h":"Jika kurang dari 3/4"},{"tp":"cl","ar":"hd","g":"Final checking","x":"Semua wastafel kering dan bersih","h":""},{"tp":"cl","ar":"hd","g":"Final checking","x":"Matikan speaker, lampu, listrik non-esensial","h":"Lampu kamar mandi, guest area, taman, joglo"},{"tp":"cl","ar":"hd","g":"Final checking","x":"Semua siap untuk besok, masalah sudah dilaporkan","h":""},{"tp":"cl","ar":"pri","g":"Final checking","x":"Absen pulang","h":""},{"tp":"ru","ar":"bar","g":"Setiap membuat minuman","x":"Meja bar dilap; noda bandel dilap pakai chemical","h":"Clean As You Go"},{"tp":"ru","ar":"bar","g":"Setiap membuat minuman","x":"Bersihkan steam wand, bilas milk jug","h":"Lap oranye setengah basah"},{"tp":"ru","ar":"bar","g":"Setiap membuat minuman","x":"Semua alat dan bahan kembali ke spot masing-masing","h":""},{"tp":"ru","ar":"bar","g":"Setiap membuat minuman","x":"Gramasi pakai timbangan, test rasa dengan cup tester","h":"Target di bawah 5 menit per minuman"},{"tp":"ru","ar":"bar","g":"Setiap membuat minuman","x":"Timbangan clear dan bersih","h":""},{"tp":"ru","ar":"bar","g":"Setiap membuat minuman","x":"Area espresso bersih: bubuk kopi dan noda espresso dilap","h":""},{"tp":"ru","ar":"bar","g":"Setiap membuat minuman","x":"Bahan berubah bau, warna, atau rasa: lapor head bar","h":""},{"tp":"ru","ar":"hd","g":"Kasir dan layanan","x":"Pesanan diulang, pembayaran clear sebelum lanjut","h":""},{"tp":"ru","ar":"hd","g":"Kasir dan layanan","x":"Kembalian dicocokkan dengan nota","h":""},{"tp":"ru","ar":"hd","g":"Kasir dan layanan","x":"Checker order lengkap dan diteruskan ke bar/dapur","h":""},{"tp":"ru","ar":"hd","g":"Kasir dan layanan","x":"Atur tempo order saat rush hour","h":"Urutan FIFO sesuai checker"},{"tp":"ru","ar":"hd","g":"Kasir dan layanan","x":"Kas kembalian tetap di atas Rp300.000","h":""},{"tp":"ru","ar":"gst","g":"Guest area dan serve","x":"Ambil gelas dan piring kosong dengan izin","h":""},{"tp":"ru","ar":"gst","g":"Guest area dan serve","x":"Scan area, meja berantakan segera dibersihkan","h":""},{"tp":"ru","ar":"gst","g":"Guest area dan serve","x":"Tisu lipat ikut diantar bersama snack","h":""},{"tp":"ru","ar":"gst","g":"Guest area dan serve","x":"Kamar mandi dan layout meja dicek berkala","h":""},{"tp":"ru","ar":"bar","g":"Bar dan kebersihan","x":"Rak bawah bar dicek dan dibersihkan minimal 1x","h":""},{"tp":"ru","ar":"bar","g":"Bar dan kebersihan","x":"Alat dan bahan kembali ke station asal","h":""},{"tp":"ru","ar":"bar","g":"Bar dan kebersihan","x":"Porong 1 dan 2 dikosongkan dan dicuci","h":"Cegah genangan berbau"},{"tp":"ru","ar":"bar","g":"Bar dan kebersihan","x":"Cucian tidak menumpuk","h":"Pilah wadah besar dulu, bantu rekan mengeringkan"},{"tp":"ru","ar":"bar","g":"Bar dan kebersihan","x":"Daun kering atau menguning dipotong","h":"Gunakan pisau gagang oranye atau stick knife"},{"tp":"ru","ar":"hd","g":"Setelah rush hour","x":"Reset area","h":"Kursi meja outdoor, barmat, blender jar"},{"tp":"ru","ar":"hd","g":"Setelah rush hour","x":"Restock mandiri","h":"Sedotan, cup, gula cair, tisu origami, paper filter"},{"tp":"ru","ar":"hd","g":"Setelah rush hour","x":"General cleaning terjadwal","h":"4 staf shift pagi, 2 staf jam 14.00"},{"tp":"cl","ar":"km","g":"Kamar mandi: tutup","x":"Mengganti tempat sampah jika penuh","h":""},{"tp":"cl","ar":"km","g":"Kamar mandi: tutup","x":"Menyiram dan membersihkan semua area kamar mandi","h":""},{"tp":"cl","ar":"km","g":"Kamar mandi: tutup","x":"Membersihkan sawang kamar mandi","h":""},{"tp":"cl","ar":"km","g":"Kamar mandi: tutup","x":"Menjemur keset kamar mandi","h":""},{"tp":"cl","ar":"km","g":"Kamar mandi: tutup","x":"Refil bak mandi","h":""},{"tp":"cl","ar":"km","g":"Kamar mandi: tutup","x":"Refil tissue","h":""},{"tp":"cl","ar":"km","g":"Kamar mandi: tutup","x":"Refil sabun cuci tangan","h":""},{"tp":"cl","ar":"km","g":"Kamar mandi: tutup","x":"Refil pengharum ruangan","h":""},{"tp":"cl","ar":"km","g":"Kamar mandi: tutup","x":"Refil kapur barus","h":""},{"tp":"cl","ar":"km","g":"Kamar mandi: tutup","x":"Mematikan lampu dan menutup pintu kamar mandi","h":""},{"tp":"cp","ar":"hd","g":"Laporan shift pagi","x":"Laporan operasional pagi sudah dikirim ke grup WA","h":"Foto dan format yang disediakan. Batas 15.00"},{"tp":"op","ar":"hd","g":"Cek akhir Opening","x":"Serah terima shift sebelumnya sudah dibaca","h":""},{"tp":"op","ar":"hd","g":"Cek akhir Opening","x":"Semua area Opening sudah dikirim dan diperiksa","h":""},{"tp":"op","ar":"hd","g":"Cek akhir Opening","x":"Kasir sudah dibuka dan kas pas","h":""},{"tp":"op","ar":"hd","g":"Cek akhir Opening","x":"Papan area dicek: tidak ada area yang tertinggal","h":""},{"tp":"cp","ar":"hd","g":"Laporan shift pagi","x":"Closing pagi semua area sudah diperiksa","h":""},{"tp":"cp","ar":"hd","g":"Laporan shift pagi","x":"Tutup kasir pagi sudah diperiksa","h":""},{"tp":"sw","ar":"hd","g":"Switch sore","x":"Serah terima dari pagi sudah dibaca","h":""},{"tp":"sw","ar":"hd","g":"Switch sore","x":"Papan area sore dicek: semua area punya penanggung jawab","h":""},{"tp":"sw","ar":"hd","g":"Switch sore","x":"Buka kasir sore sudah diperiksa","h":""},{"tp":"bk","ar":"ksr","g":"Cek buka kasir","x":"Kas di laci dihitung dan pas sesuai modal","h":"Isi jumlah kas di kolom atas. Kalau tidak pas, tulis alasannya di catatan."},{"tp":"bk","ar":"ksr","g":"Cek buka kasir","x":"Pecahan kembalian cukup (atau sudah ditukar)","h":""},{"tp":"bk","ar":"ksr","g":"Cek buka kasir","x":"EDC sudah logon","h":""},{"tp":"bk","ar":"ksr","g":"Cek buka kasir","x":"Kasir (POS) sudah dibuka","h":""},{"tp":"bk","ar":"ksr","g":"Cek buka kasir","x":"Baterai kasir, EDC, dan HP aman (sudah dicas bila perlu)","h":""},{"tp":"tk","ar":"ksr","g":"Tutup kasir","x":"Kas fisik di laci dihitung dan modal dipisahkan","h":""},{"tp":"tk","ar":"ksr","g":"Tutup kasir","x":"Pecahan untuk shift berikutnya aman (atau perlu tukar sudah dicatat)","h":""},{"tp":"tk","ar":"ksr","g":"Tutup kasir","x":"Pembelian selama operasional sudah dicatat (es batu, dll, dengan bukti bila ada)","h":""},{"tp":"tk","ar":"ksr","g":"Tutup kasir","x":"Kalau ada selisih atau kas kurang, alasannya sudah ditulis di catatan","h":""},{"tp":"tk","ar":"ksr","g":"Tutup kasir","x":"EDC sudah settlement","h":""},{"tp":"tk","ar":"ksr","g":"Laporan","x":"Laporan tutup kasir dan foto sudah dikirim ke grup WA","h":"Pakai tombol Salin teks laporan, lalu kirim bersama foto."},{"tp":"tk","ar":"ksr","g":"Laporan supplier","x":"Stok pastry (Buttersome) sudah dilaporkan","h":""},{"tp":"tk","ar":"ksr","g":"Laporan supplier","x":"Stok tiramisu (Manhattan Sweet) sudah dilaporkan","h":""}\];  
  var DEF\_STAFF=\[{"n":"Admin","lv":"head","ad":1},{"n":"Bachtiar","lv":"head"},{"n":"Rangga","lv":"head"},{"n":"Alif","lv":"head"},{"n":"Satria","lv":"senior"},{"n":"Haki","lv":"senior","hd":1},{"n":"Dylan","lv":"junior"},{"n":"Marco","lv":"junior"}\];  
  var CFG=(window.STD\_CFG&\&typeof window.STD\_CFG==='object')?window.STD\_CFG:{};  
  var NS=(typeof CFG.ns==='string'&&/^\[A-Za-z0-9\_-\]{1,120}\$/.test(CFG.ns))?CFG.ns:'';  
  var APP\_NAME=(typeof CFG.name==='string'&\&CFG.name.trim())?CFG.name.trim().slice(0,60):'';  
  var QAREA=(typeof CFG.area==='string'&&(own(AR,CFG.area)\|\|CFG.area==='kal'\|\|CFG.area==='kop'))?CFG.area:'';  
  var BASEURL=(typeof CFG.url==='string'&&/^https:\\/\\//.test(CFG.url))?CFG.url:'';  
  var KEY='kp2-data'+(NS?'-'+NS:''),REV\_KEY='kp2-rev'+(NS?'-'+NS:''),ME\_KEY='kp2-me'+(NS?'-'+NS:''),THEME\_KEY='kp2-tema';

  /\* \---------- model & pembersihan \---------- \*/  
  var lastU=0;  
  function now(){var n=Date.now();if(n\<=lastU)n=lastU+1;lastU=n;return n}  
  /\* jam perangkat bisa tertinggal dari perangkat lain. Setelah sinkron, tulisan baru harus tetap terbaca lebih baru dari yang sudah dilihat. \*/  
  function bumpClock(st){  
    var lim=Date.now()+36\*3600\*1000,mx=lastU;  
    function sc(m){Object.keys(m\|\|{}).forEach(function(k){var v=m\[k\];if(v&\&typeof v.u==='number'&\&v.u\<=lim&\&v.u\>mx)mx=v.u;});}  
    \['staff','tasks','rv','kn','sm'\].forEach(function(k){sc(st\[k\]);});  
    if(st.cfg&\&st.cfg.u\<=lim&\&st.cfg.u\>mx)mx=st.cfg.u;  
    Object.keys(st.days\|\|{}).forEach(function(d){var day=st.days\[d\];DAYMAPS.forEach(function(k){sc(day\[k\]);});if(day.pl&\&day.pl.u\<=lim&\&day.pl.u\>mx)mx=day.pl.u;});  
    lastU=mx;  
  }  
  function str(v,max){return typeof v==='string'?v.slice(0,max):(typeof v==='number'?String(v).slice(0,max):'')}  
  function num(v){v=Number(v);return isFinite(v)?v:0}  
  function validId(id){return typeof id==='string'&&/^\[A-Za-z0-9\_\|-\]{1,60}\$/.test(id)}  
  function eachKey(o,fn){if(o&\&typeof o==='object'&&\!Array.isArray(o))Object.keys(o).forEach(function(k){fn(k,o\[k\]);});}  
  function cp(o){var r={};for(var k in o)if(own(o,k))r\[k\]=o\[k\];return r}  
  function hm(v){return (typeof v==='string'&&/^(\[01\]\\d\|2\[0-3\]):\[0-5\]\\d\$/.test(v))?v:''}  
  var DAYMAPS=\['att','ses','en','rd','ho','kc','rf','rc','pp','rn','kb'\];  
  function emptyState(){return {schema:2,seeded:false,mig:0,wipeU:0,cfg:null,staff:{},tasks:{},days:{},rv:{},kn:{},sm:{}}}  
  function emptyDay(){var d={pl:null};DAYMAPS.forEach(function(k){d\[k\]={};});return d;}  
  function slug(n){return String(n).toLowerCase().replace(/\[^a-z0-9\]+/g,'-').replace(/^-+\|-+\$/g,'').slice(0,40)\|\|'x'}  
  function money(v){  
    if(v===''\|\|v==null\|\|(typeof v==='string'&&\!v.trim()))return '';  
    v=Number(v);return isFinite(v)?Math.max(0,Math.min(1e9,Math.round(v))):'';  
  }  
  /\* field yang belum dikenal Html ini diteruskan apa adanya (dibatasi nama, jumlah, dan ukuran), supaya perangkat dengan Html lama tidak menghapus field baru milik perangkat yang lebih baru \*/  
  var XKEEP=/^\[a-z\]\[a-z0-9\]{0,7}\$/;  
  function keepX(o,r,known){  
    if(\!o\|\|typeof o\!=='object'\|\|\!r)return r;  
    var n=0;  
    Object.keys(o).forEach(function(k){  
      if(n\>=12\|\|known.indexOf(k)\>=0\|\|own(r,k)\|\|\!XKEEP.test(k))return;  
      var v=o\[k\],t=typeof v;  
      if(t==='string'){r\[k\]=v.slice(0,300);n++;}  
      else if(t==='number'&\&isFinite(v)){r\[k\]=v;n++;}  
      else if(v&\&t==='object'){var js;try{js=JSON.stringify(v);}catch(e){return;}if(js&\&js.length\<=1500){r\[k\]=JSON.parse(js);n++;}}  
    });  
    return r;  
  }  
  var STAFF\_K=\['id','n','lv','ad','hd','pin','pk','pc','off','o','u','lm'\];  
  var KB\_K=\['m','x','st','b','uid','ak','a','rd','p','fr','ts','nt','cf','rc','rh','why','pr','sk','skb','u'\];  
  var KN\_K={b\_:\['vf','off','u','nt','cs','al','sv','ct','gr','n','o','md','pr','vr','g','as','sw','by','cl','fr','h','i','fm','pc','rd'\],  
    r\_:\['k','a','t','es','gr','tt','nt','pr','b','u'\],  
    e\_:\['n','o','jn','on','gr','nt','cs','sv','cb','od','u','bn','rd'\],  
    y\_:\['bn','t','k','d','b','a','pv','x','u'\]};  
  var PCK=\['bp','fs','og','wm','tv','dr'\];  
  /\* kartu proses beans: bp proses dasar, fs gaya fermentasi, og oksigen, wm air/medium, tv waktu dan suhu (teks), dr pengeringan (teks); nilai "?" \= belum diketahui, kosong \= belum diisi; si sumber info, sd tanggal info \*/  
  function cleanPc(o){  
    if(\!o\|\|typeof o\!=='object')return null;  
    var r={};PCK.forEach(function(k){r\[k\]=str(o\[k\],k==='tv'\|\|k==='dr'?60:12).trim();});  
    r.si=str(o.si,60).trim();r.sd=validDate(o.sd)?o.sd:'';  
    return r;  
  }  
  function cleanStaff0(o,id){  
    if(\!o\|\|typeof o\!=='object')return null;var n=str(o.n,40).trim();if(\!n)return null;  
    return {id:id,n:n,lv:own(LEVEL,o.lv)?o.lv:'junior',ad:o.ad?1:0,hd:o.hd?1:0,pin:str(o.pin,80),pk:o.pk==='n'?'n':'',pc:o.pc?1:0,off:o.off?1:0,o:num(o.o),u:num(o.u)};  
  }  
  function cleanStaff(o,id){var r=cleanStaff0(o,id);if(\!r)return r;if(o.lm)r.lm=1;return keepX(o,r,STAFF\_K);}  
  function cleanTask(o,id){  
    if(\!o\|\|typeof o\!=='object'\|\|\!own(TH,o.tp)\|\|\!own(AR,o.ar))return null;  
    var x=str(o.x,160);if(\!x.trim())return null;  
    return {id:id,tp:o.tp,ar:o.ar,g:str(o.g,80)\|\|'Tugas',x:x,h:str(o.h,240),o:num(o.o),from:validDate(o.from)?o.from:'',to:validDate(o.to)?o.to:'',u:num(o.u)};  
  }  
  function cleanAtt(o){  
    if(\!o\|\|typeof o\!=='object'\|\|\!own(SH,o.sh)\|\|\!validId(o.uid))return null;  
    var pa=\[\];String(o.pa\|\|'').split(',').forEach(function(x){if(own(AR,x)&\&x\!=='pri'&\&pa.indexOf(x)\<0&\&pa.length\<8)pa.push(x);});  
    return {uid:o.uid,sh:o.sh,ps:own(POS,o.ps)?o.ps:'br',a:hm(o.a),b:hm(o.b),pa:pa.join(','),jk:own(JKM,o.jk)?o.jk:o.sh,  
      rq:(o.rq==='p'\|\|o.rq==='ok'\|\|o.rq==='no')?o.rq:'',ap:str(o.ap,60),sf:o.sf?1:0,lp:o.lp?1:0,au:o.au?1:0,rs:hm(o.rs),re:hm(o.re),ov:o.ov?1:0,nt:str(o.nt,80),x:o.x?1:0,u:num(o.u)};  
  }  
  function cleanSes(o){  
    if(\!o\|\|typeof o\!=='object')return null;  
    var ap=null;  
    if(o.ap&\&typeof o.ap==='object'&&(o.ap.res==='ok'\|\|o.ap.res==='ret'))ap={res:o.ap.res,by:str(o.ap.by,60),at:hm(o.ap.at),note:str(o.ap.note,300),self:o.ap.self?1:0,cf:str(o.ap.cf,60)};  
    var hp=\[\];if(Array.isArray(o.hp))o.hp.forEach(function(x){if(validId(x)&\&hp.indexOf(x)\<0&\&hp.length\<8)hp.push(x);});  
    return {own:str(o.own,60),hp:hp,a:hm(o.a),sb:hm(o.sb),lt:o.lt?1:0,ea:o.ea?1:0,rc:Math.max(0,Math.min(99,Math.round(num(o.rc)))),ap:ap,u:num(o.u)};  
  }  
  function cleanEn(o){  
    if(\!o\|\|typeof o\!=='object')return null;  
    var s=(o.s==='o'\|\|o.s==='n')?o.s:'',u=num(o.u);if(\!s&&\!u)return null;  
    return {s:s,w:str(o.w,160),b:str(o.b,60),a:hm(o.a),u:u};  
  }  
  function cleanHo(o){  
    if(\!o\|\|typeof o\!=='object')return null;  
    return {hd:str(o.hd,600),st:str(o.st,400),al:str(o.al,400),ps:str(o.ps,400),pn:str(o.pn,400),gr:str(o.gr,400),mc:str(o.mc,400),bn:str(o.bn,400),qi:str(o.qi,400),pa:str(o.pa,400),ha:hm(o.ha),by:str(o.by,60),sd:hm(o.sd),sb:str(o.sb,60),sx:Math.max(0,Math.min(99,Math.round(num(o.sx)))),u:num(o.u)};  
  }  
  /\* kasir: satu catatan per shift dan tahap (bk \= buka, tk \= tutup) \*/  
  function cleanKc(o){  
    if(\!o\|\|typeof o\!=='object')return null;  
    var c={u:num(o.u)};  
    \['md','kh','tn','ed','qr','cp','tg','fz'\].forEach(function(k){c\[k\]=money(o\[k\]);});  
    c.bl=\[\];if(Array.isArray(o.bl))o.bl.forEach(function(x){if(c.bl.length\>=8\|\|\!x\|\|typeof x\!=='object')return;var n=str(x.n,40).trim(),v=money(x.v);if(n\|\|v)c.bl.push({n:n,v:v===''?0:v});});  
    c.pk=(o.pk==='ok'\|\|o.pk==='tukar')?o.pk:'';c.bt=(o.bt==='ok'\|\|o.bt==='cas')?o.bt:'';  
    c.nt=str(o.nt,300);  
    c.rb=validId(o.rb)?o.rb:'';c.rd=validDate(o.rd)?o.rd:'';c.ra=hm(o.ra);c.rn=str(o.rn,120);  
    c.rs=(typeof o.rs==='number'&\&isFinite(o.rs))?Math.round(o.rs):'';  
    c.sp={};eachKey(o.sp,function(k,v){if(\!validId(k)\|\|Object.keys(c.sp).length\>=6\|\|\!v\|\|typeof v\!=='object')return;  
      var e={s:str(v.s,40),r:v.r?1:0,n:'',bt:str(v.bt,40),j:{},rj:{},tj:{}};  
      if(v.n\!==''&\&v.n\!==undefined&\&v.n\!==null&\&isFinite(Number(v.n)))e.n=Math.max(0,Math.min(9999,Math.round(Number(v.n))));  
      \['j','rj','tj'\].forEach(function(f){var m=0;eachKey(v\[f\],function(jk,jv){if(\!validId(jk)\|\|m\>=12\|\|jv===''\|\|jv==null\|\|\!isFinite(Number(jv)))return;e\[f\]\[jk\]=Math.max(0,Math.min(999,Math.round(Number(jv))));m++;});});  
      c.sp\[k\]=e;});  
    return c;  
  }  
  function cleanRf(o){if(\!o\|\|typeof o\!=='object')return null;return {s:o.s?1:0,n:str(o.n,40),b:str(o.b,60),a:hm(o.a),u:num(o.u)};}  
  function cleanRc(o){if(\!o\|\|typeof o\!=='object')return null;return {s:o.s?1:0,b:str(o.b,60),a:hm(o.a),u:num(o.u)};}  
  function cleanHj(m){var r={},n=0;eachKey(m,function(k,v){if(\!validId(k)\|\|n\>=24\|\|v===''\|\|v==null\|\|\!isFinite(Number(v)))return;r\[k\]=Math.max(0,Math.min(1e7,Math.round(Number(v))));n++;});return r;}  
  function cleanPp(o){  
    if(\!o\|\|typeof o\!=='object')return null;  
    return {it:validId(o.it)?o.it:'',n:str(o.n,40),q:str(o.q,30),tg:validDate(o.tg)?o.tg:'',ex:validDate(o.ex)?o.ex:'',bt:str(o.bt,30),nt:str(o.nt,200),b:str(o.b,60),a:hm(o.a),x:o.x?1:0,u:num(o.u)};  
  }  
  function cleanRn(o){  
    if(\!o\|\|typeof o\!=='object')return null;  
    var is=\[\];if(Array.isArray(o.is))o.is.forEach(function(x){var t=str(x,40).trim();if(t&\&is.indexOf(t)\<0&\&is.length\<10)is.push(t);});  
    return {r:o.r==='tm'?'tm':'ok',is:is,nt:str(o.nt,200),sl:hm(o.sl),b:str(o.b,60),a:hm(o.a),lt:o.lt?1:0,fx:o.fx?1:0,fb:str(o.fb,60),fa:hm(o.fa),u:num(o.u)};  
  }  
  /\* kalibrasi: satu catatan per shift dan line up (key: shift\|id). p \= parameter yang dites, fr \= resep final, ts \= rasa (k kurang, p pas, b berlebih) \*/  
  var TSK=\['ar','ac','sw','bt','bd','cl','ba','af'\];  
  function cleanFx(x){x=(x&\&typeof x==='object')?x:{};return {gs:str(x.gs,12),ds:str(x.ds,10),yl:str(x.yl,10),tm:str(x.tm,10),pi:(x.pi===1\|\|x.pi==='1')?1:((x.pi===0\|\|x.pi==='0')?0:''),pt:str(x.pt,8),wt:str(x.wt,10),tp:str(x.tp,8),fp:str(x.fp,200),es:str(x.es,10)};}  
  /\* tahap tuang filter: t \= nama tahap, a \= air per tuang (ml), w \= waktu mulai, v \= valve O/C, g \= agitasi \*/  
  function cleanPours(a){var pr=\[\];if(Array.isArray(a))a.forEach(function(x){if(\!x\|\|typeof x\!=='object'\|\|pr.length\>=10)return;var n=str(x.t,24).trim();if(\!n)return;pr.push({t:n,a:str(x.a,8),w:str(x.w,8),v:(x.v==='O'\|\|x.v==='C')?x.v:'',g:str(x.g,30)});});return pr;}  
  function cleanKb0(o){  
    if(\!o\|\|typeof o\!=='object')return null;  
    var ts={};eachKey(o.ts,function(k,v){if(TSK.indexOf(k)\>=0&&(v==='k'\|\|v==='p'\|\|v==='b'))ts\[k\]=v;});  
    /\* konfirmasi staf lain (cf), jumlah kalibrasi ulang (rc) dan riwayat alasannya (rh) \*/  
    var cf={},ncf=0;eachKey(o.cf,function(k,v){if(\!validId(k)\|\|ncf\>=8\|\|\!v\|\|typeof v\!=='object')return;cf\[k\]={v:v.v==='cat'?'cat':'ok',nt:str(v.nt,200),a:hm(v.a),u:num(v.u)};ncf++;});  
    var rh=\[\];if(Array.isArray(o.rh))o.rh.forEach(function(x){if(\!x\|\|typeof x\!=='object'\|\|rh.length\>=6)return;rh.push({b:str(x.b,60),a:hm(x.a),st:(x.st==='p'\|\|x.st==='m'\|\|x.st==='r')?x.st:'',why:str(x.why,40),nt:str(x.nt,200)});});  
    return {m:(o.m==='pakai'\|\|o.m==='adj')?o.m:'new',x:o.x?1:0,st:(o.st==='p'\|\|o.st==='m'\|\|o.st==='r')?o.st:'',b:str(o.b,60),uid:validId(o.uid)?o.uid:'',ak:validId(o.ak)?o.ak:'',a:hm(o.a),rd:validDate(o.rd)?o.rd:'',p:cleanFx(o.p),fr:cleanFx(o.fr),ts:ts,nt:str(o.nt,300),cf:cf,rc:Math.max(0,Math.min(9,Math.round(num(o.rc)))),rh:rh,why:str(o.why,40),pr:cleanPours(o.pr),sk:o.sk?1:0,skb:str(o.skb,60),u:num(o.u)};  
  }  
  function cleanKb(o){var r=cleanKb0(o);return r?keepX(o,r,KB\_K):r;}  
  /\* knowledge kopi: b\_ \= beans filter (ubahan atas isi awal atau beans tambahan), r\_ \= resep filter hot/ice, e\_ \= line up espresso \*/  
  function lv5(v){if(v===''\|\|v==null)return '';v=Math.round(num(v));return Math.max(0,Math.min(5,v));}  
  function lv2(v){if(v===''\|\|v==null)return '';v=Math.round(num(v));return Math.max(0,Math.min(2,v));}  
  var FAMK=\['fl','ml','bj','mp','bg'\];  
  /\* rincian per jenis (slug \-\> jumlah), dipakai restok pastry \*/  
  function cleanJ(m){var r={},n=0;eachKey(m,function(k,v){if(\!validId(k)\|\|n\>=12\|\|v===''\|\|v==null\|\|\!isFinite(Number(v)))return;r\[k\]=Math.max(0,Math.min(999,Math.round(Number(v))));n++;});return r;}  
  function cleanKn0(o,id){  
    if(\!o\|\|typeof o\!=='object'\|\|\!validId(id))return null;  
    var t=id.slice(0,2);  
    if(t==='b\_'){  
      var r={vf:o.vf?1:0,off:o.off?1:0,u:num(o.u)};  
      \['nt','cs','al','sv','ct','gr','n','o','md','pr','vr','g'\].forEach(function(k){if(typeof o\[k\]==='string')r\[k\]=str(o\[k\],k==='ct'?600:(k==='cs'\|\|k==='al')?200:k==='nt'\|\|k==='sv'?300:60);});  
      \['as','sw','by','cl','fr'\].forEach(function(k){if(o\[k\]\!==undefined)r\[k\]=lv5(o\[k\]);});  
      \['h','i'\].forEach(function(k){if(o\[k\]\!==undefined)r\[k\]=lv2(o\[k\]);});  
      if(typeof o.fm==='string'&\&FAMK.indexOf(o.fm)\>=0)r.fm=o.fm;  
      if(o.rd\!==undefined)r.rd=validDate(o.rd)?o.rd:'';  
      if(o.pc&\&typeof o.pc==='object'){var pcc=cleanPc(o.pc);if(pcc)r.pc=pcc;}  
      if(\!KB\_IDS\[id.slice(2)\]&&\!(typeof r.n==='string'&\&r.n.trim()))return null;  
      return r;  
    }  
    if(t==='r\_'){  
      var pr=\[\];if(Array.isArray(o.pr))o.pr.forEach(function(x){if(\!x\|\|typeof x\!=='object'\|\|pr.length\>=10)return;var n=str(x.t,24).trim();if(\!n)return;pr.push({t:n,a:str(x.a,8),w:str(x.w,8),v:(x.v==='O'\|\|x.v==='C')?x.v:'',g:str(x.g,30)});});  
      return {k:str(o.k,10),a:str(o.a,10),t:str(o.t,8),es:str(o.es,10),gr:str(o.gr,12),tt:str(o.tt,10),nt:str(o.nt,400),pr:pr,b:str(o.b,60),u:num(o.u)};  
    }  
    if(t==='s\_'){  
      var sst=\[\];if(Array.isArray(o.st))o.st.forEach(function(x){if(\!x\|\|typeof x\!=='object'\|\|sst.length\>=120)return;var tx=str(x.x,160).trim();if(\!tx)return;sst.push({x:tx,h:str(x.h,200).trim(),g:str(x.g,50).trim()});});  
      var sti=str(o.t,70).trim();if(\!o.rs&&\!sti)return null;  
      return {t:sti,bg:own(SOPBGI,o.bg)?o.bg:'ot',tj:str(o.tj,300),ik:str(o.ik,400),st:sst,off:o.off?1:0,rs:o.rs?1:0,od:num(o.od),u:num(o.u)};  
    }  
    /\* x\_: stok bahan prepare per hari dan tahap (cp \= closing pagi, cl \= closing malam) \*/  
    if(t==='x\_'){  
      if(\!validDate(o.d))return null;  
      var xv={},xn=0;eachKey(o.v,function(k,v){if(\!validId(k)\|\|xn\>=60\|\|v===''\|\|v==null)return;var q=Math.round(num(v));if(q\>=0&\&q\<=99){xv\[k\]=q;xn++;}});  
      return {d:o.d,st:o.st==='cl'?'cl':'cp',v:xv,b:str(o.b,60),a:hm(o.a),nt:str(o.nt,300),u:num(o.u)};  
    }  
    /\* l\_: laporan (ps restok pastry, tr tiramisu, bl belanja, rs barang rusak, kd kendala, dp isi dompet) \*/  
    if(t==='l\_'){  
      if(\!validDate(o.d)\|\|LAPT.indexOf(o.t)\<0)return null;  
      var rl={t:o.t,d:o.d,sh:o.sh==='sr'?'sr':'pg',b:str(o.b,60),a:hm(o.a),i:str(o.i,60).trim(),q:Math.max(0,Math.min(9999,Math.round(num(o.q)))),m:Math.max(0,Math.min(99999999,Math.round(num(o.m)))),ar:own(AR,o.ar)?o.ar:'',n:str(o.n,300).trim(),st:o.st==='sel'?'sel':'',sb:str(o.sb,60),sa:hm(o.sa),sn:str(o.sn,200).trim(),x:o.x?1:0,bt:str(o.bt,40).trim(),j:cleanJ(o.j),u:num(o.u)};  
      if(o.t==='ws'){rl.k=WSK.indexOf(o.k)\>=0?o.k:'wm';rl.bi=str(o.bi,60);rl.g=Math.max(0,Math.min(999,Math.round(num(o.g)\*10)/10));rl.rs=WSW.indexOf(o.rs)\>=0?o.rs:'';}  
      return rl;  
    }  
    /\* c\_: pelanggan loyal (n nama, p HP, bd MM-DD, fv favorit, pf preferensi, al alergi, sr sumber, cs persetujuan) \*/  
    if(t==='c\_'){  
      var cn=str(o.n,60).trim();if(\!cn)return null;  
      var cp0=str(o.p,30).replace(/\[^0-9+\]/g,'');if(cp0.indexOf('+62')===0)cp0='0'+cp0.slice(3);else if(cp0.indexOf('62')===0)cp0='0'+cp0.slice(2);cp0=cp0.replace(/\\+/g,'');  
      var bdm=/^(\\d\\d)-(\\d\\d)\$/.exec(typeof o.bd==='string'?o.bd:''),cbd='';  
      if(bdm&&+bdm\[1\]\>=1&&+bdm\[1\]\<=12&&+bdm\[2\]\>=1&&+bdm\[2\]\<=31)cbd=o.bd;  
      return {n:cn,p:cp0.slice(0,15),bd:cbd,fv:str(o.fv,80).trim(),pf:str(o.pf,80).trim(),al:str(o.al,100).trim(),sr:\['dt','ig','tm','ln'\].indexOf(o.sr)\>=0?o.sr:'',cs:o.cs?1:0,nt:str(o.nt,300).trim(),d:validDate(o.d)?o.d:'',b:str(o.b,60),a:hm(o.a),x:o.x?1:0,u:num(o.u)};  
    }  
    /\* v\_: event, meeting, reservasi, task, pengumuman. w\_: tanda sudah baca satu orang untuk satu v\_ \*/  
    if(t==='v\_'){  
      if(\!validDate(o.d))return null;  
      var vk=\['ev','mt','rs','tk','an'\].indexOf(o.k)\>=0?o.k:'ev',vn=str(o.n,80).trim();  
      if(\!vn&\&vk\!=='rs')return null;  
      return {k:vk,n:vn,d:o.d,t1:hm(o.t1),t2:hm(o.t2),fr:o.fr==='pg'\|\|o.fr==='sr'?o.fr:'all',pr:o.pr?1:0,nt:str(o.nt,300).trim(),pn:str(o.pn,60).trim(),px:Math.max(0,Math.min(999,Math.round(num(o.px)))),ph:str(o.ph,20).replace(/\[^0-9+ \-\]/g,'').trim(),ar:str(o.ar,40).trim(),pic:str(o.pic,60),st:o.st==='sel'?'sel':'',sb:str(o.sb,60),sa:hm(o.sa),b:str(o.b,60),a:hm(o.a),x:o.x?1:0,u:num(o.u)};  
    }  
    if(t==='w\_'){  
      if(\!validId(o.e))return null;  
      return {e:o.e,w:str(o.w,60),a:hm(o.a),d:validDate(o.d)?o.d:'',u:num(o.u)};  
    }  
    /\* g\_: buku stok supplier (s id supplier, t in restok masuk \| rt return \| cn hitung sisa, j jumlah per jenis, src man\|tk\|lap) \*/  
    if(t==='g\_'){  
      if(\!validDate(o.d)\|\|\!validId(o.s))return null;  
      var gj={},gq=0,gn=0;  
      eachKey(o.j,function(k,v){if(\!validId(k)\|\|gn\>=24\|\|v===''\|\|v==null\|\|\!isFinite(Number(v)))return;var q=Math.max(0,Math.min(9999,Math.round(Number(v))));gj\[k\]=q;gq+=q;gn++;});  
      return {s:o.s,t:\['in','rt','cn'\].indexOf(o.t)\>=0?o.t:'in',d:o.d,a:hm(o.a),b:str(o.b,60),j:gj,q:gq,bt:str(o.bt,40),nt:str(o.nt,200).trim(),src:\['man','tk','lap'\].indexOf(o.src)\>=0?o.src:'man',x:o.x?1:0,u:num(o.u)};  
    }  
    /\* p\_: dokumen standar (ty pp resep prepare \| rm resep menu \| kp knowledge produk). q\_: riwayat perubahannya \*/  
    if(t==='p\_'){  
      var pn=str(o.n,60).trim();if(\!pn)return null;  
      var pig=\[\];if(Array.isArray(o.ing))o.ing.forEach(function(x){if(\!x\|\|typeof x\!=='object'\|\|pig.length\>=30)return;var xn=str(x.n,40).trim();if(\!xn)return;pig.push({n:xn,q:str(x.q,20).trim(),un:str(x.un,12).trim()});});  
      var pst=\[\];if(Array.isArray(o.st))o.st.forEach(function(x){var sx=str(x,300).trim();if(sx&\&pst.length\<30)pst.push(sx);});  
      return {ty:\['pp','rm','kp'\].indexOf(o.ty)\>=0?o.ty:'pp',n:pn,g:str(o.g,40).trim(),pid:validId(o.pid)?o.pid:'',ing:pig,st:pst,yd:str(o.yd,30).trim(),sh:Math.max(0,Math.min(365,Math.round(num(o.sh)))),nt:str(o.nt,600).trim(),ver:Math.max(1,Math.min(999,Math.round(num(o.ver))\|\|1)),d:validDate(o.d)?o.d:'',b:str(o.b,60),a:hm(o.a),x:o.x?1:0,u:num(o.u)};  
    }  
    if(t==='q\_'){  
      if(\!validId(o.r))return null;  
      return {r:o.r,d:validDate(o.d)?o.d:'',a:hm(o.a),b:str(o.b,60),w:str(o.w,200).trim(),c:str(o.c,700).trim(),v:Math.max(1,Math.min(999,Math.round(num(o.v))\|\|1)),u:num(o.u)};  
    }  
    if(t==='e\_'){  
      var n2=str(o.n,40).trim();if(\!n2)return null;  
      return {n:n2,o:str(o.o,80),jn:o.jn==='ss'?'ss':'rg',on:o.on===0\|\|o.on==='0'?0:1,gr:str(o.gr,12),nt:str(o.nt,300),cs:str(o.cs,200),sv:str(o.sv,300),cb:str(o.cb,600),od:num(o.od),bn:validId(o.bn)?o.bn:'',rd:validDate(o.rd)?o.rd:'',u:num(o.u)};  
    }  
    /\* m\_: item maintenance atau langganan (k mt/lg, pd pengulangan dalam bulan, c biaya biasa, nx jatuh tempo berikutnya) \*/  
    if(t==='m\_'){  
      var n3=str(o.n,50).trim();if(\!n3)return null;  
      var pd=Math.round(num(o.pd));if(MGPD.indexOf(pd)\<0)pd=0;  
      var ev3=Math.round(num(o.ev)),un3=o.un==='m'?'m':(o.un==='d'?'d':'');if(\!(ev3\>=1)\|\|\!un3){ev3=0;un3='';}if(un3==='m'&\&ev3\>24)ev3=24;if(un3==='d'&\&ev3\>365)ev3=365;  
      var wd3=(typeof o.wd==='number'&\&o.wd\>=0&\&o.wd\<=6)?Math.round(o.wd):'',wn3=Math.round(num(o.wn));if(wn3\<0\|\|wn3\>60)wn3=0;  
      return {k:o.k==='lg'?'lg':'mt',n:n3,pd:pd,ev:ev3,un:un3,an:ev3?(validDate(o.an)?o.an:''):'',wd:un3==='m'?wd3:'',wn:ev3?wn3:0,bg:ev3&\&validDate(o.bg)?o.bg:'',c:Math.max(0,Math.min(999999999,Math.round(num(o.c)))),nx:validDate(o.nx)?o.nx:'',v:str(o.v,50).trim(),nt:str(o.nt,300).trim(),x:o.x?1:0,u:num(o.u)};  
    }  
    /\* y\_: catatan Ngulik per beans (bn id beans tanpa b\_, k jenis: cp cicip, id ide, tm pertanyaan tamu, ln lain, pv disembunyikan di tampilan staf lain, bukan rahasia) \*/  
    if(t==='y\_'){  
      if(\!validId(o.bn))return null;  
      var yt=str(o.t,400).trim();if(\!yt&&\!o.x)return null;  
      return {bn:o.bn,t:yt,k:\['cp','id','tm','ln'\].indexOf(o.k)\>=0?o.k:'cp',d:validDate(o.d)?o.d:'',b:str(o.b,60),a:hm(o.a),pv:o.pv?1:0,x:o.x?1:0,u:num(o.u)};  
    }  
    /\* z\_bv: nomor build tertinggi yang pernah membuka data ini (b), dipakai hanya untuk pita versi lama \*/  
    if(t==='z\_'){  
      if(id\!=='z\_bv')return null;  
      var zb=Math.round(num(o.b));if(zb\<1\|\|zb\>9999)return null;  
      return {b:zb,u:num(o.u)};  
    }  
    /\* n\_: catatan service atau pembayaran per tanggal untuk satu item \*/  
    if(t==='n\_'){  
      if(\!validDate(o.d)\|\|\!validId(o.i))return null;  
      return {i:o.i,d:o.d,o:validDate(o.o)?o.o:'',c:Math.max(0,Math.min(999999999,Math.round(num(o.c)))),v:str(o.v,50).trim(),nt:str(o.nt,300).trim(),b:str(o.b,60),a:hm(o.a),x:o.x?1:0,u:num(o.u)};  
    }  
    return null;  
  }  
  function cleanKn(o,id){var r=cleanKn0(o,id);if(r&\&typeof id==='string'){var kk=KN\_K\[id.slice(0,2)\];if(kk)keepX(o,r,kk);}return r;}  
  var DAYCLEAN={att:cleanAtt,ses:cleanSes,en:cleanEn,ho:cleanHo,kc:cleanKc,rf:cleanRf,rc:cleanRc,pp:cleanPp,rn:cleanRn,kb:cleanKb};  
  function cleanPl(o){  
    if(\!o\|\|typeof o\!=='object')return null;  
    return {x:o.x?1:0,n:str(o.n,400),u:num(o.u)};  
  }  
  function cleanCfg(o){  
    if(\!o\|\|typeof o\!=='object')return null;  
    var c={mk:money(o.mk)\|\|500000,wk:o.wk?1:0,u:num(o.u)};  
    Object.keys(TDEF).forEach(function(k){c\[k\]=hm(o\[k\])\|\|TDEF\[k\];});  
    Object.keys(NDEF).forEach(function(k){var v=Math.round(num(o\[k\]));c\[k\]=(v\>=1&\&v\<=240)?v:NDEF\[k\];});  
    c.pu=(typeof o.pu==='string'&&/^https:\\/\\/\[^\\s\<\>"'\]{4,200}\$/.test(o.pu.trim()))?o.pu.trim():'';  
    c.sup=null;if(Array.isArray(o.sup)){c.sup=\[\];o.sup.forEach(function(x){if(\!x\|\|typeof x\!=='object'\|\|c.sup.length\>=6\|\|\!validId(x.id))return;var n=str(x.n,30).trim();if(\!n)return;var jn=\[\];if(Array.isArray(x.jn))x.jn.forEach(function(q){var t=str(q,30).trim();if(t&\&jn.indexOf(t)\<0&\&jn.length\<12)jn.push(t);});else if(x.id==='bs')jn=DEF\_JN.slice();  
        var mn0=(x.mn===undefined\|\|x.mn===null\|\|x.mn==='')?(x.id==='bs'?6:4):Math.max(0,Math.min(99,Math.round(num(x.mn))));  
        c.sup.push({id:x.id,n:n,k:str(x.k,20).trim(),iv:Math.max(1,Math.min(60,Math.round(num(x.iv))\|\|4)),mn:mn0,un:str(x.un,10).trim()\|\|(/tiramisu/i.test(x.k\|\|'')?'porsi':'pcs'),jn:jn,hg:Math.max(0,Math.min(1e7,Math.round(num(x.hg)))),hj:cleanHj(x.hj),iq:(x.iq===undefined?(x.id==='ms'?9:0):Math.max(0,Math.min(999,Math.round(num(x.iq)))))});});}  
    c.items=null;if(o.items&\&typeof o.items==='object'&&\!Array.isArray(o.items)){c.items={};eachKey(o.items,function(ar,l){if(\!own(AR,ar)\|\|\!Array.isArray(l))return;var out=\[\];l.forEach(function(x){var t=str(x,40).trim();if(t&\&out.indexOf(t)\<0&\&out.length\<20)out.push(t);});c.items\[ar\]=out;});}  
    c.prep=null;if(Array.isArray(o.prep)){c.prep=\[\];o.prep.forEach(function(x){if(\!x\|\|typeof x\!=='object'\|\|c.prep.length\>=40\|\|\!validId(x.id))return;var n=str(x.n,40).trim();if(\!n)return;c.prep.push({id:x.id,n:n,dy:typeof x.dy==='string'?x.dy.replace(/\[^0-6\]/g,'').slice(0,7):'',mn:Math.max(0,Math.min(99,Math.round(num(x.mn))\|\|0)),un:str(x.un,12).trim(),ex:x.ex?1:0,sk:str(x.sk,20).trim().toUpperCase().replace(/\[^A-Z0-9-\]/g,''),sh:Math.max(0,Math.min(365,Math.round(num(x.sh))))});});}  
    c.ron=null;if(o.ron&\&typeof o.ron==='object'&&\!Array.isArray(o.ron)){c.ron={};eachKey(o.ron,function(ar,r){if(\!own(AR,ar)\|\|\!r\|\|typeof r\!=='object')return;var t=\[\],is=\[\];(Array.isArray(r.t)?r.t:\[\]).forEach(function(x){x=hm(x);if(x&\&t.indexOf(x)\<0&\&t.length\<8)t.push(x);});t.sort();(Array.isArray(r.is)?r.is:\[\]).forEach(function(x){x=str(x,40).trim();if(x&\&is.indexOf(x)\<0&\&is.length\<12)is.push(x);});c.ron\[ar\]={t:t,hd:r.hd?1:0,mn:Math.max(0,Math.min(9,Math.round(num(r.mn)))),is:is};});}  
    return c;  
  }  
  function dropWiped(s){  
    var w=s.wipeU;if(\!(w\>0))return s;  
    if(s.cfg&&(s.cfg.u\|\|0)\<=w)s.cfg=null;  
    \['staff','tasks','rv','kn','sm'\].forEach(function(k){Object.keys(s\[k\]\|\|{}).forEach(function(id){if((s\[k\]\[id\].u\|\|0)\<=w)delete s\[k\]\[id\];});});  
    Object.keys(s.days).forEach(function(d){  
      var day=s.days\[d\];  
      DAYMAPS.forEach(function(k){Object.keys(day\[k\]).forEach(function(id){if((day\[k\]\[id\].u\|\|0)\<=w)delete day\[k\]\[id\];});});  
      if(day.pl&&(day.pl.u\|\|0)\<=w)day.pl=null;  
      var empty=\!day.pl;DAYMAPS.forEach(function(k){if(Object.keys(day\[k\]).length)empty=false;});  
      if(empty)delete s.days\[d\];  
    });  
    return s;  
  }  
  function cleanAll(raw){  
    var out=emptyState();  
    if(\!raw\|\|typeof raw\!=='object')return out;  
    out.seeded=raw.seeded===true;out.mig=Math.max(0,Math.min(99,Math.round(num(raw.mig))));out.wipeU=num(raw.wipeU);out.cfg=cleanCfg(raw.cfg);  
    eachKey(raw.staff,function(id,v){if(\!validId(id))return;var t=cleanStaff(v,id);if(t)out.staff\[id\]=t;});  
    eachKey(raw.tasks,function(id,v){if(\!validId(id))return;var t=cleanTask(v,id);if(t)out.tasks\[id\]=t;});  
    eachKey(raw.kn,function(id,v){var t=cleanKn(v,id);if(t)out.kn\[id\]=t;});  
    eachKey(raw.rv,function(d,v){if(\!validDate(d))return;if(v&\&typeof v==='object')out.rv\[d\]={pola:str(v.pola,600),ubah:str(v.ubah,400),u:num(v.u)};});  
    eachKey(raw.days,function(d,v){  
      if(\!validDate(d)\|\|\!v\|\|typeof v\!=='object')return;  
      out.days\[d\]=cleanDay(v);  
    });  
    eachKey(raw.sm,function(d,v){if(\!validDate(d))return;var t=cleanSm(v);if(t)out.sm\[d\]=t;});  
    return dropWiped(out);  
  }  
  function cleanDay(v){  
    var day=emptyDay();  
    Object.keys(DAYCLEAN).forEach(function(m){eachKey(v\[m\],function(k,e){if(\!validId(k))return;var c=DAYCLEAN\[m\](e);if(c)day\[m\]\[k\]=c;});});  
    eachKey(v.rd,function(k,e){if(\!validId(k))return;if(e&\&typeof e==='object')day.rd\[k\]={a:hm(e.a),u:num(e.u)};});  
    eachKey(v.ho,function(k,e){if(\!own(SH,k)){delete day.ho\[k\];}});  
    day.pl=cleanPl(v.pl);  
    return day;  
  }  
  /\* ringkasan harian untuk raport: tetap tersimpan setelah hari lama dipindah ke arsip Drive.  
     c \= \[tugas selesai, total tugas\], lt/ea/rt \= sesi telat, lebih awal, dikembalikan, h \= \[hadir, telat masuk\],  
     ks \= \[shift kasir tercatat, total selisih, shift ada selisih, total setoran\], kb \= kalibrasi, pp \= prepare,  
     pr \= per orang {id:\[hadir, telat, tugas dicentang\]} \*/  
  function ci(v,mx){v=Math.round(num(v));return Math.max(0,Math.min(mx\|\|99999,v));}  
  function cleanSm(o){  
    if(\!o\|\|typeof o\!=='object')return null;  
    var c=Array.isArray(o.c)?o.c:\[\],h=Array.isArray(o.h)?o.h:\[\],k=Array.isArray(o.ks)?o.ks:\[\];  
    var r={c:\[ci(c\[0\]),ci(c\[1\])\],lt:ci(o.lt,999),ea:ci(o.ea,999),rt:ci(o.rt,999),h:\[ci(h\[0\],99),ci(h\[1\],99)\],  
      ks:\[ci(k\[0\],9),Math.round(num(k\[1\])),ci(k\[2\],9),Math.round(num(k\[3\]))\],kb:ci(o.kb,999),pp:ci(o.pp,999),pr:{},u:num(o.u)};  
    var n=0;eachKey(o.pr,function(id,a){if(n\>=40\|\|\!validId(id)\|\|\!Array.isArray(a))return;n++;r.pr\[id\]=\[ci(a\[0\],9),ci(a\[1\],9),ci(a\[2\],9999)\];});  
    return r;  
  }

  /\* \---------- gabung dari beberapa perangkat \---------- \*/  
  function stable(v){return JSON.stringify(v,function(k,val){if(val&\&typeof val==='object'&&\!Array.isArray(val)){var o={};Object.keys(val).sort().forEach(function(kk){o\[kk\]=val\[kk\];});return o;}return val;});}  
  function newer(a,b){  
    var ua=a.u\|\|0,ub=b.u\|\|0;if(ua\!==ub)return ua\>ub?a:b;  
    var sa=JSON.stringify(a),sb=JSON.stringify(b);if(sa===sb)return a;  
    /\* u sama: salinan yang lebih lengkap menang (perangkat dengan Html lama membuang field baru tanpa mengubah u), baru urutan teks \*/  
    var la=stable(a),lb=stable(b);if(la.length\!==lb.length)return la.length\>lb.length?a:b;  
    return la\>=lb?a:b;  
  }  
  function mergeMap(a,b,pick){var out={},k;a=a\|\|{};b=b\|\|{};pick=pick\|\|newer;for(k in a)if(own(a,k))out\[k\]=own(b,k)?pick(a\[k\],b\[k\],k):a\[k\];for(k in b)if(own(b,k)&&\!own(a,k))out\[k\]=b\[k\];return out;}  
  /\* sesi area: kemajuan tidak boleh mundur. Perangkat yang datanya belum sinkron tidak boleh menimpa sesi yang sudah dikirim atau disetujui  
     (dulu: yang u-nya paling baru menang, sehingga ketukan dari perangkat usang mereset "sudah dikirim"). Urutan sah: dikerjakan, dikirim, disetujui; dikembalikan head menaikkan rc. \*/  
  function sesRank(s){return (s.rc\|\|0)\*10+((s.ap&\&s.ap.res==='ok'&\&s.sb)?2:(s.sb?1:0));}  
  function newerSes(a,b,key){  
    var tp=String(key).split('\|')\[1\];  
    if(tp==='pri'\|\|tp==='ru')return newer(a,b);  
    var ra=sesRank(a),rb=sesRank(b),w,l;  
    if(ra\!==rb){w=ra\>rb?a:b;l=ra\>rb?b:a;}else{w=newer(a,b);l=(w===a)?b:a;}  
    var hp=(w.hp\|\|\[\]).slice();(l.hp\|\|\[\]).forEach(function(x){if(hp.indexOf(x)\<0&\&hp.length\<8)hp.push(x);});  
    if(hp.length\!==(w.hp\|\|\[\]).length){hp.sort();w=cp(w);w.hp=hp;}  
    return w;  
  }  
  /\* kalibrasi: entri terbaru menang, tapi konfirmasi dari perangkat lain tidak hilang (digabung per orang, yang lebih baru menang), selama hasilnya sama (jumlah kalibrasi ulang sama) \*/  
  function newerKb(a,b){  
    var w=newer(a,b),l=(w===a)?b:a;  
    if((w.rc\|\|0)\!==(l.rc\|\|0)\|\|\!l.cf\|\|\!Object.keys(l.cf).length)return w;  
    var cf=cp(w.cf\|\|{}),ch=false;  
    Object.keys(l.cf).forEach(function(k){if(\!own(cf,k)\|\|(l.cf\[k\].u\|\|0)\>(cf\[k\].u\|\|0)){cf\[k\]=l.cf\[k\];ch=true;}});  
    if(\!ch)return w;  
    w=cp(w);w.cf=cf;return w;  
  }  
  function mergeState(a,b){  
    var out=emptyState();  
    out.wipeU=Math.max(a.wipeU\|\|0,b.wipeU\|\|0);out.seeded=\!\!(a.seeded\|\|b.seeded);out.mig=Math.max(a.mig\|\|0,b.mig\|\|0);  
    out.cfg=(a.cfg&\&b.cfg)?newer(a.cfg,b.cfg):(a.cfg\|\|b.cfg\|\|null);  
    \['staff','tasks','rv','kn','sm'\].forEach(function(k){out\[k\]=mergeMap(a\[k\],b\[k\]);});  
    var dates={};Object.keys(a.days).concat(Object.keys(b.days)).forEach(function(d){dates\[d\]=1;});  
    Object.keys(dates).forEach(function(d){  
      var da=a.days\[d\]\|\|emptyDay(),db=b.days\[d\]\|\|emptyDay(),o=emptyDay();  
      DAYMAPS.forEach(function(k){o\[k\]=mergeMap(da\[k\],db\[k\],k==='ses'?newerSes:(k==='kb'?newerKb:null));});  
      o.pl=(da.pl&\&db.pl)?newer(da.pl,db.pl):(da.pl\|\|db.pl\|\|null);  
      out.days\[d\]=o;  
    });  
    return dropWiped(out);  
  }  
  function canon(x){return stable(x)}  
  function normalize(x){return mergeState(x,x)}

  /\* \---------- penyimpanan & sinkron Google Drive \---------- \*/  
  /\* nomor build: naik tiap paket. BUILD\_N dibandingkan dengan z\_bv di data bersama untuk mendeteksi perangkat yang masih memakai versi lama \*/  
  var BUILD\_N=8,BUILD\_L='Paket H · 7 Des 2026 (+tinjau kasir)',BUILD\_SV=4,SVER=null;  
  /\* SVER: penanda versi server dari balasan server. null \= belum pernah dijawab, 0 \= server lama tanpa penanda, angka \= SERVER\_BUILD di server \*/  
  function noteSv(r){if(\!r\|\|r.denied\|\|typeof r.rev\!=='number')return;var n=typeof r.sv==='number'?r.sv:0;if(n\!==SVER){SVER=n;if(typeof verTag==='function')verTag();}}  
  var S=emptyState(),storeOK=true,lastSaved='';  
  var SYNC=(typeof google\!=='undefined'&\&google&\&google.script&\&google.script.run)?true:false;  
  var syncOff=false,serverRev=null,pushTimer=null,inflight=false,again=false,retryMs=0,retryTimer=null,firstPull=true,pendingRender=false,lastPull=0,synced=false,offSince=0;  
  function storageAvailable(){try{var k='\_\_t'+Date.now();localStorage.setItem(k,'1');localStorage.removeItem(k);return true;}catch(e){return false;}}  
  function setSync(t){var a=\$('\#sync'),b=\$('\#lgSync');if(a)a.textContent=t\|\|'';if(b)b.textContent=t\|\|'';}  
  function showBanner(msg,kind){var b=\$('\#banner');b.className='banner'+(kind?' '+kind:'');b.textContent=msg;b.hidden=false;}  
  /\* status kirim ke server untuk ditampilkan ke staf: ok \= sudah sampai, wait \= sedang dikirim, off \= belum bisa terhubung \*/  
  function syncState(){if(\!SYNC\|\|SIM)return 'ok';if(syncOff)return 'off';if(pushTimer\|\|inflight\|\|\!synced)return 'wait';return 'ok';}  
  function flushNow(){if(SYNC&&\!SIM)schedulePush(50);}  
  function hhmm(){return clockT().replace(':','.')}  
  function load(){  
    try{var raw=localStorage.getItem(KEY);if(raw)S=cleanAll(JSON.parse(raw));}  
    catch(e){S=emptyState();showBanner('Data tersimpan rusak dan nggak bisa dibaca. Halaman mulai kosong.');}  
  }  
  /\* mode uji coba admin: semua perubahan hanya di memori layar ini, tidak ke penyimpanan dan tidak ke server \*/  
  var SIM=false;  
  function persist(localOnly){  
    if(SIM)return;  
    if(storeOK){  
      try{lastSaved=JSON.stringify(S);localStorage.setItem(KEY,lastSaved);if(\!SYNC)setSync('Tersimpan '+hhmm());}  
      catch(e){if(\!SYNC){setSync('Gagal menyimpan');showBanner('Browser menolak menyimpan. Cadangkan data sekarang.');}}  
    }else if(\!SYNC)setSync('Belum tersimpan permanen');  
    if(SYNC&&\!localOnly)schedulePush();  
  }  
  function syncStatus(t,warn){setSync(t);var n=\$('\#storeNote');if(n)n.textContent=warn?'':'Sinkron ke Google Drive.';}  
  function saveRev(){try{localStorage.setItem(REV\_KEY,String(serverRev));}catch(e){}}  
  function schedulePush(delay){  
    if(\!SYNC\|\|SIM)return;clearTimeout(pushTimer);syncStatus('Menyimpan…');  
    pushTimer=setTimeout(push,delay==null?1200:delay);  
  }  
  function push(){  
    pushTimer=null;  
    if(SIM)return;  
    if(\!KODE){return;}  
    if(serverRev===null){pull();return;}  
    if(inflight){again=true;return;}  
    inflight=true;again=false;  
    var payload=JSON.stringify(S),base=serverRev;  
    google.script.run  
      .withSuccessHandler(function(r){  
        inflight=false;retryMs=0;syncOff=false;offSince=0;if(dataBad){dataBad=false;var bn0=\$('\#banner');if(bn0)bn0.hidden=true;}  
        noteSv(r);  
        if(r&\&r.denied){onDenied(r);return;}  
        if(r&\&r.ok){serverRev=r.rev;saveRev();applyCut(r.cut);syncStatus('Tersinkron '+hhmm());if(again)schedulePush(300);return;}  
        adoptRemote(r);  
      })  
      .withFailureHandler(function(er){inflight=false;onSyncError(er);})  
      .saveData(KODE,payload,base);  
  }  
  /\* server sudah mengarsipkan hari-hari lama ke Drive: buang salinan lokalnya \*/  
  function applyCut(cut){  
    if(typeof cut\!=='string'\|\|\!/^\\d{4}-\\d\\d-\\d\\d\$/.test(cut))return;  
    var ch=false;try{smSync(cut);}catch(e){}Object.keys(S.days).forEach(function(k){if(k\<cut){delete S.days\[k\];ch=true;}});  
    if(ch){persist(true);safeRender();}  
  }  
  function adoptRemote(r){  
    var remote=null;  
    try{remote=r&\&r.json?cleanAll(JSON.parse(r.json)):null;}catch(e){remote=null;}  
    if(SIM)return;   /\* mode uji coba: data server diambil lagi setelah keluar dari mode uji \*/  
    serverRev=r&\&typeof r.rev==='number'?r.rev:0;saveRev();  
    var before=canon(S);  
    if(remote)S=mergeState(S,remote);  
    bumpClock(S);  
    var changedLocal=canon(S)\!==before;  
    if(\!S.seeded&&\!Object.keys(S.tasks).length){seed(now());changedLocal=true;}  
    if(migrate())changedLocal=true;  
    if(migPins())changedLocal=true;  
    synced=true;  
    persist(true);  
    if(changedLocal)safeRender();  
    var needPush=remote?canon(S)\!==canon(normalize(remote)):true;  
    if(needPush)schedulePush(200);  
    else syncStatus('Tersinkron '+hhmm());  
    if(typeof onReady==='function')onReady();  
  }  
  function pull(){  
    if(\!SYNC\|\|inflight\|\|SIM\|\|\!KODE)return;  
    google.script.run  
      .withSuccessHandler(function(r){  
        if(r&\&r.denied){onDenied(r);return;}  
        if(gateUp)hideGate();  
        retryMs=0;syncOff=false;offSince=0;if(dataBad){dataBad=false;var bn0=\$('\#banner');if(bn0)bn0.hidden=true;}  
        noteSv(r);  
        var wasFirst=firstPull;firstPull=false;  
        if(\!wasFirst&\&r&\&r.rev===serverRev&&\!pushTimer){syncStatus('Tersinkron '+hhmm());return;}  
        adoptRemote(r);  
      })  
      .withFailureHandler(function(er){onSyncError(er);})  
      .loadData(KODE,serverRev);  
  }  
  /\* server menolak karena file data di Drive tidak terbaca (Paket C): jangan terlihat seperti offline biasa \*/  
  var dataBad=false;  
  function onSyncError(er){  
    syncOff=true;if(\!offSince)offSince=Date.now();  
    if(er&&/tidak terbaca/.test(String(er.message\|\|er))){dataBad=true;showBanner('Data di Google Drive tidak terbaca, jadi penyimpanan ke server dihentikan supaya tidak menimpa. Isianmu aman di HP ini. Jangan hapus data browser. Kabari Bachtiar.');}  
    retryMs=Math.min(retryMs?retryMs\*2:5000,60000);  
    syncStatus('Offline. Tersimpan di perangkat ini, dicoba lagi dalam '+Math.round(retryMs/1000)+' detik.',true);  
    clearTimeout(retryTimer);retryTimer=setTimeout(function(){if(serverRev===null)pull();else push();},retryMs);  
  }  
  function editing(){var ae=document.activeElement;return \!\!(ae&&(ae.tagName==='TEXTAREA'\|\|ae.tagName==='SELECT'\|\|(ae.tagName==='INPUT'&&(ae.type==='text'\|\|ae.type==='date'\|\|ae.type==='password'\|\|ae.type==='time'\|\|ae.type==='number'))));}  
  function safeRender(){if(editing()){pendingRender=true;return;}pendingRender=false;if(typeof renderAll==='function')renderAll();}  
  document.addEventListener('focusout',function(){setTimeout(function(){if(pendingRender&&\!editing()){pendingRender=false;if(typeof renderAll==='function')renderAll();}},0);});  
  var onReady=null;

  /\* \---------- data bawaan \---------- \*/  
  function seed(u){  
    DEF\_STAFF.forEach(function(s,i){  
      var id='u-'+s.n.toLowerCase().replace(/\[^a-z0-9\]/g,'');  
      S.staff\[id\]=pinSet({id:id,n:s.n,lv:s.lv,ad:s.ad?1:0,hd:s.hd?1:0,pin:'',pk:'',pc:0,off:0,o:(i+1)\*10,u:u},'GANTI-PIN-AWAL',0);  
    });  
    DEFAULT.forEach(function(t,i){  
      var id='t'+i;  
      S.tasks\[id\]={id:id,tp:t.tp,ar:t.ar,g:t.g,x:t.x,h:t.h\|\|'',o:(i+1)\*10,from:'',to:'',u:u};  
    });  
    seedMenu();seedResep();applyResepFix();seedH();  
    S.seeded=true;S.mig=MIG;  
  }  
  /\* upgrade data lama:  
     3 \= pensiun tugas kasir/prepare lama, tambah tugas buka dan tutup kasir  
     4 \= akun Admin terpisah, Closing pagi sendiri (bukan Switch), jam baru, tugas head per jam, Cek Keliling baru \*/  
  /\* kerangka menu (Paket D): \[nomor, kelompok, nama\]. Hanya rumahnya; bahan dan langkah diisi admin lewat Standar, Resep menu. Kelompok adalah usulan awal dan bebas diubah admin. \*/  
  var MENU0=\[\["01","Refresher","Arumdalu"\],\["02","Refresher","Sekar Gendis"\],\["03","Refresher","Ijo Royo Royo"\],\["04","Refresher","Bungah Waras"\],\["05","Refresher","Apuricano"\],\["07","Refresher","Original Kombucha"\],\["08","Non kopi","Apsara (Ice)"\],\["09","Non kopi","Apsara (Hot)"\],\["10","Non kopi","Coklat (Ice)"\],\["11","Non kopi","Coklat (Hot)"\],\["12","Non kopi","Matcha (Ice)"\],\["13","Non kopi","Matcha (Hot)"\],\["14","Non kopi","Strawberry Matcha"\],\["15","Non kopi","Oat Matcha"\],\["16","Non kopi","Choco Mint"\],\["17","Espresso based","Black (Kopi Hitam)"\],\["18","Espresso based","White Cappuccino (Ice)"\],\["19","Espresso based","White Cappuccino (Hot)"\],\["20","Espresso based","White Latte (Ice)"\],\["21","Espresso based","White Latte (Hot)"\],\["22","Espresso based","Dirty Latte"\],\["23","Espresso based","Dirty Matcha"\],\["24","Espresso based","Lembayung"\],\["25","Espresso based","Tiger Bomb"\],\["26","Espresso based","Sekar Kencana"\],\["27","Espresso based","Choco Sandikala"\],\["29","Cold brew","Cold Brew"\],\["30","Cold brew","Mont Blanc"\],\["31","Cold brew","Suryo Kencono"\]\];  
  function seedMenu(){  
    var u6=(S.wipeU\|\|0)+1,add=false;  
    MENU0.forEach(function(m){var id6='p\_mn'+m\[0\];if(S.kn\[id6\])return;S.kn\[id6\]={ty:'rm',n:m\[2\],g:m\[1\],yd:'',sh:0,pid:'',ing:\[\],st:\[\],nt:'',ver:1,d:'',b:'',a:'',x:0,u:u6};add=true;});  
    return add;  
  }  
  /\* isian resep (Paket E): \[tipe, id, kelompok, nama, hasil, catatan, \[\[bahan,jumlah,satuan\],...\]\]. Dari Track Inventory (acuan PDF), salah tulis dibetulkan lewat analogi; lihat catatan\_breakdown\_web.md R28. Id p\_mn01..31 adalah kerangka menu (hanya diisi kalau masih kosong); yang lain dokumen baru. Soda dan Exotic Sandikala tidak dijual: kerangkanya ditandai terhapus kalau masih kosong. u dibuat rendah (wipeU+2) supaya perubahan admin selalu menang. \*/  
  var RESEP0=\[\["pp","p\_pk01","Pack (repack)","Pepakan","1 porsi","",\[\["Sosis Ayam","2","pcs"\],\["Sosis Sapi","2","pcs"\],\["Tahu Walik (10 Pcs)","3","pcs"\]\]\],\["pp","p\_pk02","Pack (repack)","Coklat Ice Pack","150 g","",\[\["Coklat Powder","100","g"\],\["Palm Sugar","50","g"\]\]\],\["pp","p\_pk03","Pack (repack)","Matcha Ice Pack","300 g","",\[\["Palm Sugar","100","g"\],\["Greentea Tofico","200","g"\]\]\],\["pp","p\_pk04","Pack (repack)","Matcha Hot","15 g","",\[\["Matcha Tofico","15","g"\]\]\],\["pp","p\_pk05","Pack (repack)","Coklat Hot","15 g","",\[\["Coklat Powder","10","g"\],\["Palm Sugar","5","g"\]\]\],\["pp","p\_pk06","Pack (repack)","Apsara Repack","10 g","",\[\["Apsara Tea","10","g"\]\]\],\["pp","p\_pk07","Pack (repack)","Earl Grey Repack","40 g","",\[\["Earl Grey","30","g"\],\["Rosela Kering","10","g"\]\]\],\["pp","p\_pk08","Pack (repack)","Ori Tea Repack","10 g","",\[\["Teh Dandang","5","g"\],\["Teh Gopek","5","g"\]\]\],\["pp","p\_pk09","Pack (repack)","Gula Strawberry","400 g","",\[\["Gula Pasir","400","g"\]\]\],\["pp","p\_pk10","Pack (repack)","Gula Kombucha","600 g","",\[\["Gula Pasir","600","g"\]\]\],\["pp","p\_pk11","Pack (repack)","French Fries","1 porsi","",\[\["Kentang Straight Cut","150","g"\]\]\],\["pp","p\_pk12","Pack (repack)","Palm Sandikala","390 g","Di PDF tertulis 1 gr; dibaca 390 g (isi 1 pack).",\[\["Palm Sugar","390","g"\]\]\],\["pp","p\_pr01","Prepare","Sandikala Base","330 ml","",\[\["Palm Sandikala","130","g"\],\["Madu Sandikala","30","ml"\]\]\],\["pp","p\_pr02","Prepare","Sandikala","2000 ml","Tanpa stok dari data lama: espresso 5 pulling \= 10 shot, ristretto 1 pulling \= 2 shot, NaCl 1 jumput.",\[\["Sandikala Base","330","ml"\],\["Ultramilk Sandikala","1700","ml"\],\["Espresso (tanpa stok)","10","shot"\],\["Ristretto (tanpa stok)","2","shot"\],\["NaCl (tanpa stok)","1","jumput"\]\]\],\["pp","p\_pr03","Prepare","Coklat Ice Base","850 ml","Air dan NaCl dari data lama, tidak dilacak inventory.",\[\["SKM","170","ml"\],\["Coklat Ice Pack","1","pack"\],\["Air (tanpa stok)","530","ml"\],\["NaCl (tanpa stok)","1","jumput"\]\]\],\["pp","p\_pr04","Prepare","Matcha Ice Base","1000 ml","Takaran air belum ada angkanya. Perlu diisi.",\[\["SKM","340","ml"\],\["Matcha Ice Pack","1","pack"\],\["Air (tanpa stok)","Perlu diisi",""\]\]\],\["pp","p\_pr05","Prepare","Strawberry Cordial","800 ml","Gula Strawberry di PDF tertulis 1 gr; dibaca 1 pack.",\[\["Strawberry Fresh","1","pack"\],\["Gula Strawberry","1","pack"\]\]\],\["pp","p\_pr06","Prepare","Lemon Juice","500 ml","",\[\["Lemon Fresh","4","pcs"\]\]\],\["pp","p\_pr07","Prepare","Syrup Pe+Ma","500 ml","",\[\["Sirup Peach","250","ml"\],\["Sirup Mango","250","ml"\]\]\],\["pp","p\_pr08","Prepare","Syrup Bungah Waras","500 ml","",\[\["Sirup Vanilla","90","ml"\],\["Sirup Caramel","90","ml"\],\["Sirup Rum","90","ml"\],\["Sirup Fruit Punch","90","ml"\],\["Madu","144","ml"\]\]\],\["pp","p\_pr09","Prepare","Syrup Simple Syrup","500 ml","",\[\["Simsi Jerigen","375","ml"\]\]\],\["pp","p\_pr10","Prepare","Syrup Gula Madu","500 ml","Simple Syrup di PDF tertulis 0,75 ml; dibaca 0,75 batch \= 375 ml.",\[\["Syrup Simple Syrup","375","ml"\],\["Madu","125","ml"\]\]\],\["pp","p\_pr11","Prepare","Syrup Markisa","500 ml","",\[\["Sirup Markisa Marjan","360","ml"\],\["Madu","144","ml"\]\]\],\["pp","p\_pr12","Prepare","Susu Distilled","500 ml","",\[\["Arrumi Cashew Milk","125","ml"\],\["Whipcream Prepare","175","ml"\],\["Ultramilk Prepare","75","ml"\],\["Oatmilk Prepare","125","ml"\]\]\],\["pp","p\_pr13","Prepare","Dried Lemon","1 pcs","Belum jelas berapa irisan per lemon.",\[\["Lemon Fresh","1","pcs"\]\]\],\["pp","p\_pr14","Prepare","Crinkle Cut","1 porsi","",\[\["Kentang Crinkle Cut","80","g"\]\]\],\["pp","p\_pr15","Prepare","Susu Distilled V.2","500 ml","Simple syrup 25 ml dari data lama. Totalnya jadi 525 ml, inventory mencatat hasil 500 ml.",\[\["Whipcream Prepare","100","ml"\],\["Oatmilk Prepare","125","ml"\],\["Arrumi Cashew Milk","125","ml"\],\["Ultramilk Prepare","150","ml"\],\["Syrup Simple Syrup (tanpa stok)","25","ml"\]\]\],\["pp","p\_pr16","Prepare","Cold Foam","1 porsi","Simple syrup di PDF tertulis 0,01 ml; dibaca 0,01 batch \= 5 ml.",\[\["Whipcream Operasional","35","ml"\],\["Syrup Simple Syrup","5","ml"\],\["Sirup Vanilla","5","ml"\]\]\],\["pp","p\_pr17","Prepare","Ori Tea Base","2000 ml","",\[\["Ori Tea Repack","1","pack"\]\]\],\["pp","p\_pr18","Prepare","Earl Grey Base","2000 ml","",\[\["Earl Grey Repack","1","pack"\]\]\],\["rm","p\_mn32","Snack","Tape Cinnamon Stick","","",\[\["Tape Cinnamon Stick","1","pcs"\]\]\],\["rm","p\_mn33","Snack","Ubi Mozza Melt","","",\[\["Ubi Mozza Melt","1","pcs"\]\]\],\["rm","p\_mn16","","","","Takaran dari pecahan batch Track Inventory, dibulatkan 5 ml.",\[\["Coklat Ice Base","70","ml"\],\["Susu Ultra Milk","100","ml"\],\["Apsara Repack","3.3","g"\]\]\],\["rm","p\_mn10","","","","Takaran dari pecahan batch Track Inventory, dibulatkan 5 ml. Dipasang di versi es.",\[\["Coklat Ice Base","70","ml"\],\["Susu Ultra Milk","100","ml"\]\]\],\["rm","p\_mn17","","","","Dari menu Americano di inventory.",\[\["Nirmala Blend","18","g"\],\["Air galon","190","ml"\]\]\],\["rm","p\_mn12","","","","",\[\["Matcha Hot","1","pack"\],\["Susu Ultra Milk","130","ml"\]\]\],\["rm","p\_mn14","","","","Takaran dari pecahan batch Track Inventory, dibulatkan 5 ml.",\[\["Strawberry Cordial","50","ml"\],\["Matcha Hot","10","g"\],\["Susu Ultra Milk","100","ml"\]\]\],\["rm","p\_mn34","Non kopi","Creamy Matcha","","Takaran dari pecahan batch Track Inventory, dibulatkan 5 ml.",\[\["Matcha Ice Base","50","ml"\],\["Susu Ultra Milk","130","ml"\]\]\],\["rm","p\_mn35","Non kopi","Choco Salty","","Takaran dari pecahan batch Track Inventory, dibulatkan 5 ml.",\[\["Coklat Ice Base","70","ml"\],\["Susu Ultra Milk","100","ml"\],\["Sirup Salted Caramel","15","ml"\]\]\],\["rm","p\_mn36","Non kopi","Cloud Matcha","","",\[\["Susu Ultra Milk","130","ml"\],\["Matcha Hot","1","pack"\],\["Milac Gold","20","ml"\]\]\],\["rm","p\_mn15","","","","",\[\["Oat Milk","130","ml"\],\["Matcha Hot","1","pack"\]\]\],\["rm","p\_mn27","","","","Takaran dari pecahan batch Track Inventory, dibulatkan 5 ml.",\[\["Sandikala","160","ml"\],\["Coklat Ice Base","35","ml"\]\]\],\["rm","p\_mn37","Espresso based","Sandikala","","Takaran dari pecahan batch Track Inventory, dibulatkan 5 ml.",\[\["Sandikala","220","ml"\]\]\],\["rm","p\_mn38","Non kopi","Choco Nutty","","Takaran dari pecahan batch Track Inventory, dibulatkan 5 ml.",\[\["Coklat Ice Base","70","ml"\],\["Susu Ultra Milk","100","ml"\],\["Syrup Pistachio","15","ml"\]\]\],\["rm","p\_mn39","Espresso based","Espresso","","",\[\["Kirana Blend","18","g"\]\]\],\["rm","p\_mn40","Espresso based","Sandikala Salted Caramel","","Takaran dari pecahan batch Track Inventory, dibulatkan 5 ml.",\[\["Sandikala","220","ml"\],\["Sirup Salted Caramel","15","ml"\]\]\],\["rm","p\_mn41","Espresso based","Sandikala Pistachio","","Takaran dari pecahan batch Track Inventory, dibulatkan 5 ml.",\[\["Sandikala","220","ml"\],\["Syrup Pistachio","15","ml"\]\]\],\["rm","p\_mn42","Snack","Tahu Walik","","Bumbu tabur 1 jumput (alat tabur di seasoning), perkiraan.",\[\["Tahu Walik","1","pcs"\],\["Chilli Oil","15","ml"\],\["Bumbu Snack Tabur","1","jumput"\]\]\],\["rm","p\_mn43","Snack","French Fries","","",\[\["French Fries","1","pcs"\]\]\],\["rm","p\_mn44","Snack","Churros","","",\[\["Churros Repack","1","pcs"\],\["Gula Halus","5","g"\]\]\],\["rm","p\_mn45","Espresso based","Choco Zip Latte","","Susu Greenfield (di PDF Milk Life).",\[\["Susu Greenfield","160","ml"\],\["Nirmala Blend","18","g"\],\["Coklat Powder","5","g"\]\]\],\["rm","p\_mn46","Snack","Ubi Mochi Bites","","",\[\["Ubi Mochi Bites","1","pcs"\]\]\],\["rm","p\_mn47","Snack","Pepakan","","Bumbu tabur 1 jumput (alat tabur di seasoning), perkiraan.",\[\["Pepakan","1","pack"\],\["Crinkle Cut","1","pcs"\],\["Saos Pedas","15","ml"\],\["Mayones","15","g"\],\["Bumbu Snack Tabur","1","jumput"\]\]\],\["rm","p\_mn26","","","","Cold Foam dibaca 1 porsi (PDF salah ketik).",\[\["Apple Juice Jungle","80","ml"\],\["Cold Foam","1","porsi"\],\["Nirmala Blend","18","g"\]\]\],\["rm","p\_mn24","","","","Takaran dari pecahan batch Track Inventory, dibulatkan 5 ml.",\[\["Nirmala Blend","18.5","g"\],\["Lemon Juice","15","ml"\],\["Syrup Simple Syrup","20","ml"\],\["Dried Lemon","1","pcs"\]\]\],\["rm","p\_mn05","","","","Takaran dari pecahan batch Track Inventory, dibulatkan 5 ml.",\[\["Apple Juice Jungle","150","ml"\],\["Syrup Pe+Ma","10","ml"\],\["Nirmala Blend","18","g"\],\["Dried Apple","1","pcs"\]\]\],\["rm","p\_mn48","Espresso based","Magic / Split Espresso","","Susu Greenfield (di PDF Milk Life).",\[\["Nirmala Blend","18","g"\],\["Susu Greenfield","200","ml"\]\]\],\["rm","p\_mn19","","","","Susu Greenfield (di PDF Milk Life). Resep inventory satu versi, es atau panas belum dibedakan. Dipasang di versi panas.",\[\["Susu Greenfield","200","ml"\],\["Nirmala Blend","18","g"\]\]\],\["rm","p\_mn21","","","","Susu Greenfield (di PDF Milk Life). Resep inventory satu versi, es atau panas belum dibedakan. Dipasang di versi panas.",\[\["Susu Greenfield","200","ml"\],\["Kirana Blend","18","g"\]\]\],\["rm","p\_mn01","","","","Takaran dari pecahan batch Track Inventory, dibulatkan 5 ml.",\[\["Ori Tea Base","100","ml"\],\["Syrup Markisa","35","ml"\],\["Lemon Juice","20","ml"\],\["Dried Lemon","1","pcs"\]\]\],\["rm","p\_mn02","","","","Takaran dari pecahan batch Track Inventory, dibulatkan 5 ml.",\[\["Earl Grey Base","100","ml"\],\["Syrup Pe+Ma","10","ml"\],\["Strawberry Cordial","25","ml"\],\["Syrup Gula Madu","25","ml"\],\["Dried Nanas","1","pcs"\]\]\],\["rm","p\_mn22","","","","Takaran dari pecahan batch Track Inventory, dibulatkan 5 ml.",\[\["Susu Distilled","100","ml"\],\["Berry Nebula","18","g"\]\]\],\["rm","p\_mn49","Refresher","Mega Arum","","Cold Foam dibaca 1 porsi (PDF salah ketik). Takaran dari pecahan batch Track Inventory, dibulatkan 5 ml. Cold Foam di PDF tertulis 30 (menu lain 35); dibaca 1 porsi.",\[\["Ori Tea Base","100","ml"\],\["Syrup Markisa","35","ml"\],\["Lemon Juice","20","ml"\],\["Cold Foam","1","porsi"\],\["Dried Lemon","1","pcs"\]\]\],\["rm","p\_mn08","","","","Takaran dari pecahan batch Track Inventory, dibulatkan 5 ml. Air galon 190 ml dari inventory (data lama: air panas 120 ml). Dipasang di versi es.",\[\["Apsara Repack","1","pack"\],\["Air galon","190","ml"\],\["Syrup Simple Syrup","15","ml"\],\["Lemon Juice","5","ml"\],\["Dried Apple","1","pcs"\]\]\],\["rm","p\_mn03","","","","Takaran dari pecahan batch Track Inventory, dibulatkan 5 ml.",\[\["Original Kombucha","130","ml"\],\["Sirup Blue Curacao","10","ml"\],\["Lemon Juice","10","ml"\],\["Syrup Simple Syrup","20","ml"\],\["Dried Lemon","1","pcs"\]\]\],\["rm","p\_mn50","Refresher","Lili Kombucha","","",\[\["Lili","130","ml"\],\["Dried Lemon","1","pcs"\]\]\],\["rm","p\_mn51","Refresher","Koffucha Kombucha","","",\[\["Koffucha","130","ml"\]\]\],\["rm","p\_mn07","","","","",\[\["Original Kombucha","180","ml"\],\["Dried Apple","1","pcs"\]\]\],\["rm","p\_mn52","Tambahan","Vanilla","","",\[\["Sirup Vanilla","15","ml"\]\]\],\["rm","p\_mn53","Tambahan","Salted Caramel","","",\[\["Sirup Salted Caramel","15","ml"\]\]\],\["rm","p\_mn54","Refresher","Pitahaya Kombucha","","",\[\["Pitahaya","130","ml"\],\["Dried Apple","1","pcs"\]\]\],\["rm","p\_mn55","Tambahan","Lemon","","Takaran dari pecahan batch Track Inventory, dibulatkan 5 ml.",\[\["Lemon Juice","15","ml"\]\]\],\["rm","p\_mn56","Tambahan","Honey","","Takaran dari pecahan batch Track Inventory, dibulatkan 5 ml.",\[\["Syrup Gula Madu","20","ml"\]\]\],\["rm","p\_mn57","Tambahan","Butterscotch","","",\[\["Sirup Butterscotch","15","ml"\]\]\],\["rm","p\_mn25","","","","Cold Foam dibaca 1 porsi (PDF salah ketik). Takaran dari pecahan batch Track Inventory, dibulatkan 5 ml.",\[\["Susu Distilled","100","ml"\],\["Berry Nebula","18.5","g"\],\["Cold Foam","1","porsi"\]\]\],\["rm","p\_mn58","Tambahan","Rum","","",\[\["Sirup Rum","15","ml"\]\]\],\["rm","p\_mn59","Espresso based","One Shot Espresso","","",\[\["Nirmala Blend","18","g"\]\]\],\["rm","p\_mn31","","","","Takaran dari pecahan batch Track Inventory, dibulatkan 5 ml.",\[\["Original Kombucha","60","ml"\],\["Cold Brew","40","ml"\],\["Syrup Grenadine","10","ml"\],\["Strawberry Cordial","15","ml"\]\]\],\["rm","p\_mn04","","","","Takaran dari pecahan batch Track Inventory, dibulatkan 5 ml.",\[\["Original Kombucha","60","ml"\],\["Nirmala Blend","18","g"\],\["Syrup Bungah Waras","20","ml"\],\["Strawberry Cordial","15","ml"\],\["Dried Lemon","1","pcs"\]\]\],\["rm","p\_mn30","","","","Cold Foam dibaca 1 porsi (PDF salah ketik). Takaran dari pecahan batch Track Inventory, dibulatkan 5 ml.",\[\["Cold Brew","100","ml"\],\["Lemon Juice","5","ml"\],\["Cold Foam","1","porsi"\]\]\]\];  
  function seedResep(){  
    var u7=(S.wipeU\|\|0)+2,add=false,names={};  
    Object.keys(S.kn).forEach(function(k){var e=S.kn\[k\];if(k.indexOf('p\_')===0&\&e&&\!e.x&\&e.ty==='pp')names\[e.n.toLowerCase()\]=1;});  
    RESEP0.forEach(function(r){  
      var ex=S.kn\[r\[1\]\],ing=r\[6\].map(function(x){return {n:x\[0\],q:x\[1\],un:x\[2\]};});  
      if(ex){  
        if(ex.x\|\|(ex.ing&\&ex.ing.length)\|\|(ex.st&\&ex.st.length))return;  
        var c=cp(ex);c.ing=ing;if(\!c.nt)c.nt=r\[5\];c.u=u7;S.kn\[r\[1\]\]=c;add=true;return;  
      }  
      if(r\[0\]==='pp'&\&names\[r\[3\].toLowerCase()\])return;  
      S.kn\[r\[1\]\]={ty:r\[0\],n:r\[3\],g:r\[2\],yd:r\[4\],sh:0,pid:'',ing:ing,st:\[\],nt:r\[5\],ver:1,d:'',b:'',a:'',x:0,u:u7};add=true;  
    });  
    \['p\_mn06','p\_mn28'\].forEach(function(id){  
      var e=S.kn\[id\];if(e&&\!e.x&&\!(e.ing&\&e.ing.length)&&\!(e.st&\&e.st.length)){var c=cp(e);c.x=1;c.u=u7;S.kn\[id\]=c;add=true;}  
    });  
    return add;  
  }  
  /\* koreksi resep (Paket F): hanya diterapkan pada dokumen yang isinya masih sama dengan isian bawaan Paket E, jadi resep yang sudah diubah admin tidak disentuh. u dibuat rendah supaya perubahan admin selalu menang. \*/  
  var RESEP\_FIX={  
    p\_mn10:\[\["Coklat Ice Base","80","ml"\],\["Susu Ultra Milk","100","ml"\]\],  
    p\_mn16:\[\["Coklat Ice Base","80","ml"\],\["Susu Ultra Milk","100","ml"\],\["Apsara Repack","3","g"\]\],  
    p\_mn35:\[\["Coklat Ice Base","80","ml"\],\["Susu Ultra Milk","100","ml"\],\["Sirup Salted Caramel","10","ml"\]\],  
    p\_mn38:\[\["Coklat Ice Base","80","ml"\],\["Susu Ultra Milk","100","ml"\],\["Syrup Pistachio","10","ml"\]\],  
    p\_mn14:\[\["Strawberry Cordial","30","ml"\],\["Matcha Hot","10","g"\],\["Susu Ultra Milk","100","ml"\]\],  
    p\_mn36:\[\["Susu Ultra Milk","130","ml"\],\["Matcha Hot","1","pack"\],\["Cold Foam","30","ml"\],\["Susu Ultra Milk","30","ml"\]\],  
    p\_mn08:\[\["Apsara Repack","1","pack"\],\["Air galon","130","ml"\],\["Syrup Simple Syrup","15","ml"\],\["Lemon Juice","5","ml"\],\["Dried Apple","1","pcs"\]\],  
    p\_mn09:\[\["Apsara Repack","1","pack"\],\["Air galon","180","ml"\]\],  
    p\_mn45:\[\["Susu Greenfield","150","ml"\],\["Nirmala Blend","18","g"\],\["Coklat Powder","3","g"\],\["Sirup Vanilla","10","ml"\],\["Syrup Simple Syrup","15","ml"\]\],  
    p\_mn25:\[\["Susu Distilled","70","ml"\],\["Berry Nebula","18.5","g"\],\["Cold Foam","40","ml"\],\["Orange Peel","1","porsi"\]\],  
    p\_mn37:\[\["Sandikala","180","ml"\]\],  
    p\_mn27:\[\["Sandikala","140","ml"\],\["Coklat Ice Base","40","ml"\]\],  
    p\_mn40:\[\["Sandikala","180","ml"\],\["Sirup Salted Caramel","10","ml"\]\],  
    p\_mn41:\[\["Sandikala","180","ml"\],\["Syrup Pistachio","10","ml"\]\],  
    p\_mn26:\[\["Apple Juice Jungle","80","ml"\],\["Cold Foam","40","ml"\],\["Espresso","20","ml"\]\],  
    p\_mn24:\[\["Nirmala Blend","18.5","g"\],\["Lemon Juice","10","ml"\],\["Syrup Simple Syrup","20","ml"\],\["Dried Lemon","1","pcs"\]\],  
    p\_mn02:\[\["Earl Grey Base","100","ml"\],\["Syrup Pe+Ma","10","ml"\],\["Strawberry Cordial","15","ml"\],\["Syrup Gula Madu","20","ml"\],\["Dried Nanas","1","pcs"\]\],  
    p\_mn04:\[\["Original Kombucha","50","ml"\],\["Nirmala Blend","18","g"\],\["Syrup Bungah Waras","20","ml"\],\["Strawberry Cordial","10","ml"\],\["Dried Lemon","1","pcs"\]\],  
    p\_mn50:\[\["Lili","150","ml"\],\["Dried Lemon","1","pcs"\]\],  
    p\_mn51:\[\["Koffucha","150","ml"\]\],  
    p\_mn54:\[\["Pitahaya","150","ml"\],\["Dried Apple","1","pcs"\]\],  
    p\_mn30:\[\["Cold Brew","100","ml"\],\["Lemon Juice","5","ml"\],\["Cold Foam","40","ml"\],\["Syrup Simple Syrup","10","ml"\]\],  
    p\_mn49:\[\["Ori Tea Base","100","ml"\],\["Syrup Markisa","35","ml"\],\["Lemon Juice","20","ml"\],\["Cold Foam","40","ml"\],\["Dried Lemon","1","pcs"\]\]  
  };  
  var RESEP\_NOTE={p\_mn36:'Dikoreksi 26 Nov 2026\. Susu Ultra Milk tertulis dua baris (130 ml dan 30 ml): tolong cek apakah yang 130 ml perlu dikurangi.',p\_mn09:'Dibuat 26 Nov 2026\. Takaran lain versi panas (gula, lemon, garnish): perlu diisi.'};  
  var RESEP\_YD={p\_pr16:\['1 porsi','40-50 ml'\]};  
  function ingSame(a,b){  
    if(\!a\|\|\!b\|\|a.length\!==b.length)return false;  
    for(var i=0;i\<a.length;i++){if(a\[i\].n\!==b\[i\].n\|\|String(a\[i\].q)\!==String(b\[i\].q)\|\|String(a\[i\].un\|\|'')\!==String(b\[i\].un\|\|''))return false;}  
    return true;  
  }  
  /\* beans: Nirmala dan Kirana dibaca 18-20 g; beans musiman (Berry Nebula) maks 18,5 g \*/  
  function fixBeans(ing){  
    return ing.map(function(x){  
      var q=String(x.q);  
      if((x.n==='Nirmala Blend'\|\|x.n==='Kirana Blend')&&(q==='18'\|\|q==='18.5'))return {n:x.n,q:'18-20',un:x.un};  
      if(x.n==='Berry Nebula'&&(q==='18'\|\|q==='18.5'))return {n:x.n,q:'maks 18,5',un:x.un};  
      return {n:x.n,q:x.q,un:x.un};  
    });  
  }  
  function toIng(l){return l.map(function(x){return {n:x\[0\],q:x\[1\],un:x\[2\]};});}  
  function applyResepFix(){  
    var u8=(S.wipeU\|\|0)+3,add=false,ids=\[\],seedOf={};  
    RESEP0.forEach(function(r){ids.push(r\[1\]);seedOf\[r\[1\]\]=toIng(r\[6\]);});  
    Object.keys(RESEP\_FIX).forEach(function(id){if(ids.indexOf(id)\<0)ids.push(id);});  
    ids.forEach(function(id){  
      var ex=S.kn\[id\];if(\!ex\|\|ex.x)return;  
      var seedIng=seedOf\[id\]\|\|\[\];  
      var want=fixBeans(RESEP\_FIX\[id\]?toIng(RESEP\_FIX\[id\]):seedIng);  
      var ingOk=ingSame(ex.ing\|\|\[\],seedIng),c=null;  
      if(ingOk&&\!ingSame(want,seedIng)){c=cp(ex);c.ing=want;if(RESEP\_NOTE\[id\])c.nt=((c.nt?c.nt+' ':'')+RESEP\_NOTE\[id\]).slice(0,300);}  
      var yd=RESEP\_YD\[id\];  
      if(yd&\&ex.yd===yd\[0\]){c=c\|\|cp(ex);c.yd=yd\[1\];}  
      if(c){c.u=u8;S.kn\[id\]=c;add=true;}  
    });  
    return add;  
  }  
  var MIG=9;  
  function migrate(){  
    if(\!S.seeded\|\|(S.mig\|\|0)\>=MIG)return false;  
    var u=now(),ch=false;  
    function addT(id,t,o,fr){if(S.tasks\[id\])return;S.tasks\[id\]={id:id,tp:t.tp,ar:t.ar,g:t.g,x:t.x,h:t.h\|\|'',o:o,from:fr\|\|'',to:'',u:u};ch=true;}  
    function retire(t){var c=cp(t);c.to='2000-01-01';c.u=u;S.tasks\[t.id\]=c;ch=true;}  
    function live(t){return \!(t.to&\&t.to\<='2000-01-01');}  
    if((S.mig\|\|0)\<3){  
      Object.keys(S.tasks).forEach(function(id){  
        var t=S.tasks\[id\];if(\!live(t))return;  
        var legacy=(t.ar==='ksr'&&(t.tp==='op'\|\|t.tp==='sw'\|\|t.tp==='cl'))\|\|(t.ar==='hd'&&/^(Laporan (kasir\|pastry\|tiramisu) sudah\|Laporan tutup kasir pagi sudah\|Kirim laporan tutup kasir)/.test(t.x));  
        if(legacy)retire(t);  
      });  
      var base3=Object.keys(S.tasks).reduce(function(m,k){return Math.max(m,S.tasks\[k\].o);},0);  
      DEFAULT.filter(function(t){return t.ar==='ksr'&&(t.tp==='bk'\|\|t.tp==='tk');}).forEach(function(t,i){addT('m3-'+i,t,base3+(i+1)\*10);});  
    }  
    if((S.mig\|\|0)\<4){  
      /\* akun Admin terpisah. Bachtiar jadi pelaksana head biasa \*/  
      if(\!S.staff\['u-admin'\]){  
        S.staff\['u-admin'\]=pinSet({id:'u-admin',n:'Admin',lv:'head',ad:1,hd:0,pin:'',pk:'',pc:0,off:0,o:5,u:u},'admin',0);ch=true;  
        var b=S.staff\['u-bachtiar'\];if(b&\&b.ad){var cb=cp(b);cb.ad=0;cb.u=u;S.staff\['u-bachtiar'\]=cb;}  
      }  
      /\* jam baru; jadwal keliling kembali ke bawaan \*/  
      var c=cp(S.cfg\|\|{u:0});delete c.cicil;c.op='07:15';c.cl='21:00';c.ron=null;c.u=u;S.cfg=cleanCfg(c);ch=true;  
      /\* Closing pagi: salinan tugas Switch tiap area (cek ringan), berdiri sendiri. Switch jadi khusus sore. \*/  
      var base4=Object.keys(S.tasks).reduce(function(m,k){return Math.max(m,S.tasks\[k\].o);},0),n4=0;  
      Object.keys(S.tasks).map(function(k){return S.tasks\[k\];}).sort(byO).forEach(function(t){  
        if(\!live(t)\|\|t.tp\!=='sw'\|\|t.ar==='pri')return;  
        if(t.ar==='hd'){retire(t);return;}  
        addT('m4c-'+t.id,{tp:'cp',ar:t.ar,g:t.g,x:t.x,h:t.h},base4+(++n4)\*10,today());  
      });  
      /\* tugas head per jam: Opening, Closing pagi (laporan pagi), Switch sore \*/  
      DEFAULT.filter(function(t){return t.ar==='hd'&&(t.tp==='op'\|\|t.tp==='cp'\|\|t.tp==='sw');}).forEach(function(t,i){addT('m4h-'+i,t,base4+(++n4)\*10,today());});  
      /\* tugas Rutin bar: kalimat baru sesuai kebiasaan bar \*/  
      var RW={'Seka barmat dan meja bar tiap selesai 1 minuman':'Meja bar dilap; noda bandel dilap pakai chemical','Botol sirup kembali ke posisi semula':'Semua alat dan bahan kembali ke spot masing-masing'};  
      Object.keys(S.tasks).forEach(function(k){var t=S.tasks\[k\];if(t.ar==='bar'&\&t.tp==='ru'&\&RW\[t.x\]){var c2=cp(t);c2.x=RW\[t.x\];c2.u=u;S.tasks\[k\]=c2;ch=true;}});  
      addT('m4b-0',{tp:'ru',ar:'bar',g:'Setiap membuat minuman',x:'Timbangan clear dan bersih',h:''},base4+(++n4)\*10,today());  
      addT('m4b-1',{tp:'ru',ar:'bar',g:'Setiap membuat minuman',x:'Area espresso bersih: bubuk kopi dan noda espresso dilap',h:''},base4+(++n4)\*10,today());  
    }  
    if((S.mig\|\|0)\<5){  
      /\* jam baru: batas kalibrasi 08:00, Closing pagi 12:00. Hanya jam yang masih bernilai bawaan lama yang diganti; jam yang pernah diubah sendiri dibiarkan. \*/  
      if(S.cfg){var c5=cp(S.cfg),ch5=false;  
        if(c5.kl==='07:00'){c5.kl='08:00';ch5=true;}  
        if(c5.cp==='13:00'){c5.cp='12:00';ch5=true;}  
        if(ch5){c5.u=u;S.cfg=cleanCfg(c5);ch=true;}}  
    }  
    if((S.mig\|\|0)\<6){  
      /\* kerangka menu: dokumen resep menu kosong dengan id tetap (p\_mn01 dst). u dibuat serendah mungkin supaya perubahan admin selalu menang atas kerangka ini di HP mana pun. Yang pernah dihapus admin tetap ada sebagai x:1, jadi tidak muncul lagi. \*/  
      if(seedMenu())ch=true;  
    }  
    if((S.mig\|\|0)\<7){  
      /\* isian resep dari Track Inventory (Paket E). Hanya mengisi dokumen yang masih kosong atau belum ada. \*/  
      if(seedResep())ch=true;  
    }  
    if((S.mig\|\|0)\<8){  
      /\* koreksi resep (Paket F): hanya dokumen yang masih sama dengan isian bawaan \*/  
      if(applyResepFix())ch=true;  
    }  
    if((S.mig\|\|0)\<9){  
      /\* Paket H: item maintenance baru, tugas checklist baru, dua jenis pastry baru \*/  
      if(seedH())ch=true;  
    }  
    S.mig=MIG;persist();return true;  
  }

  /\* \---------- akses data \---------- \*/  
  function byO(a,b){return (a.o-b.o)\|\|(a.id\<b.id?-1:a.id\>b.id?1:0)}  
  function inRange(x,D){return (\!x.from\|\|x.from\<=D)&&(\!x.to\|\|D\<x.to)}  
  function staffList(all){return Object.keys(S.staff).map(function(id){return S.staff\[id\];}).filter(function(x){return all\|\|\!x.off;}).sort(byO)}  
  function nameOf(uid){var s=S.staff\[uid\];return s?s.n:(uid\|\|'')}  
  var ARCD={};  
  function dayOf(D){return S.days\[D\]\|\|ARCD\[D\]\|\|null}  
  function ensureDay(D){return S.days\[D\]\|\|(S.days\[D\]=emptyDay())}  
  function planOf(D){var d=dayOf(D);return d&\&d.pl?d.pl:null}  
  function shiftsOf(tp,ar){  
    if(ar==='pri')return tp==='op'?\['pg'\]:\['sr'\];  
    if(tp==='op'\|\|tp==='cp')return \['pg'\];  
    if(tp==='sw'\|\|tp==='cl')return \['sr'\];  
    return \['pg','sr'\];  
  }  
  function taskDay(){return true}  
  /\* definisi sesi (area x tahap) yang berlaku untuk hari D, shift s \*/  
  /\* batas kirim: telat hanya ditandai di raport, tidak menggagalkan hari tuntas \*/  
  function dlOf(tp,ar,sh){  
    if(sh==='pg'&&(tp==='op'\|\|tp==='bk'))return T('op');  
    if(tp==='cp'\|\|(tp==='tk'&\&sh==='pg')\|\|(tp==='bk'&\&sh==='sr'))return T('ce');  
    if(tp==='sw')return T('se');  
    if(tp==='cl'\|\|(tp==='tk'&\&sh==='sr'))return T('cx');  
    return '';  
  }  
  /\* jendela tahap (menit hari bisnis): dibuka untuk staf, dan batas shift \*/  
  function stStart(tp,sh){  
    if(sh==='pg'){if(tp==='op'\|\|tp==='bk')return minOf(T('os'));if(tp==='cp')return minOf(T('cp'));if(tp==='tk')return minOf(T('sw'));return 0;}  
    if(tp==='sw'\|\|tp==='bk')return minOf(T('sw'));  
    if(tp==='cl')return bizMin(T('cs'));  
    if(tp==='tk')return bizMin(T('cl'));  
    return 0;  
  }  
  function shiftLockMin(sh){return sh==='pg'?minOf(T('lk')):bizMin(T('cx'));}  
  function dlMin(dl){return dl==='24:00'?1440:bizMin(dl)}  
  function sessionDefs(D,s){  
    var map={};  
    Object.keys(S.tasks).forEach(function(id){  
      var t=S.tasks\[id\];if(\!inRange(t,D)\|\|\!taskDay(t,D))return;  
      if(shiftsOf(t.tp,t.ar).indexOf(s)\<0)return;  
      var tp=t.ar==='pri'?'pri':(t.tp==='ru'?'ru':t.tp),ar=t.ar==='pri'?'pri':(t.tp==='ru'?'all':t.ar);  
      var key=s+'\|'+tp+'\|'+ar;  
      var d=map\[key\]\|\|(map\[key\]={key:key,sh:s,tp:tp,ar:ar,tasks:\[\],dl:dlOf(tp,ar,s)});  
      d.tasks.push(t);  
    });  
    var arr=Object.keys(map).map(function(k){return map\[k\];});  
    arr.forEach(function(d){d.tasks.sort(byO);});  
    arr.sort(function(a,b){return (TH\[a.tp\].i-TH\[b.tp\].i)\|\|((a.ar==='all'?-1:AR\[a.ar\].i)-(b.ar==='all'?-1:AR\[b.ar\].i));});  
    return arr;  
  }  
  function sesKey(def,uid){return def.tp==='pri'?def.key+'\|'+uid:def.key}  
  function sesOf(D,key){var d=dayOf(D);return (d&\&d.ses\[key\])\|\|null}  
  /\* entri efektif \*/  
  function enKey(s,t,uid){return t.ar==='pri'?s+'\|'+t.id+'\|'+uid:s+'\|'+t.id}  
  function enOf(D,s,t,uid){  
    var d=dayOf(D);if(\!d)return null;  
    var e=d.en\[enKey(s,t,uid)\];return (e&\&e.s)?e:null;  
  }  
  function counts(D,def,uid){  
    var c={total:def.tasks.length,done:0,no:0,pend:0,cicil:0};  
    def.tasks.forEach(function(t){  
      var e=enOf(D,def.sh,t,uid);  
      if(\!e)c.pend++;else if(e.s==='o'){c.done++;if(e.cicil)c.cicil++;}else c.no++;  
    });  
    return c;  
  }  
  /\* status sesi \*/  
  function sstat(ses,def){  
    if(\!ses\|\|\!ses.own)return 'belum';  
    if(def&&(def.tp==='pri'\|\|def.tp==='ru'))return ses.sb?'setuju':'kerja';  
    if(ses.ap&\&ses.ap.res==='ok'&\&ses.sb)return 'setuju';  
    if(ses.ap&\&ses.ap.res==='ret')return 'kembali';  
    if(ses.sb)return 'ajukan';  
    return 'kerja';  
  }  
  var STL={belum:'Belum',kerja:'Dikerjakan',ajukan:'Menunggu approval',setuju:'Disetujui',kembali:'Dikembalikan'};  
  function stLabel(st,def){if(def&&(def.tp==='pri'\|\|def.tp==='ru')&\&st==='setuju')return 'Selesai';return STL\[st\]}

  /\* absen \*/  
  function attKey(uid,s){return uid+'\|'+s}  
  function attOf(D,uid,s){var d=dayOf(D);return d&\&d.att\[attKey(uid,s)\]\|\|null}  
  /\* absen yang sah: bukan pengajuan lanjut shift yang belum disetujui atau ditolak \*/  
  function attOk(a){return \!\!a&&\!a.x&&(\!a.rq\|\|a.rq==='ok');}  
  function presence(D,s){var d=dayOf(D);if(\!d)return \[\];return Object.keys(d.att).map(function(k){return d.att\[k\];}).filter(function(a){return a.sh===s&\&attOk(a);});}  
  function headOn(D,s){return presence(D,s).filter(function(a){return (a.ps==='hb'\|\|a.ps==='hp')&&\!a.b;});}  
  function myAtt(D,uid){  
    var d=dayOf(D);if(\!d)return \[\];  
    return SHIFTS.map(function(s){return d.att\[attKey(uid,s.id)\];}).filter(attOk);  
  }  
  /\* pengajuan lanjut shift (belum disetujui) milik uid \*/  
  function myReq(D,uid){var a=attOf(D,uid,'sr');return (a&\&a.rq==='p')?a:null;}  
  function myRejected(D,uid){var a=attOf(D,uid,'sr');return (a&\&a.rq==='no')?a:null;}  
  /\* telat masuk: lewat jam masuk pilihannya ditambah toleransi. Yang otomatis (middle ke sore) dan lanjut shift tidak dihitung. \*/  
  function attLate(a){  
    if(\!a\|\|\!a.a\|\|a.au\|\|a.rq==='ok')return false;  
    var j=JKM\[a.jk\]\|\|JKM\[a.sh\];return bizMin(a.a)\>minOf(j.s)+NN('tl');  
  }  
  /\* jam kerja yang paling dekat dengan jam sekarang sebagai pilihan awal \*/  
  function curJkGuess(){  
    var m=nowBiz(),best='pg',bd=1e9;  
    JK.forEach(function(j){var st=minOf(j.s),d=Math.abs(m-st);if(m\>=st-30&\&d\<bd){bd=d;best=j.id;}});  
    return best;  
  }  
  function jkOpens(j){return minOf(j.s)-30;}  
  function posAllowed(u,s,D){  
    var out=\['br','rn','ks'\];  
    if(u.lv==='head'\|\|u.ad)out.unshift('hb');  
    if(u.hd&&\!u.ad&\&u.lv\!=='head'){var heads=headOn(D,s).filter(function(a){return a.uid\!==u.id;});if(\!heads.length)out.unshift('hp');}  
    return out;  
  }

  /\* \---------- menulis \---------- \*/  
  function setAtt(D,uid,s,patch){  
    var d=ensureDay(D),k=attKey(uid,s),cur=d.att\[k\]\|\|{uid:uid,sh:s,ps:'br',a:'',b:'',u:0};  
    var n=cp(cur);for(var f in patch)if(own(patch,f))n\[f\]=patch\[f\];n.u=now();d.att\[k\]=cleanAtt(n)\|\|n;persist();  
  }  
  /\* absen masuk menurut jam kerja. Middle yang masuk sebelum 15.00 tercatat pagi dulu, lalu otomatis sore. \*/  
  function doAbsen(D,uid,jk,ps,pa){  
    var j=JKM\[jk\]\|\|JKM.pg,sh=j.sh;  
    if((jk==='m1'\|\|jk==='m2')&\&nowBiz()\>=15\*60)sh='sr';  
    var old=attOf(D,uid,sh);  
    /\* masuk lagi ke shift yang tadi sudah diakhiri: jam masuk aslinya dipertahankan \*/  
    if(old&\&attOk(old)&\&old.b&\&old.a)setAtt(D,uid,sh,{ps:ps,jk:jk,b:'',pa:pa\|\|old.pa\|\|'',lp:0});  
    else setAtt(D,uid,sh,{ps:ps,jk:jk,a:clockT(),b:'',pa:pa\|\|'',rq:'',au:0,lp:0,x:0,rs:'',re:'',ov:0});  
    return sh;  
  }  
  /\* batal absen masuk (salah shift): ditandai batal, bukan dihapus, supaya ikut tersinkron ke perangkat lain \*/  
  function cancelAtt(D,uid,sh){  
    setAtt(D,uid,sh,{x:1,b:'',rq:''});  
    var d=dayOf(D),k=sh+'\|pri\|pri\|'+uid;  
    if(d&\&d.ses\[k\]&\&d.ses\[k\].own)setSes(D,k,{own:'',a:'',sb:'',hp:\[\]});  
  }  
  /\* middle: mulai jendela Switch otomatis masuk operasional sore (tanpa approval) \*/  
  function midAuto(D,uid){  
    var pg=attOf(D,uid,'pg');  
    if(\!pg\|\|\!attOk(pg)\|\|pg.b\|\|(pg.jk\!=='m1'&\&pg.jk\!=='m2')\|\|attOf(D,uid,'sr'))return false;  
    if(nowBiz()\<minOf(T('sw')))return false;  
    setAtt(D,uid,'sr',{ps:pg.ps,jk:pg.jk,a:'15:00',b:'',pa:pg.pa,au:1,rq:''});  
    setAtt(D,uid,'pg',{b:'15:00'});  
    return true;  
  }  
  /\* staf pagi yang lupa absen pulang: otomatis tercatat pulang saat shift pagi dikunci \*/  
  function autoPulang(D,uid){  
    var pg=attOf(D,uid,'pg');  
    if(\!pg\|\|\!attOk(pg)\|\|pg.b\|\|\!pg.a\|\|pg.jk==='m1'\|\|pg.jk==='m2')return false;  
    if(D===today()&\&nowBiz()\<minOf(T('lk')))return false;  
    if(myReq(D,uid))return false;   // pengajuan lanjut masih menunggu head  
    setAtt(D,uid,'pg',{b:T('lk'),lp:1});return true;  
  }  
  /\* lanjut shift pagi ke sore: diajukan staf, disetujui head atau admin \*/  
  function canLanjut(D,uid){  
    var pg=attOf(D,uid,'pg');  
    var sr0=attOf(D,uid,'sr');  
    if(\!(pg&\&attOk(pg)&\&pg.jk\!=='m1'&\&pg.jk\!=='m2'&&\!pg.lp&&(\!sr0\|\|sr0.rq==='no')))return false;  
    /\* diajukan dari mulai Switch sampai batas kunci shift pagi (16.00) \*/  
    return nowBiz()\>=minOf(T('sw'))&\&nowBiz()\<shiftLockMin('pg');  
  }  
  function reqLanjut(D,uid){  
    var pg=attOf(D,uid,'pg');if(\!pg)return;  
    setAtt(D,uid,'sr',{ps:pg.ps,jk:'pg',a:'',b:'',pa:pg.pa,rq:'p',ap:'',sf:0,au:0});  
  }  
  function decideLanjut(D,uid,ok,by,self){  
    var sr=attOf(D,uid,'sr');if(\!sr\|\|sr.rq\!=='p')return;  
    if(\!ok){setAtt(D,uid,'sr',{rq:'no',ap:by});return;}  
    setAtt(D,uid,'sr',{rq:'ok',a:clockT(),ap:by,sf:self?1:0});  
    var pg=attOf(D,uid,'pg');if(pg&&\!pg.b)setAtt(D,uid,'pg',{b:clockT()});  
  }  
  /\* istirahat: jatah sekali per orang per shift sore, ada yang jaga bar \*/  
  function barPos(a){return a.ps==='hb'\|\|a.ps==='hp'\|\|a.ps==='br';}  
  function resting(a){return \!\!(a.rs&&\!a.re);}  
  function restMin(a){return a.rs?(a.re?bizMin(a.re):nowBiz())-bizMin(a.rs):0;}  
  function barStandby(D,exceptUid){  
    return presence(D,'sr').filter(function(a){return a.uid\!==exceptUid&&\!a.b&\&barPos(a)&&\!resting(a);}).length;  
  }  
  /\* alasan nggak bisa mulai istirahat ('' \= boleh) \*/  
  function restBlock(D,a){  
    if(\!a\|\|a.b\|\|\!attOk(a))return 'Absen sore dulu.';  
    if(a.rs)return 'Jatah istirahat sudah dipakai.';  
    if(nowBiz()\<bizMin(T('rs')))return 'Istirahat dibuka jam '+hmDot(bizMin(T('rs')))+'.';  
    if(barPos(a)&\&barStandby(D,a.uid)\<1)return 'Harus ada 1 orang jaga di bar. Tunggu rekan bar selesai istirahat.';  
    return '';  
  }  
  function startRest(D,uid,override){  
    var a=attOf(D,uid,'sr');if(\!a)return false;  
    if(\!override&\&restBlock(D,a))return false;  
    setAtt(D,uid,'sr',{rs:clockT(),re:'',ov:override&\&restBlock(D,a)?1:0});return true;  
  }  
  function endRest(D,uid){var a=attOf(D,uid,'sr');if(\!a\|\|\!a.rs\|\|a.re)return;setAtt(D,uid,'sr',{re:clockT()});}  
  function setSes(D,key,patch){  
    var d=ensureDay(D),cur=d.ses\[key\]\|\|{own:'',hp:\[\],a:'',sb:'',lt:0,ea:0,rc:0,ap:null,u:0};  
    var n=cp(cur);for(var f in patch)if(own(patch,f))n\[f\]=patch\[f\];n.u=now();n=cleanSes(n)\|\|n;d.ses\[key\]=n;persist();return n;  
  }  
  function setEn(D,s,t,patch,uid){  
    var d=ensureDay(D),k=enKey(s,t,uid),cur=d.en\[k\]\|\|{s:'',w:'',b:'',a:'',u:0};  
    var n=cp(cur);for(var f in patch)if(own(patch,f))n\[f\]=patch\[f\];  
    n.b=uid;if((patch.s==='o'\|\|patch.s==='n')&\&cur.s\!==patch.s)n.a=clockT();  
    if(patch.s==='')n.a='';  
    n.u=now();n=cleanEn(n)\|\|n;d.en\[k\]=n;persist();return n;  
  }  
  function setHo(D,s,patch){  
    var d=ensureDay(D),cur=d.ho\[s\]\|\|{hd:'',st:'',al:'',ps:'',pn:'',gr:'',mc:'',bn:'',qi:'',pa:'',ha:'',by:'',u:0};  
    var n=cp(cur);for(var f in patch)if(own(patch,f))n\[f\]=patch\[f\];n.u=now();d.ho\[s\]=cleanHo(n)\|\|n;persist();  
  }  
  function setCfg(patch){  
    var c=cp(S.cfg\|\|{u:0});for(var f in patch)if(own(patch,f))c\[f\]=patch\[f\];c.u=now();S.cfg=cleanCfg(c);persist();  
  }  
  /\* urutan tahap menurut jam: tahap yang paling cocok dengan jam sekarang diperiksa dulu \*/  
  function stageOrder(shift,area){  
    var m=nowBiz();  
    if(area==='ksr'){  
      if(shift==='pg')return m\<minOf(T('sw'))?\['bk','tk'\]:\['tk','bk'\];  
      return m\<bizMin(T('cl'))?\['bk','tk'\]:\['tk','bk'\];  
    }  
    var tail=\['bk','tk'\];  
    if(shift==='pg')return (m\<minOf(T('cp'))?\['op','cp','ru'\]:\['cp','op','ru'\]).concat(tail);  
    return (m\<bizMin(T('cs'))?\['sw','cl','ru'\]:\['cl','sw','ru'\]).concat(tail);  
  }  
  /\* pilih area sesi yang paling cocok: tahap menurut jam, yang belum disetujui dulu; area opsional (QR) \*/  
  function pickDef(D,shift,uid,area){  
    var all=sessionDefs(D,shift).filter(function(d){return d.tp\!=='pri'&&(area?d.ar===area:d.ar\!=='ksr');});  
    var ord=stageOrder(shift,area),first=null;  
    for(var i=0;i\<ord.length;i++){  
      var defs=all.filter(function(d){return d.tp===ord\[i\];});  
      if(\!defs.length)continue;  
      if(\!first)first=defs\[0\];  
      if(area\!=='ksr')return defs\[0\];  
      if(\!defs.every(function(d){return sstat(sesOf(D,sesKey(d,uid)),d)==='setuju';}))return defs\[0\];  
    }  
    return first;  
  }  
  function setPl(D,patch){  
    var d=ensureDay(D),cur=d.pl\|\|{x:0,n:'',u:0},n=cp(cur);for(var f in patch)if(own(patch,f))n\[f\]=patch\[f\];n.u=now();d.pl=cleanPl(n)\|\|n;persist();  
  }

  /\* \---------- konfigurasi turunan \---------- \*/  
  function itemsOf(ar){var c=S.cfg&\&S.cfg.items;return (c&\&own(c,ar)&\&Array.isArray(c\[ar\]))?c\[ar\]:(DEF\_ITEMS\[ar\]\|\|\[\]);}  
  function SUPS(){return (S.cfg&\&S.cfg.sup)\|\|DEF\_SUP;}  
  function PREPS(){return (S.cfg&\&S.cfg.prep)\|\|DEF\_PREP;}  
  /\* satuan, minimum, dan kebutuhan stok bahan prepare dan bahan tambahan.  
     mn \= minimum (0 \= tanpa minimum), un \= satuan (kosong \= batch), ex \= 1 untuk bahan tambahan (bukan prepare buatan sendiri) \*/  
  function prepUn(p){return (p&\&p.un)\|\|'batch';}  
  function skNeeds(e){  
    var out=\[\];if(\!e\|\|\!e.v)return out;  
    PREPS().forEach(function(p){  
      if(\!own(e.v,p.id))return;  
      var v=e.v\[p.id\],mn=p.mn\|\|0;  
      if(mn\>0&\&v\<mn)out.push({id:p.id,n:p.n,un:prepUn(p),ex:p.ex?1:0,v:v,mn:mn,need:mn-v,habis:v===0});  
      else if(mn===0&\&v===0)out.push({id:p.id,n:p.n,un:prepUn(p),ex:p.ex?1:0,v:0,mn:0,need:0,habis:true});  
    });  
    out.sort(function(a,b){return ((b.habis?1:0)-(a.habis?1:0))\|\|(b.need-a.need)\|\|(a.n\<b.n?-1:a.n\>b.n?1:0);});  
    return out;  
  }  
  function skNeedText(x){return x.habis?(x.need\>0?x.n+' habis, kurang '+x.need+' '+x.un:x.n+' habis'):x.n+' kurang '+x.need+' '+x.un;}  
  /\* catatan stok closing yang menjadi bahan kerja shift sh pada tanggal D: pagi memakai closing malam kemarin, sore memakai closing pagi \*/  
  function skFor(D,sh){return sh==='pg'?skOf(addDays(D,-1),'cl'):skOf(D,'cp');}  
  function skNowSh(){return nowBiz()\<minOf('15:00')?'pg':'sr';}  
  function ronOf(ar){var c=S.cfg&\&S.cfg.ron;var r=(c&\&own(c,ar))?c\[ar\]:(own(DEF\_RON,ar)?DEF\_RON\[ar\]:null);return (r&&((r.t&\&r.t.length)\|\|r.mn))?r:null;}  
  /\* area tanpa jam tetap tapi punya minimal cek per shift (Bar) \*/  
  function flexOf(ar){var r=ronOf(ar);return (r&&\!(r.t&\&r.t.length)&\&r.mn)?r:null;}  
  function idn(){return Date.now().toString(36)+Math.floor(Math.random()\*46656).toString(36);}

  /\* \---------- kasir \---------- \*/  
  function kcKey(s,tp){return s+'\|'+tp}  
  function kcOf(D,s,tp){var d=dayOf(D);return (d&\&d.kc\[kcKey(s,tp)\])\|\|null}  
  function setKc(D,s,tp,patch){  
    var d=ensureDay(D),k=kcKey(s,tp),cur=d.kc\[k\]\|\|{u:0};  
    var n=cp(cur);for(var f in patch)if(own(patch,f))n\[f\]=patch\[f\];n.u=now();n=cleanKc(n)\|\|n;d.kc\[k\]=n;persist();if(tp==='tk'){try{stSyncKc(D,s,n);}catch(e){}}return n;  
  }  
  function numOr0(v){return typeof v==='number'?v:0}  
  /\* tinjauan selisih kasir: sah hanya kalau angka selisih sama dengan saat ditinjau \*/  
  function kasRevOk(k,c){return \!\!(k&\&k.rb&\&c&\&c.selisih\!=null&\&c.selisih\!==0&\&k.rs===c.selisih);}  
  /\* hitung otomatis laporan tutup kasir. selisih \= setoran tunai dikurangi (tunai penjualan dikurangi pembelian) \*/  
  function kasCalc(k){  
    k=k\|\|{};  
    var md=(typeof k.md==='number')?k.md:MODAL(),tn=numOr0(k.tn),ed=numOr0(k.ed),qr=numOr0(k.qr);  
    var bl=0;(k.bl\|\|\[\]).forEach(function(x){bl+=numOr0(x.v);});  
    var has=(typeof k.fz==='number');  
    return {md:md,tn:tn,ed:ed,qr:qr,settle:ed+qr,bl:bl,cp:numOr0(k.cp),tg:numOr0(k.tg),  
      setoran:has?k.fz-md:null,selisih:has?(k.fz-md)-(tn-bl):null,harus:md+tn-bl,fz:has?k.fz:null};  
  }  
  /\* penanggung jawab kasir: yang absen dengan posisi Kasir dan belum pulang \*/  
  function kasirPic(D,s){return presence(D,s).filter(function(a){return a.ps==='ks'&&\!a.b;}).map(function(a){return a.uid;});}  
  /\* jumlah total sisa/restock: dari rincian per jenis kalau ada, kalau tidak dari satu angka, kalau tidak dari angka di depan teks lama ("6 pcs") \*/  
  function spSum(m){var ks=Object.keys(m\|\|{}),t=0;ks.forEach(function(k){t+=m\[k\];});return ks.length?t:null;}  
  function spTotal(x){  
    if(\!x)return null;  
    var t=spSum(x.j);if(t\!==null)return t;  
    if(typeof x.n==='number')return x.n;  
    var m=/^\\s\*(\\d+)/.exec(x.s\|\|'');return m?parseInt(m\[1\],10):null;  
  }  
  function jslug(n){return slug(n)}  
  function supStatus(sup,D){  
    var ev=stSorted(sup).filter(function(x){return x.e.d\<=D;}),last='';  
    ev.forEach(function(x){if(x.e.t==='in'&\&x.e.d\>last)last=x.e.d;});  
    var nw=stNow(sup,ev);  
    var r={last:last,next:'',ago:null,due:false,over:0,stok:nw.nt\|\|'',stokD:nw.cn?nw.cn.d:'',stokN:nw.total,stokJ:nw.vec,stokSh:(nw.cn&\&nw.cn.sh)\|\|'',stokSrc:(nw.cn&\&nw.cn.src)\|\|''};  
    if(last){r.next=addDays(last,sup.iv);r.ago=diffDays(last,D);r.due=D\>=r.next;r.over=diffDays(r.next,D);}  
    return r;  
  }  
  /\* tingkat stok: g aman, o menipis (di bawah ambang), r habis, n belum ada angka \*/  
  function supLevel(u,st){  
    var n=st.stokN;if(n===null\|\|n===undefined)return 'n';  
    if(n\<=0)return 'r';  
    return n\<(typeof u.mn==='number'?u.mn:4)?'o':'g';  
  }  
  function supJenisLines(u,x){  
    var out=\[\];(u.jn\|\|\[\]).forEach(function(nm){var v=x&\&x.j?x.j\[jslug(nm)\]:undefined;if(v\!==undefined)out.push({n:nm,v:v});});return out;  
  }  
  function rp(n){var neg=n\<0;n=Math.abs(Math.round(n));var t=String(n).replace(/\\B(?=(\\d{3})+(?\!\\d))/g,'.');return (neg?'-':'')+'Rp'+t;}  
  function nc(n){var neg=n\<0;n=Math.abs(Math.round(n));return (neg?'-':'')+String(n).replace(/\\B(?=(\\d{3})+(?\!\\d))/g,',');}  
  /\* teks laporan tutup kasir untuk grup WhatsApp \*/  
  function kasText(D,s,kk){  
    var k=kk\|\|kcOf(D,s,'tk'),c=kasCalc(k),ses=sesOf(D,s+'\|tk\|ksr'),owner=ses&\&ses.own?nameOf(ses.own):'';  
    var dd=parse(D),tgl=pad(dd.getDate())+'/'+pad(dd.getMonth()+1);  
    var z=function(n){return n?nc(n):'-'};  
    var L=\['Tanggal '+tgl,'Shift '+SH\[s\].label.toLowerCase()+(owner?' ( '+owner+' )':''),'Modal \= '+nc(c.md),'',  
      'Tunai \= '+nc(c.tn),'Edc \= '+nc(c.ed),'Qris \= '+nc(c.qr),'Settlement \= '+nc(c.settle),'',  
      'Compliment \= '+z(c.cp),'Tagihan \= '+z(c.tg),'',  
      'Setoran Tunai \= '+(c.setoran==null?'-':nc(c.setoran)),'Selisih \= '+((c.selisih==null\|\|c.selisih===0)?'-':nc(c.selisih))\];  
    if(k&\&k.bl&\&k.bl.length){L.push('','Pembelian operasional:');k.bl.forEach(function(x){L.push('- '+x.n+' \= '+nc(x.v));});}  
    if(k&\&k.pk)L.push('','Pecahan kembalian \= '+(k.pk==='ok'?'aman':'perlu tukar'));  
    if(k&\&k.nt)L.push('Catatan \= '+k.nt);  
    var sp=\[\];SUPS().forEach(function(u){var x=k&\&k.sp&\&k.sp\[u.id\];if(\!x)return;  
      var tot=spTotal(x),un=u.un\|\|'pcs',lab=(u.k\|\|u.n).toLowerCase()+' ('+u.n+')';  
      if(x.r\|\|x.s\|\|tot\!==null){  
        sp.push('Sisa '+lab+' \= '+(tot===null?(x.s\|\|'-'):tot+' '+un)+(x.r?' (restock datang hari ini)':'')+(x.s&\&tot\!==null&&\!/^\\s\*\\d+\\s\*(pcs\|porsi)?\\s\*\$/i.test(x.s)?' ('+x.s+')':''));  
        supJenisLines(u,x).forEach(function(q){sp.push('- '+q.n.toLowerCase()+' '+q.v);});  
      }  
      \[\['rj','Restock'\],\['tj','Return'\]\].forEach(function(f){  
        var m=x\[f\[0\]\],t=spSum(m);if(t===null)return;  
        sp.push(f\[1\]+' '+lab+(f\[0\]==='rj'&\&x.bt?' '+x.bt:'')+' \= '+t+' '+un);  
        (u.jn\|\|\[\]).forEach(function(nm){var v=m\[jslug(nm)\];if(v)sp.push('- '+nm.toLowerCase()+' '+v);});  
      });  
    });  
    if(sp.length){L.push('');sp.forEach(function(x){L.push(x);});}  
    return L.join('\\n');  
  }

  /\* \---------- refill (non baku) \---------- \*/  
  function rfKey(s,ar,n){return s+'\|'+ar+'\|'+slug(n)}  
  function rfOf(D,s,ar,n){var d=dayOf(D),e=d&\&d.rf\[rfKey(s,ar,n)\];return (e&\&e.s)?e:null}  
  function rcKey(s,ar,tp){return s+'\|'+ar+'\|'+tp}  
  function rcOf(D,s,ar,tp){var d=dayOf(D),e=d&\&d.rc\[rcKey(s,ar,tp)\];return (e&\&e.s)?e:null}  
  function setRf(D,s,ar,n,on,uid){  
    var d=ensureDay(D);d.rf\[rfKey(s,ar,n)\]={s:on?1:0,n:str(n,40),b:uid,a:on?clockT():'',u:now()};persist();  
  }  
  function setRc(D,s,ar,tp,on,uid){  
    var d=ensureDay(D);d.rc\[rcKey(s,ar,tp)\]={s:on?1:0,b:uid,a:on?clockT():'',u:now()};persist();  
  }  
  /\* area dan tahap ini wajib "Sudah cek refill" sebelum kirim approval? \*/  
  function needRefill(def){  
    if(def.tp==='pri'\|\|def.tp==='ru'\|\|def.tp==='bk'\|\|def.tp==='tk')return false;  
    if(def.tp==='cp')return false;  
    return itemsOf(def.ar).length\>0;  
  }  
  function rfList(D,s,ar){  
    var d=dayOf(D),out=\[\];if(\!d)return out;  
    Object.keys(d.rf).forEach(function(k){if(k.indexOf(s+'\|'+ar+'\|')\!==0)return;var e=d.rf\[k\];if(e.s)out.push(e);});  
    return out.sort(function(a,b){return (a.a\<b.a)?-1:(a.a\>b.a?1:0);});  
  }

  /\* \---------- prepare \---------- \*/  
  function ppList(D,s){  
    var d=dayOf(D),out=\[\];if(\!d)return out;  
    Object.keys(d.pp).forEach(function(k){if(s&\&k.indexOf(s+'\|')\!==0)return;var e=d.pp\[k\];if(\!e.x)out.push({key:k,e:e,sh:k.split('\|')\[0\]});});  
    return out.sort(function(a,b){return (a.e.a\<b.e.a)?-1:(a.e.a\>b.e.a?1:(a.key\<b.key?-1:1));});  
  }  
  function addPp(D,s,v,uid){  
    var d=ensureDay(D),id=s+'\|'+idn();  
    d.pp\[id\]=cleanPp({it:v.it,n:v.n,q:v.q,tg:v.tg,ex:v.ex,bt:v.bt,nt:v.nt,b:uid,a:clockT(),u:now()});persist();  
  }  
  function delPp(D,key){var d=ensureDay(D),e=d.pp\[key\];if(\!e)return;var c=cp(e);c.x=1;c.u=now();d.pp\[key\]=c;persist();}  
  function pcOf(D,s){var d=dayOf(D),e=d&\&d.rc\['pc\|'+s\];return (e&\&e.s)?e:null}  
  function setPc(D,s,on,uid){var d=ensureDay(D);d.rc\['pc\|'+s\]={s:on?1:0,b:uid,a:on?clockT():'',u:now()};persist();}  
  /\* target prepare (mis. Kamis dan Minggu): bahan yang harinya cocok, selesai sebelum jam 10.00 \*/  
  var PREP\_TARGET='10:00';  
  function prepTarget(D){  
    var w=String(wday(D));return PREPS().filter(function(p){return \!p.ex&\&p.dy&\&p.dy.indexOf(w)\>=0;});  
  }  
  function prepTargetDone(D){  
    var tg=prepTarget(D),done={};  
    ppList(D,'').forEach(function(x){if(x.e.it&\&x.e.a&\&bizMin(x.e.a)\<=minOf(PREP\_TARGET))done\[x.e.it\]=1;});  
    var n=0;tg.forEach(function(p){if(done\[p.id\])n++;});  
    return {total:tg.length,done:n,ids:done};  
  }

  /\* \---------- cek keliling (dulu ronde) \---------- \*/  
  function rnKey(ar,t){return ar+'\|'+t.replace(':','')}  
  function rnOf(D,ar,t){var d=dayOf(D);return (d&\&d.rn\[rnKey(ar,t)\])\|\|null}  
  function setRn(D,ar,t,patch){  
    var d=ensureDay(D),k=rnKey(ar,t),cur=d.rn\[k\]\|\|{r:'ok',is:\[\],nt:'',sl:t,b:'',a:'',lt:0,fx:0,fb:'',fa:'',u:0};  
    var n=cp(cur);for(var f in patch)if(own(patch,f))n\[f\]=patch\[f\];n.sl=t;n.u=now();n=cleanRn(n)\|\|n;d.rn\[k\]=n;persist();return n;  
  }  
  var RON\_AREAS=\['bar','gst','km','dpr','hlm'\];  
  function slotShift(t){return bizMin(t)\<15\*60?'pg':'sr'}  
  /\* semua slot cek keliling hari D. Status menurut jam (hanya hari ini):  
     soon \= belum jamnya, open \= tepat waktu, late \= telat tapi masih bisa diisi, missed \= tidak dicek \*/  
  function ronSlots(D){  
    var out=\[\],isToday=(D===today()),nm=nowBiz(),seen={},d=dayOf(D),kw=NN('kw'),kt=NN('kt');  
    RON\_AREAS.forEach(function(ar){  
      var r=ronOf(ar);if(\!r\|\|\!r.t)return;  
      r.t.forEach(function(t){  
        seen\[rnKey(ar,t)\]=1;  
        var e=rnOf(D,ar,t),m=bizMin(t),st;  
        if(e)st='done';  
        else if(\!isToday)st='missed';  
        else if(nm\<m)st='soon';  
        else if(nm\<=m+kw)st='open';  
        else if(nm\<=m+kt)st='late';  
        else st='missed';  
        out.push({ar:ar,t:t,sh:slotShift(t),e:e,st:st,hd:\!\!r.hd,m:m,flex:false});  
      });  
    });  
    /\* catatan di luar jadwal: Bar fleksibel atau jam lama yang sudah diganti \*/  
    if(d)Object.keys(d.rn).forEach(function(k){  
      if(seen\[k\])return;var e=d.rn\[k\],ar=k.split('\|')\[0\];if(\!own(AR,ar)\|\|\!e.sl)return;  
      var r=ronOf(ar);  
      out.push({ar:ar,t:e.sl,sh:slotShift(e.sl),e:e,st:'done',hd:\!\!(r&\&r.hd),m:bizMin(e.sl),flex:true});  
    });  
    out.sort(function(a,b){return a.m-b.m\|\|(AR\[a.ar\].i-AR\[b.ar\].i);});  
    return out;  
  }  
  /\* satu baris per jam keliling: gabungan semua area yang ikut jam itu \*/  
  function kelTimes(D){  
    var map={},list=\[\];  
    ronSlots(D).filter(function(x){return \!x.flex;}).forEach(function(x){  
      var g=map\[x.t\]\|\|(map\[x.t\]={t:x.t,m:x.m,sh:x.sh,slots:\[\],done:0,total:0});  
      g.slots.push(x);g.total++;if(x.e)g.done++;  
    });  
    var nm=nowBiz(),isToday=(D===today());  
    Object.keys(map).forEach(function(t){  
      var g=map\[t\],st;  
      var open=g.slots.some(function(x){return \!x.e&\&x.st==='open';}),late=g.slots.some(function(x){return \!x.e&\&x.st==='late';});  
      if(g.done===g.total)st='done';else if(open)st='open';else if(late)st='late';else if(isToday&\&nm\<g.m)st='soon';else st='missed';  
      g.st=st;list.push(g);  
    });  
    list.sort(function(a,b){return a.m-b.m;});  
    return list;  
  }  
  function kelNo(D,t){var l=kelTimes(D),n=0;l.forEach(function(g,i){if(g.t===t)n=i+1;});return n;}  
  /\* Cek Bar (tanpa jam tetap): berapa kali head sudah cek di shift ini \*/  
  function flexCount(D,ar,sh){  
    var d=dayOf(D),n=0;if(\!d)return 0;  
    Object.keys(d.rn).forEach(function(k){if(k.indexOf(ar+'\|')\!==0)return;var e=d.rn\[k\];if(e.sl&\&slotShift(e.sl)===sh)n++;});  
    return n;  
  }

  /\* \---------- statistik \---------- \*/  
  /\* semua sesi dihitung untuk skor shift \*/  
  function scored(){return true}  
  function shiftActive(D,s){  
    var p=planOf(D);if(p&\&p.x)return false;  
    var d=dayOf(D);if(\!d)return false;  
    var any=false;Object.keys(d.att).forEach(function(k){if(d.att\[k\].sh===s&\&attOk(d.att\[k\]))any=true;});  
    if(\!any)Object.keys(d.ses).forEach(function(k){if(k.indexOf(s+'\|')===0&\&d.ses\[k\].own)any=true;});  
    return any;  
  }  
  /\* semua sesi nyata (termasuk pribadi per orang) untuk shift \*/  
  function sessionsFor(D,s){  
    var defs=sessionDefs(D,s),out=\[\],d=dayOf(D);  
    defs.forEach(function(def){  
      if(def.tp==='pri'){  
        var any=false;  
        if(d)Object.keys(d.ses).forEach(function(k){if(k.indexOf(def.key+'\|')===0&\&d.ses\[k\].own){any=true;out.push({def:def,key:k,uid:k.slice(def.key.length+1),ses:d.ses\[k\]});}});  
        if(\!any)presence(D,s).forEach(function(a){var k=def.key+'\|'+a.uid;if(\!d\|\|\!d.ses\[k\])out.push({def:def,key:k,uid:a.uid,ses:null});});  
      }else out.push({def:def,key:def.key,uid:'',ses:sesOf(D,def.key)});  
    });  
    return out;  
  }  
  function sesCounts(D,item){return counts(D,item.def,item.uid)}  
  function dayShiftStats(D,s){  
    var st={sh:s,active:shiftActive(D,s),done:0,total:0,no:0,rows:\[\],late:0,early:0,ret:0,pct:null};  
    if(\!st.active)return st;  
    sessionsFor(D,s).forEach(function(it){  
      var c=sesCounts(D,it),ses=it.ses,stt=sstat(ses,it.def);  
      var row={item:it,c:c,st:stt,ses:ses,scored:scored(it.def)};  
      st.rows.push(row);  
      if(row.scored){st.done+=c.done;st.total+=c.total;st.no+=c.no;}  
      if(ses&\&ses.lt)st.late++;  
      if(ses&\&ses.ea)st.early++;  
      if(ses&\&ses.rc)st.ret+=ses.rc;  
    });  
    st.pct=st.total?st.done/st.total:null;  
    return st;  
  }  
  function dayStats(D){  
    var r={date:D,closed:\!\!(planOf(D)&\&planOf(D).x),sh:{},done:0,total:0,pct:null,active:false};  
    SHIFTS.forEach(function(s){var x=dayShiftStats(D,s.id);r.sh\[s.id\]=x;if(x.active){r.active=true;r.done+=x.done;r.total+=x.total;}});  
    r.pct=r.total?r.done/r.total:null;  
    return r;  
  }  
  /\* hari tuntas: tiap shift aktif: semua sesi dihitung disetujui dan semua tugas selesai (telat hanya ditandai) \*/  
  function shiftTuntas(st){  
    if(\!st.active)return null;  
    if(\!st.rows.length)return false;  
    for(var i=0;i\<st.rows.length;i++){  
      var r=st.rows\[i\];if(\!r.scored)continue;  
      if(r.st\!=='setuju')return false;  
      if(r.c.done\!==r.c.total)return false;  
    }  
    return true;  
  }  
  /\* true \= tuntas, false \= ada yang kurang, 'skip' \= libur, null \= belum ada data \*/  
  function dayTuntas(D){  
    var p=planOf(D);if(p&\&p.x)return 'skip';  
    var any=false;  
    for(var i=0;i\<SHIFTS.length;i++){var t=shiftTuntas(dayShiftStats(D,SHIFTS\[i\].id));if(t===false)return false;if(t===true)any=true;}  
    return any?true:null;  
  }  
  function firstDay(){var t=today(),f=t;Object.keys(S.days).forEach(function(d){if(d\<f)f=d;});return f}  
  function streak(){  
    var t=today(),first=firstDay(),best=0,run=0,d;  
    for(d=first;d\<=t;d=addDays(d,1)){  
      var v=dayTuntas(d);  
      if(v===true){run++;if(run\>best)best=run;}else if(v==='skip'){}else{if(d\!==t)run=0;}  
    }  
    var n=0,cur=t;  
    if(dayTuntas(cur)\!==true)cur=addDays(cur,-1);  
    var g=0;  
    while(g++\<800&\&cur\>=first){  
      var v2=dayTuntas(cur);  
      if(v2===true)n++;else if(v2==='skip'){}else break;  
      cur=addDays(cur,-1);  
    }  
    return {now:n,best:Math.max(best,n)};  
  }  
  function areaOk(D,arId){  
    var res=null;  
    for(var i=0;i\<SHIFTS.length;i++){  
      var st=dayShiftStats(D,SHIFTS\[i\].id);if(\!st.active)continue;  
      for(var j=0;j\<st.rows.length;j++){var r=st.rows\[j\];if(r.item.def.ar\!==arId\|\|\!r.scored)continue;  
        if(r.st\!=='setuju'\|\|r.c.done\!==r.c.total)return false;res=true;}  
    }  
    return res;  
  }  
  function areaStreak(arId){  
    var t=today(),first=firstDay(),n=0,cur=t;  
    if(areaOk(cur,arId)\!==true)cur=addDays(cur,-1);  
    var g=0;  
    while(g++\<800&\&cur\>=first){var x=areaOk(cur,arId);if(x===true)n++;else if(x===false)break;cur=addDays(cur,-1);}  
    return n;  
  }

  /\* isi awal knowledge filter (dari dokumen line up). Diedit lewat Perencana, perubahan disimpan sebagai catatan kecil di data. \*/  
  var KB={"beans":\[{"id":"star","n":"Star Blend","fn":"Star Blend (Ethiopia × Costa Rica)","g":"f1","o":"Konga, Yirgacheffe (Ethiopia) × Tarrazú (Costa Rica)","md":"","pr":"Washed × Natural Anaerob","vr":"Heirloom × Caturra","fm":"fl","by":3,"bt":"Sedang","nt":"Melati dan bunga putih, persik, manis, seimbang","as":4,"sw":3,"cl":4,"fr":3,"h":2,"i":1,"al":"Floral dan clean paling jelas saat panas; seimbang dan aman untuk yang baru coba filter.","cs":"Seimbang: wangi bunga dan manis persik. Aman buat yang baru coba filter.","wy":"","ar":\[{"t":"Kebun (dua jalur)","x":"Konga: kebun kecil milik petani di dataran tinggi Yirgacheffe, sering di bawah naungan pohon lain, dengan varietas heirloom. Tarrazú: kebun Caturra di lereng curam, dengan musim hujan dan kemarau yang tegas.","e":"Konga membawa floral dan asam tinggi, Tarrazú membawa manis dan struktur."},{"t":"Panen","x":"Di Konga, petani menjual buah merah ke washing station setempat. Di Tarrazú, buah dipetik dan diolah di micro-mill milik petani.","e":""},{"t":"Jalur washed (kemungkinan Konga)","x":"Buah dikupas, gabah berlendir difermentasi di bak sekitar 1–3 hari sampai lendir terurai, dicuci di kanal air, lalu dijemur di rak sekitar 1–2 minggu.","e":"floral yang jernih dan asam cerah."},{"t":"Jalur natural anaerob (kemungkinan Tarrazú)","x":"Buah utuh difermentasi di tangki tertutup beberapa hari, lalu dijemur utuh 3–5 minggu.","e":"persik, manis, dan body."},{"t":"Istirahat, hulling, ekspor","x":"Kedua kopi dikupas di negara asal, lalu dikirim sebagai green bean dalam karung, sering berlapis plastik kedap udara untuk menjaga kesegaran.","e":""},{"t":"Blending","x":"Ada dua cara: dicampur sebelum roasting (pre-blend), atau di-roasting terpisah lalu dicampur (post-blend). Karena kepadatan biji dan prosesnya beda, post-blend memberi kontrol lebih. Cara yang dipakai perlu dikonfirmasi.","e":""},{"t":"Roasting","x":"Terang sampai sedang, supaya floral Ethiopia nggak tertutup.","e":"gula dari komponen natural membentuk kesan manis dan persik matang."},{"t":"Di cangkir","x":"Floral di aroma, persik dan manis di rasa, semua seimbang.","e":""}\],"ex":\[{"t":"Data dan artinya","l":\["Konga adalah area di distrik Yirgacheffe, Ethiopia selatan. Kopinya dikumpulkan dari banyak petani kecil lalu diolah di washing station. Yirgacheffe washed adalah salah satu patokan kopi floral di dunia.","Tarrazú ada di selatan ibu kota San José, Costa Rica. Costa Rica terkenal dengan micro-mill, yaitu pengolahan skala kecil milik petani yang jadi motor eksperimen proses.","Blend berarti gabungan beberapa origin dalam satu kopi. Tujuannya menggabungkan kelebihan masing-masing."\]},{"t":"Pembagian peran yang paling masuk akal","l":\["Label nggak menyebut origin mana yang pakai proses apa. Pola paling umum: Konga washed (memberi floral, kejernihan, dan struktur asam), Tarrazú natural anaerob (memberi buah persik, manis, dan body). Ini sedikit berbeda dari catatan lama yang menyebut floral datang dari komponen anaerob."\]},{"t":"Kenapa jadi pembuka","l":\["Ethiopia adalah tanah asal arabika, Costa Rica adalah salah satu pionir proses modern. Dengan membuka dari sini, peserta punya \\"penggaris\\" untuk mengukur kopi lokal sesudahnya."\]}\],"mj":\["Fragrance dan aroma: cari floral (melati, bunga putih).","Flavor: manis dan persik.","Poin utama: balance. Nggak ada rasa yang menonjol sendirian.","Permainan kecil: minta peserta menebak rasa mana yang datang dari Ethiopia dan mana dari Costa Rica."\],"ps":"Kita mulai dari standar internasional dulu, supaya nanti bisa membandingkan kopi lokal dengan ini.","ck":\["Origin mana yang washed, mana yang natural anaerob, dan berapa rasio blend-nya.","Notes di label sama persis dengan Rancabali Lactic Honey. Pakai notes dari hasil cupping kalian sendiri."\],"uc":0},{"id":"kawi","n":"Kawi Honey Anaerob","fn":"Kawi Honey Anaerob","g":"f1","o":"Gunung Kawi, Malang, Jawa Timur","md":"","pr":"Honey Anaerob","vr":"Mix Variety","fm":"ml","by":3,"bt":"Sedang","nt":"Stroberi dan apel, gula merah di aftertaste","as":3,"sw":4,"cl":3,"fr":4,"h":2,"i":2,"al":"Manis dan ramah, enak panas maupun es.","cs":"Manis, fruity, gampang diminum. Ada stroberi dan apel, dan gula merah di akhir.","wy":"Gula di lendir dimakan ragi dan bakteri di wadah tertutup, menghasilkan senyawa rasa buah seperti stroberi dan apel. Sisa gula yang ikut kering bersama biji jadi karamel saat roasting, itu sumber rasa gula merah di aftertaste.","ar":\[{"t":"Kebun","x":"Lereng Gunung Kawi, Malang, dengan campuran beberapa varietas dari kebun rakyat. Ketinggian belum tercatat di label.","e":""},{"t":"Panen dan sortasi","x":"Petik merah, lalu flotasi untuk membuang buah kopong.","e":"buah yang matang merata memberi gula cukup untuk fermentasi."},{"t":"Pulping","x":"Kulit dan daging buah dikupas mesin, lendir sengaja disisakan. Tebal lendir yang tersisa diatur lewat setelan mesin.","e":"lendir adalah sumber manis sekaligus \\"bahan bakar\\" fermentasi."},{"t":"Fermentasi anaerob","x":"Gabah berlendir dimasukkan ke drum atau tangki tertutup dengan katup satu arah. Ragi dan bakteri alami memakan gula lendir, dan CO2 yang terbentuk mendorong oksigen keluar.","e":"terbentuk ester buah, sumber stroberi dan apel."},{"t":"Pengeringan honey","x":"Gabah berlendir dijemur di rak kira-kira 2–3 minggu sampai kadar air 10–12%. Karena lengket, harus sering dibalik supaya nggak menggumpal dan berjamur.","e":"sisa gula lendir ikut mengering menempel di biji."},{"t":"Istirahat dan hulling","x":"Disimpan sebagai gabah beberapa minggu, lalu dikupas jadi green bean dan disortir.","e":""},{"t":"Roasting","x":"Sisa gula dari lendir mengalami karamelisasi.","e":"di sinilah rasa gula merah di aftertaste terbentuk."},{"t":"Di cangkir","x":"Stroberi dan apel di depan, gula merah di belakang, body sedang.","e":""}\],"ex":\[{"t":"Data dan artinya","l":\["Gunung Kawi berada di perbatasan Kabupaten Malang dan Blitar. Namanya lebih dikenal lewat wisata ziarah di Pesarean Gunung Kawi.","Jawa Timur di dunia kopi identik dengan robusta Dampit (Malang) dan arabika Ijen-Raung. Arabika Kawi jarang terdengar, jadi ini unsur kejutan.","Satu-satunya wakil Jawa Timur di line up."\]}\],"mj":\["Stroberi dan apel di awal seruputan.","Gula merah di aftertaste.","Posisinya sebagai jembatan dari patokan internasional ke kopi lokal: gampang dinikmati siapa saja."\],"ps":"Ini kopi paling ramah di meja. Manis, fruity, nggak ribet.","ck":\["Ketinggian kebun dan nama petani atau kelompok taninya.","Durasi fermentasi anaerob dan varietas apa saja di dalam mix."\],"uc":0},{"id":"rlac","n":"Rancabali Lactic Honey","fn":"Rancabali Lactic Honey","g":"f1","o":"Rancabali, Jawa Barat","md":"","pr":"Lactic Honey","vr":"Line S, Kartika","fm":"ml","by":3,"bt":"Sedang, creamy","nt":"Creamy, bunga putih manis, persik matang, gula aren di aftertaste","as":2,"sw":4,"cl":3,"fr":3,"h":2,"i":1,"al":"Tekstur creamy dan asam halus paling terasa saat panas.","cs":"Creamy dan lembut, asamnya halus. Ada persik matang dan manis gula aren di akhir.","wy":"Asam laktat terasa bulat dan lembut, beda dengan asam sitrat (jeruk) yang menusuk. Hasilnya mouthfeel creamy dan asam yang \\"halus\\".","ar":\[{"t":"Kebun","x":"Rancabali, kawasan kebun teh yang sejuk, dengan varietas Line S dan Kartika.","e":"buah matang pelan, gula dan asamnya terbentuk dengan baik."},{"t":"Panen dan sortasi","x":"Petik merah, flotasi, dan sortir manual.","e":""},{"t":"Pulping","x":"Kulit dan daging dikupas, lendir disisakan sebagai dasar proses honey.","e":""},{"t":"Fermentasi lactic","x":"Gabah berlendir difermentasi di wadah tertutup. Suhu dan waktu diatur supaya bakteri asam laktat unggul, kadang dibantu kultur bakteri tambahan. Processor memantau pH yang turun karena asam laktat menumpuk.","e":"asam laktat membuat mouthfeel creamy dan asam terasa lembut."},{"t":"Pengeringan honey","x":"Dijemur bersama lendirnya sekitar 2–3 minggu, dibalik rutin sampai kadar air 10–12%.","e":"gula dan asam laktat terkunci di permukaan biji."},{"t":"Istirahat dan hulling","x":"Disimpan sebagai gabah, lalu dikupas dan disortir.","e":""},{"t":"Roasting","x":"Terang sampai sedang. Roast gelap akan menutup kelembutan asam laktat dan aroma bunga.","e":"gula lendir membentuk kesan maple atau sirup gula aren."},{"t":"Di cangkir","x":"Elder flower di aroma, persik matang di rasa, maple di aftertaste, tekstur creamy.","e":""}\],"ex":\[{"t":"Data dan artinya","l":\["Rancabali adalah kecamatan di Kabupaten Bandung, satu kawasan dengan Ciwidey, Situ Patenggang, dan hamparan kebun teh.","Iklimnya sejuk, jadi buah kopi matang pelan dan gulanya terbentuk dengan baik.","Line S dan Kartika sama-sama varietas tahan karat yang umum di Jawa Barat."\]}\],"mj":\["Rasakan tekstur dulu: creamy dan lembut.","Aroma elder flower. Bunga ini asing bagi kebanyakan orang Indonesia; padanan yang lebih akrab: aroma bunga putih manis, sedikit seperti leci atau anggur muscat.","Persik matang di rasa.","Maple syrup di aftertaste. Padanan lokal: sirup gula aren atau karamel cair.","Tips umum: descriptor asing (elder flower, maple, blackcurrant) sebaiknya selalu diberi padanan lokal, supaya peserta nggak merasa \\"lidahnya salah\\"."\],"ps":"Ingat rasa kopi ini, karena kopi berikutnya dari kebun yang sama, tapi prosesnya beda total.","ck":\["Ketinggian kebun Rancabali.","Apakah pakai kultur bakteri tambahan atau fermentasi spontan."\],"uc":0},{"id":"rnit","n":"Rancabali Nitro Natural","fn":"Rancabali Nitro Natural","g":"f1","o":"Rancabali, Jawa Barat","md":"","pr":"Nitro Natural","vr":"Mix Variety","fm":"bj","by":3,"bt":"Sedang","nt":"Anggur hitam (blackcurrant), jeruk sunkist, belimbing","as":5,"sw":3,"cl":3,"fr":5,"h":1,"i":2,"al":"Terang dan juicy, rasa buahnya tetap hidup saat dingin.","cs":"Terang dan juicy: jeruk sunkist dan anggur hitam. Segar banget kalau pakai es.","wy":"Tanpa oksigen, jamur dan bakteri asam asetat (penyebab rasa cuka dan apek) tertekan. Ragi dan sebagian bakteri tetap bekerja, jadi fermentasi tetap berjalan tapi lebih terarah. Kontak lama dengan kulit dan daging buah memberi rasa buah yang intens dan asam yang lebih terang. Koreksi kecil dari catatan lama: bukan \\"mikroba nggak bisa berkembang\\", tapi mikroba yang butuh oksigen yang tertekan. Fermentasinya sendiri tetap jalan.","ar":\[{"t":"Kebun","x":"Rancabali, iklim sejuk yang sama dengan bean 3, dengan campuran varietas.","e":""},{"t":"Panen dan sortasi ketat","x":"Karena buah difermentasi dan dijemur utuh, satu buah cacat akan ikut sampai akhir. Sortasi natural harus lebih ketat dari washed atau honey.","e":""},{"t":"Tanpa pulping","x":"Buah utuh langsung masuk tangki, kulit dan daging tetap menempel.","e":""},{"t":"Flush nitrogen","x":"Gas nitrogen dialirkan ke tangki untuk mendorong oksigen keluar, lalu tangki ditutup.","e":"sejak menit pertama nggak ada oksigen, jadi jamur dan bakteri asam asetat (penyebab rasa cuka dan apek) nggak dapat kesempatan."},{"t":"Fermentasi","x":"Ragi dan bakteri alami bekerja pada gula di daging buah dan lendir. Kulit yang masih utuh menahan aroma buah di dalam. Durasi dan suhu perlu dikonfirmasi.","e":"terbentuk karakter blackcurrant, jeruk, dan belimbing."},{"t":"Pengeringan natural","x":"Buah utuh dijemur 3–5 minggu dan dibalik rutin. Kulit berubah dari merah jadi coklat kehitaman dan keriput.","e":"gula dan hasil fermentasi dari kulit dan daging buah meresap ke biji."},{"t":"Istirahat dan hulling","x":"Disimpan dalam bentuk buah kering. Saat hulling, kulit buah kering dan kulit tanduk dibuang sekaligus. Kulit buah kering ini disebut cascara, dan bisa diseduh jadi teh.","e":""},{"t":"Roasting","x":"Terang sampai sedang supaya asam yang terang tetap hidup. Biji natural kaya gula cenderung lebih cepat berubah warna, jadi perlu hati-hati.","e":""},{"t":"Di cangkir","x":"Blackcurrant, jeruk sunkist, belimbing, asam terang dan juicy.","e":""}\],"ex":\[{"t":"Kenapa ini momen terpenting Flight 1","l":\["Origin sama dengan bean 3, jadi ini semacam eksperimen terkontrol: variabel tanah hampir sama, variabel tangan beda total. Perbedaan rasa yang besar membuktikan peran processor.","Catatan kejujuran: label bean 3 menyebut Line S dan Kartika, sementara bean 4 menyebut Mix Variety. Jadi perbedaannya \\"hampir sepenuhnya\\" proses, bukan 100%. Lebih aman bilang begitu ke peserta."\]}\],"mj":\["Minta peserta langsung bolak-balik ke bean 3.","Blackcurrant: padanan lokal anggur hitam atau buah juwet.","Jeruk sunkist (asam sitrat, terang).","Belimbing (segar, sedikit tajam).","Kontras yang dicari: bean 3 lembut dan creamy, bean 4 terang dan juicy."\],"ps":"Tanahnya sama, tapi cara olahnya beda, jadinya dua kopi dengan karakter berbeda. Di sinilah peran processor.","ck":\["Apakah dua lot ini benar dari kebun atau petani yang sama.","Varietas apa saja di dalam Mix Variety."\],"uc":0},{"id":"punt","n":"Puntang Harum Natural","fn":"Puntang Harum Natural","g":"f1","o":"Gunung Puntang–Haruman, Bandung, Jawa Barat","md":"","pr":"Natural Anaerob","vr":"Mix Variety","fm":"bg","by":5,"bt":"Tebal","nt":"Berry dan anggur, body tebal","as":2,"sw":4,"cl":2,"fr":4,"h":2,"i":1,"al":"Body tebal dan berisi, nyaman diminum panas.","cs":"Body tebal, berisi di mulut. Rasa berry dan anggur yang manis.","wy":"Selama buah utuh mengering, gula dan hasil fermentasi dari kulit dan daging buah meresap ke biji. Hasilnya body tebal dan manis yang \\"berisi\\".","ar":\[{"t":"Kebun","x":"Lereng Gunung Puntang di Cimaung, Kabupaten Bandung, dengan campuran varietas. Ketinggian perlu dikonfirmasi.","e":""},{"t":"Panen dan sortasi ketat","x":"Petik merah dan sortasi ketat, karena buah akan difermentasi dan dijemur utuh.","e":""},{"t":"Tanpa pulping","x":"Buah utuh langsung masuk tangki.","e":""},{"t":"Fermentasi anaerob","x":"Buah ditutup rapat di tangki dengan katup satu arah. Bedanya dengan nitro: oksigen dibuang pelan-pelan oleh CO2 hasil fermentasi sendiri, bukan disingkirkan sejak awal.","e":"fermentasi berjalan lebih alami, dan rasa buah berkembang ke arah berry dan anggur."},{"t":"Pengeringan natural","x":"Buah utuh dijemur 3–5 minggu, dibalik rutin.","e":"kontak panjang dengan kulit dan daging buah membuat body tebal dan manis yang \\"berisi\\"."},{"t":"Istirahat dan hulling","x":"Disimpan sebagai buah kering, lalu kulit buah dan kulit tanduk dikupas sekaligus.","e":""},{"t":"Roasting","x":"Terang sampai sedang. Karakter buah gelap dan body tebal cukup tahan di rentang ini.","e":""},{"t":"Di cangkir","x":"Body paling tebal di Flight 1, berry dan anggur.","e":""}\],"ex":\[{"t":"Data dan artinya","l":\["Gunung Puntang ada di Kecamatan Cimaung, Kabupaten Bandung, masih satu kompleks dengan pegunungan Malabar.","Kawasan ini juga dikenal lewat reruntuhan Stasiun Radio Malabar era kolonial, yang dulu menghubungkan Hindia Belanda dengan Belanda.","Kopi Puntang sempat jadi sorotan di SCAA Expo 2016 di Amerika Serikat, dan sejak itu jadi salah satu nama besar kopi Jawa Barat.","\\"Harum\\" di nama produk merujuk ke Haruman."\]}\],"mj":\["Fokus ke body. Ini salah satu yang paling tebal di meja.","Berry dan anggur.","Bandingkan dengan bean 4: sama-sama natural tanpa oksigen, tapi Rancabali Nitro lebih terang, Puntang lebih berat."\],"ps":"Kalau kalian suka kopi yang 'berisi' di mulut, ini jawabannya.","ck":\["Haruman merujuk ke kawasan mana. Ada Gunung Haruman di Garut, jadi pastikan apakah ini lot campuran dua lokasi atau nama kawasan di sekitar Puntang."\],"uc":0},{"id":"mala","n":"Malabar Tropical Fruity","fn":"Malabar Tropical Fruity","g":"f1","o":"Malabar, Pangalengan, Jawa Barat","md":"","pr":"Anaerob Honey \+ Mix Fruit Fermentation","vr":"Mix Variety","fm":"bg","by":3,"bt":"Sedang, sirupy","nt":"Melon dan markisa, tekstur sirupy","as":3,"sw":4,"cl":2,"fr":5,"h":1,"i":2,"al":"Rasa tropisnya eksplisit dan segar saat dingin.","cs":"Tropis banget: melon dan markisa dengan tekstur sirupy. Difermentasi bersama buah asli, bukan perisa.","wy":"Buah tambahan menyumbang gula, mikroba, dan senyawa aroma ke dalam fermentasi. Sebagian aroma itu terserap ke biji, sehingga karakter tropisnya jauh lebih \\"eksplisit\\" dari fermentasi biasa.","ar":\[{"t":"Kebun","x":"Lereng Gunung Malabar, Pangalengan, dengan campuran varietas.","e":""},{"t":"Panen dan sortasi","x":"Petik merah, flotasi, sortir manual.","e":""},{"t":"Pulping","x":"Kulit dan daging dikupas, lendir disisakan (dasar honey).","e":""},{"t":"Persiapan buah pendamping","x":"Buah pendamping dicuci, lalu dipotong atau dihancurkan supaya gula dan aromanya mudah keluar. Jenis dan bentuk buahnya perlu dikonfirmasi.","e":""},{"t":"Co-fermentation anaerob","x":"Gabah berlendir dan buah pendamping dimasukkan ke tangki tertutup bersama. Mikroba dari kulit buah ikut bekerja, dan gula buah jadi bahan bakar tambahan.","e":"senyawa aroma tropis terserap ke biji."},{"t":"Pemisahan","x":"Sebelum dijemur, buah pendamping biasanya dipisahkan dari gabah. Perlu dikonfirmasi apakah ada yang ikut dijemur.","e":""},{"t":"Pengeringan honey","x":"Dijemur bersama lendirnya 2–3 minggu, dibalik rutin.","e":"manis dari lendir memperkuat kesan sirupy."},{"t":"Istirahat dan hulling","x":"Disimpan sebagai gabah, lalu dikupas dan disortir.","e":""},{"t":"Roasting","x":"Terang sampai sedang, supaya aroma tropis yang mudah menguap tetap bertahan.","e":""},{"t":"Di cangkir","x":"Melon dan markisa, tekstur sirupy, karakter tropis yang eksplisit.","e":""}\],"ex":\[{"t":"Data dan artinya","l":\["Gunung Malabar di Pangalengan, Kabupaten Bandung, adalah kawasan perkebunan bersejarah. Nama K.A.R. Bosscha, administratur kebun teh Malabar di era kolonial, melekat di sini.","Jawa Barat (Priangan) adalah asal nama \\"Java Preanger\\", salah satu kopi Jawa yang paling tua dikenal pasar dunia."\]},{"t":"Soal transparansi","l":\["Co-fermentation masih diperdebatkan di dunia specialty. Sebagian orang menganggapnya sah sebagai inovasi, sebagian menganggapnya mendekati \\"infused\\" karena rasa datang dari bahan luar. Kuncinya kejujuran: sebutkan terang-terangan bahwa ada buah yang ikut difermentasi."\]}\],"mj":\["Melon dan passion fruit (markisa).","Tekstur sirupy.","Bandingkan dengan Puntang: sama-sama fruity, tapi Puntang berry-anggur yang \\"gelap\\", Malabar tropis yang \\"terang\\".","Posisinya sebagai penutup Flight 1: paling eksplisit, jembatan ke dunia eksperimen di Flight 2 dan 3."\],"ps":"Kami jujur: kopi ini difermentasi bersama buah. Bukan perisa, tapi memang ada buah yang ikut berproses.","ck":\["Buah apa saja yang dipakai, dan dalam bentuk apa (utuh, potong, jus).","Apakah buahnya melon dan markisa. Kalau iya, siap-siap menjawab \\"berarti rasanya dari buahnya dong?\\" dengan jujur: sebagian iya, dan itu memang konsepnya."\],"uc":0},{"id":"hyb","n":"Hybrid Mosto Washed","fn":"Hybrid Mosto Washed","g":"pr","o":"Gunung Prau, Temanggung","md":"","pr":"Brew Yeast Oxigenium (label menulis Natural)","vr":"Line S, Typica","fm":"fl","by":1,"bt":"Ringan","nt":"Melati, jeruk nipis, belimbing; finish bersih","as":4,"sw":2,"cl":5,"fr":3,"h":2,"i":1,"al":"Ringan dan wangi, paling jernih saat panas.","cs":"Ringan dan wangi melati, finish-nya bersih.","wy":"Pencucian membuang lendir, jadi gula yang ikut ke biji lebih sedikit. Hasilnya body ringan dan rasa yang jernih. Aroma melati datang dari senyawa floral (seperti linalool) yang lebih mudah tertangkap ketika rasa lain nggak \\"menutupi\\".","ar":\[{"t":"Kebun","x":"Lereng Gunung Prau sisi Temanggung, 1.200–1.300 mdpl, varietas Line S dan Typica.","e":"ketinggian menengah memberi asam bawaan yang moderat."},{"t":"Panen dan sortasi","x":"Petik merah, flotasi, sortir manual.","e":""},{"t":"Persiapan starter","x":"Mosto dari batch sebelumnya disaring dan disiapkan, ragi Oxigenium diaktifkan.","e":""},{"t":"Fermentasi tahap buah (hipotesis \\"hybrid\\")","x":"Buah utuh difermentasi singkat bersama mosto dan ragi.","e":"mikroba mulai membentuk aroma bunga dan citrus. Tahap ini yang kemungkinan membuat label menulis \\"Natural\\"."},{"t":"Pulping","x":"Buah dikupas, gabah berlendir dipisahkan.","e":""},{"t":"Pencucian","x":"Lendir dibilas dengan air bersih sampai gabah terasa kesat.","e":"body ringan dan finish bersih."},{"t":"Pengeringan washed","x":"Dijemur sekitar 1–2 minggu sampai kadar air 10–12%.","e":""},{"t":"Istirahat dan hulling","x":"Disimpan sebagai gabah, lalu dikupas dan disortir.","e":""},{"t":"Roasting","x":"Terang. Aroma melati mudah menguap dan cepat hilang kalau roast terlalu gelap.","e":""},{"t":"Di cangkir","x":"Melati di fragrance, jeruk nipis dan belimbing di rasa, body ringan.","e":""}\],"ex":\[\],"mj":\["Melati di fragrance.","Jeruk nipis dan belimbing di rasa.","Body ringan, finish bersih."\],"ps":"Ringan dan wangi, contoh bahwa kopi fermentasi nggak harus berat.","ck":\["Proses sebenarnya: washed, natural, atau hybrid seperti hipotesis di atas."\],"uc":1},{"id":"hdf","n":"Honey Double Fermentation","fn":"Honey Double Fermentation","g":"pr","o":"Gunung Prau, Temanggung","md":"","pr":"Brew Yeast Oxigenium (label menulis Natural)","vr":"Line S, Typica","fm":"fl","by":2,"bt":"Ringan–sedang","nt":"Leci, mawar, manggis; menang di aroma","as":3,"sw":4,"cl":4,"fr":4,"h":2,"i":1,"al":"Aromanya paling kuat saat panas.","cs":"Wangi leci dan mawar. Cium dulu sebelum diminum.","wy":"Fermentasi dua tahap memberi ragi waktu lebih panjang untuk menghasilkan senyawa aroma. Leci dan mawar sering muncul bersamaan karena memang berbagi senyawa aroma yang mirip (seperti geraniol dan rose oxide). Jadi kalau peserta menangkap satu, biasanya yang lain ikut.","ar":\[{"t":"Kebun","x":"Gunung Prau, 1.200–1.300 mdpl, Line S dan Typica.","e":""},{"t":"Panen dan sortasi","x":"Petik merah, flotasi, sortir manual.","e":""},{"t":"Aktivasi ragi","x":"Ragi Oxigenium diaktifkan sebelum dipakai di tahap kedua.","e":""},{"t":"Fermentasi tahap 1","x":"Kemungkinan buah utuh difermentasi di wadah tertutup untuk membangun rasa dasar.","e":"gula dan asam buah mulai berubah jadi fondasi rasa buah."},{"t":"Pulping","x":"Buah dikupas, lendir disisakan sebagai dasar honey.","e":""},{"t":"Fermentasi tahap 2 dengan ragi","x":"Gabah berlendir diberi ragi. Enzim ragi melepaskan senyawa bunga yang tadinya \\"terkunci\\" di dalam buah.","e":"leci dan mawar di aroma."},{"t":"Pengeringan honey","x":"Dijemur bersama lendirnya 2–3 minggu, dibalik rutin.","e":""},{"t":"Istirahat dan hulling","x":"Disimpan sebagai gabah, lalu dikupas dan disortir.","e":""},{"t":"Roasting","x":"Terang, karena kekuatan kopi ini ada di aroma yang mudah hilang.","e":""},{"t":"Di cangkir","x":"Leci dan mawar sejak fragrance, manggis saat kopi mulai hangat.","e":""}\],"ex":\[\],"mj":\["Fokus ke aroma. Minta peserta mencium bubuk kering agak lama sebelum disiram.","Leci dan mawar harusnya jelas sejak fragrance.","Manggis biasanya muncul saat kopi mulai hangat, bukan panas. Minta peserta kembali ke cangkir ini di akhir."\],"ps":"Cium dulu sebelum minum. Kopi ini menang di aroma.","ck":\["Proses sebenarnya honey atau natural.","Tahap mana yang pakai ragi, dan berapa lama tiap tahap."\],"uc":1},{"id":"hsn","n":"Prau HSN","fn":"Hermetically Sealed Natural (Prau HSN)","g":"pr","o":"Gunung Prau, Temanggung","md":"","pr":"Natural Experimental Brew Yeast Oxigenium","vr":"Line S, Typica","fm":"bj","by":3,"bt":"Sedang, juicy","nt":"Raspberry dan jambu biji, juicy","as":4,"sw":4,"cl":3,"fr":5,"h":1,"i":2,"al":"Juicy dan terang, enak jadi minuman dingin.","cs":"Juicy: raspberry dan jambu biji, segar.","wy":"Senyawa aroma yang biasanya menguap tertahan di dalam wadah dan ikut terserap buah. Ditambah gula dari buah utuh, hasilnya rasa buah yang padat. Soal \\"juicy\\": kesan juicy muncul dari kombinasi asam yang segar dan manis yang cukup, sampai bikin air liur keluar. Itu yang membuat kopi terasa \\"basah\\" di mulut seperti jus.","ar":\[{"t":"Kebun","x":"Gunung Prau, 1.200–1.300 mdpl, Line S dan Typica.","e":""},{"t":"Panen dan sortasi ketat","x":"Buah akan disegel dan dijemur utuh, jadi buah cacat harus dibuang sejak awal.","e":""},{"t":"Aktivasi ragi","x":"Ragi Oxigenium diaktifkan.","e":""},{"t":"Inokulasi","x":"Buah utuh dicampur ragi aktif sampai merata.","e":""},{"t":"Penyegelan hermetik","x":"Buah masuk wadah kedap udara total. Tanpa katup, gas dan aroma tertahan di dalam, sehingga tekanan harus diawasi. Jenis wadah perlu dikonfirmasi.","e":""},{"t":"Fermentasi tertutup","x":"Ragi memakan gula di daging buah dalam ruang yang sepenuhnya tertutup.","e":"senyawa aroma yang biasanya menguap terserap kembali ke buah, membentuk raspberry dan jambu."},{"t":"Pengeringan natural","x":"Buah utuh dijemur 3–5 minggu, dibalik rutin.","e":""},{"t":"Istirahat dan hulling","x":"Disimpan sebagai buah kering, lalu kulit buah dan kulit tanduk dikupas sekaligus.","e":""},{"t":"Roasting","x":"Terang sampai sedang, supaya kesan juicy dan asam segar tetap hidup.","e":""},{"t":"Di cangkir","x":"Raspberry dan jambu biji, tekstur juicy seperti jus.","e":""}\],"ex":\[\],"mj":\["Raspberry dan jambu biji (guava).","Tekstur juicy.","Bandingkan dengan bean 8: dari aroma-sentris ke rasa-sentris."\],"ps":"Disegel rapat, dan hasilnya semua rasa buahnya terkunci di dalam biji.","ck":\["Wadahnya pakai katup atau benar-benar tertutup, dan berapa lama disegel."\],"uc":0},{"id":"nmd","n":"Natural Mosto Double Anaerob","fn":"Natural Mosto Double Anaerob","g":"pr","o":"Gunung Prau, Temanggung","md":"","pr":"Natural Experimental Brew Yeast Oxigenium","vr":"Line S, Typica","fm":"bj","by":4,"bt":"Sedang–tebal","nt":"Apel merah, semangka, berry","as":3,"sw":3,"cl":3,"fr":4,"h":1,"i":2,"al":"Segar seperti jus, cocok dingin.","cs":"Segar seperti jus semangka, ada apel merah dan berry.","wy":"Rasa boozy muncul kalau alkohol dan asam asetat menumpuk karena fermentasi kebablasan. Kalau suhu, durasi, dan dominasi ragi terkontrol, yang terbentuk justru ester buah yang segar. Jadi kompleksnya proses nggak otomatis berarti berat, yang menentukan adalah kontrolnya.","ar":\[{"t":"Kebun","x":"Gunung Prau, 1.200–1.300 mdpl, Line S dan Typica.","e":""},{"t":"Panen dan sortasi ketat","x":"Petik merah dan sortasi ketat untuk proses natural.","e":""},{"t":"Persiapan starter","x":"Mosto dari batch sebelumnya disiapkan, ragi Oxigenium diaktifkan.","e":""},{"t":"Anaerob tahap 1","x":"Buah utuh difermentasi di tangki tertutup.","e":"membangun dasar rasa buah."},{"t":"Anaerob tahap 2","x":"Mosto dan ragi ditambahkan, lalu tangki ditutup lagi.","e":"mikroba \\"terlatih\\" dari mosto dan ragi menambah lapisan ester buah seperti apel merah dan berry."},{"t":"Kontrol ketat","x":"pH, suhu, dan durasi dipantau supaya tiga lapis teknik ini nggak berujung rasa boozy.","e":""},{"t":"Pengeringan natural","x":"Buah utuh dijemur 3–5 minggu, dibalik rutin.","e":""},{"t":"Istirahat dan hulling","x":"Disimpan sebagai buah kering, lalu dikupas dan disortir.","e":""},{"t":"Roasting","x":"Terang sampai sedang, menjaga karakter segar.","e":""},{"t":"Di cangkir","x":"Apel merah, semangka, dan berry, segar dan nggak berat.","e":""}\],"ex":\[\],"mj":\["Apel merah, semangka, dan berry.","Semangka itu descriptor yang halus: segar, berair, manis tipis. Arahkan peserta ke kesan itu, bukan mencari rasa semangka yang kuat.","Ini sering mengejutkan, karena orang mengira proses serumit ini pasti menghasilkan rasa alkohol."\],"ps":"Prosesnya paling rumit di flight ini, tapi hasilnya justru segar seperti jus semangka.","ck":\["Kalau \\"Oxigenium\\" berarti fermentasi dengan oksigen, bagaimana itu cocok dengan \\"Double Anaerob\\"."\],"uc":0},{"id":"supe","n":"Sumbing Supernova","fn":"Sumbing Supernova Experimental Wash","g":"ex","o":"Gunung Sumbing, Temanggung","md":"1.200–1.400","pr":"Wash Experimental Brew Yeast","vr":"Line S, Kartika, Typica","fm":"fl","by":1,"bt":"Ringan","nt":"Fruit punch terang, manis bersih, finish crisp","as":4,"sw":3,"cl":5,"fr":4,"h":2,"i":1,"al":"Paling clean di kelas Exotic, jernih saat panas.","cs":"Bersih dan terang, rasa seperti es buah, finish segar.","wy":"Ragi tunggal memberi karakter buah yang fokus, sementara pencucian memberi kejernihan. Hasilnya rasa buah yang terang tanpa body berat.","ar":\[{"t":"Kebun","x":"Lereng Gunung Sumbing, Temanggung, 1.200–1.400 mdpl, dengan Line S, Kartika, dan Typica.","e":"kebun sedikit lebih tinggi dari Prau, membantu kejernihan asam."},{"t":"Panen dan sortasi","x":"Petik merah, flotasi, sortir manual.","e":""},{"t":"Aktivasi ragi","x":"Satu strain ragi diaktifkan.","e":""},{"t":"Pulping","x":"Kulit dan daging dikupas, gabah berlendir masuk bak atau tangki fermentasi.","e":""},{"t":"Fermentasi dengan satu ragi","x":"Ragi tunggal memakan gula lendir dan menguraikannya.","e":"karakter buah yang fokus, seperti fruit punch terang."},{"t":"Pencucian","x":"Lendir dibilas bersih.","e":"rasa jernih, manis bersih, finish crisp."},{"t":"Pengeringan washed","x":"Dijemur 1–2 minggu sampai kadar air 10–12%.","e":""},{"t":"Istirahat dan hulling","x":"Disimpan sebagai gabah, lalu dikupas dan disortir.","e":""},{"t":"Roasting","x":"Terang, menjaga keterangan rasa buah.","e":""},{"t":"Di cangkir","x":"Fruit punch terang, manis bersih, finish renyah.","e":""}\],"ex":\[\],"mj":\["Fruit punch yang terang. Padanan lokal: es buah atau sirup campur buah.","Manis yang bersih.","Finish crisp, cepat hilang dan meninggalkan mulut bersih."\],"ps":"Paling clean di kelas Exotic. Bukti bahwa eksperimen nggak harus bikin kopi jadi berat.","ck":\["Nama strain ragi yang dipakai."\],"uc":0},{"id":"kinv","n":"Prau Kinva","fn":"Prau Kinva Experimental Wash","g":"ex","o":"Gunung Prau, Temanggung","md":"1.200–1.300","pr":"Wash Experimental Triple Yeast Combination","vr":"Line S, Kartika, Typica","fm":"fl","by":2,"bt":"Ringan–sedang","nt":"Melati, apel, delima, berry, persik di akhir","as":4,"sw":3,"cl":4,"fr":4,"h":2,"i":1,"al":"Lapisan rasanya ramai tapi bersih, jelas saat panas.","cs":"Ramai tapi bersih: melati, apel, delima, dan persik di akhir.","wy":"Tiap strain ragi punya \\"spesialisasi\\": ada yang kuat menghasilkan ester buah, ada yang kuat di aroma bunga, ada yang lebih efisien memakan gula. Kombinasi tiga strain menghasilkan lapisan rasa yang lebih banyak, mirip orkestra dibanding solo.","ar":\[{"t":"Kebun","x":"Gunung Prau, 1.200–1.300 mdpl, Line S, Kartika, dan Typica.","e":""},{"t":"Panen dan sortasi","x":"Petik merah, flotasi, sortir manual.","e":""},{"t":"Aktivasi tiga ragi","x":"Tiga strain ragi diaktifkan. Perlu dikonfirmasi apakah dimasukkan bersamaan atau bertahap.","e":""},{"t":"Pulping","x":"Kulit dan daging dikupas, gabah berlendir masuk tangki.","e":""},{"t":"Fermentasi triple yeast","x":"Tiga strain bekerja bersama, masing-masing dengan \\"spesialisasi\\" senyawa aroma berbeda.","e":"lapisan melati, apel, delima, berry, dan persik."},{"t":"Pencucian","x":"Lendir dibilas bersih.","e":"kompleksitas tetap terbaca jelas karena body ringan."},{"t":"Pengeringan washed","x":"Dijemur 1–2 minggu.","e":""},{"t":"Istirahat dan hulling","x":"Disimpan sebagai gabah, lalu dikupas dan disortir.","e":""},{"t":"Roasting","x":"Terang, supaya lapisan aroma nggak saling tertutup.","e":""},{"t":"Di cangkir","x":"Lebih \\"ramai\\" dari Supernova: melati di depan, persik di akhir.","e":""}\],"ex":\[\],"mj":\["Bandingkan langsung dengan Supernova.","Kinva lebih \\"ramai\\": melati, apel, delima, berry, lalu sedikit persik di akhir.","Catatan jujur: gunungnya juga beda (Sumbing vs Prau), jadi nggak semua perbedaan datang dari jumlah ragi."\],"ps":"Satu ragi hasilnya fokus, tiga ragi hasilnya kompleks. Kalian lebih suka yang mana?","ck":\["Tiga strain apa saja yang dipakai, dan apakah dimasukkan bersamaan atau bertahap.","Arti nama Kinva menurut processor."\],"uc":0},{"id":"amri","n":"Sindoro Amrita","fn":"Sindoro Amrita Experimental Honey","g":"ex","o":"Gunung Sindoro, Temanggung","md":"1.200–1.400","pr":"Honey Experimental Triple Yeast Combination","vr":"Line S, Kartika, Ateng Super","fm":"mp","by":3,"bt":"Sedang","nt":"Permen kapas, bunga putih, fruit punch","as":3,"sw":5,"cl":3,"fr":4,"h":2,"i":2,"al":"Permen kapas makin jelas saat mendingin, tetap manis saat es.","cs":"Rasanya seperti jajanan pasar malam: permen kapas, bunga putih, fruit punch.","wy":"Lendir yang manis jadi \\"makanan\\" berlimpah untuk tiga strain ragi, dan sisa gulanya ikut kering bersama biji. Saat roasting, gula membentuk senyawa seperti furaneol dan maltol yang memberi kesan karamel dan permen kapas.","ar":\[{"t":"Kebun","x":"Lereng Gunung Sindoro, Temanggung, 1.200–1.400 mdpl, dengan Line S, Kartika, dan Ateng Super.","e":""},{"t":"Panen dan sortasi","x":"Petik merah, flotasi, sortir manual.","e":""},{"t":"Aktivasi tiga ragi","x":"Tiga strain ragi diaktifkan.","e":""},{"t":"Pulping","x":"Kulit dan daging dikupas, lendir disisakan tebal sebagai dasar honey.","e":""},{"t":"Fermentasi triple yeast","x":"Tiga strain memakan gula lendir yang berlimpah.","e":"aroma bunga putih dan fruit punch."},{"t":"Pengeringan honey tanpa dicuci","x":"Gabah dijemur bersama lendirnya 2–3 minggu, dibalik rutin.","e":"sisa gula lendir ikut mengering di permukaan biji."},{"t":"Istirahat dan hulling","x":"Disimpan sebagai gabah, lalu dikupas dan disortir.","e":""},{"t":"Roasting","x":"Gula lendir membentuk senyawa seperti furaneol dan maltol.","e":"kesan karamel dan permen kapas."},{"t":"Di cangkir","x":"Permen kapas yang makin jelas saat mendingin, bunga putih, fruit punch.","e":""}\],"ex":\[{"t":"Data dan artinya","l":\["Satu-satunya kopi dari Sindoro di line up.","Satu-satunya yang memakai Ateng Super, varietas yang lebih banyak ditanam di Aceh dan Sumatra Utara. Keberadaannya di Sindoro menarik untuk ditanyakan.","Amrita dalam mitologi Hindu adalah minuman keabadian yang diperebutkan dewa dan asura saat pengadukan lautan susu."\]}\],"mj":\["Cotton candy (permen kapas), makin jelas saat kopi mendingin.","Bunga putih.","Fruit punch.","Minta peserta kembali ke cangkir ini di akhir flight."\],"ps":"Kopi ini yang biasanya bikin orang senyum, rasanya kayak jajanan pasar malam.","ck":\["Asal bibit Ateng Super di Sindoro.","Apakah tiga strain ragi sama dengan yang dipakai Kinva."\],"uc":0},{"id":"rasa","n":"Prau Rasayana","fn":"Prau Rasayana Experimental Natural","g":"ex","o":"Gunung Prau, Temanggung","md":"1.200–1.300","pr":"Natural Experimental Brew Yeast Oxigenium","vr":"Line S, Typica","fm":"mp","by":5,"bt":"Tebal, juicy","nt":"Permen stroberi, bunga putih, fruit punch; juicy","as":3,"sw":5,"cl":2,"fr":4,"h":1,"i":2,"al":"Tebal dan manis seperti permen buah, enak dingin.","cs":"Manis seperti permen buah, tebal dan juicy. Versi manis-tebal dari seri Prau.","wy":"Buah utuh memberi body dan manis, ragi memberi aroma seperti permen. Kombinasi keduanya menghasilkan kesan \\"permen buah\\", bukan buah segar.","ar":\[{"t":"Kebun","x":"Gunung Prau, 1.200–1.300 mdpl, Line S dan Typica.","e":""},{"t":"Panen dan sortasi ketat","x":"Sortasi ketat karena buah difermentasi dan dijemur utuh.","e":""},{"t":"Aktivasi ragi","x":"Ragi Oxigenium diaktifkan.","e":""},{"t":"Inokulasi buah utuh","x":"Buah utuh dicampur ragi aktif secara merata.","e":""},{"t":"Fermentasi","x":"Ragi bekerja pada gula daging buah dan lendir, sementara kulit masih utuh.","e":"aroma seperti permen buah, bukan buah segar."},{"t":"Pengeringan natural","x":"Buah utuh dijemur 3–5 minggu, dibalik rutin.","e":"body tebal dan manis dari kontak panjang dengan buah."},{"t":"Istirahat dan hulling","x":"Disimpan sebagai buah kering, lalu dikupas dan disortir.","e":""},{"t":"Roasting","x":"Terang sampai sedang, perhatikan biji kaya gula yang cepat berubah warna.","e":""},{"t":"Di cangkir","x":"Permen stroberi, bunga putih, fruit punch, juicy dan tebal.","e":""}\],"ex":\[\],"mj":\["Permen stroberi, bunga putih, fruit punch.","Tekstur juicy.","Bandingkan dengan Kinva (gunung sama, washed): Rasayana jauh lebih tebal dan manis.","Lalu simpan kesan ini, karena Kosma adalah \\"saudara\\" terdekatnya."\],"ps":"Kalau Kinva itu versi 'bersih' dari Prau, Rasayana versi 'manis-tebal'-nya.","ck":\["Apa beda ragi Oxigenium di Rasayana dengan yang dipakai di seri Prau Flight 2."\],"uc":0},{"id":"kosm","n":"Prau Kosma","fn":"Prau Kosma Experimental Natural","g":"ex","o":"Gunung Prau, Temanggung","md":"1.200–1.300","pr":"Natural Experimental (Oxigenium & Mosto)","vr":"Line S, Typica","fm":"bg","by":5,"bt":"Tebal","nt":"Blackcurrant, berry campur, delima; sensasi dingin seperti mint di finish","as":3,"sw":4,"cl":2,"fr":4,"h":1,"i":2,"al":"Buah gelap dan sensasi mint di finish terasa segar saat dingin.","cs":"Buah gelap dan berry, ada sensasi dingin seperti permen mint di akhir.","wy":"Mosto membawa mikroba dan senyawa rasa dari batch sebelumnya, sehingga fermentasi lebih intens dan karakter buah bergeser ke arah buah gelap (blackcurrant, berry, delima). Soal sensasi mint: ini descriptor untuk kesan \\"dingin\\" di finish, bukan berarti ada mentol. Kesan ini muncul dari kombinasi senyawa aroma yang tertangkap di akhir, dan nggak semua orang peka terhadapnya.","ar":\[{"t":"Kebun","x":"Gunung Prau, 1.200–1.300 mdpl, Line S dan Typica. Sama persis dengan Rasayana.","e":""},{"t":"Panen dan sortasi ketat","x":"Sortasi ketat untuk proses natural.","e":""},{"t":"Persiapan starter ganda","x":"Ragi Oxigenium diaktifkan dan mosto dari batch sebelumnya disiapkan.","e":""},{"t":"Inokulasi buah utuh","x":"Buah utuh dicampur ragi dan mosto sekaligus.","e":""},{"t":"Fermentasi","x":"Ragi dan mikroba dari mosto bekerja bersama.","e":"karakter buah bergeser ke arah buah gelap seperti blackcurrant, berry, dan delima."},{"t":"Pengeringan natural","x":"Buah utuh dijemur 3–5 minggu, dibalik rutin.","e":""},{"t":"Istirahat dan hulling","x":"Disimpan sebagai buah kering, lalu dikupas dan disortir.","e":""},{"t":"Roasting","x":"Terang sampai sedang.","e":""},{"t":"Di cangkir","x":"Blackcurrant, berry campur, delima, dan sensasi dingin seperti mint di finish.","e":""}\],"ex":\[\],"mj":\["Blackcurrant, berry campur, delima.","Paling khas: sensasi permen mint di finish.","Minta peserta menelan, lalu diam 5–10 detik. Mint-nya muncul di akhir.","Bandingkan dengan Rasayana untuk menunjukkan efek mosto."\],"ps":"Kita tutup dengan yang paling nggak terduga. Coba rasakan finish-nya, ada sensasi dingin seperti mint.","ck":\["Pastikan nggak ada bahan tambahan (misalnya daun mint atau rempah) di fermentasi. Karena Malabar di Flight 1 memakai co-fermentation, peserta kritis pasti bertanya.","Arti nama Kosma menurut processor."\],"uc":0}\],"kam":{"label":\[\["Origin / region","Lokasi kebun","Menentukan iklim, jenis tanah, curah hujan"\],\["Ketinggian (mdpl)","Tinggi kebun dari permukaan laut","Makin tinggi, makin dingin, buah matang lebih lama, biji lebih padat, asam lebih kompleks"\],\["Proses","Cara buah kopi diolah jadi green bean","Kontributor terbesar untuk body, manis, dan karakter buah di line up ini"\],\["Varietas","Genetika tanaman kopi","Menentukan potensi rasa, hasil panen, dan ketahanan penyakit"\],\["Tasting notes","Deskripsi rasa yang terdeteksi saat cupping","Bukan perisa tambahan; tiap lidah bisa menangkap berbeda"\]\],"istilah":\[\["Fragrance","Aroma bubuk kering sebelum disiram","\\"Cium bubuknya dulu, ini kesan pertama.\\""\],\["Aroma","Aroma setelah disiram dan saat crust dipecah","Uap panas membawa senyawa aroma yang berbeda dari bubuk kering"\],\["Flavor","Rasa di lidah ditambah aroma yang naik dari belakang mulut ke hidung (retronasal)","Itu sebabnya kopi diseruput keras, supaya menyebar dan naik ke hidung"\],\["Aftertaste","Rasa yang tertinggal setelah kopi ditelan atau diludahkan","Tunggu 5–10 detik, lalu tanya: masih ada rasa apa?"\],\["Acidity","Rasa segar dan \\"terang\\", bukan asam lambung","Citric \= jeruk, malic \= apel, lactic \= yogurt, tartaric \= anggur"\],\["Body / mouthfeel","Berat dan tekstur kopi di mulut","Tea-like (ringan), juicy, silky, creamy, syrupy (tebal)"\],\["Sweetness","Kesan manis alami","Kopi tanpa gula bisa terasa manis karena gula dan senyawa aroma manis"\],\["Balance","Seberapa selaras semua unsur","Nggak ada satu rasa yang \\"teriak\\" sendirian"\],\["Clean cup","Bebas dari rasa cacat","Tanpa rasa tanah, apek, cuka tajam, atau alkohol berlebihan"\],\["Finish","Cara rasa berakhir","Crisp (cepat hilang, bersih) atau lingering (lama tertinggal)"\]\],"proses":\[\["Washed","Kulit dan daging dikupas, lendir dihilangkan lewat fermentasi lalu dicuci","Parchment bersih","Clean, asam jelas, body ringan","Hybrid Mosto Washed, Supernova, Kinva, salah satu komponen Star Blend"\],\["Honey","Kulit dan daging dikupas, lendir dibiarkan menempel","Parchment \+ lendir","Manis, body sedang, asam lebih lembut","Kawi, Rancabali Lactic, Malabar, Honey Double Fermentation, Amrita"\],\["Natural","Buah utuh langsung dijemur","Buah utuh","Body tebal, fruity, manis; risiko fermentasi berlebih paling tinggi","Rancabali Nitro, Puntang, HSN, Mosto Double Anaerob, Rasayana, Kosma, salah satu komponen Star Blend"\]\],"eksp":\[\["Anaerob","Fermentasi di wadah tertutup. CO2 hasil fermentasi mendorong oksigen keluar, biasanya lewat katup satu arah","Jamur dan bakteri asam asetat (penyebab rasa cuka) tertekan; ragi dan bakteri asam laktat tetap bekerja. Rasa buah lebih intens, bisa winey kalau terlalu lama"\],\["Nitro","Tangki diisi gas nitrogen supaya oksigen hilang sejak awal","Versi anaerob yang lebih terkontrol; nggak perlu menunggu CO2 terbentuk sendiri"\],\["Lactic","Kondisi diarahkan supaya bakteri asam laktat dominan (lewat suhu, waktu, atau kultur tambahan)","Mouthfeel creamy, asam lembut seperti yogurt"\],\["Inokulasi ragi","Ragi pilihan (strain tertentu) ditambahkan ke fermentasi","Ragi memakan gula dan menghasilkan senyawa aroma buah dan bunga. Hasil antar batch lebih konsisten"\],\["Triple yeast","Tiga strain ragi dipakai bersamaan","Tiap strain menghasilkan senyawa berbeda, aromanya lebih berlapis"\],\["Mosto","Cairan fermentasi dari batch sebelumnya dipakai sebagai starter","Mikroba yang sudah \\"terlatih\\" langsung aktif, rasa lebih intens dan terarah"\],\["Double fermentation","Fermentasi dua tahap, misalnya buah utuh dulu, lalu setelah dikupas","Tahap pertama membangun rasa dasar, tahap kedua mempertajam aroma"\],\["Hermetically sealed","Wadah kedap udara total selama fermentasi","Bentuk paling ketat dari anaerob; senyawa aroma tertahan di dalam"\],\["Co-fermentation","Bahan lain (buah, rempah, bunga) ikut dalam tangki fermentasi","Bahan tambahan menyumbang gula, mikroba, dan aroma ke kopi"\]\],"varietas":\[\["Heirloom (Ethiopia)","Istilah payung untuk ribuan varietas lokal Ethiopia yang nggak dikatalogkan satu per satu. Ethiopia adalah tanah asal arabika","Keragaman genetik tertinggi di dunia","Floral, citrus, tea-like"\],\["Caturra","Mutasi alami varietas Bourbon, ditemukan di Brasil awal abad ke-20","Pohon pendek, hasil tinggi, butuh perawatan dan pupuk yang baik","Asam cerah, body sedang; tulang punggung kopi Amerika Tengah"\],\["Typica","Salah satu varietas arabika tertua. Dibawa Belanda ke Jawa akhir abad ke-17","Pohon tinggi, hasil rendah, rentan karat daun","Manis, bersih, elegan"\],\["Line S (Lini S)","Kelompok seleksi dari India. Yang paling dikenal S795, yang di Indonesia sering disebut \\"Jember\\". Membawa gen dari Coffea liberica","Tahan karat daun, adaptif di ketinggian menengah","Manis, body baik, cenderung aman dan seimbang"\],\["Kartika","Varietas katai rilisan Puslitkoka Jember, turunan Catimor","Pohon pendek, hasil tinggi, tahan karat","Cenderung sederhana, tapi responsif terhadap proses"\],\["Ateng Super","Nama lokal untuk tipe Catimor katai yang banyak ditanam di Aceh dan Sumatra Utara. Konon \\"Ateng\\" diambil dari nama pelawak Ateng karena pohonnya pendek","Produktif, tahan karat","Body tebal, manis; sangat bergantung pada proses"\],\["Mix variety","Lot campuran beberapa varietas dari kebun yang sama","Umum di kebun rakyat, petani menanam apa yang tersedia","Rasa lebih ditentukan origin dan proses"\]\],"origin":\[\["Konga, Yirgacheffe","Ethiopia","Salah satu area kopi paling terkenal di dunia, identik dengan washed floral","Star Blend"\],\["Tarrazú","Costa Rica","Region paling terkenal di Costa Rica, dikenal manis dan bersih","Star Blend"\],\["Gunung Kawi","Malang, Jawa Timur","Lebih dikenal sebagai tujuan wisata religi","Kawi Honey Anaerob"\],\["Rancabali","Ciwidey, Kab. Bandung, Jawa Barat","Kawasan kebun teh dataran tinggi","Rancabali Lactic Honey, Rancabali Nitro Natural"\],\["Puntang","Kab. Bandung, Jawa Barat","Nama besar kopi Jawa Barat","Puntang Harum Natural"\],\["Malabar","Pangalengan, Kab. Bandung, Jawa Barat","Kawasan perkebunan bersejarah sejak era kolonial","Malabar Tropical Fruity"\],\["Gunung Prau","Temanggung, Jawa Tengah (kawasan Dieng)","Gunung populer untuk pendakian, kopinya belum banyak dikenal","7 bean (Flight 2 dan sebagian Flight 3)"\],\["Gunung Sumbing","Temanggung, Jawa Tengah","Gunung tertinggi kedua di Jawa Tengah setelah Slamet","Supernova"\],\["Gunung Sindoro","Temanggung, Jawa Tengah","\\"Kembaran\\" Sumbing, dipisahkan dataran Kledung","Amrita"\]\],"nama":\[\["Supernova","Astronomi","Ledakan bintang yang sangat terang","Pasti"\],\["Kinva","Sanskerta (kiṇva)","Ragi atau biang fermentasi dalam teks India kuno","Kemungkinan besar, konfirmasi ke processor"\],\["Amrita","Sanskerta (amṛta)","Minuman keabadian para dewa; di Jawa dan Bali dikenal sebagai \\"tirta amerta\\"","Pasti"\],\["Rasayana","Sanskerta, tradisi Ayurveda","Cabang pengobatan untuk peremajaan dan umur panjang","Pasti"\],\["Kosma","Kemungkinan dari kosmos (Yunani)","Alam semesta yang teratur","Dugaan, konfirmasi ke processor"\]\],"fondasi":"Semua bean di line up ini bisa dijelaskan lewat tiga variabel: tanah (origin dan ketinggian), tanaman (varietas), dan tangan (proses dan ragi). Kalau tiga hal ini dipahami, tasting notes bisa kamu jelaskan asal-usulnya, bukan cuma dihafal. Di line up ini, variabel \\"tangan\\" yang paling dominan, karena 9 dari 15 bean datang dari satu kabupaten (Temanggung).","honey":"Catatan honey: nama \\"honey\\" datang dari tekstur lendir yang lengket seperti madu, bukan karena ada madu. Proses ini populer lewat Costa Rica (disebut \*miel\*). Ada varian yellow, red, dan black honey, bedanya di seberapa banyak lendir yang disisakan dan seberapa lambat penjemurannya. Makin gelap, makin banyak lendir, makin manis dan tebal.","mosto":"Asal kata mosto: bahasa Spanyol untuk \*must\*, yaitu sari buah anggur yang sedang difermentasi dalam pembuatan wine. Teknik ini banyak dikembangkan processor di Kolombia. Analogi paling gampang untuk peserta: biang sourdough atau biang kombucha.","tinggi":"Makin tinggi kebun, makin dingin suhunya, dan buah matang lebih lambat. Waktu pematangan yang panjang membuat biji lebih padat, dengan gula dan asam yang lebih kompleks."},"pref":\[{"q":"Teh, kopi Ethiopia, rasa ringan dan wangi","a":\["hyb"\],"b":\["supe","kinv"\],"x":"Washed, body ringan, floral dan citrus yang jernih"},{"q":"Aroma bunga dan parfum (leci, mawar)","a":\["hdf"\],"b":\["kinv","star"\],"x":"Ragi melepas senyawa bunga; kopi yang menang di aroma"},{"q":"Kopi manis yang gampang dinikmati","a":\["kawi"\],"b":\["rlac"\],"x":"Honey memberi manis gula merah dan asam lembut"},{"q":"Tekstur lembut seperti susu atau yogurt","a":\["rlac"\],"b":\["kawi"\],"x":"Asam laktat membuat mouthfeel creamy"},{"q":"Buah segar, jus, asam yang hidup","a":\["hsn"\],"b":\["rnit","nmd"\],"x":"Natural dalam wadah tertutup, juicy dan terang"},{"q":"Dessert dan permen","a":\["amri"\],"b":\["rasa"\],"x":"Gula lendir atau buah ditambah ragi menghasilkan kesan permen"},{"q":"Kopi berat dan \\"berisi\\", seperti wine","a":\["punt"\],"b":\["kosm","rasa"\],"x":"Natural anaerob, body tebal, buah gelap"},{"q":"Sesuatu yang eksotis dan mengejutkan","a":\["mala"\],"b":\["kosm"\],"x":"Co-fermentation tropis, dan mint di finish Kosma"},{"q":"Biasa minum kopi susu atau gula aren (pemula)","a":\["kawi"\],"b":\["amri","punt"\],"x":"Manis dan body cukup, asamnya nggak mengagetkan"}\],"fam":{"fl":"Floral dan jernih (melati, bunga, citrus)","ml":"Manis lembut (gula merah, creamy)","bj":"Buah segar dan juicy (berry, jeruk, apel)","mp":"Manis permen (permen kapas, stroberi)","bg":"Buah gelap dan tropis (anggur, blackcurrant, melon)"},"faq":\[{"q":"Rasa buahnya dari perisa ya?","a":"Bukan. Rasa buah datang dari senyawa alami hasil fermentasi dan roasting. Satu-satunya yang melibatkan bahan luar adalah Malabar, dan itu buah asli yang ikut difermentasi, bukan perisa. Kejujuran soal ini justru membangun kepercayaan."},{"q":"Kopi fermentasi ada alkoholnya?","a":"Fermentasi memang menghasilkan sedikit alkohol, tapi sebagian besar hilang saat penjemuran berminggu-minggu dan roasting di suhu di atas 200°C. Kopi yang diseduh praktis bebas alkohol."},{"q":"Kok saya nggak nemu rasa leci?","a":"Tasting notes adalah petunjuk arah, bukan kunci jawaban. Kepekaan dan memori rasa tiap orang berbeda. Tanyakan balik: \\"Kalau menurut kamu, rasanya mirip apa?\\" Jawaban customer sering lebih menarik dari label."},{"q":"Apa itu specialty coffee?","a":"Di sistem penilaian SCA yang lama, kopi disebut specialty kalau skornya minimal 80 dari 100 dan cacatnya sangat sedikit. SCA sekarang juga punya sistem baru bernama Coffee Value Assessment, tapi patokan 80 poin masih sering dipakai sebagai bahasa umum."},{"q":"Kenapa kopi lokal harus dieksperimen, nggak dijual apa adanya?","a":"Kebun di ketinggian menengah punya keasaman bawaan yang lebih moderat. Proses memberi lapisan rasa tambahan dan membuat kopi punya pembeda di pasar. Buat petani dan processor, nilai jualnya juga naik."},{"q":"Kenapa harganya lebih mahal dari kopi biasa?","a":"Proses eksperimen butuh tenaga dan waktu lebih banyak, ragi dan peralatan tambahan, serta ada risiko satu batch gagal karena fermentasi kebablasan. Biaya dan risiko itu masuk ke harga."},{"q":"Kafeinnya beda-beda nggak?","a":"Proses hampir nggak mengubah kadar kafein. Perbedaan kafein yang besar ada di jenis kopi: robusta kira-kira dua kali lipat arabika. Semua bean di line up ini arabika."},{"q":"Aman buat lambung?","a":"\\"Acidity\\" di cupping adalah istilah rasa (kesan segar), bukan ukuran keasaman yang langsung berdampak ke lambung. Tapi respons tiap orang berbeda, jadi jangan beri janji; sarankan customer dengan keluhan lambung untuk mencicipi sedikit saja."},{"q":"Gimana nyeduhnya di rumah?","a":"Titik awal aman untuk pour-over: rasio 1:15 sampai 1:16 (misalnya 15 g kopi untuk 225–240 ml air), suhu air 90–94°C. Untuk kopi natural yang body-nya tebal, rasio sedikit lebih encer biasanya lebih enak."}\],"pk":\["Arti \\"Oxigenium\\": nama ragi, produk, atau teknik. Kalau berarti fermentasi dengan oksigen, jelaskan hubungannya dengan bean yang bernama \\"Anaerob\\".","Proses asli bean 7 dan 8: label menulis Natural, nama produk menyebut Washed dan Honey.","Buah apa saja di co-fermentation Malabar, dan pastikan nggak ada bahan tambahan di Kosma (sensasi mint).","Pembagian proses di Star Blend, dan notes aslinya (label sama persis dengan Rancabali Lactic).","Apakah Rancabali Lactic dan Rancabali Nitro benar dari kebun yang sama, mengingat varietas di labelnya berbeda."\],"grp":{"f1":"Flight 1 · Origin dan proses klasik","pr":"Seri Prau (filter)","ex":"Exotic · Temanggung"}};  
  var KB\_IDS={};KB.beans.forEach(function(b){KB\_IDS\[b.id\]=1;});

  /\* \---------- PIN disimpan sebagai hash, kode kedai untuk akses server \---------- \*/  
  var SHA\_K=\[0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2\];  
  function sha256(msg){  
    var u=unescape(encodeURIComponent(String(msg))),b=\[\],i,j;  
    for(i=0;i\<u.length;i++)b.push(u.charCodeAt(i));  
    var l=b.length\*8;b.push(0x80);while(b.length%64\!==56)b.push(0);  
    var hi=Math.floor(l/4294967296),lo=l\>\>\>0;  
    b.push((hi\>\>\>24)&255,(hi\>\>\>16)&255,(hi\>\>\>8)&255,hi&255,(lo\>\>\>24)&255,(lo\>\>\>16)&255,(lo\>\>\>8)&255,lo&255);  
    var H=\[0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19\],w=new Array(64);  
    function rr(x,n){return (x\>\>\>n)\|(x\<\<(32-n));}  
    for(i=0;i\<b.length;i+=64){  
      for(j=0;j\<16;j++)w\[j\]=((b\[i+j\*4\]\<\<24)\|(b\[i+j\*4+1\]\<\<16)\|(b\[i+j\*4+2\]\<\<8)\|b\[i+j\*4+3\])\>\>\>0;  
      for(j=16;j\<64;j++){var s0=rr(w\[j-15\],7)^rr(w\[j-15\],18)^(w\[j-15\]\>\>\>3),s1=rr(w\[j-2\],17)^rr(w\[j-2\],19)^(w\[j-2\]\>\>\>10);w\[j\]=(w\[j-16\]+s0+w\[j-7\]+s1)\>\>\>0;}  
      var a=H\[0\],bb=H\[1\],c=H\[2\],d=H\[3\],e=H\[4\],f=H\[5\],g=H\[6\],h2=H\[7\];  
      for(j=0;j\<64;j++){  
        var S1=rr(e,6)^rr(e,11)^rr(e,25),ch=(e\&f)^(\~e\&g),t1=(h2+S1+ch+SHA\_K\[j\]+w\[j\])\>\>\>0;  
        var S0=rr(a,2)^rr(a,13)^rr(a,22),mj=(a\&bb)^(a\&c)^(bb\&c),t2=(S0+mj)\>\>\>0;  
        h2=g;g=f;f=e;e=(d+t1)\>\>\>0;d=c;c=bb;bb=a;a=(t1+t2)\>\>\>0;  
      }  
      H\[0\]=(H\[0\]+a)\>\>\>0;H\[1\]=(H\[1\]+bb)\>\>\>0;H\[2\]=(H\[2\]+c)\>\>\>0;H\[3\]=(H\[3\]+d)\>\>\>0;H\[4\]=(H\[4\]+e)\>\>\>0;H\[5\]=(H\[5\]+f)\>\>\>0;H\[6\]=(H\[6\]+g)\>\>\>0;H\[7\]=(H\[7\]+h2)\>\>\>0;  
    }  
    return H.map(function(x){return ('00000000'+x.toString(16)).slice(-8);}).join('');  
  }  
  var PIN\_PFX='h1:';  
  function pinNorm(raw,pc){raw=String(raw==null?'':raw);return pc?raw:raw.trim().toLowerCase();}  
  function pinHash(id,raw){return PIN\_PFX+sha256('kp2\|'+id+'\|'+raw);}  
  function pinHashed(u){return \!\!u&\&typeof u.pin==='string'&\&u.pin.indexOf(PIN\_PFX)===0;}  
  /\* isi pin baru ke salinan staf c: raw \= PIN yang diketik, pc \= 1 bila sudah PIN pribadi \*/  
  function pinSet(c,raw,pc){raw=String(raw==null?'':raw);c.pin=raw===''?'':pinHash(c.id,pinNorm(raw,pc));c.pc=pc?1:0;c.pk=/^\\d+\$/.test(raw.trim())?'n':'';return c;}  
  function pinMatch(u,input){  
    if(\!u)return false;  
    if(pinHashed(u))return pinHash(u.id,pinNorm(input,u.pc))===u.pin;  
    return u.pc?String(input)===u.pin:String(input).trim().toLowerCase()===String(u.pin).toLowerCase();  
  }  
  function pinNumeric(u){return \!\!u&&(u.pk==='n'\|\|(\!pinHashed(u)&&/^\\d+\$/.test(u.pin\|\|'')));}  
  /\* PIN lama yang masih teks biasa diubah jadi hash sekali saja. true bila ada yang berubah. \*/  
  function migPins(){  
    var ch=false;  
    Object.keys(S.staff).forEach(function(id){  
      var u=S.staff\[id\];if(\!u\|\|\!u.pin\|\|pinHashed(u))return;  
      var c={};Object.keys(u).forEach(function(k){c\[k\]=u\[k\];});  
      pinSet(c,u.pc?u.pin:String(u.pin).trim().toLowerCase(),u.pc);c.u=now();S.staff\[id\]=c;ch=true;  
    });  
    return ch;  
  }  
  /\* kode kedai: disimpan di perangkat ini, dikirim ke server pada setiap panggilan \*/  
  var KODE\_KEY='kp2\_kode',KODE='';  
  function kodeLoad(){try{KODE=String(localStorage.getItem(KODE\_KEY)\|\|'');}catch(e){KODE='';}}  
  function kodeSave(k){KODE=String(k\|\|'');try{if(KODE)localStorage.setItem(KODE\_KEY,KODE);else localStorage.removeItem(KODE\_KEY);}catch(e){}}  
  var gateUp=false;  
  function gateMsgFor(why){return why==='unset'?'Kode kedai belum diatur di server. Pemilik perlu mengisi ACCESS\_CODE di Kode.gs lalu Deploy Versi baru.':why==='lock'?'Terlalu banyak percobaan salah. Tunggu 10 menit lalu coba lagi.':'Kode salah atau sudah diganti. Minta kode terbaru ke head.';}  
  function showGate(msg){  
    gateUp=true;var g=\$('\#gate');if(\!g)return;  
    \$('\#lockwrap').hidden=false;\$('\#lock').hidden=true;\$('\#app').hidden=true;g.hidden=false;  
    \$('\#gateMsg').textContent=msg\|\|'';  
    try{\$('\#gateKode').value='';}catch(e){}  
  }  
  function hideGate(){  
    if(\!gateUp)return;gateUp=false;var g=\$('\#gate');if(g)g.hidden=true;  
    try{restoreMe();}catch(e){}renderAll();  
  }  
  function onDenied(r){  
    kodeSave('');syncOff=false;showGate(gateMsgFor(r&\&r.why));  
    try{syncStatus('Kode kedai diperlukan.',true);}catch(e){}  
  }  
  function gateSubmit(){  
    var v=String(\$('\#gateKode').value\|\|'').trim();  
    if(\!v){\$('\#gateMsg').textContent='Isi kodenya dulu.';return;}  
    kodeSave(v);\$('\#gateMsg').textContent='Memeriksa…';firstPull=true;pull();  
  }  
  \$('\#gateGo').addEventListener('click',gateSubmit);  
  \$('\#gateKode').addEventListener('keydown',function(e){if(e.key==='Enter')gateSubmit();});

  /\* \================= sesi login & tab \================= \*/  
  var LANDHOME=\!window.\_\_noHome;  
  var me=null,curTab='kerja',lgStage='login',pinOpen=false,pulangArm=false;  
  var NOLOCK=\!\!window.\_\_noLock,kShiftMan=false,outOpen=false,outMsg='',simBack=null,kShift='',kTahap='',kTahapAuto=false,openKey='',kelView=false,priView=false,earlyAsk={},absShift='',absPos='',qUsed=false,hoOpen={},absPlan={},kasKey='';  
  var optsOpen={};  
  function isHead(u){if(\!u)return false;if(u.lv==='head'\|\|u.ad)return true;var D=today();return SHIFTS.some(function(sh){var a=attOf(D,u.id,sh.id);return \!\!(a&&(a.ps==='hb'\|\|a.ps==='hp')&&\!a.b);});}  
  /\* shift yang sedang dipegang: yang masih aktif (belum absen keluar). Shift yang sudah selesai hanya dilihat kalau dipilih sendiri lewat chip. \*/  
  function pickShift(D){  
    var att=myAtt(D,me.id);if(\!att.length)return '';  
    var cur=kShift&\&attOf(D,me.id,kShift);  
    if(cur&\&attOk(cur)&&(\!cur.b\|\|kShiftMan))return kShift;  
    kShiftMan=false;  
    var live=att.filter(function(a){return \!a.b;});  
    kShift=(live.length?live\[live.length-1\]:att\[att.length-1\]).sh;  
    return kShift;  
  }  
  function liveAtt(D,uid){return myAtt(D,uid).filter(function(a){return \!a.b;});}  
  function pinOk(u,pin){return SIM\|\|pinMatch(u,pin);}  
  /\* tugas shift ini yang sudah dikerjakan orang ini (selain tugas pribadi): kalau ada, absen masuk tidak bisa dibatalkan \*/  
  function shiftWorkBy(D,sh,uid){  
    var d=dayOf(D);if(\!d)return false;  
    var w=false;  
    Object.keys(d.ses).forEach(function(k){var p=k.split('\|');if(p\[0\]\!==sh\|\|p\[1\]==='pri')return;if(d.ses\[k\].own===uid)w=true;});  
    Object.keys(d.en).forEach(function(k){var e=d.en\[k\];if(k.indexOf(sh+'\|')\!==0\|\|\!e.s\|\|e.b\!==uid)return;  
      var tid=k.split('\|')\[1\],t=S.tasks\[tid\];if(t&\&t.ar==='pri')return;w=true;});  
    return w;  
  }  
  /\* \---------- mode uji coba admin: semua tersimpan hanya di memori layar, tidak ke penyimpanan dan tidak ke server \---------- \*/  
  function simEnter(lv){  
    if(SIM\|\|\!me\|\|\!me.ad)return;  
    clearTimeout(pushTimer);pushTimer=null;  
    simBack={raw:JSON.stringify(S),adm:me.id,tab:curTab};  
    SIM=true;  
    S=cleanAll(JSON.parse(simBack.raw));  
    S.staff\['u-uji'\]={id:'u-uji',n:'Uji coba',lv:lv==='head'?'head':'junior',ad:0,hd:lv==='head'?1:0,pin:'',pk:'',pc:1,off:0,o:999,u:now()};  
    me=S.staff\['u-uji'\];  
    kShift='';kShiftMan=false;kTahap='';openKey='';kelView=false;earlyAsk={};pulangArm=false;pinOpen=false;outOpen=false;outMsg='';priView=false;  
    absShift='';absPos='';absPlan={};kasStage='';hoOpen={};  
    hcOpen=null;hcTab='in';curTab='kerja';renderAll();window.scrollTo(0,0);  
  }  
  function simExit(){  
    if(\!SIM\|\|\!simBack)return;  
    SIM=false;  
    S=cleanAll(JSON.parse(simBack.raw));  
    TEST\_CLOCK=null;  
    me=S.staff\[simBack.adm\]\|\|null;simBack=null;  
    kShift='';kShiftMan=false;kTahap='';openKey='';kelView=false;earlyAsk={};pulangArm=false;outOpen=false;outMsg='';priView=false;  
    absShift='';absPos='';absPlan={};kasStage='';hoOpen={};  
    hcOpen=null;hcTab='in';curTab='kerja';  
    lastPull=0;  
    renderAll();  
    if(SYNC){schedulePush(300);pull();}  
  }  
  function renderSimBar(){  
    var b=\$('\#simBar');if(\!b)return;  
    b.textContent='';b.hidden=\!SIM;if(\!SIM)return;  
    b.appendChild(h('b',{text:'Mode uji coba'}));  
    b.appendChild(h('span',{cls:'small',text:' Apa pun yang lo isi di sini hanya di layar ini dan tidak disimpan atau dikirim.'}));  
    var tm=h('input',{type:'time',id:'simTime',value:clockT(),'aria-label':'Jam simulasi'});  
    var set=h('button',{type:'button',cls:'btn quiet',id:'bSimJam',text:'Pakai jam ini'}),real=h('button',{type:'button',cls:'btn quiet',id:'bSimReal',text:'Jam asli'});  
    set.addEventListener('click',function(){if(/^\\d\\d:\\d\\d\$/.test(tm.value)){TEST\_CLOCK={d:calToday(),t:tm.value};renderAll();}});  
    real.addEventListener('click',function(){TEST\_CLOCK=null;renderAll();});  
    var ex=h('button',{type:'button',cls:'btn',id:'bSimOut',text:'Keluar dari uji coba'});  
    ex.addEventListener('click',simExit);  
    b.appendChild(h('div',{cls:'simrow'},h('label',{cls:'f'},'Jam simulasi (jam diam, tidak berjalan)',tm),set,real));  
    b.appendChild(ex);  
  }  
  /\* tahap yang belum waktunya (menurut jam), tanpa melihat siapa yang login \*/  
  function isEarly(def,D){  
    if(\!def\|\|D\!==today()\|\|def.tp==='pri'\|\|def.tp==='ru')return false;  
    return nowBiz()\<stStart(def.tp,def.sh);  
  }  
  /\* peringatan lembut untuk staf biasa: boleh lanjut, tapi dicatat "lebih awal". Kasir tetap terkunci (urusan uang). \*/  
  function stageEarly(def,D){  
    if(\!me\|\|def.ar==='ksr'\|\|\!isEarly(def,D))return '';  
    return 'Belum waktunya. Dibuka jam '+hmDot(stStart(def.tp,def.sh));  
  }  
  /\* kunci jam: shift yang sudah ditutup, dan kasir yang belum waktunya. Head dan admin tetap boleh. \*/  
  function stageLock(def,D){  
    if(\!me\|\|isHead(me)\|\|D\!==today())return '';  
    if(def.tp==='pri'\|\|def.tp==='ru')return '';  
    var m=nowBiz();  
    if(def.ar==='ksr'&\&isEarly(def,D))return 'Belum waktunya. Dibuka jam '+hmDot(stStart(def.tp,def.sh));  
    if(m\>=shiftLockMin(def.sh))return 'Shift '+SH\[def.sh\].label.toLowerCase()+' sudah ditutup. Minta head mengisi susulan';  
    return '';  
  }  
  /\* PIN baru: hanya angka, 4 sampai 8 digit \*/  
  function pinMsg(p){return /^\\d{4,8}\$/.test(p)?'':'PIN harus angka saja, 4 sampai 8 digit.';}  
  function logOut(){if(SIM){simExit();return;}me=null;belOpen='';kelView=false;earlyAsk={};kShiftMan=false;outOpen=false;outMsg='';try{localStorage.removeItem(ME\_KEY);}catch(e){}openKey='';renderAll();}  
  function restoreMe(){  
    var id='';try{id=localStorage.getItem(ME\_KEY)\|\|'';}catch(e){}  
    me=(id&\&S.staff\[id\]&&\!S.staff\[id\].off)?S.staff\[id\]:null;  
  }  
  function refreshMe(){if(me){var f=S.staff\[me.id\];me=(f&&\!f.off)?f:null;}}

  function renderLock(){  
    \$('\#lockwrap').hidden=false;\$('\#app').hidden=true;\$('\#lock').hidden=false;  
    var sel=\$('\#lgName'),keep=sel.value;sel.textContent='';  
    var list=staffList(false);  
    if(\!list.length){sel.appendChild(h('option',{value:'',text:SYNC&&\!synced?'Menghubungkan…':'Belum ada staf'}));}  
    list.forEach(function(s){sel.appendChild(h('option',{value:s.id,text:s.n}));});  
    if(keep&\&S.staff\[keep\])sel.value=keep;  
    var isNew=lgStage==='new';  
    \$('\#lgNewWrap').hidden=\!isNew;  
    \$('\#lgPinLabel').textContent=isNew?'PIN baru (4 sampai 8 angka)':'PIN';  
    \$('\#lgName').disabled=isNew;  
    \$('\#lgHint').textContent=isNew?'Ini login pertama lo. Buat PIN baru yang cuma lo yang tahu.':'Pilih nama lo, lalu masukkan PIN. Login pertama: pakai PIN awal dari admin.';  
    \$('\#lgGo').textContent=isNew?'Simpan PIN dan masuk':'Masuk';  
    \$('\#lgGo').disabled=\!list.length;  
    var u0=S.staff\[sel.value\];  
    \$('\#lgPin').setAttribute('inputmode',(isNew\|\|pinNumeric(u0))?'numeric':'text');  
    \$('\#lgPin2').setAttribute('inputmode','numeric');  
  }  
  function doLogin(){  
    var msg=\$('\#lgMsg');msg.textContent='';  
    var id=\$('\#lgName').value,u=S.staff\[id\];  
    if(\!u){msg.textContent='Pilih nama dulu.';return;}  
    var pin=\$('\#lgPin').value;  
    if(lgStage==='login'){  
      var okp=pinMatch(u,pin);  
      if(\!okp){msg.textContent='PIN salah.';return;}  
      if(\!u.pc){lgStage='new';\$('\#lgPin').value='';\$('\#lgPin2').value='';renderLock();\$('\#lgPin').focus();return;}  
      loginOk(u);  
    }else{  
      var p1=\$('\#lgPin').value,p2=\$('\#lgPin2').value;  
      var pm=pinMsg(p1);if(pm){msg.textContent=pm;return;}  
      if(p1\!==p2){msg.textContent='Dua PIN nggak sama.';return;}  
      var c=cp(u);pinSet(c,p1,1);c.u=now();S.staff\[u.id\]=c;persist();  
      lgStage='login';loginOk(c);  
    }  
  }  
  function loginOk(u){  
    me=u;try{localStorage.setItem(ME\_KEY,u.id);}catch(e){}  
    \$('\#lgPin').value='';\$('\#lgPin2').value='';\$('\#lgMsg').textContent='';  
    hcOpen=null;hcTab='in';rfView=false;curTab=(LANDHOME&&\!QAREA)?'home':'kerja';kShift='';kShiftMan=false;outOpen=false;outMsg='';kTahap='';openKey='';kelView=false;earlyAsk={};pulangArm=false;pinOpen=false;  
    /\* tablet dipakai bergantian: pilihan absen dan formulir milik orang sebelumnya dibuang \*/  
    absShift='';absPos='';absPlan={};kasStage='';kelPick='';rnForm={};hoOpen={};calOpen='';calW=null;calCopy='';kpEdit='';kpAdd='';kpBean='';kpEsp='';spOpen='';spEdit=false;spNew=null;spQ='';spBg='';skSt='';skDraft={};lpForm='';lpDraft={};priView=false;  
    renderAll();  
  }

  var TABS=\['home','kerja','kasir','kopi','sop','stok','laporan','raport','periksa','px','atur','lain','profil','kal','bel'\];  
  function refresh(){if(curTab==='home')renderHome();else if(curTab==='kasir')renderKasir();else if(curTab==='kopi')renderKopi();else if(curTab==='sop')renderSop();else if(curTab==='stok')renderStok();else if(curTab==='laporan')renderLaporan();else if(curTab==='raport')renderRaport();else if(curTab==='px')renderPx();else if(curTab==='lain')renderLain();else if(curTab==='profil')renderProfil();else if(curTab==='kal')renderKalPanel();else if(curTab==='bel')renderBel();else renderKerja();}  
  function showTab(t){  
    if(t==='periksa'&&\!isHead(me))t='kerja';  
    if(t==='px'&&\!(me&&(isHead(me)\|\|me.ad)))t='kerja';  
    if(t==='px'&\&curTab\!=='px')pxUid='';  
    if(t==='atur'&&\!(me&\&me.ad))t='kerja';  
    if(t==='kasir'&\&curTab\!=='kasir')kasStage='';  
    var prevTab=curTab;if(prevTab\!==t)navFrom=prevTab;curTab=t;approveAllArm=false;  
    TABS.forEach(function(x){  
      var on=x===t;\$('\#p-'+x).hidden=\!on;if(on&\&x\!==prevTab){var pp=\$('\#p-'+x);pp.classList.remove('in');void pp.offsetWidth;pp.classList.add('in');}var b=\$('\#t-'+x);b.setAttribute('aria-selected',on?'true':'false');b.tabIndex=on?0:-1;  
    });  
    if(me)renderHeader();  
    renderPanels();  
    histSync(prevTab,t);  
  }  
  \$\$('nav.tabs button\[data-tab\]').forEach(function(b){b.addEventListener('click',function(){showTab(b.dataset.tab);window.scrollTo(0,0);});});  
  /\* navigasi bawah: tiga grup. Tab lama tetap ada (tersembunyi) sebagai tujuan showTab. \*/  
  var navFrom='home';  
  function isHd(){return \!\!(me&&(isHead(me)\|\|me.ad));}  
  function grpOf(t){  
    if(t==='home'\|\|t==='kerja')return 'tugas';  
    if(isHd()&&(t==='raport'\|\|t==='periksa'\|\|t==='px'))return 'dash';  
    if(\!isHd()&\&t==='profil')return 'profil';  
    return 'lain';  
  }  
  /\* Tugas membuka Beranda sampai shift dimulai dan serah terima dibaca, setelah itu langsung checklist \*/  
  function tugasTarget(){  
    if(\!me\|\|me.ad)return 'kerja';  
    var D=today();  
    if(\!liveAtt(D,me.id).length)return 'home';  
    return needRead(D)?'home':'kerja';  
  }  
  function navLabel(t){return t==='lain'?'Lainnya':t==='home'?'Beranda':t==='kerja'?'Tugas':t==='kal'?'Kalibrasi':t==='raport'?(isHd()?'Dashboard':'Raport'):'Lainnya';}  
  function backTarget(){  
    if(curTab==='periksa'\|\|curTab==='px')return 'raport';  
    var f=navFrom;  
    if(f==='home'\|\|f==='kerja'\|\|f==='lain'\|\|f==='raport'\|\|f==='kal')return f===curTab?'lain':f;  
    return 'lain';  
  }  
  function goBack(){showTab(backTarget());window.scrollTo(0,0);}  
  /\* tombol Back HP: layar turunan (Kasir, Kalibrasi, Kopi, dst) dicatat di riwayat browser, jadi Back kembali ke menu sebelumnya, bukan keluar web.  
     Layar utama (Beranda, Checklist, Lainnya, Profil, Dashboard) tidak dicatat: Back di sana keluar seperti biasa. Kalau browser menolak, semuanya diabaikan. \*/  
  var hdep=0,hUnw=false,hPop=false,backHooks=\[\],hseq=0,hLastEv=0;  
  var hdiag={mode:'',push:0,pop:0,last:'',err:''};  
  /\* Di Apps Script halaman jalan di dalam iframe. API resmi google.script.history menulis riwayat di halaman luar, jadi dipakai kalau ada. Kalau tidak ada, pakai pushState biasa. \*/  
  var GH=null;try{if(typeof google\!=='undefined'&\&google.script&\&google.script.history&\&typeof google.script.history.push==='function'&\&typeof google.script.history.setChangeHandler==='function')GH=google.script.history;}catch(e){GH=null;}  
  function histOk(){try{return \!\!(GH\|\|(window.history&\&window.history.pushState));}catch(e){return false;}}  
  hdiag.mode=GH?'google':(histOk()?'browser':'tidak ada');  
  function hPush(){  
    try{  
      if(GH){GH.push({kp:1},{},'k'+(++hseq));}  
      else window.history.pushState({kp:1},'');  
      hdiag.push++;hdep++;hdiagShow();return true;  
    }catch(e){  
      hdiag.err=String(e&\&e.message\|\|e).slice(0,80);  
      if(GH){GH=null;hdiag.mode='browser';try{window.history.pushState({kp:1},'');hdiag.push++;hdep++;hdiagShow();return true;}catch(e2){hdiag.err=String(e2&\&e2.message\|\|e2).slice(0,80);}}  
      hdiag.mode='tidak ada';hdiagShow();return false;  
    }  
  }  
  function hdiagShow(){  
    var e=document.getElementById('hDiag');if(\!e)return;  
    e.textContent='Cara: '+(hdiag.mode==='google'?'Google (resmi)':hdiag.mode==='browser'?'browser biasa':'tidak tersedia')+' · layar dicatat: '+hdiag.push+' · Back diterima: '+hdiag.pop+(hdiag.last?' (terakhir '+hdiag.last+')':'')+(hdiag.err?' · galat: '+hdiag.err:'');  
  }  
  function isSubTab(t){return \['kasir','kopi','sop','atur','periksa','px','kal','bel','stok','laporan'\].indexOf(t)\>=0\|\|(t==='raport'&&\!isHd())\|\|(t==='profil'&\&isHd());}  
  function histUnwind(){  
    if(hdep\<=0\|\|\!histOk())return;  
    var n=hdep;hdep=0;hUnw=true;  
    try{window.history.go(-n);}catch(e){hUnw=false;}  
    setTimeout(function(){hUnw=false;},600);  
  }  
  function histSync(prev,t){  
    if(\!histOk()\|\|hPop\|\|\!me)return;  
    try{  
      if(isSubTab(t)){if(prev\!==t){if(hdep\<1)hPush();}}  
      else histUnwind();  
    }catch(e){}  
  }  
  /\* satu entri riwayat per sesi layar turunan: pindah antar layar turunan tidak menambah entri, Back kembali ke menu asal \*/  
  function onBackEvent(){  
    var t=Date.now();if(t-hLastEv\<40)return;hLastEv=t;  
    if(hUnw){hUnw=false;return;}  
    var n=new Date();hdiag.pop++;hdiag.last=('0'+n.getHours()).slice(-2)+'.'+('0'+n.getMinutes()).slice(-2)+'.'+('0'+n.getSeconds()).slice(-2);hdiagShow();  
    if(\!me){hdep=0;return;}  
    if(hdep\<=0)return;  
    hdep--;  
    for(var i=0;i\<backHooks.length;i++){  
      var done=false;try{done=\!\!backHooks\[i\]();}catch(e){}  
      if(done){hPush();return;}  
    }  
    hPop=true;try{goBack();}finally{hPop=false;}  
    if(isSubTab(curTab)){if(hdep\<1)hPush();}else histUnwind();  
  }  
  window.addEventListener('popstate',onBackEvent);  
  if(GH){try{GH.setChangeHandler(function(){onBackEvent();});}catch(e){hdiag.err=String(e&\&e.message\|\|e).slice(0,80);}}  
  function syncNav(){  
    if(\!me)return;  
    var hd=isHd(),g=grpOf(curTab),show={dash:hd,tugas:true,lain:true,profil:\!hd},n=0;  
    \['dash','tugas','lain','profil'\].forEach(function(k){  
      var b=\$('\#g-'+k),on=k===g;b.hidden=\!show\[k\];if(show\[k\])n++;  
      b.setAttribute('aria-selected',on?'true':'false');b.tabIndex=on?0:-1;  
    });  
    \$('nav.tabs').style.gridTemplateColumns='repeat('+n+',minmax(0,1fr))';  
    var pc=hd?pendingApprovals().length:0,gd=\$('\#gDot');gd.hidden=\!pc;gd.textContent=pc;  
    var bb=\$('\#bBack'),sub=\['kasir','kopi','sop','atur','periksa','px','kal','bel'\].indexOf(curTab)\>=0\|\|(curTab==='profil'&\&hd);  
    bb.hidden=\!sub;if(sub)bb.textContent='← '+navLabel(backTarget());  
  }  
  \$\$('nav.tabs button\[data-grp\]').forEach(function(b){b.addEventListener('click',function(){  
    var g=b.dataset.grp;showTab(g==='tugas'?tugasTarget():g==='dash'?'raport':g==='lain'?'lain':'profil');window.scrollTo(0,0);  
  });});  
  \$('\#bBack').addEventListener('click',goBack);

  function renderHeader(){  
    var D=today(),att=myAtt(D,me.id),sh=att.length?pickShift(D):'';  
    document.body.classList.toggle('on-home',curTab==='home');  
    \$('\#hTitle').textContent=curTab==='home'?'Beranda':curTab==='lain'?'Lainnya':curTab==='kal'?'Kalibrasi':curTab==='bel'?'Belajar kopi':curTab==='profil'?'Profil':curTab==='kerja'?'Checklist hari ini':curTab==='kasir'?'Kasir':curTab==='kopi'?'Kopi':curTab==='sop'?'Standar operasional':curTab==='stok'?'Prepare dan stok':curTab==='laporan'?'Laporan':curTab==='raport'?(isHd()?'Dashboard':'Raport'):curTab==='periksa'?'Approval dan raport':curTab==='px'?'Raport personal':'Atur sistem';  
    \$('\#hWho').textContent=me.ad?me.n+' · Admin':me.n+' · '+LEVEL\[me.lv\];  
    var a=sh?attOf(D,me.id,sh):null;  
    \$('\#hShift').textContent=me.ad?'Akun admin':(a?(JKM\[a.jk\]&\&a.jk\!==sh?JKM\[a.jk\].label:'Shift '+SH\[sh\].label)+' · '+POS\[a.ps\]+(a.b?' · sudah keluar':''):'Belum absen');  
    renderSimBar();  
    var hd=\$('\#hDate');hd.textContent='';hd.appendChild(h('span',{cls:'hd-d',text:fmt(D)+' · '}));hd.appendChild(h('span',{text:clockT()}));  
    syncNav();  
    var pc=pendingApprovals().length;  
    \$('\#pDot').hidden=\!pc;\$('\#pDot').textContent=pc;  
  }  
  function renderAll(){  
    if(gateUp)return;  
    refreshMe();  
    if(\!me){renderLock();return;}  
    \$('\#lockwrap').hidden=true;\$('\#lock').hidden=true;\$('\#app').hidden=false;  
    if(me.ad&\&curTab==='kasir')curTab='kerja';  
    autoTick();  
    renderHeader();  
    TABS.forEach(function(x){\$('\#p-'+x).hidden=x\!==curTab;var b=\$('\#t-'+x);b.setAttribute('aria-selected',x===curTab?'true':'false');});  
    renderPanels();  
  }  
  /\* pindah Middle ke sore dan pulang otomatis untuk SEMUA staf, supaya data benar walau orangnya tidak membuka aplikasi \*/  
  function autoTick(){  
    var D=today(),d=dayOf(D);if(\!d)return;  
    Object.keys(d.att).map(function(k){return d.att\[k\];}).filter(function(a){return a.sh==='pg';}).forEach(function(a){if(midAuto(D,a.uid)&\&me&\&a.uid===me.id){kShift='sr';openKey='';kTahap='';}autoPulang(D,a.uid);});  
  }  
  /\* tanda perubahan yang perlu menggambar ulang layar (status keliling, kunci jam) \*/  
  function tickSig(){  
    var D=today(),m=nowBiz();  
    return ronSlots(D).map(function(x){return x.st;}).join('')+'\|'+\[T('os'),T('op'),T('cp'),T('ce'),T('sw'),T('se'),T('cs'),T('cl'),T('lk'),T('rs')\].map(function(t){return m\>=bizMin(t)?1:0;}).join('');  
  }  
  function renderPanels(){  
    if(\!me)return;  
    if(QAREA==='kop'&&\!qUsed&\&curTab\!=='kopi'){showTab('kopi');return;}  
    if(curTab==='home')renderHome();else if(curTab==='kerja')renderKerja();else if(curTab==='kasir')renderKasir();else if(curTab==='kopi')renderKopi();else if(curTab==='sop')renderSop();else if(curTab==='stok')renderStok();else if(curTab==='laporan')renderLaporan();else if(curTab==='raport')renderRaport();else if(curTab==='px')renderPx();else if(curTab==='lain')renderLain();else if(curTab==='profil')renderProfil();else if(curTab==='kal')renderKalPanel();else if(curTab==='bel')renderBel();else if(curTab==='periksa')renderPeriksa();else renderAtur();  
  }

  /\* \================= PELAKSANA \================= \*/  
  function chipsRow(items,sel,onPick){  
    var row=h('div',{cls:'chips'});  
    items.forEach(function(it){  
      var b=h('button',{type:'button','aria-pressed':it.id===sel?'true':'false',disabled:it.dis?true:null},it.label);  
      b.addEventListener('click',function(){onPick(it.id);});row.appendChild(b);  
    });  
    return row;  
  }  
  function totalLine(c){return c.done+'/'+c.total}

  function renderKerja(){  
    var box=\$('\#kerja');box.textContent='';  
    var D=today();  
    if(pinOpen){box.appendChild(pinCard());}  
    evKerjaBanner(box);  
    var pl=planOf(D);  
    if(pl&\&pl.x){box.appendChild(h('div',{cls:'card warn'},h('b',{text:'Kedai ditandai libur hari ini.'}),h('p',{cls:'small',text:pl.n\|\|''})));}  
    if(me.ad){  
      var ac=h('div',{cls:'card'},h('h3',{text:'Akun admin'}),h('p',{cls:'small muted',text:'Akun ini untuk mengatur dan memeriksa, jadi tidak absen dan tidak mengerjakan tugas shift. Buka tab Pemeriksa untuk approval dan raport, atau Perencana untuk mengatur sistem.'}));  
      var sb1=h('button',{type:'button',cls:'btn ghost',id:'bSimStaf',text:'Uji coba sebagai staf'}),sb2=h('button',{type:'button',cls:'btn ghost',id:'bSimHead',text:'Uji coba sebagai head'});  
      sb1.addEventListener('click',function(){simEnter('junior');});sb2.addEventListener('click',function(){simEnter('head');});  
      ac.appendChild(h('p',{cls:'small muted',text:'Mau mencoba tampilan dan alur pelaksana (absen, checklist, kasir, approval)? Mode uji coba memakai data asli sebagai contoh, tapi semua yang lo isi hanya di layar ini dan hilang saat keluar. Tidak ada yang tersimpan atau terkirim.'}));  
      ac.appendChild(h('div',{cls:'btnrow'},sb1,sb2));  
      box.appendChild(ac);  
      if(QAREA==='hd'&&\!qUsed){qUsed=true;}  
      if(QAREA==='kal'&&\!qUsed){qUsed=true;showTab('kopi');}  
      return;  
    }  
    if(midAuto(D,me.id)){kShift='sr';openKey='';kTahap='';}  
    autoPulang(D,me.id);  
    var att=myAtt(D,me.id);  
    if(\!liveAtt(D,me.id).length&&\!kShiftMan){renderAbsen(box,D,att);return;}  
    pickShift(D);  
    var a=attOf(D,me.id,kShift);  
    /\* kartu shift \*/  
    var top=h('div',{cls:'card shiftbar'});  
    if(att.length\>1)top.appendChild(chipsRow(att.map(function(x){return {id:x.sh,label:'Shift '+SH\[x.sh\].label};}),kShift,function(id){kShift=id;kShiftMan=true;openKey='';kTahap='';pulangArm=false;outOpen=false;renderKerja();}));  
    var cj=(JKM\[a.jk\]&\&JKM\[a.jk\].id\!==a.sh),jkLab=cj?JKM\[a.jk\].label:'Shift '+SH\[kShift\].label,jkWin=cj?JKM\[a.jk\].s.replace(':','.')+' sampai '+JKM\[a.jk\].e.replace(':','.'):SH\[kShift\].win;  
    top.appendChild(h('div',{cls:'who'},h('b',null,jkLab,h('span',{cls:'win',text:' ('+jkWin+')'})),h('span',{cls:'chip',text:POS\[a.ps\]}),h('span',{cls:'small muted',text:'masuk '+a.a+(a.b?' · pulang '+a.b:'')}),attLate(a)?h('span',{cls:'st late',text:'telat masuk'}):null,a.lp?h('span',{cls:'st late',text:'lupa pulang'}):null,a.rq==='ok'?h('span',{cls:'st setuju',text:'lanjut shift disetujui'}):null));  
    var mh=absDay(D,me.id);if(mh)top.appendChild(h('p',{cls:'small muted',id:'myHours',text:'Hari ini: masuk '+mh.a.replace(':','.')+(mh.open?' · sudah bekerja '+durShort(absNowMin(mh.a)):' · pulang '+(mh.b\|\|'-').replace(':','.')+' · total '+durShort(mh.tot\|\|0))}));  
    if(pl&\&pl.n)top.appendChild(h('p',{cls:'note',text:'Catatan hari ini: '+pl.n}));  
    if(a.pa)top.appendChild(h('p',{cls:'small muted',text:'Rencana area saya: '+a.pa.split(',').map(function(x){return AR\[x\].label;}).join(', ')}));  
    if(a.ps==='ks'){  
      var kb=h('button',{type:'button',cls:'btn ghost',text:'Buka bagian Kasir',id:'bToKasir'});  
      kb.addEventListener('click',function(){showTab('kasir');});top.appendChild(kb);  
    }  
    /\* lanjut shift pagi ke sore: perlu approval head \*/  
    var rq=myReq(D,me.id),rj=myRejected(D,me.id);  
    if(rq)top.appendChild(h('div',{cls:'banner info',id:'lanjutWait',text:'Pengajuan lanjut shift sore sudah dikirim. Menunggu persetujuan head.'}));  
    else if(rj)top.appendChild(h('p',{cls:'small',text:'Pengajuan lanjut shift sore ditolak '+(rj.ap\|\|'head')+'. Absen pulang seperti biasa.'}));  
    else if(canLanjut(D,me.id)){  
      var lb=h('button',{type:'button',cls:'btn ghost',id:'bLanjut',text:'Ajukan lanjut shift sore'});  
      lb.addEventListener('click',function(){reqLanjut(D,me.id);renderAll();});top.appendChild(lb);  
    }  
    if(a.b){  
      top.appendChild(h('p',{cls:'small muted',id:'outDone',text:'Sudah absen keluar jam '+a.b.replace(':','.')+'. Lo cuma bisa melihat shift ini.'}));  
      var again=h('button',{type:'button',cls:'btn',id:'bAbsenLagi',text:'Absen masuk shift lain'});  
      again.addEventListener('click',function(){kShiftMan=false;openKey='';kTahap='';renderKerja();});top.appendChild(again);  
    }else if(outOpen){  
      top.appendChild(outCard(D,a));  
    }else{  
      var warn=pulangArm?mySesOpen(D,kShift):\[\];  
      if(pulangArm&\&warn.length){top.appendChild(h('div',{cls:'banner'},'Masih ada area yang belum dikirim: '+warn.join(', ')+'. Tekan Absen keluar sekali lagi kalau tetap mau keluar.'));}  
      var bp=h('button',{type:'button',cls:'btn quiet',text:'Absen keluar',id:'bPulang'});  
      bp.addEventListener('click',function(){  
        var op=mySesOpen(D,kShift);  
        if(op.length&&\!pulangArm){pulangArm=true;renderKerja();return;}  
        pulangArm=false;outOpen=true;outMsg='';renderKerja();  
        var oi=\$('\#outPin');if(oi&\&oi.focus)oi.focus();  
      });  
      top.appendChild(bp);  
    }  
    box.appendChild(top);  
    if(QAREA==='ksr'&&\!qUsed){qUsed=true;showTab('kasir');return;}  
    if(QAREA==='kal'&&\!qUsed&&\!me.ad){showTab('kal');return;}  
    if(QAREA==='hd'&&\!qUsed&&\!isHead(me)){qUsed=true;box.appendChild(h('div',{cls:'banner',id:'hdOnly',text:'QR ini khusus head. Tugas lo ada di daftar tahap di bawah.'}));}  
    /\* parameter QR: langsung masuk ke area itu, bagian yang sedang berjalan \*/  
    if(own(AR,QAREA)&\&QAREA\!=='ksr'&\&QAREA\!=='pri'&&\!qUsed&&\!(QAREA==='hd'&&\!isHead(me))){  
      qUsed=true;  
      var qd=pickDef(D,kShift,me.id,QAREA);  
      if(qd){kTahap=qd.tp;kTahapAuto=false;openKey=qd.key;kelView=kelOpenFor(D,qd.ar);}  
    }  
    if(needRead(D))box.appendChild(readBox());  
    if(openKey){renderHandoverIn(box,D,true);renderAreaDetail(box,D);return;}  
    renderHandoverIn(box,D);  
    renderMtBox(box,D);  
    renderAreaMenu(box,D);  
    renderShiftBeres(box,D);  
    renderKal(box,D);  
    renderKel(box,D);  
    renderRest(box,D);  
    renderPribadi(box,D);  
    renderHandoverForm(box,D);  
  }  
  /\* \---------- Shift beres (Paket G1): layar head yang hanya menampilkan pengecualian \---------- \*/  
  function sbList(D,s){  
    var st=dayShiftStats(D,s);if(\!st.active)return null;  
    var o={belum:\[\],tunggu:\[\],kembali:\[\],tidak:\[\],refill:\[\],kel:\[\]};  
    st.rows.forEach(function(r){  
      var def=r.item.def;if(def.tp==='pri'\|\|def.tp==='ru')return;  
      if(r.st==='belum'&\&stageLock(def,D))return;  
      var lab=areaTitle(def);  
      if(r.st==='belum'\|\|r.st==='kerja')o.belum.push(lab);else if(r.st==='ajukan')o.tunggu.push(lab);else if(r.st==='kembali')o.kembali.push(lab);  
      def.tasks.forEach(function(t){var e=enOf(D,s,t,r.item.uid);if(e&\&e.s==='n')o.tidak.push(t.x+' ('+lab+'): '+(e.w\|\|'tanpa alasan'));});  
    });  
    o.refill=handoverExtra(D,s).noCek;  
    ronSlots(D).forEach(function(x){if(x.sh===s&&\!x.flex&\&x.st==='missed'&&\!x.e)o.kel.push(AR\[x.ar\].label+' '+x.t.replace(':','.'));});  
    o.total=o.belum.length+o.tunggu.length+o.kembali.length+o.tidak.length+o.refill.length+o.kel.length;  
    return o;  
  }  
  var sbOpen=false;  
  function renderShiftBeres(box,D){  
    if(\!isHead(me)\|\|me.ad)return;  
    var s=kShift,ex=sbList(D,s);if(\!ex)return;  
    var d=dayOf(D),ho=d&\&d.ho\[s\],done=\!\!(ho&\&ho.sd);  
    var card=h('details',{cls:'card',id:'sbCard'});card.open=sbOpen;  
    card.addEventListener('toggle',function(){sbOpen=card.open;});  
    card.appendChild(h('summary',null,h('b',{text:'Shift beres'}),' ',h('span',{cls:'st '+(done?'setuju':(ex.total?'ajukan':'')),text:done?'sudah':(ex.total?ex.total+' hal terbuka':'tidak ada yang terbuka')})));  
    var groups=\[\['Belum dikirim',ex.belum\],\['Menunggu approval',ex.tunggu\],\['Dikembalikan, belum dikirim ulang',ex.kembali\],\['Tidak dikerjakan',ex.tidak\],\['Refill belum dicek',ex.refill\],\['Cek Keliling terlewat',ex.kel\]\];  
    var any=false;  
    groups.forEach(function(g){  
      if(\!g\[1\].length)return;any=true;  
      var ul=h('ul',{cls:'mlist'});g\[1\].slice(0,8).forEach(function(x){ul.appendChild(h('li',null,h('span',{cls:'badge n',text:'belum'}),h('span',{text:x})));});  
      card.appendChild(h('p',{cls:'small',text:g\[0\]+':'}));card.appendChild(ul);  
      if(g\[1\].length\>8)card.appendChild(h('p',{cls:'small muted',text:'dan '+(g\[1\].length-8)+' lainnya'}));  
    });  
    if(\!any)card.appendChild(h('p',{cls:'small muted',text:'Tidak ada yang tertinggal.'}));  
    if(done){  
      card.appendChild(h('p',{cls:'small',id:'sbDone',text:'Shift beres jam '+ho.sd.replace(':','.')+' oleh '+nameOf(ho.sb)+(ho.sx?', saat itu '+ho.sx+' hal masih terbuka (tercatat di serah terima)':'')+'.'}));  
      var re=h('button',{type:'button',cls:'btn quiet',id:'bBeresBuka',text:'Buka lagi'});  
      re.addEventListener('click',function(){setHo(D,s,{sd:'',sb:'',sx:0});renderKerja();});card.appendChild(re);  
    }else{  
      card.appendChild(h('p',{cls:'small muted',text:'Yang masih terbuka tidak menghalangi, tapi ikut tercatat di serah terima untuk shift berikutnya.'}));  
      var b=h('button',{type:'button',cls:'btn',id:'bBeres',text:'Shift beres'});  
      b.addEventListener('click',function(){var e2=sbList(D,s);setHo(D,s,{sd:clockT(),sb:me.id,sx:e2?e2.total:0});renderKerja();});card.appendChild(b);  
    }  
    box.appendChild(card);  
  }  
  function mySesOpen(D,s){  
    var out=\[\];sessionDefs(D,s).forEach(function(def){  
      if(def.tp==='pri'\|\|def.tp==='ru')return;  
      var ses=sesOf(D,sesKey(def,me.id));  
      if(ses&\&ses.own===me.id&&(sstat(ses,def)==='kerja'\|\|sstat(ses,def)==='kembali'))out.push(areaTitle(def));  
    });  
    return out;  
  }  
  function areaTitle(def){  
    if(def.tp==='pri')return 'Tugas pribadi';  
    if(def.tp==='ru')return 'Rutin harian (head)';  
    if(def.ar==='ksr')return 'Kasir · '+TH\[def.tp\].label;  
    return AR\[def.ar\].label+' · '+thLabel(def.tp);  
  }  
  /\* absen keluar: pakai PIN supaya tidak terpencet orang lain. Bisa juga membatalkan absen masuk yang salah shift (selama belum ada tugas dikerjakan). \*/  
  function outCard(D,a){  
    var c=h('div',{cls:'outcard',id:'outCard'});  
    c.appendChild(h('p',{cls:'small',text:'Absen keluar dari shift '+SH\[a.sh\].label+'. Masukkan PIN lo untuk konfirmasi.'}));  
    var pin=h('input',{type:'password',id:'outPin',placeholder:'PIN',autocomplete:'off',maxlength:'24','aria-label':'PIN untuk absen keluar'});  
    if(\!SIM)pin.setAttribute('inputmode',pinNumeric(me)?'numeric':'text');  
    var msg=h('p',{cls:'small',id:'outMsg',style:'color:var(--miss)',text:outMsg});  
    var ok=h('button',{type:'button',cls:'btn',id:'bOutOk',text:'Absen keluar'}),no=h('button',{type:'button',cls:'btn quiet',id:'bOutNo',text:'Batal'});  
    var cx=h('button',{type:'button',cls:'btn quiet',id:'bBatalAbsen',text:'Salah shift? Batalkan absen masuk ini'});  
    function go(){  
      if(\!pinOk(me,pin.value)){outMsg='PIN salah.';msg.textContent=outMsg;return;}  
      outOpen=false;outMsg='';setAtt(D,me.id,a.sh,{b:clockT()});kShiftMan=false;flushNow();renderAll();  
    }  
    ok.addEventListener('click',go);  
    pin.addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();go();}});  
    no.addEventListener('click',function(){outOpen=false;outMsg='';renderKerja();});  
    cx.addEventListener('click',function(){  
      if(\!pinOk(me,pin.value)){outMsg='PIN salah.';msg.textContent=outMsg;return;}  
      if(shiftWorkBy(D,a.sh,me.id)){outMsg='Lo sudah mengerjakan tugas di shift ini, jadi absennya nggak bisa dibatalkan. Pakai Absen keluar saja.';msg.textContent=outMsg;return;}  
      outOpen=false;outMsg='';cancelAtt(D,me.id,a.sh);kShift='';kShiftMan=false;flushNow();renderAll();  
    });  
    c.append(pin,msg,h('div',{cls:'btnrow'},ok,no),cx);  
    return c;  
  }  
  function readBox(){  
    var b=h('div',{cls:'card hc-lock',id:'rdLock'},h('b',{text:'Baca serah terima dulu'}),h('p',{cls:'small',text:'Tugas dibuka setelah lo membaca serah terima dari shift sebelumnya.'}));  
    var bt=h('button',{type:'button',cls:'btn',id:'bBukaHo',text:'Buka serah terima'});  
    bt.addEventListener('click',function(){hcTab='in';hcOpen=true;goTab('home');});b.appendChild(bt);return b;  
  }  
  function renderAbsen(box,D,att){  
    var m=nowBiz();  
    if(\!absShift\|\|\!JKM\[absShift\])absShift=curJkGuess();  
    var card=h('div',{cls:'card'});  
    card.appendChild(h('h3',{text:'Absen masuk'}));  
    if(att&\&att.length)card.appendChild(h('p',{cls:'small muted',id:'absPrev',text:'Sudah absen hari ini: '+att.map(function(x){return SH\[x.sh\].label+' '+x.a.replace(':','.')+(x.b?' sampai '+x.b.replace(':','.'):'')+(x.lp?' (lupa pulang)':'');}).join(' · ')+'. Pilih shift berikutnya di bawah. Ganti akun? Tekan Keluar di pojok atas.'}));  
    if(att&\&att.length){var vr=h('div',{cls:'btnrow',id:'absView'});att.forEach(function(x){var vb=h('button',{type:'button',cls:'btn quiet','data-view':x.sh,text:'Lihat shift '+SH\[x.sh\].label.toLowerCase()+' tadi'});vb.addEventListener('click',function(){kShift=x.sh;kShiftMan=true;openKey='';kTahap='';renderKerja();});vr.appendChild(vb);});card.appendChild(vr);}  
    card.appendChild(h('details',{cls:'fold',id:'absRule'},h('summary',{text:'Aturan absen'}),h('p',{cls:'small muted',text:'Absen di web ini untuk checklist. Absen Majo tetap lo lakukan seperti biasa. Absen dibuka 30 menit sebelum jam masuk, dan telat kalau lewat '+NN('tl')+' menit.'})));  
    card.appendChild(h('p',{cls:'small',text:'Jam kerja'}));  
    var jkItems=JK.map(function(j){  
      var lockedJk=(m\<jkOpens(j))\|\|(j.sh==='pg'&\&m\>=shiftLockMin('pg'));  
      return {id:j.id,label:j.label+' '+j.s.replace(':','.')+' sampai '+j.e.replace(':','.'),dis:lockedJk};  
    });  
    if(jkItems.every(function(x){return x.dis;}))jkItems.forEach(function(x){x.dis=false;});  
    var cur=jkItems.filter(function(x){return x.id===absShift;})\[0\];  
    if(cur&\&cur.dis){var ok0=jkItems.filter(function(x){return \!x.dis;})\[0\];if(ok0)absShift=ok0.id;}  
    card.appendChild(chipsRow(jkItems,absShift,function(id){absShift=id;absPos='';renderKerja();}));  
    var jk=JKM\[absShift\],shDay=jk.sh;  
    if((jk.id==='m1'\|\|jk.id==='m2')&\&m\<15\*60)card.appendChild(h('p',{cls:'small muted',text:'Middle: pagi dulu, lalu otomatis sore jam 15.00 tanpa approval.'}));  
    var allowed=posAllowed(me,shDay,D);  
    if(\!absPos\|\|allowed.indexOf(absPos)\<0)absPos=allowed\[allowed.indexOf('hb')\>=0?allowed.indexOf('hb'):0\];  
    card.appendChild(h('p',{cls:'small',text:'Posisi hari ini'}));  
    card.appendChild(chipsRow(allowed.map(function(p){return {id:p,label:POS\[p\]};}),absPos,function(id){absPos=id;renderKerja();}));  
    card.appendChild(h('p',{cls:'small',text:'Area yang dipegang (boleh dilewati)'}));  
    var plRow=h('div',{cls:'chips'});  
    AREAS.filter(function(a){return a.id\!=='pri'&\&a.id\!=='hd';}).forEach(function(a){  
      var on=\!\!absPlan\[a.id\],b=h('button',{type:'button','aria-pressed':on?'true':'false',text:a.label});  
      b.addEventListener('click',function(){absPlan\[a.id\]=\!absPlan\[a.id\];renderKerja();});plRow.appendChild(b);  
    });  
    card.appendChild(plRow);  
    var late=m\>minOf(jk.s)+NN('tl');  
    if(late)card.appendChild(h('p',{cls:'small',style:'color:var(--miss)',text:'Sudah lewat '+hmDot(minOf(jk.s)+NN('tl'))+'. Absen ini akan ditandai telat masuk.'}));  
    var go=h('button',{type:'button',cls:'btn',text:'Absen masuk',id:'bAbsen'});  
    go.addEventListener('click',function(){  
      var al=posAllowed(me,JKM\[absShift\].sh,D);if(al.indexOf(absPos)\<0)absPos=al\[0\];  
      var pa=Object.keys(absPlan).filter(function(k){return absPlan\[k\];}).join(',');absPlan={};  
      var sh2=doAbsen(D,me.id,absShift,absPos,pa);  
      var pdef=sessionDefs(D,sh2).filter(function(d){return d.tp==='pri';})\[0\];  
      if(pdef){var ps0=sesOf(D,sesKey(pdef,me.id));if(\!ps0\|\|\!ps0.own)setSes(D,sesKey(pdef,me.id),{own:me.id,a:clockT()});}  
      kShift=sh2;kShiftMan=false;kTahap='';openKey='';outOpen=false;flushNow();renderAll();  
    });  
    card.appendChild(go);  
    box.appendChild(card);  
  }  
  function pinCard(){  
    var c=h('div',{cls:'card'});c.appendChild(h('h3',{text:'Ganti PIN'}));  
    var o=h('input',{type:'password',placeholder:'PIN lama',autocomplete:'off',maxlength:'24'}),n1=h('input',{type:'password',placeholder:'PIN baru (angka)',autocomplete:'off',maxlength:'8',inputmode:'numeric'}),n2=h('input',{type:'password',placeholder:'Ulangi PIN baru',autocomplete:'off',maxlength:'8',inputmode:'numeric'});  
    var msg=h('p',{cls:'small',style:'color:var(--miss)'});  
    var ok=h('button',{type:'button',cls:'btn',text:'Simpan PIN'}),no=h('button',{type:'button',cls:'btn quiet',text:'Batal'});  
    ok.addEventListener('click',function(){  
      if(\!pinMatch(me,o.value)){msg.textContent='PIN lama salah.';return;}  
      var pm2=pinMsg(n1.value);if(pm2){msg.textContent=pm2;return;}  
      if(n1.value\!==n2.value){msg.textContent='Dua PIN baru nggak sama.';return;}  
      var cc=cp(me);pinSet(cc,n1.value,1);cc.u=now();S.staff\[me.id\]=cc;me=cc;persist();pinOpen=false;renderAll();  
    });  
    no.addEventListener('click',function(){pinOpen=false;renderKerja();});  
    c.append(o,n1,n2,msg,h('div',{cls:'btnrow'},ok,no));  
    return c;  
  }  
  \$('\#bPin').addEventListener('click',function(){pinOpen=true;showTab('kerja');});  
  \$('\#lgName').addEventListener('change',function(){var u1=S.staff\[this.value\];\$('\#lgPin').setAttribute('inputmode',(lgStage==='new'\|\|pinNumeric(u1))?'numeric':'text');});  
  \$('\#bOut').addEventListener('click',logOut);

  /\* serah terima dari shift sebelumnya \*/  
  function prevHandover(D,s){  
    if(s==='sr')return {day:D,sh:'pg'};  
    return {day:addDays(D,-1),sh:'sr'};  
  }  
  function handoverSummary(D,s){  
    var st=dayShiftStats(D,s),lines=\[\];  
    if(\!st.active)return {st:st,lines:\['Shift ini belum tercatat.'\],tidak:\[\],kembali:\[\]};  
    var tidak=\[\],kembali=\[\];  
    st.rows.forEach(function(r){  
      var def=r.item.def,d=dayOf(D);  
      if(r.ses&\&r.ses.ap&\&r.ses.ap.res==='ret'&\&r.st==='kembali')kembali.push(areaTitle(def)+': '+r.ses.ap.note);  
      def.tasks.forEach(function(t){  
        var e=enOf(D,s,t,r.item.uid);  
        if(\!e){if(def.tp\!=='pri')tidak.push(t.x+' ('+areaTitle(def)+') belum dikerjakan');}  
        else if(e.s==='n')tidak.push(t.x+' ('+areaTitle(def)+'): '+(e.w\|\|'tanpa alasan'));  
      });  
    });  
    return {st:st,tidak:tidak,kembali:kembali,ex:handoverExtra(D,s)};  
  }  
  /\* bagian serah terima yang disusun otomatis dari data shift: refill, prepare, cek keliling, supplier \*/  
  function handoverExtra(D,s){  
    var ex={refill:\[\],noCek:\[\],prep:\[\],aman:\[\],pcOk:false,ron:\[\],sup:\[\]};  
    RON\_AREAS.concat(\['ksr'\]).forEach(function(ar){  
      if(ar==='ksr')return;  
      var items=itemsOf(ar);if(\!items.length)return;  
      var l=rfList(D,s,ar);  
      if(l.length)ex.refill.push({ar:ar,items:l.map(function(e){return e.n;})});  
      var d=dayOf(D),cek=false;  
      if(d)Object.keys(d.rc).forEach(function(k){if(k.indexOf(s+'\|'+ar+'\|')===0&\&d.rc\[k\].s)cek=true;});  
      if(\!cek&\&sessionDefs(D,s).some(function(df){return df.ar===ar&\&needRefill(df);}))ex.noCek.push(AR\[ar\].label);  
    });  
    var pl=ppList(D,s);  
    pl.forEach(function(x){ex.prep.push(x.e.n+' '+x.e.q+(x.e.tg?' (produksi '+fmtShort(x.e.tg)+')':'')+(x.e.bt?' batch '+x.e.bt:''));});  
    ex.pcOk=\!\!pcOf(D,s);  
    if(ex.pcOk){var made={};ppList(D,s).forEach(function(x){if(x.e.it)made\[x.e.it\]=1;});PREPS().forEach(function(p){if(\!p.ex&&\!made\[p.id\])ex.aman.push(p.n);});}  
    ronSlots(D).filter(function(x){return x.sh===s&\&x.e&\&x.e.r==='tm'&&\!x.e.fx;}).forEach(function(x){ex.ron.push(AR\[x.ar\].label+' '+x.t.replace(':','.')+': '+x.e.is.join(', ')+(x.e.nt?' ('+x.e.nt+')':''));});  
    SUPS().forEach(function(u){var st=supStatus(u,D);if(st.due)ex.sup.push((u.k\|\|u.n)+' ('+u.n+') waktunya cek restock');});  
    ex.kal=kalSummary(D,s);  
    ex.stok=skHandover(D,s);  
    ex.lp=lpHandover(D,s);  
    return ex;  
  }  
  function renderHandoverIn(box,D,onlyUnread){  
    var p=prevHandover(D,kShift),d=dayOf(p.day),ho=d&\&d.ho\[p.sh\];  
    var sm=handoverSummary(p.day,p.sh);  
    if(\!sm.st.active&&\!ho)return;  
    var rk=p.sh+'\|'+me.id,read=d&\&d.rd\[rk\];  
    var det=h('details',{cls:'card'+(read?'':' ok')});det.open=\!read\|\|\!\!hoOpen\['in'\];  
    det.addEventListener('toggle',function(){hoOpen\['in'\]=det.open;});  
    det.appendChild(h('summary',null,h('b',{text:'Serah terima dari shift '+SH\[p.sh\].label+' ('+fmtShort(p.day)+')'}),read?h('span',{cls:'st setuju',text:'sudah dibaca'}):h('span',{cls:'st ajukan',text:'baca dulu'})));  
    var body=h('div',{cls:'panel',style:'gap:8px;margin-top:8px'});  
    hoView(body,D,kShift,renderKerja,true);  
    if(\!read){var b=h('button',{type:'button',cls:'btn',text:'Sudah saya baca'});b.addEventListener('click',function(){ensureDay(p.day).rd\[rk\]={a:clockT(),u:now()};persist();renderKerja();});body.appendChild(b);}  
    det.appendChild(body);box.appendChild(det);  
  }  
  function renderHandoverForm(box,D){  
    var s=kShift,d=dayOf(D),ho=(d&\&d.ho\[s\])\|\|{hd:'',st:'',al:'',ps:'',by:'',u:0};  
    var det=h('details',{cls:'card'});det.open=\!\!hoOpen.out;det.addEventListener('toggle',function(){hoOpen.out=det.open;});  
    det.appendChild(h('summary',null,h('b',{text:'Serah terima shift '+SH\[s\].label+' (untuk shift berikutnya)'})));  
    det.appendChild(h('p',{cls:'small muted',text:'Refill, prepare, dan temuan Cek Keliling masuk otomatis dari catatan shift. Di sini cukup isi catatan tambahan.'}));  
    var body=h('div',{cls:'panel',style:'gap:10px;margin-top:8px'});  
    var head=isHead(me)\|\|(attOf(D,me.id,s)&&(attOf(D,me.id,s).ps==='hb'\|\|attOf(D,me.id,s).ps==='hp'));  
    var tHd=h('textarea',{maxlength:'600',placeholder:head?'Catatan head untuk shift berikutnya':'Hanya head yang mengisi bagian ini',disabled:head?null:true,id:'hoHd'});tHd.value=ho.hd;  
    var tSt=h('textarea',{maxlength:'400',placeholder:'Stok yang menipis atau kosong',id:'hoSt'});tSt.value=ho.st;  
    var tAl=h('textarea',{maxlength:'400',placeholder:'Alat yang bermasalah',id:'hoAl'});tAl.value=ho.al;  
    var tPs=h('textarea',{maxlength:'400',placeholder:'Pesan untuk shift berikutnya',id:'hoPs'});tPs.value=ho.ps;  
    var tPn=h('textarea',{maxlength:'400',placeholder:head?'Catatan prepare (mis. bahan yang perlu dibuat besok)':'Hanya head yang mengisi bagian ini',disabled:head?null:true,id:'hoPn'});tPn.value=ho.pn\|\|'';  
    var tGr=h('textarea',{maxlength:'400',placeholder:'Grinder: burr, setting, hasil gilingan',id:'hoGr'});tGr.value=ho.gr\|\|'';  
    var tMc=h('textarea',{maxlength:'400',placeholder:'Mesin: tekanan, steam, suhu, kebocoran',id:'hoMc'});tMc.value=ho.mc\|\|'';  
    var tBn=h('textarea',{maxlength:'400',placeholder:'Beans: stok, kondisi, roast date',id:'hoBn'});tBn.value=ho.bn\|\|'';  
    var tQi=h('textarea',{maxlength:'400',placeholder:'Masalah kualitas yang ditemukan',id:'hoQi'});tQi.value=ho.qi\|\|'';  
    var tPa=h('textarea',{maxlength:'400',placeholder:'Penyesuaian yang masih harus dilakukan shift berikutnya',id:'hoPa'});tPa.value=ho.pa\|\|'';  
    body.appendChild(h('label',{cls:'f'},'Kondisi grinder',tGr));body.appendChild(h('label',{cls:'f'},'Kondisi mesin',tMc));body.appendChild(h('label',{cls:'f'},'Kondisi beans',tBn));  
    body.appendChild(h('label',{cls:'f'},'Quality issues',tQi));body.appendChild(h('label',{cls:'f'},'Pending adjustment',tPa));  
    body.appendChild(h('label',{cls:'f'},'Catatan head',tHd));  
    body.appendChild(h('label',{cls:'f'},'Catatan prepare',tPn));  
    body.appendChild(h('label',{cls:'f'},'Stok',tSt));body.appendChild(h('label',{cls:'f'},'Kondisi alat',tAl));body.appendChild(h('label',{cls:'f'},'Pesan untuk shift berikutnya',tPs));  
    var sv=h('button',{type:'button',cls:'btn',text:'Simpan serah terima',id:'hoSave'});  
    var info=h('span',{cls:'saved',text:ho.u?('Tersimpan '+ho.by):''});  
    sv.addEventListener('click',function(){  
      var patch={st:tSt.value,al:tAl.value,ps:tPs.value,gr:tGr.value,mc:tMc.value,bn:tBn.value,qi:tQi.value,pa:tPa.value,by:me.n,ha:clockT()};  
      if(head){patch.hd=tHd.value;patch.pn=tPn.value;}  
      setHo(D,s,patch);hoOpen.out=true;info.textContent='Tersimpan';  
    });  
    body.appendChild(h('div',{cls:'btnrow'},sv,info));  
    det.appendChild(body);box.appendChild(det);  
  }

  function renderPribadi(box,D){  
    var def=sessionDefs(D,kShift).filter(function(d){return d.tp==='pri';})\[0\];if(\!def)return;  
    var key=sesKey(def,me.id),ses=sesOf(D,key);  
    if(\!ses\|\|\!ses.own){ses=setSes(D,key,{own:me.id,a:clockT()});}  
    var c=counts(D,def,me.id);  
    var det=h('details',{cls:'grp'+(c.pend===0?' complete':'')});det.open=c.pend\>0;  
    det.appendChild(h('summary',null,h('span',{cls:'chev'}),h('span',{cls:'gt',text:'Tugas pribadi saya'}),h('span',{cls:'cnt',text:totalLine(c)})));  
    var rdp=\!needRead(D);  
    def.tasks.forEach(function(t){det.appendChild(taskRow(D,def,t,me.id,rdp,key));});  
    box.appendChild(det);  
  }

  /\* ada Cek Keliling yang sedang dibuka dan belum diisi untuk area ini \*/  
  function kelAreaOf(ar){return ar==='hd'?'bar':((own(AR,ar)&\&RON\_AREAS.indexOf(ar)\>=0)?ar:'');}  
  function kelOpenFor(D,ar){  
    var k=kelAreaOf(ar);if(\!k)return false;  
    return ronSlots(D).some(function(x){return x.ar===k&&\!x.flex&&(x.st==='open'\|\|x.st==='late')&&\!x.e;});  
  }  
  /\* menu area: satu kotak per area, isinya bagian yang sedang berjalan menurut jam dan shift \*/  
  function renderAreaMenu(box,D){  
    var all=sessionDefs(D,kShift).filter(function(d){return d.tp\!=='pri'&\&d.ar\!=='ksr'&&(d.ar\!=='hd'\|\|isHead(me))&&(d.tp\!=='ru'\|\|isHead(me));});  
    if(\!all.length){box.appendChild(h('p',{cls:'empty',text:'Belum ada tugas untuk shift ini.'}));return;}  
    box.appendChild(h('h3',{cls:'amenu-h',text:'Pilih area'}));  
    var grid=h('div',{cls:'amenu',id:'amenu'});  
    var seen={};  
    function tile(label,def,sub){  
      var key=def.key,ses=sesOf(D,sesKey(def,me.id)),st=sstat(ses,def),c=counts(D,def,me.id);  
      var done=all.filter(function(d){return d.ar===def.ar&\&sstat(sesOf(D,sesKey(d,me.id)),d)==='setuju';}).length;  
      var n=all.filter(function(d){return d.ar===def.ar;}).length;  
      var lk=ses?'':stageLock(def,D);  
      var b=h('button',{type:'button',cls:'acard s-'+st+(lk?' dis':'')+(needRead(D)?' rdl':''),'data-ar':def.ar});  
      b.appendChild(h('div',null,h('b',{text:label}),h('small',{text:sub+' '+totalLine(c)}),h('small',{text:n+' bagian · '+done+' selesai'+(lk?' · '+lk:'')}),kelOpenFor(D,def.ar)?h('small',{cls:'kcue',text:'Cek keliling: isi sekarang'}):null));  
      b.appendChild(h('span',{cls:'st '+st,text:stLabel(st,def)}));  
      b.appendChild(h('div',{cls:'bar'},h('i',{style:'width:'+Math.round(c.total?c.done/c.total\*100:0)+'%'})));  
      b.addEventListener('click',function(){kTahap=def.tp;kTahapAuto=false;openKey=key;priView=false;rfView=false;kelView=kelOpenFor(D,def.ar);renderKerja();window.scrollTo(0,0);});  
      grid.appendChild(b);  
    }  
    AREAS.forEach(function(a){  
      if(a.id==='pri'\|\|a.id==='ksr'\|\|seen\[a.id\]\|\|(a.id==='hd'&&\!isHead(me)))return;seen\[a.id\]=1;  
      var cur=pickDef(D,kShift,me.id,a.id);if(\!cur)return;  
      tile(a.label,cur,thLabel(cur.tp));  
    });  
    var ru=all.filter(function(d){return d.tp==='ru';})\[0\];  
    if(ru)tile('Rutin harian (head)',ru,thLabel('ru'));  
    var kb=h('button',{type:'button',cls:'acard to-kasir',id:'aKasir'});  
    kb.appendChild(h('div',null,h('b',{text:'Kasir'}),h('small',{text:'Buka dan tutup kasir'})));  
    kb.addEventListener('click',function(){showTab('kasir');window.scrollTo(0,0);});  
    grid.appendChild(kb);  
    box.appendChild(grid);  
  }

  function gotoEdit(ar,tp){aView='tugas';aAr=ar;aTp=tp;eTask='';addOpen=false;showTab('atur');renderAtur();window.scrollTo(0,0);}  
  /\* \---------- detail area \---------- \*/  
  function renderAreaDetail(box,D){  
    var def=sessionDefs(D,kShift).filter(function(d){return d.key===openKey;})\[0\];  
    if(\!def){openKey='';kelView=false;renderKerja();return;}  
    var back=h('button',{type:'button',cls:'btn quiet back',text:'← Kembali ke daftar area'});  
    back.addEventListener('click',function(){openKey='';kelView=false;priView=false;rfView=false;renderKerja();window.scrollTo(0,0);});  
    box.appendChild(back);  
    var kelAr=kelAreaOf(def.ar);  
    /\* tab bagian untuk area ini \*/  
    if(def.ar\!=='all'){  
      var defs=sessionDefs(D,kShift).filter(function(d){return d.ar===def.ar&\&d.tp\!=='pri'&\&d.tp\!=='ru';});  
      var strip=h('div',{cls:'chips tabs2',id:'areaTabs',role:'group','aria-label':'Bagian'});  
      defs.forEach(function(d){  
        var c=counts(D,d,me.id),on=\!kelView&&\!priView&&\!rfView&\&d.key===def.key,ea=isEarly(d,D);  
        var bt=h('button',{type:'button',cls:ea?'ea':'','aria-pressed':on?'true':'false','data-tp':d.tp},thLabel(d.tp)+' '+c.done+'/'+c.total);  
        bt.addEventListener('click',function(){kTahap=d.tp;kTahapAuto=false;openKey=d.key;kelView=false;priView=false;rfView=false;renderKerja();window.scrollTo(0,0);});  
        strip.appendChild(bt);  
      });  
      if(kelAr&&(\!flexOf(kelAr)\|\|isHead(me))){  
        var open=kelOpenFor(D,def.ar);  
        var kb=h('button',{type:'button',cls:open?'now':'','aria-pressed':kelView?'true':'false','data-tp':'kel'},'Cek keliling'+(open?' · isi sekarang':''));  
        kb.addEventListener('click',function(){kelView=true;priView=false;rfView=false;renderKerja();window.scrollTo(0,0);});  
        strip.appendChild(kb);  
      }  
      if(RFAREAS.indexOf(def.ar)\>=0&\&itemsOf(def.ar).length){  
        var rcd=rcAny(D,kShift,def.ar);  
        var rb=h('button',{type:'button','aria-pressed':rfView?'true':'false','data-tp':'rf'},'Refill'+(rcd?' ✓':''));  
        rb.addEventListener('click',function(){rfView=true;kelView=false;priView=false;renderKerja();window.scrollTo(0,0);});  
        strip.appendChild(rb);  
      }  
      var pdef=sessionDefs(D,kShift).filter(function(d){return d.tp==='pri';})\[0\];  
      if(pdef&&\!me.ad){  
        var pcn=counts(D,pdef,me.id);  
        var pb=h('button',{type:'button','aria-pressed':priView?'true':'false','data-tp':'pri'},'Pribadi '+pcn.done+'/'+pcn.total);  
        pb.addEventListener('click',function(){priView=true;kelView=false;rfView=false;renderKerja();window.scrollTo(0,0);});  
        strip.appendChild(pb);  
      }  
      box.appendChild(strip);  
    }  
    if(rfView&\&RFAREAS.indexOf(def.ar)\>=0&\&itemsOf(def.ar).length){renderRefillBoard(box,D,def);return;}  
    if(priView){renderPribadi(box,D);return;}  
    if(kelView&\&kelAr&&(\!flexOf(kelAr)\|\|isHead(me))){  
      var before=box.childNodes.length;  
      renderKelCard(box,D,kelAr);  
      if(box.childNodes.length===before)box.appendChild(h('p',{cls:'small muted',id:'kelNone',text:'Tidak ada Cek Keliling '+AR\[kelAr\].label+' yang perlu diisi sekarang.'}));  
      return;  
    }  
    areaBody(box,D,def,false);  
  }  
  /\* isi detail satu sesi (area x tahap). inline \= dipakai di tab Kasir \*/  
  function areaBody(box,D,def,inline){  
    var key=sesKey(def,me.id),ses=sesOf(D,key),st=sstat(ses,def),c=counts(D,def,me.id);  
    var isKas=def.ar==='ksr',lk=stageLock(def,D);  
    var rdl=needRead(D);  
    var head=h('div',{cls:'card'});  
    head.appendChild(h('div',{cls:'who'},h('h3',{text:areaTitle(def)}),h('span',{cls:'st '+st,text:stLabel(st,def)}),ses&\&ses.lt?h('span',{cls:'st late',text:'terlambat'}):null,ses&\&ses.ea?h('span',{cls:'st ajukan',text:'diisi lebih awal'}):null));  
    head.appendChild(h('p',{cls:'small muted',text:'Selesai '+totalLine(c)+(def.dl?' · batas kirim '+def.dl.replace(':','.'):'')}));  
    if(lk)head.appendChild(h('div',{cls:'banner',id:'lockMsg',text:lk+'.'}));  
    var mine=ses&\&ses.own===me.id,locked=mine&&(st==='ajukan'\|\|st==='setuju'&\&def.tp\!=='pri'&\&def.tp\!=='ru');  
    var att0=attOf(D,me.id,def.sh),gone=\!\!(att0&\&att0.b&\&D===today()&&\!me.ad);  
    if(gone){locked=true;head.appendChild(h('div',{cls:'banner info',id:'goneMsg',text:'Lo sudah absen keluar dari shift '+SH\[def.sh\].label.toLowerCase()+' jam '+att0.b.replace(':','.')+'. Isi tidak bisa diubah lagi. Absen masuk dulu kalau perlu lanjut.'}));}  
    /\* orang kedua yang ikut scan boleh mencentang: namanya tertera di tiap tugas dan tercatat sebagai pembantu \*/  
    var frozen=(st==='ajukan')\|\|(st==='setuju'&\&def.tp\!=='pri'&\&def.tp\!=='ru');  
    var other=\!\!(ses&\&ses.own&&\!mine&&\!me.ad&\&def.tp\!=='pri'&\&def.tp\!=='ru'&&\!frozen&&\!isKas&\&attOk(attOf(D,me.id,def.sh))&&\!(attOf(D,me.id,def.sh)\|\|{}).b);  
    if(\!ses\|\|\!ses.own){  
      var early=\!\!lk,soft=stageEarly(def,D);  
      var denied=(def.tp==='ru'&&\!isHead(me));  
      var pics=isKas?kasirPic(D,def.sh):\[\];  
      var kdenied=isKas&\&pics.length\>0&\&pics.indexOf(me.id)\<0&&\!isHead(me);  
      var go=h('button',{type:'button',cls:'btn',text:'Mulai mengerjakan',id:'bMulai',disabled:(early\|\|denied\|\|kdenied\|\|rdl)?true:null});  
      function begin(ea){setSes(D,key,{own:me.id,a:clockT(),hp:\[\],sb:'',ap:null,ea:ea?1:0});earlyAsk\[key\]=false;refresh();}  
      go.addEventListener('click',function(){  
        if(soft){earlyAsk\[key\]=true;refresh();return;}  
        begin(false);  
      });  
      if(soft&\&earlyAsk\[key\]){  
        head.appendChild(h('div',{cls:'banner info',id:'earlyAsk'},soft+'. Tetap isi? Ini akan tercatat sebagai diisi lebih awal.'));  
        var yb=h('button',{type:'button',cls:'btn',id:'bMulaiOk',text:'Ya, tetap isi'}),nb=h('button',{type:'button',cls:'btn quiet',id:'bMulaiNo',text:'Batal'});  
        yb.addEventListener('click',function(){begin(true);});  
        nb.addEventListener('click',function(){earlyAsk\[key\]=false;refresh();});  
        head.appendChild(h('div',{cls:'btnrow'},yb,nb));  
      }else{  
        if(soft)head.appendChild(h('p',{cls:'small muted',id:'earlyNote',text:soft+'. Tetap bisa diisi, tercatat lebih awal.'}));  
        head.appendChild(go);  
      }  
      if(denied)head.appendChild(h('p',{cls:'small muted',text:'Rutin harian hanya untuk head.'}));  
      if(kdenied)head.appendChild(h('p',{cls:'small muted',text:'Penanggung jawab kasir shift ini: '+pics.map(nameOf).join(', ')+'. Minta mereka memulai, atau head yang menggantikan.'}));  
    }else if(\!mine){  
      head.appendChild(h('p',{cls:'small',text:'Dikerjakan oleh '+nameOf(ses.own)+'.'+(other&&\!lk?' Lo boleh ikut mencentang, nama lo tercatat.':' Lo lihat saja, atau ikut bantu.')}));  
      var helping=ses.hp.indexOf(me.id)\>=0;  
      var hb=h('button',{type:'button',cls:'btn quiet',text:helping?'Berhenti membantu':'Saya bantu'});  
      hb.addEventListener('click',function(){var l=ses.hp.slice();var i=l.indexOf(me.id);if(i\>=0)l.splice(i,1);else l.push(me.id);setSes(D,key,{hp:l});refresh();});  
      head.appendChild(hb);  
    }else if(mine&&\!isKas&\&def.tp\!=='pri'&\&def.tp\!=='ru'&&\!locked&\&c.done===0&\&c.no===0&&\!(ses.ap)){  
      var bm=h('button',{type:'button',cls:'btn quiet',id:'bBatalMulai',text:'Salah tekan? Batalkan mulai'});  
      bm.addEventListener('click',function(){setSes(D,key,{own:'',a:'',hp:\[\],ea:0});earlyAsk\[key\]=false;refresh();});  
      head.appendChild(bm);  
    }  
    if(ses&\&ses.ap&\&ses.ap.res==='ret'&\&st==='kembali')head.appendChild(h('div',{cls:'banner'},'Dikembalikan oleh '+ses.ap.by+' ('+ses.ap.at+'): '+ses.ap.note));  
    if(ses&\&ses.ap&\&ses.ap.res==='ok')head.appendChild(h('p',{cls:'small',text:'Disetujui oleh '+ses.ap.by+' jam '+ses.ap.at+(ses.ap.self?' (diperiksa sendiri, menunggu konfirmasi admin'+(ses.ap.cf?': sudah dikonfirmasi '+ses.ap.cf:'')+')':'')}));  
    if(me.ad&\&def.tp\!=='pri'&\&def.tp\!=='ru'&\&def.tasks.length){  
      var ed=h('button',{type:'button',cls:'btn quiet',text:'Edit isi tugas area ini',id:'bEditArea'});  
      ed.addEventListener('click',function(){gotoEdit(def.ar,def.tp);});  
      head.appendChild(ed);  
    }  
    box.appendChild(head);  
    var editable=((mine&&\!locked&&\!lk&&\!gone)\|\|(other&&\!lk))&&\!rdl;  
    var formApi=null;  
    if(isKas&&(def.tp==='bk'\|\|def.tp==='tk'))formApi=kasForm(box,D,def,editable);  
    if(def.ar==='bar'&&(def.tp==='cp'\|\|def.tp==='cl')&&\!inline)skTaskCard(box,D,def);  
    /\* daftar tugas per grup \*/  
    var groups={},order=\[\];  
    def.tasks.forEach(function(t){if(\!groups\[t.g\]){groups\[t.g\]=\[\];order.push(t.g);}groups\[t.g\].push(t);});  
    var firstOpen=true;  
    order.forEach(function(g){  
      var list=groups\[g\],done=0;  
      list.forEach(function(t){var e=enOf(D,def.sh,t,me.id);if(e&\&e.s)done++;});  
      var det=h('details',{cls:'grp'+(done===list.length?' complete':'')});  
      det.open=(done\<list.length&\&firstOpen)\|\|openGroups\[def.key+'\|'+g\]===true;if(done\<list.length)firstOpen=false;  
      det.addEventListener('toggle',function(){openGroups\[def.key+'\|'+g\]=det.open;});  
      det.appendChild(h('summary',null,h('span',{cls:'chev'}),h('span',{cls:'gt',text:g}),h('span',{cls:'cnt',text:done+'/'+list.length})));  
      list.forEach(function(t){det.appendChild(taskRow(D,def,t,me.id,editable,key));});  
      box.appendChild(det);  
    });  
    var helper=\!\!(ses&\&ses.hp&\&ses.hp.indexOf(me.id)\>=0&&\!locked&&\!lk&\&st\!=='setuju')\|\|(other&&\!lk);  
    /\* kirim \*/  
    if(mine&\&def.tp\!=='pri'&\&def.tp\!=='ru'){  
      var foot=h('div',{cls:'card'});  
      if(st==='ajukan'){  
        foot.appendChild(h('p',{cls:'small',text:'Sudah dikirim jam '+ses.sb.replace(':','.')+'. Menunggu head memeriksa di lokasi.'}));  
        var ss=syncState();  
        foot.appendChild(h('p',{cls:'small '+(ss==='ok'?'muted':'bad'),id:'sendSync',text:ss==='ok'?'Sudah sampai di server.':ss==='wait'?'Sedang dikirim ke server. Tunggu sebentar.':'Belum bisa terhubung ke server. Data tersimpan di perangkat ini. Jangan tutup aplikasi, cek sinyal sampai muncul Tersinkron.'}));  
      }  
      else if(st==='kerja'\|\|st==='kembali'){  
        var unresolved=def.tasks.filter(function(t){return \!enOf(D,def.sh,t,me.id);});  
        var softMiss=\[\];  
        if(def.ar==='bar'&&(def.tp==='cp'\|\|def.tp==='cl')&&\!skOf(D,def.tp))softMiss.push('Stok prepare '+skLabel(def.tp).toLowerCase()+' belum diisi. Ini tidak menahan kirim, tapi jangan sampai terlewat.');  
        var miss=\[\];  
        if(unresolved.length)miss.push(unresolved.length+' tugas belum dicentang atau belum diberi alasan');  
        if(lk)miss.push(lk);  
        var msgBox=h('div',null);  
        var send=h('button',{type:'button',cls:'btn',text:st==='kembali'?'Kirim ulang approval':'Kirim approval',id:'bSend'});  
        function gate(){  
          var fm=formApi?formApi.missing():\[\];  
          var all=miss.concat(fm);  
          msgBox.textContent='';  
          if(all.length){  
            msgBox.appendChild(h('p',{cls:'small',text:'Cek ulang sebelum kirim:'}));  
            var ul=h('ul',{cls:'mlist'});all.forEach(function(x){ul.appendChild(h('li',null,h('span',{cls:'badge n',text:'belum'}),h('span',{text:x})));});  
            msgBox.appendChild(ul);  
            if(unresolved.length){  
              var ul2=h('ul',{cls:'mlist'});unresolved.slice(0,8).forEach(function(t){ul2.appendChild(h('li',null,h('span',{cls:'badge n',text:'tugas'}),h('span',{text:t.x})));});msgBox.appendChild(ul2);  
              if(unresolved.length\>8)msgBox.appendChild(h('p',{cls:'small muted',text:'dan '+(unresolved.length-8)+' lainnya'}));  
            }  
          }  
          softMiss.forEach(function(t0){msgBox.appendChild(h('p',{cls:'small',id:'softMiss',text:t0}));});  
          send.disabled=all.length\>0;  
        }  
        foot.appendChild(msgBox);  
        send.addEventListener('click',function(){  
          if(formApi){formApi.commit();if(formApi.missing().length){gate();return;}}  
          var late=\!\!(def.dl&\&nowBiz()\>dlMin(def.dl));  
          var rc=(ses&\&ses.rc)\|\|0;  
          setSes(D,key,{sb:clockT(),lt:late?1:0,ap:null,rc:rc});  
          flushNow();  
          if(\!inline)openKey='';  
          refresh();  
        });  
        foot.appendChild(send);  
        gate();  
        if(formApi)formApi.onChange(gate);  
      }  
      box.appendChild(foot);  
    }  
  }  
  var openGroups={};

  /\* \---------- papan Refill (Paket G1): terpisah dari checklist, tidak menahan Kirim \---------- \*/  
  var rfView=false,RFAREAS=\['bar','gst','km','dpr'\];  
  function rcAny(D,s,ar){  
    var d=dayOf(D),out=null;if(\!d)return null;  
    Object.keys(d.rc).forEach(function(k){if(k.indexOf(s+'\|'+ar+'\|')\!==0)return;var e=d.rc\[k\];if(e.s&&(\!out\|\|e.a\>=out.e.a))out={k:k,e:e};});  
    return out;  
  }  
  function renderRefillBoard(box,D,def){  
    var ar=def.ar,sh=kShift,items=itemsOf(ar),att=attOf(D,me.id,sh);  
    var canTap=\!\!(att&\&attOk(att)&&\!att.b&&\!me.ad);  
    var rc=rcAny(D,sh,ar);  
    var card=h('div',{cls:'card refill',id:'rfBoard'});  
    card.appendChild(h('div',{cls:'who'},h('h3',{text:'Refill · '+AR\[ar\].label}),h('span',{cls:'st '+(rc?'setuju':'ajukan'),text:rc?'sudah dicek':'wajib dicek'})));  
    card.appendChild(h('div',{cls:'rule',text:'Boleh diisi saat sisa sekitar 3/4. Wajib diisi saat sisa sekitar 1/2.'}));  
    card.appendChild(h('p',{cls:'small muted',text:'Ketuk item yang barusan diisi. Salah ketuk? Ketuk lagi untuk batal. Refill tidak menahan Kirim, tapi harus dicek sebelum Shift beres.'}));  
    var grid=h('div',{cls:'rgrid'});  
    items.forEach(function(n){  
      var e=rfOf(D,sh,ar,n),hint=GAB\_HINT\[n\]\|\|'';  
      var b=h('button',{type:'button',cls:'rtile'+(e?' on':''),'aria-pressed':e?'true':'false','data-item':n,disabled:canTap?null:true});  
      b.appendChild(h('b',{text:(e?'✓ ':'')+n}));  
      if(hint)b.appendChild(h('small',{text:hint}));  
      if(e)b.appendChild(h('small',{text:nameOf(e.b)+' '+e.a}));  
      b.addEventListener('click',function(){setRf(D,sh,ar,n,\!e,me.id);refresh();});  
      grid.appendChild(b);  
    });  
    card.appendChild(grid);  
    if(rc){  
      card.appendChild(h('p',{cls:'small',id:'rfCekInfo',text:'Dicek oleh '+nameOf(rc.e.b)+' jam '+rc.e.a+'.'}));  
      if(canTap){var un=h('button',{type:'button',cls:'btn quiet',id:'bRefillBatal',text:'Batalkan cek'});un.addEventListener('click',function(){setRc(D,sh,ar,rc.k.split('\|')\[2\],false,me.id);refresh();});card.appendChild(un);}  
    }else if(canTap){  
      var n0=items.filter(function(n){return rfOf(D,sh,ar,n);}).length;  
      var ck=h('button',{type:'button',cls:'btn',id:'bRefillCek',text:n0?'Sudah cek refill':'Sudah cek refill, semua masih cukup'});  
      ck.addEventListener('click',function(){setRc(D,sh,ar,'rf',true,me.id);refresh();});card.appendChild(ck);  
    }else{  
      card.appendChild(h('p',{cls:'small muted',text:me.ad?'Akun admin hanya melihat papan ini.':'Absen masuk shift ini dulu untuk mengisi refill.'}));  
    }  
    box.appendChild(card);  
  }  
  /\* \---------- refill perlengkapan non baku \---------- \*/  
  function renderRefill(box,D,def,canTap,canCheck){  
    var items=itemsOf(def.ar);  
    if(\!items.length\|\|def.tp==='pri'\|\|def.tp==='ru'\|\|def.tp==='bk'\|\|def.tp==='tk')return;  
    var need=needRefill(def),rc=rcOf(D,def.sh,def.ar,def.tp);  
    var card=h('div',{cls:'card refill'});  
    card.appendChild(h('div',{cls:'who'},h('h3',{text:'Refill perlengkapan'}),need?h('span',{cls:'st '+(rc?'setuju':'ajukan'),text:rc?'sudah dicek':'wajib dicek'}):null));  
    card.appendChild(h('p',{cls:'small muted',text:'Ketuk yang barusan lo refill. Yang masih cukup nggak perlu diketuk. Salah ketuk? Ketuk lagi untuk batal.'}));  
    var row=h('div',{cls:'chips'});  
    items.forEach(function(n){  
      var e=rfOf(D,def.sh,def.ar,n);  
      var b=h('button',{type:'button','aria-pressed':e?'true':'false',disabled:canTap?null:true,'data-item':n},(e?'✓ ':'')+n);  
      b.addEventListener('click',function(){setRf(D,def.sh,def.ar,n,\!e,me.id);refresh();});row.appendChild(b);  
    });  
    card.appendChild(row);  
    var done=rfList(D,def.sh,def.ar);  
    if(done.length)card.appendChild(h('p',{cls:'small muted',text:'Sudah direfill: '+done.map(function(e){return e.n+' ('+nameOf(e.b)+' '+e.a+')';}).join(', ')}));  
    if(need){  
      if(rc){  
        card.appendChild(h('p',{cls:'small',text:'Dicek oleh '+nameOf(rc.b)+' jam '+rc.a+'.'}));  
        if(canCheck){var un=h('button',{type:'button',cls:'btn quiet',text:'Batalkan cek'});un.addEventListener('click',function(){setRc(D,def.sh,def.ar,def.tp,false,me.id);refresh();});card.appendChild(un);}  
      }else if(canCheck){  
        var ck=h('button',{type:'button',cls:'btn',id:'bRefillCek',text:done.length?'Sudah cek refill':'Sudah cek refill, semua masih cukup'});  
        ck.addEventListener('click',function(){setRc(D,def.sh,def.ar,def.tp,true,me.id);refresh();});card.appendChild(ck);  
      }  
    }  
    box.appendChild(card);  
  }

  /\* "Absen pulang" (tugas pribadi) baru bisa dicentang setelah semua closing shift ini terkirim. Head dikecualikan. \*/  
  function closingDone(D,sh){  
    var stg=sh==='pg'?'cp':'cl';  
    var defs=sessionDefs(D,sh).filter(function(d){return d.tp===stg&\&d.ar\!=='ksr'&\&d.ar\!=='pri';});  
    return defs.every(function(d){var s=sesOf(D,sesKey(d,me.id));return \!\!(s&\&s.sb);});  
  }  
  function pulangLock(D,def,t){  
    if(def.tp\!=='pri'\|\|\!/^absen pulang\$/i.test(String(t.x).trim())\|\|\!me\|\|isHead(me)\|\|D\!==today())return '';  
    return closingDone(D,def.sh)?'':'Terkunci sampai Closing selesai dikirim';  
  }  
  function taskRow(D,def,t,uid,editable,sesKeyStr){  
    var plk=pulangLock(D,def,t);if(plk)editable=false;  
    var e=enOf(D,def.sh,t,uid),s=e?e.s:'',ok=s==='o',no=s==='n';  
    var row=h('div',{cls:'trow st-'+(s\|\|'')});  
    var cb=h('button',{type:'button',cls:'cb','aria-label':'Centang '+t.x,'aria-pressed':ok?'true':'false',disabled:editable?null:true},ok?'✓':(no?'✕':''));  
    var tx=h('div',{cls:'tx'},h('span',{cls:'main',text:t.x}));  
    if(t.h)tx.appendChild(h('span',{cls:'hint',text:t.h}));  
    var gsteps=gabSteps(t.id);  
    if(gsteps.length\>1){  
      var gopen=\!\!gstepOpen\[t.id\];  
      var gtog=h('button',{type:'button',cls:'stp','aria-expanded':gopen?'true':'false','data-steps':t.id,text:gsteps.length+' langkah '+(gopen?'▴':'▾')});  
      var gl=h('ul',{cls:'sub2'});gl.hidden=\!gopen;  
      gsteps.forEach(function(sp){gl.appendChild(h('li',null,sp.x,sp.h?h('small',{text:' · '+sp.h}):null));});  
      gtog.addEventListener('click',function(ev){ev.stopPropagation();gopen=\!gopen;gstepOpen\[t.id\]=gopen;gl.hidden=\!gopen;gtog.setAttribute('aria-expanded',gopen?'true':'false');gtog.textContent=gsteps.length+' langkah '+(gopen?'▴':'▾');});  
      tx.appendChild(gtog);tx.appendChild(gl);  
    }  
    if(plk)tx.appendChild(h('span',{cls:'hint',id:'pulangLock',text:plk}));  
    var meta=\[\];  
    if(e&\&e.a)meta.push(nameOf(e.b)+' '+e.a);  
    if(no)meta.push('Tidak dikerjakan: '+(e.w\|\|'tanpa alasan'));  
    if(meta.length)tx.appendChild(h('span',{cls:'meta2',text:meta.join(' · ')}));  
    var more=h('button',{type:'button',cls:'more','aria-label':'Pilihan tugas',disabled:editable?null:true,text:'⋯'});  
    row.append(cb,tx,more);  
    function afterChange(){  
      if(def.tp==='pri'\|\|def.tp==='ru'){  
        var c=counts(D,def,uid),k=sesKeyStr;  
        var cur=sesOf(D,k);  
        if(cur){if(c.pend===0&&\!cur.sb)setSes(D,k,{sb:clockT()});else if(c.pend\>0&\&cur.sb)setSes(D,k,{sb:''});}  
      }  
      refresh();  
    }  
    cb.addEventListener('click',function(){  
      if(\!editable)return;  
      if(def.tp\!=='pri'&\&def.tp\!=='ru'){  
        var cur0=sesOf(D,sesKeyStr);  
        if(cur0&\&cur0.own&\&cur0.own\!==me.id&\&cur0.hp.indexOf(me.id)\<0)setSes(D,sesKeyStr,{hp:cur0.hp.concat(me.id)});  
      }  
      if(ok){  
        setEn(D,def.sh,t,{s:'',w:''},uid);  
      }else setEn(D,def.sh,t,{s:'o',w:''},uid);  
      afterChange();  
    });  
    var oid=def.key+'\|'+t.id;  
    if(optsOpen\[oid\]&\&editable){  
      var o=h('div',{cls:'opts'});  
      var reasons=h('div',{cls:'btnrow'});  
      ALASAN.forEach(function(r){  
        var b=h('button',{type:'button',cls:'btn quiet n','aria-pressed':(no&\&e.w===r)?'true':'false',text:r});  
        b.addEventListener('click',function(){setEn(D,def.sh,t,{s:'n',w:r},uid);optsOpen\[oid\]=false;afterChange();});reasons.appendChild(b);  
      });  
      o.appendChild(h('p',{cls:'small muted',text:'Kenapa nggak dikerjakan?'}));o.appendChild(reasons);  
      var oth=h('input',{type:'text',placeholder:'Alasan lain, lalu tekan Enter',maxlength:'160'});  
      oth.addEventListener('keydown',function(ev){if(ev.key==='Enter'&\&oth.value.trim()){setEn(D,def.sh,t,{s:'n',w:oth.value.trim()},uid);optsOpen\[oid\]=false;afterChange();}});  
      o.appendChild(oth);  
      var clr2=h('button',{type:'button',cls:'btn quiet',text:'Kosongkan'});  
      clr2.addEventListener('click',function(){setEn(D,def.sh,t,{s:'',w:''},uid);optsOpen\[oid\]=false;afterChange();});  
      o.appendChild(clr2);row.appendChild(o);  
    }  
    more.addEventListener('click',function(){optsOpen\[oid\]=\!optsOpen\[oid\];refresh();});  
    return row;  
  }

  /\* \================= BERANDA \================= \*/  
  var HI={  
    kerja:'\<svg viewBox="0 0 24 24" aria-hidden="true"\>\<rect x="5" y="4" width="14" height="17" rx="3"/\>\<path d="M9 4V3h6v1M9 12.5l2 2 4-4.2"/\>\</svg\>',  
    kasir:'\<svg viewBox="0 0 24 24" aria-hidden="true"\>\<path d="M6 3.5h12v17l-2.4-1.6-2.4 1.6-2.4-1.6-2.4 1.6L6 20.5z"/\>\<path d="M9 8.5h6M9 12h6"/\>\</svg\>',  
    kopi:'\<svg viewBox="0 0 24 24" aria-hidden="true"\>\<path d="M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5zM16 10h2a2 2 0 0 1 0 4h-2M8 3v3M11 3v3"/\>\</svg\>',  
    sop:'\<svg viewBox="0 0 24 24" aria-hidden="true"\>\<path d="M5 4.5h9a3 3 0 0 1 3 3V20H8a3 3 0 0 1-3-3z"/\>\<path d="M5 17a3 3 0 0 1 3-3h9"/\>\<path d="M9 8h5"/\>\</svg\>',  
    kal:'\<svg viewBox="0 0 24 24" aria-hidden="true"\>\<circle cx="12" cy="12" r="3"/\>\<path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"/\>\</svg\>',  
    periksa:'\<svg viewBox="0 0 24 24" aria-hidden="true"\>\<path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z"/\>\<path d="M9 12l2 2 4-4"/\>\</svg\>',  
    atur:'\<svg viewBox="0 0 24 24" aria-hidden="true"\>\<path d="M5 7h8M17 7h2M5 17h2M11 17h8"/\>\<circle cx="15" cy="7" r="2"/\>\<circle cx="9" cy="17" r="2"/\>\</svg\>',  
    stok:'\<svg viewBox="0 0 24 24" aria-hidden="true"\>\<rect x="6" y="3" width="12" height="18" rx="2.5"/\>\<path d="M6 10h12M9 6v2M9 13v3"/\>\</svg\>',  
    raport:'\<svg viewBox="0 0 24 24" aria-hidden="true"\>\<path d="M5 20V11M12 20V4M19 20v-6"/\>\<path d="M3.5 20.5h17"/\>\</svg\>',  
    laporan:'\<svg viewBox="0 0 24 24" aria-hidden="true"\>\<path d="M7 3.5h8l3 3v14H7z"/\>\<path d="M15 3.5V7h3M9.5 12h5M9.5 15.5h5"/\>\</svg\>',  
    jam:'\<svg viewBox="0 0 24 24" aria-hidden="true"\>\<circle cx="12" cy="12" r="9"/\>\<path d="M12 7v5l3 2"/\>\</svg\>',  
    api:'\<svg viewBox="0 0 24 24" aria-hidden="true"\>\<path d="M12 3c1 3.5 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 .2 1.2.8 2 1.6 2.4C10.2 8.6 10.8 5.6 12 3z"/\>\</svg\>'  
  };  
  function hico(k,cls){var s=h('span',{cls:cls\|\|'hm-ic'});s.innerHTML=HI\[k\];return s;}  
  /\* buka menu Stok dan prepare langsung di tab supplier \*/  
  function goSup(id){psSub='sup:'+id;goTab('stok');}  
  function goTab(t,sel){  
    showTab(t);window.scrollTo(0,0);  
    if(sel)setTimeout(function(){var e=\$(sel);if(e&\&e.scrollIntoView)e.scrollIntoView({block:'start'});},0);  
  }

  /\* \================= KARTU SERAH TERIMA DAN SHIFT (Beranda) \=================  
     Dua tab: laporan shift sebelumnya (hanya yang bermasalah, plus blok Stok dan pesan head) dan progres shift ini.  
     Wajib dibaca sebelum mencentang tugas. Setelah dibaca mengecil jadi satu baris. \*/  
  var hcTab='in',hcOpen=null;  
  function hcRdKey(D,sh){var p=prevHandover(D,sh);return {p:p,k:p.sh+'\|'+me.id};}  
  function hcRead(D,sh){var r=hcRdKey(D,sh),d=dayOf(r.p.day);return \!\!(d&\&d.rd\[r.k\]);}  
  function markRead(D,sh){var r=hcRdKey(D,sh);ensureDay(r.p.day).rd\[r.k\]={a:clockT(),u:now()};persist();flushNow();}  
  /\* kunci checklist: belum baca serah terima shift sebelumnya \*/  
  function needRead(D){  
    if(NOLOCK\|\|\!me\|\|me.ad\|\|D\!==today())return false;  
    if(\!liveAtt(D,me.id).length)return false;  
    var sh=pickShift(D),a=attOf(D,me.id,sh);if(\!a\|\|a.b)return false;  
    return \!hcRead(D,sh);  
  }  
  var HC\_ORD={r:0,o:1,y:2};  
  function hcProblems(D,sh){  
    var out=\[\],p=prevHandover(D,sh);  
    function add(c,t,s,go,fn,k){out.push({c:c,t:t,s:s,go:go,fn:fn,k:k\|\|0});}  
    lpOpenKd().forEach(function(x){var e=x.e,age=Math.max(0,diffDays(e.d,D));add('r','Kendala: '+((e.ar?lpAreaLabel(e.ar)+' ':'')+(e.n\|\|'')).slice(0,70),'Terbuka '+(age\<=0?'hari ini':age+' hari'),'Laporan',function(){goTab('laporan');},age);});  
    \[D,addDays(D,-1)\].forEach(function(dd){SHIFTS.forEach(function(s2){  
      var k=kcOf(dd,s2.id,'tk');if(\!k\|\|typeof k.fz\!=='number'\|\|typeof k.tn\!=='number')return;  
      var c=kasCalc(k);if(c.selisih==null\|\|c.selisih===0\|\|kasRevOk(k,c))return;  
      add('r','Selisih kas '+(c.selisih\<0?'-':'+')+rp(Math.abs(c.selisih)),'Tutup kasir shift '+s2.label+' · '+fmtShort(dd),'Kasir',function(){goTab('kasir');},diffDays(dd,D)+1);  
    });});  
    if(isHead(me)){mgDueList(D,7).forEach(function(x){  
      var q=mgDue(x,D),dl=q.d==null?0:q.d;  
      add(dl\<=0?'r':dl\<=3?'o':'y',x.e.n+' · '+(dl\<0?'terlambat '+(-dl)+' hari':dl===0?'jatuh tempo hari ini':'H-'+dl),(x.e.k==='lg'?'Langganan':'Maintenance')+(x.e.c?' '+rp(x.e.c):''),'Raport',function(){rpView='mt';rpQ='';goTab('raport');},100-dl);  
    });}  
    var ks=kalSummary(p.day,p.sh);  
    ks.rows.forEach(function(r){  
      if(r.e.st==='r'\|\|r.e.st==='m')add('o',r.n+' belum final','Status '+STK\[r.e.st\]+' · '+SH\[p.sh\].label+' '+fmtShort(p.day),'Kopi',function(){goTab('kopi');},r.e.st==='r'?2:1);  
      else if(r.df&\&r.df.length)add('y',r.n+' berubah dari kemarin',r.df.slice(0,2).join(' · ')+' · cek sebelum dipakai','Kopi',function(){goTab('kopi');},0);  
    });  
    if(sh==='pg'){var km=kalMissing(D);if(km.length)add('o','Kalibrasi pagi belum diisi',km.slice(0,3).join(', ')+(km.length\>3?' dan '+(km.length-3)+' lainnya':''),'Kalibrasi',function(){goTab('kal');},3);}  
    var ku=kalUnc(p.day,p.sh);  
    if(ku.length)add(S.cfg&\&S.cfg.wk?'o':'y','Kalibrasi belum dikonfirmasi: '+ku.slice(0,3).join(', ')+(ku.length\>3?' dan '+(ku.length-3)+' lainnya':''),'Shift '+SH\[p.sh\].label.toLowerCase()+' '+fmtShort(p.day)+(S.cfg&\&S.cfg.wk?' · konfirmasi wajib':''),'Kalibrasi',function(){goTab('kal');},ku.length);  
    var sk=skHandover(p.day,p.sh);  
    if(sk){  
      var nd=skNeeds(sk),ndP=nd.filter(function(x){return \!x.ex;}),ndE=nd.filter(function(x){return x.ex;});  
      if(ndP.length)add('o','Perlu dibuat: '+ndP.slice(0,3).map(skNeedText).join(', ')+(ndP.length\>3?' dan '+(ndP.length-3)+' lainnya':''),'Stok closing '+skLabel(sk.st).toLowerCase().replace('closing ','')+' '+fmtShort(sk.d)+' di bawah minimum','Stok',function(){goTab('stok');},ndP.length);  
      if(ndE.length)add('o','Bahan tambahan menipis: '+ndE.slice(0,3).map(skNeedText).join(', ')+(ndE.length\>3?' dan '+(ndE.length-3)+' lainnya':''),'Stok closing '+skLabel(sk.st).toLowerCase().replace('closing ','')+' '+fmtShort(sk.d),'Stok',function(){goTab('stok');},ndE.length);  
    }  
    SUPS().forEach(function(u){  
      var st=supStatus(u,D),lv=supLevel(u,st),un=u.un\|\|'pcs',lab=u.k\|\|u.n;  
      if(lv==='r'\|\|lv==='o'){  
        var hb=supJenisLines(u,{j:st.stokJ}).filter(function(q){return q.v===0;}).map(function(q){return q.n;});  
        add(lv==='r'?'r':'o',lv==='r'?lab+' habis':lab+' tinggal '+st.stokN+' '+un,u.n+' · '+(st.stokSrc==='tk'?'dilaporkan tutup kasir '+(st.stokSh?SH\[st.stokSh\].label+' ':''):'dihitung ')+fmtShort(st.stokD)+(hb.length&\&lv\!=='r'?' · habis: '+hb.slice(0,3).join(', '):'')+(st.next?' · restock '+fmtShort(st.next):''),'Stok',function(){goSup(u.id);},lv==='r'?5:4);  
      }  
      if(st.due)add('y','Waktunya cek pesanan '+lab,u.n+' · restock terakhir '+fmtShort(st.last),'Stok',function(){goSup(u.id);},0);  
      else if(st.stokD&\&diffDays(st.stokD,D)\>=3&\&lv\!=='r'&\&lv\!=='o')add('y','Stok '+lab.toLowerCase()+' belum dilaporkan',u.n+' · terakhir '+fmtShort(st.stokD),'Stok',function(){goSup(u.id);},0);  
    });  
    var ho=(dayOf(p.day)\|\|{ho:{}}).ho\[p.sh\]\|\|{};  
    \[\['al','Alat bermasalah'\],\['qi','Masalah kualitas'\],\['pa','Perlu disesuaikan'\],\['st','Stok menipis (catatan)'\]\].forEach(function(f){if(ho\[f\[0\]\]&\&String(ho\[f\[0\]\]).trim())add('y',f\[1\]+': '+String(ho\[f\[0\]\]).slice(0,60),'Dari serah terima shift '+SH\[p.sh\].label.toLowerCase(),'Checklist',function(){goTab('kerja');},0);});  
    var sm=handoverSummary(p.day,p.sh);  
    if(sm.st.active&\&sm.tidak.length)add('y',sm.tidak.length+' tugas belum selesai di shift '+SH\[p.sh\].label.toLowerCase(),'Rinciannya ada di serah terima lengkap','Checklist',function(){goTab('kerja');},0);  
    if(sm.kembali.length)add('y','Area dikembalikan head',sm.kembali.slice(0,2).join(' \| ').slice(0,80),'Checklist',function(){goTab('kerja');},0);  
    out.sort(function(a,b){return (HC\_ORD\[a.c\]-HC\_ORD\[b.c\])\|\|(b.k-a.k);});  
    return out;  
  }  
  function hcStok(D){  
    var rows=\[\],p=prevHandover(D,kShift),sk=skHandover(p.day,p.sh);  
    if(sk){  
      var nd=skNeeds(sk),ndp=nd.filter(function(x){return \!x.ex;}),sl=skLine(sk);  
      rows.push({g:'p',c:ndp.length?'o':'g',t:'Prepare',v:ndp.length?ndp.length+' perlu dibuat':'aman',s:ndp.length?ndp.slice(0,3).map(skNeedText).join(', '):(sl.ada.slice(0,3).join(' · ')\|\|'semua tercatat')});  
      var nde=nd.filter(function(x){return x.ex;});  
      if(PREPS().some(function(p){return p.ex;}))rows.push({g:'p',c:nde.length?'o':'g',t:'Bahan tambahan',v:nde.length?nde.length+' menipis':'aman',s:nde.length?nde.slice(0,3).map(skNeedText).join(', '):'di atas minimum'});  
    }  
    else rows.push({g:'p',c:'n',t:'Prepare',v:'belum diisi',s:'Isi di Prepare dan stok'});  
    SUPS().forEach(function(u){  
      var st=supStatus(u,D),lv=supLevel(u,st),un=u.un\|\|'pcs';  
      var hb=supJenisLines(u,{j:st.stokJ}).filter(function(q){return q.v===0;}).map(function(q){return q.n;});  
      var sub=lv==='n'?'belum ada laporan stok':((lv==='o'?'di bawah '+u.mn+' · ':lv==='r'?'habis · ':'aman · ')+'dilaporkan '+(st.stokSh?SH\[st.stokSh\].label+' ':'')+fmtShort(st.stokD)+(st.next?' · restock '+fmtShort(st.next):''));  
      if(hb.length&\&lv\!=='r')sub+=' · habis: '+hb.slice(0,3).join(', ');  
      rows.push({g:'s',u:u.id,c:lv==='r'?'r':lv==='o'?'o':lv==='n'?'n':(st.due?'y':'g'),t:(u.k\|\|u.n)+' · '+u.n,v:lv==='n'?'–':st.stokN+' '+un,s:sub+(st.due?' · waktunya cek pesanan':'')});  
    });  
    return rows;  
  }  
  function hcRow(c,t,s,go,fn){  
    var b=h('button',{type:'button',cls:'hc-row '+c},h('i',{'aria-hidden':'true'}),h('span',{cls:'hc-t'},h('b',{text:t}),s?h('small',{text:s}):null),h('span',{cls:'hc-go',text:go?go+' ›':''}));  
    if(fn)b.addEventListener('click',fn);return b;  
  }  
  function hcNowRows(D,sh){  
    var rows=\[\],st=dayShiftStats(D,sh),all=sessionDefs(D,sh).filter(function(d){return d.tp\!=='pri'&\&d.ar\!=='ksr'&&(d.ar\!=='hd'\|\|isHead(me))&&(d.tp\!=='ru'\|\|isHead(me));}),seen={};  
    AREAS.forEach(function(a){  
      if(a.id==='pri'\|\|a.id==='ksr'\|\|seen\[a.id\]\|\|(a.id==='hd'&&\!isHead(me)))return;seen\[a.id\]=1;  
      var cur=pickDef(D,sh,me.id,a.id);if(\!cur)return;  
      var ses=sesOf(D,sesKey(cur,me.id)),ss=sstat(ses,cur),c=counts(D,cur,me.id);  
      rows.push({c:ss==='setuju'?'g':ss==='ajukan'?'g':(ss==='kembali'?'o':(ss==='kerja'?'y':'n')),t:a.label+' · '+thLabel(cur.tp),s:c.done+' dari '+c.total+' tugas · '+stLabel(ss,cur),go:'Buka',fn:function(){kShift=sh;kTahap=cur.tp;kTahapAuto=false;openKey=cur.key;kelView=false;priView=false;goTab('kerja');}});  
    });  
    var kt=kelTimes(D).filter(function(g){return g.st==='open'\|\|g.st==='late'\|\|g.st==='soon';})\[0\];  
    if(kt)rows.push({c:kt.st==='late'?'o':kt.st==='open'?'y':'n',t:'Cek keliling '+kt.t,s:kt.done+' dari '+kt.total+' area · '+(kt.st==='late'?'terlambat, segera isi':kt.st==='open'?'sedang dibuka':'berikutnya'),go:'Buka',fn:function(){goTab('kerja');}});  
    var lines=espList(false).filter(function(e){return e.jn==='rg';});  
    if(lines.length){var dn=lines.filter(function(e){return kbOf(D,'pg',e.id)\|\|kbOf(D,'sr',e.id);}).length;rows.push({c:dn\>=lines.length?'g':'y',t:'Kalibrasi espresso',s:dn+' dari '+lines.length+' beans',go:'Buka',fn:function(){goTab('kal');}});}  
    rows.push({c:'n',t:'Kasir',s:'Buka dan tutup kasir shift ini',go:'Buka',fn:function(){goTab('kasir');}});  
    return {rows:rows,st:st};  
  }  
  function renderHomeCard(box,D,sh,a){  
    if(me.ad\|\|\!a\|\|\!sh)return;  
    var rd=hcRead(D,sh),p=prevHandover(D,sh);  
    if(hcOpen===null\|\|hcOpen==='auto')hcOpen=rd?false:true;  
    var st=dayShiftStats(D,sh);  
    var card=h('div',{cls:'card hc',id:'hoCard'});  
    if(\!hcOpen&\&rd){  
      var one=h('button',{type:'button',cls:'hc-one',id:'hcOne','aria-expanded':'false'},h('span',{cls:'hc-l'},h('i',{cls:'hc-ok','aria-hidden':'true'}),h('span',{text:'Serah terima '+SH\[p.sh\].label+' sudah dibaca'})),h('span',{cls:'hc-r',text:SH\[sh\].label+' '+st.done+'/'+st.total}));  
      one.addEventListener('click',function(){hcOpen=true;renderHome();});  
      card.appendChild(one);box.appendChild(card);return;  
    }  
    var hd=h('div',{cls:'hc-hd'},h('div',null,h('h3',{text:'Serah terima dan shift'}),h('p',{cls:'small muted',text:SH\[p.sh\].label+' ke '+SH\[sh\].label})),rd?h('button',{type:'button',cls:'hc-badge ok',id:'hcClose',text:'tutup'}):h('span',{cls:'hc-badge',text:'baca dulu'}));  
    card.appendChild(hd);  
    if(rd)hd.lastChild.addEventListener('click',function(){hcOpen=false;renderHome();});  
    var tabs=h('div',{cls:'hc-tabs',role:'tablist'});  
    \[\['in','Serah terima'\],\['now','Shift ini'\]\].forEach(function(t){  
      var b=h('button',{type:'button',role:'tab','aria-selected':hcTab===t\[0\]?'true':'false','data-hc':t\[0\],text:t\[1\]});  
      b.addEventListener('click',function(){hcTab=t\[0\];renderHome();});tabs.appendChild(b);  
    });  
    card.appendChild(tabs);  
    if(hcTab==='in'){  
      var ho=(dayOf(p.day)\|\|{ho:{}}).ho\[p.sh\],sm=handoverSummary(p.day,p.sh);  
      if(\!sm.st.active&&\!ho)card.appendChild(h('p',{cls:'small muted',id:'hcNoHo',text:'Shift '+SH\[p.sh\].label.toLowerCase()+' sebelumnya belum tercatat atau belum mengisi serah terima. Masalah yang masih terbuka tetap tampil di bawah.'}));  
      else if(ho&\&ho.by)card.appendChild(h('p',{cls:'small muted',text:'Serah terima oleh '+ho.by+(ho.ha?' jam '+ho.ha.replace(':','.'):'')}));  
      hoView(card,D,sh,renderHome,false);  
      if(\!rd){  
        var ok=h('button',{type:'button',cls:'btn',id:'bBaca',text:'Sudah saya baca'});  
        ok.addEventListener('click',function(){markRead(D,sh);hcOpen=false;renderHome();renderHeader();});  
        card.appendChild(ok);card.appendChild(h('p',{cls:'small muted hc-note',text:'Wajib dibaca sebelum mencentang tugas.'}));  
      }  
    }else{  
      var nw=hcNowRows(D,sh),pc=nw.st.total?Math.round(nw.st.done/nw.st.total\*100):0;  
      card.appendChild(h('p',{cls:'small',id:'hcProg',text:'Shift '+SH\[sh\].label+': '+nw.st.done+' dari '+nw.st.total+' tugas ('+pc+'%)'}));  
      card.appendChild(h('div',{cls:'hc-bar'},h('i',{style:'width:'+pc+'%'})));  
      nw.rows.forEach(function(x){card.appendChild(hcRow(x.c,x.t,x.s,x.go,x.fn));});  
      if(\!rd)card.appendChild(h('p',{cls:'small muted hc-note',text:'Tugas terkunci sampai serah terima dibaca. Buka tab Serah terima.'}));  
    }  
    box.appendChild(card);  
  }  
  function hmFirst(){return String(me.n\|\|'').split(/\\s+/)\[0\];}  
  function renderHome(){  
    var box=\$('\#home');box.textContent='';  
    var D=today(),hr=+clockT().slice(0,2);  
    var gr=hr\<11?'Selamat pagi':hr\<15?'Selamat siang':hr\<18?'Selamat sore':'Selamat malam';  
    var my=myAtt(D,me.id),sh=my.length?pickShift(D):'',a=sh?attOf(D,me.id,sh):null,done0=\!\!(a&\&a.b);  
    var sk=streak().now;  
    var top=h('div',{cls:'hm-top'},h('span',{cls:'hm-date',text:fmt(D)+' · '+clockT()}));  
    if(sk\>=2)top.appendChild(h('span',{cls:'hm-streak',id:'hmStreak',title:'Hari berturut-turut semua tugas tuntas'},hico('api','hm-sic'),sk+' hari'));  
    box.appendChild(top);  
    box.appendChild(h('h2',{cls:'hm-hi',id:'hmHi',text:gr+', '+hmFirst()}));  
    box.appendChild(h('p',{cls:'hm-sub',id:'hmSub',text:me.ad?'Akun admin':(a?'Shift '+SH\[sh\].label+' · '+POS\[a.ps\]+(done0?' · sudah keluar':''):'Belum absen')}));

    renderEvHome(box,D);  
    setTimeout(function(){try{evPopMaybe();}catch(e){}},0);  
    /\* widget 1: progres checklist \*/  
    var w1;  
    if(me.ad){  
      w1=h('button',{type:'button',cls:'hm-w dk',id:'hmW1'},h('small',{text:'Akun admin'}),h('b',{text:'Atur staf, tugas, dan QR'}),h('span',{cls:'hm-go',text:'Buka Perencana'}));  
      w1.addEventListener('click',function(){goTab('atur');});  
    }else if(a&&\!done0){  
      var st=dayShiftStats(D,sh),pc=st.total?Math.round(st.done/st.total\*100):0;  
      var ring=h('div',{cls:'hm-ring',style:'--p:'+pc},h('i',{text:pc+'%'}));  
      w1=h('button',{type:'button',cls:'hm-w dk',id:'hmW1'},h('small',{text:'Checklist shift '+SH\[sh\].label.toLowerCase()}),h('b',{text:st.done+' dari '+st.total+' tugas selesai'}),ring);  
      w1.addEventListener('click',function(){goTab('kerja');});  
    }else{  
      w1=h('button',{type:'button',cls:'hm-w dk',id:'hmW1'},h('small',{text:'Checklist'}),h('b',{text:done0?'Shift sudah selesai':'Absen dulu untuk mulai'}),h('span',{cls:'hm-go',text:done0?'Absen masuk lagi':'Absen sekarang'}));  
      w1.addEventListener('click',function(){goTab('kerja');});  
    }  
    /\* widget 2: kalibrasi espresso hari ini \*/  
    var lines=espList(false).filter(function(e){return e.jn==='rg';});  
    var dn=lines.filter(function(e){return kbOf(D,'pg',e.id)\|\|kbOf(D,'sr',e.id);}).length;  
    var w2=h('button',{type:'button',cls:'hm-w lt',id:'hmW2'},h('small',{text:'Kalibrasi espresso'}));  
    if(\!lines.length){  
      w2.appendChild(h('b',{text:'Belum ada beans reguler'}));w2.appendChild(h('span',{cls:'hm-pill',text:'Isi di Kopi'}));  
      w2.addEventListener('click',function(){goTab('kopi');});  
    }else{  
      w2.appendChild(h('b',{text:dn+' dari '+lines.length+' beans'}));  
      w2.appendChild(h('span',{cls:'hm-pill'+(dn\>=lines.length?' ok':''),text:dn\>=lines.length?'Lengkap':'Belum lengkap'}));  
      w2.addEventListener('click',function(){if(me.ad)goTab('kopi');else goTab('kal');});  
    }  
    box.appendChild(h('div',{cls:'hm-row'},w1,w2));

    renderHomeCard(box,D,sh,a);  
    /\* chip kecil: cek keliling berikutnya dan maintenance. Yang terlambat berwarna kuning dan tetap terbaca penuh. \*/  
    var chips=h('div',{cls:'hm-chips',id:'hmChips'}),mgOn=false;  
    if(\!me.ad){  
      var kt=kelTimes(D).filter(function(g){return g.st==='open'\|\|g.st==='late'\|\|g.st==='soon';})\[0\];  
      if(kt){  
        var lbl=kt.st==='open'?'sedang dibuka':kt.st==='late'?'terlambat, segera isi':'berikutnya';  
        var strip=h('button',{type:'button',cls:'hm-chip'+(kt.st==='late'?' warn':''),id:'hmStrip'},h('i'),h('span',{text:'Cek keliling '+kt.t+' · '+lbl+' · '+kt.done+' dari '+kt.total+' area'}));  
        strip.addEventListener('click',function(){goTab('kerja');});  
        chips.appendChild(strip);  
      }  
    }  
    /\* maintenance atau langganan yang sudah dekat atau terlambat (head dan admin) \*/  
    if(isHead(me)\|\|me.ad){  
      var due=mgDueList(D,7);  
      if(due.length){  
        mgOn=true;  
        var d0=due\[0\],ov=mgDue(d0,D).st==='over';  
        var mg=h('button',{type:'button',cls:'hm-chip'+(ov?' warn':''),id:'hmMg'},h('i'),h('span',{text:d0.e.n+(due.length\>1?' dan '+(due.length-1)+' lainnya':'')+' · '+mgDueText(d0,D)}));  
        mg.addEventListener('click',function(){rpView='mt';rpQ='';goTab('raport');});  
        chips.appendChild(mg);  
      }  
    }  
    if(chips.firstChild)box.appendChild(chips);  
    /\* kotak menu \*/  
    /\* Checklist, Kasir, Kopi, dan SOP sudah ada di navigasi bawah, jadi tidak diulang di sini. \*/  
    var tiles=\[\];  
    tiles.push(\['stok','Prepare dan stok',function(){goTab('stok');}\]);  
    tiles.push(\['laporan','Laporan',function(){goTab('laporan');}\]);  
    tiles.push(\['raport','Raport',function(){goTab('raport');}\]);  
    if(\!me.ad)tiles.push(\['kal','Kalibrasi',function(){goTab('kal');}\]);  
    var pn=isHead(me)?pendingApprovals().length:0;  
    if(isHead(me))tiles.push(\['periksa','Pemeriksa',function(){goTab('periksa');},pn\]);  
    if(me.ad)tiles.push(\['atur','Perencana',function(){goTab('atur');}\]);  
    if(\!me.ad)box.appendChild(belToday());  
    var grid=h('div',{cls:'hm-grid',id:'hmGrid'});  
    tiles.forEach(function(t){  
      var u=h('span',{cls:'hm-u'},hico(t\[0\]));  
      var b=h('button',{type:'button',cls:'hm-tile','data-go':t\[0\],'aria-label':t\[1\]+(t\[3\]?', '+t\[3\]+' menunggu':'')},u,h('span',{text:t\[1\]}));  
      if(t\[3\])b.appendChild(h('em',{text:String(t\[3\])}));  
      if(t\[0\]==='raport'&\&mgOn)b.appendChild(h('span',{cls:'bd','aria-hidden':'true'}));  
      b.addEventListener('click',t\[2\]);grid.appendChild(b);  
    });  
    box.appendChild(grid);  
  }

  /\* \================= KASIR (bagian sendiri) \================= \*/  
  function plainMoney(v){var t=String(v).replace(/\[^0-9\]/g,'').slice(0,10);return t===''?'':money(t);}  
  function kasForm(box,D,def,editable){  
    var tp=def.tp,s=def.sh,isTk=tp==='tk';  
    var cur=cleanKc(kcOf(D,s,tp)\|\|{})\|\|{u:0,bl:\[\],sp:{}};  
    var listeners=\[\],calcUpd=null,prevUpd=null;  
    function changed(){if(calcUpd)calcUpd();if(prevUpd)prevUpd();listeners.forEach(function(fn){fn();});}  
    function commit(){if(\!editable)return;var p=cp(cur);delete p.u;setKc(D,s,tp,p);}  
    function mfield(label,field,hint){  
      var inp=h('input',{type:'text',inputmode:'numeric',autocomplete:'off',placeholder:'0',maxlength:'12','data-f':field,disabled:editable?null:true});  
      var v=cur\[field\];if(field==='md'&\&v==='')v=MODAL();  
      inp.value=(v===''\|\|v==null)?'':String(v);  
      var sm=h('small',{cls:'muted'});  
      function showHint(){var n=plainMoney(inp.value);sm.textContent=n===''?(hint\|\|''):rp(n);}  
      showHint();  
      inp.addEventListener('input',function(){cur\[field\]=plainMoney(inp.value);showHint();changed();});  
      inp.addEventListener('change',function(){var n=plainMoney(inp.value);cur\[field\]=n;inp.value=n===''?'':String(n);showHint();commit();changed();});  
      return h('label',{cls:'f mf'},label,inp,sm);  
    }  
    function choice(label,field,opts){  
      var wrap=h('div',{cls:'fgrp'},h('p',{cls:'small',text:label}));  
      var row=h('div',{cls:'chips'});  
      opts.forEach(function(o){  
        var b=h('button',{type:'button','aria-pressed':cur\[field\]===o.id?'true':'false',disabled:editable?null:true,'data-v':o.id,text:o.label});  
        b.addEventListener('click',function(){cur\[field\]=cur\[field\]===o.id?'':o.id;commit();refresh();});row.appendChild(b);  
      });  
      wrap.appendChild(row);return wrap;  
    }  
    function note(label,ph){  
      var ta=h('textarea',{maxlength:'300',placeholder:ph,id:'kcNote',disabled:editable?null:true});ta.value=cur.nt\|\|'';  
      ta.addEventListener('input',function(){cur.nt=ta.value;changed();});  
      ta.addEventListener('change',function(){commit();});  
      return h('label',{cls:'f'},label,ta);  
    }  
    var card=h('div',{cls:'card kas'});  
    card.appendChild(h('h3',{text:isTk?'Laporan tutup kasir':'Cek buka kasir'}));  
    if(\!editable)card.appendChild(h('p',{cls:'small muted',text:'Hanya penanggung jawab area ini yang bisa mengisi.'}));  
    if(\!isTk){  
      card.appendChild(mfield('Kas di laci setelah dihitung (Rp)','kh'));  
      var st=h('p',{cls:'small kasstat'});card.appendChild(st);  
      calcUpd=function(){  
        var kh=cur.kh;  
        if(kh===''){st.textContent='Modal seharusnya '+rp(MODAL())+'.';st.className='small kasstat';return;}  
        var d=kh-MODAL();  
        st.textContent=d===0?'Kas pas '+rp(MODAL())+'.':('Kas '+(d\<0?'kurang ':'lebih ')+rp(Math.abs(d))+' dari modal '+rp(MODAL())+'. Tulis alasannya di catatan.');  
        st.className='small kasstat '+(d===0?'okk':'bad');  
      };  
      card.appendChild(choice('Pecahan untuk kembalian','pk',\[{id:'ok',label:'Aman'},{id:'tukar',label:'Perlu tukar'}\]));  
      card.appendChild(choice('Baterai device (kasir, EDC, HP)','bt',\[{id:'ok',label:'Aman'},{id:'cas',label:'Perlu dicas'}\]));  
      card.appendChild(note('Catatan (opsional)','Contoh: pecahan 5 ribu kurang, minta tukar ke head'));  
      calcUpd();  
    }else{  
      var g=h('div',{cls:'row2'});  
      g.append(mfield('Modal awal (Rp)','md'),mfield('Kas fisik di laci, dihitung (Rp)','fz'),mfield('Tunai (Rp)','tn'),mfield('EDC (Rp)','ed'),mfield('QRIS (Rp)','qr'),mfield('Compliment (Rp)','cp','Kosongkan kalau tidak ada'),mfield('Tagihan (Rp)','tg','Kosongkan kalau tidak ada'));  
      card.appendChild(g);  
      /\* pembelian operasional \*/  
      var pb=h('div',{cls:'fgrp'},h('p',{cls:'small',text:'Pembelian selama operasional (es batu, dll)'}));  
      var pl=h('ul',{cls:'mlist'});  
      cur.bl.forEach(function(x,i){  
        var li=h('li',null,h('span',{text:x.n+' '+rp(x.v)}));  
        if(editable){var rm=h('button',{type:'button',cls:'mini','aria-label':'Hapus '+x.n,text:'×'});rm.addEventListener('click',function(){cur.bl.splice(i,1);commit();refresh();});li.appendChild(rm);}  
        pl.appendChild(li);  
      });  
      pb.appendChild(pl);  
      if(editable&\&cur.bl.length\<8){  
        var bn=h('input',{type:'text',placeholder:'Nama (mis. es batu)',maxlength:'40',id:'blN'}),bv=h('input',{type:'text',inputmode:'numeric',placeholder:'Nominal',maxlength:'10',id:'blV'});  
        var ba=h('button',{type:'button',cls:'btn quiet',text:'Tambah pembelian',id:'blAdd'});  
        ba.addEventListener('click',function(){  
          var n=bn.value.trim(),v=plainMoney(bv.value);  
          if(\!n\|\|v===''\|\|v===0){bn.focus();return;}  
          cur.bl.push({n:n.slice(0,40),v:v});commit();refresh();  
        });  
        pb.append(h('div',{cls:'row2'},bn,bv),ba);  
      }  
      card.appendChild(pb);  
      var calc=h('div',{cls:'calc'});card.appendChild(calc);  
      calcUpd=function(){  
        var c=kasCalc(cur);calc.textContent='';  
        var line=function(k,v,cls){calc.appendChild(h('div',{cls:'line'+(cls?' '+cls:'')},h('span',{text:k}),h('b',{text:v})));};  
        line('Settlement (EDC \+ QRIS)',rp(c.settle));  
        line('Pembelian operasional (dibayar dari laci)',rp(c.bl));  
        line('Seharusnya ada di laci (modal \+ tunai − pembelian)',rp(c.harus));  
        line('Kas fisik yang kamu hitung',c.fz==null?'–':rp(c.fz));  
        line('Setoran tunai (kas fisik dikurangi modal)',c.setoran==null?'–':rp(c.setoran));  
        if(c.selisih==null)line('Selisih','–');  
        else if(c.selisih===0)line('Selisih','Pas','okk');  
        else line('Selisih',(c.selisih\<0?'Kurang ':'Lebih ')+rp(Math.abs(c.selisih)),'bad');  
        if(kasRevOk(cur,c))line('Tinjauan','Sudah ditinjau '+nameOf(cur.rb),'okk');  
        /\* petunjuk lembut: selisih sering muncul karena pembelian salah catat \*/  
        if(c.selisih\!=null&\&c.selisih\!==0){  
          var ab=Math.abs(c.selisih),same=(cur.bl\|\|\[\]).some(function(x){return numOr0(x.v)===ab;});  
          var tip=same?'Ada pembelian yang nominalnya sama dengan selisih. Kalau itu sebenarnya kas yang kurang, hapus dari Pembelian operasional lalu tulis di catatan miss.':  
            (c.selisih\>0&\&c.bl\>0?'Kas lebih dan ada pembelian. Pastikan semua pembelian memang dibayar dari laci. Kalau dibayar uang pribadi, hapus dari daftar.':  
            (c.selisih\<0?'Kas kurang '+rp(ab)+'. Kalau uangnya dipakai belanja, catat di Pembelian operasional supaya selisih jadi pas.':''));  
          if(tip)calc.appendChild(h('p',{cls:'small',id:'kasTip',text:tip}));  
        }  
      };  
      calcUpd();  
      card.appendChild(choice('Pecahan untuk shift berikutnya','pk',\[{id:'ok',label:'Aman'},{id:'tukar',label:'Perlu tukar'}\]));  
      card.appendChild(note('Catatan miss (wajib kalau ada selisih)','Contoh: kas kurang 20 ribu, bayar es batu. Uang belanja habis.'));  
      /\* supplier: sisa stok per jenis (pastry) atau satu angka (tiramisu per porsi), restock dan return dengan template yang sama \*/  
      function numGrid(u,map,onSet){  
        var wrap=h('div',{cls:'jgrid'}),tot=h('p',{cls:'small jtot'});  
        function upd(){var t=spSum(map);tot.textContent=t===null?'':'Total '+t+' '+(u.un\|\|'pcs');}  
        (u.jn\|\|\[\]).forEach(function(nm){  
          var sl=jslug(nm),inp=h('input',{type:'number',inputmode:'numeric',min:'0',max:'999',placeholder:'0','data-j':sl,'aria-label':nm,disabled:editable?null:true});  
          if(map\[sl\]\!==undefined)inp.value=String(map\[sl\]);  
          inp.addEventListener('input',function(){if(inp.value===''){delete map\[sl\];}else{map\[sl\]=Math.max(0,Math.min(999,Math.round(+inp.value)\|\|0));}upd();onSet();changed();});  
          inp.addEventListener('change',function(){commit();});  
          wrap.appendChild(h('label',{cls:'jrow'},h('span',{text:nm}),inp));  
        });  
        upd();wrap.appendChild(tot);return wrap;  
      }  
      SUPS().forEach(function(u){  
        var sp=cur.sp\[u.id\]\|\|(cur.sp\[u.id\]={s:'',r:0,n:'',bt:'',j:{},rj:{},tj:{}});  
        if(\!sp.j)sp.j={};if(\!sp.rj)sp.rj={};if(\!sp.tj)sp.tj={};  
        var stt=supStatus(u,D),un=u.un\|\|'pcs',hasJ=\!\!(u.jn&\&u.jn.length);  
        var blk=h('div',{cls:'fgrp sup','data-sup-box':u.id},h('p',{cls:'small'},h('b',{text:(u.k\|\|'Stok')+' ('+u.n+')'})));  
        var info;  
        if(\!stt.last)info='Belum ada catatan restock. Centang "restock datang" saat barang tiba.';  
        else info='Restock terakhir '+fmtShort(stt.last)+' ('+stt.ago+' hari lalu). Perkiraan berikutnya '+fmtShort(stt.next)+' (tiap '+u.iv+' hari).'+(stt.due?(stt.over\>0?' Sudah lewat '+stt.over+' hari, cek pesanan.':' Waktunya cek pesanan.'):'');  
        blk.appendChild(h('p',{cls:'small '+(stt.due?'bad':'muted'),text:info}));  
        if(stt.stokN\!==null&\&stt.stokD\!==D)blk.appendChild(h('p',{cls:'small muted',text:'Stok dilaporkan terakhir: '+stt.stokN+' '+un+' ('+fmtShort(stt.stokD)+')'}));  
        else if(stt.stok&\&stt.stokD\!==D)blk.appendChild(h('p',{cls:'small muted',text:'Stok dilaporkan terakhir: '+stt.stok+' ('+fmtShort(stt.stokD)+')'}));  
        blk.appendChild(h('p',{cls:'small',text:hasJ?'Sisa stok tiap jenis ('+un+'). Isi 0 kalau habis.':'Sisa stok ('+un+'). Isi 0 kalau habis.'}));  
        if(hasJ)blk.appendChild(numGrid(u,sp.j,function(){}));  
        else{  
          var ni=h('input',{type:'number',inputmode:'numeric',min:'0',max:'9999',placeholder:'0','data-sup':u.id,'aria-label':'Sisa '+un,disabled:editable?null:true});  
          if(typeof sp.n\!=='number'&\&editable){var lg=/^\\s\*(\\d+)/.exec(sp.s\|\|'');if(lg)sp.n=+lg\[1\];}  
          if(typeof sp.n==='number')ni.value=String(sp.n);  
          ni.addEventListener('input',function(){sp.n=ni.value===''?'':Math.max(0,Math.min(9999,Math.round(+ni.value)\|\|0));changed();});ni.addEventListener('change',function(){commit();});  
          var lab=h('label',{cls:'f'},'Sisa '+un,ni);blk.appendChild(lab);  
          if(/porsi/i.test(un)){var pb=h('button',{type:'button',cls:'btn quiet',text:'1 loyang \= 12 porsi',disabled:editable?null:true});pb.addEventListener('click',function(){ni.value='12';sp.n=12;commit();changed();});blk.appendChild(pb);}  
        }  
        var si=h('input',{type:'text',placeholder:'Catatan stok (opsional)',maxlength:'40','data-supnote':u.id,disabled:editable?null:true});si.value=sp.s\|\|'';  
        si.addEventListener('input',function(){sp.s=si.value;changed();});si.addEventListener('change',function(){commit();});  
        var rc=h('input',{type:'checkbox',disabled:editable?null:true});rc.checked=\!\!sp.r;  
        blk.append(h('label',{cls:'f'},'Catatan',si),h('label',{cls:'chk'},rc,h('span',{text:'Restock datang hari ini'})));  
        var rbox=h('div',{cls:'fgrp'});  
        function drawR(){  
          rbox.textContent='';if(\!sp.r)return;  
          var bt=h('input',{type:'text',placeholder:'Batch dan tanggal kirim, mis. batch 218 (31-2) / (1/3)',maxlength:'40','data-bt':u.id,disabled:editable?null:true});bt.value=sp.bt\|\|'';  
          bt.addEventListener('input',function(){sp.bt=bt.value;changed();});bt.addEventListener('change',function(){commit();});  
          rbox.appendChild(h('label',{cls:'f'},'Batch dan tanggal kirim',bt));  
          if(hasJ){rbox.appendChild(h('p',{cls:'small',text:'Yang datang tiap jenis (opsional, tetap diisi kalau ada):'}));rbox.appendChild(numGrid(u,sp.rj,function(){}));}  
          if(\!hasJ){  
            /\* supplier tanpa rincian jenis (tiramisu): jumlah datang dan return disimpan sebagai satu angka \*/  
            var one=function(map,tag,lab){  
              var at={type:'number',inputmode:'numeric',min:'0',max:'999',placeholder:'0','aria-label':lab,disabled:editable?null:true};at\['data-'+tag\]=u.id;  
              var inp=h('input',at);if(map.\_t\!==undefined)inp.value=String(map.\_t);  
              inp.addEventListener('input',function(){if(inp.value===''){delete map.\_t;}else{map.\_t=Math.max(0,Math.min(999,Math.round(+inp.value)\|\|0));}changed();});  
              inp.addEventListener('change',function(){commit();});  
              return {inp:inp,el:h('label',{cls:'f'},lab,inp)};  
            };  
            var qi=one(sp.rj,'rjq','Yang datang ('+un+')');rbox.appendChild(qi.el);  
            if(u.iq&\&editable){var qb=h('button',{type:'button',cls:'btn quiet','data-iq':u.id,text:'Isi '+u.iq+' '+un+' (per kirim)'});qb.addEventListener('click',function(){qi.inp.value=String(u.iq);sp.rj.\_t=u.iq;commit();changed();});rbox.appendChild(qb);}  
            var det0=h('details',{cls:'fold'},h('summary',{text:'Ada return?'}));det0.appendChild(one(sp.tj,'tjq','Return ke supplier ('+un+')').el);rbox.appendChild(det0);  
          }  
          if(hasJ){  
            var det=h('details',{cls:'fold'},h('summary',{text:'Ada return?'}));det.appendChild(numGrid(u,sp.tj,function(){}));rbox.appendChild(det);  
          }  
        }  
        rc.addEventListener('change',function(){sp.r=rc.checked?1:0;drawR();commit();changed();});  
        drawR();blk.appendChild(rbox);  
        card.appendChild(blk);  
      });  
      /\* teks untuk grup \*/  
      var prev=h('textarea',{readonly:true,rows:'12',id:'kasPrev',cls:'prev'});  
      var cpb=h('button',{type:'button',cls:'btn quiet',id:'bKasCopy',text:'Salin teks laporan'}),cin=h('span',{cls:'saved'});  
      prevUpd=function(){prev.value=kasText(D,s,cur);};prevUpd();  
      cpb.addEventListener('click',function(){  
        var txt=prev.value,done=false;  
        try{if(navigator.clipboard&\&navigator.clipboard.writeText){navigator.clipboard.writeText(txt).then(function(){cin.textContent='Tersalin';},function(){});done=true;}}catch(e){}  
        if(\!done){try{prev.focus();prev.select();done=document.execCommand('copy');}catch(e){}cin.textContent=done?'Tersalin':'Tekan lama teks di atas lalu pilih Salin.';}  
      });  
      card.append(h('div',{cls:'fgrp'},h('p',{cls:'small',text:'Teks untuk grup (kirim bersama foto tutup kasir)'}),prev,h('div',{cls:'btnrow'},cpb,cin)));  
    }  
    box.appendChild(card);  
    function missing(){  
      var m=\[\],money=function(v){return typeof v==='number';};  
      if(\!isTk){  
        if(\!money(cur.kh))m.push('jumlah kas di laci belum diisi');  
        else if(cur.kh\!==MODAL()&&\!(cur.nt\|\|'').trim())m.push('kas tidak pas, tulis alasan di catatan');  
        if(\!cur.pk)m.push('pecahan kembalian belum dipilih');  
        if(\!cur.bt)m.push('kondisi baterai belum dipilih');  
      }else{  
        if(\!money(cur.tn))m.push('Tunai belum diisi');  
        if(\!money(cur.ed))m.push('EDC belum diisi');  
        if(\!money(cur.qr))m.push('QRIS belum diisi');  
        if(\!money(cur.fz))m.push('kas fisik di laci belum diisi');  
        if(\!cur.pk)m.push('pecahan kembalian belum dipilih');  
        SUPS().forEach(function(u){var x=cur.sp\[u.id\],nm=(u.k\|\|u.n).toLowerCase();  
          if(u.jn&\&u.jn.length){var f=Object.keys((x&\&x.j)\|\|{}).length;if(f\<u.jn.length)m.push('sisa stok '+nm+' belum lengkap ('+f+' dari '+u.jn.length+' jenis, isi 0 kalau habis)');}  
          else if(\!x\|\|typeof x.n\!=='number')m.push('sisa stok '+nm+' belum diisi (isi 0 kalau habis)');});  
        var c=kasCalc(cur);  
        if(c.selisih\!=null&\&c.selisih\!==0&&\!(cur.nt\|\|'').trim())m.push('ada selisih, tulis alasan di catatan miss');  
      }  
      return m;  
    }  
    return {missing:missing,commit:commit,onChange:function(fn){listeners.push(fn);}};  
  }

  var kasStage='';  
  function renderKasir(){  
    var box=\$('\#kasir');box.textContent='';  
    var D=today(),att=myAtt(D,me.id);  
    var pl=planOf(D);  
    if(pl&\&pl.x){box.appendChild(h('div',{cls:'card warn'},h('b',{text:'Kedai ditandai libur hari ini.'}),h('p',{cls:'small',text:pl.n\|\|''})));}  
    if(\!liveAtt(D,me.id).length&&\!kShiftMan){  
      var c0=h('div',{cls:'card'},h('h3',{text:'Absen dulu'}),h('p',{cls:'small muted',text:'Bagian kasir dibuka setelah lo absen masuk. Pilih posisi Kasir kalau lo yang pegang kasir shift ini.'}));  
      var g=h('button',{type:'button',cls:'btn',text:'Ke halaman absen'});g.addEventListener('click',function(){showTab('kerja');});c0.appendChild(g);  
      box.appendChild(c0);return;  
    }  
    pickShift(D);  
    if(att.length\>1)box.appendChild(chipsRow(att.map(function(x){return {id:x.sh,label:'Shift '+SH\[x.sh\].label};}),kShift,function(id){kShift=id;kShiftMan=true;kasStage='';renderKasir();}));  
    var pics=kasirPic(D,kShift);  
    var top=h('div',{cls:'card'});  
    top.appendChild(h('div',{cls:'who'},h('h3',{text:'Kasir shift '+SH\[kShift\].label}),h('span',{cls:'chip',text:pics.length?('PJ: '+pics.map(nameOf).join(', ')):'Belum ada PJ kasir'})));  
    if(\!pics.length)top.appendChild(h('p',{cls:'small muted',text:'Penanggung jawab kasir \= yang absen dengan posisi Kasir. Kalau belum ada, siapa saja boleh memulai.'}));  
    box.appendChild(top);  
    /\* pengingat supplier \*/  
    var due=SUPS().map(function(u){return {u:u,st:supStatus(u,D)};}).filter(function(x){return x.st.due;});  
    if(due.length){  
      var wc=h('div',{cls:'card warn'},h('b',{text:'Pengingat restock'}));  
      due.forEach(function(x){wc.appendChild(h('p',{cls:'small',text:(x.u.k\|\|'Stok')+' ('+x.u.n+'): restock terakhir '+fmtShort(x.st.last)+', jadwal tiap '+x.u.iv+' hari'+(x.st.over\>0?', lewat '+x.st.over+' hari':', jatuh tempo hari ini')+'.'}));});  
      box.appendChild(wc);  
    }  
    var defs=sessionDefs(D,kShift).filter(function(d){return d.ar==='ksr';}).sort(function(a,b){return a.tp==='bk'?-1:1;});  
    if(\!defs.length){box.appendChild(h('p',{cls:'empty',text:'Belum ada tugas kasir. Admin bisa menambahkannya di Atur \> Tugas.'}));return;}  
    if(\!kasStage\|\|\!defs.some(function(d){return d.key===kasStage;})){  
      var nx=pickDef(D,kShift,me.id,'ksr')\|\|defs\[defs.length-1\];  
      kasStage=nx.key;  
    }  
    box.appendChild(chipsRow(defs.map(function(d){var st=sstat(sesOf(D,sesKey(d,me.id)),d);return {id:d.key,label:TH\[d.tp\].label+' · '+STL\[st\]};}),kasStage,function(id){kasStage=id;renderKasir();}));  
    var def=defs.filter(function(d){return d.key===kasStage;})\[0\];  
    areaBody(box,D,def,true);  
    /\* laporan tutup kasir terbaru \*/  
    var hist=\[\];  
    for(var i=0;i\<7;i++){var dd=addDays(D,-i);SHIFTS.forEach(function(sh){var k=kcOf(dd,sh.id,'tk');if(k&\&typeof k.tn==='number'&\&typeof k.fz==='number')hist.push({d:dd,s:sh.id,k:k});});}  
    if(hist.length){  
      var hc=h('div',{cls:'part'},h('h3',{text:'Laporan tutup kasir terbaru'}));  
      hist.slice(0,8).forEach(function(x){  
        var c=kasCalc(x.k),ses=sesOf(x.d,x.s+'\|tk\|ksr');  
        var det=h('details',{cls:'grp'});  
        det.appendChild(h('summary',null,h('span',{cls:'chev'}),h('span',{cls:'gt',text:fmtShort(x.d)+' · '+SH\[x.s\].label+(ses&\&ses.own?' · '+nameOf(ses.own):'')}),h('span',{cls:'cnt',text:c.selisih===0?'Pas':rp(c.selisih)})));  
        det.appendChild(h('textarea',{readonly:true,rows:'10',cls:'prev',text:kasText(x.d,x.s,x.k)}));  
        hc.appendChild(det);  
      });  
      box.appendChild(hc);  
    }  
  }

  /\* \================= CEK KELILING (dulu Ronde) \================= \*/  
  var rnForm={},kelSel='',kelPick='',kelBase='';  
  function kelCan(D,hd){  
    if(\!me)return false;  
    if(hd&&\!isHead(me))return false;  
    if(isHead(me))return true;  
    return myAtt(D,me.id).some(function(a){return \!a.b;});  
  }  
  function hmD(t){return t.replace(':','.')}  
  function untilTxt(m){var d=m-nowBiz();if(d\<=0)return '';return d\<60?d+' menit lagi':Math.floor(d/60)+' jam '+(d%60?(d%60)+' menit ':'')+'lagi';}  
  /\* kartu Cek Keliling di halaman depan: jadwal hari ini, tahap sekarang, daftar area \*/  
  function renderKel(box,D){  
    var times=kelTimes(D),flexAreas=RON\_AREAS.filter(function(ar){return flexOf(ar);});  
    var flexOn=flexAreas.length&\&isHead(me);  
    if(\!times.length&&\!flexOn)return;  
    var openN=times.filter(function(g){return g.st==='open'\|\|g.st==='late';}).length;  
    var det=h('div',{cls:'card ronde',id:'kel'});  
    det.appendChild(h('div',{cls:'who'},h('h3',{text:'Cek Keliling hari ini'}),openN?h('span',{cls:'st ajukan',text:'waktunya isi'}):null));  
    if(times.length){  
      var cur=times.filter(function(g){return g.st==='open'\|\|g.st==='late';})\[0\];  
      var nx0=times.filter(function(g){return g.st==='soon';})\[0\];  
      var auto=(cur\|\|nx0\|\|times\[times.length-1\]).t;  
      /\* pilihan manual dipakai sampai jam keliling yang aktif berganti \*/  
      if(kelPick&\&kelBase===auto&\&times.some(function(g){return g.t===kelPick;}))kelSel=kelPick;else{kelSel=auto;kelPick='';}  
      var strip=h('div',{cls:'kelstrip',role:'group'});  
      times.forEach(function(g,i){  
        var lbl={done:'selesai',open:'terbuka',late:'telat',soon:'berikutnya',missed:'tidak dicek'}\[g.st\];  
        var b=h('button',{type:'button',cls:'kt kt-'+g.st,'aria-pressed':g.t===kelSel?'true':'false','data-kt':g.t},h('b',{text:hmD(g.t)}),h('small',{text:lbl}),h('small',{cls:'kn',text:'keliling ke-'+(i+1)}));  
        b.addEventListener('click',function(){kelPick=g.t;kelBase=auto;kelSel=g.t;renderKerja();});strip.appendChild(b);  
      });  
      det.appendChild(strip);  
      var nxt=times.filter(function(g){return g.st==='soon';})\[0\];  
      if(nxt)det.appendChild(h('p',{cls:'small muted',text:'Cek Keliling berikutnya jam '+hmD(nxt.t)+', '+untilTxt(nxt.m)+'.'}));  
      var g=times.filter(function(x){return x.t===kelSel;})\[0\];  
      if(g){  
        det.appendChild(h('p',{cls:'small',text:'Jam '+hmD(g.t)+': tepat waktu sampai '+hmDot(g.m+NN('kw'))+', telat sampai '+hmDot(g.m+NN('kt'))+'. Scan QR tiap area untuk mengisinya, atau isi di sini. '+g.done+'/'+g.total+' area.'}));  
        var wrap=h('div',{cls:'panel',style:'gap:10px'});  
        g.slots.forEach(function(sl){wrap.appendChild(kelRow(D,sl));});  
        det.appendChild(wrap);  
      }  
    }  
    if(flexOn)flexAreas.forEach(function(ar){det.appendChild(flexRow(D,ar));});  
    box.appendChild(det);  
  }  
  /\* kartu untuk satu area, dipakai di layar area (hasil scan QR) \*/  
  function renderKelCard(box,D,ar){  
    var r=ronOf(ar);if(\!r)return;  
    var fx=flexOf(ar);  
    if(fx){if(isHead(me)){var c=h('div',{cls:'card ronde',id:'kelArea'});c.appendChild(flexRow(D,ar));box.appendChild(c);}return;}  
    var nm=nowBiz(),act=ronSlots(D).filter(function(x){return x.ar===ar&&\!x.flex&&(x.st==='open'\|\|x.st==='late'\|\|(x.e&\&nm\>=x.m&\&nm\<=x.m+NN('kt')));});  
    var nxt=ronSlots(D).filter(function(x){return x.ar===ar&&\!x.flex&\&x.st==='soon';})\[0\];  
    if(\!act.length&&\!nxt)return;  
    var c2=h('div',{cls:'card ronde',id:'kelArea'});  
    c2.appendChild(h('div',{cls:'who'},h('h3',{text:'Cek Keliling '+AR\[ar\].label}),act.some(function(x){return \!x.e;})?h('span',{cls:'st ajukan',text:'waktunya isi'}):null));  
    act.forEach(function(sl){c2.appendChild(kelRow(D,sl));});  
    if(\!act.length&\&nxt)c2.appendChild(h('p',{cls:'small muted',text:'Cek Keliling berikutnya jam '+hmD(nxt.t)+'.'}));  
    box.appendChild(c2);  
  }  
  function kelRow(D,sl){  
    var key=rnKey(sl.ar,sl.t),e=sl.e,r=ronOf(sl.ar);  
    var row=h('div',{cls:'rrow'+(e?(e.r==='tm'?' tm':' ok'):(sl.st==='missed'?' ms':'')),'data-row':key});  
    row.appendChild(h('div',{cls:'who'},h('b',{text:AR\[sl.ar\].label+' · '+hmD(sl.t)}),sl.hd?h('span',{cls:'chip',text:'khusus head'}):null,(\!e&\&sl.st==='late')?h('span',{cls:'st late',text:'telat'}):null,(\!e&\&sl.st==='missed')?h('span',{cls:'st late',text:'tidak dicek'}):null));  
    if(e){  
      row.appendChild(h('p',{cls:'small',text:(e.r==='ok'?'Semua rapi':'Temuan: '+e.is.join(', ')+(e.nt?' · '+e.nt:''))+' · '+nameOf(e.b)+' '+e.a+(e.lt?' (telat)':'')}));  
      if(e.r==='tm'){  
        if(e.fx)row.appendChild(h('p',{cls:'small muted',text:'Sudah dibenahi oleh '+nameOf(e.fb)+' jam '+e.fa+'.'}));  
        else{  
          var fb=h('button',{type:'button',cls:'btn quiet',text:'Sudah dibenahi',disabled:kelCan(D,false)?null:true,'data-fix':key});  
          fb.addEventListener('click',function(){setRn(D,sl.ar,sl.t,{fx:1,fb:me.id,fa:clockT()});renderKerja();});row.appendChild(fb);  
        }  
      }  
      return row;  
    }  
    if(sl.st==='soon'){row.appendChild(h('p',{cls:'small muted',text:'Dibuka jam '+hmD(sl.t)+'.'}));return row;}  
    if(sl.st==='missed'&&\!isHead(me)){row.appendChild(h('p',{cls:'small muted',text:'Waktunya sudah lewat, tercatat tidak dicek. Head masih bisa mengisi susulan.'}));return row;}  
    if(\!kelCan(D,sl.hd)){row.appendChild(h('p',{cls:'small muted',text:sl.hd?'Cek ini khusus head.':'Absen dulu.'}));return row;}  
    return kelAction(row,D,sl.ar,sl.t,key,r,(sl.st==='late'\|\|sl.st==='missed')?1:0);  
  }  
  /\* tombol "Semua rapi" atau "Ada temuan" dan formulir temuan \*/  
  function kelAction(row,D,ar,t,key,r,lt){  
    var st=rnForm\[key\];  
    if(\!st){  
      var ok=h('button',{type:'button',cls:'btn',text:'Semua rapi','data-ron':key});  
      ok.addEventListener('click',function(){setRn(D,ar,t,{r:'ok',is:\[\],nt:'',b:me.id,a:clockT(),lt:lt,fx:0,fb:'',fa:''});renderKerja();});  
      var tm=h('button',{type:'button',cls:'btn quiet',text:'Ada temuan','data-tm':key});  
      tm.addEventListener('click',function(){rnForm\[key\]={sel:{},nt:''};renderKerja();});  
      row.appendChild(h('div',{cls:'btnrow'},ok,tm));  
      return row;  
    }  
    var chips=h('div',{cls:'chips'});  
    r.is.forEach(function(n){  
      var b=h('button',{type:'button','aria-pressed':st.sel\[n\]?'true':'false',text:n});  
      b.addEventListener('click',function(){st.sel\[n\]=\!st.sel\[n\];b.setAttribute('aria-pressed',st.sel\[n\]?'true':'false');});chips.appendChild(b);  
    });  
    var ta=h('textarea',{maxlength:'200',placeholder:'Catatan singkat (opsional)'});ta.value=st.nt;ta.addEventListener('input',function(){st.nt=ta.value;});  
    var sv=h('button',{type:'button',cls:'btn',text:'Simpan temuan','data-save':key}),cn=h('button',{type:'button',cls:'btn quiet',text:'Batal'}),msg=h('p',{cls:'small',style:'color:var(--miss)'});  
    sv.addEventListener('click',function(){  
      var is=r.is.filter(function(n){return st.sel\[n\];});  
      if(\!is.length&&\!st.nt.trim()){msg.textContent='Pilih jenis temuan atau tulis catatan.';return;}  
      setRn(D,ar,t,{r:'tm',is:is,nt:st.nt.trim(),b:me.id,a:clockT(),lt:lt,fx:0,fb:'',fa:''});  
      delete rnForm\[key\];renderKerja();  
    });  
    cn.addEventListener('click',function(){delete rnForm\[key\];renderKerja();});  
    row.append(chips,ta,msg,h('div',{cls:'btnrow'},sv,cn));  
    return row;  
  }  
  /\* Cek Bar: khusus head, kapan saja, minimal sekian kali per shift \*/  
  function flexRow(D,ar){  
    var r=ronOf(ar),sh=kShift\|\|'pg',n=flexCount(D,ar,sh),mn=r.mn\|\|0;  
    var row=h('div',{cls:'rrow'+(n\>=mn?' ok':''),'data-flex':ar});  
    row.appendChild(h('div',{cls:'who'},h('b',{text:'Cek '+AR\[ar\].label+' (khusus head)'}),h('span',{cls:'st '+(n\>=mn?'setuju':'ajukan'),text:n+'/'+mn+' shift '+SH\[sh\].label.toLowerCase()})));  
    row.appendChild(h('p',{cls:'small muted',text:'Kerja bar berbasis kegiatan, jadi head mengecek kapan saja, minimal '+mn+' kali per shift. Tiap cek tercatat jamnya.'}));  
    var d=dayOf(D),last=\[\];  
    if(d)Object.keys(d.rn).forEach(function(k){if(k.indexOf(ar+'\|')===0&\&d.rn\[k\].sl&\&slotShift(d.rn\[k\].sl)===sh)last.push(d.rn\[k\]);});  
    last.sort(function(a,b){return bizMin(a.sl)-bizMin(b.sl);});  
    last.forEach(function(e){  
      var line=h('p',{cls:'small'},hmD(e.sl)+' · '+(e.r==='ok'?'Semua rapi':'Temuan: '+e.is.join(', ')+(e.nt?' · '+e.nt:''))+' · '+nameOf(e.b)+' ');  
      if(e.r==='tm'&&\!e.fx){  
        var fb=h('button',{type:'button',cls:'btn quiet',text:'Sudah dibenahi','data-fix':ar+'\|'+e.sl});  
        fb.addEventListener('click',function(){setRn(D,ar,e.sl,{fx:1,fb:me.id,fa:clockT()});renderKerja();});line.appendChild(fb);  
      }else if(e.r==='tm')line.appendChild(h('small',{cls:'muted',text:'(sudah dibenahi)'}));  
      row.appendChild(line);  
    });  
    if(\!isHead(me))return row;  
    var t=clockT(),key='flex\|'+ar;  
    return kelAction(row,D,ar,t,key,r,0);  
  }

  /\* \================= ISTIRAHAT \================= \*/  
  function renderRest(box,D){  
    if(kShift\!=='sr')return;  
    var a=attOf(D,me.id,'sr');  
    if(\!a\|\|\!attOk(a)\|\|a.b)return;  
    if(nowBiz()\<bizMin(T('rs'))&&\!a.rs)return;  
    var rd=NN('rd'),card=h('div',{cls:'card',id:'rest'});  
    card.appendChild(h('div',{cls:'who'},h('h3',{text:'Istirahat '+rd+' menit'}),resting(a)?h('span',{cls:'st ajukan',text:'sedang istirahat'}):(a.rs?h('span',{cls:'st setuju',text:'sudah'}):null)));  
    if(\!a.rs){  
      var why=restBlock(D,a);  
      card.appendChild(h('p',{cls:'small muted',text:'Jatah sekali istirahat per shift. Harus ada minimal 1 orang jaga di bar. Urutannya bebas, boleh istirahat dulu atau nyicil closing dulu.'}));  
      var b=h('button',{type:'button',cls:'btn',id:'bRestMulai',text:'Mulai istirahat',disabled:why?true:null});  
      b.addEventListener('click',function(){startRest(D,me.id,false);renderKerja();});  
      card.appendChild(b);  
      if(why)card.appendChild(h('p',{cls:'small',id:'restWhy',text:why}));  
    }else if(resting(a)){  
      var left=rd-restMin(a);  
      card.appendChild(h('p',{cls:'small',id:'restLeft',text:'Mulai '+a.rs+'. '+(left\>=0?'Sisa '+left+' menit.':'Lewat '+(-left)+' menit, segera kembali.')}));  
      var e=h('button',{type:'button',cls:'btn',id:'bRestSelesai',text:'Selesai istirahat'});  
      e.addEventListener('click',function(){endRest(D,me.id);renderKerja();});card.appendChild(e);  
    }else{  
      var dur=restMin(a);  
      card.appendChild(h('p',{cls:'small',text:'Istirahat '+a.rs+' sampai '+a.re+' ('+dur+' menit)'+(dur\>rd?'. Lewat '+(dur-rd)+' menit dari jatah.':'.')}));  
    }  
    /\* daftar semua staf sore \*/  
    var pres=presence(D,'sr').filter(function(x){return \!x.b;});  
    var now\_=pres.filter(resting),done=pres.filter(function(x){return x.rs&\&x.re;}),belum=pres.filter(function(x){return \!x.rs;});  
    var ul=h('ul',{cls:'rank'});  
    ul.appendChild(h('li',null,h('span',{text:'Sedang istirahat'}),h('b',{text:now\_.map(function(x){return nameOf(x.uid)+' (sisa '+Math.max(0,rd-restMin(x))+'m)';}).join(', ')\|\|'-'})));  
    ul.appendChild(h('li',null,h('span',{text:'Sudah'}),h('b',{text:done.map(function(x){return nameOf(x.uid);}).join(', ')\|\|'-'})));  
    ul.appendChild(h('li',null,h('span',{text:'Belum'}),h('b',{text:belum.map(function(x){return nameOf(x.uid);}).join(', ')\|\|'-'})));  
    card.appendChild(ul);  
    /\* head atau admin membuka kunci jaga bar untuk satu orang \*/  
    if(isHead(me)){  
      belum.filter(function(x){return restBlock(D,x)&\&nowBiz()\>=bizMin(T('rs'));}).forEach(function(x){  
        var ob=h('button',{type:'button',cls:'btn quiet','data-izin':x.uid,text:'Izinkan '+nameOf(x.uid)+' istirahat'});  
        ob.addEventListener('click',function(){startRest(D,x.uid,true);renderKerja();});card.appendChild(ob);  
      });  
    }  
    box.appendChild(card);  
  }

  /\* \================= PREPARE \================= \*/  
  var ppForm={it:'',q:'',tg:'',bt:'',nt:'',n:'',ex:''},ppExTouched=false;  
  function ppJob(e,D){var p=null;PREPS().forEach(function(x){if(x.id===e.it)p=x;});return {sku:prepSku(p),n:e.n,vol:e.q,mfg:e.tg\|\|D,exp:e.ex\|\|'',pic:nameOf(e.b),bt:e.bt\|\|''};}  
  function renderPrepare(box,D){  
    var list=ppList(D,'');  
    var tgt=prepTarget(D),td=prepTargetDone(D);  
    var det=h('details',{cls:'card prep2'});det.id='prepare';  
    det.open=hoOpen.prep===true;  
    det.addEventListener('toggle',function(){hoOpen.prep=det.open;});  
    var sum=h('summary',null,h('b',{text:'Prepare'}),h('span',{cls:'st',text:list.length+' dicatat'}));  
    if(tgt.length)sum.appendChild(h('span',{cls:'st '+(td.done===td.total?'setuju':'ajukan'),text:'target '+td.done+'/'+td.total}));  
    det.appendChild(sum);  
    var body=h('div',{cls:'panel',style:'gap:10px;margin-top:10px'});  
    if(tgt.length){  
      body.appendChild(h('p',{cls:'small',text:'Hari ini ada target prepare: '+td.done+' dari '+td.total+' bahan selesai sebelum jam '+PREP\_TARGET.replace(':','.')+'.'}));  
      var ul=h('ul',{cls:'mlist'});  
      tgt.forEach(function(p){  
        var ent=list.filter(function(x){return x.e.it===p.id;})\[0\];  
        var ontime=td.ids\[p.id\];  
        ul.appendChild(h('li',null,h('span',{cls:'badge'+(ontime?'':' n'),text:ontime?'ok':(ent?'telat':'belum')}),h('span',{text:p.n+(ent?' · '+ent.e.q+' '+ent.e.a:'')})));  
      });  
      body.appendChild(ul);  
    }  
    var a=null;SHIFTS.forEach(function(sh){var x=attOf(D,me.id,sh.id);if(x&&\!x.b)a=x;});  
    if(\!a){body.appendChild(h('p',{cls:'small muted',text:'Absen masuk dulu untuk mencatat prepare.'}));}  
    else{  
      var form=h('div',{cls:'edit'});  
      var sel=h('select',{id:'ppIt'});  
      sel.appendChild(h('option',{value:'',text:'Pilih bahan…'}));  
      PREPS().filter(function(p){return \!p.ex;}).forEach(function(p){sel.appendChild(h('option',{value:p.id,text:p.n}));});  
      sel.appendChild(h('option',{value:'\_x',text:'Lainnya (tulis sendiri)'}));  
      sel.value=ppForm.it;  
      var cust=h('input',{type:'text',maxlength:'40',placeholder:'Nama bahan',id:'ppN',hidden:ppForm.it==='\_x'?null:true});cust.value=ppForm.n;  
      var qq=h('input',{type:'text',maxlength:'30',placeholder:'Jumlah (mis. 2 liter)',id:'ppQ'});qq.value=ppForm.q;  
      var tg=h('input',{type:'date',id:'ppTg'});tg.value=ppForm.tg\|\|D;  
      var ex=h('input',{type:'date',id:'ppEx'});ex.value=ppForm.ex\|\|'';  
      function autoEx(){  
        if(ppExTouched)return;  
        var p=null;PREPS().forEach(function(x){if(x.id===sel.value)p=x;});  
        var shd=p?prepShelf(p):0,base=validDate(tg.value)?tg.value:D;  
        ex.value=shd?addDays(base,shd):'';ppForm.ex=ex.value;  
      }  
      ex.addEventListener('change',function(){ppExTouched=true;ppForm.ex=ex.value;});  
      var bt=h('input',{type:'text',maxlength:'30',placeholder:'Batch (opsional)',id:'ppBt'});bt.value=ppForm.bt;  
      var nt=h('input',{type:'text',maxlength:'200',placeholder:'Catatan (opsional)',id:'ppNt'});nt.value=ppForm.nt;  
      sel.addEventListener('change',function(){ppForm.it=sel.value;cust.hidden=sel.value\!=='\_x';autoEx();});  
      cust.addEventListener('input',function(){ppForm.n=cust.value;});  
      qq.addEventListener('input',function(){ppForm.q=qq.value;});tg.addEventListener('change',function(){ppForm.tg=tg.value;autoEx();});  
      bt.addEventListener('input',function(){ppForm.bt=bt.value;});nt.addEventListener('input',function(){ppForm.nt=nt.value;});  
      var msg=h('p',{cls:'small',style:'color:var(--miss)'});  
      var add=h('button',{type:'button',cls:'btn',text:'Catat prepare',id:'ppAdd'});  
      add.addEventListener('click',function(){  
        var it=sel.value,nm='';  
        if(\!it){msg.textContent='Pilih bahan dulu.';return;}  
        if(it==='\_x'){nm=cust.value.trim();if(\!nm){msg.textContent='Tulis nama bahannya.';return;}it='';}  
        else{var p=PREPS().filter(function(x){return x.id===it;})\[0\];nm=p?p.n:'';}  
        if(\!qq.value.trim()){msg.textContent='Isi jumlahnya.';return;}  
        var tgv=validDate(tg.value)?tg.value:D;  
        var exv=validDate(ex.value)?ex.value:'';  
        addPp(D,a.sh,{it:it,n:nm,q:qq.value.trim(),tg:tgv,ex:exv,bt:bt.value.trim(),nt:nt.value.trim()},me.id);  
        ptJob=ppJob({it:it,n:nm,q:qq.value.trim(),tg:tgv,ex:exv,b:me.id,bt:bt.value.trim()},D);ptCopies=1;ptStatus='';  
        ppForm={it:'',q:'',tg:'',bt:'',nt:'',n:'',ex:''};ppExTouched=false;refresh();  
      });  
      form.append(h('label',{cls:'f'},'Bahan',sel),cust,h('label',{cls:'f'},'Jumlah',qq),h('label',{cls:'f'},'Tanggal produksi',tg),h('label',{cls:'f'},'Tanggal expired (otomatis dari umur simpan resep atau daftar bahan)',ex),h('label',{cls:'f'},'Batch',bt),h('label',{cls:'f'},'Catatan',nt),msg,add);  
      body.appendChild(form);  
    }  
    if(list.length){  
      body.appendChild(h('p',{cls:'eyebrow',text:'Dicatat hari ini'}));  
      var ul2=h('ul',{cls:'mlist'});  
      list.forEach(function(x){  
        var e=x.e,li=h('li',null,h('span',{cls:'badge',text:e.a}),h('span',null,e.n,h('span',{cls:'why',text:e.q+(e.tg?' · produksi '+fmtShort(e.tg):'')+(e.ex?' · exp '+fmtShort(e.ex):'')+(e.bt?' · batch '+e.bt:'')+' · '+nameOf(e.b)+(e.nt?' · '+e.nt:'')})));  
        var pbn=h('button',{type:'button',cls:'pbtn','data-print':x.key,'aria-label':'Cetak label',text:'Cetak'});pbn.addEventListener('click',function(){ptJob=ppJob(e,D);ptCopies=1;ptStatus='';refresh();});li.appendChild(pbn);  
        if(e.b===me.id\|\|isHead(me)){var rm=h('button',{type:'button',cls:'mini','aria-label':'Hapus catatan',text:'×'});rm.addEventListener('click',function(){delPp(D,x.key);refresh();});li.appendChild(rm);}  
        ul2.appendChild(li);  
      });  
      body.appendChild(ul2);  
    }  
    if(a){  
      var pc=pcOf(D,a.sh);  
      if(pc){  
        body.appendChild(h('p',{cls:'small',text:'Stok prepare sudah dicek oleh '+nameOf(pc.b)+' jam '+pc.a+'.'}));  
        var un=h('button',{type:'button',cls:'btn quiet',text:'Batalkan cek'});un.addEventListener('click',function(){setPc(D,a.sh,false,me.id);refresh();});body.appendChild(un);  
      }else{  
        var ck=h('button',{type:'button',cls:'btn quiet',id:'ppCek',text:'Sudah cek stok prepare'});  
        ck.addEventListener('click',function(){setPc(D,a.sh,true,me.id);refresh();});body.appendChild(ck);  
        body.appendChild(h('p',{cls:'small muted',text:'Tekan setelah memeriksa stok prepare shift ini. Bahan yang tidak dicatat dianggap masih aman.'}));  
      }  
    }  
    det.appendChild(body);  
    if(ptJob)ptPanel(box,ptJob);  
    box.appendChild(det);  
  }

  /\* \================= KOPI (knowledge: beans, resep, kamus) \================= \*/  
  var kpTab='pilih',kpBean='',kpEsp='',kpEdit='',kpAdd='',kpKind='filter',kpRes='hot',kpQ='',kamQ='',kpCmp=\[\];  
  var kpFor={mode:'',pref:-1,fam:'',body:0};  
  var BODYT=\['','Ringan','Ringan sampai sedang','Sedang','Sedang sampai tebal','Tebal'\];  
  var LVT=\['Kurang cocok','Cocok','Sangat cocok'\];  
  var STK={p:'PASS',m:'MONITOR',r:'RE-CALIBRATE'};  
  var TSN={ar:'Aroma',ac:'Acidity',sw:'Sweetness',bt:'Bitterness',bd:'Body',cl:'Clarity',ba:'Balance',af:'Aftertaste'};  
  var TSE=\['ar','ac','sw','bt','bd','ba','af'\],TSF=\['ar','ac','sw','bt','bd','cl','ba','af'\];  
  var DEFPOUR=\['Bloom','Pour 1','Pour 2','Last pour','Drawdown'\];  
  function canEditKopi(){return \!\!me&\&isHead(me);}  
  function knOf(id){return S.kn\[id\]\|\|null;}  
  function setKn(id,patch){  
    var n=cp(S.kn\[id\]\|\|{});for(var f in patch)if(own(patch,f))n\[f\]=patch\[f\];n.u=now();  
    var c=cleanKn(n,id);if(\!c)return null;S.kn\[id\]=c;persist();return c;  
  }  
  function famShort(k){return (KB.fam\[k\]\|\|'').replace(/\\s\*\\(.\*\$/,'');}  
  var TXTK=\['nt','cs','al','sv','ct','gr','o','md','pr','vr','g'\],NUMK=\['as','sw','by','cl','fr','h','i','fm'\];  
  function customBase(id){return {id:id,n:'',fn:'',g:'',o:'',md:'',pr:'',vr:'',fm:'bj',by:3,as:3,sw:3,cl:3,fr:3,h:1,i:1,nt:'',al:'',cs:'',wy:'',ar:\[\],ex:\[\],mj:\[\],ps:'',ck:\[\],uc:0,custom:1};}  
  function mergeBean(b,ov){  
    var r=cp(b);r.vf=0;r.off=0;r.ct='';r.sv='';r.gr='';  
    if(ov){  
      TXTK.forEach(function(k){if(own(ov,k))r\[k\]=ov\[k\];});  
      NUMK.forEach(function(k){if(own(ov,k)&\&ov\[k\]\!==''&\&ov\[k\]\!==undefined)r\[k\]=ov\[k\];});  
      if(ov.n&\&ov.n.trim())r.n=ov.n;  
      r.vf=ov.vf?1:0;r.off=ov.off?1:0;  
      if(own(ov,'pc')&\&ov.pc)r.pc=ov.pc;  
      if(own(ov,'rd'))r.rd=ov.rd;  
    }  
    if(\!r.fn)r.fn=r.n;  
    return r;  
  }  
  function beanList(inclOff){  
    var out=\[\];  
    KB.beans.forEach(function(b){out.push(mergeBean(b,knOf('b\_'+b.id)));});  
    Object.keys(S.kn).filter(function(k){return k.indexOf('b\_')===0&&\!KB\_IDS\[k.slice(2)\];}).sort().forEach(function(k){out.push(mergeBean(customBase(k.slice(2)),S.kn\[k\]));});  
    return inclOff?out:out.filter(function(b){return \!b.off;});  
  }  
  function beanOf(id){var l=beanList(true);for(var i=0;i\<l.length;i++)if(l\[i\].id===id)return l\[i\];return null;}  
  function grpLabel(g){return KB.grp\[g\]\|\|g\|\|'Lainnya';}  
  function recOf(k){  
    var r=S.kn\['r\_'+k\];if(r)return r;  
    return {k:'',a:'',t:'',es:'',gr:'',tt:'',nt:'',pr:DEFPOUR.map(function(t){return {t:t,a:'',w:'',v:'',g:''};}),b:'',u:0,empty:1};  
  }  
  function espList(all){  
    return Object.keys(S.kn).filter(function(k){return k.indexOf('e\_')===0;}).map(function(k){var e=cp(S.kn\[k\]);e.id=k;return e;})  
      .filter(function(e){return all\|\|e.on;})  
      .sort(function(a,b){return (a.jn===b.jn?0:a.jn==='rg'?-1:1)\|\|(a.od-b.od)\|\|(a.n\<b.n?-1:a.n\>b.n?1:0);});  
  }  
  function espOf(id){var e=S.kn\[id\];if(\!e\|\|id.indexOf('e\_')\!==0)return null;var c=cp(e);c.id=id;return c;}

  /\* \---------- kalibrasi: data \---------- \*/  
  function kbKey(sh,id){return sh+'\|'+id;}  
  function kbOf(D,sh,id){var d=dayOf(D);return (d&\&d.kb\[kbKey(sh,id)\])\|\|null;}  
  function kbSet(D,sh,id,e){var d=ensureDay(D),n=cp(e);n.u=now();n=cleanKb(n)\|\|n;d.kb\[kbKey(sh,id)\]=n;persist();return n;}  
  /\* konfirmasi, kalibrasi ulang, dan alasannya \*/  
  var KB\_WHY=\[\['rasa','Rasa melenceng'\],\['beans','Roast date atau beans berubah'\],\['alat','Grinder atau mesin berubah'\],\['ruang','Cuaca atau ruangan'\],\['salah','Salah input'\],\['lain','Lainnya'\]\];  
  function kbWhyLabel(k){for(var i=0;i\<KB\_WHY.length;i++)if(KB\_WHY\[i\]\[0\]===k)return KB\_WHY\[i\]\[1\];return k\|\|'';}  
  function kbCf(e){  
    var cf=(e&\&e.cf)\|\|{},ks=Object.keys(cf),ok=ks.filter(function(k){return cf\[k\].v==='ok';}),ct=ks.filter(function(k){return cf\[k\].v==='cat';});  
    return {ok:ok,cat:ct,n:ks.length,st:ct.length?'cat':(ok.length?'ok':'wait')};  
  }  
  function kbConfirm(D,sh,id,v,nt){  
    var e=kbOf(D,sh,id);if(\!e\|\|e.x\|\|\!me\|\|me.ad\|\|e.uid===me.id)return false;  
    var n=cp(e);n.cf=cp(n.cf\|\|{});n.cf\[me.id\]={v:v==='cat'?'cat':'ok',nt:str(nt\|\|'',200).trim(),a:clockT(),u:now()};  
    n.u=now();n=cleanKb(n)\|\|n;ensureDay(D).kb\[kbKey(sh,id)\]=n;persist();flushNow();return true;  
  }  
  /\* tidak ada rekan untuk mencicip: kalibrator atau head menandai dilewati, tercatat siapa yang melewati \*/  
  function kbSkip(D,sh,id){  
    var e=kbOf(D,sh,id);if(\!e\|\|e.x\|\|e.m==='pakai'\|\|\!me\|\|me.ad\|\|(e.uid\!==me.id&&\!isHead(me)))return false;  
    var n=cp(e);n.sk=1;n.skb=me.n;n.u=now();n=cleanKb(n)\|\|n;ensureDay(D).kb\[kbKey(sh,id)\]=n;persist();flushNow();return true;  
  }  
  /\* ringkasan tuangan: jumlah air per tahap \*/  
  function pourTxt(pr){var l=(pr\|\|\[\]).filter(function(x){return numTxt(x.a);});if(\!l.length)return '';return l.map(function(x){return numTxt(x.a);}).join(' \+ ')+' ml';}  
  /\* kalibrasi baru dari shift D yang belum dikonfirmasi siapa pun (resep yang dipakai tanpa ubah tidak dihitung) \*/  
  function kalUnc(D,sh){  
    var d=dayOf(D),out=\[\];if(\!d)return out;  
    kalLineups(sh).forEach(function(L){var e=d.kb\[kbKey(sh,L.id)\];if(e&&\!e.x&\&e.m\!=='pakai'&&\!e.sk&\&kbCf(e).st==='wait')out.push(L.n);});  
    return out;  
  }  
  function posKey(D,sh){return D+(sh==='pg'?'a':'b');}  
  function kbHist(id,limit){  
    var days=Object.keys(S.days).filter(validDate).sort().reverse(),out=\[\];  
    for(var i=0;i\<days.length&\&out.length\<(limit\|\|20);i++){  
      var d=S.days\[days\[i\]\];  
      \['sr','pg'\].forEach(function(sh){var e=d.kb&\&d.kb\[kbKey(sh,id)\];if(e&&\!e.x)out.push({D:days\[i\],sh:sh,e:e});});  
    }  
    return out;  
  }  
  function kbCur(id,D,sh){var l=kbHist(id,80),p=posKey(D,sh);for(var i=0;i\<l.length;i++)if(posKey(l\[i\].D,l\[i\].sh)\<p)return l\[i\];return null;}  
  function kbLatest(id){return kbHist(id,1)\[0\]\|\|null;}  
  function frOf(e){var f=e.fr\|\|{};if(f.gs\|\|f.ds\|\|f.yl\|\|f.tm\|\|f.wt\|\|f.tp)return f;return e.p\|\|f;}  
  function numTxt(v){return String(v==null?'':v).trim();}  
  function ratioTxt(ds,yl){  
    var d=parseFloat(numTxt(ds).replace(',','.')),y=parseFloat(numTxt(yl).replace(',','.'));  
    if(\!(d\>0&\&y\>0))return '';  
    var r=Math.round(y/d\*10)/10;return '1 : '+String(r).replace('.',',');  
  }  
  function kbDiff(e,old){  
    if(\!e\|\|\!old)return \[\];  
    var a=frOf(e),b=frOf(old),out=\[\];  
    \[\['gs','Grinder'\],\['ds','Dose'\],\['yl','Yield'\],\['tm','Waktu'\],\['wt','Air'\],\['tp','Suhu'\],\['es','Es batu'\]\].forEach(function(f){  
      var x=numTxt(a\[f\[0\]\]),y=numTxt(b\[f\[0\]\]);if(x&\&y&\&x\!==y)out.push(f\[1\]+' '+y+' → '+x);  
    });  
    return out;  
  }  
  function worstSt(list){  
    var w='';list.forEach(function(s){if(s==='r')w='r';else if(s==='m'&\&w\!=='r')w='m';else if(s==='p'&&\!w)w='p';});return w;  
  }  
  function stCls(s){return s==='p'?'setuju':s==='m'?'ajukan':s==='r'?'kembali':'';}  
  function recLine(kind,f){  
    f=f\|\|{};  
    if(kind==='fil')return \['klik '+(numTxt(f.gs)\|\|'–'),(numTxt(f.ds)\|\|'–')+' g kopi',(numTxt(f.wt)\|\|'–')+' ml air',(numTxt(f.tp)?numTxt(f.tp)+'°':''),(numTxt(f.es)?numTxt(f.es)+' g es batu':'')\].filter(Boolean).join(' · ')+(numTxt(f.tm)?' · '+numTxt(f.tm):'');  
    return 'grinder '+(numTxt(f.gs)\|\|'–')+' · '+(numTxt(f.ds)\|\|'–')+' g → '+(numTxt(f.yl)\|\|'–')+' g · '+(numTxt(f.tm)\|\|'–')+' dtk'+(f.pi===1?' · pre-infusion '+(numTxt(f.pt)\|\|'?')+' dtk':'');  
  }  
  function kindOf(id){return id.indexOf('r\_')===0?'fil':'esp';}  
  function lineupName(id){  
    if(id==='r\_hot')return 'Filter Hot';if(id==='r\_ice')return 'Filter Ice';  
    var e=espOf(id);return e?e.n:id;  
  }  
  /\* line up yang dikalibrasi tiap shift \*/  
  function kalLineups(sh){  
    var out=espList(false).map(function(e){return {id:e.id,n:e.n,kind:'esp',jn:e.jn,req:e.jn==='rg'&\&sh==='pg'};});  
    out.push({id:'r\_hot',n:'Filter Hot',kind:'fil',jn:'st',req:false});  
    out.push({id:'r\_ice',n:'Filter Ice',kind:'fil',jn:'st',req:false});  
    return out;  
  }  
  /\* espresso reguler yang belum dikalibrasi pagi setelah batas jam \*/  
  function kalMissing(D){  
    var d=dayOf(D);if(\!d)return \[\];  
    var pgActive=Object.keys(d.att).some(function(k){return d.att\[k\].sh==='pg'&&\!d.att\[k\].x;});  
    if(\!pgActive)return \[\];  
    if(D===today()&\&nowBiz()\<bizMin(T('kl')))return \[\];  
    if(D\>today())return \[\];  
    return espList(false).filter(function(e){return e.jn==='rg'&&\!kbOf(D,'pg',e.id);}).map(function(e){return e.n;});  
  }

  /\* \---------- tampilan: potongan kecil \---------- \*/  
  function kpBars(list){  
    var g=h('div',{cls:'kp-pr'});  
    list.forEach(function(r){  
      g.appendChild(h('span',{text:r\[0\]}));  
      var sg=h('span',{cls:'kp-seg'});for(var i=1;i\<=5;i++)sg.appendChild(h('i',{cls:i\<=r\[1\]?'on':''}));  
      g.appendChild(sg);g.appendChild(h('b',{text:String(r\[1\])}));  
    });  
    return g;  
  }  
  function kpBig(items){  
    var g=h('div',{cls:'kp-big'});  
    items.forEach(function(x){g.appendChild(h('div',null,h('b',{text:numTxt(x\[0\])\|\|'–'}),h('span',{text:x\[1\]})));});  
    return g;  
  }  
  function profBars(b){return kpBars(\[\['Acidity',b.as\],\['Sweetness',b.sw\],\['Body',b.by\],\['Clarity',b.cl\],\['Fruity',b.fr\]\]);}  
  function hiBox(b){  
    var w=h('div',{cls:'kp-hc'});  
    w.appendChild(h('div',{cls:'kp-ice lv'+b.i},h('b',{text:'Ice · '+LVT\[b.i\]})));  
    w.appendChild(h('div',{cls:'kp-hot lv'+b.h},h('b',{text:'Hot · '+LVT\[b.h\]})));  
    return w;  
  }  
  function hiTags(b){  
    var s=h('span',{cls:'kp-tags'});  
    if(b.h\>0)s.appendChild(h('span',{cls:'kp-tag hot',text:'Hot'+(b.h===2?' ★':'')}));  
    if(b.i\>0)s.appendChild(h('span',{cls:'kp-tag ice',text:'Ice'+(b.i===2?' ★':'')}));  
    return s;  
  }  
  function quote(t){return h('p',{cls:'kp-say',text:t});}  
  function fld(label,el){return h('label',{cls:'f'},label,el);}  
  function txtIn(v,ph,max,id){var i=h('input',{type:'text',maxlength:String(max\|\|60),placeholder:ph\|\|'',autocomplete:'off',id:id\|\|null});i.value=v\|\|'';return i;}  
  function txtArea(v,ph,max,id){var t=h('textarea',{maxlength:String(max\|\|300),placeholder:ph\|\|'',id:id\|\|null});t.value=v\|\|'';return t;}  
  function selIn(opts,v,id){var s=h('select',{id:id\|\|null});opts.forEach(function(o){var op=h('option',{value:String(o\[0\]),text:o\[1\]});s.appendChild(op);});s.value=String(v);return s;}  
  function lvOpts(){return \[\[1,'1'\],\[2,'2'\],\[3,'3'\],\[4,'4'\],\[5,'5'\]\];}  
  function detail(title,sub,fn,open){  
    var d=h('details',{cls:'card'});d.open=\!\!open;  
    d.appendChild(h('summary',null,h('b',{text:title}),sub?h('span',{cls:'small muted',text:sub}):null));  
    var body=h('div',{cls:'panel',style:'gap:8px;margin-top:8px'});fn(body);d.appendChild(body);return d;  
  }  
  function tsRow(label,v){  
    var r=h('div',{cls:'kp-ts'},h('span',{text:label}));  
    \[\['k','Kurang'\],\['p','Pas'\],\['b','Berlebih'\]\].forEach(function(o){r.appendChild(h('i',{cls:v===o\[0\]?'on '+o\[0\]:'',text:o\[1\]}));});  
    return r;  
  }

  /\* \---------- tab Kopi \---------- \*/  
  function renderKopi(){  
    var box=\$('\#kopi');box.textContent='';  
    if(QAREA==='kop'&&\!qUsed){qUsed=true;kpTab='pilih';kpBean='';kpEsp='';}  
    box.appendChild(seg(\[{id:'pilih',label:'Bantu pilih'},{id:'beans',label:'Beans'},{id:'resep',label:'Resep'},{id:'kamus',label:'Kamus'}\],kpTab,function(id){kpTab=id;kpBean='';kpEsp='';kpEdit='';kpAdd='';renderKopi();window.scrollTo(0,0);}));  
    if(kpTab==='pilih')kPilih(box);else if(kpTab==='beans')kBeans(box);else if(kpTab==='resep')kResep(box);else kKamus(box);  
  }  
  function openBean(id){kpTab='beans';kpKind='filter';kpBean=id;kpEsp='';kpEdit='';kpAdd='';renderKopi();window.scrollTo(0,0);}

  /\* \---------- bantu pilih \---------- \*/  
  function kScore(b){  
    var s=0,m=kpFor.mode;  
    if(kpFor.pref\>=0){var p=KB.pref\[kpFor.pref\];if(p.a.indexOf(b.id)\>=0)s+=100;else if(p.b.indexOf(b.id)\>=0)s+=60;}  
    if(kpFor.fam&\&b.fm===kpFor.fam)s+=50;  
    if(kpFor.body){var bb=b.by\<=2?1:b.by\<=3?2:3,dd=Math.abs(bb-kpFor.body);s+=dd===0?30:dd===1?10:0;}  
    if(m==='hot'){s+=b.h\*20;if(b.h===0)s-=200;}  
    if(m==='ice'){s+=b.i\*20;if(b.i===0)s-=200;}  
    return s;  
  }  
  function kPilih(box){  
    var c=h('div',{cls:'card'});  
    c.appendChild(h('h3',{text:'Tawarkan ke customer'}));  
    c.appendChild(h('p',{cls:'small',text:'Diminum'}));  
    c.appendChild(chipsRow(\[{id:'hot',label:'Hot'},{id:'ice',label:'Ice'},{id:'',label:'Bebas'}\],kpFor.mode,function(id){kpFor.mode=id;renderKopi();}));  
    c.appendChild(h('p',{cls:'small',text:'Customer suka'}));  
    var pr=h('div',{cls:'chips'});  
    KB.pref.forEach(function(p,i){var b=h('button',{type:'button','aria-pressed':kpFor.pref===i?'true':'false','data-pref':String(i),text:p.q});b.addEventListener('click',function(){kpFor.pref=kpFor.pref===i?-1:i;if(kpFor.pref\>=0){kpFor.fam='';kpFor.body=0;}renderKopi();});pr.appendChild(b);});  
    c.appendChild(pr);  
    c.appendChild(h('p',{cls:'small muted',text:'Atau pilih sendiri keluarga rasa dan body'}));  
    var fr=h('div',{cls:'chips'});  
    Object.keys(KB.fam).forEach(function(k){var b=h('button',{type:'button','aria-pressed':kpFor.fam===k?'true':'false','data-fam':k,text:famShort(k)});b.addEventListener('click',function(){kpFor.fam=kpFor.fam===k?'':k;if(kpFor.fam)kpFor.pref=-1;renderKopi();});fr.appendChild(b);});  
    c.appendChild(fr);  
    c.appendChild(chipsRow(\[{id:1,label:'Body ringan'},{id:2,label:'Body sedang'},{id:3,label:'Body tebal'}\],kpFor.body,function(id){kpFor.body=kpFor.body===id?0:id;if(kpFor.body)kpFor.pref=-1;renderKopi();}));  
    box.appendChild(c);  
    var any=kpFor.mode\|\|kpFor.pref\>=0\|\|kpFor.fam\|\|kpFor.body;  
    if(\!any){box.appendChild(h('p',{cls:'empty',text:'Pilih Hot atau Ice dan rasa yang customer suka, nanti muncul 3 beans yang paling cocok.'}));return;}  
    var list=beanList(false).map(function(b){return {b:b,s:kScore(b)};}).filter(function(x){return x.s\>-100;}).sort(function(a,b){return b.s-a.s\|\|(a.b.n\<b.b.n?-1:1);}).slice(0,3);  
    if(\!list.length){box.appendChild(h('p',{cls:'empty',text:'Belum ada beans yang cocok dengan pilihan ini.'}));return;}  
    var ids=kpCmp.filter(function(id){return beanOf(id);});kpCmp=ids;  
    if(kpCmp.length===2)box.appendChild(kCompare(kpCmp.map(beanOf)));  
    box.appendChild(h('p',{cls:'small muted',text:'3 beans paling cocok'+(kpFor.mode?' untuk '+(kpFor.mode==='ice'?'Ice':'Hot'):'')}));  
    list.forEach(function(x,i){  
      var b=x.b,card=h('div',{cls:'card kp-res','data-bean':b.id});  
      card.appendChild(h('div',{cls:'kp-rh'},h('b',{text:b.n}),i===0?h('span',{cls:'st setuju',text:'Paling cocok'}):null));  
      card.appendChild(h('p',{cls:'small muted',text:\[b.pr,b.o\].filter(Boolean).join(' · ')}));  
      var why=\[\];  
      if(kpFor.pref\>=0){var p=KB.pref\[kpFor.pref\];if(p.a.indexOf(b.id)\>=0)why.push(p.x);else if(p.b.indexOf(b.id)\>=0)why.push('Alternatif: '+p.x);}  
      if(kpFor.mode&\&b.al)why.push((kpFor.mode==='ice'?'Ice: ':'Hot: ')+b.al);  
      if(why.length)card.appendChild(h('p',{cls:'small',text:why.join(' ')}));  
      card.appendChild(hiTags(b));card.appendChild(profBars(b));  
      if(b.cs)card.appendChild(quote(b.cs));  
      var row=h('div',{cls:'btnrow'});  
      var ob=h('button',{type:'button',cls:'btn quiet','data-open':b.id,text:'Lihat detail'});ob.addEventListener('click',function(){openBean(b.id);});  
      var on=kpCmp.indexOf(b.id)\>=0,cb=h('button',{type:'button',cls:'btn quiet','aria-pressed':on?'true':'false','data-cmp':b.id,text:on?'Batal bandingkan':'Bandingkan'});  
      cb.addEventListener('click',function(){var k=kpCmp.indexOf(b.id);if(k\>=0)kpCmp.splice(k,1);else{kpCmp.push(b.id);if(kpCmp.length\>2)kpCmp.shift();}renderKopi();});  
      row.append(ob,cb);card.appendChild(row);box.appendChild(card);  
    });  
  }  
  function kCompare(bs){  
    var c=h('div',{cls:'card',id:'kpCmp'});c.appendChild(h('h3',{text:'Bandingkan'}));  
    var g=h('div',{cls:'kp-cmp'});  
    bs.forEach(function(b){  
      var col=h('div',null,h('b',{text:b.n}),h('p',{cls:'small muted',text:b.pr}),hiTags(b),profBars(b),h('p',{cls:'small',text:b.nt}));  
      g.appendChild(col);  
    });  
    c.appendChild(g);return c;  
  }

  /\* \---------- beans \---------- \*/  
  function kBeans(box){  
    if(kpAdd){kAddForm(box);return;}  
    if(kpBean){kBeanCard(box,kpBean);return;}  
    if(kpEsp){kEspCard(box,kpEsp);return;}  
    box.appendChild(chipsRow(\[{id:'filter',label:'Filter'},{id:'espresso',label:'Espresso'}\],kpKind,function(id){kpKind=id;kpQ='';renderKopi();}));  
    var list=h('div',{cls:'panel',id:'kpList'});  
    var q=txtIn(kpQ,'Cari beans, proses, atau gunung...',40,'kpSearch');  
    q.addEventListener('input',function(){kpQ=q.value;drawList();});  
    box.appendChild(q);box.appendChild(list);  
    if(canEditKopi()){  
      var ad=h('button',{type:'button',cls:'btn quiet',id:'bKpAdd',text:kpKind==='filter'?'Tambah beans filter':'Tambah beans espresso'});  
      ad.addEventListener('click',function(){kpAdd=kpKind==='filter'?'f':'e';renderKopi();});box.appendChild(ad);  
    }  
    function match(s){return \!kpQ.trim()\|\|String(s).toLowerCase().indexOf(kpQ.trim().toLowerCase())\>=0;}  
    function drawList(){  
      list.textContent='';  
      if(kpKind==='filter'){  
        var bl=beanList(canEditKopi()).filter(function(b){return match(\[b.n,b.fn,b.o,b.pr,b.vr,b.nt\].join(' '));});  
        var gs={},order=\[\];bl.forEach(function(b){if(\!gs\[b.g\]){gs\[b.g\]=\[\];order.push(b.g);}gs\[b.g\].push(b);});  
        order.forEach(function(g){  
          list.appendChild(h('p',{cls:'kp-grp',text:grpLabel(g)}));  
          var card=h('div',{cls:'card kp-lst'});  
          gs\[g\].forEach(function(b){  
            var r=h('button',{type:'button',cls:'kp-row','data-bean':b.id});  
            r.appendChild(h('span',{cls:'kp-t'},h('b',{text:b.n}),h('small',{text:\[b.pr,b.o\].filter(Boolean).join(' · ')})));  
            var tg=hiTags(b);if(\!b.vf)tg.appendChild(h('span',{cls:'kp-tag nv',text:'belum dicek'}));if(b.off)tg.appendChild(h('span',{cls:'kp-tag nv',text:'disembunyikan'}));  
            r.appendChild(tg);r.addEventListener('click',function(){openBean(b.id);});card.appendChild(r);  
          });  
          list.appendChild(card);  
        });  
        if(\!bl.length)list.appendChild(h('p',{cls:'empty',text:'Beans nggak ditemukan.'}));  
      }else{  
        var el=espList(canEditKopi()).filter(function(e){return match(\[e.n,e.o\].join(' '));});  
        if(\!el.length)list.appendChild(h('p',{cls:'empty',text:canEditKopi()?'Belum ada beans espresso. Tambahkan lewat tombol di bawah.':'Belum ada beans espresso. Minta head menambahkannya.'}));  
        var card2=h('div',{cls:'card kp-lst'});  
        el.forEach(function(e){  
          var lt=kbLatest(e.id),r=h('button',{type:'button',cls:'kp-row','data-esp':e.id});  
          r.appendChild(h('span',{cls:'kp-t'},h('b',{text:e.n}),h('small',{text:(e.o?e.o+' · ':'')+(lt?recLine('esp',frOf(lt.e)):(e.gr?'klik acuan '+e.gr:'belum ada kalibrasi'))})));  
          var tg=h('span',{cls:'kp-tags'});tg.appendChild(h('span',{cls:'kp-tag '+(e.jn==='rg'?'hot':'ice'),text:e.jn==='rg'?'Reguler':'Seasonal'}));if(\!e.on)tg.appendChild(h('span',{cls:'kp-tag nv',text:'nonaktif'}));  
          if(lt&\&lt.e.st)tg.appendChild(h('span',{cls:'st '+stCls(lt.e.st),text:STK\[lt.e.st\]}));  
          r.appendChild(tg);r.addEventListener('click',function(){kpEsp=e.id;kpEdit='';renderKopi();window.scrollTo(0,0);});card2.appendChild(r);  
        });  
        if(el.length)list.appendChild(card2);  
      }  
    }  
    drawList();  
  }  
  function backBtn(label,fn){var b=h('button',{type:'button',cls:'btn quiet',id:'bKpBack',text:'← '+label});b.addEventListener('click',fn);return b;}

  /\* kartu satu beans filter \*/  
  function kBeanCard(box,id){  
    var b=beanOf(id);  
    if(\!b){kpBean='';renderKopi();return;}  
    box.appendChild(backBtn('Daftar beans',function(){kpBean='';kpEdit='';renderKopi();}));  
    if(kpEdit==='b'){kBeanForm(box,b);return;}  
    var top=h('div',{cls:'card kp-top'});  
    top.appendChild(h('p',{cls:'eyebrow',text:grpLabel(b.g)}));  
    top.appendChild(h('h2',{text:b.n}));  
    if(b.fn&\&b.fn\!==b.n)top.appendChild(h('p',{cls:'small muted',text:b.fn}));  
    var chips=h('div',{cls:'kp-tags'});  
    \[b.pr,b.md?b.md+' mdpl':'',b.vr,b.fm?famShort(b.fm):'',b.by?'Body '+BODYT\[b.by\].toLowerCase():''\].filter(Boolean).forEach(function(t){chips.appendChild(h('span',{cls:'kp-tag',text:t}));});  
    top.appendChild(chips);  
    if(b.o)top.appendChild(h('p',{cls:'small',text:b.o}));  
    box.appendChild(top);  
    if(\!b.vf){  
      var nv=h('div',{cls:'banner gold',id:'kpBelum'},'Isi awal dari dokumen line up, belum dicek head. Profil rasa dan Hot/Ice masih perkiraan.');  
      if(canEditKopi()){var vb=h('button',{type:'button',cls:'btn quiet',id:'bKpVf',text:'Tandai sudah dicek'});vb.addEventListener('click',function(){setKn('b\_'+b.id,beanOv(b,{vf:1}));renderKopi();});nv.appendChild(h('div',{style:'margin-top:8px'},vb));}  
      box.appendChild(nv);  
    }  
    if(b.off)box.appendChild(h('div',{cls:'banner info',text:'Beans ini disembunyikan dari daftar staf dan Bantu pilih.'}));  
    var c1=h('div',{cls:'card'});c1.appendChild(h('h3',{text:'Cocok disajikan'}));c1.appendChild(hiBox(b));  
    if(b.al)c1.appendChild(h('p',{cls:'small',text:b.al}));  
    box.appendChild(c1);  
    var c2=h('div',{cls:'card'});c2.appendChild(h('h3',{},'Profil rasa',h('span',{cls:'small muted',text:' skala 1 sampai 5'})));  
    c2.appendChild(profBars(b));  
    if(b.nt)c2.appendChild(h('p',{cls:'small',text:'Notes: '+b.nt}));  
    if(b.cs)c2.appendChild(quote(b.cs));  
    box.appendChild(c2);  
    pcCard(box,b);  
    if(b.sv\|\|b.ct){  
      var c3=h('div',{cls:'card'});  
      if(b.sv){c3.appendChild(h('h3',{text:'Penyajian'}));c3.appendChild(h('p',{cls:'note',text:b.sv}));}  
      if(b.ct){c3.appendChild(h('h3',{text:'Catatan head'}));c3.appendChild(h('p',{cls:'note',text:b.ct}));}  
      box.appendChild(c3);  
    }  
    var rh=recOf('hot'),ri=recOf('ice'),c4=h('div',{cls:'card'});  
    c4.appendChild(h('h3',{text:'Resep'}));  
    c4.appendChild(h('p',{cls:'small',text:'Pakai Resep Hot atau Resep Ice standar filter.'+(b.gr?' Klik grinder beans ini: '+b.gr+'.':' Klik grinder: standar.')}));  
    var rb=h('button',{type:'button',cls:'btn quiet',id:'bKpRes',text:'Lihat resep Hot dan Ice'});rb.addEventListener('click',function(){kpTab='resep';kpBean='';renderKopi();window.scrollTo(0,0);});  
    c4.appendChild(rb);box.appendChild(c4);  
    if(b.wy)box.appendChild(detail('Kenapa rasanya begitu','',function(d){d.appendChild(h('p',{cls:'note',text:b.wy}));}));  
    if(b.ar&\&b.ar.length)box.appendChild(detail('Dari pohon sampai cangkir',b.ar.length+' langkah',function(d){  
      var tl=h('div',{cls:'kp-tl'});  
      b.ar.forEach(function(s,i){tl.appendChild(h('div',null,h('i',{text:String(i+1)}),h('span',null,h('b',{text:s.t}),h('p',{text:s.x}),s.e?h('p',{cls:'kp-eff',text:'Efek ke rasa: '+s.e}):null)));});  
      d.appendChild(tl);  
    }));  
    if(b.ex&\&b.ex.length)box.appendChild(detail('Data dan artinya','',function(d){  
      b.ex.forEach(function(x){d.appendChild(h('p',{cls:'eyebrow',text:x.t}));var ul=h('ul',{cls:'kp-ul'});x.l.forEach(function(t){ul.appendChild(h('li',{text:t}));});d.appendChild(ul);});  
    }));  
    if((b.mj&\&b.mj.length)\|\|b.ps)box.appendChild(detail('Catatan dari sesi cupping','',function(d){  
      if(b.mj&\&b.mj.length){var ul=h('ul',{cls:'kp-ul'});b.mj.forEach(function(t){ul.appendChild(h('li',{text:t}));});d.appendChild(ul);}  
      if(b.ps)d.appendChild(h('p',{cls:'small'},h('b',{text:'Pesan utama: '}),b.ps));  
    }));  
    var terms=kamTerms(b);  
    if(terms.length){  
      var tc=h('div',{cls:'card'});tc.appendChild(h('p',{cls:'small muted',text:'Istilah di beans ini (ketuk untuk artinya)'}));  
      var tr=h('div',{cls:'chips'});terms.forEach(function(t){var tb=h('button',{type:'button',cls:'kp-term','data-term':t,text:t});tb.addEventListener('click',function(){kamQ=t;kpTab='kamus';kpBean='';renderKopi();window.scrollTo(0,0);});tr.appendChild(tb);});  
      tc.appendChild(tr);box.appendChild(tc);  
    }  
    if(canEditKopi()&&((b.ck&\&b.ck.length)\|\|b.uc))box.appendChild(detail('Belum pasti (khusus head)','',function(d){  
      if(b.uc)d.appendChild(h('p',{cls:'small',text:'Sebagian alur di dokumen ditulis berdasarkan nama dan perlu konfirmasi ke processor.'}));  
      var ul=h('ul',{cls:'kp-ul'});(b.ck\|\|\[\]).forEach(function(t){ul.appendChild(h('li',{text:t}));});d.appendChild(ul);  
    }));  
    ngCard(box,b);  
    if(canEditKopi()){  
      var eb=h('button',{type:'button',cls:'btn',id:'bKpEdit',text:'Edit beans ini'});eb.addEventListener('click',function(){kpEdit='b';renderKopi();window.scrollTo(0,0);});  
      box.appendChild(eb);  
    }  
  }  
  function beanOv(b,patch){  
    var ov=cp(knOf('b\_'+b.id)\|\|{});  
    TXTK.concat(NUMK).forEach(function(k){if(\!own(ov,k)&\&b\[k\]\!==undefined&&(KB\_IDS\[b.id\]?false:true))ov\[k\]=b\[k\];});  
    if(b.custom&&\!ov.n)ov.n=b.n;  
    for(var f in patch)if(own(patch,f))ov\[f\]=patch\[f\];  
    if(ov.vf===undefined)ov.vf=b.vf;  
    return ov;  
  }  
  var KT=\[\['Acidity','as'\],\['Sweetness','sw'\],\['Body','by'\],\['Clarity','cl'\],\['Fruity','fr'\]\];  
  function kamTerms(b){  
    var txt=\[b.pr,b.vr,b.fn,b.n\].join(' ').toLowerCase(),out=\[\];  
    \[KB.kam.proses,KB.kam.eksp,KB.kam.varietas\].forEach(function(tb){  
      tb.forEach(function(r){  
        var n=r\[0\].replace(/\\s\*\\(.\*\$/,''),key=n.toLowerCase();  
        var hit=txt.indexOf(key)\>=0\|\|(key==='washed'&&/\\bwash\\b/.test(txt));  
        if(hit&\&out.indexOf(n)\<0)out.push(n);  
      });  
    });  
    return out.slice(0,8);  
  }  
  function kBeanForm(box,b){  
    var c=h('div',{cls:'card'});c.appendChild(h('h3',{text:'Edit '+b.n}));  
    var f={};  
    if(b.custom){f.n=txtIn(b.n,'Nama beans',60,'kfN');c.appendChild(fld('Nama',f.n));f.g=txtIn(b.g,'Kelompok (mis. Seasonal)',60,'kfG');c.appendChild(fld('Kelompok',f.g));f.o=txtIn(b.o,'Origin',60,'kfO');c.appendChild(fld('Origin',f.o));f.pr=txtIn(b.pr,'Proses',60,'kfPr');c.appendChild(fld('Proses',f.pr));f.vr=txtIn(b.vr,'Varietas',60,'kfVr');c.appendChild(fld('Varietas',f.vr));f.md=txtIn(b.md,'mis. 1.200–1.400',20,'kfMd');c.appendChild(fld('Ketinggian (mdpl)',f.md));  
      f.fm=selIn(Object.keys(KB.fam).map(function(k){return \[k,famShort(k)\];}),b.fm,'kfFm');c.appendChild(fld('Keluarga rasa',f.fm));}  
    var row=h('div',{cls:'row2'});  
    KT.forEach(function(k){f\[k\[1\]\]=selIn(lvOpts(),b\[k\[1\]\]\|\|3,'kf-'+k\[1\]);row.appendChild(fld(k\[0\]+' (1-5)',f\[k\[1\]\]));});  
    c.appendChild(row);  
    f.h=selIn(\[\[0,'Kurang cocok'\],\[1,'Cocok'\],\[2,'Sangat cocok'\]\],b.h,'kf-h');f.i=selIn(\[\[0,'Kurang cocok'\],\[1,'Cocok'\],\[2,'Sangat cocok'\]\],b.i,'kf-i');  
    c.appendChild(h('div',{cls:'row2'},fld('Hot',f.h),fld('Ice',f.i)));  
    f.al=txtIn(b.al,'Kenapa cocok Hot atau Ice',200,'kf-al');c.appendChild(fld('Alasan Hot/Ice',f.al));  
    f.nt=txtArea(b.nt,'Notes rasa',300,'kf-nt');c.appendChild(fld('Notes rasa',f.nt));  
    f.cs=txtArea(b.cs,'Kalimat untuk customer',200,'kf-cs');c.appendChild(fld('Kalimat untuk customer',f.cs));  
    f.sv=txtArea(b.sv,'Rekomendasi penyajian (hitam, susu, es...)',300,'kf-sv');c.appendChild(fld('Penyajian',f.sv));  
    f.gr=txtIn(b.gr,'Kosong \= klik standar',12,'kf-gr');c.appendChild(fld('Klik grinder beans ini (opsional)',f.gr));  
    f.ct=txtArea(b.ct,'Catatan head',600,'kf-ct');c.appendChild(fld('Catatan head',f.ct));  
    var pcGet=pcForm(c,b);  
    var vf=h('input',{type:'checkbox',id:'kf-vf'});vf.checked=\!\!b.vf;c.appendChild(h('label',{cls:'chk'},vf,h('span',{text:'Sudah dicek head'})));  
    var off=h('input',{type:'checkbox',id:'kf-off'});off.checked=\!\!b.off;c.appendChild(h('label',{cls:'chk'},off,h('span',{text:'Sembunyikan dari staf dan Bantu pilih'})));  
    var msg=h('span',{cls:'saved'});  
    var sv=h('button',{type:'button',cls:'btn',id:'bKpSave',text:'Simpan'}),no=h('button',{type:'button',cls:'btn quiet',text:'Batal'});  
    sv.addEventListener('click',function(){  
      var p={vf:vf.checked?1:0,off:off.checked?1:0};  
      \['al','nt','cs','sv','gr','ct'\].forEach(function(k){p\[k\]=f\[k\].value.trim();});  
      \['as','sw','by','cl','fr','h','i'\].forEach(function(k){p\[k\]=+f\[k\].value;});  
      var pg=pcGet();p.pc=pg.pc;p.rd=pg.rd;  
      if(b.custom){if(\!f.n.value.trim()){msg.textContent='Nama beans harus diisi.';return;}\['n','g','o','pr','vr','md'\].forEach(function(k){p\[k\]=f\[k\].value.trim();});p.fm=f.fm.value;}  
      var full=beanOv(b,p);setKn('b\_'+b.id,full);kpEdit='';renderKopi();  
    });  
    no.addEventListener('click',function(){kpEdit='';renderKopi();});  
    c.appendChild(h('div',{cls:'btnrow'},sv,no,msg));box.appendChild(c);  
  }  
  /\* tambah beans filter atau espresso \*/  
  function kAddForm(box){  
    box.appendChild(backBtn('Daftar beans',function(){kpAdd='';renderKopi();}));  
    var c=h('div',{cls:'card'}),f={};  
    if(kpAdd==='f'){  
      c.appendChild(h('h3',{text:'Tambah beans filter'}));  
      f.n=txtIn('','Nama beans',60,'kaN');f.g=txtIn('Seasonal','Kelompok',60,'kaG');f.o=txtIn('','Origin',60,'kaO');f.pr=txtIn('','Proses',60,'kaPr');f.vr=txtIn('','Varietas',60,'kaVr');  
      c.append(fld('Nama',f.n),fld('Kelompok',f.g),fld('Origin',f.o),fld('Proses',f.pr),fld('Varietas',f.vr));  
      var msg=h('span',{cls:'saved'}),sv=h('button',{type:'button',cls:'btn',id:'bKaSave',text:'Tambah'});  
      sv.addEventListener('click',function(){  
        var n=f.n.value.trim();if(\!n){msg.textContent='Nama beans harus diisi.';return;}  
        var id='c'+now().toString(36);  
        var r=setKn('b\_'+id,{n:n,g:f.g.value.trim()\|\|'Seasonal',o:f.o.value.trim(),pr:f.pr.value.trim(),vr:f.vr.value.trim(),as:3,sw:3,by:3,cl:3,fr:3,h:1,i:1,fm:'bj',vf:0,off:0,nt:'',cs:'',al:'',sv:'',gr:'',ct:''});  
        if(\!r){msg.textContent='Nggak bisa disimpan.';return;}  
        kpAdd='';kpBean=id;kpEdit='b';renderKopi();  
      });  
      c.appendChild(h('div',{cls:'btnrow'},sv,msg));  
    }else{  
      c.appendChild(h('h3',{text:'Tambah beans espresso'}));  
      f.n=txtIn('','Nama beans',40,'keN');f.o=txtIn('','Origin dan proses',80,'keO');  
      f.jn=selIn(\[\['rg','Reguler (kalibrasi tiap hari)'\],\['ss','Seasonal (single dose, kalibrasi kalau perlu)'\]\],'rg','keJn');  
      f.gr=txtIn('','Klik grinder acuan',12,'keGr');  
      c.append(fld('Nama',f.n),fld('Origin dan proses',f.o),fld('Jenis',f.jn),fld('Klik grinder acuan',f.gr));  
      var msg2=h('span',{cls:'saved'}),sv2=h('button',{type:'button',cls:'btn',id:'bKaSave',text:'Tambah'});  
      sv2.addEventListener('click',function(){  
        var n=f.n.value.trim();if(\!n){msg2.textContent='Nama beans harus diisi.';return;}  
        var id='e\_'+slug(n).replace(/-/g,'')+now().toString(36).slice(-3);  
        var r=setKn(id,{n:n,o:f.o.value.trim(),jn:f.jn.value,on:1,gr:f.gr.value.trim(),nt:'',cs:'',sv:'',cb:'',od:espList(true).length+1});  
        if(\!r){msg2.textContent='Nggak bisa disimpan.';return;}  
        kpAdd='';kpKind='espresso';kpEsp=id;renderKopi();  
      });  
      c.appendChild(h('div',{cls:'btnrow'},sv2,msg2));  
    }  
    box.appendChild(c);  
  }  
  /\* logbook satu beans espresso \*/  
  function kEspCard(box,id){  
    var e=espOf(id);  
    if(\!e){kpEsp='';renderKopi();return;}  
    box.appendChild(backBtn('Daftar beans',function(){kpEsp='';kpEdit='';renderKopi();}));  
    if(kpEdit==='e'){kEspForm(box,e);return;}  
    var top=h('div',{cls:'card kp-top'});  
    top.appendChild(h('p',{cls:'eyebrow',text:'Logbook espresso'}));top.appendChild(h('h2',{text:e.n}));  
    var tg=h('div',{cls:'kp-tags'});tg.appendChild(h('span',{cls:'kp-tag',text:e.jn==='rg'?'Reguler · kalibrasi harian':'Seasonal · kalibrasi kalau perlu'}));if(e.o)tg.appendChild(h('span',{cls:'kp-tag',text:e.o}));if(\!e.on)tg.appendChild(h('span',{cls:'kp-tag nv',text:'nonaktif'}));  
    top.appendChild(tg);box.appendChild(top);  
    var lt=kbLatest(id),c=h('div',{cls:'card'});  
    c.appendChild(h('h3',null,'Resep saat ini',lt&\&lt.e.st?h('span',{cls:'st '+stCls(lt.e.st),text:STK\[lt.e.st\]}):null));  
    if(lt){  
      var f=frOf(lt.e);  
      c.appendChild(kpBig(\[\[f.gs,'Grinder'\],\[f.ds?f.ds+' g':'','Dose'\],\[f.yl?f.yl+' g':'','Yield'\],\[f.tm?f.tm+' s':'','Waktu'\]\]));  
      var rt=ratioTxt(f.ds,f.yl);c.appendChild(h('p',{cls:'small muted',text:\[rt?'Ratio '+rt:'',f.pi===1?'Pre-infusion '+(f.pt\|\|'?')+' dtk':(f.pi===0?'Tanpa pre-infusion':''),f.fp?'Profil: '+f.fp:''\].filter(Boolean).join(' · ')}));  
      c.appendChild(h('p',{cls:'small muted',text:SH\[lt.sh\].label+' · '+fmtShort(lt.D)+' · '+(lt.e.b\|\|'')+(lt.e.ak?' · didampingi '+nameOf(lt.e.ak):'')+(lt.e.a?' · '+lt.e.a:'')+(lt.e.rd?' · roast '+fmtShort(lt.e.rd)+' (hari ke-'+diffDays(lt.e.rd,lt.D)+')':'')}));  
      if(lt.e.nt)c.appendChild(h('p',{cls:'note',text:lt.e.nt}));  
      var tsk=TSE.filter(function(k){return lt.e.ts&\&lt.e.ts\[k\];});  
      if(tsk.length){var tw=h('div',{cls:'kp-tsw'});tsk.forEach(function(k){tw.appendChild(tsRow(TSN\[k\],lt.e.ts\[k\]));});c.appendChild(tw);}  
    }else c.appendChild(h('p',{cls:'small muted',text:e.gr?'Belum ada kalibrasi. Klik grinder acuan: '+e.gr+'.':'Belum ada kalibrasi.'}));  
    box.appendChild(c);  
    if(e.gr\|\|e.nt\|\|e.cs\|\|e.sv\|\|e.cb){  
      var ci=h('div',{cls:'card'});  
      if(e.gr)ci.appendChild(h('p',{cls:'small'},h('b',{text:'Klik grinder acuan: '}),e.gr));  
      if(e.nt)ci.appendChild(h('p',{cls:'small'},h('b',{text:'Notes: '}),e.nt));  
      if(e.cs)ci.appendChild(quote(e.cs));  
      if(e.sv){ci.appendChild(h('p',{cls:'eyebrow',text:'Penyajian'}));ci.appendChild(h('p',{cls:'note',text:e.sv}));}  
      if(e.cb){ci.appendChild(h('p',{cls:'eyebrow',text:'Cara baca rasa menyimpang'}));ci.appendChild(h('p',{cls:'note',text:e.cb}));}  
      box.appendChild(ci);  
    }  
    kHist(box,id);  
    if(canEditKopi()){var eb=h('button',{type:'button',cls:'btn',id:'bKpEdit',text:'Edit beans ini'});eb.addEventListener('click',function(){kpEdit='e';renderKopi();window.scrollTo(0,0);});box.appendChild(eb);}  
  }  
  function kHist(box,id){  
    var hs=kbHist(id,15);  
    var c=h('div',{cls:'card'});c.appendChild(h('h3',{text:'Riwayat'}));  
    if(\!hs.length){c.appendChild(h('p',{cls:'small muted',text:'Belum ada catatan.'}));box.appendChild(c);return;}  
    var tl=h('div',{cls:'kp-tl kp-hist'});  
    hs.forEach(function(x,i){  
      var old=hs\[i+1\]?hs\[i+1\].e:null,df=kbDiff(x.e,old);  
      var sub=h('p',null);  
      df.forEach(function(t){sub.appendChild(h('span',{cls:'kp-dif',text:t}));});  
      sub.appendChild(document.createTextNode((x.e.m==='pakai'?'Dipakai tanpa ubah':recLine(kindOf(id),frOf(x.e)))+(x.e.st?' · '+STK\[x.e.st\]:'')));  
      tl.appendChild(h('div',{cls:x.e.st\|\|''},h('i',{cls:'d'+(x.e.st\|\|'x')}),h('span',null,h('b',{text:SH\[x.sh\].label+' · '+fmtShort(x.D)+' · '+(x.e.b\|\|'-')}),sub,x.e.nt?h('p',{cls:'small muted',text:x.e.nt}):null)));  
    });  
    c.appendChild(tl);box.appendChild(c);  
  }  
  function kEspForm(box,e){  
    var c=h('div',{cls:'card'}),f={};c.appendChild(h('h3',{text:'Edit '+e.n}));  
    f.n=txtIn(e.n,'Nama beans',40,'keN');f.o=txtIn(e.o,'Origin dan proses',80,'keO');  
    f.jn=selIn(\[\['rg','Reguler (kalibrasi tiap hari)'\],\['ss','Seasonal (single dose)'\]\],e.jn,'keJn');  
    f.gr=txtIn(e.gr,'Klik grinder acuan',12,'keGr');f.nt=txtArea(e.nt,'Notes rasa',300,'keNt');f.cs=txtArea(e.cs,'Kalimat untuk customer',200,'keCs');  
    f.sv=txtArea(e.sv,'Rekomendasi penyajian (hitam, americano, susu...)',300,'keSv');f.cb=txtArea(e.cb,'Kalau asam, kalau pahit... untuk beans ini',600,'keCb');  
    c.append(fld('Nama',f.n),fld('Origin dan proses',f.o),fld('Jenis',f.jn),fld('Klik grinder acuan',f.gr),fld('Notes rasa',f.nt),fld('Kalimat untuk customer',f.cs),fld('Penyajian',f.sv),fld('Cara baca rasa menyimpang',f.cb));  
    var bopt=\[\['','(tidak ditautkan)'\]\].concat(beanList(true).map(function(x){return \[x.id,x.n\];}));  
    f.bn=selIn(bopt,e.bn\|\|'','keBn');var rdI=h('input',{type:'date',id:'keRd'});rdI.value=e.rd\|\|'';  
    c.appendChild(fld('Tautkan ke beans di Knowledge (supaya proses beans muncul di kalibrasi)',f.bn));c.appendChild(fld('Tanggal sangrai lot sekarang (opsional)',rdI));  
    var on=h('input',{type:'checkbox',id:'keOn'});on.checked=\!\!e.on;c.appendChild(h('label',{cls:'chk'},on,h('span',{text:'Aktif (muncul di kalibrasi)'})));  
    var msg=h('span',{cls:'saved'}),sv=h('button',{type:'button',cls:'btn',id:'bKpSave',text:'Simpan'}),no=h('button',{type:'button',cls:'btn quiet',text:'Batal'});  
    sv.addEventListener('click',function(){  
      if(\!f.n.value.trim()){msg.textContent='Nama beans harus diisi.';return;}  
      setKn(e.id,{n:f.n.value.trim(),o:f.o.value.trim(),jn:f.jn.value,gr:f.gr.value.trim(),nt:f.nt.value.trim(),cs:f.cs.value.trim(),sv:f.sv.value.trim(),cb:f.cb.value.trim(),bn:f.bn.value,rd:rdI.value\|\|'',on:on.checked?1:0});  
      kpEdit='';renderKopi();  
    });  
    no.addEventListener('click',function(){kpEdit='';renderKopi();});  
    c.appendChild(h('div',{cls:'btnrow'},sv,no,msg));box.appendChild(c);  
  }

  /\* \---------- resep filter hot dan ice \---------- \*/  
  function kResep(box){  
    box.appendChild(chipsRow(\[{id:'hot',label:'Hot'},{id:'ice',label:'Ice'}\],kpRes,function(id){kpRes=id;kpEdit='';renderKopi();}));  
    var r=recOf(kpRes);  
    box.appendChild(h('p',{cls:'small muted',text:'Satu resep untuk semua beans filter (Hario Switch). Klik grinder per beans kalau beda, ada di kartu beans.'}));  
    if(kpEdit==='r'&\&canEditKopi()){kResForm(box,r);return;}  
    var c=h('div',{cls:'card'});  
    c.appendChild(h('h3',{text:'Resep '+(kpRes==='hot'?'Hot':'Ice')}));  
    if(r.empty)c.appendChild(h('p',{cls:'small muted',text:canEditKopi()?'Resep ini belum diisi. Tekan Edit resep untuk mengisinya.':'Resep ini belum diisi. Minta head mengisinya.'}));  
    var items=\[\[r.gr,'Klik'\],\[r.k?r.k+' g':'','Kopi'\],\[r.a?r.a+' ml':'','Air'\],\[r.t?r.t+'°':'','Suhu'\]\];  
    if(kpRes==='ice')items.push(\[r.es?r.es+' g':'','Es'\]);  
    items.push(\[r.tt,'Waktu total'\]);  
    c.appendChild(kpBig(items));  
    var rt=ratioTxt(r.k,r.a);if(rt)c.appendChild(h('p',{cls:'small muted',text:'Ratio '+rt}));  
    if(r.nt)c.appendChild(h('p',{cls:'note',text:r.nt}));  
    box.appendChild(c);  
    var c2=h('div',{cls:'card'});c2.appendChild(h('h3',{text:'Struktur tuangan'}));  
    var tot=0;r.pr.forEach(function(x){tot+=parseFloat(x.a)\|\|0;});  
    if(tot\>0){var bar=h('div',{cls:'kp-pour'});r.pr.forEach(function(x,i){var w=parseFloat(x.a)\|\|0;if(w\>0)bar.appendChild(h('span',{style:'flex:'+w+';background:var(--kp-p'+Math.min(i,4)+')',text:x.t}));});c2.appendChild(bar);}  
    var tb=h('table',{cls:'kp-tb'});tb.appendChild(h('tr',null,h('th',{text:'Tahap'}),h('th',{text:'Air'}),h('th',{text:'Waktu'}),h('th',{text:'Valve'}),h('th',{text:'Agitasi'})));  
    r.pr.forEach(function(x){tb.appendChild(h('tr',null,h('td',{text:x.t}),h('td',{text:x.a?x.a+' ml':'–'}),h('td',{text:x.w\|\|'–'}),h('td',null,x.v?h('span',{cls:'kp-vl '+x.v,text:x.v==='O'?'OPEN':'CLOSED'}):document.createTextNode('–')),h('td',{text:x.g\|\|'–'})));});  
    c2.appendChild(tb);box.appendChild(c2);  
    var lt=kbLatest('r\_'+kpRes);  
    var c3=h('div',{cls:'card'});c3.appendChild(h('h3',null,'Penyesuaian terakhir',lt&\&lt.e.st?h('span',{cls:'st '+stCls(lt.e.st),text:STK\[lt.e.st\]}):null));  
    if(lt)c3.appendChild(h('p',{cls:'small',text:SH\[lt.sh\].label+' · '+fmtShort(lt.D)+' · '+(lt.e.b\|\|'-')+' · '+(lt.e.m==='pakai'?'Pakai standar, tanpa perubahan':recLine('fil',frOf(lt.e)))}));  
    else c3.appendChild(h('p',{cls:'small muted',text:'Belum ada catatan. Resep standar yang berlaku.'}));  
    if(me&&\!me.ad){var kb=h('button',{type:'button',cls:'btn quiet',id:'bKpCal',text:'Catat penyesuaian'});kb.addEventListener('click',function(){calOpen='r\_'+kpRes;showTab('kerja');window.scrollTo(0,0);});c3.appendChild(kb);}  
    box.appendChild(c3);  
    kHist(box,'r\_'+kpRes);  
    if(canEditKopi()){var eb=h('button',{type:'button',cls:'btn',id:'bKpEdit',text:'Edit resep'});eb.addEventListener('click',function(){kpEdit='r';renderKopi();});box.appendChild(eb);}  
  }  
  function kResForm(box,r){  
    var c=h('div',{cls:'card'}),f={};c.appendChild(h('h3',{text:'Edit resep '+(kpRes==='hot'?'Hot':'Ice')}));  
    f.gr=txtIn(r.gr,'Klik grinder',12,'krGr');f.k=txtIn(r.k,'g',10,'krK');f.a=txtIn(r.a,'ml',10,'krA');f.t=txtIn(r.t,'°C',8,'krT');f.es=txtIn(r.es,'g (untuk Ice)',10,'krEs');f.tt=txtIn(r.tt,'mis. 3:05',10,'krTt');  
    c.appendChild(h('div',{cls:'row2'},fld('Klik grinder',f.gr),fld('Kopi (g)',f.k)));c.appendChild(h('div',{cls:'row2'},fld('Air (ml)',f.a),fld('Suhu (°C)',f.t)));  
    c.appendChild(h('div',{cls:'row2'},fld('Es (g)',f.es),fld('Waktu total',f.tt)));  
    c.appendChild(h('p',{cls:'small',text:'Struktur tuangan'}));  
    var rows=r.pr.map(function(x){return cp(x);}),holder=h('div',{cls:'panel',style:'gap:10px'});  
    function drawRows(){  
      holder.textContent='';  
      rows.forEach(function(x,i){  
        var t=txtIn(x.t,'Tahap',24,'krT'+i),a=txtIn(x.a,'ml',8,'krPa'+i),w=txtIn(x.w,'0:00',8,'krPw'+i),g=txtIn(x.g,'Agitasi',30,'krPg'+i);  
        var v=selIn(\[\['','Valve'\],\['O','OPEN'\],\['C','CLOSED'\]\],x.v,'krPv'+i);  
        t.addEventListener('input',function(){x.t=t.value;});a.addEventListener('input',function(){x.a=a.value;});w.addEventListener('input',function(){x.w=w.value;});g.addEventListener('input',function(){x.g=g.value;});v.addEventListener('change',function(){x.v=v.value;});  
        var rm=h('button',{type:'button',cls:'mini','aria-label':'Hapus '+x.t,text:'×'});rm.addEventListener('click',function(){rows.splice(i,1);drawRows();});  
        holder.appendChild(h('div',{cls:'kp-prow'},t,h('div',{cls:'row2'},a,w),h('div',{cls:'row2'},v,g),rm));  
      });  
    }  
    drawRows();c.appendChild(holder);  
    var ad=h('button',{type:'button',cls:'btn quiet',id:'bKrAdd',text:'Tambah tahap'});ad.addEventListener('click',function(){if(rows.length\<10){rows.push({t:'Pour '+rows.length,a:'',w:'',v:'',g:''});drawRows();}});c.appendChild(ad);  
    f.nt=txtArea(r.nt,'Catatan resep',400,'krNt');c.appendChild(fld('Catatan',f.nt));  
    var msg=h('span',{cls:'saved'}),sv=h('button',{type:'button',cls:'btn',id:'bKpSave',text:'Simpan resep'}),no=h('button',{type:'button',cls:'btn quiet',text:'Batal'});  
    sv.addEventListener('click',function(){  
      setKn('r\_'+kpRes,{k:f.k.value.trim(),a:f.a.value.trim(),t:f.t.value.trim(),es:f.es.value.trim(),gr:f.gr.value.trim(),tt:f.tt.value.trim(),nt:f.nt.value.trim(),pr:rows,b:me.n});  
      kpEdit='';renderKopi();  
    });  
    no.addEventListener('click',function(){kpEdit='';renderKopi();});  
    c.appendChild(h('div',{cls:'btnrow'},sv,no,msg));box.appendChild(c);  
  }

  /\* \---------- kamus \---------- \*/  
  function kKamus(box){  
    var q=txtIn(kamQ,'Cari istilah, proses, atau varietas...',40,'kamSearch'),holder=h('div',{cls:'panel'});  
    q.addEventListener('input',function(){kamQ=q.value;draw();});  
    box.appendChild(q);box.appendChild(holder);  
    var K=KB.kam;  
    function sec(title,rows,fmt,note,openAll){  
      var qq=kamQ.trim().toLowerCase();  
      var list=rows.filter(function(r){return \!qq\|\|r.join(' ').toLowerCase().indexOf(qq)\>=0;});  
      var noteHit=note&\&qq&\&note.toLowerCase().indexOf(qq)\>=0;  
      if(qq&&\!list.length&&\!noteHit)return null;  
      return detail(title,list.length+' entri',function(d){  
        list.forEach(function(r){d.appendChild(fmt(r));});  
        if(note)d.appendChild(h('p',{cls:'small muted',text:note}));  
      },\!\!qq\|\|openAll);  
    }  
    function item(t,lines){var dv=h('div',{cls:'kp-kam'},h('b',{text:t}));lines.forEach(function(l){if(l\[1\])dv.appendChild(h('p',{cls:'small'},l\[0\]?h('span',{cls:'muted',text:l\[0\]+': '}):null,l\[1\]));});return dv;}  
    function draw(){  
      holder.textContent='';  
      var qq=kamQ.trim().toLowerCase(),any=false;  
      function add(x){if(x){holder.appendChild(x);any=true;}}  
      if(\!qq\|\|K.fondasi.toLowerCase().indexOf(qq)\>=0){add(detail('Cara membaca line up','tanah, tanaman, tangan',function(d){d.appendChild(h('p',{cls:'note',text:K.fondasi}));},\!\!qq));}  
      add(sec('Cara membaca label',K.label,function(r){return item(r\[0\],\[\['Artinya',r\[1\]\],\['Pengaruh ke rasa',r\[2\]\]\]);}));  
      add(sec('Proses',K.proses,function(r){return item(r\[0\],\[\['Yang dilakukan',r\[1\]\],\['Saat dijemur',r\[2\]\],\['Karakter',r\[3\]\],\['Di line up',r\[4\]\]\]);},K.honey));  
      add(sec('Lapisan eksperimen',K.eksp,function(r){return item(r\[0\],\[\['Cara kerja',r\[1\]\],\['Efek ke rasa',r\[2\]\]\]);},K.mosto));  
      add(sec('Varietas',K.varietas,function(r){return item(r\[0\],\[\['Asal-usul',r\[1\]\],\['Tanaman',r\[2\]\],\['Kecenderungan rasa',r\[3\]\]\]);}));  
      add(sec('Origin',K.origin,function(r){return item(r\[0\],\[\['Wilayah',r\[1\]\],\['Konteks',r\[2\]\],\['Beans',r\[3\]\]\]);},K.tinggi));  
      add(sec('Arti nama',K.nama,function(r){return item(r\[0\],\[\['Asal kata',r\[1\]\],\['Arti',r\[2\]\],\['Status',r\[3\]\]\]);}));  
      add(sec('Istilah rasa',K.istilah,function(r){return item(r\[0\],\[\['Artinya',r\[1\]\],\['Cara menjelaskan',r\[2\]\]\]);}));  
      var fq=KB.faq.map(function(x){return \[x.q,x.a\];});  
      add(sec('Pertanyaan customer',fq,function(r){return item(r\[0\],\[\['',r\[1\]\]\]);}));  
      if(\!any)holder.appendChild(h('p',{cls:'empty',text:'Nggak ada yang cocok dengan pencarian ini.'}));  
    }  
    draw();  
  }

  /\* \================= KARTU PROSES BEANS, TANGGAL SANGRAI, NGULIK \================= \*/  
  /\* kartu proses diisi dari info supplier. "?" \= belum diketahui (jujur), kosong \= belum diisi. Bukan hasil uji lab. \*/  
  var PCL={  
    bp:\['Proses dasar',\[\['nat','Natural'\],\['wash','Washed'\],\['honey','Honey'\],\['wh','Wet-hulled'\]\]\],  
    fs:\['Gaya fermentasi',\[\['wild','Wild (tanpa kultur)'\],\['ino','Inoculated (kultur ditambahkan)'\],\['co','Co-fermented (buah ditambahkan)'\],\['sup','Supplemented (gula ditambahkan)'\],\['inf','Infused (perisa saat fermentasi)'\],\['fla','Flavored (perisa di akhir)'\]\]\],  
    og:\['Oksigen',\[\['aer','Aerobic (terbuka)'\],\['semi','Semi-anaerobic'\],\['ana','Anaerobic (tertutup)'\],\['siaf','SIAF'\],\['co2','CO₂ diinjeksi'\]\]\],  
    wm:\['Air dan medium',\[\['dry','Tanpa air'\],\['water','Air ditambahkan'\],\['sub','Terendam'\]\]\]  
  };  
  var PCKS=\['bp','fs','og','wm'\];  
  function pcLabel(k,v){  
    if(v==='?')return 'Belum diketahui';  
    var o=PCL\[k\]\[1\];for(var i=0;i\<o.length;i++)if(o\[i\]\[0\]===v)return o\[i\]\[1\];return '';  
  }  
  function pcAny(pc){return \!\!pc&&(PCKS.some(function(k){return \!\!pc\[k\];})\|\|\!\!pc.tv\|\|\!\!pc.dr);}  
  /\* ringkas untuk chip: hanya nilai yang diketahui, tanpa penjelasan dalam kurung \*/  
  function pcShort(pc){  
    if(\!pc)return '';  
    return PCKS.map(function(k){return (pc\[k\]&\&pc\[k\]\!=='?')?pcLabel(k,pc\[k\]).replace(/\\s\*\\(.\*\$/,''):'';}).filter(Boolean).join(' · ');  
  }  
  function daysSince(d){if(\!validDate(d))return null;return Math.round((parse(today())-parse(d))/864e5);}  
  function rdText(d){  
    var n=daysSince(d);if(n===null)return '';  
    return 'Sangrai '+d.slice(8)+'/'+d.slice(5,7)+(n\>=0?' · '+n+' hari lalu':'');  
  }  
  function dShort(d){return validDate(d)?d.slice(8)+'/'+d.slice(5,7):'';}

  /\* konteks beans di kartu kalibrasi: proses (kalau sudah ditautkan dan diisi) dan hari sejak sangrai \*/  
  function kalCtx(eid){  
    var e=S.kn\[eid\];if(\!e)return '';  
    var b=e.bn?beanOf(e.bn):null,p=\[\];  
    if(b&\&b.pc){var s=pcShort(b.pc);if(s)p.push(s);}  
    if(e.rd){var t=rdText(e.rd);if(t)p.push(t);}  
    return p.join(' · ');  
  }  
  function pcCard(box,b){  
    var pc=b.pc,c=h('div',{cls:'card',id:'kpProses'});  
    c.appendChild(h('h3',{text:'Kartu proses'}));  
    if(\!pcAny(pc)){  
      c.appendChild(h('p',{cls:'small muted',text:canEditKopi()?'Belum diisi. Isi dari info supplier lewat Edit beans ini. Kalau supplier belum menjawab, pilih "Belum diketahui", jangan ditebak.':'Belum diisi head.'}));  
    }else{  
      var ul=h('ul',{cls:'kp-ul'});  
      PCKS.forEach(function(k){  
        var v=pc\[k\];  
        ul.appendChild(h('li',null,h('b',{text:PCL\[k\]\[0\]+': '}),v?h('span',{cls:v==='?'?'muted':'',text:pcLabel(k,v)}):h('span',{cls:'muted',text:'belum diisi'})));  
      });  
      if(pc.tv)ul.appendChild(h('li',null,h('b',{text:'Waktu dan suhu: '}),pc.tv));  
      if(pc.dr)ul.appendChild(h('li',null,h('b',{text:'Pengeringan: '}),pc.dr));  
      c.appendChild(ul);  
      c.appendChild(h('p',{cls:'small muted',text:'Berdasarkan info '+(pc.si\|\|'produsen')+(pc.sd?' ('+dShort(pc.sd)+')':'')+', bukan hasil uji kami. Label saja belum menjelaskan semuanya.'}));  
    }  
    if(b.rd)c.appendChild(h('p',{cls:'small',id:'kpRd',text:rdText(b.rd)}));  
    box.appendChild(c);  
  }  
  /\* bagian form di Edit beans: mengembalikan fungsi yang membaca isinya \*/  
  function pcForm(c,b){  
    var pc=b.pc\|\|{},f={};  
    c.appendChild(h('h3',{text:'Kartu proses (dari info supplier)'}));  
    PCKS.forEach(function(k){  
      var opts=\[\['','(belum diisi)'\],\['?','Belum diketahui'\]\].concat(PCL\[k\]\[1\]);  
      f\[k\]=selIn(opts,pc\[k\]\|\|'','kfPc-'+k);c.appendChild(fld(PCL\[k\]\[0\],f\[k\]));  
    });  
    f.tv=txtIn(pc.tv,'mis. 72 jam, 20 °C (kosong \= belum diketahui)',60,'kfPc-tv');c.appendChild(fld('Waktu dan suhu fermentasi',f.tv));  
    f.dr=txtIn(pc.dr,'mis. raised bed 3 minggu',60,'kfPc-dr');c.appendChild(fld('Pengeringan',f.dr));  
    f.si=txtIn(pc.si,'mis. supplier, label kemasan',60,'kfPc-si');c.appendChild(fld('Sumber info',f.si));  
    var rd=h('input',{type:'date',id:'kf-rd'});rd.value=b.rd\|\|'';  
    c.appendChild(fld('Tanggal sangrai lot sekarang (opsional)',rd));  
    return function(){  
      var o={};PCKS.forEach(function(k){o\[k\]=f\[k\].value;});o.tv=f.tv.value.trim();o.dr=f.dr.value.trim();o.si=f.si.value.trim();  
      var any=PCKS.some(function(k){return \!\!o\[k\];})\|\|o.tv\|\|o.dr;  
      var prev=b.pc\|\|{},same=PCKS.concat(\['tv','dr','si'\]).every(function(k){return (prev\[k\]\|\|'')===o\[k\];});  
      o.sd=any?(same&\&prev.sd?prev.sd:today()):'';  
      return {pc:o,rd:rd.value\|\|''};  
    };  
  }

  /\* \---------- Ngulik: catatan semua staf per beans \---------- \*/  
  var NGK=\[\['cp','Cicip'\],\['id','Ide'\],\['tm','Pertanyaan tamu'\],\['ln','Lain'\]\];  
  function ngLabel(k){for(var i=0;i\<NGK.length;i++)if(NGK\[i\]\[0\]===k)return NGK\[i\]\[1\];return '';}  
  function ngList(beanId){  
    return Object.keys(S.kn).filter(function(k){var n=S.kn\[k\];return k.indexOf('y\_')===0&\&n.bn===beanId&&\!n.x&\&n.t;})  
      .map(function(k){var n=cp(S.kn\[k\]);n.id=k;return n;})  
      .filter(function(n){return \!n.pv\|\|(me&&(isHead(me)\|\|n.b===me.n));})  
      .sort(function(a,b){return (b.u\|\|0)-(a.u\|\|0);});  
  }  
  function ngSave(beanId,txt,kind,pv){  
    var t=String(txt\|\|'').trim();if(\!t\|\|\!me)return null;  
    var id='y\_'+Date.now().toString(36)+Math.floor(Math.random()\*1296).toString(36);  
    return setKn(id,{bn:beanId,t:t,k:kind,d:today(),b:me.n,a:clockT(),pv:pv?1:0,x:0});  
  }  
  function ngCard(box,b){  
    var c=h('div',{cls:'card',id:'kpNgulik'});  
    c.appendChild(h('h3',{text:'Ngulik'}));  
    c.appendChild(h('p',{cls:'small muted',text:'Catatan tim soal beans ini: rasa yang kamu temukan, ide, atau pertanyaan tamu. Cicip dulu tanpa lihat label, tulis apa yang kamu temukan, baru bandingkan. Tidak ada jawaban salah.'}));  
    var list=ngList(b.id),ul=h('div',{cls:'kp-ng',id:'kpNgList'});  
    if(\!list.length)ul.appendChild(h('p',{cls:'small muted',text:'Belum ada catatan.'}));  
    list.slice(0,20).forEach(function(n){  
      var row=h('div',{cls:'kp-ngr','data-ng':n.id});  
      row.appendChild(h('p',{cls:'small'},h('b',{text:ngLabel(n.k)+(n.pv?' · pribadi':'')}),h('span',{cls:'muted',text:' '+(n.b\|\|'')+' · '+dShort(n.d)})));  
      row.appendChild(h('p',{cls:'note',text:n.t}));  
      if(me&&(n.b===me.n\|\|isHead(me))){  
        var db=h('button',{type:'button',cls:'btn quiet','data-ngdel':n.id,text:'Hapus'});  
        db.addEventListener('click',function(){setKn(n.id,{t:'',x:1});renderKopi();});  
        row.appendChild(db);  
      }  
      ul.appendChild(row);  
    });  
    c.appendChild(ul);  
    if(me){  
      var kind=selIn(NGK,'cp','ngKind'),ta=txtArea('','Tulis catatan singkat',400,'ngText');  
      var pv=h('input',{type:'checkbox',id:'ngPv'});  
      var msg=h('span',{cls:'saved',id:'ngMsg'});  
      var sv=h('button',{type:'button',cls:'btn',id:'bNgSave',text:'Simpan catatan'});  
      sv.addEventListener('click',function(){  
        if(\!ta.value.trim()){msg.textContent='Tulis dulu catatannya.';return;}  
        ngSave(b.id,ta.value,kind.value,pv.checked);renderKopi();  
      });  
      c.appendChild(fld('Jenis',kind));c.appendChild(ta);  
      c.appendChild(h('label',{cls:'chk'},pv,h('span',{text:'Sembunyikan dari tampilan staf lain'})));  
      c.appendChild(h('p',{cls:'small muted',text:'Ini hanya disembunyikan di tampilan. Head tetap bisa melihatnya dan datanya tetap tersinkron ke semua perangkat, jadi bukan rahasia.'}));  
      c.appendChild(h('div',{cls:'btnrow'},sv,msg));  
    }  
    box.appendChild(c);  
  }

  /\* \================= BELAJAR KOPI (Level 1 di alur, Level 2 dan 3 dibuka head per staf) \================= \*/  
  /\* Catatan: dibuka per staf lewat flag lm. Ini hanya disembunyikan di tampilan, bukan rahasia (isinya ada di Html). \*/  
  var BEL={"l1":\[{"id":"l1-1","t":"Dari buah ke biji","q":"Kopi itu biji atau buah?","in\_":"Kopi adalah biji di dalam buah yang disebut cherry. Dari luar ke dalam: kulit buah, daging buah (pulp), lendir (mucilage), kulit tanduk (parchment), kulit ari, lalu biji. Semua \\"proses\\" pada dasarnya menjawab dua hal: lapisan mana dilepas kapan, dan bagaimana airnya dikurangi. Cherry segar berair sekitar 60–65%, dan harus dikeringkan sampai sekitar 12%.","ps":\[\],"bb":"Rasa kopi dibentuk sejak dari buah sampai roasting, bukan cuma di roasting.","ht":"Sebagian aktivitas fermentasi terjadi di lendir sekitar biji. Seberapa jauh hasilnya masuk ke biji tidak sesederhana \\"semua rasa pindah ke biji\\".","jb":"\\"Gula di dalam biji yang difermentasi.\\"","kv":"kuat","kl":"Kuat","ds":"Pedoman pascapanen Kementan (Permentan 52/2012) menyebut kadar air cherry 60–65%, lapisan buah, dan target kering maksimal 12,5%. Review ilmiah tentang fermentasi kopi (Ferreira 2023\) memakai gambaran yang sama.","cs":"Minta head menunjukkan foto atau contoh cherry dan green bean, lalu sebutkan urutan lapisannya dari luar ke dalam.","lk":\[\["Permentan 52/2012","https\://jdih.pertanian.go.id/sources/files/Lampiran\_Pascapanen\_Kopi.pdf"\],\["Ferreira 2023","https\://www\.pubmed.gov/37254380/"\]\]},{"id":"l1-2","t":"Tiga pertanyaan untuk membaca label beans","q":"Ini prosesnya apa sih, kok namanya panjang?","in\_":"Nama proses di label biasanya menggabungkan beberapa hal yang berbeda. Pecah jadi tiga pertanyaan:","ps":\["• Bagian buah mana yang ikut dikeringkan bersama biji? (natural, washed, honey, wet-hulled)","• Ada yang sengaja ditambahkan? (ragi atau bakteri, buah, gula, perisa)","• Bagaimana oksigen dan airnya? (terbuka, tertutup, terendam)","Contoh: \\"Natural Anaerobic Inoculated\\" berarti buah utuh dikeringkan, fermentasi dengan oksigen dibatasi, dan ada kultur mikroba yang ditambahkan. Label itu belum bilang berapa lama, suhunya, atau jenis kulturnya."\],"bb":"Dari labelnya aku baca begini. Detail lengkapnya aku cek dulu ke supplier.","ht":"Satu istilah bisa dipakai berbeda oleh produsen berbeda.","jb":"Menebak proses dari rasa di cangkir.","kv":"sedang","kl":"Sedang","ds":"Tiga pertanyaan ini kerangka kerja Kopi Parang, bukan standar resmi. Isinya selaras dengan laporan SCA 2026, yang memetakan praktik industri dan menandai banyak istilah yang dipakai longgar, dan dengan review Ferreira 2023 yang membedakan protokol menurut media fermentasi dan penggunaan starter.","cs":"Ambil satu beans di line up, jawab tiga pertanyaan itu dari kartu proses beans-nya. Tandai mana yang \\"belum diketahui\\".","lk":\[\["Laporan SCA 2026","https\://static1.squarespace.com/static/635bc3f95a682269ebfb7751/t/699dc315b8929b4475925e9f/1771946773802/WhatsInMyCoffee-Green+Coffee+Identity+19.01.2026+EN2\_SECURED.pdf"\],\["Ferreira 2023","https\://www\.pubmed.gov/37254380/"\]\]},{"id":"l1-3","t":"Washed, natural, honey, wet-hulled","q":"Bedanya washed sama natural apa?","in\_":"Keempatnya menjawab satu pertanyaan: bagian buah mana yang masih menempel saat biji dikeringkan.","ps":\["• Washed: kulit dan daging buah dikupas, biji difermentasi untuk melepas lendir, dicuci, lalu dikeringkan. Pedoman Kementan: fermentasi 12–36 jam.","• Natural: buah utuh dijemur sampai kering, baru dikupas. Pedoman Kementan: 2–3 minggu, kadar air maksimal 12,5%.","• Honey: kulit dan daging buah dikupas, sebagian lendir sengaja dibiarkan menempel saat dikeringkan. Bukan madu. Istilah warna (yellow, red, black) tidak seragam antar produsen.","• Wet-hulled (giling basah): kulit tanduk dikupas saat biji masih basah, lalu biji dikeringkan lagi sampai sekitar 12%. Kadar air saat dikupas disebut 30–40%, beda antar sumber dan wilayah."\],"bb":"Washed cenderung terasa bersih, natural cenderung fruity dan body-nya lebih tebal. Tapi itu kecenderungan, bukan aturan.","ht":"Sumber pemerintah sendiri menyebut proses semi basah \\"umumnya\\" berkeasaman lebih rendah dan body lebih kuat. Kata \\"umumnya\\" itu penting.","jb":"\\"Honey itu dikasih madu.\\" Atau \\"wet-hulled sama dengan honey.\\" Alur fisiknya berbeda.","kv":"kuat","kl":"Kuat untuk definisi","ds":"Definisi dan angka dari Permentan 52/2012. Kecenderungan rasa washed dan natural masih pengetahuan umum, belum dicek ke sumber. Dokumen Kementan memakai istilah \\"semi basah\\" dan tidak memuat kata \\"giling basah\\", jadi angka kadar air wet-hulled memakai kisaran.","cs":"Ambil tiga beans di line up dengan proses dasar berbeda, tulis dalam satu kalimat apa yang menempel pada biji saat dijemur.","lk":\[\["Permentan 52/2012","https\://jdih.pertanian.go.id/sources/files/Lampiran\_Pascapanen\_Kopi.pdf"\]\]},{"id":"l1-4","t":"Fermentasi itu apa, dan wild lawan inoculated","q":"Kopi fermentasi itu kopi dikasih ragi ya?","in\_":"Fermentasi terjadi karena mikroba (ragi, bakteri asam laktat, dan lainnya) memakan gula di lendir dan daging buah, lalu menghasilkan asam, alkohol, gas CO₂, dan senyawa aroma. Di washed, tugas utama fermentasi adalah menguraikan lendir. Ada dua jalur:","ps":\["• Wild: tidak ada kultur yang sengaja ditambahkan. Mikroba asli yang bekerja. \\"Wild\\" bukan berarti dibiarkan: waktu, suhu, wadah, dan kebersihan tetap diatur.","• Inoculated: kultur terpilih (misalnya ragi atau bakteri) sengaja ditambahkan untuk mengarahkan fermentasi."\],"bb":"Beans ini memakai kultur yang ditambahkan produsen untuk mengarahkan fermentasinya. Itu informasi, bukan aib.","ht":"Efek ke rasa bergantung strain, dosis, suhu, dan mikroba asli yang tetap ada. Satu studi Kolombia 2025 menemukan kopi inoculated mengungguli yang spontan di semua atribut sensori, tapi itu satu varietas, dan perlakuan inoculated-nya juga ditambah natural flavors menurut ringkasan penelitinya. Jangan diterapkan ke semua beans.","jb":"\\"Fermentasi pasti bikin kopi lebih enak\\" atau \\"ragi itu bahan buatan\\".","kv":"sedang","kl":"Kuat untuk mekanisme, Sedang untuk efek rasa","ds":"Peran ragi dalam menguraikan lendir: Elhalis dkk. 2021\. Pedoman Kementan menyebut fungsi fermentasi menguraikan lendir. Definisi wild dan inoculated mengikuti laporan SCA 2026, yang menyebut Saccharomyces dan Lactobacillus plantarum paling sering dipakai. Studi efek rasa: Madrid-Restrepo dkk. 2025.","cs":"Di catatan beans kita, cari dua beans yang prosesnya menyebut ragi atau mosto. Jelaskan ke rekan dengan kata sendiri apa bedanya dengan beans tanpa itu.","lk":\[\["Elhalis 2021","https\://www\.frontiersin.org/articles/10.3389/fmicb.2021.713969/full"\],\["Laporan SCA 2026","https\://static1.squarespace.com/static/635bc3f95a682269ebfb7751/t/699dc315b8929b4475925e9f/1771946773802/WhatsInMyCoffee-Green+Coffee+Identity+19.01.2026+EN2\_SECURED.pdf"\],\["Madrid-Restrepo 2025","https\://www\.ncbi.nlm.nih.gov/pmc/articles/PMC12817937/"\]\]},{"id":"l1-5","t":"Anaerobic itu kondisi oksigen, bukan metode","q":"Anaerobic itu proses apa? Lebih enak ya?","in\_":"Anaerobic menjelaskan kondisi oksigen saat fermentasi: dibatasi, biasanya di wadah tertutup. Ia tidak menggantikan natural atau washed. Ada natural anaerobic, ada washed anaerobic. Wadah tertutup juga belum tentu bebas oksigen: oksigen awal masih ada di ruang kosong dan di sela buah. Airlock hanya melepas gas keluar dan menahan udara luar masuk, bukan alat yang membuang semua oksigen.","ps":\[\],"bb":"Anaerobic artinya oksigen dibatasi saat fermentasi. Rasanya bisa berbeda, dan itu yang kita cicip.","ht":"Istilah seperti carbonic maceration berasal dari dunia wine, dan di kopi dipakai longgar. Label saja tidak cukup untuk tahu protokolnya.","jb":"\\"Anaerobic pasti lebih enak\\" atau \\"pasti lebih asam\\".","kv":"sedang","kl":"Sedang","ds":"Definisi kondisi oksigen konsisten di literatur. Efek rasanya tidak terbukti pasti. Di studi Cenicafé 2025 (Peñuela-Martínez dkk.), kualitas sensori tidak berbeda signifikan antara tangki terbuka dan tertutup (skor 80,75–85,00). Tangki tertutup unggul di indeks gabungan yang menghitung kesehatan biji dan viabilitas embrio untuk fermentasi di bawah 96 jam. Studi itu memakai satu varietas (Castillo), suhu terkontrol 20 °C, serta buah utuh dan kopi depulped, jadi tidak otomatis berlaku untuk natural di Indonesia. Laporan SCA 2026 menambahkan bahwa teknik yang dipasarkan sebagai carbonic maceration, thermal shock, must recirculation, dan inoculated tidak selalu menjadi penyebab rasa yang menonjol.","cs":"Ambil satu beans anaerobic di line up. Tulis dua hal yang diketahui dari produsen dan dua hal yang belum diketahui (durasi, suhu, apakah CO₂ diinjeksi).","lk":\[\["Peñuela-Martínez 2025","https\://www\.ncbi.nlm.nih.gov/pmc/articles/PMC12427761/"\],\["Laporan SCA 2026","https\://static1.squarespace.com/static/635bc3f95a682269ebfb7751/t/699dc315b8929b4475925e9f/1771946773802/WhatsInMyCoffee-Green+Coffee+Identity+19.01.2026+EN2\_SECURED.pdf"\]\]},{"id":"l1-6","t":"Yang ditambahkan: co-ferment, infused, flavored","q":"Ini rasa buahnya dari perisa ya?","in\_":"Kalau ada bahan yang ditambahkan, ada empat kategori dalam peta industri SCA:","ps":\["• Co-fermented: buah, pulp, atau jus ditambahkan ke fermentasi.","• Supplemented: sumber gula (tebu, sukrosa, glukosa) ditambahkan.","• Infused: perisa food-grade ditambahkan saat fermentasi.","• Flavored: perisa ditambahkan di akhir, saat drying atau setelah hulling.","Batas antara infused dan flavored belum tegas, bahkan di laporan SCA sendiri. Yang pasti penting: staf harus tahu apa yang ditambahkan menurut produsen, dan jujur kalau tidak tahu."\],"bb":"Menurut info produsen, beans ini tidak memakai perisa. Kami tidak menguji di lab, jadi itu berdasarkan keterangan mereka. Atau, untuk yang memakai buah: Buah ikut difermentasi, produsen menyebutnya co-fermented.","ht":"Menambah buah tidak menjamin rasa buah itu muncul di cangkir, dan rasa buah bisa muncul tanpa ada buah yang ditambahkan.","jb":"\\"Pasti alami, tidak ada perisa\\" kalau kita hanya mengandalkan label.","kv":"sedang","kl":"Sedang","ds":"Empat kategori ini peta praktik industri dari wawancara SCA, bukan standar wajib untuk semua produsen. Laporan itu juga mencatat banyak kopi dipasarkan dengan nama proses yang tidak menjelaskan apa yang sebenarnya dilakukan. Ini kartu dengan satu sumber utama. Sumber kedua (regulasi pelabelan Indonesia atau penjelasan dari supplier kita) belum ada.","cs":"Cek beans yang memakai buah di line up. Tulis kalimat jawaban ke tamu dengan kata sendiri, lalu minta rekan menilai: apakah ada yang melebihi info produsen?","lk":\[\["Laporan SCA 2026","https\://static1.squarespace.com/static/635bc3f95a682269ebfb7751/t/699dc315b8929b4475925e9f/1771946773802/WhatsInMyCoffee-Green+Coffee+Identity+19.01.2026+EN2\_SECURED.pdf"\]\]},{"id":"l1-7","t":"Asam: pH, rasa asam, dan jenis asam","q":"Kopi ini asam ya? Ini asam apa?","in\_":"\\"Asam\\" di kopi mencakup tiga hal berbeda:","ps":\["• pH: seberapa asam larutannya secara kimia.","• Titratable acidity (TA): total asam yang ada di seduhan.","• Rasa asam yang dirasakan (sourness, acidity di cupping).","Rasa asam lebih berkaitan dengan total asam (TA) daripada dengan pH. Dan menebak jenis asam dari lidah tidak terbukti bisa dilakukan."\],"bb":"Kopi ini terasa segar dan cerah, acidity-nya medium. Itu deskripsi rasa yang jujur.","ht":"Soal lambung, jangan beri janji. Respons tiap orang berbeda.","jb":"\\"Ini malic acid, makanya rasa apel\\" atau \\"ini citric, makanya jeruk\\". Studi sensori tidak mendukung klaim itu.","kv":"sedang","kl":"Sedang sampai Kuat","ds":"Temuan UC Davis: rasa asam yang dirasakan berkorelasi kuat dengan titratable acidity dan lemah dengan pH. Studi Rune dkk. 2023 (University of Southern Denmark): ambang rasa asam malic, acetic, dan lactic ada di atas konsentrasinya di kopi seduh, dan para ahli pun tidak bisa mengenali jenis asam, bahkan setelah asamnya ditambahkan. Santanatoglia dkk. 2024 menemukan konsentrasi asam organik bisa memprediksi perceived acidity pada specialty coffee. Ketiganya konsisten jika dibaca bersama: total asam memengaruhi rasa asam, tapi lidah tidak bisa menunjuk satu jenis asam. Kutipan Rune dan Santanatoglia berasal dari ringkasan dan abstrak, bukan dari membaca paper penuh.","cs":"Cicip dua beans dan jelaskan acidity-nya dengan tiga kata sifat (misalnya cerah, lembut, tajam). Jangan sebut nama asamnya.","lk":\[\["UC Davis Coffee Center","https\://coffeecenter.ucdavis.edu/news/grounds-discovery"\],\["Ringkasan SDU (Rune 2023)","https\://www\.sdu.dk/en/om-sdu/fakulteterne/teknik/nyt\_fra\_det\_tekniske\_fakultet/forskere-punkterer-myte-om-kaffe"\],\["Santanatoglia 2024","https\://pubblicazioni.unicam.it/handle/11581/482223"\]\]},{"id":"l1-8","t":"Rasa itu observasi, label itu hipotesis","q":"Kok saya nggak nemu rasa leci?","in\_":"Informasi proses dan tasting notes di label adalah petunjuk arah. Yang kamu cicip di cangkir adalah datanya. Kalau tujuan cupping adalah menguji persepsi, cicip dulu tanpa tahu prosesnya (blind), tulis catatan, baru buka labelnya. Tulis apa yang benar-benar kamu temukan, jangan memaksa notes dari label.","ps":\[\],"bb":"Notes itu arah, bukan kunci jawaban. Menurut kamu rasanya mirip apa?","ht":"Memori rasa tiap orang berbeda. Perbedaan jawaban bukan salah.","jb":"\\"Seharusnya kamu bisa rasa leci.\\"","kv":"sedang","kl":"Kuat sebagai praktik, Sedang sebagai bukti","ds":"Memakai informasi proses sebagai hipotesis awal dan cupping blind adalah praktik standar cupping (belum dicek ke protokol SCA). Bukti bahwa label proses memprediksi rasa lemah: studi Cenicafé 2025 menemukan sensori tidak berbeda signifikan antar perlakuan oksigen, dan laporan SCA mencatat nama proses sering tidak menjelaskan apa yang sebenarnya dilakukan. Kartu ini hanya punya dasar praktik, belum ada sumber peer-reviewed khusus soal blind cupping yang kita baca.","cs":"Di Ngulik (di kartu beans), cicip dua beans blind, tulis tiga kata, lalu buka labelnya dan bandingkan. Tidak ada skor benar atau salah.","lk":\[\]}\],"l2":\[{"id":"anaerobic","t":"Anaerobic: satu kata, banyak cara","kv":"kuat","kl":"Bukti kuat","in\_":"Anaerobic menjelaskan kondisi oksigen di tangki, bukan satu resep.","ps":\["Ada empat kondisi yang berguna dibedakan. Aerobic: kopi terbuka dan kena udara. Semi-anaerobic: wadah terbuka, tapi mikroba menghabiskan oksigen di sela-sela biji. Anaerobic: wadah tertutup, oksigen sangat terbatas. Anoxic: tidak ada oksigen yang tersedia, istilah paling ketat. Di industri \\"anaerobic\\" sering dipakai longgar tanpa pengukuran oksigen.","Label \\"anaerobic\\" tidak memberi tahu apakah cherry difermentasi utuh atau sudah dikupas, apakah ditambah air, atau apakah pakai kultur."\],"q":"Kalau tamu tanya \\"anaerobic itu apa?\\"","bb":"Kopinya sempat difermentasi di tempat yang oksigennya dibatasi. Caranya beda-beda tiap produsen, jadi rasanya tidak bisa ditebak dari kata itu saja.","ht":"Wadah tertutup belum tentu tanpa oksigen. Sisa oksigen awal masih ada di ruang kosong dan sela biji.","hl":"Hati-hati","ds":"Dasar: Cenicafé 2025, Ozone Coffee, panduan belajar."},{"id":"siaf","t":"SIAF dan airlock","kv":"kuat","kl":"Bukti kuat","in\_":"SIAF: tangki ditutup, lalu mikroba sendiri yang menghabiskan oksigen dan membuat CO₂. Airlock: katup satu arah untuk gas.","ps":\["Dalam studi Cenicafé 2025, tangki SIAF adalah tangki hermetic dengan katup airlock. Mikroba memakai oksigen yang tersisa, lalu menghasilkan CO₂ dan senyawa lain. Lingkungan tangki berubah dan lebih mendukung khamir serta bakteri asam laktat.","Airlock hanya melepas gas keluar dan membatasi udara luar masuk lagi. Dia bukan pompa yang menyedot oksigen.","Hasil studi itu: semua sampel masuk kategori specialty, rata-rata 83,14 poin, dan skor cupping tidak berbeda nyata antar perlakuan. Keunggulan SIAF terlihat di mutu fisik dan kemampuan hidup biji."\],"q":"Kalau tamu tanya \\"SIAF itu apa?\\"","bb":"Tangkinya ditutup, lalu mikroba di dalamnya yang menghabiskan oksigen dan membuat gas CO₂. Katup satu arah cuma buat membuang gas, bukan buat menyedot oksigen.","ht":"Studinya satu varietas (Castillo), satu lokasi di Kolombia, suhu ruang dijaga 20 °C. Jangan dijadikan aturan untuk semua kopi. Dan tidak semua produsen memakai airlock.","hl":"Hati-hati","ds":"Dasar: Peñuela-Martínez 2025 (dibaca langsung), Vale 2023 (abstrak), Ozone Coffee."},{"id":"carbonic","t":"Carbonic maceration","kv":"sedang","kl":"Sebagian","in\_":"Cherry utuh di tangki tertutup yang sengaja diisi CO₂ dari luar. Namanya dipinjam dari pembuatan wine.","ps":\["Dalam arti ketat, CO₂ disuntik ke tangki. Bedanya dengan SIAF: di SIAF, CO₂ dibuat sendiri oleh mikroba. Di kopi, istilah ini dipakai longgar. Ada kopi berlabel carbonic maceration yang sudah dikupas sebelum masuk tangki, jadi label saja tidak cukup untuk tahu apa yang terjadi."\],"q":"Kalau tamu tanya \\"carbonic itu beda dari anaerobic?\\"","bb":"Carbonic itu salah satu jenis anaerobic. Tangkinya sengaja diisi gas CO₂ dari luar. Tapi di kopi istilahnya sering dipakai longgar, jadi paling tepat tanya langsung ke produsen.","ht":"Riset yang membahas khusus istilah ini masih sedikit. Rujukan mini review 2024 di panduan belajar belum dibaca langsung.","hl":"Hati-hati","ds":"Dasar: Coffee Review, Ozone Coffee (cuplikan), panduan belajar."},{"id":"mosto","t":"Mosto dan backslopping","kv":"sedang","kl":"Sebagian","in\_":"Mosto adalah cairan fermentasi dari batch sebelumnya. Backslopping adalah cara memakainya untuk memulai batch berikutnya.","ps":\["Mirip sourdough: sebagian hasil fermentasi lama dipakai sebagai starter. Kalau cairannya hanya diputar ulang di batch yang sama, itu recirculation, belum backslopping.","Karena membawa campuran mikroba, mosto bukan starter murni dan tidak otomatis aman. Kebersihan, umur cairan, suhu simpan, dan pH perlu dijaga. Jangan samakan mosto dengan semua limbah cair pengolahan kopi."\],"q":"Kalau tamu tanya \\"mosto itu apa?\\"","bb":"Cairan hasil fermentasi batch sebelumnya, dipakai lagi untuk memulai batch baru, mirip sourdough. Mikrobanya campuran, jadi produsen yang baik menjaganya bersih dan dipantau.","ht":"Satu sumber menyebut kira-kira 10% massa cherry dan sekitar 72 jam. Itu blog toko yang juga menjual kopi mosto, tanpa sumber primer. Anggap sebagai contoh, bukan angka baku. Klaim rasanya juga belum didukung data uji.","hl":"Hati-hati","ds":"Dasar: Ozone Coffee (dibaca langsung, sumber berkepentingan), panduan belajar."},{"id":"hsn","t":"HSN (Hermetic Sealed Natural)","kv":"lemah","kl":"Label produsen","in\_":"HSN adalah istilah dari produsen dan pasar, bukan kategori resmi SCA.","ps":\["Kira-kira artinya natural yang melewati tahap di wadah kedap sebelum dijemur. \\"Hermetic\\" menjelaskan fungsi wadah, yaitu membatasi pertukaran gas. Bahannya bisa drum plastik food-grade, stainless, atau kantong hermetic. Bukan harus plastik.","Contoh betapa longgarnya label: koperasi Walida di Argopuro muncul dengan label \\"anaerobic natural\\" di Coffee Review dan Sustainable Harvest. Panduan belajar menyebut produsen yang sama memakai istilah hermetic natural di halaman FAQ-nya, yang tidak bisa dibuka dari sini."\],"q":"Kalau tamu tanya \\"HSN itu apa?\\"","bb":"Istilah dari produsen untuk natural yang sempat disimpan di wadah kedap sebelum dijemur. Detailnya beda tiap produsen, jadi kita lihat deskripsi dari yang jual.","ht":"Jangan perlakukan sebagai standar. Pertanyaan yang perlu diajukan ada di daftar supplier di bawah.","hl":"Hati-hati","ds":"Dasar: Coffee Review, Sustainable Harvest (cuplikan), panduan belajar. Halaman Argopuro Walida belum terbaca."},{"id":"kering","t":"Pengeringan: kadar air bukan water activity","kv":"kuat","kl":"Bukti kuat","in\_":"Kadar air itu total air di biji. Water activity (aw) itu seberapa banyak air tadi yang bebas bereaksi.","ps":\["Keduanya cenderung naik turun bareng, tapi tidak selalu. Dua lot bisa punya kadar air sama dengan kestabilan beda. Moisture meter berguna memantau pengeringan, aw memberi gambaran stabilitas.","Angka acuan, dengan siapa yang bilang:","• Kadar air green coffee umumnya 10–12% (tesis UC Davis). ITC 2021 menyarankan 11–12% dan memperingatkan kualitas turun di bawah 10% (dikutip Royal Coffee).","• aw: satu studi Sustainable Harvest, dikutip Daily Coffee News, menyebut 0,45–0,55, paling stabil sekitar 0,50. Itu bukan angka SCA.","• Royal Coffee menulis bahasa SCA saat ini memakai batas atas aw 0,7. Dokumen SCA-nya belum gua cek langsung."\],"q":"Kalau tamu tanya \\"kopi itu kering sampai berapa?\\"","bb":"Biasanya kadar air biji hijau sekitar 10–12%. Selain itu ada ukuran lain, water activity, yang menunjukkan seberapa stabil kopinya buat disimpan.","ht":"Angka target bisa beda menurut standar, kontrak, metode ukur, dan pembeli. Jangan sebut satu angka sebagai universal.","hl":"Hati-hati","ds":"Dasar: Daily Coffee News (dibaca langsung), UC Davis, Royal Coffee (cuplikan), panduan belajar."},{"id":"tanya-supplier","t":"Tanya apa ke supplier","kv":"alat","kl":"Alat bantu","in\_":"Satu daftar pendek yang membuat label seperti anaerobic, HSN, atau carbonic jadi bisa dibandingkan.","ps":\["• Cherry utuh atau sudah dikupas?","• Berapa lama di wadah tertutup, pada suhu berapa?","• O₂ dan CO₂ diukur? CO₂ disuntik atau terbentuk sendiri?","• Ada tambahan air, mosto, kultur, buah, gula, atau flavoring?","• Pengeringan bagaimana, dan kadar air akhir berapa?","• Cara penyimpanannya?"\],"q":"","bb":"","ht":"Catat sebagai \\"belum diketahui\\". Jangan diisi tebakan.","hl":"Kalau jawabannya tidak ada","ds":"Dasar: panduan belajar bagian 9.3 dan 13.1. Isinya masuk akal dan sejalan dengan sumber lain, tapi ini checklist, bukan hasil riset."}\],"l3":\[{"id":"brix","t":"Brix","kv":"kuat","kl":"Bukti kuat","in\_":"Brix menaksir zat terlarut, dikalibrasi seperti sukrosa. Bukan alat ukur glukosa.","ps":\["1 °Bx berarti 1 gram sukrosa dalam 100 gram larutan. Petani meneteskan cairan lendir (mucilage) cherry ke refractometer untuk tahu kapan panen, biasanya di kisaran 15–25. Yang terbaca adalah campuran gula, pektin, asam organik, dan asam amino, bukan satu jenis gula. Untuk gula spesifik perlu uji enzimatik atau kromatografi."\],"q":"Kalau tamu tanya \\"Brix itu apa?\\"","bb":"Perkiraan seberapa banyak zat terlarut, kebanyakan gula, di cairan buahnya. Itu alat petani buat tahu kematangan, bukan angka manis kopi di gelas.","ht":"Jangan baca Brix cairan fermentasi sebagai kadar glukosa murni.","hl":"Hati-hati","ds":"Dasar: Barista Hustle, OSU Extension (cuplikan), panduan belajar."},{"id":"asam","t":"pH, TA, jenis asam, dan rasa asam","kv":"sedang","kl":"Sebagian","in\_":"\\"Keasaman\\" itu empat hal berbeda yang sering dicampur.","ps":\["• pH: aktivitas ion hidrogen di larutan. Bukan ukuran total semua asam.","• Titratable acidity (TA): berapa banyak basa untuk menetralkan asam sampai titik akhir tertentu.","• Profil asam organik: jenis asamnya, seperti sitrat, malat, laktat, asetat.","• Rasa asam yang dirasakan lidah: dipengaruhi roast, ekstraksi, dan orangnya.","Hubungan keempatnya tidak lurus. Asam tertentu juga tidak otomatis memberi satu rasa, jadi \\"laktat \= creamy\\" terlalu sederhana."\],"q":"Kalau tamu tanya \\"kenapa kopi ini asam?\\"","bb":"Asam di kopi ada beberapa macam: angka pH, jenis asamnya, dan rasa yang kita tangkap. Di cupping kita catat rasanya, bukan menebak asam apa penyebabnya.","ht":"Cupping memberi observasi rasa. Untuk tahu komposisi asam perlu analisis kimia. Dua studi yang dirujuk panduan belajar (Rune 2023, Santanatoglia 2024\) belum gua baca langsung.","hl":"Hati-hati","ds":"Dasar: panduan belajar."},{"id":"gas","t":"Oksigen, CO₂, dan keselamatan","kv":"sedang","kl":"Sebagian","in\_":"Oksigen mengubah komunitas mikroba, tapi efeknya ke asam dan rasa tidak satu arah.","ps":\["Sebagian bakteri asam asetat, seperti Acetobacter, memakai oksigen untuk mengubah etanol jadi asam asetat. Bakteri asam laktat tertentu bisa membuat asam laktat tanpa oksigen. Jadi mengurangi oksigen tidak berarti semua asam naik atau turun seragam.","Di studi Cenicafé 2025, Acetobacter lebih banyak muncul di fermentasi semi-anaerobic daripada SIAF. Itu hasil untuk varietas, bahan, dan kondisi studi tersebut, bukan hukum umum."\],"q":"Kalau tamu tanya \\"oksigen dikurangi biar rasanya fruity?\\"","bb":"Oksigen mengubah siapa saja mikroba yang hidup di tangki. Efeknya ke rasa tidak bisa dijanjikan satu arah dari nama prosesnya.","ht":"Wadah kaku yang menghasilkan gas tidak boleh ditutup rapat tanpa pelepasan tekanan. CO₂ pekat berbahaya di ruang tanpa ventilasi. Poin ini dari panduan belajar dan prinsip umum, belum gua cek ke standar keselamatan.","hl":"Keselamatan","ds":"Dasar: Peñuela-Martínez 2025, panduan belajar."},{"id":"adil","t":"72 jam di raised bed vs 72 jam di tangki","kv":"sedang","kl":"Sebagian","in\_":"Durasi yang sama bukan perlakuan yang sama.","ps":\["Di raised bed, pengeringan berjalan bersamaan. Di tangki, tahapnya fokus ke fermentasi baru dikeringkan. Perbandingan yang adil menunggu keduanya sama-sama kering dan disimpan dalam kondisi sebanding. Setelah itu cicip buta dengan roast, grind, rasio, dan suhu air yang sama, dan lihat variasi antar ulangan, bukan cuma skor rata-rata."\],"q":"Kalau ada yang bilang \\"72 jam ya sama aja\\"","bb":"Tahapnya beda. Bandingnya setelah dua-duanya kering dan dicicip buta.","ht":"","hl":"","ds":"Dasar: logika desain percobaan dari panduan belajar, bukan klaim dari satu studi."}\],"k":\[{"c":"\\"Tekanan CO₂ mendorong rasa masuk ke dalam biji.\\"","ps":\["Yang didukung sumber: metabolit hasil mikroba bisa berpindah ke biji dan memengaruhi rasa. Bagian \\"tekanan yang mendorong\\" muncul di tulisan pemasaran dan situs belajar, tapi tidak gua temukan di jurnal yang gua baca."\],"v":"Belum terbukti. Jawab: \\"Katanya begitu, tapi yang jelas terbukti adalah senyawa dari mikroba bisa masuk ke biji.\\"","ok":0},{"c":"\\"Anaerobic pasti lebih fruity dan lebih tinggi skornya.\\"","ps":\["Di studi Cenicafé 2025, perlakuan tidak menghasilkan perbedaan skor cupping yang nyata. Deskriptor memang bergeser, misalnya lebih ke buah tropis pada SIAF, tapi tidak ada jaminan."\],"v":"Sebagian benar. Rasa bisa bergeser, hasilnya tidak pasti.","ok":1},{"c":"\\"Tangki tertutup berarti tanpa oksigen.\\"","ps":\["Oksigen awal tertinggal di ruang kosong dan sela biji. Mikroba menghabiskannya seiring waktu."\],"v":"Keliru. Tutup tidak sama dengan nol oksigen.","ok":0},{"c":"\\"Airlock membuang oksigen dari tangki.\\"","ps":\["Airlock melepas gas keluar dan membatasi udara luar masuk. Dia tidak menyedot oksigen."\],"v":"Keliru. Fungsinya mengelola aliran gas.","ok":0},{"c":"\\"Gentong tertutup memekatkan glukosa.\\"","ps":\["Tutup wadah tidak menambah glukosa. Yang berubah adalah lingkungan: gas, kelembapan, suhu, dan mikroba. Glukosa justru dikonsumsi mikroba."\],"v":"Keliru. Koreksi dari panduan belajar.","ok":0},{"c":"\\"Mosto itu starter murni dan aman.\\"","ps":\["Komunitas mikrobanya campuran dan belum tentu dikenali. Perlu kebersihan, pantauan pH dan suhu."\],"v":"Keliru. Bukan starter murni dan tidak otomatis aman.","ok":0},{"c":"\\"HSN harus pakai wadah plastik.\\"","ps":\["Hermetic menjelaskan fungsi wadah, bukan bahan. Drum food-grade, stainless, atau kantong hermetic bisa dipakai."\],"v":"Keliru. Yang penting seal, sanitasi, dan pelepasan tekanan.","ok":0}\]};  
  var belOpen='';  
  function belAll(){return BEL.l1.concat(BEL.l2,BEL.l3);}  
  function belFind(id){var a=belAll();for(var i=0;i\<a.length;i++)if(a\[i\].id===id)return a\[i\];return null;}  
  function belLvOf(id){return id.indexOf('l1-')===0?1:(BEL.l2.some(function(c){return c.id===id;})?2:3);}  
  function belUnlocked(){return \!\!me&&(isHead(me)\|\|\!\!me.lm);}  
  function belTag(c){return h('span',{cls:'bel-tag bel-'+c.kv,text:c.kl});}  
  function belParas(box,ps){  
    var ul=null;  
    (ps\|\|\[\]).forEach(function(t){  
      if(t.indexOf('• ')===0){if(\!ul){ul=h('ul',{cls:'kp-ul'});box.appendChild(ul);}ul.appendChild(h('li',{text:t.slice(2)}));}  
      else{ul=null;box.appendChild(h('p',{text:t}));}  
    });  
  }  
  function belDetail(box,c){  
    var lv=belLvOf(c.id),card=h('div',{cls:'card bel-card bel-b-'+c.kv,'data-bel':c.id});  
    card.appendChild(h('p',{cls:'eyebrow',text:'Level '+lv}));  
    card.appendChild(h('h2',{text:c.t}));  
    card.appendChild(belTag(c));  
    if(c.q){card.appendChild(h('p',{cls:'small',id:'belQ'},lv===1?h('b',{text:'Tamu bertanya: '}):null,lv===1?'"'+c.q+'"':c.q));}  
    card.appendChild(h('p',{cls:'bel-in',text:c.in\_}));  
    belParas(card,c.ps);  
    if(c.bb){card.appendChild(h('p',{cls:'small',style:'margin-bottom:2px'},h('b',{text:'Boleh bilang'})));card.appendChild(quote(c.bb));}  
    if(c.ht)card.appendChild(h('p',{cls:'small'},h('b',{text:(c.hl\|\|'Hati-hati')+': '}),c.ht));  
    if(c.jb)card.appendChild(h('p',{cls:'small'},h('b',{text:'Jangan bilang: '}),c.jb));  
    if(c.ds)card.appendChild(h('p',{cls:'small muted',text:(lv===1?'Dasar dan keyakinan: ':'Dasar: ')+c.ds}));  
    if(c.lk&\&c.lk.length){  
      var lp=h('p',{cls:'small'},h('b',{text:'Sumber: '}));  
      c.lk.forEach(function(l,i){if(i)lp.appendChild(document.createTextNode(' · '));lp.appendChild(h('a',{href:l\[1\],target:'\_blank',rel:'noopener noreferrer',text:l\[0\]}));});  
      card.appendChild(lp);  
    }  
    if(c.cs)card.appendChild(h('div',{cls:'banner info'},h('b',{text:'Coba sendiri: '}),c.cs));  
    box.appendChild(card);  
  }  
  function belItem(c,locked,n){  
    var b=h('button',{type:'button',cls:'bel-item'+(locked?' lock':''),'data-bel-open':c.id},  
      h('span',{cls:'bel-n',text:String(n)}),  
      h('span',{cls:'bel-tx'},h('b',{text:c.t}),h('small',{cls:'muted',text:c.q&\&c.id.indexOf('l1-')===0?'"'+c.q+'"':c.in\_.slice(0,90)+(c.in\_.length\>90?'...':'')})));  
    if(locked)b.disabled=true;else b.addEventListener('click',function(){belOpen=c.id;renderBel();window.scrollTo(0,0);});  
    return b;  
  }  
  function renderBel(){  
    var box=\$('\#bel');if(\!box)return;box.textContent='';  
    if(belOpen){  
      var c=belFind(belOpen);  
      if(\!c){belOpen='';}  
      else{  
        box.appendChild(backBtn('Daftar kartu',function(){belOpen='';renderBel();}));  
        if(belLvOf(c.id)\>1&&\!belUnlocked()){belOpen='';renderBel();return;}  
        belDetail(box,c);  
        var all=belAll(),i=all.indexOf(c),nx=all\[i+1\];  
        if(nx&&(belLvOf(nx.id)===belLvOf(c.id)\|\|belUnlocked())){  
          var nb=h('button',{type:'button',cls:'btn quiet',id:'bBelNext',text:'Kartu berikutnya'});  
          nb.addEventListener('click',function(){belOpen=nx.id;renderBel();window.scrollTo(0,0);});  
          box.appendChild(nb);  
        }  
        return;  
      }  
    }  
    box.appendChild(h('div',{cls:'card'},h('h3',{text:'Belajar kopi'}),h('p',{cls:'small muted',text:'Tujuannya paham dasarnya, lalu menjawab tamu dengan kata sendiri. Menjawab "aku belum tahu pasti, nanti aku cek" itu jawaban yang profesional. Mengarang itu yang tidak.'})));  
    var g1=h('div',{cls:'card'},h('h3',{text:'Level 1 · Fondasi'}),h('p',{cls:'small muted',text:'Delapan kartu, masing-masing kurang dari satu menit.'}));  
    BEL.l1.forEach(function(c,i){g1.appendChild(belItem(c,false,i+1));});  
    box.appendChild(g1);  
    var un=belUnlocked();  
    var g2=h('div',{cls:'card',id:'belL2'},h('h3',{text:'Level 2 · Mekanisme proses'}));  
    if(\!un)g2.appendChild(h('p',{cls:'small muted',id:'belLock',text:'Dibuka head untuk yang sudah membaca Level 1\. Tanya head kalau kamu mau lanjut.'}));  
    BEL.l2.forEach(function(c,i){g2.appendChild(belItem(c,\!un,i+1));});  
    box.appendChild(g2);  
    var g3=h('div',{cls:'card',id:'belL3'},h('h3',{text:'Level 3 · Angka dan alat ukur'}));  
    if(\!un)g3.appendChild(h('p',{cls:'small muted',text:'Dibuka bersama Level 2.'}));  
    BEL.l3.forEach(function(c,i){g3.appendChild(belItem(c,\!un,i+1));});  
    box.appendChild(g3);  
    if(un){  
      var gk=h('div',{cls:'card',id:'belK'},h('h3',{text:'Klaim yang sering didengar dari tamu'}));  
      BEL.k.forEach(function(m){  
        var r=h('div',{cls:'bel-myth'},h('b',{text:m.c}));  
        m.ps.forEach(function(t){r.appendChild(h('p',{cls:'small',text:t}));});  
        r.appendChild(h('p',{cls:'small bel-v'+(m.ok?' ok':''),text:m.v}));  
        gk.appendChild(r);  
      });  
      box.appendChild(gk);  
    }  
  }  
  /\* satu kartu Level 1 per hari muncul di Beranda, bukan hanya di menu \*/  
  function belToday(){  
    var n=Math.floor(parse(today()).getTime()/864e5)%BEL.l1.length,c=BEL.l1\[n\];  
    var card=h('div',{cls:'card bel-today',id:'belToday'});  
    card.appendChild(h('p',{cls:'eyebrow',text:'Kartu belajar hari ini'}));  
    card.appendChild(h('b',{text:c.t}));  
    card.appendChild(h('p',{cls:'small muted',text:'Kalau tamu tanya: "'+c.q+'"'}));  
    var bt=h('button',{type:'button',cls:'btn quiet',id:'bBelToday',text:'Baca kartunya'});  
    bt.addEventListener('click',function(){belOpen=c.id;goTab('bel');});  
    card.appendChild(bt);  
    return card;  
  }  
  backHooks.push(function(){if(curTab==='bel'&\&belOpen){belOpen='';renderBel();return true;}return false;});

  /\* \---------- Paket C: nomor versi, pita versi lama, pita offline lama \---------- \*/  
  function verRec(){var z=S.kn.z\_bv;return z&\&typeof z.b==='number'?z.b:0;}  
  /\* z\_bv di data bersama \= nomor build tertinggi yang pernah membuka data. HP dengan build lebih rendah melihat pita. Hanya efektif di HP yang sudah memakai build ini ke atas. \*/  
  function verCheck(){  
    var bar=\$('\#verBar');if(\!bar)return;  
    if(\!SYNC\|\|SIM\|\|\!synced)return;  
    var rec=verRec();  
    if(rec\>BUILD\_N){bar.textContent='Ada versi app yang lebih baru dari yang terbuka di HP ini. Tutup app lalu buka lagi lewat QR atau link, supaya tidak menimpa catatan teman.';bar.hidden=false;}  
    else{bar.hidden=true;if(rec\<BUILD\_N)setKn('z\_bv',{b:BUILD\_N});}  
  }  
  function offCheck(){  
    var bar=\$('\#offBar');if(\!bar)return;  
    if(SYNC&&\!SIM&\&syncOff&\&offSince&\&Date.now()-offSince\>10\*60000){  
      var d=new Date(offSince);  
      bar.textContent='Belum tersambung ke server sejak '+pad(d.getHours())+'.'+pad(d.getMinutes())+'. Isianmu tersimpan di HP ini dan akan digabung otomatis saat tersambung. Jangan hapus data browser dulu.';  
      bar.hidden=false;  
    }else bar.hidden=true;  
  }  
  function svTxt(){if(\!SYNC)return ' (tanpa server)';if(SVER===null)return ' · server: belum menjawab';if(SVER\>=BUILD\_SV)return ' · server: sudah Paket D';return ' · server: masih versi lama (belum dipasang Paket D)';}  
  function verTag(){var v=\$('\#verLine');if(v)v.textContent='Versi '+BUILD\_L+svTxt();}  
  verTag();

  /\* \================= SOP (buku saku) \=================  
     Isi awal dibuat dari checklist (DEF\_SOP). Perubahan disimpan di S.kn\['s\_\<id\>'\] (ubahan atas isi awal, atau SOP tambahan). \*/  
  var spQ='',spBg='',spOpen='',spEdit=false,spNew=null;  
  function sopMerge(d,ov){  
    if(\!ov\|\|ov.rs)return {id:d.id,t:d.t,bg:d.bg,tj:'',ik:'',st:d.st,off:0,def:1,mod:0};  
    return {id:d.id,t:ov.t\|\|d.t,bg:ov.bg\|\|d.bg,tj:ov.tj\|\|'',ik:ov.ik\|\|'',st:ov.st\|\|\[\],off:ov.off?1:0,def:1,mod:1};  
  }  
  function sopList(inclOff){  
    var out=\[\],ids={};  
    DEF\_SOP.forEach(function(d,i){ids\[d.id\]=1;var it=sopMerge(d,S.kn\['s\_'+d.id\]);it.od=i;out.push(it);});  
    Object.keys(S.kn).filter(function(k){return k.indexOf('s\_')===0&&\!ids\[k.slice(2)\];}).forEach(function(k){  
      var ov=S.kn\[k\];if(\!ov\|\|ov.rs)return;  
      out.push({id:k.slice(2),t:ov.t,bg:ov.bg,tj:ov.tj,ik:ov.ik,st:ov.st,off:ov.off?1:0,def:0,mod:1,od:1000+(ov.od\|\|0)});  
    });  
    out.sort(function(a,b){return (a.od-b.od)\|\|(a.t\<b.t?-1:a.t\>b.t?1:0);});  
    return inclOff?out:out.filter(function(x){return \!x.off;});  
  }  
  function sopOf(id){  
    if(spNew&\&spNew.id===id)return spNew;  
    var l=sopList(true);for(var i=0;i\<l.length;i++)if(l\[i\].id===id)return l\[i\];return null;  
  }  
  function sopParse(t){  
    var st=\[\],g='';  
    String(t\|\|'').split('\\n').forEach(function(l){  
      l=l.trim();if(\!l)return;  
      if(l.indexOf('\#\# ')===0){g=l.slice(3).trim();return;}  
      l=l.replace(/^\[-\*•\]\\s+(\\\[\[ xX\]\\\]\\s\*)?/,'');  
      var i=l.indexOf(' — '),x=i\>=0?l.slice(0,i):l,hh=i\>=0?l.slice(i+3):'';  
      if(x.trim())st.push({x:x.trim(),h:hh.trim(),g:g});  
    });  
    return st;  
  }  
  function sopText(st){  
    var o=\[\],g=null;  
    (st\|\|\[\]).forEach(function(s){if(s.g\!==g){g=s.g;if(g)o.push('\#\# '+g);}o.push(s.x+(s.h?' — '+s.h:''));});  
    return o.join('\\n');  
  }  
  function sopSave(cur,patch){  
    var f={t:cur.t,bg:cur.bg,tj:cur.tj,ik:cur.ik,st:cur.st,off:cur.off?1:0,rs:0,od:cur.od\|\|0};  
    for(var k in patch)if(own(patch,k))f\[k\]=patch\[k\];  
    return setKn('s\_'+cur.id,f);  
  }  
  function sopCount(it){return (it.st\|\|\[\]).length;}  
  function sopBgLabel(b){return SOPBGI\[b\]\|\|'Lainnya';}

  var sopSub='teknis';  
  function sopChips(box){  
    var row=h('div',{cls:'chips ps-sub',id:'sopSub'});  
    \[\['rm','Resep menu'\],\['kp','Knowledge produk'\],\['teknis','SOP teknis'\]\].forEach(function(it){  
      var b=h('button',{type:'button','data-sub':it\[0\],'aria-pressed':it\[0\]===sopSub?'true':'false'},it\[1\]);  
      b.addEventListener('click',function(){sopSub=it\[0\];stdTy='';renderSop();window.scrollTo(0,0);});row.appendChild(b);  
    });  
    box.appendChild(row);  
  }  
  function renderSop(){  
    var box=\$('\#sop');box.textContent='';  
    var ed=canEditKopi();  
    var cur=spOpen?sopOf(spOpen):null;  
    if(spOpen&&\!cur){spOpen='';spEdit=false;spNew=null;}  
    if(\!cur\|\|sopSub\!=='teknis')sopChips(box);  
    if(sopSub\!=='teknis'){renderStdList(box,sopSub);return;}  
    box.appendChild(h('p',{cls:'small muted sp-head',text:'Buku saku: tujuan, tanda selesai, dan langkah tiap pekerjaan.'}));  
    if(cur){if(spEdit&\&ed)sopForm(box,cur);else sopDetail(box,cur,ed);return;}  
    var all=sopList(ed);  
    var q=h('input',{type:'search',id:'spQ',placeholder:'Cari SOP atau langkah',autocomplete:'off',maxlength:'60','aria-label':'Cari SOP'});q.value=spQ;  
    box.appendChild(h('label',{cls:'f'},q));  
    var chipBox=h('div',{cls:'chips',id:'spChips'});box.appendChild(chipBox);  
    var list=h('div',{cls:'sp-list',id:'spList'});box.appendChild(list);  
    function match(it){  
      if(spBg&\&it.bg\!==spBg)return false;  
      var s=spQ.trim().toLowerCase();if(\!s)return true;  
      if((it.t+' '+it.tj+' '+it.ik).toLowerCase().indexOf(s)\>=0)return true;  
      return (it.st\|\|\[\]).some(function(x){return (x.x+' '+x.h).toLowerCase().indexOf(s)\>=0;});  
    }  
    function drawChips(){  
      chipBox.textContent='';  
      var cnt={};all.forEach(function(it){cnt\[it.bg\]=(cnt\[it.bg\]\|\|0)+1;});  
      var items=\[\['','Semua ('+all.length+')'\]\];  
      SOPBG.forEach(function(b){if(cnt\[b\[0\]\])items.push(\[b\[0\],b\[1\]+' ('+cnt\[b\[0\]\]+')'\]);});  
      items.forEach(function(it){  
        var b=h('button',{type:'button','aria-pressed':spBg===it\[0\]?'true':'false','data-bg':it\[0\],text:it\[1\]});  
        b.addEventListener('click',function(){spBg=it\[0\];drawChips();drawList();});chipBox.appendChild(b);  
      });  
    }  
    function drawList(){  
      list.textContent='';  
      var rows=all.filter(match);  
      if(\!rows.length)list.appendChild(h('p',{cls:'small muted',id:'spNone',text:all.length?'Tidak ada SOP yang cocok.':'Belum ada SOP.'}));  
      rows.forEach(function(it){  
        var b=h('button',{type:'button',cls:'sp-card'+(it.off?' off':''),'data-id':it.id});  
        b.appendChild(h('b',{text:it.t}));  
        b.appendChild(h('small',{text:sopBgLabel(it.bg)+' · '+sopCount(it)+' langkah'+(it.off?' · disembunyikan':'')}));  
        b.appendChild(h('span',{cls:it.tj?'':'muted',text:it.tj\|\|'Tujuan belum diisi'}));  
        b.addEventListener('click',function(){spOpen=it.id;spEdit=false;renderSop();window.scrollTo(0,0);});  
        list.appendChild(b);  
      });  
    }  
    q.addEventListener('input',function(){spQ=q.value;drawList();});  
    drawChips();drawList();  
    if(ed){  
      var nb=h('button',{type:'button',cls:'btn',id:'bSpNew',text:'SOP baru'});  
      nb.addEventListener('click',function(){  
        var mx=0;sopList(true).forEach(function(x){if(\!x.def&\&x.od\>mx)mx=x.od;});  
        spNew={id:'x'+now().toString(36),t:'',bg:spBg\|\|'ot',tj:'',ik:'',st:\[\],off:0,def:0,mod:0,od:mx+1,isNew:1};  
        spOpen=spNew.id;spEdit=true;renderSop();window.scrollTo(0,0);  
      });  
      box.appendChild(nb);  
    }  
  }

  function sopDetail(box,it,ed){  
    var back=h('button',{type:'button',cls:'btn quiet',id:'bSpBack',text:'← Daftar SOP'});  
    back.addEventListener('click',function(){spOpen='';spEdit=false;spNew=null;renderSop();window.scrollTo(0,0);});  
    box.appendChild(back);  
    var card=h('div',{cls:'card sp-det',id:'spDet'});  
    card.appendChild(h('h3',{text:it.t}));  
    card.appendChild(h('p',{cls:'small muted',text:sopBgLabel(it.bg)+' · '+sopCount(it)+' langkah'+(it.mod&\&it.def?' · sudah diubah dari isi awal':'')+(it.off?' · disembunyikan':'')}));  
    function sec(label,val,id){  
      var s=h('div',{cls:'sp-sec',id:id});  
      s.appendChild(h('b',{text:label}));  
      s.appendChild(h('p',{cls:val?'':'muted',text:val\|\|(ed?'Belum diisi. Ketuk Ubah untuk mengisi.':'Belum diisi.')}));  
      card.appendChild(s);  
    }  
    sec('Tujuan',it.tj,'spTj');sec('Selesai kalau',it.ik,'spIk');  
    var ls=h('div',{cls:'sp-sec'});ls.appendChild(h('b',{text:'Langkah ('+sopCount(it)+')'}));  
    var g=null,n=0;  
    (it.st\|\|\[\]).forEach(function(s){  
      if(s.g\!==g){g=s.g;if(g)ls.appendChild(h('h4',{cls:'sp-g',text:g}));}  
      n++;  
      ls.appendChild(h('div',{cls:'sp-st'},h('i',{text:String(n)}),h('span',null,s.x,s.h?h('small',{text:s.h}):null)));  
    });  
    if(\!n)ls.appendChild(h('p',{cls:'muted',text:'Belum ada langkah.'}));  
    card.appendChild(ls);  
    box.appendChild(card);  
    if(ed){  
      var eb=h('button',{type:'button',cls:'btn',id:'bSpEdit',text:'Ubah'});  
      eb.addEventListener('click',function(){spEdit=true;renderSop();window.scrollTo(0,0);});  
      box.appendChild(eb);  
    }  
  }

  function sopForm(box,it){  
    var back=h('button',{type:'button',cls:'btn quiet',id:'bSpCancel',text:it.isNew?'← Batal':'← Batal ubah'});  
    back.addEventListener('click',function(){spEdit=false;if(it.isNew){spNew=null;spOpen='';}renderSop();window.scrollTo(0,0);});  
    box.appendChild(back);  
    var card=h('div',{cls:'card',id:'spForm'});  
    card.appendChild(h('h3',{text:it.isNew?'SOP baru':'Ubah SOP'}));  
    var iT=txtIn(it.t,'Judul, mis. Bar · Opening',70,'spT');  
    var sB=selIn(SOPBG.map(function(b){return \[b\[0\],b\[1\]\];}),it.bg,'spBgSel');  
    var aTj=txtArea(it.tj,'Untuk apa pekerjaan ini dilakukan',300,'spTjIn');aTj.rows=3;  
    var aIk=txtArea(it.ik,'Apa yang terlihat kalau sudah benar',400,'spIkIn');aIk.rows=3;  
    var aSt=txtArea(sopText(it.st),'Satu langkah per baris',9000,'spSt');aSt.rows=16;  
    card.appendChild(fld('Judul',iT));card.appendChild(fld('Bagan',sB));  
    card.appendChild(fld('Tujuan',aTj));card.appendChild(fld('Selesai kalau',aIk));  
    card.appendChild(fld('Langkah',aSt));  
    card.appendChild(h('p',{cls:'small muted',text:'Satu langkah per baris. Tulis panduan setelah tanda " — ". Baris yang diawali \#\# menjadi judul kelompok.'}));  
    var msg=h('p',{cls:'small',id:'spMsg',style:'color:var(--miss)'});card.appendChild(msg);  
    var row=h('div',{cls:'btnrow'});  
    var sv=h('button',{type:'button',cls:'btn',id:'bSpSave',text:'Simpan'});  
    sv.addEventListener('click',function(){  
      var t=iT.value.trim();if(\!t){msg.textContent='Judul wajib diisi.';return;}  
      var f={t:t,bg:sB.value,tj:aTj.value.trim(),ik:aIk.value.trim(),st:sopParse(aSt.value)};  
      var r=sopSave(it,f);if(\!r){msg.textContent='Tidak bisa disimpan. Cek isian.';return;}  
      spNew=null;spEdit=false;spOpen=it.id;renderSop();window.scrollTo(0,0);  
    });  
    row.appendChild(sv);  
    if(\!it.isNew){  
      var of=h('button',{type:'button',cls:'btn quiet',id:'bSpOff',text:it.off?'Tampilkan lagi':'Sembunyikan'});  
      of.addEventListener('click',function(){sopSave(it,{off:it.off?0:1});spEdit=false;renderSop();});  
      row.appendChild(of);  
    }  
    if(it.def&\&it.mod){  
      var rs=h('button',{type:'button',cls:'btn quiet',id:'bSpRst',text:'Kembalikan ke isi awal'});  
      rs.addEventListener('click',function(){setKn('s\_'+it.id,{rs:1});spEdit=false;renderSop();});  
      row.appendChild(rs);  
    }  
    card.appendChild(row);  
    box.appendChild(card);  
  }

  /\* \================= INFO STOK \=================  
     Stok bahan prepare (extract dan sejenisnya) di KULKAS PREPARE, diisi tiap closing pagi dan closing malam.  
     Kulkas operasional tidak dihitung. Disimpan di S.kn\['x\_\<tanggal\>\_\<cp\|cl\>'\]. Prepare rinci juga dicatat di sini, bukan di Checklist. \*/  
  var skSt='',skDraft={},skTouched=false;  
  function skId(D,st){return 'x\_'+D+'\_'+st;}  
  function skOf(D,st){return S.kn\[skId(D,st)\]\|\|null;}  
  function skAuto(){return nowBiz()\<minOf('15:00')?'cp':'cl';}  
  function skLabel(st){return st==='cp'?'Closing pagi':'Closing malam';}  
  /\* entri terbaru lebih dulu: tanggal, lalu closing malam sebelum closing pagi \*/  
  function skRecent(n){  
    var out=\[\];Object.keys(S.kn).forEach(function(k){if(k.indexOf('x\_')===0){var e=S.kn\[k\];out.push({id:k,e:e});}});  
    out.sort(function(a,b){return a.e.d\<b.e.d?1:a.e.d\>b.e.d?-1:(a.e.st===b.e.st?0:(a.e.st==='cl'?-1:1));});  
    return out.slice(0,n);  
  }  
  function skLine(e){  
    var parts=\[\],hab=\[\];  
    PREPS().forEach(function(p){if(\!own(e.v,p.id))return;if(e.v\[p.id\]===0)hab.push(p.n);else parts.push(p.n+' '+e.v\[p.id\]);});  
    return {ada:parts,habis:hab};  
  }  
  function skHandover(day,sh){return skOf(day,sh==='pg'?'cp':'cl');}  
  function skBackBtn(box){  
    var b=h('button',{type:'button',cls:'btn quiet back',id:'bStokBack',text:'← '+navLabel(backTarget())});  
    b.addEventListener('click',goBack);box.appendChild(b);  
  }  
  var skSetupOpen=false;  
  /\* editor bahan: nama, jenis (prepare atau tambahan), satuan, minimum, hari target. Dipakai di Info stok (head, admin) dan Perencana \*/  
  function prepEditor(host,afterSave){  
    var rows=PREPS().map(function(p){return {id:p.id,n:p.n,dy:p.dy\|\|'',mn:p.mn\|\|0,un:p.un\|\|'',ex:p.ex?1:0,sk:p.sk\|\|'',sh:p.sh\|\|0};});  
    var wrap=h('div',{cls:'panel',style:'gap:10px'}),msg=h('p',{cls:'small',id:'ppMsg',style:'color:var(--miss)'});  
    function draw(){  
      wrap.textContent='';  
      rows.forEach(function(r,i){  
        var card=h('div',{cls:'card','data-pr':String(i)});  
        var ni=h('input',{type:'text',maxlength:'40',value:r.n,'data-pn':String(i),'aria-label':'Nama bahan'});  
        ni.addEventListener('input',function(){r.n=ni.value;});  
        card.appendChild(h('label',{cls:'f'},'Nama bahan',ni));  
        var kind=h('div',{cls:'chips'});  
        \[\[0,'Prepare (dibuat sendiri)'\],\[1,'Bahan tambahan'\]\].forEach(function(k){  
          var b=h('button',{type:'button','aria-pressed':r.ex===k\[0\]?'true':'false','data-kind':String(k\[0\]),text:k\[1\]});  
          b.addEventListener('click',function(){r.ex=k\[0\];draw();});kind.appendChild(b);  
        });  
        card.appendChild(h('p',{cls:'small muted',text:'Jenis'}));card.appendChild(kind);  
        var un=h('input',{type:'text',maxlength:'12',placeholder:'batch',value:r.un,'data-pu':String(i),'aria-label':'Satuan'});  
        un.addEventListener('input',function(){r.un=un.value;});  
        var mn=h('input',{type:'number',inputmode:'numeric',min:'0',max:'99',step:'1',placeholder:'0',value:r.mn?String(r.mn):'','data-pm':String(i),'aria-label':'Minimum'});  
        mn.addEventListener('input',function(){r.mn=Math.max(0,Math.min(99,parseInt(mn.value,10)\|\|0));});  
        card.appendChild(h('div',{cls:'sk-set'},h('label',{cls:'f'},'Satuan',un),h('label',{cls:'f'},'Minimum (kosong \= tanpa)',mn)));  
        if(\!r.ex){  
          var sk=h('input',{type:'text',maxlength:'20',placeholder:prepSku(r),value:r.sk,'data-psk':String(i),'aria-label':'Kode SKU'});sk.addEventListener('input',function(){r.sk=sk.value;});  
          var shI=h('input',{type:'number',inputmode:'numeric',min:'0',max:'365',placeholder:'0',value:r.sh?String(r.sh):'','data-psh':String(i),'aria-label':'Umur simpan hari'});shI.addEventListener('input',function(){r.sh=Math.max(0,Math.min(365,Math.round(+shI.value)\|\|0));});  
          card.appendChild(h('div',{cls:'sk-set'},h('label',{cls:'f'},'Kode SKU label',sk),h('label',{cls:'f'},'Umur simpan (hari)',shI)));  
          card.appendChild(h('p',{cls:'small muted',text:'Hari target jam 10.00'}));  
          var dr=h('div',{cls:'chips'});  
          \[1,2,3,4,5,6,0\].forEach(function(d){  
            var on=r.dy.indexOf(String(d))\>=0,b=h('button',{type:'button','aria-pressed':on?'true':'false',text:HARI\[d\].slice(0,3)});  
            b.addEventListener('click',function(){var has=r.dy.indexOf(String(d))\>=0;r.dy=has?r.dy.replace(String(d),''):r.dy+String(d);b.setAttribute('aria-pressed',has?'false':'true');});dr.appendChild(b);  
          });  
          card.appendChild(dr);  
        }  
        var rm=h('button',{type:'button',cls:'btn quiet','data-pdel':String(i),text:'Hapus bahan'});rm.addEventListener('click',function(){rows.splice(i,1);draw();});  
        card.appendChild(rm);wrap.appendChild(card);  
      });  
    }  
    draw();host.appendChild(wrap);  
    var adP=h('button',{type:'button',cls:'btn ghost',id:'ppAddRow',text:'+ Tambah bahan prepare'});  
    adP.addEventListener('click',function(){rows.push({id:'p'+idn(),n:'',dy:'',mn:0,un:'',ex:0,sk:'',sh:0});draw();});  
    var adE=h('button',{type:'button',cls:'btn ghost',id:'ppAddExtra',text:'+ Tambah bahan tambahan'});  
    adE.addEventListener('click',function(){rows.push({id:'p'+idn(),n:'',dy:'',mn:0,un:'',ex:1,sk:'',sh:0});draw();});  
    host.appendChild(h('div',{cls:'btnrow'},adP,adE));  
    var inf=h('span',{cls:'small muted',id:'ppInf'});  
    var sv=h('button',{type:'button',cls:'btn',id:'ppSave',text:'Simpan daftar bahan'});  
    sv.addEventListener('click',function(){  
      var out=rows.filter(function(r){return r.n.trim();}).map(function(r){return {id:r.id,n:r.n.trim(),dy:r.ex?'':r.dy,mn:r.mn\|\|0,un:(r.un\|\|'').trim(),ex:r.ex?1:0,sk:r.ex?'':(r.sk\|\|'').trim(),sh:r.ex?0:(r.sh\|\|0)};});  
      if(\!out.length){msg.textContent='Isi minimal satu bahan.';return;}  
      var seen={},dup='';out.forEach(function(r){var k=r.n.toLowerCase();if(seen\[k\])dup=r.n;seen\[k\]=1;});  
      if(dup){msg.textContent='Nama bahan kembar: '+dup+'. Pakai nama yang beda.';return;}  
      msg.textContent='';setCfg({prep:out});inf.textContent='Tersimpan';afterSave();var i2=\$('\#ppInf');if(i2)i2.textContent='Tersimpan';  
    });  
    host.appendChild(msg);host.appendChild(h('div',{cls:'btnrow'},sv,inf));  
  }  
  /\* kartu kebutuhan: apa yang perlu dibuat atau disiapkan sekarang, dari stok closing yang jadi dasar shift ini \*/  
  function skNeedCard(box,D){  
    var sh=skNowSh(),feed=skFor(D,sh);  
    var card=h('div',{cls:'card',id:'skNeed'});  
    card.appendChild(h('div',{cls:'who'},h('h3',{text:sh==='pg'?'Perlu dibuat pagi ini':'Perlu dibuat sore ini'}),feed?h('span',{cls:'st '+(skNeeds(feed).length?'ajukan':'setuju'),text:skNeeds(feed).length?skNeeds(feed).length+' bahan':'aman'}):h('span',{cls:'st ajukan',text:'belum ada data'})));  
    if(\!feed){  
      card.appendChild(h('p',{cls:'small muted',id:'skNeedNone',text:'Stok '+(sh==='pg'?'closing malam kemarin':'closing pagi')+' belum diisi, jadi kebutuhan belum bisa dihitung.'}));  
      box.appendChild(card);return;  
    }  
    card.appendChild(h('p',{cls:'small muted',id:'skNeedSrc',text:'Dari '+skLabel(feed.st).toLowerCase()+' '+fmtShort(feed.d)+', diisi '+nameOf(feed.b)+' jam '+(feed.a\|\|'').replace(':','.')}));  
    var nd=skNeeds(feed),noMin=\!PREPS().some(function(p){return p.mn\>0;});  
    function group(title,list,key){  
      if(\!list.length)return;  
      card.appendChild(h('p',{cls:'small sk-gh',text:title}));  
      list.forEach(function(x){  
        card.appendChild(h('div',{cls:'sk-need '+(x.habis?'r':'o'),'data-need':x.id},  
          h('span',{cls:'sk-n'},h('b',{text:x.n}),h('small',{text:'stok '+x.v+(x.mn?' · minimum '+x.mn:' · tanpa minimum')+' '+x.un})),  
          h('b',{cls:'sk-q',text:x.habis?(x.need\>0?'habis, kurang '+x.need+' '+x.un:'habis'):'kurang '+x.need+' '+x.un})));  
      });  
    }  
    group('Perlu dibuat',nd.filter(function(x){return \!x.ex;}));  
    group('Bahan tambahan perlu disiapkan',nd.filter(function(x){return x.ex;}));  
    if(\!nd.length)card.appendChild(h('p',{cls:'small',id:'skNeedOk',text:noMin?'Belum ada minimum yang diisi. Head atau admin bisa mengisinya di "Atur bahan dan minimum" di bawah.':'Semua bahan berada di atas minimum.'}));  
    box.appendChild(card);  
  }  
  function psChips(box){  
    var subs=\[{id:'sisa',label:'Sisa stok'}\];  
    SUPS().forEach(function(u){subs.push({id:'sup:'+u.id,label:u.k\|\|u.n});});  
    subs.push({id:'prepare',label:'Prepare'});subs.push({id:'resep',label:'Resep prepare'});  
    if(\!subs.some(function(x){return x.id===psSub;}))psSub='sisa';  
    var row=h('div',{cls:'chips ps-sub',id:'psSub'});  
    subs.forEach(function(it){  
      var b=h('button',{type:'button','data-sub':it.id,'aria-pressed':it.id===psSub?'true':'false'},it.label);  
      b.addEventListener('click',function(){psSub=it.id;renderStok();window.scrollTo(0,0);});row.appendChild(b);  
    });  
    box.appendChild(row);  
  }  
  function renderStok(){  
    var box=\$('\#stok');box.textContent='';  
    var D=today();  
    skBackBtn(box);  
    psChips(box);  
    if(psSub==='prepare'){hoOpen.prep=true;renderPrepare(box,D);}  
    else if(psSub==='resep')renderStdList(box,'pp');  
    else if(psSub.indexOf('sup:')===0){  
      var u=null;SUPS().forEach(function(x){if(x.id===psSub.slice(4))u=x;});  
      if(u)renderSupPage(box,u);else{psSub='sisa';renderStokSisa(box,D);}  
    }  
    else renderStokSisa(box,D);  
  }  
  function renderStokSisa(box,D){  
    skNeedCard(box,D);  
    box.appendChild(h('details',{cls:'fold sk-head',id:'skRule'},h('summary',{text:'Cara mengisi stok'}),h('p',{cls:'small muted',text:'Isi stok bahan prepare yang ada di kulkas prepare, berapa batch tiap bahan. Kulkas operasional tidak dihitung. Isi tiap closing pagi dan closing malam.'})));  
    if(\!skSt)skSt=skAuto();  
    var cur=skOf(D,skSt);  
    if(\!skTouched){skDraft={};if(cur)Object.keys(cur.v).forEach(function(k){skDraft\[k\]=String(cur.v\[k\]);});}  
    box.appendChild(chipsRow(\[{id:'cp',label:'Closing pagi'},{id:'cl',label:'Closing malam'}\],skSt,function(id){skSt=id;skTouched=false;renderStok();}));  
    var card=h('div',{cls:'card',id:'skForm'});  
    card.appendChild(h('div',{cls:'who'},h('h3',{text:'Stok '+skLabel(skSt).toLowerCase()+' · '+fmtShort(D)}),cur?h('span',{cls:'st setuju',text:'tersimpan'}):h('span',{cls:'st ajukan',text:'belum diisi'})));  
    if(cur)card.appendChild(h('p',{cls:'small muted',id:'skBy',text:'Terakhir oleh '+nameOf(cur.b)+' jam '+(cur.a\|\|'').replace(':','.')}));  
    var items=PREPS();  
    var inputs={};  
    var hasEx=items.some(function(p){return p.ex;});  
    function addRow(p){  
      var row=h('div',{cls:'sk-row','data-it':p.id}),un=prepUn(p);  
      var inp=h('input',{type:'number',inputmode:'numeric',min:'0',max:'99',step:'1',placeholder:'0','aria-label':un+' '+p.n,'data-it':p.id});  
      inp.value=own(skDraft,p.id)?skDraft\[p.id\]:'';  
      var minus=h('button',{type:'button',cls:'sk-b','aria-label':'Kurangi '+p.n,text:'−'}),plus=h('button',{type:'button',cls:'sk-b','aria-label':'Tambah '+p.n,text:'+'});  
      var hint=h('small',{cls:'sk-hint','data-hint':p.id});  
      function upd(){  
        var v=parseInt(inp.value,10),mn=p.mn\|\|0;  
        if(mn\>0&&\!isNaN(v)&\&v\<mn){hint.textContent='Minimum '+mn+' '+un+', kurang '+(mn-v);hint.className='sk-hint low';}  
        else{hint.textContent=mn\>0?'Minimum '+mn+' '+un:'Satuan: '+un;hint.className='sk-hint';}  
      }  
      function set(v){skDraft\[p.id\]=String(Math.max(0,Math.min(99,v)));skTouched=true;inp.value=skDraft\[p.id\];upd();gate();}  
      minus.addEventListener('click',function(){set((parseInt(inp.value,10)\|\|0)-1);});  
      plus.addEventListener('click',function(){set((parseInt(inp.value,10)\|\|0)+1);});  
      inp.addEventListener('input',function(){skDraft\[p.id\]=inp.value;skTouched=true;upd();gate();});  
      row.append(h('span',{cls:'sk-n'},h('b',{text:p.n}),hint),h('div',{cls:'sk-c'},minus,inp,plus));  
      upd();inputs\[p.id\]=inp;card.appendChild(row);  
    }  
    if(hasEx)card.appendChild(h('p',{cls:'small sk-gh',text:'Bahan prepare'}));  
    items.filter(function(p){return \!p.ex;}).forEach(addRow);  
    if(hasEx){card.appendChild(h('p',{cls:'small sk-gh',text:'Bahan tambahan'}));items.filter(function(p){return p.ex;}).forEach(addRow);}  
    var nt=h('textarea',{maxlength:'300',id:'skNt',placeholder:'Catatan (opsional), mis. batch tua, hampir basi'});nt.value=cur?cur.nt:'';  
    card.appendChild(h('label',{cls:'f'},'Catatan',nt));  
    var msg=h('p',{cls:'small',id:'skMsg',style:'color:var(--miss)'});card.appendChild(msg);  
    var sv=h('button',{type:'button',cls:'btn',id:'bSkSave',text:cur?'Simpan perubahan':'Simpan stok'});  
    function missing(){return items.filter(function(p){var v=skDraft\[p.id\];return v===undefined\|\|v===''\|\|isNaN(parseInt(v,10))\|\|parseInt(v,10)\<0;});}  
    function gate(){var m=missing();msg.textContent=m.length?m.length+' bahan belum diisi. Isi 0 kalau habis.':'';sv.disabled=m.length\>0;}  
    sv.addEventListener('click',function(){  
      if(missing().length){gate();return;}  
      var v={};items.forEach(function(p){v\[p.id\]=Math.max(0,Math.min(99,parseInt(skDraft\[p.id\],10)\|\|0));});  
      var r=skSave(D,skSt,v,nt.value);if(\!r){msg.textContent='Tidak bisa disimpan. Cek isian.';return;}  
      skTouched=false;renderStok();  
    });  
    card.appendChild(sv);gate();  
    box.appendChild(card);  
    /\* atur bahan dan minimum: head dan admin \*/  
    if(me&&(isHead(me)\|\|me.ad)){  
      var sf=h('details',{cls:'fold',id:'skSetup'},h('summary',{text:'Atur bahan dan minimum'}));  
      sf.open=skSetupOpen;sf.addEventListener('toggle',function(){skSetupOpen=sf.open;});  
      sf.appendChild(h('p',{cls:'small muted',text:'Isi minimum tiap bahan. Kalau stok closing di bawah minimum, kekurangannya muncul sebagai "perlu dibuat" untuk shift berikutnya. Bahan tambahan adalah bahan di luar prepare buatan sendiri.'}));  
      prepEditor(sf,function(){renderStok();});  
      box.appendChild(sf);  
    }  
    /\* dasbor stok untuk semua staf \*/  
    var rc=skRecent(4);  
    var dc=h('div',{cls:'card',id:'skDash'});dc.appendChild(h('h3',{text:'Stok terakhir'}));  
    if(\!rc.length)dc.appendChild(h('p',{cls:'small muted',text:'Belum ada stok yang dicatat.'}));  
    rc.forEach(function(x){  
      var e=x.e,ln=skLine(e),blk=h('div',{cls:'sk-last'});  
      blk.appendChild(h('p',{cls:'small'},h('b',{text:skLabel(e.st)+' · '+fmtShort(e.d)}),' · '+nameOf(e.b)+' '+(e.a\|\|'').replace(':','.')));  
      if(ln.habis.length)blk.appendChild(h('p',{cls:'small sk-out',text:'Habis: '+ln.habis.join(', ')}));  
      var nl=skNeeds(e).filter(function(x){return \!x.habis;});  
      if(nl.length)blk.appendChild(h('p',{cls:'small sk-low',text:'Di bawah minimum: '+nl.map(skNeedText).join(', ')}));  
      blk.appendChild(h('p',{cls:'small muted',text:ln.ada.length?ln.ada.join(' · '):'Semua bahan 0.'}));  
      if(e.nt)blk.appendChild(h('p',{cls:'small note',text:e.nt}));  
      dc.appendChild(blk);  
    });  
    box.appendChild(dc);  
  }  
  function skSave(D,st,v,nt){return setKn(skId(D,st),{d:D,st:st,v:v,b:me.id,a:clockT(),nt:nt\|\|''});}

  /\* \================= BUKU STOK SUPPLIER (pastry, tiramisu, dan supplier lain) \=================  
     Setiap kejadian dicatat satu baris: in \= restok masuk, rt \= return ke supplier, cn \= hitung sisa.  
     Stok sekarang \= hitungan sisa terakhir \+ restok sesudahnya \- return sesudahnya.  
     Terjual antara dua hitungan \= hitungan awal \+ masuk \- return \- hitungan akhir.  
     Sumber baris: man (diisi di menu ini), tk (turunan Tutup Kasir), lap (laporan restok lama). Yang man/lap menang atas tk di hari yang sama. \*/  
  var STORD={in:0,rt:1,cn:2};  
  function stDimsOf(u){return (u.jn&\&u.jn.length)?u.jn.map(function(n){return jslug(n);}):\['\_t'\];}  
  function stShDef(sh){return sh==='sr'?'21:30':'15:00';}  
  /\* semua baris efektif satu supplier, urut waktu \*/  
  function stSorted(u){  
    var rows=\[\],ids={},manDay={};  
    Object.keys(S.kn).forEach(function(k){  
      if(k.indexOf('g\_')\!==0)return;var e=S.kn\[k\];if(\!e\|\|e.s\!==u.id)return;  
      ids\[k\]=1;if(e.x)return;  
      var sh='';if(e.src==='tk'){var m=/^g\_\\d{4}-\\d\\d-\\d\\d\_(\[a-z\]+)\_/.exec(k);sh=m?m\[1\]:'';}  
      rows.push({id:k,e:e,sh:sh});  
      if(e.src\!=='tk')manDay\[e.d+'\|'+e.t\]=1;  
    });  
    /\* turunan lama: Tutup Kasir yang belum punya baris buku \*/  
    Object.keys(S.days).forEach(function(D){  
      var day=S.days\[D\];if(\!day\|\|\!day.kc)return;  
      Object.keys(day.kc).forEach(function(kk){  
        var pr=kk.split('\|');if(pr\[1\]\!=='tk')return;  
        var x=day.kc\[kk\]&\&day.kc\[kk\].sp&\&day.kc\[kk\].sp\[u.id\];if(\!x)return;  
        var base='g\_'+D+'\_'+pr\[0\]+'\_'+u.id,tot=spTotal(x);  
        function add(sfx,t,j,a,bt,nt){var id=base+sfx;if(ids\[id\])return;rows.push({id:id,e:{s:u.id,t:t,d:D,a:a,b:'',j:j,q:spSum(j)\|\|0,bt:bt\|\|'',nt:nt\|\|'',src:'tk',x:0,u:0},sh:pr\[0\],legacy:1});}  
        var jn=(x.j&\&Object.keys(x.j).length)?x.j:(typeof x.n==='number'?{\_t:x.n}:(tot\!==null?{\_t:tot}:null));  
        if(jn)add('\_c','cn',jn,stShDef(pr\[0\]),'',x.s\|\|'');  
        if(x.r\|\|(x.rj&\&Object.keys(x.rj).length))add('\_i','in',x.rj\|\|{},'00:00',x.bt,'');  
        if(x.tj&\&Object.keys(x.tj).length)add('\_r','rt',x.tj,'00:00','','');  
      });  
    });  
    /\* turunan lama: laporan restok pastry dan tiramisu \*/  
    Object.keys(S.kn).forEach(function(k){  
      if(k.indexOf('l\_')\!==0)return;var e=S.kn\[k\];if(\!e\|\|e.x\|\|(e.t\!=='ps'&\&e.t\!=='tr'))return;  
      var su=lpSup(e.i);if(\!su\|\|su.id\!==u.id)return;  
      var id='g\_L'+k.slice(1);if(ids\[id\])return;  
      var j=e.j&\&Object.keys(e.j).length?e.j:(e.q?{\_t:e.q}:{});  
      rows.push({id:id,e:{s:u.id,t:'in',d:e.d,a:e.a\|\|'12:00',b:e.b\|\|'',j:j,q:e.q\|\|0,bt:e.bt\|\|'',nt:e.n\|\|'',src:'lap',x:0,u:e.u\|\|0},sh:'',legacy:1});  
      manDay\[e.d+'\|in'\]=1;  
    });  
    rows=rows.filter(function(r){return \!(r.e.src==='tk'&\&r.e.t\!=='cn'&\&manDay\[r.e.d+'\|'+r.e.t\]);});  
    rows.sort(function(a,b){  
      var ka=a.e.d+' '+(a.e.a\|\|'00:00'),kb=b.e.d+' '+(b.e.a\|\|'00:00');  
      if(ka\!==kb)return ka\<kb?-1:1;  
      return (STORD\[a.e.t\]-STORD\[b.e.t\])\|\|(a.id\<b.id?-1:1);  
    });  
    return rows;  
  }  
  function stEntries(u){return stSorted(u);}  
  function stAdd(v,j,sg){Object.keys(j\|\|{}).forEach(function(k){v\[k\]=(v\[k\]\|\|0)+sg\*j\[k\];});}  
  /\* stok sekarang dari baris urut waktu (ev opsional) \*/  
  function stNow(u,ev){  
    ev=ev\|\|stSorted(u);  
    var ci=-1;ev.forEach(function(x,i){if(x.e.t==='cn')ci=i;});  
    var r={vec:{},total:null,cn:null,nt:'',inQ:0,rtQ:0};  
    if(ci\<0)return r;  
    var c=ev\[ci\];r.cn={d:c.e.d,a:c.e.a,b:c.e.b,sh:c.sh,src:c.e.src};r.nt=c.e.nt\|\|'';  
    var v={};stAdd(v,c.e.j,1);  
    for(var i=ci+1;i\<ev.length;i++){var e=ev\[i\].e;if(e.t==='in'){stAdd(v,e.j,1);r.inQ+=e.q;}else if(e.t==='rt'){stAdd(v,e.j,-1);r.rtQ+=e.q;}}  
    var tot=0;Object.keys(v).forEach(function(k){if(v\[k\]\<0)v\[k\]=0;tot+=v\[k\];});  
    r.vec=v;r.total=tot;return r;  
  }  
  /\* terjual dalam rentang: pasangan hitungan berurutan yang hitungan akhirnya jatuh di rentang \*/  
  function stSold(u,f,t){  
    var ev=stSorted(u),R={dims:{},pairs:0,inQ:0,rtQ:0,sold:0,anom:\[\],noBase:false};  
    function dm(k){return R.dims\[k\]\|\|(R.dims\[k\]={in:0,rt:0,sold:0});}  
    ev.forEach(function(x){if(x.e.d\>=f&\&x.e.d\<=t){if(x.e.t==='in'){Object.keys(x.e.j).forEach(function(k){dm(k).in+=x.e.j\[k\];});R.inQ+=x.e.q;}else if(x.e.t==='rt'){Object.keys(x.e.j).forEach(function(k){dm(k).rt+=x.e.j\[k\];});R.rtQ+=x.e.q;}}});  
    var prev=null,between=\[\];  
    ev.forEach(function(x){  
      if(x.e.t\!=='cn'){if(prev)between.push(x);return;}  
      if(prev&\&x.e.d\>=f&\&x.e.d\<=t){  
        var v={};stAdd(v,prev.e.j,1);between.forEach(function(y){stAdd(v,y.e.j,y.e.t==='in'?1:-1);});stAdd(v,x.e.j,-1);  
        Object.keys(v).forEach(function(k){  
          if(v\[k\]\<0){R.anom.push({d:x.e.d,k:k,v:v\[k\]});}  
          else{dm(k).sold+=v\[k\];R.sold+=v\[k\];}  
        });  
        R.pairs++;  
      }  
      prev=x;between=\[\];  
    });  
    return R;  
  }  
  function stPrice(u,k){return (u.hj&\&u.hj\[k\]\>0)?u.hj\[k\]:(u.hg\|\|0);}  
  function stDimName(u,k){if(k==='\_t')return u.un\|\|'total';var r=k;(u.jn\|\|\[\]).forEach(function(n){if(jslug(n)===k)r=n;});return r;}  
  function stVecText(u,j){  
    var out=\[\],tot=0;Object.keys(j\|\|{}).forEach(function(k){tot+=j\[k\];});  
    (u.jn\|\|\[\]).forEach(function(n){var v=j&\&j\[jslug(n)\];if(v)out.push(n+' '+v);});  
    if(j&\&j.\_t)out.push(j.\_t);  
    return out.length?out.join(', ')+((u.jn&\&u.jn.length&\&out.length\>1)?' (total '+tot+')':''):'0';  
  }  
  /\* turunkan baris buku dari Tutup Kasir tiap kali Tutup Kasir disimpan \*/  
  function stSyncKc(D,sh,kc){  
    if(\!me\|\|\!kc)return;  
    SUPS().forEach(function(u){  
      var x=kc.sp&\&kc.sp\[u.id\],base='g\_'+D+'\_'+sh+'\_'+u.id;  
      var jn=null;if(x){jn=(x.j&\&Object.keys(x.j).length)?x.j:(typeof x.n==='number'?{\_t:x.n}:null);}  
      function put(sfx,t,j,a,bt,on){  
        var id=base+sfx,cur=S.kn\[id\],same;  
        if(\!on){if(cur&&\!cur.x)setKn(id,{x:1});return;}  
        same=cur&&\!cur.x&\&JSON.stringify(cur.j)===JSON.stringify(j)&\&cur.bt===(bt\|\|'')&\&cur.t===t;  
        if(same)return;  
        setKn(id,{s:u.id,t:t,d:D,a:(cur&\&cur.a)\|\|a,b:me.id,j:j,bt:bt\|\|'',nt:'',src:'tk',x:0});  
      }  
      put('\_c','cn',jn\|\|{},clockT(),'',\!\!jn);  
      var rj=x&\&x.rj&\&Object.keys(x.rj).length?x.rj:{};  
      put('\_i','in',rj,'00:00',x&\&x.bt,\!\!(x&&(x.r\|\|Object.keys(rj).length)));  
      var tj=x&\&x.tj&\&Object.keys(x.tj).length?x.tj:{};  
      put('\_r','rt',tj,'00:00','',Object.keys(tj).length\>0);  
    });  
  }  
  function stLevelText(u,nw){  
    if(nw.total===null)return 'belum ada hitungan';  
    var mn=typeof u.mn==='number'?u.mn:4;  
    return nw.total\<=0?'habis':(nw.total\<mn?'menipis (minimum '+mn+')':'aman');  
  }  
  function stAdd1(u,t,j,o){  
    var D=o.d\|\|today(),a=o.a\|\|clockT(),id='g\_'+D+'\_'+u.id+'\_'+idn();  
    return setKn(id,{s:u.id,t:t,d:D,a:a,b:me.id,j:j,bt:o.bt\|\|'',nt:o.nt\|\|'',src:'man',x:0});  
  }  
  function stDel(id){return setKn(id,{x:1});}  
  var psSub='sisa',stForm={},stRange='7';  
  function stRangeDates(){  
    var T=today(),d=new Date(T+'T00:00:00');  
    if(stRange==='30')return {f:addDays(T,-29),t:T,l:'30 hari'};  
    if(stRange==='m')return {f:T.slice(0,8)+'01',t:T,l:'Bulan ini'};  
    return {f:addDays(T,-6),t:T,l:'7 hari'};  
  }  
  var STLG={in:'Restok masuk',rt:'Return ke supplier',cn:'Hitung sisa'};  
  function renderSupPage(box,u){  
    var D=today(),ev=stSorted(u),nw=stNow(u,ev),un=u.un\|\|'pcs',ed=true;  
    var f=stForm\[u.id\]\|\|(stForm\[u.id\]={t:'in',j:{},bt:'',nt:'',d:''});  
    var title=(u.k\|\|u.n);  
    var hd=h('div',{cls:'card st-now','data-sup-page':u.id});  
    hd.appendChild(h('div',{cls:'who'},h('h3',{text:'Stok '+title.toLowerCase()+' · '+u.n}),h('span',{cls:'st '+(nw.total===null?'ajukan':nw.total\<=0?'late':nw.total\<(typeof u.mn==='number'?u.mn:4)?'ajukan':'setuju'),id:'stLvl',text:stLevelText(u,nw)})));  
    if(nw.total===null){  
      hd.appendChild(h('p',{cls:'small muted',id:'stNone',text:'Belum ada hitungan sisa. Isi "Hitung sisa" di bawah dulu, supaya stok bisa dihitung dari restok dan return berikutnya.'}));  
    }else{  
      hd.appendChild(h('p',{cls:'st-big',id:'stTot'},h('b',{text:String(nw.total)}),' '+un));  
      var jl=\[\];(u.jn\|\|\[\]).forEach(function(n){jl.push(\[n,nw.vec\[jslug(n)\]\|\|0\]);});  
      if(jl.length){var g=h('div',{cls:'st-jn',id:'stJn'});jl.forEach(function(x){g.appendChild(h('div',{cls:'st-j'+(x\[1\]===0?' z':'')},h('small',{text:x\[0\]}),h('b',{text:String(x\[1\])})));});hd.appendChild(g);}  
      hd.appendChild(h('p',{cls:'small muted',id:'stSrc',text:'Hitungan terakhir '+fmtShort(nw.cn.d)+' '+(nw.cn.a\|\|'').replace(':','.')+(nw.cn.b?' oleh '+nameOf(nw.cn.b):'')+(nw.cn.src==='tk'?' (Tutup Kasir)':'')+'. Sesudahnya masuk '+nw.inQ+', return '+nw.rtQ+'.'}));  
    }  
    var stt=supStatus(u,D);  
    hd.appendChild(h('p',{cls:'small '+(stt.due?'bad':'muted'),id:'stRs',text:stt.last?('Restok terakhir '+fmtShort(stt.last)+' ('+stt.ago+' hari lalu). Perkiraan berikutnya '+fmtShort(stt.next)+'.'+(stt.due?' Waktunya cek pesanan.':'')):'Belum ada catatan restok.'}));  
    box.appendChild(hd);  
    /\* form catat \*/  
    var fc=h('div',{cls:'card',id:'stForm'});  
    fc.appendChild(h('h3',{text:'Catat'}));  
    var tchips=h('div',{cls:'chips',id:'stType'});  
    \['in','rt','cn'\].forEach(function(t){var b=h('button',{type:'button','data-st':t,'aria-pressed':f.t===t?'true':'false',text:STLG\[t\]});b.addEventListener('click',function(){f.t=t;f.j={};renderStok();});tchips.appendChild(b);});  
    fc.appendChild(tchips);  
    fc.appendChild(h('p',{cls:'small muted',text:f.t==='in'?'Barang datang dari supplier, kapan saja (pagi, siang, sore).':f.t==='rt'?'Sisa yang dikembalikan ke supplier. Yang dibayar ke supplier hanya yang terjual.':'Hitung fisik yang ada sekarang. Isi 0 kalau habis.'}));  
    var dims=stDimsOf(u),jn=u.jn&\&u.jn.length,inps={};  
    var grid=h('div',{cls:'jgrid',id:'stJ'}),tt=h('p',{cls:'small jtot',id:'stJTot'});  
    function upd(){var t=0;Object.keys(f.j).forEach(function(k){t+=f.j\[k\];});tt.textContent=Object.keys(f.j).length?'Total '+t+' '+un:'';}  
    dims.forEach(function(k){  
      var lab=jn?stDimName(u,k):('Jumlah ('+un+')');  
      var inp=h('input',{type:'number',inputmode:'numeric',min:'0',max:'9999',placeholder:'0','data-j':k,'aria-label':lab});  
      if(f.j\[k\]\!==undefined)inp.value=String(f.j\[k\]);  
      inp.addEventListener('input',function(){if(inp.value==='')delete f.j\[k\];else f.j\[k\]=Math.max(0,Math.min(9999,Math.round(+inp.value)\|\|0));upd();});  
      inps\[k\]=inp;grid.appendChild(h('label',{cls:'jrow'},h('span',{text:lab}),inp));  
    });  
    fc.appendChild(grid);upd();fc.appendChild(tt);  
    if(f.t==='in'&&\!jn&\&u.iq){var qk=h('button',{type:'button',cls:'btn quiet',id:'stIq',text:'Isi '+u.iq+' '+un+' (per kirim)'});qk.addEventListener('click',function(){f.j.\_t=u.iq;if(inps.\_t)inps.\_t.value=String(u.iq);upd();});fc.appendChild(qk);}  
    if(/^(in)\$/.test(f.t)){var bt=h('input',{type:'text',maxlength:'40',id:'stBt',placeholder:'Batch dan tanggal kirim (opsional)'});bt.value=f.bt\|\|'';bt.addEventListener('input',function(){f.bt=bt.value;});fc.appendChild(h('label',{cls:'f'},'Batch dan tanggal kirim',bt));}  
    var nt=h('input',{type:'text',maxlength:'200',id:'stNt',placeholder:'Catatan (opsional)'});nt.value=f.nt\|\|'';nt.addEventListener('input',function(){f.nt=nt.value;});fc.appendChild(h('label',{cls:'f'},'Catatan',nt));  
    var dt=h('input',{type:'date',id:'stD'});dt.value=f.d\|\|D;dt.max=D;dt.addEventListener('change',function(){f.d=dt.value;});fc.appendChild(h('label',{cls:'f'},'Tanggal',dt));  
    var msg=h('p',{cls:'small',id:'stMsg',style:'color:var(--miss)'});fc.appendChild(msg);  
    var sv=h('button',{type:'button',cls:'btn',id:'bStSave',text:'Simpan '+STLG\[f.t\].toLowerCase()});  
    sv.addEventListener('click',function(){  
      var j={},miss=0;  
      dims.forEach(function(k){if(f.j\[k\]===undefined){if(f.t==='cn')miss++;}else j\[k\]=f.j\[k\];});  
      if(f.t==='cn'&\&miss){msg.textContent='Isi semua jenis ('+miss+' belum). Isi 0 kalau habis.';return;}  
      var tot=0;Object.keys(j).forEach(function(k){tot+=j\[k\];});  
      if(f.t\!=='cn'&\&tot\<=0){msg.textContent='Isi jumlahnya dulu.';return;}  
      if(f.t==='rt'&\&nw.total\!==null&\&tot\>nw.total+nw.rtQ+999){msg.textContent='Jumlah return tidak masuk akal.';return;}  
      var dd=validDate(dt.value)?dt.value:D;  
      stAdd1(u,f.t,j,{d:dd,bt:(bt&\&bt.value)\|\|'',nt:nt.value.trim(),a:dd===D?clockT():'12:00'});  
      stForm\[u.id\]={t:f.t,j:{},bt:'',nt:'',d:''};renderStok();  
    });  
    fc.appendChild(sv);box.appendChild(fc);  
    /\* log \*/  
    var lg=h('div',{cls:'card',id:'stLog'});lg.appendChild(h('h3',{text:'Log '+title.toLowerCase()}));  
    var last=ev.slice().reverse().slice(0,20);  
    if(\!last.length)lg.appendChild(h('p',{cls:'small muted',text:'Belum ada catatan.'}));  
    last.forEach(function(x){  
      var e=x.e,li=h('div',{cls:'st-ln '+e.t,'data-log':x.id});  
      li.appendChild(h('span',{cls:'st-t',text:STLG\[e.t\]}));  
      li.appendChild(h('span',{cls:'st-q',text:stVecText(u,e.j)+(e.t\!=='cn'?' '+un:'')}));  
      li.appendChild(h('small',{text:fmtShort(e.d)+(e.a&\&e.a\!=='00:00'?' '+e.a.replace(':','.'):'')+(e.b?' · '+nameOf(e.b):'')+(e.src==='tk'?' · dari Tutup Kasir':e.src==='lap'?' · laporan lama':'')+(e.bt?' · '+e.bt:'')+(e.nt?' · '+e.nt:'')}));  
      if(\!x.legacy&\&e.src==='man'&&(e.b===me.id\|\|isHead(me)\|\|me.ad)){var rm=h('button',{type:'button',cls:'mini','aria-label':'Hapus catatan',text:'×','data-del':x.id});rm.addEventListener('click',function(){stDel(x.id);renderStok();});li.appendChild(rm);}  
      lg.appendChild(li);  
    });  
    box.appendChild(lg);  
    /\* terjual dan tagihan \*/  
    var rg=stRangeDates(),R=stSold(u,rg.f,rg.t);  
    var sc=h('div',{cls:'card',id:'stBill'});sc.appendChild(h('h3',{text:'Terjual dan tagihan'}));  
    var chp=h('div',{cls:'chips',id:'stRange'});  
    \[\['7','7 hari'\],\['30','30 hari'\],\['m','Bulan ini'\]\].forEach(function(x){var b=h('button',{type:'button','data-sr':x\[0\],'aria-pressed':stRange===x\[0\]?'true':'false',text:x\[1\]});b.addEventListener('click',function(){stRange=x\[0\];renderStok();});chp.appendChild(b);});  
    sc.appendChild(chp);  
    sc.appendChild(h('p',{cls:'small muted',text:fmtShort(rg.f)+' sampai '+fmtShort(rg.t)+'. Terjual dihitung dari hitungan sisa yang berurutan: awal \+ masuk \- return \- sisa.'}));  
    var head=ed&&(isHead(me)\|\|me.ad),keys=Object.keys(R.dims);  
    var tb=h('table',{cls:'rp-t',id:'stTable'});  
    tb.appendChild(h('thead',null,h('tr',null,h('th',{text:'Jenis'}),h('th',{text:'Masuk'}),h('th',{text:'Return'}),h('th',{text:'Terjual'}))));  
    var tbd=h('tbody');var nilai=0,noPrice=false;  
    dims.forEach(function(k){  
      var d=R.dims\[k\]\|\|{in:0,rt:0,sold:0};if(\!d.in&&\!d.rt&&\!d.sold)return;  
      tbd.appendChild(h('tr',null,h('td',{text:stDimName(u,k)}),h('td',{text:String(d.in)}),h('td',{text:String(d.rt)}),h('td',{text:String(d.sold)})));  
      var pr=stPrice(u,k);if(\!pr&\&d.sold)noPrice=true;nilai+=d.sold\*pr;  
    });  
    tbd.appendChild(h('tr',{cls:'tot'},h('td',{text:'Total'}),h('td',{text:String(R.inQ)}),h('td',{text:String(R.rtQ)}),h('td',{id:'stSoldTot',text:String(R.sold)})));  
    tb.appendChild(tbd);sc.appendChild(h('div',{cls:'tablewrap'},tb));  
    if(\!R.pairs)sc.appendChild(h('p',{cls:'small muted',id:'stNoPair',text:'Belum ada dua hitungan sisa berurutan di rentang ini, jadi terjual belum bisa dihitung.'}));  
    if(R.anom.length)sc.appendChild(h('p',{cls:'small bad',id:'stAnom',text:'Hitungan tidak cocok '+R.anom.length+' kali (sisa lebih banyak dari yang seharusnya, mungkin restok atau return belum dicatat): '+R.anom.slice(0,4).map(function(a){return fmtShort(a.d)+' '+stDimName(u,a.k)+' \+'+(-a.v);}).join(', ')+(R.anom.length\>4?', dan lainnya':'')+'. Bagian ini tidak dihitung sebagai terjual.'}));  
    if(head){  
      sc.appendChild(h('p',{cls:'st-bill',id:'stBillTot'},'Tagihan ke supplier: ',h('b',{text:R.pairs?rp(nilai):'-'})));  
      if(noPrice)sc.appendChild(h('p',{cls:'small bad',text:'Ada jenis yang harganya belum diisi, jadi tagihan belum lengkap.'}));  
      var det=h('details',{cls:'fold',id:'stPrice'},h('summary',{text:'Atur harga beli per '+un}));  
      var pin={};  
      det.appendChild(h('p',{cls:'small muted',text:'Harga yang dibayar ke supplier per '+un+'. Kosong pada satu jenis \= pakai harga umum.'}));  
      var gi=h('input',{type:'number',inputmode:'numeric',min:'0',max:'10000000',id:'stHg',placeholder:'0'});gi.value=u.hg?String(u.hg):'';  
      det.appendChild(h('label',{cls:'f'},'Harga umum (Rp)',gi));  
      if(jn)(u.jn\|\|\[\]).forEach(function(n){var k=jslug(n),pi=h('input',{type:'number',inputmode:'numeric',min:'0',max:'10000000','data-hj':k,placeholder:'ikut umum'});pi.value=(u.hj&\&u.hj\[k\])?String(u.hj\[k\]):'';pin\[k\]=pi;det.appendChild(h('label',{cls:'f'},n+' (Rp)',pi));});  
      var sp=h('button',{type:'button',cls:'btn',id:'bStPrice',text:'Simpan harga'});  
      sp.addEventListener('click',function(){  
        var hj={};Object.keys(pin).forEach(function(k){var v=Math.round(+pin\[k\].value\|\|0);if(v\>0)hj\[k\]=v;});  
        var hg=Math.round(+gi.value\|\|0);  
        setCfg({sup:SUPS().map(function(x){return x.id===u.id?{id:x.id,n:x.n,k:x.k,iv:x.iv,mn:x.mn,un:x.un,jn:x.jn,hg:hg,hj:hj}:{id:x.id,n:x.n,k:x.k,iv:x.iv,mn:x.mn,un:x.un,jn:x.jn,hg:x.hg\|\|0,hj:x.hj\|\|{}};})});  
        renderStok();  
      });  
      det.appendChild(sp);sc.appendChild(det);  
    }else sc.appendChild(h('p',{cls:'small muted',text:'Nilai tagihan hanya dilihat head.'}));  
    box.appendChild(sc);  
  }

  /\* \================= STANDAR OPERASIONAL: resep prepare, resep menu, knowledge produk \=================  
     Satu jenis dokumen p\_ (ty pp \| rm \| kp). Setiap perubahan oleh head wajib beralasan dan tercatat di riwayat (q\_).  
     Staf hanya membaca. SOP teknis tetap memakai modul SOP yang lama. \*/  
  var stdWho='',stdTy='',stdOpen='',stdEdit=false,stdDraft=null,stdQ='',stdMsg='',stdDelAsk=false;  
  var STDN={pp:'Resep prepare',rm:'Resep menu',kp:'Knowledge produk'};  
  function stdEmpty(e){return \!e\|\|(\!(e.ing&\&e.ing.length)&&\!(e.st&\&e.st.length));}  
  function stdCan(){return \!\!me&&(isHead(me)\|\|\!\!me.ad);}  
  function stdList(ty){  
    var out=\[\];Object.keys(S.kn).forEach(function(k){if(k.indexOf('p\_')\!==0)return;var e=S.kn\[k\];if(e&&\!e.x&\&e.ty===ty)out.push({id:k,e:e});});  
    out.sort(function(a,b){return (a.e.g\|\|'\~').localeCompare(b.e.g\|\|'\~')\|\|a.e.n.localeCompare(b.e.n);});return out;  
  }  
  function stdLog(id){  
    var out=\[\];Object.keys(S.kn).forEach(function(k){if(k.indexOf('q\_')\!==0)return;var e=S.kn\[k\];if(e&\&e.r===id)out.push({id:k,e:e});});  
    out.sort(function(a,b){var ka=(a.e.d\|\|'')+' '+(a.e.a\|\|'')+' '+String(1e6+a.e.v),kb=(b.e.d\|\|'')+' '+(b.e.a\|\|'')+' '+String(1e6+b.e.v);return ka\<kb?1:ka\>kb?-1:0;});return out;  
  }  
  function stdDiff(o,n,ty){  
    var c=\[\];  
    if(o.n\!==n.n)c.push('Nama: '+o.n+' menjadi '+n.n);  
    if((o.g\|\|'')\!==(n.g\|\|''))c.push('Kelompok: '+(o.g\|\|'-')+' menjadi '+(n.g\|\|'-'));  
    if((o.yd\|\|'')\!==(n.yd\|\|''))c.push('Hasil: '+(o.yd\|\|'-')+' menjadi '+(n.yd\|\|'-'));  
    if((o.sh\|\|0)\!==(n.sh\|\|0))c.push('Umur simpan: '+(o.sh\|\|0)+' menjadi '+(n.sh\|\|0)+' hari');  
    if(ty\!=='kp'){  
      var om={},nm={};(o.ing\|\|\[\]).forEach(function(x){om\[x.n.toLowerCase()\]=x;});(n.ing\|\|\[\]).forEach(function(x){nm\[x.n.toLowerCase()\]=x;});  
      Object.keys(nm).forEach(function(k){var x=nm\[k\],y=om\[k\];if(\!y)c.push('Bahan baru: '+x.n+' '+x.q+' '+x.un);else if(y.q\!==x.q\|\|y.un\!==x.un)c.push(x.n+': '+y.q+' '+y.un+' menjadi '+x.q+' '+x.un);});  
      Object.keys(om).forEach(function(k){if(\!nm\[k\])c.push('Bahan dihapus: '+om\[k\].n);});  
    }  
    if(JSON.stringify(o.st\|\|\[\])\!==JSON.stringify(n.st\|\|\[\]))c.push(ty==='kp'?'Poin penting diubah':'Langkah diubah');  
    if((o.nt\|\|'')\!==(n.nt\|\|''))c.push('Catatan diubah');  
    return c.join('; ').slice(0,700)\|\|'Tidak ada perubahan isi';  
  }  
  function stdBack(box,fn,label){var b=h('button',{type:'button',cls:'btn quiet back',id:'bStdBack',text:label\|\|'← Daftar'});b.addEventListener('click',fn);box.appendChild(b);}  
  function renderStdList(box,ty){  
    var who=me?me.id:'';if(stdWho\!==who){stdWho=who;stdTy='';}  
    if(stdTy\!==ty){stdTy=ty;stdOpen='';stdEdit=false;stdDraft=null;stdQ='';stdMsg='';stdDelAsk=false;}  
    if(stdDraft){stdForm(box,ty);return;}  
    var cur=stdOpen?S.kn\[stdOpen\]:null;  
    if(stdOpen&&(\!cur\|\|cur.x\|\|cur.ty\!==ty)){stdOpen='';cur=null;}  
    if(cur){stdDetail(box,ty,stdOpen,cur);return;}  
    var all=stdList(ty),ed=stdCan();  
    box.appendChild(h('p',{cls:'small muted',id:'stdHead',text:ty==='pp'?'Resep bahan prepare: bahan, takaran, dan langkah. Hanya admin dan head yang bisa mengubah, dan setiap perubahan tercatat.':ty==='rm'?'Resep tiap menu: takaran dan langkah penyajian. Hanya admin dan head yang bisa mengubah.':'Pengetahuan produk: asal, karakter, cara jelaskan ke pelanggan. Hanya admin dan head yang bisa mengubah.'}));  
    if(ty\!=='kp'&\&all.length){var fl=all.filter(function(x){return \!stdEmpty(x.e);}).length;box.appendChild(h('p',{cls:'small std-prog',id:'stdProg',text:'Sudah ada isinya: '+fl+' dari '+all.length+(fl\<all.length?'. Yang masih kosong ditandai "Belum diisi".':'.')}));}  
    var q=h('input',{type:'search',id:'stdQ',placeholder:'Cari',autocomplete:'off',maxlength:'60','aria-label':'Cari '+STDN\[ty\].toLowerCase()});q.value=stdQ;box.appendChild(h('label',{cls:'f'},q));  
    var list=h('div',{cls:'std-list',id:'stdList'});box.appendChild(list);  
    function draw(){  
      list.textContent='';var s=stdQ.trim().toLowerCase(),shown=0,lastG='\#';  
      all.forEach(function(x){  
        var e=x.e;if(s&&(e.n+' '+(e.g\|\|'')+' '+e.ing.map(function(i){return i.n;}).join(' ')+' '+e.nt).toLowerCase().indexOf(s)\<0)return;  
        shown++;  
        if((e.g\|\|'')\!==lastG){lastG=e.g\|\|'';if(lastG)list.appendChild(h('p',{cls:'small sk-gh',text:lastG}));}  
        var b=h('button',{type:'button',cls:'std-row','data-std':x.id},h('span',{cls:'std-n'},h('b',{text:e.n}),h('small',{text:(e.ty\!=='kp'&\&stdEmpty(e)?'Belum diisi':(e.ty==='kp'?e.st.length+' poin':e.ing.length+' bahan'))+(e.yd?' · '+e.yd:'')+(e.sh?' · simpan '+e.sh+' hari':'')})),h('span',{cls:'std-v'+(e.ty\!=='kp'&\&stdEmpty(e)?' kosong':''),text:e.ty\!=='kp'&\&stdEmpty(e)?'kosong':'v'+e.ver}));  
        b.addEventListener('click',function(){stdOpen=x.id;stdEdit=false;stdDelAsk=false;renderStok2();});list.appendChild(b);  
      });  
      if(\!shown)list.appendChild(h('p',{cls:'small muted',id:'stdEmpty',text:all.length?'Tidak ada yang cocok.':(ed?'Belum ada isi. Tekan "Tambah" untuk menulis yang pertama.':'Belum ada isi. Head yang mengisi.')}));  
    }  
    q.addEventListener('input',function(){stdQ=q.value;draw();});draw();  
    if(ed){var ad=h('button',{type:'button',cls:'btn',id:'bStdAdd',text:'+ Tambah '+STDN\[ty\].toLowerCase()});  
      ad.addEventListener('click',function(){stdDraft={id:'',ty:ty,n:'',g:'',yd:'',sh:0,pid:'',ing:\[\],st:\[''\],nt:'',why:''};if(ty\!=='kp')stdDraft.ing=\[{n:'',q:'',un:''}\];stdMsg='';renderStok2();});box.appendChild(ad);}  
  }  
  function renderStok2(){if(curTab==='sop')renderSop();else renderStok();}  
  function stdDetail(box,ty,id,e){  
    stdBack(box,function(){stdOpen='';stdDelAsk=false;renderStok2();});  
    var c=h('div',{cls:'card std-d',id:'stdDetail','data-std-open':id});  
    c.appendChild(h('div',{cls:'who'},h('h3',{text:e.n}),h('span',{cls:'st setuju',text:'v'+e.ver})));  
    var meta=\[\];if(e.g)meta.push(e.g);if(e.yd)meta.push('Hasil '+e.yd);if(e.sh)meta.push('Umur simpan '+e.sh+' hari');  
    if(meta.length)c.appendChild(h('p',{cls:'small muted',text:meta.join(' · ')}));  
    if(ty\!=='kp'&\&stdEmpty(e))c.appendChild(h('p',{cls:'small muted std-none',id:'stdNone',text:stdCan()?'Belum diisi. Tekan "Ubah" untuk mengisi bahan dan langkahnya.':'Belum diisi. Admin atau head yang mengisi.'}));  
    if(ty\!=='kp'&\&e.ing.length){  
      c.appendChild(h('p',{cls:'small sk-gh',text:'Bahan'}));  
      var tb=h('div',{cls:'std-ing',id:'stdIng'});  
      e.ing.forEach(function(x){tb.appendChild(h('div',{cls:'std-i'},h('span',{text:x.n}),h('b',{text:(x.q+' '+x.un).trim()})));});  
      c.appendChild(tb);  
    }  
    if(e.st.length){  
      c.appendChild(h('p',{cls:'small sk-gh',text:ty==='kp'?'Poin penting':'Langkah'}));  
      var ol=h(ty==='kp'?'ul':'ol',{cls:'std-st',id:'stdSt'});e.st.forEach(function(x){ol.appendChild(h('li',{text:x}));});c.appendChild(ol);  
    }  
    if(e.nt)c.appendChild(h('p',{cls:'small note',text:e.nt}));  
    c.appendChild(h('p',{cls:'small muted',id:'stdBy',text:'Versi '+e.ver+(e.d?' · diubah '+fmtShort(e.d)+(e.b?' oleh '+nameOf(e.b):''):'')}));  
    box.appendChild(c);  
    var lg=stdLog(id);  
    var det=h('details',{cls:'fold',id:'stdLog'},h('summary',{text:'Riwayat perubahan ('+lg.length+')'}));  
    if(\!lg.length)det.appendChild(h('p',{cls:'small muted',text:'Belum ada riwayat.'}));  
    lg.forEach(function(x){var q=x.e;det.appendChild(h('div',{cls:'std-lg'},h('b',{text:'v'+q.v+' · '+(q.d?fmtShort(q.d):'')+(q.a?' '+q.a.replace(':','.'):'')+(q.b?' · '+nameOf(q.b):'')}),q.w?h('span',{text:'Alasan: '+q.w}):null,h('small',{text:q.c})));});  
    box.appendChild(det);  
    if(stdCan()){  
      var eb=h('button',{type:'button',cls:'btn',id:'bStdEdit',text:'Ubah'});  
      eb.addEventListener('click',function(){stdDraft={id:id,ty:ty,n:e.n,g:e.g,yd:e.yd,sh:e.sh,pid:e.pid,ing:e.ing.map(function(x){return {n:x.n,q:x.q,un:x.un};}),st:e.st.slice(),nt:e.nt,why:''};if(\!stdDraft.st.length)stdDraft.st=\[''\];if(ty\!=='kp'&&\!stdDraft.ing.length)stdDraft.ing=\[{n:'',q:'',un:''}\];stdMsg='';renderStok2();});  
      var db=h('button',{type:'button',cls:'btn quiet',id:'bStdDel',text:stdDelAsk?'Yakin hapus? Tekan lagi':'Hapus'});  
      db.addEventListener('click',function(){  
        if(\!stdDelAsk){stdDelAsk=true;renderStok2();return;}  
        setKn(id,{x:1});stdAddLog(id,e.ver,'Dihapus','Dokumen dihapus');stdOpen='';stdDelAsk=false;renderStok2();  
      });  
      box.appendChild(h('div',{cls:'btnrow'},eb,db));  
    }  
  }  
  function stdAddLog(rid,v,why,ch){setKn('q\_'+idn(),{r:rid,d:today(),a:clockT(),b:me.id,w:why,c:ch,v:v});}  
  function stdForm(box,ty){  
    var d=stdDraft,isNew=\!d.id,old=isNew?null:S.kn\[d.id\];  
    stdBack(box,function(){stdDraft=null;stdMsg='';renderStok2();},'← Batal');  
    var c=h('div',{cls:'card',id:'stdForm'});  
    c.appendChild(h('h3',{text:(isNew?'Tambah ':'Ubah ')+STDN\[ty\].toLowerCase()}));  
    function tx(label,key,ph,max,id){var i=h('input',{type:'text',maxlength:String(max),placeholder:ph\|\|'',id:id});i.value=d\[key\]\|\|'';i.addEventListener('input',function(){d\[key\]=i.value;});return h('label',{cls:'f'},label,i);}  
    c.appendChild(tx(ty==='pp'?'Nama bahan prepare':ty==='rm'?'Nama menu':'Nama produk','n','',60,'stfN'));  
    var gl=tx(ty==='rm'?'Kategori (mis. Espresso based)':'Kelompok (opsional)','g','',40,'stfG');  
    var gi=gl.querySelector('input');if(gi){gi.setAttribute('list','stfGL');var dl=h('datalist',{id:'stfGL'}),seenG={};stdList(ty).forEach(function(x){var g=x.e.g;if(g&&\!seenG\[g\]){seenG\[g\]=1;dl.appendChild(h('option',{value:g}));}});gl.appendChild(dl);}  
    c.appendChild(gl);  
    if(ty\!=='kp')c.appendChild(tx(ty==='pp'?'Hasil satu batch (mis. 2000 ml)':'Hasil satu sajian (mis. 1 gelas 8 oz)','yd','',30,'stfY'));  
    if(ty==='pp'){  
      var sh=h('input',{type:'number',inputmode:'numeric',min:'0',max:'365',id:'stfSh',placeholder:'0'});sh.value=d.sh?String(d.sh):'';sh.addEventListener('input',function(){d.sh=Math.max(0,Math.min(365,Math.round(+sh.value)\|\|0));});  
      c.appendChild(h('label',{cls:'f'},'Umur simpan (hari). Dipakai menghitung tanggal expired label',sh));  
      var pl=h('select',{id:'stfPid'});pl.appendChild(h('option',{value:'',text:'Tidak dikaitkan'}));  
      PREPS().filter(function(p){return \!p.ex;}).forEach(function(p){pl.appendChild(h('option',{value:p.id,text:p.n}));});pl.value=d.pid\|\|'';pl.addEventListener('change',function(){d.pid=pl.value;});  
      c.appendChild(h('label',{cls:'f'},'Dikaitkan ke bahan prepare di daftar stok',pl));  
    }  
    if(ty\!=='kp'){  
      c.appendChild(h('p',{cls:'small sk-gh',text:'Bahan'}));  
      var ib=h('div',{id:'stfIng',cls:'std-fl'});  
      d.ing.forEach(function(x,i){  
        var n=h('input',{type:'text',maxlength:'40',placeholder:'Bahan','data-in':String(i),'aria-label':'Bahan '+(i+1)}),q=h('input',{type:'text',maxlength:'20',placeholder:'Jumlah','data-iq':String(i),'aria-label':'Jumlah'}),u=h('input',{type:'text',maxlength:'12',placeholder:'Satuan','data-iu':String(i),'aria-label':'Satuan'});  
        n.value=x.n;q.value=x.q;u.value=x.un;  
        n.addEventListener('input',function(){x.n=n.value;});q.addEventListener('input',function(){x.q=q.value;});u.addEventListener('input',function(){x.un=u.value;});  
        var rm=h('button',{type:'button',cls:'mini','aria-label':'Hapus bahan',text:'×'});rm.addEventListener('click',function(){d.ing.splice(i,1);renderStok2();});  
        ib.appendChild(h('div',{cls:'std-fr'},n,q,u,rm));  
      });  
      c.appendChild(ib);  
      var ai=h('button',{type:'button',cls:'btn ghost',id:'bStfAddIng',text:'+ Bahan'});ai.addEventListener('click',function(){d.ing.push({n:'',q:'',un:''});renderStok2();});c.appendChild(ai);  
    }  
    c.appendChild(h('p',{cls:'small sk-gh',text:ty==='kp'?'Poin penting':'Langkah'}));  
    var sb=h('div',{id:'stfSt',cls:'std-fl'});  
    d.st.forEach(function(x,i){  
      var t=h('textarea',{maxlength:'300',rows:'2','data-s':String(i),'aria-label':(ty==='kp'?'Poin ':'Langkah ')+(i+1)});t.value=x;t.addEventListener('input',function(){d.st\[i\]=t.value;});  
      var rm=h('button',{type:'button',cls:'mini','aria-label':'Hapus baris',text:'×'});rm.addEventListener('click',function(){d.st.splice(i,1);if(\!d.st.length)d.st=\[''\];renderStok2();});  
      sb.appendChild(h('div',{cls:'std-fr s'},t,rm));  
    });  
    c.appendChild(sb);  
    var as=h('button',{type:'button',cls:'btn ghost',id:'bStfAddSt',text:ty==='kp'?'+ Poin':'+ Langkah'});as.addEventListener('click',function(){d.st.push('');renderStok2();});c.appendChild(as);  
    var nt=h('textarea',{maxlength:'600',rows:'3',id:'stfNt',placeholder:'Catatan (opsional)'});nt.value=d.nt\|\|'';nt.addEventListener('input',function(){d.nt=nt.value;});  
    c.appendChild(h('label',{cls:'f'},'Catatan',nt));  
    if(\!isNew&&\!stdEmpty(old)){  
      var wy=h('input',{type:'text',maxlength:'200',id:'stfWhy',placeholder:'Mis. ganti gramasi, ganti jenis lemon'});wy.value=d.why\|\|'';wy.addEventListener('input',function(){d.why=wy.value;});  
      c.appendChild(h('label',{cls:'f'},'Alasan perubahan (wajib, masuk riwayat)',wy));  
    }  
    var msg=h('p',{cls:'small',id:'stfMsg',style:'color:var(--miss)',text:stdMsg});c.appendChild(msg);  
    var sv=h('button',{type:'button',cls:'btn',id:'bStfSave',text:'Simpan'});  
    sv.addEventListener('click',function(){  
      var rec={ty:ty,n:d.n.trim(),g:(d.g\|\|'').trim(),yd:(d.yd\|\|'').trim(),sh:d.sh\|\|0,pid:d.pid\|\|'',ing:d.ing.filter(function(x){return x.n.trim();}).map(function(x){return {n:x.n.trim(),q:(x.q\|\|'').trim(),un:(x.un\|\|'').trim()};}),st:d.st.map(function(x){return x.trim();}).filter(Boolean),nt:(d.nt\|\|'').trim()};  
      if(\!rec.n){stdMsg='Isi namanya dulu.';renderStok2();return;}  
      if(ty==='kp'&&\!rec.st.length){stdMsg='Isi minimal satu poin.';renderStok2();return;}  
      var dup=false;stdList(ty).forEach(function(x){if(x.id\!==d.id&\&x.e.n.toLowerCase()===rec.n.toLowerCase())dup=true;});  
      if(dup){stdMsg='Nama itu sudah ada.';renderStok2();return;}  
      var needWhy=\!isNew&&\!stdEmpty(old);  
      if(needWhy&&\!(d.why\|\|'').trim()){stdMsg='Tulis alasan perubahan dulu.';renderStok2();return;}  
      var id=isNew?'p\_'+idn():d.id,ver=isNew?1:(old.ver\|\|1)+1;  
      rec.ver=ver;rec.d=today();rec.a=clockT();rec.b=me.id;  
      var chg=isNew?'Dibuat':stdDiff(old,rec,ty);  
      setKn(id,rec);stdAddLog(id,ver,isNew?'Dokumen baru':(needWhy?d.why.trim():'Pertama diisi'),chg);  
      stdDraft=null;stdMsg='';stdOpen=id;renderStok2();  
    });  
    c.appendChild(sv);box.appendChild(c);  
  }  
  /\* kode SKU dan umur simpan bahan prepare: dari daftar bahan, atau dari resep yang dikaitkan \*/  
  function prepSku(p){return (p&\&p.sk)\|\|('PRG-'+(p?String(p.id).toUpperCase().replace(/\[^A-Z0-9\]/g,'').slice(0,8):'XX'));}  
  function prepShelf(p){  
    if(p&\&p.sh)return p.sh;var r=0;  
    stdList('pp').forEach(function(x){if(x.e.pid===p.id&\&x.e.sh)r=x.e.sh;});return r;  
  }

  /\* \================= CETAK LABEL (printer thermal 58 mm lewat Bluetooth) \=================  
     Logika sambung dan kirim data dipakai dari halaman Prep Checker milik Bachtiar yang sudah terbukti jalan di EPPOS RPP02.  
     Di dalam web Apps Script, Chrome bisa memblokir Bluetooth. Kalau diblokir, tombol cadangan membuka halaman cetak terpisah dengan data yang sama. \*/  
  var PT\_SVC='000018f0-0000-1000-8000-00805f9b34fb',PT\_CHR='00002af1-0000-1000-8000-00805f9b34fb';  
  var PT\_URL='https\://precious-hamster-157d75.netlify.app/';  
  var ptChar=null,ptDev=null,ptStatus='',ptJob=null,ptCopies=1,ptBusy=false;  
  function ptUrl(){return (S.cfg&\&S.cfg.pu)\|\|PT\_URL;}  
  function ptSupport(){  
    var r={ok:true,why:'',bt:typeof navigator\!=='undefined'&&\!\!navigator.bluetooth,sec:typeof isSecureContext\!=='undefined'?\!\!isSecureContext:null,frame:false,pol:null};  
    try{r.frame=window.self\!==window.top;}catch(e){r.frame=true;}  
    try{var fp=document.featurePolicy\|\|document.permissionsPolicy;if(fp&\&fp.allowsFeature)r.pol=\!\!fp.allowsFeature('bluetooth');}catch(e){}  
    if(\!r.bt){r.ok=false;r.why='Browser ini tidak punya Web Bluetooth. Pakai Chrome di Android.';}  
    else if(r.pol===false){r.ok=false;r.why='Bluetooth diblokir untuk halaman ini (permissions policy), biasanya karena web berjalan di dalam bingkai Apps Script.';}  
    return r;  
  }  
  function ptAscii(t){return String(t==null?'':t).replace(/\[‘’\]/g,"'").replace(/\[“”\]/g,'"').replace(/\[–—\]/g,'-').replace(/\[^\\x20-\\x7E\]/g,'');}  
  function ptWrap(label,val,w){  
    var pre=(label+'          ').slice(0,8),rest=ptAscii(val)\|\|'-',lines=\[\],room=w-8;  
    while(rest.length\>room){var cut=rest.lastIndexOf(' ',room);if(cut\<8)cut=room;lines.push(rest.slice(0,cut));rest=rest.slice(cut).replace(/^\\s+/,'');}  
    lines.push(rest);  
    return lines.map(function(l,i){return (i?'        ':pre)+l;});  
  }  
  function ptDate(d){if(\!d\|\|\!validDate(d))return '-';var p=d.split('-');return p\[2\]+'/'+p\[1\]+'/'+p\[0\];}  
  /\* isi label sebagai teks 32 kolom \*/  
  function ptLines(job){  
    var W=32,L=\[\],bar=new Array(W+1).join('-');  
    L.push(bar);L.push('        KOPI PARANG PREP');L.push(bar);  
    \[\['SKU',job.sku\],\['ITEM',job.n\],\['BATCH',job.vol\],\['PROD',ptDate(job.mfg)\],\['EXP',ptDate(job.exp)\],\['PIC',job.pic\]\].forEach(function(r){  
      if(r\[0\]==='PROD'&&\!job.mfg)return;ptWrap(r\[0\],r\[1\],W).forEach(function(x){L.push(x);});  
    });  
    if(job.bt)L.push('KODE  : '+ptAscii(job.bt).slice(0,24));  
    L.push(bar);L.push('    Tempelkan pada container');  
    return L;  
  }  
  function ptBytes(job,copies){  
    var enc=new TextEncoder(),parts=\[\],tot=0;  
    function put(u8){parts.push(u8);tot+=u8.length;}  
    put(new Uint8Array(\[0x1B,0x40\]));  
    for(var c=0;c\<copies;c++){  
      ptLines(job).forEach(function(l){  
        var bold=/^EXP /.test(l);  
        if(bold)put(new Uint8Array(\[0x1B,0x45,1\]));  
        put(enc.encode(l+'\\n'));  
        if(bold)put(new Uint8Array(\[0x1B,0x45,0\]));  
      });  
      put(enc.encode('\\n\\n\\n'));  
    }  
    var out=new Uint8Array(tot),o=0;parts.forEach(function(p){out.set(p,o);o+=p.length;});return out;  
  }  
  function ptErr(e){  
    var n=(e&\&e.name)\|\|'',m=(e&\&e.message)\|\|String(e);  
    if(n==='NotFoundError')return 'Tidak ada printer yang dipilih. Pastikan printer menyala dan Bluetooth tablet aktif, lalu coba lagi.';  
    if(n==='SecurityError')return 'Bluetooth diblokir di halaman ini ('+m+'). Pakai tombol "Buka halaman cetak".';  
    return n+': '+m;  
  }  
  async function ptConnect(){  
    var sp=ptSupport();if(\!sp.ok)throw new Error(sp.why);  
    var dev=await navigator.bluetooth.requestDevice({filters:\[{services:\[PT\_SVC\]}\],optionalServices:\[PT\_SVC\]});  
    var srv=await dev.gatt.connect(),svc=await srv.getPrimaryService(PT\_SVC);  
    ptChar=await svc.getCharacteristic(PT\_CHR);ptDev=dev;  
    try{dev.addEventListener('gattserverdisconnected',function(){ptChar=null;ptStatus='Printer terputus.';ptRefresh();});}catch(e){}  
    return dev.name\|\|'printer';  
  }  
  async function ptSend(bytes){  
    if(\!ptChar)throw new Error('Printer belum terhubung.');  
    for(var i=0;i\<bytes.length;i+=100){  
      var ch=bytes.slice(i,i+100);  
      if(ptChar.writeValue)await ptChar.writeValue(ch);else await ptChar.writeValueWithoutResponse(ch);  
    }  
  }  
  function ptRefresh(){var t=\$('\#ptStatus');if(t)t.textContent=ptStatus;}  
  function ptFallbackUrl(job,copies){  
    var q=\[\['sku',job.sku\],\['item',job.n\],\['vol',job.vol\],\['pic',job.pic\],\['mfg',job.mfg\|\|''\],\['exp',job.exp\|\|''\],\['kode',job.bt\|\|''\],\['n',String(copies)\]\];  
    return ptUrl()+(ptUrl().indexOf('?')\<0?'?':'&')+q.map(function(x){return x\[0\]+'='+encodeURIComponent(x\[1\]\|\|'');}).join('&');  
  }  
  /\* panel cetak untuk satu pekerjaan \*/  
  function ptPanel(box,job){  
    var c=h('div',{cls:'card pt-card',id:'ptPanel'});  
    c.appendChild(h('div',{cls:'who'},h('h3',{text:'Cetak label'}),h('button',{type:'button',cls:'mini',id:'bPtClose','aria-label':'Tutup',text:'×'})));  
    c.querySelector('\#bPtClose').addEventListener('click',function(){ptJob=null;renderStok();});  
    c.appendChild(h('div',{cls:'pt-prev',id:'ptPrev',text:ptLines(job).join('\\n')}));  
    var ci=h('input',{type:'number',inputmode:'numeric',min:'1',max:'30',id:'ptCopies'});ci.value=String(ptCopies);  
    ci.addEventListener('input',function(){ptCopies=Math.max(1,Math.min(30,Math.round(+ci.value)\|\|1));});  
    c.appendChild(h('label',{cls:'f'},'Jumlah label',ci));  
    var sp=ptSupport();  
    c.appendChild(h('p',{cls:'small muted',id:'ptStatus',text:ptStatus\|\|(ptChar?'Printer terhubung.':(sp.ok?'Printer belum terhubung.':sp.why))}));  
    var pb=h('button',{type:'button',cls:'btn',id:'bPtPrint',text:ptChar?'Cetak':'Hubungkan dan cetak'});  
    pb.disabled=\!sp.ok&&\!ptChar;  
    pb.addEventListener('click',async function(){  
      if(ptBusy)return;ptBusy=true;pb.disabled=true;  
      try{  
        if(\!ptChar){ptStatus='Mencari printer...';ptRefresh();var nm=await ptConnect();ptStatus='Terhubung ke '+nm+'.';ptRefresh();}  
        ptStatus='Mencetak...';ptRefresh();  
        await ptSend(ptBytes(job,ptCopies));  
        ptStatus='Selesai dicetak ('+ptCopies+' lembar).';  
      }catch(e){ptStatus='Gagal: '+ptErr(e);}  
      ptBusy=false;pb.disabled=false;ptRefresh();  
    });  
    var fb=h('button',{type:'button',cls:'btn '+(sp.ok\|\|ptChar?'quiet':''),id:'bPtWeb',text:'Buka halaman cetak'});  
    fb.addEventListener('click',function(){var u=ptFallbackUrl(job,ptCopies);try{window.open(u,'\_blank','noopener');}catch(e){}ptStatus='Halaman cetak dibuka di tab baru. Tekan Connect lalu Print di sana.';ptRefresh();});  
    c.appendChild(h('div',{cls:'btnrow'},pb,fb));  
    if(\!sp.ok)c.appendChild(h('p',{cls:'small bad',id:'ptWhy',text:'Cetak langsung dari web ini tidak bisa: '+sp.why+' Pakai "Buka halaman cetak".'}));  
    box.appendChild(c);  
  }  
  /\* kartu tes printer di Profil \*/  
  function ptTestCard(box){  
    var c=h('div',{cls:'card',id:'pfPrint'});  
    c.appendChild(h('h3',{text:'Tes printer label'}));  
    c.appendChild(h('p',{cls:'small muted',text:'Hidupkan printer, tekan tombol, pilih printer EPPOS. Kalau slip tes keluar, cetak label bisa langsung dari web ini.'}));  
    var sp=ptSupport();  
    var dg=h('p',{cls:'small',id:'ptDiag',text:'Bluetooth: '+(sp.bt?'ada':'tidak ada')+' · bingkai: '+(sp.frame?'ya':'tidak')+' · izin halaman: '+(sp.pol===null?'tidak diketahui':sp.pol?'boleh':'diblokir')+' · aman (https): '+(sp.sec===null?'?':sp.sec?'ya':'tidak')});  
    var st=h('p',{cls:'small',id:'ptTestMsg',text:''});  
    var b=h('button',{type:'button',cls:'btn',id:'bPtTest',text:'Tes printer'});  
    b.addEventListener('click',async function(){  
      if(ptBusy)return;ptBusy=true;b.disabled=true;st.textContent='Mencari printer...';  
      try{  
        if(\!ptChar){var nm=await ptConnect();st.textContent='Terhubung ke '+nm+'. Mencetak...';}  
        await ptSend(ptBytes({sku:'TES-01',n:'Tes printer',vol:'1 lembar',pic:me?me.n:'',mfg:today(),exp:today()},1));  
        st.textContent='Berhasil. Slip tes dikirim ke printer.';  
      }catch(e){st.textContent='Gagal: '+ptErr(e)+' (kode: '+((e&\&e.name)\|\|'?')+')';}  
      ptBusy=false;b.disabled=false;  
    });  
    var ub=h('button',{type:'button',cls:'btn quiet',id:'bPtUrl',text:'Buka halaman cetak cadangan'});  
    ub.addEventListener('click',function(){try{window.open(ptFallbackUrl({sku:'TES-01',n:'Tes printer',vol:'1 lembar',pic:me?me.n:'',mfg:today(),exp:today()},1),'\_blank','noopener');}catch(e){}});  
    c.appendChild(dg);c.appendChild(h('div',{cls:'btnrow'},b,ub));c.appendChild(st);  
    box.appendChild(c);  
  }

  /\* \================= LAPORAN \=================  
     Restok pastry, restok tiramisu, belanja, barang rusak, kendala, dan isi dompet belanja.  
     Disimpan di S.kn\['l\_\<tanggal\>\_\<id\>'\]. Saldo dompet \= isi dompet dikurangi belanja. \*/  
  var LAP=\[  
    {id:'ps',n:'Restok pastry',d:'Pastry yang baru masuk atau diisi ulang'},  
    {id:'tr',n:'Restok tiramisu',d:'Tiramisu yang baru masuk atau diisi ulang'},  
    {id:'bl',n:'Belanja',d:'Belanja di jam operasional, memotong dompet belanja'},  
    {id:'rs',n:'Barang rusak',d:'Barang pecah, rusak, atau hilang'},  
    {id:'kd',n:'Kendala',d:'Masalah fasilitas, mis. AC bocor'},  
    {id:'ws',n:'Waste',d:'Kalibrasi espresso dan filter, waste menu, waste prepare'},  
    {id:'cu',n:'Pelanggan loyal',d:'Data pelanggan: nama, nomor HP, favorit, alergi'},  
    {id:'ev',n:'Event dan task',d:'Event, meeting, reservasi, task khusus, pengumuman'}  
  \];  
  /\* Waste: satu laporan, empat sub-menu. Kalibrasi espresso dihitung 20 g beans per pull shot (dose 18 sampai 19,5 g dibulatkan ke atas). \*/  
  var WS\_SUB=\[\['ke','Kalibrasi espresso'\],\['kf','Kalibrasi filter'\],\['wm','Waste menu'\],\['wp','Waste prepare'\]\];  
  var WS\_WHY=\[\['tumpah','Tumpah'\],\['salah','Salah buat'\],\['exp','Kedaluwarsa'\],\['tester','Tester'\],\['gosong','Gosong'\]\];  
  var WS\_SHOT\_G=20;  
  function wsSubLabel(k){for(var i=0;i\<WS\_SUB.length;i++)if(WS\_SUB\[i\]\[0\]===k)return WS\_SUB\[i\]\[1\];return 'Waste';}  
  function wsWhyLabel(k){if(k==='kal')return 'Kalibrasi';for(var i=0;i\<WS\_WHY.length;i++)if(WS\_WHY\[i\]\[0\]===k)return WS\_WHY\[i\]\[1\];return '';}  
  /\* gram beans yang terpakai: espresso \= pull shot x 20 g, filter \= dose \*/  
  function wsGrams(e){return e.k==='ke'?(e.q\|\|0)\*WS\_SHOT\_G:(e.k==='kf'?(e.g\|\|0):0);}  
  function wsBeanName(e){  
    var n='';  
    if(e.bi){if(e.bi.indexOf('e\_')===0){var x=S.kn\[e.bi\];if(x&\&x.n)n=x.n;}else if(e.bi.indexOf('b\_')===0){var b=beanOf(e.bi.slice(2));if(b)n=b.fn\|\|b.n;}}  
    return n\|\|e.i\|\|'-';  
  }  
  function wsNum(v){return String(Math.round(v\*10)/10).replace('.',',');}  
  var LAPN={};LAP.concat(\[{id:'dp',n:'Isi dompet'}\]).forEach(function(x){LAPN\[x.id\]=x.n;});  
  var LOW\_WALLET=50000;  
  var lpForm='',lpDraft={},lpMsg='',lpOk='',lpFromKal=false;  
  /\* pintasan dari panel Kalibrasi: buka form Waste langsung di sub-menu kalibrasi \*/  
  function lpOpenWs(k){lpForm='ws';lpDraft={k:k};lpMsg='';lpFromKal=true;showTab('laporan');window.scrollTo(0,0);}  
  function lpAll(){  
    var out=\[\];Object.keys(S.kn).forEach(function(k){if(k.indexOf('l\_')\!==0)return;var e=S.kn\[k\];if(e&&\!e.x)out.push({id:k,e:e});});  
    out.sort(function(a,b){return a.e.d\<b.e.d?1:a.e.d\>b.e.d?-1:((b.e.a\|\|'')\<(a.e.a\|\|'')?-1:((b.e.a\|\|'')\>(a.e.a\|\|'')?1:(b.e.u-a.e.u)));});  
    return out;  
  }  
  function lpSaldo(){var s=0;lpAll().forEach(function(x){if(x.e.t==='dp')s+=x.e.m;else if(x.e.t==='bl')s-=x.e.m;});return s;}  
  function lpOpenKd(){return lpAll().filter(function(x){return x.e.t==='kd'&\&x.e.st\!=='sel';});}  
  function lpShift(D){var a=myAtt(D,me.id).filter(function(x){return \!x.b;})\[0\];return a?a.sh:(nowBiz()\<minOf('15:00')?'pg':'sr');}  
  function lpAdd(f){  
    var D=today(),id='l\_'+D+'\_'+idn();  
    var d={t:f.t,d:D,sh:lpShift(D),b:me.id,a:clockT(),i:f.i\|\|'',q:f.q\|\|0,m:f.m\|\|0,ar:f.ar\|\|'',n:f.n\|\|'',st:'',sb:'',sa:'',sn:'',x:0,bt:f.bt\|\|'',j:f.j\|\|{}};  
    if(f.t==='ws'){d.k=f.k\|\|'wm';d.bi=f.bi\|\|'';d.g=f.g\|\|0;d.rs=f.rs\|\|'';}  
    return setKn(id,d)?id:'';  
  }  
  function lpCan(x){return x.e.b===me.id&\&x.e.d===today()\|\|isHead(me)\|\|me.ad;}  
  /\* rincian per jenis untuk restok pastry: "Almond croissant 2, Ham n cheese 3" \*/  
  function lpSup(name){var r=null;SUPS().forEach(function(u){if(u.n===name)r=u;});return r;}  
  function lpJenisText(e){  
    if(\!e\|\|\!e.j\|\|\!Object.keys(e.j).length)return '';  
    var u=lpSup(e.i),out=\[\],seen={};  
    ((u&\&u.jn)\|\|\[\]).forEach(function(nm){var v=e.j\[jslug(nm)\];if(v){out.push(nm+' '+v);}seen\[jslug(nm)\]=1;});  
    Object.keys(e.j).forEach(function(k){if(\!seen\[k\]&\&e.j\[k\])out.push(k+' '+e.j\[k\]);});  
    return out.join(', ');  
  }  
  function wsUnit(id){var u='';PREPS().forEach(function(x){if(x.id===id)u=prepUn(x);});return u\|\|'porsi';}  
  function lpAreaLabel(a){return a&\&own(AR,a)?AR\[a\].label:'';}  
  function lpDesc(e){  
    var p=\[\];  
    if(e.t==='ps'\|\|e.t==='tr'){p.push((e.i\|\|'-')+' '+e.q);var jt=lpJenisText(e);if(jt)p.push(jt);if(e.bt)p.push(e.bt);}  
    else if(e.t==='bl')p.push((e.i\|\|'-')+' '+rp(e.m));  
    else if(e.t==='rs')p.push((e.i\|\|'-')+' '+e.q+(e.ar?' · '+lpAreaLabel(e.ar):''));  
    else if(e.t==='kd')p.push((e.ar?lpAreaLabel(e.ar)+': ':'')+e.n);  
    else if(e.t==='dp')p.push('Isi dompet '+rp(e.m));  
    else if(e.t==='ws'){  
      p.push(wsSubLabel(e.k)+': '+(e.k==='ke'\|\|e.k==='kf'?wsBeanName(e):(e.i\|\|'-')));  
      if(e.k==='ke')p.push(e.q+' pull shot (sekitar '+wsGrams(e)+' g)');  
      else if(e.k==='kf')p.push('dose '+wsNum(e.g)+' g');  
      else p.push(e.q+(e.k==='wp'?' '+wsUnit(e.bi):' pcs'));  
      if(e.rs&\&e.rs\!=='kal')p.push(wsWhyLabel(e.rs));  
    }  
    if(e.n&\&e.t\!=='kd')p.push(e.n);  
    return p.join(' · ');  
  }  
  /\* untuk serah terima: laporan yang dicatat pada shift itu, kendala terbuka, saldo dompet \*/  
  /\* restok dari buku stok supplier, ditampilkan di serah terima seperti laporan restok \*/  
  function lpHandStok(day,sh){  
    var out=\[\];  
    SUPS().forEach(function(u){  
      stSorted(u).forEach(function(x){  
        var e=x.e;if(e.t\!=='in'\|\|e.d\!==day\|\|\!(e.q\>0))return;  
        var xs=x.sh\|\|((e.a\|\|'12:00')\<'15:00'?'pg':'sr');if(xs\!==sh)return;  
        out.push({key:x.id,e:{t:/pastry/i.test(u.k\|\|'')?'ps':'tr',d:day,sh:sh,i:u.n,q:e.q,j:e.j,bt:e.bt,b:e.b,a:e.a,n:e.nt,x:0}});  
      });  
    });  
    return out;  
  }  
  function lpHandover(day,sh){  
    return {  
      lap:lpAll().filter(function(x){return x.e.d===day&\&x.e.sh===sh&\&x.e.t\!=='kd'&\&x.e.t\!=='dp'&\&x.e.t\!=='ps'&\&x.e.t\!=='tr';}).concat(lpHandStok(day,sh)),  
      kd:lpOpenKd(),saldo:lpSaldo(),adaDompet:lpAll().some(function(x){return x.e.t==='dp';})  
    };  
  }  
  function renderLaporan(){  
    var box=\$('\#laporan');box.textContent='';  
    var D=today();  
    if(lpForm==='cu'){renderCust(box);return;}  
    if(lpForm==='ev'){renderEv(box);return;}  
    var back=h('button',{type:'button',cls:'btn quiet back',id:'bLapBack',text:'← '+navLabel(backTarget())});back.addEventListener('click',goBack);box.appendChild(back);  
    if(lpForm){lapForm(box,D);return;}  
    if(lpOk){box.appendChild(h('div',{cls:'banner info',id:'lapOk',text:lpOk}));lpOk='';}  
    /\* dompet belanja \*/  
    var sal=lpSaldo(),adaD=lpAll().some(function(x){return x.e.t==='dp';});  
    var wc=h('div',{cls:'card'+(adaD?'':' lap-empty'),id:'lapWallet'});  
    wc.appendChild(h('div',{cls:'who'},h('h3',{text:'Dompet belanja'}),adaD&\&sal\<LOW\_WALLET?h('span',{cls:'st late',text:'saldo tipis'}):null));  
    wc.appendChild(h('p',{cls:'lap-sal',id:'lapSaldo',text:adaD?rp(sal):'Belum diisi'}));  
    wc.appendChild(h('p',{cls:'small muted',text:adaD?'Sisa uang belanja. Setiap Belanja memotong saldo ini.':'Head isi dompet dulu supaya sisa uang belanja terlihat.'}));  
    if(isHead(me)\|\|me.ad){  
      var db=h('button',{type:'button',cls:'btn quiet',id:'bLapDp',text:'Isi dompet'});  
      db.addEventListener('click',function(){lpForm='dp';lpDraft={};lpMsg='';renderLaporan();window.scrollTo(0,0);});wc.appendChild(db);  
    }  
    box.appendChild(wc);  
    /\* kendala terbuka \*/  
    var kd=lpOpenKd();  
    var kc=h('div',{cls:'card'+(kd.length?' warn':''),id:'lapKd'});  
    kc.appendChild(h('div',{cls:'who'},h('h3',{text:'Kendala terbuka'}),h('span',{cls:'st '+(kd.length?'ajukan':'setuju'),text:kd.length?kd.length+' belum selesai':'tidak ada'})));  
    kd.forEach(function(x){kc.appendChild(lapRow(x,true));});  
    box.appendChild(kc);  
    /\* tombol laporan \*/  
    box.appendChild(h('h3',{cls:'amenu-h',text:'Buat laporan'}));  
    var grid=h('div',{cls:'amenu',id:'lapMenu'});  
    LAP.forEach(function(t){  
      if(t.id==='ps'\|\|t.id==='tr')return;   /\* pindah ke menu Prepare dan stok \*/  
      var b=h('button',{type:'button',cls:'acard','data-lap':t.id});  
      b.appendChild(h('div',null,h('b',{text:t.n}),h('small',{text:t.d})));  
      b.addEventListener('click',function(){lpForm=t.id;lpDraft={};lpMsg='';renderLaporan();window.scrollTo(0,0);});  
      grid.appendChild(b);  
    });  
    box.appendChild(grid);  
    /\* riwayat \*/  
    var all=lpAll().filter(function(x){return x.e.t\!=='kd'\|\|x.e.st==='sel';}).slice(0,25);  
    var hc=h('div',{cls:'card',id:'lapHist'});hc.appendChild(h('h3',{text:'Riwayat terbaru'}));  
    if(\!all.length)hc.appendChild(h('p',{cls:'small muted',text:'Belum ada laporan.'}));  
    all.forEach(function(x){hc.appendChild(lapRow(x,false));});  
    box.appendChild(hc);  
  }  
  function lapRow(x,open){  
    var e=x.e,row=h('div',{cls:'lap-row','data-lap-id':x.id});  
    row.appendChild(h('div',{cls:'who'},h('span',{cls:'chip',text:LAPN\[e.t\]}),h('small',{cls:'muted',text:fmtShort(e.d)+' '+(e.a\|\|'').replace(':','.')+' · '+nameOf(e.b)})));  
    row.appendChild(h('p',{cls:'small',text:lpDesc(e)}));  
    if(e.t==='kd'&\&e.st==='sel')row.appendChild(h('p',{cls:'small muted',text:'Selesai oleh '+nameOf(e.sb)+' '+(e.sa\|\|'').replace(':','.')+(e.sn?': '+e.sn:'')}));  
    var act=h('div',{cls:'btnrow'});  
    if(e.t==='kd'&\&e.st\!=='sel'&&(isHead(me)\|\|me.ad)){  
      var sn=h('input',{type:'text',maxlength:'200',placeholder:'Catatan penyelesaian (opsional)','data-sn':x.id});  
      var sb=h('button',{type:'button',cls:'btn quiet','data-sel':x.id,text:'Tandai selesai'});  
      sb.addEventListener('click',function(){setKn(x.id,{st:'sel',sb:me.id,sa:clockT(),sn:sn.value});renderLaporan();});  
      row.appendChild(sn);act.appendChild(sb);  
    }  
    if(lpCan(x)){  
      var rm=h('button',{type:'button',cls:'btn quiet','data-del':x.id,text:'Hapus'});  
      rm.addEventListener('click',function(){setKn(x.id,{x:1});renderLaporan();});act.appendChild(rm);  
    }  
    if(act.childNodes.length)row.appendChild(act);  
    return row;  
  }  
  function lapForm(box,D){  
    var t=lpForm,tn=LAPN\[t\];  
    var card=h('div',{cls:'card',id:'lapForm'});  
    card.appendChild(h('h3',{text:tn}));  
    var f=lpDraft;  
    function txt(label,key,ph,max,id){  
      var i=h('input',{type:'text',maxlength:String(max\|\|60),placeholder:ph\|\|'',id:id});i.value=f\[key\]\|\|'';  
      i.addEventListener('input',function(){f\[key\]=i.value;});return h('label',{cls:'f'},label,i);  
    }  
    function numf(label,key,ph,id){  
      var i=h('input',{type:'number',inputmode:'numeric',min:'0',placeholder:ph\|\|'',id:id});i.value=f\[key\]\|\|'';  
      i.addEventListener('input',function(){f\[key\]=i.value;});return h('label',{cls:'f'},label,i);  
    }  
    function note(label,ph,req,id){  
      var i=h('textarea',{maxlength:'300',placeholder:ph\|\|'',id:id});i.value=f.n\|\|'';i.addEventListener('input',function(){f.n=i.value;});  
      return h('label',{cls:'f'},label,i);  
    }  
    function areaChips(){  
      var row=h('div',{cls:'chips',id:'lapAr'});  
      AREAS.filter(function(a){return a.id\!=='pri'&\&a.id\!=='hd';}).forEach(function(a){  
        var b=h('button',{type:'button','aria-pressed':f.ar===a.id?'true':'false','data-ar':a.id,text:a.label});  
        b.addEventListener('click',function(){f.ar=(f.ar===a.id?'':a.id);renderLaporan();});row.appendChild(b);  
      });  
      return h('div',null,h('p',{cls:'small',text:'Area'}),row);  
    }  
    if(t==='ws'){  
      if(\!f.k)f.k='ke';  
      var sr=h('div',{cls:'chips',id:'wsSub'});  
      WS\_SUB.forEach(function(o){  
        var b=h('button',{type:'button','aria-pressed':f.k===o\[0\]?'true':'false','data-ws':o\[0\],text:o\[1\]});  
        b.addEventListener('click',function(){if(f.k\!==o\[0\]){var n0=f.n;lpDraft=f={k:o\[0\],n:n0};lpMsg='';}renderLaporan();});sr.appendChild(b);  
      });  
      card.appendChild(h('p',{cls:'small',text:'Jenis'}));card.appendChild(sr);  
      card.appendChild(h('p',{cls:'small muted',text:'Nama dan tanggal terisi otomatis: '+me.n+', '+fmtShort(D)+'.'}));  
      var prev=h('p',{cls:'small muted',id:'wsPrev'});  
      function wsUpd(){  
        if(f.k==='ke'){var q=parseInt(f.q,10)\|\|0;prev.textContent=q?(q+' pull shot dihitung '+q\*WS\_SHOT\_G+' g beans ('+WS\_SHOT\_G+' g per shot).'):'Satu angka saja, tidak perlu menulis gram. Tiap pull shot dihitung '+WS\_SHOT\_G+' g.';}  
        else if(f.k==='kf'){prev.textContent='Dose beans yang dipakai untuk brew kalibrasi.';}  
        else prev.textContent='';  
      }  
      function step(label,key,st,id,dec,max,ph){  
        var i=h('input',{type:'text',inputmode:'decimal',placeholder:ph\|\|'0',id:id});i.value=f\[key\]===undefined\|\|f\[key\]===''?'':String(f\[key\]).replace('.',',');  
        function setv(v){f\[key\]=v;wsUpd();}  
        i.addEventListener('input',function(){var v=parseFloat(String(i.value).replace(',','.'));setv(isNaN(v)?'':Math.max(0,Math.min(max,dec?Math.round(v\*10)/10:Math.round(v))));});  
        function bump(dv){var v=parseFloat(String(i.value).replace(',','.'));if(isNaN(v))v=0;v=Math.max(0,Math.min(max,Math.round((v+dv)\*10)/10));if(\!dec)v=Math.round(v);i.value=String(v).replace('.',',');setv(v);}  
        var mi=h('button',{type:'button',cls:'kal-b','aria-label':'Kurangi '+label,text:'−'}),pl=h('button',{type:'button',cls:'kal-b','aria-label':'Tambah '+label,text:'+'});  
        mi.addEventListener('click',function(e){e.preventDefault();bump(-st);});pl.addEventListener('click',function(e){e.preventDefault();bump(st);});  
        return h('label',{cls:'f'},label,h('div',{cls:'kal-num'},mi,i,pl));  
      }  
      function beanSel(opts,hint){  
        var o2=\[\['','Pilih beans'\]\].concat(opts);  
        var s=selIn(o2,f.bi\|\|'','wsBean');  
        s.addEventListener('change',function(){f.bi=s.value;var op=s.options\[s.selectedIndex\];f.i=s.value?op.text:'';});  
        return h('label',{cls:'f'},hint,s);  
      }  
      function whyChips(){  
        var wr=h('div',{cls:'chips',id:'wsWhy'});  
        WS\_WHY.forEach(function(o){var b=h('button',{type:'button','aria-pressed':f.rs===o\[0\]?'true':'false','data-why':o\[0\],text:o\[1\]});b.addEventListener('click',function(){f.rs=f.rs===o\[0\]?'':o\[0\];renderLaporan();});wr.appendChild(b);});  
        return h('div',null,h('p',{cls:'small',text:'Alasan'}),wr);  
      }  
      if(f.k==='ke'){  
        card.appendChild(beanSel(espList(false).map(function(e){return \[e.id,e.n\];}),'Beans espresso'));  
        card.appendChild(step('Jumlah pull shot','q',1,'wsQ',false,99,'mis. 4'));  
      }else if(f.k==='kf'){  
        card.appendChild(beanSel(beanList(false).map(function(b){return \['b\_'+b.id,b.fn\|\|b.n\];}),'Beans filter'));  
        card.appendChild(step('Dose (g)','g',0.5,'wsG',true,999,'mis. 15'));  
      }else if(f.k==='wm'){  
        card.appendChild(txt('Nama produk','i','mis. Americano, Croissant',60,'wsI'));  
        var rec={},ro=\[\];lpAll().forEach(function(x){if(x.e.t==='ws'&\&x.e.k==='wm'&\&x.e.i&&\!rec\[x.e.i\]&\&ro.length\<6){rec\[x.e.i\]=1;ro.push(x.e.i);}});  
        if(ro.length){var rr=h('div',{cls:'chips',id:'wsRec'});ro.forEach(function(nm){var b=h('button',{type:'button','data-rec':nm,text:nm});b.addEventListener('click',function(){f.i=nm;renderLaporan();});rr.appendChild(b);});card.appendChild(rr);}  
        card.appendChild(step('Jumlah (pcs)','q',1,'wsQ',false,999,'mis. 1'));  
        card.appendChild(whyChips());  
      }else{  
        var ps=PREPS().map(function(p){return \[p.id,p.n+' ('+prepUn(p)+')'\];});  
        var s2=selIn(\[\['','Pilih prepare'\]\].concat(ps),f.bi\|\|'','wsBean');  
        s2.addEventListener('change',function(){f.bi=s2.value;var nm='';PREPS().forEach(function(p){if(p.id===s2.value)nm=p.n;});f.i=nm;renderLaporan();});  
        card.appendChild(h('label',{cls:'f'},'Produk prepare',s2));  
        card.appendChild(step('Jumlah ('+wsUnit(f.bi)+')','q',1,'wsQ',false,999,'mis. 1'));  
        card.appendChild(whyChips());  
      }  
      card.appendChild(prev);wsUpd();  
      card.appendChild(note('Catatan','Opsional',false,'lapN'));  
    }else if(t==='ps'\|\|t==='tr'){  
      var sup=SUPS().filter(function(u){return t==='ps'?/pastry/i.test(u.k\|\|''):/tiramisu/i.test(u.k\|\|'');});  
      var row=h('div',{cls:'chips',id:'lapItem'});  
      sup.forEach(function(u){var b=h('button',{type:'button','aria-pressed':f.i===u.n?'true':'false','data-item':u.n,text:u.n});b.addEventListener('click',function(){f.i=u.n;f.other=false;renderLaporan();});row.appendChild(b);});  
      var ob=h('button',{type:'button','aria-pressed':f.other?'true':'false','data-item':'\_x',text:'Lainnya'});ob.addEventListener('click',function(){f.other=true;f.i='';renderLaporan();});row.appendChild(ob);  
      card.appendChild(h('p',{cls:'small',text:'Item'}));card.appendChild(row);  
      if(f.other)card.appendChild(txt('Nama item','i','Nama item',60,'lapI'));  
      var su=lpSup(f.i),jn=(su&\&su.jn)\|\|\[\];  
      if(jn.length){  
        f.j=f.j\|\|{};  
        card.appendChild(h('p',{cls:'small',text:'Jumlah tiap jenis ('+(su.un\|\|'pcs')+'). Kosongkan yang tidak datang.'}));  
        var jg=h('div',{cls:'jgrid',id:'lapJ'}),jt=h('p',{cls:'small jtot',id:'lapJTot'});  
        function jupd(){var t=0;Object.keys(f.j).forEach(function(k){t+=f.j\[k\];});jt.textContent=t?'Total '+t+' '+(su.un\|\|'pcs'):'';}  
        jn.forEach(function(nm){  
          var sl=jslug(nm),inp=h('input',{type:'number',inputmode:'numeric',min:'0',max:'999',placeholder:'0','data-j':sl,'aria-label':nm});  
          if(f.j\[sl\]\!==undefined)inp.value=String(f.j\[sl\]);  
          inp.addEventListener('input',function(){if(inp.value===''\|\|+inp.value===0)delete f.j\[sl\];else f.j\[sl\]=Math.max(0,Math.min(999,Math.round(+inp.value)\|\|0));jupd();});  
          jg.appendChild(h('label',{cls:'jrow'},h('span',{text:nm}),inp));  
        });  
        jupd();jg.appendChild(jt);card.appendChild(jg);  
        card.appendChild(txt('Batch dan tanggal kirim','bt','mis. batch 218 (31-2) / (1/3)',40,'lapBt'));  
      }else{  
        card.appendChild(numf('Jumlah ('+(t==='tr'?'porsi':'pcs')+')','q',t==='tr'?'mis. 12 (1 loyang)':'mis. 12','lapQ'));  
        if(t==='tr'){var lb=h('button',{type:'button',cls:'btn quiet',id:'lapLoyang',text:'1 loyang \= 12 porsi'});lb.addEventListener('click',function(){f.q='12';renderLaporan();});card.appendChild(lb);}  
      }  
      card.appendChild(note('Catatan','Keterangan lain (opsional)',false,'lapN'));  
    }else if(t==='bl'){  
      card.appendChild(txt('Beli apa','i','mis. susu, es batu',60,'lapI'));  
      card.appendChild(numf('Nominal (Rp)','m','mis. 45000','lapM'));  
      card.appendChild(note('Catatan','Toko atau keterangan lain',false,'lapN'));  
      var sal=lpSaldo(),m=parseInt(f.m,10)\|\|0;  
      card.appendChild(h('p',{cls:'small muted',id:'lapPrev',text:lpAll().some(function(x){return x.e.t==='dp';})?('Saldo dompet '+rp(sal)+(m?' menjadi '+rp(sal-m):'')+'.'):'Dompet belanja belum diisi head, jadi saldo belum terhitung.'}));  
    }else if(t==='rs'){  
      card.appendChild(txt('Barang apa','i','mis. gelas, piring',60,'lapI'));  
      card.appendChild(numf('Jumlah','q','mis. 2','lapQ'));  
      card.appendChild(areaChips());  
      card.appendChild(note('Catatan','Penyebab atau keterangan lain',false,'lapN'));  
    }else if(t==='kd'){  
      card.appendChild(areaChips());  
      card.appendChild(note('Apa masalahnya','mis. AC di guest area bocor',true,'lapN'));  
    }else if(t==='dp'){  
      card.appendChild(numf('Nominal isi dompet (Rp)','m','mis. 300000','lapM'));  
      card.appendChild(note('Catatan','Opsional',false,'lapN'));  
    }  
    var msg=h('p',{cls:'small',id:'lapMsg',style:'color:var(--miss)',text:lpMsg});card.appendChild(msg);  
    var row2=h('div',{cls:'btnrow'});  
    var sv=h('button',{type:'button',cls:'btn',id:'bLapSave',text:'Simpan laporan'});  
    sv.addEventListener('click',function(){  
      var e={t:t,i:(f.i\|\|'').trim(),q:parseInt(f.q,10)\|\|0,m:parseInt(f.m,10)\|\|0,ar:f.ar\|\|'',n:(f.n\|\|'').trim(),bt:(f.bt\|\|'').trim(),j:{}};  
      if(t==='ps'&\&lpSup(e.i)&&(lpSup(e.i).jn\|\|\[\]).length){e.j=cleanJ(f.j\|\|{});e.q=0;Object.keys(e.j).forEach(function(k){e.q+=e.j\[k\];});}  
      var err='';  
      if(t==='ws'){  
        e.k=f.k\|\|'ke';e.bi=f.bi\|\|'';e.i=(f.i\|\|'').trim();e.q=parseInt(f.q,10)\|\|0;e.g=parseFloat(String(f.g\|\|'').replace(',','.'))\|\|0;e.rs=(e.k==='ke'\|\|e.k==='kf')?'kal':(f.rs\|\|'');  
        if(e.k==='ke'){if(\!e.bi)err='Pilih beans dulu.';else if(\!e.q)err='Isi jumlah pull shot.';}  
        else if(e.k==='kf'){if(\!e.bi)err='Pilih beans dulu.';else if(\!e.g)err='Isi dose beans.';}  
        else if(e.k==='wm'){if(\!e.i)err='Tulis nama produk.';else if(\!e.q)err='Isi jumlahnya.';else if(\!e.rs)err='Pilih alasannya.';}  
        else{if(\!e.bi)err='Pilih produk prepare.';else if(\!e.q)err='Isi jumlahnya.';else if(\!e.rs)err='Pilih alasannya.';}  
      }else if(t==='ps'\|\|t==='tr'){if(\!e.i)err='Pilih atau tulis item dulu.';else if(\!e.q)err='Isi jumlahnya.';}  
      else if(t==='bl'){if(\!e.i)err='Tulis beli apa.';else if(\!e.m)err='Isi nominalnya.';}  
      else if(t==='rs'){if(\!e.i)err='Tulis barang apa.';else if(\!e.q)err='Isi jumlahnya.';}  
      else if(t==='kd'){if(\!e.n)err='Tulis masalahnya.';}  
      else if(t==='dp'){if(\!e.m)err='Isi nominalnya.';}  
      if(err){lpMsg=err;renderLaporan();return;}  
      if(\!lpAdd(e)){lpMsg='Tidak bisa disimpan. Cek isian.';renderLaporan();return;}  
      lpForm='';lpDraft={};lpMsg='';lpOk=(t==='ws'?'Waste tersimpan.':'');  
      if(t==='ws'&\&lpFromKal&\&navFrom==='kal'){lpFromKal=false;lpOk='';goBack();return;}  
      lpFromKal=false;renderLaporan();window.scrollTo(0,0);  
    });  
    var no=h('button',{type:'button',cls:'btn quiet',id:'bLapCancel',text:'Batal'});  
    no.addEventListener('click',function(){var k=lpFromKal;lpForm='';lpDraft={};lpMsg='';lpFromKal=false;if(k&\&navFrom==='kal'){goBack();return;}renderLaporan();});  
    row2.append(sv,no);card.appendChild(row2);  
    box.appendChild(card);  
  }

  /\* \================= PELANGGAN LOYAL \=================  
     Satu kartu per pelanggan di S.kn\['c\_\<id\>'\] (persisten). Dibuka dari Laporan \> Pelanggan loyal.  
     Nomor HP disamarkan untuk staf biasa; head dan admin melihat penuh. Wajib centang persetujuan pelanggan. \*/  
  var CU\_SR=\[\['dt','Datang langsung'\],\['ig','Instagram'\],\['tm','Teman atau keluarga'\],\['ln','Lainnya'\]\];  
  var cuMode='list',cuQ='',cuEdit='',cuDraft={},cuMsg='',cuLim=30,cuTxt='';  
  function cuSrLabel(k){for(var i=0;i\<CU\_SR.length;i++)if(CU\_SR\[i\]\[0\]===k)return CU\_SR\[i\]\[1\];return '';}  
  function cuPh(s){  
    var p=String(s\|\|'').replace(/\[^0-9+\]/g,'');  
    if(p.indexOf('+62')===0)p='0'+p.slice(3);else if(p.indexOf('62')===0)p='0'+p.slice(2);  
    return p.replace(/\\+/g,'');  
  }  
  function cuPhShow(p,full){  
    if(\!p)return '-';  
    if(full\|\|p.length\<8)return p;  
    return p.slice(0,4)+'xxxx'+p.slice(-3);  
  }  
  function cuAll(){  
    var out=\[\];Object.keys(S.kn).forEach(function(k){if(k.indexOf('c\_')\!==0)return;var e=S.kn\[k\];if(e&&\!e.x)out.push({id:k,e:e});});  
    out.sort(function(a,b){return a.e.n.toLowerCase()\<b.e.n.toLowerCase()?-1:a.e.n.toLowerCase()\>b.e.n.toLowerCase()?1:0;});  
    return out;  
  }  
  function cuFull(){return isHead(me)\|\|me.ad;}  
  function cuBdText(bd){if(\!bd)return '';var m=parseInt(bd.slice(0,2),10),d=parseInt(bd.slice(3),10);return d+' '+BLN\[m-1\];}  
  /\* hari menuju ulang tahun berikutnya (0 \= hari ini) \*/  
  function cuBdIn(bd,D){  
    if(\!bd)return null;  
    var m=parseInt(bd.slice(0,2),10),d=parseInt(bd.slice(3),10),t=parse(D),y=t.getFullYear();  
    var a=new Date(y,m-1,d),b=new Date(y,t.getMonth(),t.getDate());  
    if(a\<b)a=new Date(y+1,m-1,d);  
    return Math.round((a-b)/86400000);  
  }  
  function cuTsv(){  
    var rows=\[\['Nama','No HP','Ulang tahun','Minuman favorit','Preferensi','Alergi atau pantangan','Sumber','Terdaftar','Dicatat oleh','Catatan'\]\];  
    cuAll().forEach(function(x){var e=x.e;rows.push(\[e.n,e.p,cuBdText(e.bd),e.fv,e.pf,e.al,cuSrLabel(e.sr),e.d,nameOf(e.b),e.nt\].map(function(v){return String(v\|\|'').replace(/\[\\t\\r\\n\]+/g,' ');}));});  
    return rows.map(function(r){return r.join('\\t');}).join('\\n');  
  }  
  function cuSave(f,id){  
    var nm=(f.n\|\|'').trim(),ph=cuPh(f.p);  
    if(\!nm)return 'Tulis nama pelanggan dulu.';  
    if(ph.length\<9\|\|ph.length\>15)return 'Nomor HP belum benar. Tulis 9 sampai 15 angka, mis. 0812xxxxxxx.';  
    var dup=null;cuAll().forEach(function(x){if(x.id\!==id&\&x.e.p===ph)dup=x.e;});  
    if(dup)return 'Nomor ini sudah terdaftar atas nama '+dup.n+'. Cari namanya di daftar, lalu pakai Ubah.';  
    var bd='';  
    if(f.bdd\|\|f.bdm){  
      var dd=parseInt(f.bdd,10),mm=parseInt(f.bdm,10);  
      if(\!(dd\>=1&\&dd\<=31)\|\|\!(mm\>=1&\&mm\<=12))return 'Ulang tahun: isi tanggal dan bulan dua-duanya, atau kosongkan dua-duanya.';  
      bd=(mm\<10?'0':'')+mm+'-'+(dd\<10?'0':'')+dd;  
    }  
    if(\!f.cs)return 'Centang dulu: pelanggan setuju datanya disimpan.';  
    var patch={n:nm,p:ph,bd:bd,fv:f.fv\|\|'',pf:f.pf\|\|'',al:f.al\|\|'',sr:f.sr\|\|'',cs:1,nt:f.nt\|\|''};  
    if(id){setKn(id,patch);return '';}  
    patch.d=today();patch.b=me.id;patch.a=clockT();  
    return setKn('c\_'+idn(),patch)?'':'Data belum bisa disimpan.';  
  }  
  function renderCust(box){  
    var back=h('button',{type:'button',cls:'btn quiet back',id:'bCuBack',text:'← Laporan'});  
    back.addEventListener('click',function(){lpForm='';cuMode='list';cuQ='';cuTxt='';renderLaporan();window.scrollTo(0,0);});  
    box.appendChild(back);  
    if(cuMode==='form'){custForm(box);return;}  
    var all=cuAll(),full=cuFull(),D=today();  
    var top=h('div',{cls:'card',id:'cuTop'});  
    top.appendChild(h('h3',{text:'Pelanggan loyal'}));  
    top.appendChild(h('p',{cls:'small muted',id:'cuCount',text:all.length+' pelanggan terdaftar'+(full?'':'. Nomor HP disamarkan, hanya head yang melihat lengkap.')}));  
    if(cuMsg){top.appendChild(h('div',{cls:'banner info',id:'cuOk',text:cuMsg}));cuMsg='';}  
    var add=h('button',{type:'button',cls:'btn',id:'bCuAdd',text:'Tambah pelanggan'});  
    add.addEventListener('click',function(){cuMode='form';cuEdit='';cuDraft={};cuMsg='';renderLaporan();window.scrollTo(0,0);});  
    top.appendChild(add);  
    box.appendChild(top);  
    var bdl=all.filter(function(x){var n=cuBdIn(x.e.bd,D);return n\!==null&\&n\<=7;});  
    if(bdl.length){  
      var bc=h('div',{cls:'card',id:'cuBd'});bc.appendChild(h('h3',{text:'Ulang tahun 7 hari ke depan'}));  
      bdl.sort(function(a,b){return cuBdIn(a.e.bd,D)-cuBdIn(b.e.bd,D);}).forEach(function(x){var n=cuBdIn(x.e.bd,D);bc.appendChild(h('p',{cls:'small',text:x.e.n+' · '+cuBdText(x.e.bd)+(n===0?' (hari ini)':'')}));});  
      box.appendChild(bc);  
    }  
    var lc=h('div',{cls:'card',id:'cuList'});  
    var q=h('input',{type:'text',id:'cuQ',placeholder:'Cari nama, nomor, atau minuman',autocomplete:'off'});q.value=cuQ;  
    var lst=h('div',{id:'cuRows'});  
    function fill(){  
      lst.textContent='';  
      var s=cuQ.trim().toLowerCase(),sd=cuPh(s);  
      var rows=all.filter(function(x){var e=x.e;return \!s\|\|e.n.toLowerCase().indexOf(s)\>=0\|\|(sd&\&e.p.indexOf(sd)\>=0)\|\|(e.fv\|\|'').toLowerCase().indexOf(s)\>=0;});  
      if(\!rows.length){lst.appendChild(h('p',{cls:'small muted',id:'cuEmpty',text:all.length?'Tidak ada yang cocok.':'Belum ada pelanggan. Tekan Tambah pelanggan.'}));return;}  
      rows.slice(0,cuLim).forEach(function(x){  
        var e=x.e,row=h('div',{cls:'lap-row','data-cu':x.id});  
        row.appendChild(h('div',{cls:'who'},h('b',{text:e.n}),h('small',{cls:'muted',text:cuPhShow(e.p,full)})));  
        var l2=\[\];if(e.fv)l2.push('Favorit: '+e.fv);if(e.pf)l2.push(e.pf);if(e.bd)l2.push('Ulang tahun '+cuBdText(e.bd));  
        if(l2.length)row.appendChild(h('p',{cls:'small',text:l2.join(' · ')}));  
        if(e.al)row.appendChild(h('p',{cls:'small',style:'color:var(--miss)',text:'Alergi atau pantangan: '+e.al}));  
        row.appendChild(h('p',{cls:'small muted',text:'Terdaftar '+fmtShort(e.d)+' oleh '+nameOf(e.b)+(e.nt?' · '+e.nt:'')}));  
        var act=h('div',{cls:'btnrow'});  
        var ed=h('button',{type:'button',cls:'btn quiet','data-edit':x.id,text:'Ubah'});  
        ed.addEventListener('click',function(){cuMode='form';cuEdit=x.id;cuDraft={n:e.n,p:e.p,bdd:e.bd?String(parseInt(e.bd.slice(3),10)):'',bdm:e.bd?String(parseInt(e.bd.slice(0,2),10)):'',fv:e.fv,pf:e.pf,al:e.al,sr:e.sr,cs:e.cs,nt:e.nt};cuMsg='';renderLaporan();window.scrollTo(0,0);});  
        act.appendChild(ed);  
        if(full){  
          var rm=h('button',{type:'button',cls:'btn quiet','data-cudel':x.id,text:'Hapus'});  
          rm.addEventListener('click',function(){if(row.getAttribute('data-ask')\!=='1'){row.setAttribute('data-ask','1');rm.textContent='Yakin hapus?';return;}setKn(x.id,{x:1});cuMsg='Pelanggan dihapus.';renderLaporan();});  
          act.appendChild(rm);  
        }  
        row.appendChild(act);lst.appendChild(row);  
      });  
      if(rows.length\>cuLim){var mo=h('button',{type:'button',cls:'btn quiet',id:'bCuMore',text:'Tampilkan lebih banyak ('+(rows.length-cuLim)+')'});mo.addEventListener('click',function(){cuLim+=30;fill();});lst.appendChild(mo);}  
    }  
    q.addEventListener('input',function(){cuQ=q.value;cuLim=30;fill();});  
    lc.appendChild(q);lc.appendChild(lst);box.appendChild(lc);fill();  
    if(full&\&all.length){  
      var cc=h('div',{cls:'card',id:'cuCopy'});  
      cc.appendChild(h('h3',{text:'Salin semua data'}));  
      cc.appendChild(h('p',{cls:'small muted',text:'Untuk ditempel ke Google Sheets atau Excel. Simpan di tempat yang aman dan jangan dibagikan ke luar tim.'}));  
      var ta=h('textarea',{id:'cuTxt',readonly:true,rows:'5',hidden:true});  
      var msg=h('p',{cls:'small muted',id:'cuCopyMsg'});  
      var bt=h('button',{type:'button',cls:'btn quiet',id:'bCuCopy',text:'Salin daftar'});  
      bt.addEventListener('click',function(){  
        var t=cuTsv(),ok=false;  
        try{if(navigator.clipboard&\&navigator.clipboard.writeText){navigator.clipboard.writeText(t);ok=true;}}catch(e){ok=false;}  
        ta.hidden=false;ta.value=t;try{ta.select();}catch(e2){}  
        msg.textContent=ok?'Tersalin. Kalau gagal, tekan lama di kotak lalu Salin.':'Tekan lama di kotak, lalu Salin.';  
      });  
      cc.appendChild(bt);cc.appendChild(msg);cc.appendChild(ta);box.appendChild(cc);  
    }  
  }  
  function custForm(box){  
    var f=cuDraft,card=h('div',{cls:'card',id:'cuForm'});  
    card.appendChild(h('h3',{text:cuEdit?'Ubah pelanggan':'Pelanggan loyal baru'}));  
    card.appendChild(h('p',{cls:'small muted',text:cuEdit?'Perubahan langsung tersimpan untuk semua perangkat.':'Dicatat oleh '+me.n+', '+fmtShort(today())+'. Tanyakan dulu ke pelanggan, jangan mengisi diam-diam.'}));  
    function txt(label,key,ph,max,id,type){  
      var i=h('input',{type:type\|\|'text',maxlength:String(max\|\|60),placeholder:ph\|\|'',id:id});i.value=f\[key\]\|\|'';  
      i.addEventListener('input',function(){f\[key\]=i.value;});return h('label',{cls:'f'},label,i);  
    }  
    card.appendChild(txt('Nama','n','Nama panggilan atau lengkap',60,'cuN'));  
    var pl=txt('No. HP atau WhatsApp','p','mis. 0812xxxxxxx',20,'cuP');pl.querySelector('input').setAttribute('inputmode','tel');card.appendChild(pl);  
    var bd=h('input',{type:'number',inputmode:'numeric',min:'1',max:'31',placeholder:'Tgl',id:'cuBdd'});bd.value=f.bdd\|\|'';bd.addEventListener('input',function(){f.bdd=bd.value;});  
    var bm=selIn(\[\['','Bulan'\]\].concat(BLNF.map(function(m,i){return \[String(i+1),m\];})),f.bdm\|\|'','cuBdm');bm.addEventListener('change',function(){f.bdm=bm.value;});  
    card.appendChild(h('label',{cls:'f'},'Ulang tahun (opsional, tanpa tahun)',h('div',{cls:'btnrow'},bd,bm)));  
    card.appendChild(txt('Minuman favorit','fv','mis. Es kopi susu',80,'cuFv'));  
    card.appendChild(txt('Preferensi','pf','mis. less sugar, oat milk',80,'cuPf'));  
    card.appendChild(txt('Alergi atau pantangan','al','mis. alergi kacang, tidak minum susu',100,'cuAl'));  
    var sr=h('div',{cls:'chips',id:'cuSr'});  
    CU\_SR.forEach(function(o){var b=h('button',{type:'button','aria-pressed':f.sr===o\[0\]?'true':'false','data-sr':o\[0\],text:o\[1\]});b.addEventListener('click',function(){f.sr=f.sr===o\[0\]?'':o\[0\];sr.querySelectorAll('button').forEach(function(x){x.setAttribute('aria-pressed',x.getAttribute('data-sr')===f.sr?'true':'false');});});sr.appendChild(b);});  
    card.appendChild(h('p',{cls:'small',text:'Tahu Kopi Parang dari mana'}));card.appendChild(sr);  
    var nt=h('textarea',{maxlength:'300',placeholder:'Opsional',id:'cuNt'});nt.value=f.nt\|\|'';nt.addEventListener('input',function(){f.nt=nt.value;});  
    card.appendChild(h('label',{cls:'f'},'Catatan',nt));  
    var cs=h('input',{type:'checkbox',id:'cuCs'});cs.checked=\!\!f.cs;cs.addEventListener('change',function(){f.cs=cs.checked?1:0;});  
    card.appendChild(h('label',{cls:'f cu-cs'},cs,' Pelanggan setuju datanya disimpan Kopi Parang untuk sapaan dan promo.'));  
    var msg=h('p',{cls:'small',id:'cuMsg',style:'color:var(--miss)',text:''});card.appendChild(msg);  
    var sv=h('button',{type:'button',cls:'btn',id:'bCuSave',text:'Simpan pelanggan'}),cn=h('button',{type:'button',cls:'btn quiet',id:'bCuCancel',text:'Batal'});  
    sv.addEventListener('click',function(){  
      var er=cuSave(f,cuEdit);  
      if(er){msg.textContent=er;return;}  
      cuMsg=cuEdit?'Perubahan tersimpan.':'Pelanggan tersimpan.';cuMode='list';cuEdit='';cuDraft={};renderLaporan();window.scrollTo(0,0);  
    });  
    cn.addEventListener('click',function(){cuMode='list';cuEdit='';cuDraft={};renderLaporan();window.scrollTo(0,0);});  
    card.appendChild(h('div',{cls:'btnrow'},sv,cn));  
    box.appendChild(card);  
  }

  /\* \================= EVENT DAN TASK \=================  
     Pemberitahuan yang harus dilihat staf: event, meeting, reservasi, task khusus, pengumuman.  
     Disimpan di S.kn\['v\_\<id\>'\]. Tanda "sudah baca" tiap orang \= S.kn\['w\_\<id\>\|\<uid\>'\] (kunci terpisah supaya dua orang yang menekan bersamaan tidak saling menimpa). \*/  
  var EV\_K=\[\['ev','Event'\],\['mt','Meeting'\],\['rs','Reservasi'\],\['tk','Task'\],\['an','Pengumuman'\]\];  
  var EV\_FOR=\[\['all','Semua shift'\],\['pg','Shift pagi'\],\['sr','Shift sore'\]\];  
  var evMode='list',evEdit='',evDraft={},evMsg='',evOk='',evHist=false;  
  function evKLabel(k){for(var i=0;i\<EV\_K.length;i++)if(EV\_K\[i\]\[0\]===k)return EV\_K\[i\]\[1\];return 'Event';}  
  function evForLabel(k){for(var i=0;i\<EV\_FOR.length;i++)if(EV\_FOR\[i\]\[0\]===k)return EV\_FOR\[i\]\[1\];return 'Semua shift';}  
  function evAll(){  
    var out=\[\];Object.keys(S.kn).forEach(function(k){if(k.indexOf('v\_')\!==0)return;var e=S.kn\[k\];if(e&&\!e.x)out.push({id:k,e:e});});  
    out.sort(function(a,b){var x=a.e.d+(a.e.t1\|\|'99:99'),y=b.e.d+(b.e.t1\|\|'99:99');return x\<y?-1:x\>y?1:0;});  
    return out;  
  }  
  function evReadKey(id,uid){return 'w\_'+id+'\|'+uid;}  
  function evIsRead(id,uid){return \!\!S.kn\[evReadKey(id,uid)\];}  
  function evMarkRead(id){  
    if(\!me\|\|me.ad)return;  
    var key=evReadKey(id,me.id);if(key.length\>60)return;  
    if(\!S.kn\[key\])setKn(key,{e:id,w:me.id,a:clockT(),d:today()});  
  }  
  function evReaders(){return staffList().filter(function(x){return \!x.ad;});}  
  function evReadCount(id){var n=0;evReaders().forEach(function(u){if(evIsRead(id,u.id))n++;});return n;}  
  function evCanMake(k){return isHead(me)\|\|me.ad\|\|k==='rs';}  
  function evCan(e){return isHead(me)\|\|me.ad\|\|(e.k==='rs'&\&e.b===me.id);}  
  function evDayText(d,D){  
    if(d===D)return 'Hari ini';if(d===addDays(D,1))return 'Besok';if(d===addDays(D,-1))return 'Kemarin';  
    return fmt(d);  
  }  
  function evTime(e){return e.t1?(e.t1.replace(':','.')+(e.t2?'–'+e.t2.replace(':','.'):'')):'';}  
  function evOverdue(e,D){return e.k==='tk'&\&e.st\!=='sel'&\&e.d\<D;}  
  /\* mana yang disorot di Beranda: hari ini dan besok, task terbuka yang jatuh tempo besok atau lewat, yang ditandai penting sampai 3 hari lagi, pengumuman 3 hari \*/  
  function evNow(D){  
    var sh=null;try{var mine=myAtt(D,me.id);if(mine.length)sh=pickShift(D);}catch(e){sh=null;}  
    return evAll().filter(function(x){  
      var e=x.e;  
      if(e.fr\!=='all'&\&sh&\&e.fr\!==sh&&\!(isHead(me)\|\|me.ad))return false;  
      if(e.k==='tk'){return e.st\!=='sel'&\&e.d\<=addDays(D,1);}  
      if(e.k==='an')return e.d\<=D&\&D\<=addDays(e.d,2);  
      if(e.d\<D)return false;  
      if(e.d\<=addDays(D,1))return true;  
      return \!\!e.pr&\&e.d\<=addDays(D,3);  
    });  
  }  
  function evUnread(D){  
    if(\!me\|\|me.ad)return 0;  
    return evNow(D).filter(function(x){return \!evIsRead(x.id,me.id);}).length;  
  }  
  function evRow(x,D,compact){  
    var e=x.e,id=x.id,rd=\!me.ad&\&evIsRead(id,me.id),od=evOverdue(e,D);  
    var row=h('div',{cls:'ev-row'+(e.pr?' pr':'')+(od?' od':'')+(\!rd&&\!me.ad?' un':''),'data-ev':id});  
    row.appendChild(h('div',{cls:'ev-h'},h('span',{cls:'chip',text:evKLabel(e.k)}),e.pr?h('span',{cls:'st late',text:'Penting'}):null,od?h('span',{cls:'st late',text:'Terlambat'}):null,h('small',{cls:'muted',text:evDayText(e.d,D)+(evTime(e)?' · '+evTime(e):'')})));  
    row.appendChild(h('b',{cls:'ev-t',text:e.n\|\|(e.k==='rs'?'Reservasi '+e.pn:'-')}));  
    var l2=\[\];  
    if(e.k==='rs'){if(e.pn)l2.push('Atas nama '+e.pn);if(e.px)l2.push(e.px+' orang');if(e.ar)l2.push(e.ar);if(e.ph)l2.push('HP '+e.ph);}  
    if(e.k==='tk')l2.push('Penanggung jawab: '+(e.pic?nameOf(e.pic):'siapa saja'));  
    if(e.fr\!=='all')l2.push(evForLabel(e.fr));  
    if(l2.length)row.appendChild(h('p',{cls:'small',text:l2.join(' · ')}));  
    if(e.nt)row.appendChild(h('p',{cls:'small ev-n',text:e.nt}));  
    var act=h('div',{cls:'btnrow'});  
    if(\!me.ad){  
      if(rd)act.appendChild(h('span',{cls:'small muted ev-ok',text:'Sudah dibaca'}));  
      else{  
        var rb=h('button',{type:'button',cls:'btn'+(compact?'':' quiet'),'data-evread':id,text:'Sudah saya baca'});  
        rb.addEventListener('click',function(){evMarkRead(id);refreshEv();});act.appendChild(rb);  
      }  
    }  
    if(e.k==='tk'&\&e.st\!=='sel'&&(isHead(me)\|\|me.ad\|\|\!e.pic\|\|e.pic===me.id)){  
      var db=h('button',{type:'button',cls:'btn quiet','data-evdone':id,text:'Task selesai'});  
      db.addEventListener('click',function(){if(\!me.ad)evMarkRead(id);setKn(id,{st:'sel',sb:me.id,sa:clockT()});refreshEv();});act.appendChild(db);  
    }  
    if(act.childNodes.length)row.appendChild(act);  
    if(e.k==='tk'&\&e.st==='sel')row.appendChild(h('p',{cls:'small muted',text:'Selesai oleh '+nameOf(e.sb)+' '+(e.sa\|\|'').replace(':','.')}));  
    if(isHead(me)\|\|me.ad){  
      var rs=evReaders(),un=rs.filter(function(u){return \!evIsRead(id,u.id);}).map(function(u){return u.n;});  
      row.appendChild(h('p',{cls:'small muted ev-rd',text:'Dibaca '+(rs.length-un.length)+' dari '+rs.length+(un.length&\&un.length\<=6?'. Belum: '+un.join(', '):'')}));  
    }  
    return row;  
  }  
  function refreshEv(){if(curTab==='home')renderHome();else if(curTab==='laporan')renderLaporan();else if(curTab==='raport')renderRaport();}  
  /\* kartu sorotan di Beranda \*/  
  /\* pop-up hanya untuk item Penting yang belum dibaca, sekali per sesi buka app \*/  
  var evPopSeen={};  
  function evPopMaybe(){  
    if(\!me\|\|me.ad\|\|document.getElementById('evPop'))return;  
    var D=today();  
    var list=evNow(D).filter(function(x){return x.e.pr&&\!evIsRead(x.id,me.id)&&\!evPopSeen\[x.id\];});  
    if(\!list.length)return;  
    list.forEach(function(x){evPopSeen\[x.id\]=1;});  
    var ov=h('div',{cls:'ev-pop',id:'evPop',role:'dialog','aria-modal':'true'});  
    var box=h('div',{cls:'ev-pop-box card'});  
    box.appendChild(h('h3',{text:'Penting hari ini'}));  
    list.slice(0,4).forEach(function(x){  
      var e=x.e;  
      box.appendChild(h('div',{cls:'ev-pop-i'},h('b',{text:evKLabel(e.k)+': '+(e.n\|\|'-')}),h('small',{text:evDayText(e.d,D)+(evTime(e)?' · '+evTime(e):'')}),e.nt?h('p',{cls:'small',text:e.nt}):null));  
    });  
    if(list.length\>4)box.appendChild(h('p',{cls:'small muted',text:(list.length-4)+' lainnya ada di Beranda.'}));  
    var ok=h('button',{type:'button',cls:'btn',id:'bEvPopRead',text:'Sudah saya baca'});  
    ok.addEventListener('click',function(){list.forEach(function(x){evMarkRead(x.id);});ov.remove();refreshEv();});  
    var later=h('button',{type:'button',cls:'btn quiet',id:'bEvPopLater',text:'Nanti'});  
    later.addEventListener('click',function(){ov.remove();});  
    box.appendChild(ok);box.appendChild(later);  
    ov.appendChild(box);document.body.appendChild(ov);  
  }  
  function renderEvHome(box,D){  
    if(\!me)return;  
    var list=evNow(D);if(\!list.length)return;  
    var un=me.ad?0:list.filter(function(x){return \!evIsRead(x.id,me.id);}).length;  
    list.sort(function(a,b){var ua=(\!me.ad&&\!evIsRead(a.id,me.id))?0:1,ub=(\!me.ad&&\!evIsRead(b.id,me.id))?0:1;return ua-ub\|\|(b.e.pr\|\|0)-(a.e.pr\|\|0);});  
    var card=h('div',{cls:'card ev-card'+(un?' un':''),id:'evCard'});  
    card.appendChild(h('div',{cls:'who'},h('h3',{text:'Perhatian'}),h('span',{cls:'st '+(un?'late':'setuju'),id:'evBadge',text:un?un+' belum dibaca':'semua sudah dibaca'})));  
    list.slice(0,5).forEach(function(x){card.appendChild(evRow(x,D,true));});  
    if(list.length\>5)card.appendChild(h('p',{cls:'small muted',text:(list.length-5)+' lainnya ada di Laporan \> Event dan task.'}));  
    var go=h('button',{type:'button',cls:'btn quiet',id:'bEvAll',text:'Semua event dan task'});  
    go.addEventListener('click',function(){lpForm='ev';evMode='list';goTab('laporan');});  
    card.appendChild(go);  
    box.appendChild(card);  
  }  
  /\* banner kecil di Checklist \*/  
  function evKerjaBanner(top){  
    var n=evUnread(today());if(\!n)return;  
    var b=h('button',{type:'button',cls:'hm-chip warn',id:'evKerja'},h('i'),h('span',{text:n+' pemberitahuan belum dibaca. Buka Beranda.'}));  
    b.addEventListener('click',function(){showTab('home');window.scrollTo(0,0);});top.appendChild(h('div',{cls:'hm-chips'},b));  
  }  
  function renderEv(box){  
    var D=today();  
    var back=h('button',{type:'button',cls:'btn quiet back',id:'bEvBack',text:'← Laporan'});  
    back.addEventListener('click',function(){lpForm='';evMode='list';evEdit='';evDraft={};renderLaporan();window.scrollTo(0,0);});  
    box.appendChild(back);  
    if(evMode==='form'){evForm(box,D);return;}  
    var top=h('div',{cls:'card',id:'evTop'});  
    top.appendChild(h('h3',{text:'Event dan task'}));  
    top.appendChild(h('p',{cls:'small muted',text:(isHead(me)\|\|me.ad)?'Yang dibuat di sini tampil di Beranda semua staf sampai dibaca.':'Head membuat event, meeting, task, dan pengumuman. Anda bisa menambah reservasi.'}));  
    if(evOk){top.appendChild(h('div',{cls:'banner info',id:'evOk',text:evOk}));evOk='';}  
    var row=h('div',{cls:'chips',id:'evNew'});  
    EV\_K.filter(function(k){return evCanMake(k\[0\]);}).forEach(function(k){  
      var b=h('button',{type:'button','aria-pressed':'false','data-evnew':k\[0\],text:'+ '+k\[1\]});  
      b.addEventListener('click',function(){evMode='form';evEdit='';evDraft={k:k\[0\],fr:'all',d:D,pr:0};evMsg='';renderLaporan();window.scrollTo(0,0);});row.appendChild(b);  
    });  
    top.appendChild(row);box.appendChild(top);  
    var all=evAll(),openL=all.filter(function(x){return x.e.k==='tk'?x.e.st\!=='sel':x.e.d\>=D;}),past=all.filter(function(x){return openL.indexOf(x)\<0;}).reverse();  
    var oc=h('div',{cls:'card',id:'evOpen'});oc.appendChild(h('h3',{text:'Akan datang dan task terbuka'}));  
    if(\!openL.length)oc.appendChild(h('p',{cls:'small muted',id:'evEmpty',text:'Belum ada. Tekan tombol \+ di atas.'}));  
    openL.forEach(function(x){oc.appendChild(evFull(x,D));});  
    box.appendChild(oc);  
    var pc=h('div',{cls:'card',id:'evPast'});  
    var tg=h('button',{type:'button',cls:'btn quiet',id:'bEvHist',text:(evHist?'Sembunyikan':'Lihat')+' riwayat ('+past.length+')'});  
    tg.addEventListener('click',function(){evHist=\!evHist;renderLaporan();});pc.appendChild(tg);  
    if(evHist)past.slice(0,30).forEach(function(x){pc.appendChild(evFull(x,D));});  
    if(past.length)box.appendChild(pc);  
  }  
  function evFull(x,D){  
    var row=evRow(x,D,false),e=x.e;  
    if(evCan(e)){  
      var act=h('div',{cls:'btnrow'});  
      var ed=h('button',{type:'button',cls:'btn quiet','data-evedit':x.id,text:'Ubah'});  
      ed.addEventListener('click',function(){evMode='form';evEdit=x.id;evDraft=cp(e);evMsg='';renderLaporan();window.scrollTo(0,0);});  
      var rm=h('button',{type:'button',cls:'btn quiet','data-evdel':x.id,text:'Hapus'});  
      rm.addEventListener('click',function(){if(rm.getAttribute('data-ask')\!=='1'){rm.setAttribute('data-ask','1');rm.textContent='Yakin hapus?';return;}setKn(x.id,{x:1});evOk='Dihapus.';renderLaporan();});  
      act.appendChild(ed);act.appendChild(rm);row.appendChild(act);  
    }  
    return row;  
  }  
  function evForm(box,D){  
    var f=evDraft,k=f.k\|\|'ev',card=h('div',{cls:'card',id:'evForm'});  
    card.appendChild(h('h3',{text:(evEdit?'Ubah ':'Baru: ')+evKLabel(k).toLowerCase()}));  
    function txt(label,key,ph,max,id,type){  
      var i=h('input',{type:type\|\|'text',maxlength:String(max\|\|80),placeholder:ph\|\|'',id:id});i.value=f\[key\]\|\|'';  
      i.addEventListener('input',function(){f\[key\]=i.value;});i.addEventListener('change',function(){f\[key\]=i.value;});return h('label',{cls:'f'},label,i);  
    }  
    var ph0={ev:'mis. Live music Sabtu',mt:'mis. Meeting evaluasi bulanan',rs:'Judul (opsional)',tk:'mis. Ganti galon tiap Senin',an:'mis. Jadwal baru mulai Senin'};  
    card.appendChild(txt(k==='rs'?'Judul':'Judul','n',ph0\[k\],80,'evN'));  
    if(k==='rs'){  
      card.appendChild(txt('Atas nama','pn','Nama pemesan',60,'evPn'));  
      card.appendChild(txt('Jumlah orang','px','mis. 6',3,'evPx','number'));  
      card.appendChild(txt('No. HP (opsional)','ph','mis. 0812xxxxxxx',20,'evPh'));  
      card.appendChild(txt('Area atau meja (opsional)','ar','mis. dekat jendela',40,'evAr'));  
    }  
    card.appendChild(txt(k==='tk'?'Batas waktu (tanggal)':k==='an'?'Mulai tampil (tanggal)':'Tanggal','d','',10,'evD','date'));  
    if(k\!=='an'){  
      var tr=h('div',{cls:'btnrow'},txt('Jam mulai','t1','',5,'evT1','time'),k==='tk'?null:txt('Jam selesai','t2','',5,'evT2','time'));  
      card.appendChild(tr);  
    }  
    var fr=h('div',{cls:'chips',id:'evFor'});  
    EV\_FOR.forEach(function(o){var b=h('button',{type:'button','aria-pressed':f.fr===o\[0\]?'true':'false','data-evfor':o\[0\],text:o\[1\]});b.addEventListener('click',function(){f.fr=o\[0\];fr.querySelectorAll('button').forEach(function(z){z.setAttribute('aria-pressed',z.getAttribute('data-evfor')===f.fr?'true':'false');});});fr.appendChild(b);});  
    card.appendChild(h('p',{cls:'small',text:'Untuk siapa'}));card.appendChild(fr);  
    if(k==='tk'){  
      var opts=\[\['','Siapa saja'\]\].concat(staffList().filter(function(u){return \!u.ad;}).map(function(u){return \[u.id,u.n\];}));  
      var s=selIn(opts,f.pic\|\|'','evPic');s.addEventListener('change',function(){f.pic=s.value;});  
      card.appendChild(h('label',{cls:'f'},'Penanggung jawab',s));  
    }  
    var pr=h('button',{type:'button',cls:'btn quiet',id:'evPr','aria-pressed':f.pr?'true':'false',text:f.pr?'Penting: ya (tampil lebih awal)':'Tandai penting'});  
    pr.addEventListener('click',function(){f.pr=f.pr?0:1;pr.setAttribute('aria-pressed',f.pr?'true':'false');pr.textContent=f.pr?'Penting: ya (tampil lebih awal)':'Tandai penting';});  
    card.appendChild(pr);  
    var nt=h('textarea',{maxlength:'300',placeholder:'Opsional: detail, yang perlu disiapkan',id:'evNt'});nt.value=f.nt\|\|'';nt.addEventListener('input',function(){f.nt=nt.value;});  
    card.appendChild(h('label',{cls:'f'},'Catatan',nt));  
    var msg=h('p',{cls:'small',id:'evMsg',style:'color:var(--miss)',text:evMsg});card.appendChild(msg);  
    var sv=h('button',{type:'button',cls:'btn',id:'bEvSave',text:'Simpan'}),cn=h('button',{type:'button',cls:'btn quiet',id:'bEvCancel',text:'Batal'});  
    sv.addEventListener('click',function(){  
      var er=evSave(f);  
      if(er){msg.textContent=er;return;}  
      evOk=evEdit?'Perubahan tersimpan.':'Tersimpan. Tampil di Beranda staf.';evMode='list';evEdit='';evDraft={};evMsg='';renderLaporan();window.scrollTo(0,0);  
    });  
    cn.addEventListener('click',function(){evMode='list';evEdit='';evDraft={};evMsg='';renderLaporan();window.scrollTo(0,0);});  
    card.appendChild(h('div',{cls:'btnrow'},sv,cn));  
    box.appendChild(card);  
  }  
  function evSave(f){  
    var k=f.k\|\|'ev',n=(f.n\|\|'').trim();  
    if(k==='rs'){if(\!(f.pn\|\|'').trim())return 'Tulis nama pemesan.';if(\!(parseInt(f.px,10)\>0))return 'Isi jumlah orang.';}  
    else if(\!n)return 'Tulis judulnya dulu.';  
    if(\!validDate(f.d))return 'Isi tanggalnya.';  
    if(k==='tk'&&\!f.d)return 'Isi batas waktu.';  
    if(f.t1&&\!/^\\d\\d:\\d\\d\$/.test(f.t1))return 'Jam mulai belum benar.';  
    if(f.t2&\&f.t1&\&f.t2\<=f.t1)return 'Jam selesai harus setelah jam mulai.';  
    var patch={k:k,n:n\|\|(k==='rs'?'Reservasi '+(f.pn\|\|'').trim():''),d:f.d,t1:k==='an'?'':(f.t1\|\|''),t2:k==='an'\|\|k==='tk'?'':(f.t2\|\|''),fr:f.fr\|\|'all',pr:f.pr?1:0,nt:f.nt\|\|'',pn:k==='rs'?(f.pn\|\|''):'',px:k==='rs'?(parseInt(f.px,10)\|\|0):0,ph:k==='rs'?(f.ph\|\|''):'',ar:k==='rs'?(f.ar\|\|''):'',pic:k==='tk'?(f.pic\|\|''):''};  
    if(evEdit){setKn(evEdit,patch);return '';}  
    patch.b=me.id;patch.a=clockT();patch.st='';  
    var id='v\_'+idn();if(\!setKn(id,patch))return 'Belum bisa disimpan. Cek isian.';  
    if(\!me.ad)evMarkRead(id);  
    return '';  
  }

  /\* \================= RAPORT \=================  
     Dashboard ringkas (semua staf) dan sub-raport lengkap (head dan admin) dengan filter tanggal.  
     Data: hari yang masih hidup (75 hari), ringkasan harian S.sm untuk hari lama, arsip bulanan Drive dimuat otomatis  
     kalau rentangnya masuk ke hari lama (maksimal sekitar 4 bulan), plus Laporan (S.kn l\_) dan Info stok (S.kn x\_). \*/  
  var RP\_STAFF\_SUB=false;   /\* true \= staf biasa juga boleh membuka sub-raport \*/  
  var RP\_SPAN\_ARC=130;      /\* rentang terpanjang (hari) yang boleh memuat detail dari arsip \*/  
  var RPS=\[  
    {id:'ck',n:'Checklist',d:'Skor, telat, lebih awal, dikembalikan per hari'},  
    {id:'hd',n:'Kehadiran',d:'Hadir, telat masuk, tugas dicentang per orang'},  
    {id:'ks',n:'Kasir',d:'Setoran dan selisih kas per shift'},  
    {id:'sk',n:'Stok prepare',d:'Isian Info stok tiap closing dan bahan yang habis'},  
    {id:'pp',n:'Prepare',d:'Prepare yang dibuat tiap shift'},  
    {id:'ps',n:'Pastry dan tiramisu',d:'Restok pastry dan tiramisu'},  
    {id:'bl',n:'Belanja dan dompet',d:'Belanja, isi dompet, dan saldo'},  
    {id:'rs',n:'Barang rusak',d:'Barang pecah, rusak, atau hilang'},  
    {id:'kd',n:'Kendala',d:'Masalah fasilitas dan statusnya'},  
    {id:'kb',n:'Kalibrasi',d:'Kalibrasi espresso dan filter'},  
    {id:'ws',n:'Waste dan pemakaian beans',d:'Pull shot, brew kalibrasi, waste menu dan prepare'},  
    {id:'cu',n:'Pelanggan loyal',d:'Daftar pelanggan dan yang baru terdaftar'},  
    {id:'ev',n:'Event dan task',d:'Event, meeting, reservasi, task, pengumuman dan siapa yang sudah membaca'},  
    {id:'mt',n:'Maintenance dan langganan',d:'Service, langganan, jatuh tempo, dan biaya'}  
  \];  
  var rpRange={k:'7',f:'',t:''},rpView='',rpSort={c:-1,d:1},rpQ='',rpLim=100,rpMsg='',rpCopyTxt='';  
  var arcMonths=null,arcLoaded={},arcBusy=false,arcFail='',arcRetried=false;

  /\* \---------- ringkasan harian \---------- \*/  
  function smBuild(D){  
    var d=dayOf(D);if(\!d)return null;  
    var st=dayStats(D),lt=0,ea=0,rt=0,hadir=0,telat=0,pr={};  
    SHIFTS.forEach(function(sh){var x=st.sh\[sh.id\];if(x&\&x.active){lt+=x.late;ea+=x.early;rt+=x.ret;}});  
    Object.keys(d.att).forEach(function(k){  
      var a=d.att\[k\];if(\!attOk(a)\|\|\!a.a)return;  
      hadir++;var l=attLate(a)?1:0;telat+=l;  
      var r=pr\[a.uid\]\|\|(pr\[a.uid\]=\[0,0,0\]);r\[0\]++;r\[1\]+=l;  
    });  
    Object.keys(d.en).forEach(function(k){  
      var e=d.en\[k\];if(\!e\|\|e.s\!=='o'\|\|\!e.b)return;  
      var r=pr\[e.b\]\|\|(Object.keys(pr).length\<40?(pr\[e.b\]=\[0,0,0\]):null);if(r)r\[2\]++;  
    });  
    var kn=0,ksel=0,knz=0,kset=0;  
    SHIFTS.forEach(function(sh){  
      var k=d.kc\[kcKey(sh.id,'tk')\];  
      if(k&\&typeof k.fz==='number'&\&typeof k.tn==='number'){var c=kasCalc(k);kn++;ksel+=c.selisih\|\|0;if(c.selisih)knz++;kset+=c.setoran\|\|0;}  
    });  
    var kb=0,pp=0;  
    Object.keys(d.kb).forEach(function(k){if(\!d.kb\[k\].x)kb++;});  
    Object.keys(d.pp).forEach(function(k){if(\!d.pp\[k\].x)pp++;});  
    if(\!st.active&&\!hadir&&\!kn&&\!kb&&\!pp)return null;  
    return cleanSm({c:\[st.done,st.total\],lt:lt,ea:ea,rt:rt,h:\[hadir,telat\],ks:\[kn,ksel,knz,kset\],kb:kb,pp:pp,pr:pr,u:0});  
  }  
  function smKey(x){return stable({c:x.c,lt:x.lt,ea:x.ea,rt:x.rt,h:x.h,ks:x.ks,kb:x.kb,pp:x.pp,pr:x.pr});}  
  /\* simpan ringkasan hari yang sudah lewat. cut \= batas arsip: semua hari sebelum cut diringkas ulang sebelum dibuang \*/  
  function smSync(cut){  
    var T=today(),ch=false;  
    Object.keys(S.days).forEach(function(D){  
      if(\!validDate(D))return;  
      var isCut=\!\!cut&\&D\<cut;  
      if(\!isCut&\&D\>=T)return;  
      var old=S.sm\[D\];  
      if(old&&\!isCut&\&diffDays(D,T)\>14)return;  
      var n=smBuild(D);if(\!n)return;  
      if(old&\&smKey(old)===smKey(n))return;  
      n.u=now();S.sm\[D\]=n;ch=true;  
    });  
    return ch;  
  }  
  function smSyncSave(){var ch=false;try{ch=smSync();}catch(e){}if(ch)persist();return ch;}

  /\* \---------- arsip bulanan di Drive \---------- \*/  
  function liveMin(){var m=today();Object.keys(S.days).forEach(function(d){if(d\<m)m=d;});return m;}  
  function arcNeed(f,t){  
    if(\!SYNC\|\|diffDays(f,t)\>RP\_SPAN\_ARC)return \[\];  
    var lm=liveMin(),to=t\<addDays(lm,-1)?t:addDays(lm,-1);  
    if(f\>to)return \[\];  
    var out=\[\];for(var m=f.slice(0,7);m\<=to.slice(0,7);m=nextMonth(m)){if(arcMonths&\&arcMonths.indexOf(m)\>=0&&\!arcLoaded\[m\])out.push(m);}  
    return out;  
  }  
  function nextMonth(m){var y=+m.slice(0,4),n=+m.slice(5,7)+1;if(n\>12){n=1;y++;}return y+'-'+pad(n);}  
  function arcStart(f,t,again){  
    if(\!SYNC\|\|arcBusy)return;  
    if(\!arcMonths){  
      arcBusy=true;  
      google.script.run.withSuccessHandler(function(r){arcBusy=false;if(r&\&r.denied){onDenied(r);return;}arcMonths=(r&\&r.months)\|\|\[\];arcFail='';var c=rpDates();arcStart(c.f,c.t);rpRefresh();})  
        .withFailureHandler(function(){arcBusy=false;arcMonths=\[\];arcFail='Arsip lama belum bisa dibuka (offline). Yang tampil: hari yang ada di aplikasi dan ringkasan.';rpRefresh();}).listArchive(KODE);  
      return;  
    }  
    var need=arcNeed(f,t);if(\!need.length)return;  
    arcBusy=true;  
    var m=need\[0\];  
    google.script.run.withSuccessHandler(function(r){  
      arcBusy=false;  
      if(r&\&r.denied){onDenied(r);return;}  
      if(r&\&r.ok){arcLoaded\[m\]=1;arcFail='';try{arcAdopt(r.json);}catch(e){}}  
      else{arcLoaded\[m\]=1;arcFail='Arsip '+m+' tidak bisa dibaca. Yang tampil: ringkasan.';}  
      var c2=rpDates();arcStart(c2.f,c2.t);rpRefresh();  
    }).withFailureHandler(function(){arcBusy=false;arcLoaded\[m\]=1;arcFail='Arsip '+m+' belum bisa dibuka (offline). Yang tampil: ringkasan.';rpRefresh();}).loadArchive(KODE,m);  
  }  
  function arcAdopt(json){  
    if(\!json)return;  
    var o=JSON.parse(json),ch=false;  
    eachKey(o&\&o.days,function(D,v){  
      if(\!validDate(D)\|\|\!v\|\|typeof v\!=='object'\|\|S.days\[D\])return;  
      ARCD\[D\]=cleanDay(v);  
      if(\!S.sm\[D\]){var n=smBuild(D);if(n){n.u=now();S.sm\[D\]=n;ch=true;}}  
    });  
    if(ch)persist();  
  }  
  function rpRefresh(){if(curTab==='raport'&&\!editing())renderRaport();}

  /\* \---------- rentang tanggal \---------- \*/  
  function rpDates(){  
    var T=today(),f,t=T;  
    if(rpRange.k==='0')f=T;  
    else if(rpRange.k==='7')f=addDays(T,-6);  
    else if(rpRange.k==='30')f=addDays(T,-29);  
    else if(rpRange.k==='m')f=monthStart(T);  
    else if(rpRange.k==='y')f=T.slice(0,5)+'01-01';  
    else{f=validDate(rpRange.f)?rpRange.f:addDays(T,-6);if(validDate(rpRange.t))t=rpRange.t;}  
    if(t\>T)t=T;if(f\>t)f=t;  
    if(diffDays(f,t)\>1100)f=addDays(t,-1100);  
    return {f:f,t:t};  
  }  
  function rpEach(f,t,fn){for(var D=f,g=0;D\<=t&\&g\<1200;D=addDays(D,1),g++)fn(D);}  
  function rpLabel(r){  
    if(r.f===r.t)return fmt(r.f);  
    return fmtShort(r.f)+(r.f.slice(0,4)\!==r.t.slice(0,4)?' '+r.f.slice(0,4):'')+' sampai '+fmtShort(r.t)+' '+r.t.slice(0,4);  
  }  
  function rpD(D){return D.slice(8)+'/'+D.slice(5,7)+'/'+D.slice(2,4);}

  /\* \---------- kumpulkan angka \---------- \*/  
  function rpFirst(){  
    var m='';  
    function lo(d){if(d&&(\!m\|\|d\<m))m=d;}  
    Object.keys(S.days).forEach(lo);Object.keys(S.sm).forEach(lo);  
    Object.keys(S.kn).forEach(function(k){var e=S.kn\[k\];if((k.indexOf('l\_')===0\|\|k.indexOf('x\_')===0)&\&e&\&validDate(e.d))lo(e.d);});  
    return m\|\|today();  
  }  
  function rpDay(D,memo){  
    if(own(memo,D))return memo\[D\];  
    var out=null;  
    if(S.days\[D\]\|\|ARCD\[D\]){var x=smBuild(D);out=x?{s:x,det:1}:null;}  
    else if(S.sm\[D\])out={s:S.sm\[D\],det:0};  
    memo\[D\]=out;return out;  
  }  
  function rpLap(r,types){  
    var out=lpAll().filter(function(x){return x.e.d\>=r.f&\&x.e.d\<=r.t&\&types.indexOf(x.e.t)\>=0&&\!((x.e.t==='ps'\|\|x.e.t==='tr')&\&lpSup(x.e.i));});  
    /\* restok pastry dan tiramisu sekarang dari buku stok supplier (restok masuk) \*/  
    if(types.indexOf('ps')\>=0\|\|types.indexOf('tr')\>=0){  
      SUPS().forEach(function(u){  
        var t=/pastry/i.test(u.k\|\|'')?'ps':'tr';if(types.indexOf(t)\<0)return;  
        stSorted(u).forEach(function(x){  
          var e=x.e;if(e.t\!=='in'\|\|e.d\<r.f\|\|e.d\>r.t\|\|\!(e.q\>0))return;  
          out.push({key:x.id,e:{t:t,d:e.d,sh:x.sh\|\|((e.a\|\|'12:00')\<'15:00'?'pg':'sr'),i:u.n,q:e.q,j:e.j,bt:e.bt,b:e.b,n:e.nt,a:e.a,x:0}});  
        });  
      });  
    }  
    return out;  
  }  
  function rpAgg(r){  
    var A={r:r,memo:{},days:0,det:0,done:0,total:0,lt:0,ea:0,rt:0,hadir:0,telat:0,ksN:0,ksSel:0,ksNz:0,ksSet:0,kb:0,kbRc:0,kbUnc:0,pp:0,pr:{}};  
    rpEach(r.f,r.t,function(D){  
      var o=rpDay(D,A.memo);if(\!o)return;  
      var s=o.s;A.days++;if(o.det)A.det++;  
      A.done+=s.c\[0\];A.total+=s.c\[1\];A.lt+=s.lt;A.ea+=s.ea;A.rt+=s.rt;A.hadir+=s.h\[0\];A.telat+=s.h\[1\];  
      var dd=dayOf(D);if(dd&\&dd.kb)Object.keys(dd.kb).forEach(function(k){var e=dd.kb\[k\];if(\!e\|\|e.x)return;A.kbRc+=(e.rc\|\|0);if(e.m\!=='pakai'&&\!kbCf(e).n)A.kbUnc++;});  
      A.ksN+=s.ks\[0\];A.ksSel+=s.ks\[1\];A.ksNz+=s.ks\[2\];A.ksSet+=s.ks\[3\];A.kb+=s.kb;A.pp+=s.pp;  
      Object.keys(s.pr).forEach(function(id){var p=A.pr\[id\]\|\|(A.pr\[id\]=\[0,0,0\]);p\[0\]+=s.pr\[id\]\[0\];p\[1\]+=s.pr\[id\]\[1\];p\[2\]+=s.pr\[id\]\[2\];});  
    });  
    A.pct=A.total?A.done/A.total:null;  
    var bl=rpLap(r,\['bl'\]),dp=rpLap(r,\['dp'\]),rs=rpLap(r,\['rs'\]),kd=rpLap(r,\['kd'\]),ps=rpLap(r,\['ps'\]),tr=rpLap(r,\['tr'\]);  
    A.blN=bl.length;A.blSum=0;bl.forEach(function(x){A.blSum+=x.e.m\|\|0;});  
    A.dpSum=0;dp.forEach(function(x){A.dpSum+=x.e.m\|\|0;});  
    A.rsN=rs.length;A.rsQ=0;rs.forEach(function(x){A.rsQ+=x.e.q\|\|0;});  
    A.kdN=kd.length;A.kdOpen=lpOpenKd().length;  
    A.wsG=0;A.wsShot=0;A.wsWaste=0;A.wsN=0;  
    rpLap(r,\['ws'\]).forEach(function(x){var e=x.e;A.wsN++;if(e.k==='ke'\|\|e.k==='kf')A.wsG+=wsGrams(e);if(e.k==='ke')A.wsShot+=e.q;if(e.k==='wm'\|\|e.k==='wp')A.wsWaste+=e.q;});  
    A.evN=0;A.evRs=0;A.evPax=0;A.evTkDone=0;A.evTkOpen=0;A.evTkOver=0;var T1=today();  
    evAll().forEach(function(x){var e=x.e;if(e.k==='tk'){if(e.st==='sel'){if(e.sa&\&e.d\>=r.f&\&e.d\<=r.t)A.evTkDone++;}else{A.evTkOpen++;if(e.d\<T1)A.evTkOver++;}}if(e.d\>=r.f&\&e.d\<=r.t){A.evN++;if(e.k==='rs'){A.evRs++;A.evPax+=e.px\|\|0;}}});  
    A.cuN=0;A.cuNew=0;cuAll().forEach(function(x){A.cuN++;if(x.e.d\>=r.f&\&x.e.d\<=r.t)A.cuNew++;});  
    A.mtSum=0;A.mtN=0;  
    mgLogs().forEach(function(l){if(l.e.d\>=r.f&\&l.e.d\<=r.t){A.mtSum+=l.e.c\|\|0;A.mtN++;}});  
    var T0=today(),mi=mgItems();A.mtItems=mi.length;A.mtOver=0;A.mtDue=0;  
    mi.forEach(function(x){var q=mgDue(x,T0);if(q.st==='over')A.mtOver++;if(q.st==='over'\|\|(q.d\!=null&\&q.d\<=30))A.mtDue++;});  
    A.psQ=0;ps.forEach(function(x){A.psQ+=x.e.q\|\|0;});A.trQ=0;tr.forEach(function(x){A.trQ+=x.e.q\|\|0;});A.psN=ps.length;A.trN=tr.length;  
    /\* stok: terisi dari yang seharusnya \*/  
    A.skN=0;A.skExp=0;A.skLast=null;  
    var first=rpFirst(),T=today();  
    rpEach(r.f,r.t,function(D){  
      if(D\<first)return;  
      \['cp','cl'\].forEach(function(st){  
        if(D\>T)return;  
        if(D===T&&(st==='cl'\|\|nowBiz()\<minOf('15:00')))return;  
        A.skExp++;if(skOf(D,st))A.skN++;  
      });  
    });  
    Object.keys(S.kn).forEach(function(k){  
      if(k.indexOf('x\_')\!==0)return;var e=S.kn\[k\];if(\!e\|\|e.d\<r.f\|\|e.d\>r.t)return;  
      if(\!A.skLast\|\|e.d\>A.skLast.d\|\|(e.d===A.skLast.d&\&e.st==='cl'))A.skLast=e;  
    });  
    return A;  
  }

  /\* \---------- dashboard \---------- \*/  
  var LVW={r:'Perlu tindakan',o:'Perlu perhatian',g:'Normal',n:'Belum ada data'};  
  var LVORD={r:0,o:1,g:2,n:3};  
  /\* tingkat status: r merah (tindakan), o oranye (perhatian), g hijau (normal), n belum ada data \*/  
  function rpCards(A){  
    var C=\[\];  
    function add(id,t,v,s,lv){C.push({id:id,t:t,v:v,s:s,lv:lv,warn:lv==='r'\|\|lv==='o'});}  
    var pc=(A.pct==null\|\|\!A.done)?null:Math.round(A.pct\*100);  
    add('ck','Checklist',pc==null?'–':pc+'%',A.done?(A.done+' dari '+A.total+' tugas · '+A.lt+' sesi telat'):'Belum ada tugas yang dikerjakan di rentang ini',pc==null?'n':(pc\>=85?'g':pc\>=60?'o':'r'));  
    var tl=A.hadir?A.telat/A.hadir:0;  
    add('hd','Kehadiran',A.hadir+' hadir',A.telat+' telat masuk',A.hadir?(tl\<=0.25?'g':'o'):'n');  
    add('ks','Kasir',A.ksN?(A.ksSel===0?'Pas':rp(A.ksSel)):'–',A.ksN?(A.ksN+' shift tercatat · '+A.ksNz+' ada selisih'):'Belum ada tutup kasir',A.ksN?(A.ksNz\>0?'r':'g'):'n');  
    var hasDp=lpAll().some(function(x){return x.e.t==='dp';});  
    add('bl','Belanja',rp(A.blSum),A.blN+' belanja · saldo dompet '+(hasDp?rp(lpSaldo()):'belum diisi'),(A.blN\|\|hasDp)?'g':'n');  
    add('rs','Barang rusak',A.rsN+' catatan',A.rsN?(A.rsQ+' barang'):'Tidak ada yang dilaporkan',A.rsN\>0?'o':(A.days?'g':'n'));  
    add('kd','Kendala',A.kdN+' dilaporkan',A.kdOpen+' masih terbuka',A.kdOpen\>0?'r':(A.days?'g':'n'));  
    add('ps','Pastry dan tiramisu',A.psQ+' \+ '+A.trQ,'Restok pastry '+A.psQ+' · tiramisu '+A.trQ,(A.psN\|\|A.trN)?'g':'n');  
    var nd=A.skLast?skNeeds(A.skLast):\[\],miss=A.skExp-A.skN;  
    var skS=A.skLast?('Terakhir '+rpD(A.skLast.d)+' · '+(nd.length?'perlu dibuat: '+nd.slice(0,3).map(skNeedText).join(', ')+(nd.length\>3?' \+'+(nd.length-3):''):'semua di atas minimum')+(miss\>0?' · '+miss+' closing belum diisi':'')):'Belum ada isian stok';  
    add('sk','Stok prepare',nd.length?nd.length+' bahan':A.skN+' dari '+A.skExp,skS,nd.length?'o':(miss\>0?'o':(A.skLast?'g':'n')));  
    add('pp','Prepare',A.pp+' dibuat',A.pp?'Tercatat di Prepare dan stok':'Belum ada yang dicatat',A.pp?'g':'n');  
    add('mt','Maintenance dan langganan',A.mtItems?rp(A.mtSum):'–',A.mtItems?((A.mtOver?A.mtOver+' terlambat · ':'')+A.mtDue+' jatuh tempo dalam 30 hari'):'Belum ada item',A.mtOver\>0?'r':(A.mtDue\>0?'o':(A.mtItems?'g':'n')));  
    add('ws','Waste dan beans',A.wsG?wsNum(A.wsG)+' g':(A.wsWaste?A.wsWaste+' waste':'–'),A.wsN?(A.wsShot+' pull shot kalibrasi · '+A.wsWaste+' waste menu dan prepare'):'Belum ada catatan waste',A.wsN?'g':'n');  
    add('ev','Event dan task',A.evN+' tercatat',A.evRs+' reservasi ('+A.evPax+' orang) · task terbuka '+A.evTkOpen+(A.evTkOver?', '+A.evTkOver+' lewat batas':'')+' · task selesai '+A.evTkDone,A.evTkOver\>0?'o':(A.evN\|\|A.evTkOpen?'g':'n'));  
    add('cu','Pelanggan loyal',A.cuN+' pelanggan',A.cuN?(A.cuNew+' baru terdaftar di rentang ini'):'Belum ada data pelanggan',A.cuN?'g':'n');  
    var kbS=A.kb?('Espresso dan filter'+(A.kbRc?' · '+A.kbRc+' kali kalibrasi ulang':'')+(A.kbUnc?' · '+A.kbUnc+' belum dikonfirmasi':'')):'Belum ada kalibrasi';  
    add('kb','Kalibrasi',A.kb+' kali',kbS,A.kb?(A.kbUnc?'o':'g'):'n');  
    return C;  
  }  
  /\* persentase checklist pada rentang sebelumnya dengan panjang sama (hanya rentang sampai 62 hari) \*/  
  function rpPrevPct(r){  
    var len=diffDays(r.f,r.t)+1;if(len\<1\|\|len\>62)return null;  
    var t2=addDays(r.f,-1),f2=addDays(r.f,-len);if(t2\<rpFirst())return null;  
    var P=rpAgg({f:f2,t:t2});return P.pct==null?null:Math.round(P.pct\*100);  
  }

  /\* \---------- sub-raport \---------- \*/  
  function rpShiftLbl(s){return own(SH,s)?SH\[s\].label:(s\|\|'-');}  
  function rpAreaLbl(a){return a&\&own(AR,a)?AR\[a\].label:'';}  
  function rpSub(id,A){  
    var r=A.r,cols=\[\],rows=\[\],sum=\[\],note='';  
    if(id==='ck'){  
      cols=\[{n:'Tanggal',t:'d'},{n:'Skor',t:'p'},{n:'Selesai',t:'n'},{n:'Total',t:'n'},{n:'Telat',t:'n'},{n:'Lebih awal',t:'n'},{n:'Dikembalikan',t:'n'},{n:'Sumber',t:'s'}\];  
      rpEach(r.f,r.t,function(D){var o=rpDay(D,A.memo);if(\!o\|\|\!o.s.c\[1\])return;var s=o.s;rows.push(\[D,s.c\[0\]/s.c\[1\],s.c\[0\],s.c\[1\],s.lt,s.ea,s.rt,o.det?'detail':'ringkasan'\]);});  
      rows.reverse();  
      sum.push('Rata-rata '+(A.pct==null?'-':Math.round(A.pct\*100)+'%')+' dari '+rows.length+' hari tercatat','Sesi telat '+A.lt+' · lebih awal '+A.ea+' · dikembalikan '+A.rt);  
    }else if(id==='hd'){  
      cols=\[{n:'Nama',t:'s'},{n:'Hadir',t:'n'},{n:'Telat masuk',t:'n'},{n:'Tugas dicentang',t:'n'}\];  
      Object.keys(A.pr).forEach(function(u){var p=A.pr\[u\];rows.push(\[nameOf(u)\|\|u,p\[0\],p\[1\],p\[2\]\]);});  
      rows.sort(function(a,b){return b\[1\]-a\[1\];});  
      sum.push(A.hadir+' kali hadir · '+A.telat+' telat masuk');  
      note='Angka ini membantu melihat pola, bukan untuk membandingkan atau menghukum.';  
    }else if(id==='ks'){  
      cols=\[{n:'Tanggal',t:'d'},{n:'Shift',t:'s'},{n:'Setoran tunai',t:'r'},{n:'Selisih',t:'r'},{n:'Penanggung jawab',t:'s'},{n:'Sumber',t:'s'}\];  
      rpEach(r.f,r.t,function(D){  
        var d=dayOf(D);  
        if(d){SHIFTS.forEach(function(sh){  
          var k=d.kc\[kcKey(sh.id,'tk')\];  
          if(\!k\|\|typeof k.fz\!=='number'\|\|typeof k.tn\!=='number')return;  
          var c=kasCalc(k),ses=d.ses\[sh.id+'\|tk\|ksr'\];  
          rows.push(\[D,sh.label,c.setoran==null?0:c.setoran,c.selisih==null?0:c.selisih,ses&\&ses.own?nameOf(ses.own):'','detail'\]);  
        });}  
        else if(S.sm\[D\]&\&S.sm\[D\].ks\[0\]){var s=S.sm\[D\];rows.push(\[D,s.ks\[0\]+' shift',s.ks\[3\],s.ks\[1\],'','ringkasan'\]);}  
      });  
      rows.reverse();  
      sum.push(A.ksN+' shift tercatat · selisih total '+rp(A.ksSel)+' · '+A.ksNz+' shift ada selisih','Setoran tunai total '+rp(A.ksSet));  
    }else if(id==='sk'){  
      cols=\[{n:'Tanggal',t:'d'},{n:'Closing',t:'s'},{n:'Bahan terisi',t:'n'},{n:'Habis',t:'s'},{n:'Di bawah minimum',t:'s'},{n:'Diisi oleh',t:'s'},{n:'Jam',t:'s'}\];  
      Object.keys(S.kn).forEach(function(k){  
        if(k.indexOf('x\_')\!==0)return;var e=S.kn\[k\];if(\!e\|\|e.d\<r.f\|\|e.d\>r.t)return;  
        var ln=skLine(e),lw=skNeeds(e).filter(function(x){return \!x.habis;});rows.push(\[e.d,skLabel(e.st),ln.ada.length+ln.habis.length,ln.habis.join(', ')\|\|'-',lw.map(skNeedText).join(', ')\|\|'-',nameOf(e.b)\|\|e.b\|\|'-',e.a\|\|''\]);  
      });  
      rows.sort(function(a,b){return a\[0\]\<b\[0\]?1:a\[0\]\>b\[0\]?-1:(a\[1\]\<b\[1\]?1:-1);});  
      sum.push(A.skN+' dari '+A.skExp+' closing terisi');  
      if(A.skExp\>A.skN)note=(A.skExp-A.skN)+' closing belum diisi di rentang ini.';  
    }else if(id==='pp'){  
      cols=\[{n:'Tanggal',t:'d'},{n:'Shift',t:'s'},{n:'Bahan',t:'s'},{n:'Jumlah',t:'s'},{n:'Produksi',t:'d'},{n:'Batch',t:'s'},{n:'Dicatat oleh',t:'s'},{n:'Sumber',t:'s'}\];  
      rpEach(r.f,r.t,function(D){  
        var d=dayOf(D);  
        if(d){Object.keys(d.pp).forEach(function(k){var e=d.pp\[k\];if(e.x)return;rows.push(\[D,rpShiftLbl(k.split('\|')\[0\]),e.n,e.q,e.tg\|\|'',e.bt\|\|'',nameOf(e.b)\|\|e.b\|\|'','detail'\]);});}  
        else if(S.sm\[D\]&\&S.sm\[D\].pp){rows.push(\[D,'-',S.sm\[D\].pp+' catatan','','','','','ringkasan'\]);}  
      });  
      rows.reverse();  
      sum.push(A.pp+' prepare dicatat');  
    }else if(id==='ps'){  
      cols=\[{n:'Tanggal',t:'d'},{n:'Jenis',t:'s'},{n:'Item',t:'s'},{n:'Jumlah',t:'n'},{n:'Shift',t:'s'},{n:'Oleh',t:'s'},{n:'Catatan',t:'s'}\];  
      rpLap(r,\['ps','tr'\]).forEach(function(x){var e=x.e,jt=lpJenisText(e);rows.push(\[e.d,e.t==='ps'?'Pastry':'Tiramisu',e.i\|\|'-',e.q\|\|0,rpShiftLbl(e.sh),nameOf(e.b)\|\|e.b\|\|'',\[jt,e.bt,e.n\].filter(Boolean).join(' · ')\]);});  
      sum.push('Restok pastry '+A.psQ+' ('+A.psN+' kali) · tiramisu '+A.trQ+' ('+A.trN+' kali)');  
      var pj={};rpLap(r,\['ps'\]).forEach(function(x){var e=x.e;if(\!e.j)return;Object.keys(e.j).forEach(function(k){pj\[k\]=(pj\[k\]\|\|0)+e.j\[k\];});});  
      var pjn=\[\];SUPS().forEach(function(u){(u.jn\|\|\[\]).forEach(function(nm){var v=pj\[jslug(nm)\];if(v)pjn.push(nm+' '+v);});});  
      if(pjn.length)sum.push('Restok pastry per jenis: '+pjn.join(', '));  
    }else if(id==='bl'){  
      cols=\[{n:'Tanggal',t:'d'},{n:'Jenis',t:'s'},{n:'Keterangan',t:'s'},{n:'Jumlah',t:'r'},{n:'Oleh',t:'s'}\];  
      rpLap(r,\['bl','dp'\]).forEach(function(x){var e=x.e;rows.push(\[e.d,e.t==='bl'?'Belanja':'Isi dompet',e.t==='bl'?((e.i\|\|'-')+(e.n?' · '+e.n:'')):(e.n\|\|'Isi dompet'),e.t==='bl'?-(e.m\|\|0):(e.m\|\|0),nameOf(e.b)\|\|e.b\|\|''\]);});  
      sum.push('Belanja '+rp(A.blSum)+' ('+A.blN+' kali) · isi dompet '+rp(A.dpSum),'Saldo dompet sekarang '+(lpAll().some(function(x){return x.e.t==='dp';})?rp(lpSaldo()):'belum diisi'));  
    }else if(id==='rs'){  
      cols=\[{n:'Tanggal',t:'d'},{n:'Barang',t:'s'},{n:'Jumlah',t:'n'},{n:'Area',t:'s'},{n:'Oleh',t:'s'},{n:'Catatan',t:'s'}\];  
      rpLap(r,\['rs'\]).forEach(function(x){var e=x.e;rows.push(\[e.d,e.i\|\|'-',e.q\|\|0,rpAreaLbl(e.ar)\|\|'-',nameOf(e.b)\|\|e.b\|\|'',e.n\|\|''\]);});  
      sum.push(A.rsN+' catatan · '+A.rsQ+' barang');  
    }else if(id==='kd'){  
      cols=\[{n:'Tanggal',t:'d'},{n:'Area',t:'s'},{n:'Kendala',t:'s'},{n:'Status',t:'s'},{n:'Dilaporkan',t:'s'},{n:'Ditutup oleh',t:'s'},{n:'Catatan selesai',t:'s'}\];  
      rpLap(r,\['kd'\]).forEach(function(x){var e=x.e;rows.push(\[e.d,rpAreaLbl(e.ar)\|\|'-',e.n\|\|'-',e.st==='sel'?'Selesai':'Terbuka',nameOf(e.b)\|\|e.b\|\|'',e.st==='sel'?(nameOf(e.sb)\|\|e.sb\|\|''):'',e.sn\|\|''\]);});  
      sum.push(A.kdN+' dilaporkan di rentang ini · '+A.kdOpen+' masih terbuka (semua tanggal)');  
    }else if(id==='ws'){  
      cols=\[{n:'Tanggal',t:'d'},{n:'Jenis',t:'s'},{n:'Item',t:'s'},{n:'Jumlah',t:'s'},{n:'Alasan',t:'s'},{n:'Oleh',t:'s'},{n:'Catatan',t:'s'}\];  
      var bn={},wp={},tg=0,ts=0;  
      rpLap(r,\['ws'\]).forEach(function(x){  
        var e=x.e,isB=(e.k==='ke'\|\|e.k==='kf'),nm=isB?wsBeanName(e):(e.i\|\|'-'),jml='';  
        if(e.k==='ke')jml=e.q+' pull shot (≈ '+wsGrams(e)+' g)';else if(e.k==='kf')jml=wsNum(e.g)+' g';else jml=e.q+' '+(e.k==='wp'?wsUnit(e.bi):'pcs');  
        rows.push(\[e.d,wsSubLabel(e.k),nm,jml,wsWhyLabel(e.rs)\|\|'-',nameOf(e.b)\|\|e.b\|\|'',e.n\|\|''\]);  
        if(isB){var o=bn\[nm\]\|\|(bn\[nm\]={g:0,s:0,f:0});o.g+=wsGrams(e);if(e.k==='ke')o.s+=e.q;else o.f+=e.g;tg+=wsGrams(e);ts+=(e.k==='ke'?e.q:0);}  
        else{var kk=wsSubLabel(e.k)+': '+nm,w=wp\[kk\]\|\|(wp\[kk\]={q:0,u:e.k==='wp'?wsUnit(e.bi):'pcs',r:{}});w.q+=e.q;var rl=wsWhyLabel(e.rs)\|\|'-';w.r\[rl\]=(w.r\[rl\]\|\|0)+e.q;}  
      });  
      sum.push('Beans terpakai untuk kalibrasi: '+wsNum(tg)+' g ('+ts+' pull shot espresso dihitung 20 g per shot)');  
      Object.keys(bn).sort(function(a,b){return bn\[b\].g-bn\[a\].g;}).slice(0,15).forEach(function(k){var o=bn\[k\];sum.push(k+': '+wsNum(o.g)+' g'+(o.s?' · '+o.s+' pull shot':'')+(o.f?' · filter '+wsNum(o.f)+' g':''));});  
      Object.keys(wp).sort().slice(0,15).forEach(function(k){var w=wp\[k\];sum.push(k+' '+w.q+' '+w.u+' ('+Object.keys(w.r).map(function(z){return z+' '+w.r\[z\];}).join(', ')+')');});  
    }else if(id==='ev'){  
      cols=\[{n:'Tanggal',t:'d'},{n:'Jam',t:'s'},{n:'Jenis',t:'s'},{n:'Judul',t:'s'},{n:'Untuk',t:'s'},{n:'Rincian',t:'s'},{n:'Status',t:'s'},{n:'Dibaca',t:'s'},{n:'Dibuat oleh',t:'s'}\];  
      var evT=today(),nrd=evReaders().length;  
      evAll().forEach(function(x){var e=x.e;if(e.d\<r.f\|\|e.d\>r.t)return;  
        var rin=e.k==='rs'?\['Atas nama '+e.pn,e.px+' orang',e.ar,e.ph\].filter(Boolean).join(', '):(e.k==='tk'?'PJ '+(e.pic?nameOf(e.pic):'siapa saja'):(e.nt\|\|''));  
        var stt=e.k==='tk'?(e.st==='sel'?'Selesai '+(nameOf(e.sb)\|\|''):(e.d\<evT?'Terlambat':'Terbuka')):(e.d\<evT?'Lewat':'Akan datang');  
        rows.push(\[e.d,evTime(e),evKLabel(e.k),e.n,evForLabel(e.fr),rin,stt,evReadCount(x.id)+'/'+nrd,nameOf(e.b)\|\|e.b\|\|''\]);});  
      sum.push(A.evN+' tercatat di rentang ini · '+A.evRs+' reservasi ('+A.evPax+' orang)','Task terbuka '+A.evTkOpen+(A.evTkOver?' ('+A.evTkOver+' lewat batas)':'')+' · task selesai '+A.evTkDone);  
    }else if(id==='cu'){  
      cols=\[{n:'Terdaftar',t:'d'},{n:'Nama',t:'s'},{n:'No HP',t:'s'},{n:'Ulang tahun',t:'s'},{n:'Minuman favorit',t:'s'},{n:'Preferensi',t:'s'},{n:'Alergi atau pantangan',t:'s'},{n:'Sumber',t:'s'},{n:'Dicatat oleh',t:'s'},{n:'Catatan',t:'s'}\];  
      cuAll().forEach(function(x){var e=x.e;rows.push(\[e.d\|\|'',e.n,e.p,cuBdText(e.bd),e.fv,e.pf,e.al,cuSrLabel(e.sr),nameOf(e.b)\|\|e.b\|\|'',e.nt\]);});  
      sum.push(A.cuN+' pelanggan terdaftar (semua, tidak mengikuti rentang) · '+A.cuNew+' baru di rentang ini','Data pribadi. Simpan dan bagikan dengan hati-hati, hanya untuk keperluan Kopi Parang.');  
    }else if(id==='kb'){  
      cols=\[{n:'Tanggal',t:'d'},{n:'Shift',t:'s'},{n:'Line up',t:'s'},{n:'Hasil',t:'s'},{n:'Cara',t:'s'},{n:'Oleh',t:'s'},{n:'Kalibrasi ulang',t:'s'},{n:'Konfirmasi',t:'s'},{n:'Sumber',t:'s'}\];  
      rpEach(r.f,r.t,function(D){  
        var d=dayOf(D);  
        if(d){Object.keys(d.kb).forEach(function(k){  
          var e=d.kb\[k\];if(e.x)return;var p=k.split('\|'),nm=(S.kn\[p\[1\]\]&\&S.kn\[p\[1\]\].n)\|\|p\[1\];  
          rows.push(\[D,rpShiftLbl(p\[0\]),nm,STK\[e.st\]\|\|'-',e.m==='pakai'?'Pakai resep lama':e.m==='adj'?'Disesuaikan':'Baru',e.b\|\|'',(e.rc\|\|0)?(e.rc+'x · '+kbWhyLabel(e.why)):'',e.m==='pakai'?'-':(kbCf(e).n?kalConfText(e):'Belum'),'detail'\]);  
        });}  
        else if(S.sm\[D\]&\&S.sm\[D\].kb){rows.push(\[D,'-',S.sm\[D\].kb+' kalibrasi','','','','','','ringkasan'\]);}  
      });  
      rows.reverse();  
      sum.push(A.kb+' kalibrasi dicatat · '+A.kbRc+' kalibrasi ulang · '+A.kbUnc+' belum dikonfirmasi');  
    }  
    if(id==='mt'){  
      var nm=mgNames(),byK={mt:0,lg:0};  
      cols=\[{n:'Tanggal',t:'d'},{n:'Item',t:'s'},{n:'Jenis',t:'s'},{n:'Biaya',t:'r'},{n:'Vendor',t:'s'},{n:'Catatan',t:'s'},{n:'Oleh',t:'s'}\];  
      mgLogs().forEach(function(l){  
        var e=l.e;if(e.d\<r.f\|\|e.d\>r.t)return;var it=nm\[e.i\]\|\|{n:'(item dihapus)',k:'mt'};  
        byK\[it.k==='lg'?'lg':'mt'\]+=e.c\|\|0;  
        rows.push(\[e.d,it.n,it.k==='lg'?'Langganan':'Maintenance',e.c\|\|0,e.v\|\|'',e.nt\|\|'',nameOf(e.b)\|\|e.b\|\|''\]);  
      });  
      sum.push('Total biaya '+rp(A.mtSum)+' ('+A.mtN+' catatan)','Maintenance '+rp(byK.mt)+' · Langganan '+rp(byK.lg),A.mtDue+' item jatuh tempo dalam 30 hari'+(A.mtOver?', '+A.mtOver+' sudah terlambat':''));  
    }  
    return {id:id,cols:cols,rows:rows,sum:sum,note:note};  
  }  
  function rpCell(v,t){  
    if(v==null\|\|v==='')return '';  
    if(t==='d')return rpD(String(v));  
    if(t==='p')return Math.round(v\*100)+'%';  
    if(t==='r')return (v\<0?'-':'')+rp(Math.abs(v)).replace(/^-/,'');  
    return String(v);  
  }  
  function rpCsvCell(v,t){  
    if(v==null)return '';  
    if(t==='p')return String(Math.round(v\*100));  
    return String(v);  
  }  
  function rpTable(sub){  
    var q=rpQ.trim().toLowerCase(),rows=sub.rows.map(function(r,i){return {r:r,i:i};});  
    if(q)rows=rows.filter(function(x){return x.r.map(function(v,j){return rpCell(v,sub.cols\[j\].t);}).join(' ').toLowerCase().indexOf(q)\>=0;});  
    if(rpSort.c\>=0){  
      var c=rpSort.c,dir=rpSort.d;  
      rows.sort(function(a,b){  
        var x=a.r\[c\],y=b.r\[c\];  
        if(typeof x==='number'&\&typeof y==='number')return (x-y)\*dir\|\|a.i-b.i;  
        x=String(x==null?'':x);y=String(y==null?'':y);  
        return (x\<y?-1:x\>y?1:0)\*dir\|\|a.i-b.i;  
      });  
    }  
    return rows.map(function(x){return x.r;});  
  }  
  function rpText(sub,rows,sep,csv){  
    var L=\[sub.cols.map(function(c){return c.n;}).join(sep)\];  
    rows.forEach(function(r){  
      L.push(r.map(function(v,j){  
        var s=csv?rpCsvCell(v,sub.cols\[j\].t):rpCell(v,sub.cols\[j\].t);  
        if(csv&&/\[;"\\n\]/.test(s))s='"'+s.replace(/"/g,'""')+'"';  
        else if(\!csv)s=s.replace(/\[\\t\\n\]/g,' ');  
        return s;  
      }).join(sep));  
    });  
    return L.join('\\n');  
  }  
  function rpDownload(name,text){  
    try{  
      var blob=new Blob(\['﻿'+text\],{type:'text/csv;charset=utf-8'}),a=document.createElement('a');  
      a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();document.body.removeChild(a);  
      setTimeout(function(){try{URL.revokeObjectURL(a.href);}catch(e){}},2000);return true;  
    }catch(e){return false;}  
  }  
  function rpCopy(text){  
    try{  
      var ta=document.createElement('textarea');ta.value=text;ta.setAttribute('readonly','');ta.style.cssText='position:fixed;left:-9999px;top:0';  
      document.body.appendChild(ta);ta.select();var ok=document.execCommand&\&document.execCommand('copy');document.body.removeChild(ta);return \!\!ok;  
    }catch(e){return false;}  
  }

  /\* \---------- tampilan \---------- \*/  
  function rpCanSub(){return \!\!(me&&(isHead(me)\|\|me.ad\|\|RP\_STAFF\_SUB));}  
  function rpRangeBar(box,r){  
    var chips=h('div',{cls:'chips',id:'rpChips'});  
    \[\['0','Hari ini'\],\['7','7 hari'\],\['30','30 hari'\],\['m','Bulan ini'\],\['y','Tahun ini'\],\['c','Pilih tanggal'\]\].forEach(function(x){  
      var b=h('button',{type:'button',cls:rpRange.k===x\[0\]?'on':'','data-rk':x\[0\],text:x\[1\],'aria-pressed':rpRange.k===x\[0\]?'true':'false'});  
      b.addEventListener('click',function(){  
        if(x\[0\]==='c'&\&rpRange.k\!=='c'){var cur=rpDates();rpRange={k:'c',f:cur.f,t:cur.t};}else rpRange.k=x\[0\];  
        rpLim=100;renderRaport();  
      });  
      chips.appendChild(b);  
    });  
    box.appendChild(chips);  
    if(rpRange.k==='c'){  
      var f=h('input',{type:'date',id:'rpFrom',value:r.f,max:today()}),t=h('input',{type:'date',id:'rpTo',value:r.t,max:today()});  
      function chg(){rpRange.f=f.value\|\|r.f;rpRange.t=t.value\|\|r.t;rpLim=100;renderRaport();}  
      f.addEventListener('change',chg);t.addEventListener('change',chg);  
      box.appendChild(h('div',{cls:'rp-dates'},h('label',null,'Dari',f),h('label',null,'Sampai',t)));  
    }  
    box.appendChild(h('p',{cls:'small muted',id:'rpLabel',text:rpLabel(r)}));  
  }  
  function rpNotes(box,r){  
    var lm=liveMin();  
    if(r.f\<lm){  
      var has=Object.keys(S.sm).some(function(k){return k\>=r.f&\&k\<lm&\&k\<=r.t;})\|\|(arcMonths&\&arcMonths.some(function(m){return m\>=r.f.slice(0,7)&\&m\<=lm.slice(0,7);}));  
      if(has){  
        var txt='Hari sebelum '+fmtShort(lm)+' '+lm.slice(0,4)+' hanya tampil sebagai ringkasan harian.';  
        if(SYNC&\&diffDays(r.f,r.t)\>RP\_SPAN\_ARC)txt+=' Pilih rentang sampai sekitar 4 bulan untuk membuka detail dari arsip.';  
        box.appendChild(h('p',{cls:'small muted',id:'rpArcNote',text:txt}));  
      }  
    }  
    if(arcBusy)box.appendChild(h('div',{cls:'banner info',id:'rpArcLoad',text:'Memuat arsip lama dari Drive…'}));  
    if(arcFail)box.appendChild(h('div',{cls:'banner',id:'rpArcFail',text:arcFail}));  
  }  
  function renderRaport(){  
    var box=\$('\#raport');if(\!box)return;box.textContent='';  
    setTimeout(function(){try{evPopMaybe();}catch(e){}},0);  
    smSyncSave();  
    var back=h('button',{type:'button',cls:'btn quiet back',id:'bRpBack',text:rpView?'← Dashboard raport':'← '+navLabel(backTarget())});  
    back.addEventListener('click',function(){if(rpView){rpView='';mgForm='';mgRec='';mgEdit='';mgDraft={};mgMsg='';rpQ='';rpSort={c:-1,d:1};rpLim=100;rpMsg='';renderRaport();window.scrollTo(0,0);}else goBack();});  
    if(\!rpView&\&isHd())rpUrgent(box);  
    if(rpView\|\|\!isHd())box.appendChild(back);  
    else if(\!rpView){var pa=pendingApprovals().length;var ac=h('button',{type:'button',cls:'card ln-apr'+(pa?' has':''),id:'rpApr'},h('span',{cls:'ln-t'},h('b',{text:pa?pa+' area menunggu approval':'Tidak ada approval menunggu'}),h('small',{text:'Periksa dan setujui area'})),h('span',{cls:'ln-go','aria-hidden':'true',text:'›'}));ac.addEventListener('click',function(){goTab('periksa');});var lks=h('div',{cls:'rp-links'});lks.appendChild(ac);  
      var pxb=h('button',{type:'button',cls:'card ln-apr',id:'rpPx'},h('span',{cls:'ln-t'},h('b',{text:'Raport personal'}),h('small',{text:'Pola kerja per orang'})),h('span',{cls:'ln-go','aria-hidden':'true',text:'›'}));pxb.addEventListener('click',function(){goTab('px');});lks.appendChild(pxb);box.appendChild(lks);}  
    if(\!rpView&&\!isHd())rpUrgent(box);  
    var r=rpDates();  
    rpRangeBar(box,r);  
    arcStart(r.f,r.t);  
    rpNotes(box,r);  
    var A=rpAgg(r);  
    if(rpView&\&rpCanSub())rpSubView(box,A);else rpDash(box,A);  
  }  
  /\* \---------- blok urgen: real-time, tidak tergantung rentang tanggal \---------- \*/  
  function rpUrgentItems(){  
    var D=today(),out=\[\];  
    var sh='pg';try{sh=pickShift(D)\|\|'pg';}catch(e){}  
    try{evNow(D).forEach(function(x){  
      var e=x.e,od=evOverdue(e,D),un=\!me.ad&&\!evIsRead(x.id,me.id);  
      var lv=od?'r':(e.d\<=D?'o':(e.pr&\&un?'o':'y'));  
      if(e.k==='an'&&\!e.pr&&\!un)return;  
      out.push({c:lv,k:od?0:e.d\<=D?1:2,t:evKLabel(e.k)+': '+(e.n\|\|(e.k==='rs'?'Reservasi '+e.pn:'-')),s:(od?'Terlambat · ':'')+evDayText(e.d,D)+(evTime(e)?' · '+evTime(e):'')+(e.k==='tk'?' · '+(e.pic?nameOf(e.pic):'siapa saja'):'')+(e.pr?' · Penting':'')+(un?' · belum dibaca':''),go:'Buka',fn:function(){lpForm='ev';evMode='list';goTab('laporan');},ev:1});  
    });}catch(e){}  
    try{hcProblems(D,sh).forEach(function(x){if(x.c==='r'\|\|x.c==='o')out.push({c:x.c,k:4,t:x.t,s:x.s,go:x.go,fn:x.fn});});}catch(e){}  
    var ord={r:0,o:1,y:2};  
    out.sort(function(a,b){return (ord\[a.c\]-ord\[b.c\])\|\|(a.k-b.k);});  
    return out;  
  }  
  function rpUrgent(box){  
    var list=rpUrgentItems(),nr=list.filter(function(x){return x.c==='r';}).length;  
    var card=h('div',{cls:'card rp-urg'+(list.length?' has':''),id:'rpUrgent'});  
    card.appendChild(h('div',{cls:'who'},h('h3',{text:'Perlu tindakan sekarang'}),h('span',{cls:'st '+(list.length?'late':'setuju'),id:'rpUrgN',text:list.length?(nr?nr+' mendesak · ':'')+list.length+' item':'aman'})));  
    if(\!list.length){card.appendChild(h('p',{cls:'small muted',id:'rpUrgNone',text:'Tidak ada task, event, atau masalah yang mendesak saat ini.'}));box.appendChild(card);return;}  
    var more=list.slice(5);  
    list.slice(0,5).forEach(function(x){card.appendChild(hcRow(x.c,x.t,x.s,x.go,x.fn));});  
    if(more.length){  
      var det=h('details',{cls:'fold',id:'rpUrgMore'},h('summary',{text:more.length+' lainnya'}));  
      more.forEach(function(x){det.appendChild(hcRow(x.c,x.t,x.s,x.go,x.fn));});  
      card.appendChild(det);  
    }  
    box.appendChild(card);  
  }  
  var rpGrpOpen={};  
  function rpDash(box,A){  
    var grid=h('div',{id:'rpGrid'}),can=rpCanSub();  
    var cs=rpCards(A);  
    cs.sort(function(x,y){return LVORD\[x.lv\]-LVORD\[y.lv\];});  
    var wn=cs.filter(function(c){return c.warn;}),okc=cs.filter(function(c){return c.lv==='g';}),nod=cs.filter(function(c){return c.lv==='n';});  
    function byId(id){return cs.filter(function(c){return c.id===id;})\[0\];}  
    /\* ringkasan utama \*/  
    var pc=A.pct==null?null:Math.round(A.pct\*100),pv=null;  
    try{pv=rpPrevPct(A.r);}catch(e){pv=null;}  
    var trend=pc==null\|\|pv==null?'':(pc\>pv?'naik '+(pc-pv)+' poin dari periode sebelumnya':pc\<pv?'turun '+(pv-pc)+' poin dari periode sebelumnya':'sama dengan periode sebelumnya');  
    var strip=h('div',{cls:'rp-kpis',id:'rpKpi'});  
    function kpi(id,lab,val,ctx,lv){strip.appendChild(h('div',{cls:'rp-kpi lv-'+lv,'data-kpi':id},h('small',{text:lab}),h('b',{text:val}),h('span',{text:ctx}),h('i',{cls:'rp-dot '+lv,'aria-hidden':'true'})));}  
    kpi('ck','Checklist',byId('ck').v,(A.done?A.done+' dari '+A.total+' tugas':'belum ada data')+(trend?' · '+trend:''),byId('ck').lv);  
    kpi('hd','Kehadiran',byId('hd').v,byId('hd').s,byId('hd').lv);  
    kpi('ks','Kasir',byId('ks').v,byId('ks').s,byId('ks').lv);  
    kpi('pa','Perlu perhatian',String(wn.length),wn.length?wn.slice(0,3).map(function(c){return c.t;}).join(', ')+(wn.length\>3?' \+'+(wn.length-3):''):'tidak ada',wn.some(function(c){return c.lv==='r';})?'r':(wn.length?'o':'g'));  
    box.appendChild(strip);  
    box.appendChild(h('p',{cls:'rp-legend small muted',id:'rpLegend'},h('i',{cls:'rp-dot r'}),' perlu tindakan  ',h('i',{cls:'rp-dot o'}),' perlu perhatian  ',h('i',{cls:'rp-dot g'}),' normal  ',h('i',{cls:'rp-dot n'}),' belum ada data'));  
    function card(c){  
      var el=h(can?'button':'div',{cls:'rp-card lv-'+c.lv+(c.warn?' warn':'')+(c.lv==='n'?' nodata':''),'data-rp':c.id,type:can?'button':null},h('small',{},c.t,h('em',{cls:'rp-st '+c.lv,text:LVW\[c.lv\]})),h('b',{text:c.v}),h('span',{text:c.s}));  
      if(can)el.addEventListener('click',function(){rpView=c.id;rpQ='';rpSort={c:-1,d:1};rpLim=100;rpMsg='';renderRaport();window.scrollTo(0,0);});  
      return el;  
    }  
    var GRP=\[\['ops','Operasional shift',\['ck','hd','ks','kb','sk','pp'\]\],\['lap','Laporan harian',\['bl','rs','kd','ps','ws'\]\],\['lain','Event, pelanggan, perawatan',\['ev','cu','mt'\]\]\];  
    GRP.forEach(function(g){  
      var list=g\[2\].map(byId).filter(Boolean);if(\!list.length)return;  
      var nw=list.filter(function(c){return c.warn;}).length,nd=list.filter(function(c){return c.lv==='n';}).length;  
      var det=h('details',{cls:'rp-gd',id:'rpGd-'+g\[0\]});  
      det.open=rpGrpOpen\[g\[0\]\]\!==undefined?rpGrpOpen\[g\[0\]\]:nw\>0;  
      det.addEventListener('toggle',function(){rpGrpOpen\[g\[0\]\]=det.open;});  
      det.appendChild(h('summary',null,h('span',{cls:'chev'}),h('span',{cls:'gt',text:g\[1\]}),h('em',{cls:'rp-gn'+(nw?'':' ok'),text:nw?nw+' perlu dilihat':(nd===list.length?'belum ada data':'normal')})));  
      var gl=h('div',{cls:'rp-ok rp-grp',id:'rpGrp-'+g\[0\]});list.forEach(function(c){gl.appendChild(card(c));});det.appendChild(gl);grid.appendChild(det);  
    });  
    box.appendChild(grid);  
    if(\!can)box.appendChild(h('p',{cls:'small muted',text:'Raport lengkap dibuka oleh head dan admin.'}));  
    else box.appendChild(h('p',{cls:'small muted',id:'rpTapNote',text:'Ketuk salah satu baris untuk membuka raport lengkapnya.'}));  
    var ln=A.days+' hari ada datanya di rentang ini.';  
    box.appendChild(h('p',{cls:'small muted',id:'rpFoot',text:ln+' Angka hanya sebaik yang diisi: hari yang tidak diisi tampil kosong, bukan berarti tidak ada kejadian. Ambang status: checklist 85% ke atas normal, 60 sampai 84% perhatian, di bawah 60% tindakan; telat masuk di atas 10% perhatian, di atas 25% tindakan.'}));  
  }  
  function rpSubView(box,A){  
    var def=null;RPS.forEach(function(x){if(x.id===rpView)def=x;});  
    if(\!def){rpView='';rpDash(box,A);return;}  
    var sub=rpSub(rpView,A);  
    box.appendChild(h('h3',{cls:'rp-h',id:'rpTitle',text:'Raport '+def.n.toLowerCase()}));  
    sub.sum.forEach(function(t){box.appendChild(h('p',{cls:'rp-sum',text:t}));});  
    if(sub.note)box.appendChild(h('p',{cls:'small muted',text:sub.note}));  
    if(rpView==='mt'&\&mgCanEdit()){if(mgUI(box))return;}  
    var tools=h('div',{cls:'rp-tools'});  
    var q=h('input',{type:'text',id:'rpQ',placeholder:'Cari di tabel',value:rpQ,autocomplete:'off'});  
    q.addEventListener('input',function(){rpQ=q.value;rpLim=100;rpTableOnly(sub,wrap);});  
    tools.appendChild(q);  
    var dl=h('button',{type:'button',cls:'btn quiet',id:'bRpDl',text:'Unduh CSV'}),cp=h('button',{type:'button',cls:'btn quiet',id:'bRpCp',text:'Salin'});  
    var msg=h('p',{cls:'small muted',id:'rpMsg',text:rpMsg});  
    var ta=h('textarea',{id:'rpCopyBox',readonly:true,rows:'6',hidden:true});  
    dl.addEventListener('click',function(){  
      var rows=rpTable(sub),txt=rpText(sub,rows,';',true);  
      if(rpDownload('raport-'+rpView+'-'+rpDates().f+'-sd-'+rpDates().t+'.csv',txt)){msg.textContent='File diunduh. Kalau tidak muncul, pakai tombol Salin.';}  
      else{ta.hidden=false;ta.value=txt;ta.select();msg.textContent='Browser menolak unduhan. Teks CSV ada di kotak di bawah.';}  
    });  
    cp.addEventListener('click',function(){  
      var rows=rpTable(sub),txt=rpText(sub,rows,'\\t',false);  
      if(rpCopy(txt))msg.textContent='Tersalin. Tempel di Google Sheets atau Excel.';  
      else{ta.hidden=false;ta.value=txt;ta.select();msg.textContent='Tekan lama di kotak, lalu Salin.';}  
    });  
    tools.appendChild(h('div',{cls:'btnrow'},dl,cp));  
    box.appendChild(tools);box.appendChild(msg);box.appendChild(ta);  
    var wrap=h('div',{cls:'rp-wrap',id:'rpWrap'});box.appendChild(wrap);  
    rpTableOnly(sub,wrap);  
  }  
  function rpTableOnly(sub,wrap){  
    wrap.textContent='';  
    var rows=rpTable(sub);  
    if(\!sub.rows.length){wrap.appendChild(h('p',{cls:'small muted',id:'rpEmpty',text:'Belum ada data di rentang ini.'}));return;}  
    if(\!rows.length){wrap.appendChild(h('p',{cls:'small muted',id:'rpEmpty',text:'Tidak ada baris yang cocok.'}));return;}  
    var tb=h('table',{cls:'rp-t',id:'rpTable'}),hr=h('tr');  
    sub.cols.forEach(function(c,j){  
      var th=h('th',{scope:'col'}),b=h('button',{type:'button',cls:'rp-th','data-col':String(j),text:c.n+(rpSort.c===j?(rpSort.d\>0?' ↑':' ↓'):'')});  
      b.addEventListener('click',function(){  
        if(rpSort.c===j)rpSort.d=-rpSort.d;else rpSort={c:j,d:(c.t==='d'\|\|c.t==='n'\|\|c.t==='r'\|\|c.t==='p')?-1:1};  
        rpTableOnly(sub,wrap);  
      });  
      th.appendChild(b);hr.appendChild(th);  
    });  
    tb.appendChild(h('thead',null,hr));  
    var tbd=h('tbody');  
    rows.slice(0,rpLim).forEach(function(r){  
      var tr=h('tr');  
      r.forEach(function(v,j){tr.appendChild(h('td',{cls:'c-'+sub.cols\[j\].t,text:rpCell(v,sub.cols\[j\].t)}));});  
      tbd.appendChild(tr);  
    });  
    tb.appendChild(tbd);  
    var sc=h('div',{cls:'rp-scroll'});sc.appendChild(tb);wrap.appendChild(sc);  
    wrap.appendChild(h('p',{cls:'small muted',id:'rpCount',text:Math.min(rows.length,rpLim)+' dari '+rows.length+' baris'}));  
    if(rows.length\>rpLim){  
      var more=h('button',{type:'button',cls:'btn quiet',id:'bRpMore',text:'Tampilkan lebih banyak'});  
      more.addEventListener('click',function(){rpLim+=100;rpTableOnly(sub,wrap);});wrap.appendChild(more);  
    }  
  }

  /\* \================= RAPORT PERSONAL (hanya head dan admin) \=================  
     Pola per orang dari data rinci hari-hari yang masih ada di app (sekitar 75 hari terakhir).  
     "Sering" \= minimal 3 kejadian dalam rentang 7 hari. Tidak ada peringkat dan tidak ada skor gabungan. \*/  
  var pxK='7',pxUid='';  
  var PX\_RANGES=\[\['0','Hari ini'\],\['1','Kemarin'\],\['7','7 hari'\],\['30','30 hari'\]\];  
  function pxRange(){  
    var T=today();  
    if(pxK==='0')return {f:T,t:T};  
    if(pxK==='1'){var y=addDays(T,-1);return {f:y,t:y};}  
    if(pxK==='30')return {f:addDays(T,-29),t:T};  
    return {f:addDays(T,-6),t:T};  
  }  
  function pxFreq(ev){  
    var u={};ev.forEach(function(x){u\[x.D+'\|'+x.sh\]=x.D;});  
    var ds=Object.keys(u).map(function(k){return u\[k\];}).sort();  
    for(var i=0;i+2\<ds.length;i++)if(diffDays(ds\[i\],ds\[i+2\])\<=6)return true;  
    return false;  
  }  
  /\* kumpulkan angka dan kejadian satu orang di rentang r \*/  
  function pxCalc(uid,r){  
    var P={uid:uid,shifts:\[\],days:0,late:\[\],lateMin:0,ticks:0,batch:\[\],ses:0,sesOk:0,sesLate:\[\],sesRet:\[\],kl:{ok:0,late:\[\],tight:\[\],miss:\[\]},rows:\[\]};  
    var kw=NN('kw'),seen={};  
    rpEach(r.f,r.t,function(D){  
      var d=dayOf(D);if(\!d)return;  
      var mine=Object.keys(d.att).map(function(k){return d.att\[k\];}).filter(function(a){return a.uid===uid&\&attOk(a)&\&a.a;});  
      if(\!mine.length)return;  
      P.days++;  
      var row={D:D,sh:'',a:'',late:false,tk:0,note:\[\]};  
      mine.forEach(function(a){  
        var jk=JKM\[a.jk\]\|\|JKM\[a.sh\],lt=attLate(a);  
        P.shifts.push({D:D,sh:a.sh});row.sh+=(row.sh?' \+ ':'')+SH\[a.sh\].label;row.a+=(row.a?', ':'')+a.a.replace(':','.');  
        if(lt){P.late.push({D:D,sh:a.sh});P.lateMin+=Math.max(0,bizMin(a.a)-minOf(jk.s));row.late=true;row.note.push('telat masuk');}  
        /\* centang menumpuk: banyak centang dalam rentang 3 menit \*/  
        var tm=\[\];  
        Object.keys(d.en).forEach(function(k){  
          var e=d.en\[k\];if(\!e\|\|e.s\!=='o'\|\|e.b\!==uid\|\|\!e.a)return;  
          var ks=k.split('\|');if(ks\[0\]\!==a.sh)return;  
          var t=S.tasks\[ks\[1\]\];if(t&\&t.ar==='pri')return;  
          tm.push(bizMin(e.a));  
        });  
        P.ticks+=tm.length;row.tk+=tm.length;  
        if(tm.length\>=6){  
          tm.sort(function(x,y){return x-y;});var best=0;  
          for(var i=0;i\<tm.length;i++){var c=0;for(var j=i;j\<tm.length&\&tm\[j\]-tm\[i\]\<=3;j++)c++;if(c\>best)best=c;}  
          if(best\>=6&\&best\>=tm.length\*0.6){P.batch.push({D:D,sh:a.sh,n:best});row.note.push(best+' centang sekaligus');}  
        }  
      });  
      Object.keys(d.ses).forEach(function(k){  
        var s=d.ses\[k\];if(\!s\|\|s.own\!==uid\|\|\!s.sb)return;  
        var p=k.split('\|');if(p\[1\]==='pri'\|\|p\[1\]==='ru')return;  
        P.ses++;if(s.ap&\&s.ap.res==='ok')P.sesOk++;  
        if(s.lt){P.sesLate.push({D:D,sh:p\[0\]});row.note.push('kirim telat');}  
        if(s.rc\>0)P.sesRet.push({D:D,sh:p\[0\]});  
      });  
      /\* cek keliling: dikerjakan orang ini, atau terlewat di shift yang dia pegang sebagai Runner \*/  
      var sl=\[\];try{sl=ronSlots(D).filter(function(x){return \!x.flex&&\!x.hd;});}catch(e){sl=\[\];}  
      sl.forEach(function(x){  
        if(x.e){  
          if(x.e.b\!==uid)return;  
          if(x.e.lt){P.kl.late.push({D:D,sh:x.sh});row.note.push('keliling '+x.t+' telat');}  
          else{P.kl.ok++;if(x.e.a&\&bizMin(x.e.a)-x.m\>=kw\*0.75){P.kl.tight.push({D:D,sh:x.sh});row.note.push('keliling '+x.t+' mepet');}}  
          return;  
        }  
        if(x.st\!=='missed')return;  
        var here=mine.filter(function(a){return a.sh===x.sh;});if(\!here.length)return;  
        var runners=Object.keys(d.att).map(function(k){return d.att\[k\];}).filter(function(a){return a.sh===x.sh&\&attOk(a)&\&a.ps==='rn';});  
        var mineRn=here.some(function(a){return a.ps==='rn';});  
        if(runners.length?mineRn:\!here.some(function(a){return a.ps==='hb'\|\|a.ps==='hp';})){  
          var kk=D+'\|'+x.sh+'\|'+x.t;if(seen\[uid+kk\])return;seen\[uid+kk\]=1;  
          P.kl.miss.push({D:D,sh:x.sh,t:x.t});row.note.push('keliling '+x.t+' terlewat');  
        }  
      });  
      P.rows.push(row);  
    });  
    return P;  
  }  
  /\* kalimat kesimpulan, netral dan tidak menghukum \*/  
  function pxConclude(P,nm){  
    var out=\[\],n=P.shifts.length;  
    if(\!n)return \[{c:'n',x:'Belum ada shift tercatat di rentang ini.'}\];  
    function uq(a){var u={};a.forEach(function(x){u\[x.D+'\|'+x.sh\]=1;});return Object.keys(u).length;}  
    function cnt(a){var q=uq(a);return a.length+' kali'+(q\!==a.length?' di '+q+' shift':'');}  
    function line(ev,fq,lbl){  
      if(\!ev.length)return null;  
      return {c:fq?'o':'y',x:(fq?'Sering '+lbl:lbl.charAt(0).toUpperCase()+lbl.slice(1))+': '+cnt(ev)+(fq?' (minimal 3 kali dalam seminggu)':'')+'.'};  
    }  
    var fL=pxFreq(P.late),a=P.late.length;  
    if(a)out.push({c:fL?'o':'y',x:(fL?'Sering telat absen di web':'Telat absen di web')+': '+a+' kali dari '+n+' shift, rata-rata '+Math.round(P.lateMin/a)+' menit setelah jam masuk'+(fL?' (minimal 3 kali dalam seminggu).':'.')});  
    var m=P.kl.miss;  
    if(m.length)out.push({c:pxFreq(m)?'o':'y',x:(pxFreq(m)?'Sering ':'')+'ada cek keliling yang terlewat di shift '+nm+' sebagai Runner: '+m.length+' cek di '+uq(m)+' shift'+(pxFreq(m)?' (minimal 3 kali dalam seminggu).':'.')});  
    var kt=P.kl.late;  
    if(kt.length)out.push(line(kt,pxFreq(kt),'cek keliling dikerjakan telat'));  
    var kg=P.kl.tight;  
    if(kg.length&\&pxFreq(kg))out.push({c:'y',x:'Cek keliling sering diisi mepet di ujung waktu: '+cnt(kg)+' dari '+(P.kl.ok+kt.length)+' cek yang dia kerjakan.'});  
    var sl=P.sesLate;  
    if(sl.length)out.push(line(sl,pxFreq(sl),'kirim area untuk approval melewati batas'));  
    if(P.batch.length)out.push(line(P.batch,pxFreq(P.batch),'tugas dicentang sekaligus dalam beberapa menit (bisa berarti diisi di akhir, bukan saat dikerjakan)'));  
    if(P.sesRet.length\>=2)out.push({c:'y',x:'Area dikembalikan head: '+cnt(P.sesRet)+'. Cek apakah standarnya sudah jelas buat dia.'});  
    var clean=\!out.length;  
    if(clean)out.push({c:'g',x:'Tidak ada pola yang perlu dibicarakan di rentang ini: absen tepat waktu, cek keliling dan kirim approval aman.'});  
    if(P.ses&\&P.sesOk===P.ses)out.push({c:'g',x:'Semua '+P.ses+' area yang dia pegang sudah disetujui.'});  
    else if(P.ses)out.push({c:'n',x:P.sesOk+' dari '+P.ses+' area yang dia kirim sudah disetujui.'});  
    return out.filter(Boolean);  
  }  
  function pxFlags(P){  
    var f=0;  
    \[P.late,P.kl.miss,P.kl.late,P.sesLate,P.batch\].forEach(function(a){if(a.length&\&pxFreq(a))f++;});  
    return f;  
  }  
  function pxPeople(r){  
    var ids={};  
    rpEach(r.f,r.t,function(D){var d=dayOf(D);if(\!d)return;Object.keys(d.att).forEach(function(k){var a=d.att\[k\];if(attOk(a)&\&a.a&&\!(S.staff\[a.uid\]&\&S.staff\[a.uid\].ad))ids\[a.uid\]=1;});});  
    return Object.keys(ids).sort(function(a,b){return nameOf(a).localeCompare(nameOf(b));});  
  }  
  function pxLbl(r){return r.f===r.t?fmtShort(r.f):fmtShort(r.f)+' sampai '+fmtShort(r.t);}  
  function renderPx(){  
    var box=\$('\#px');if(\!box)return;box.textContent='';  
    if(\!me\|\|\!isHead(me)&&\!me.ad){box.appendChild(h('p',{cls:'small muted',id:'pxNo',text:'Raport personal hanya bisa dibuka oleh head dan admin.'}));return;}  
    var r=pxRange();  
    var chips=h('div',{cls:'chips',id:'pxChips'});  
    PX\_RANGES.forEach(function(x){  
      var b=h('button',{type:'button',cls:pxK===x\[0\]?'on':'','data-pk':x\[0\],text:x\[1\],'aria-pressed':pxK===x\[0\]?'true':'false'});  
      b.addEventListener('click',function(){pxK=x\[0\];renderPx();});chips.appendChild(b);  
    });  
    box.appendChild(chips);  
    box.appendChild(h('p',{cls:'small muted',id:'pxLabel',text:pxLbl(r)}));  
    if(pxUid){pxDetail(box,r);return;}  
    var ids=pxPeople(r);  
    if(\!ids.length){box.appendChild(h('p',{cls:'small muted',id:'pxEmpty',text:'Belum ada yang absen di rentang ini.'}));}  
    var list=h('div',{cls:'px-list',id:'pxList'});  
    ids.forEach(function(u){  
      var P=pxCalc(u,r),cs=pxConclude(P,nameOf(u)),fl=pxFlags(P);  
      var top=cs.filter(function(c){return c.c==='o';})\[0\]\|\|cs.filter(function(c){return c.c==='y';})\[0\]\|\|cs\[0\];  
      var b=h('button',{type:'button',cls:'px-card'+(fl?' fl':''),'data-px':u},  
        h('span',{cls:'px-h'},h('b',{text:nameOf(u)}),h('small',{text:P.shifts.length+' shift'+(fl?' · '+fl+' pola sering':'')})),  
        h('span',{cls:'px-s',text:top.x}));  
      b.addEventListener('click',function(){pxUid=u;renderPx();window.scrollTo(0,0);});  
      list.appendChild(b);  
    });  
    box.appendChild(list);  
    box.appendChild(h('p',{cls:'small muted',id:'pxFoot',text:'Hanya head dan admin yang melihat halaman ini. "Sering" berarti minimal 3 kejadian dalam 7 hari. Ini bahan ngobrol, bukan nilai atau peringkat. Data rinci hanya ada untuk sekitar 75 hari terakhir. Cek keliling yang terlewat dihitung ke yang berposisi Runner di shift itu. QR tidak membuktikan orangnya benar-benar hadir.'}));  
  }  
  function pxDetail(box,r){  
    var u=pxUid,P=pxCalc(u,r),cs=pxConclude(P,nameOf(u));  
    var back=h('button',{type:'button',cls:'btn quiet back',id:'bPxBack',text:'← Semua orang'});  
    back.addEventListener('click',function(){pxUid='';renderPx();window.scrollTo(0,0);});  
    box.appendChild(back);  
    box.appendChild(h('h3',{cls:'rp-h',id:'pxName',text:nameOf(u)}));  
    var c=h('div',{cls:'card px-conc',id:'pxConc'});  
    c.appendChild(h('h4',{text:'Kesimpulan'}));  
    cs.forEach(function(x){c.appendChild(h('div',{cls:'px-ln lv-'+x.c},h('i',{'aria-hidden':'true'}),h('span',{text:x.x})));});  
    box.appendChild(c);  
    var klN=P.kl.ok+P.kl.late.length;  
    var st=h('div',{cls:'px-stats',id:'pxStats'});  
    \[\['Shift',P.shifts.length\],\['Telat absen',P.late.length\],\['Tugas dicentang',P.ticks\],\['Area dikirim',P.ses\],\['Kirim telat',P.sesLate.length\],\['Cek keliling dikerjakan',klN\],\['Keliling telat',P.kl.late.length\],\['Keliling terlewat',P.kl.miss.length\]\].forEach(function(x){  
      st.appendChild(h('div',{cls:'px-st'},h('small',{text:x\[0\]}),h('b',{text:String(x\[1\])})));  
    });  
    box.appendChild(st);  
    if(P.rows.length){  
      box.appendChild(h('h3',{cls:'rp-h',text:'Per hari'}));  
      var tb=h('div',{cls:'px-days',id:'pxDays'});  
      P.rows.slice().reverse().forEach(function(w){  
        tb.appendChild(h('div',{cls:'px-d'},h('b',{text:fmtShort(w.D)+' · '+w.sh}),h('small',{text:'Masuk '+w.a+' · '+w.tk+' tugas dicentang'}),w.note.length?h('span',{cls:'px-n',text:w.note.join(', ')}):h('span',{cls:'px-n ok',text:'tanpa catatan'})));  
      });  
      box.appendChild(tb);  
    }  
    box.appendChild(h('p',{cls:'small muted',text:'Hanya head dan admin yang melihat halaman ini. Ini bahan ngobrol, bukan nilai atau peringkat.'}));  
  }

  /\* \---------- Serah terima: satu tampilan untuk Beranda dan tab Kerja \----------  
     Urutan: pesan head, Wajib tahu (maks 5 baris), kotak ringkas per topik (satu detail terbuka sekali). \*/  
  var hoTile='',hoMustAll=false,hoScroll=false;  
  function hoWorst(rows){  
    var o={r:5,o:4,y:3,g:2,n:1},w=0,c='n';rows.forEach(function(x){if((o\[x.c\]\|\|0)\>w){w=o\[x.c\];c=x.c;}});return c;  
  }  
  function hoTopics(D,sh,p,sm,ho){  
    ho=ho\|\|{};var ex=sm.ex\|\|{},T=\[\];  
    var kal=ex.kal,nMiss=kal?kal.miss.length:0,nUnc=(kal&\&kal.unc)?kal.unc.length:0,nCur=kal?kal.cur.length:0,kt=\!\!(ho.gr\|\|ho.mc\|\|ho.bn\|\|ho.qi\|\|ho.pa);  
    T.push({k:'kal',t:'Kalibrasi dan kopi',v:nMiss?nMiss+' belum':nUnc?nUnc+' belum konfirmasi':(nCur\|\|kt)?'tercatat':'tidak ada',c:(nMiss\|\|nUnc\|\|ho.qi\|\|ho.pa)?'o':(nCur\|\|kt)?'g':'n',fill:function(b){if(kal)kalSumBlock(b,kal,ho);}});  
    var sk=ex.stok,sln=sk?skLine(sk):null,nd=sk?skNeeds(sk).filter(function(x){return \!x.ex;}):\[\];  
    T.push({k:'stok',t:'Stok prepare',v:\!sk?'belum diisi':nd.length?nd.length+' perlu dibuat':sln.habis.length?sln.habis.length+' habis':'aman',c:\!sk?'n':(nd.length\|\|sln.habis.length)?'o':'g',fill:function(b){  
      if(sk)b.appendChild(h('div',{id:'hoStok'},h('p',{cls:'eyebrow',text:'Stok bahan prepare (kulkas prepare)'}),h('p',{cls:'note',text:(sln.habis.length?'Habis: '+sln.habis.join(', ')+'. ':'')+(sln.ada.join(' · ')\|\|'Semua bahan 0.')})));  
      else if(sm.st.active)b.appendChild(h('p',{cls:'small',id:'hoStokNone',text:'Stok bahan prepare belum diisi shift ini. Isi di Prepare dan stok.'}));  
      if(nd.length)b.appendChild(h('p',{cls:'small',text:'Perlu dibuat: '+nd.map(skNeedText).join(', ')}));  
      if(ho.st)b.appendChild(h('div',null,h('p',{cls:'eyebrow',text:'Catatan stok'}),h('p',{cls:'note',text:ho.st})));  
    }});  
    var sr=SUPS().length?hcStok(D).filter(function(x){return x.g==='s';}):\[\];  
    if(sr.length){  
      var sw=hoWorst(sr);  
      T.push({k:'sup',t:'Pastry dan tiramisu',v:sw==='r'?'habis':sw==='o'?'menipis':sw==='y'?'cek pesanan':sw==='n'?'belum dihitung':'aman',c:sw,fill:function(b){  
        sr.forEach(function(x){b.appendChild(h('div',{cls:'hc-stok '+x.c,'data-stok':x.t},h('span',{cls:'hc-st'},h('b',{text:x.t}),h('small',{text:x.s})),h('b',{cls:'hc-sv',text:x.v})));  
          if(x.u){var gb=h('button',{type:'button',cls:'btn quiet','data-gosup':x.u,text:'Buka stok '+x.t.split(' · ')\[0\].toLowerCase()});gb.addEventListener('click',function(){goSup(x.u);});b.appendChild(gb);}  
        });  
      }});  
    }  
    var np=(ex.prep\|\|\[\]).length;  
    T.push({k:'prep',t:'Prepare',v:np?np+' batch':'tidak ada',c:np?'g':'n',fill:function(b){  
      if(ho.pn)b.appendChild(h('div',null,h('p',{cls:'eyebrow',text:'Catatan prepare'}),h('p',{cls:'note',text:ho.pn})));  
      if(np){var ul=h('ul',{cls:'mlist'});ex.prep.slice(0,20).forEach(function(x){ul.appendChild(h('li',null,h('span',{cls:'badge',text:'prepare'}),h('span',{text:x})));});b.appendChild(h('div',null,h('p',{cls:'eyebrow',text:'Diprepare shift ini'}),ul));}  
      if(ex.pcOk&\&ex.aman&\&ex.aman.length)b.appendChild(h('p',{cls:'small muted',text:'Stok prepare aman (tidak perlu prepare): '+ex.aman.join(', ')}));  
    }});  
    var nr=(ex.refill\|\|\[\]).length,nc=(ex.noCek\|\|\[\]).length;  
    T.push({k:'rf',t:'Refill',v:nc?'belum dicek':nr?nr+' area':'tidak ada',c:nc?'o':nr?'g':'n',fill:function(b){  
      if(nr){var ul=h('ul',{cls:'mlist'});ex.refill.forEach(function(r){ul.appendChild(h('li',null,h('span',{cls:'badge',text:AR\[r.ar\].label}),h('span',{text:'sudah direfill: '+r.items.join(', ')})));});b.appendChild(h('div',null,h('p',{cls:'eyebrow',text:'Refill shift ini'}),ul));}  
      if(nc)b.appendChild(h('p',{cls:'small',text:'Refill belum dicek di: '+ex.noCek.join(', ')}));  
    }});  
    var nk=(ex.ron\|\|\[\]).length;  
    T.push({k:'kel',t:'Cek keliling',v:nk?nk+' temuan':'bersih',c:nk?'o':'g',fill:function(b){  
      if(nk){var ul=h('ul',{cls:'mlist'});ex.ron.forEach(function(x){ul.appendChild(h('li',null,h('span',{cls:'badge n',text:'keliling'}),h('span',{text:x})));});b.appendChild(h('div',null,h('p',{cls:'eyebrow',text:'Temuan Cek Keliling belum dibenahi'}),ul));}  
    }});  
    var lpx=ex.lp\|\|{lap:\[\],kd:\[\],saldo:0,adaDompet:false},nkd=lpx.kd.length;  
    T.push({k:'kd',t:'Kendala terbuka',v:nkd?nkd+' belum selesai':'tidak ada',c:nkd?'o':'g',fill:function(b){  
      if(nkd){var ul=h('ul',{cls:'mlist',id:'hoKd'});lpx.kd.slice(0,10).forEach(function(x){ul.appendChild(h('li',null,h('span',{cls:'badge n',text:'kendala'}),h('span',{text:lpDesc(x.e)+' · '+fmtShort(x.e.d)})));});b.appendChild(ul);}  
    }});  
    var nl=lpx.lap.length,tipis=lpx.adaDompet&\&lpx.saldo\<LOW\_WALLET;  
    T.push({k:'lap',t:'Laporan shift',v:nl?nl+' laporan':'tidak ada',c:tipis?'o':nl?'g':'n',fill:function(b){  
      if(nl){var ul=h('ul',{cls:'mlist',id:'hoLap'});lpx.lap.slice(0,10).forEach(function(x){ul.appendChild(h('li',null,h('span',{cls:'badge',text:LAPN\[x.e.t\]}),h('span',{text:lpDesc(x.e)+' · '+nameOf(x.e.b)})));});b.appendChild(ul);}  
      if(lpx.adaDompet)b.appendChild(h('p',{cls:'small',id:'hoSaldo',text:'Sisa dompet belanja: '+rp(lpx.saldo)+(tipis?' (tipis)':'')}));  
    }});  
    var nt=(sm.tidak\|\|\[\]).length,nb=(sm.kembali\|\|\[\]).length;  
    T.push({k:'blm',t:'Belum selesai',v:nt\|\|nb?(nt?nt+' tugas':nb+' area'):'semua beres',c:nb?'o':nt?'y':'g',fill:function(b){  
      if(nt){var ul=h('ul',{cls:'mlist'});sm.tidak.slice(0,12).forEach(function(x){ul.appendChild(h('li',null,h('span',{cls:'badge n',text:'belum'}),h('span',{text:x})));});b.appendChild(ul);if(nt\>12)b.appendChild(h('p',{cls:'small muted',text:'dan '+(nt-12)+' lainnya'}));}  
      if(nb)b.appendChild(h('p',{cls:'small',text:'Area dikembalikan head: '+sm.kembali.join(' \| ')}));  
    }});  
    T.push({k:'alt',t:'Kondisi alat',v:ho.al?'ada catatan':'tidak ada',c:ho.al?'o':'n',fill:function(b){  
      if(ho.al)b.appendChild(h('p',{cls:'note',text:ho.al}));  
    }});  
    return T;  
  }  
  function hoMust(box,D,sh,ho,rerender){  
    ho=ho\|\|{};  
    var pr=hcProblems(D,sh);  
    /\* beberapa kendala digabung jadi satu baris, rinciannya ada di kotak Kendala terbuka \*/  
    var kds=pr.filter(function(x){return /^Kendala: /.test(x.t);});  
    if(kds.length\>1){  
      var at=pr.indexOf(kds\[0\]);  
      var mg={c:kds\[0\].c,t:kds.length+' kendala belum selesai',s:kds.slice(0,2).map(function(x){return x.t.replace(/^Kendala: /,'');}).join(' · ')+(kds.length\>2?' dan '+(kds.length-2)+' lainnya':''),go:'Rincian',fn:function(){hoTile='kd';hoScroll=true;rerender();}};  
      pr=pr.filter(function(x){return kds.indexOf(x)\<0;});pr.splice(at,0,mg);  
    }  
    \[\['hd','Pesan head'\],\['ps','Pesan dari shift sebelumnya'\]\].forEach(function(f){  
      if(ho\[f\[0\]\]&\&String(ho\[f\[0\]\]).trim())box.appendChild(h('div',{cls:'hc-msg'+(f\[0\]==='hd'?' hd':''),id:f\[0\]==='hd'?'hoMsgHd':'hoMsgPs'},h('b',{text:f\[1\]}),h('p',{text:ho\[f\[0\]\]})));  
    });  
    box.appendChild(h('p',{cls:'hc-h',text:pr.length?'Wajib tahu · '+pr.length:'Wajib tahu'}));  
    if(\!pr.length){box.appendChild(h('p',{cls:'small',id:'hcClear',text:'Tidak ada masalah yang terbuka. Semua berjalan normal.'}));return;}  
    var lim=hoMustAll?pr.length:5;  
    pr.slice(0,lim).forEach(function(x){box.appendChild(hcRow(x.c,x.t,x.s,x.go,x.fn));});  
    if(pr.length\>5){  
      var mb=h('button',{type:'button',cls:'btn quiet',id:'hcMore',text:hoMustAll?'Ringkas lagi':(pr.length-5)+' lainnya'});  
      mb.addEventListener('click',function(){hoMustAll=\!hoMustAll;rerender();});box.appendChild(mb);  
    }  
  }  
  function hoCols(){try{return window.matchMedia&\&window.matchMedia('(min-width:700px)').matches?3:2;}catch(e){return 2;}}  
  function hoTiles(box,topics,rerender){  
    var g=h('div',{cls:'ho-grid',id:'hoTiles'}),cols=hoCols(),openIdx=-1;  
    topics.forEach(function(t,i){if(t.k===hoTile)openIdx=i;});  
    var rowEnd=openIdx\<0?-1:Math.min(topics.length-1,openIdx-(openIdx%cols)+cols-1);  
    topics.forEach(function(t,i){  
      var b=h('button',{type:'button',cls:'ho-t '+t.c+(hoTile===t.k?' on':''),'data-ho':t.k,'aria-expanded':hoTile===t.k?'true':'false'},h('small',{text:t.t}),h('b',{text:t.v}));  
      b.addEventListener('click',function(){hoTile=hoTile===t.k?'':t.k;hoScroll=\!\!hoTile;rerender();});  
      g.appendChild(b);  
      if(i===rowEnd){  
        var cur=topics\[openIdx\];  
        var dt=h('div',{cls:'card ho-d',id:'hoDetail','data-ho-open':cur.k});  
        var cl=h('button',{type:'button',cls:'pbtn',id:'hoDetClose',text:'Tutup'});cl.addEventListener('click',function(){hoTile='';hoScroll=false;rerender();});  
        dt.appendChild(h('div',{cls:'who'},h('h3',{text:cur.t}),cl));  
        var body=h('div',{cls:'panel',style:'gap:8px;margin-top:6px'});cur.fill(body);  
        if(\!body.firstChild)body.appendChild(h('p',{cls:'small muted',text:'Tidak ada isi untuk bagian ini.'}));  
        dt.appendChild(body);g.appendChild(dt);  
        if(hoScroll){hoScroll=false;setTimeout(function(){try{dt.scrollIntoView({block:'nearest',behavior:'smooth'});}catch(e){}},0);}  
      }  
    });  
    box.appendChild(g);  
  }  
  /\* satu tampilan: dipakai kartu Beranda dan halaman Kerja \*/  
  function hoView(box,D,sh,rerender,meta){  
    var p=prevHandover(D,sh),d=dayOf(p.day),ho=(d&\&d.ho\[p.sh\])\|\|null,sm=handoverSummary(p.day,p.sh);  
    if(meta){  
      var sc=sm.st.active?('Skor shift '+pctTxt(sm.st.pct)+' ('+sm.st.done+'/'+sm.st.total+')'+(sm.st.late?' · terlambat '+sm.st.late+'x':'')+(sm.st.early?' · lebih awal '+sm.st.early+'x':'')+(sm.st.ret?' · dikembalikan '+sm.st.ret+'x':'')):'Belum ada data shift ini';  
      box.appendChild(h('p',{cls:'small muted',id:ho&\&ho.by?'hoBy':'hoSkor',text:(ho&\&ho.by?'Serah terima oleh '+ho.by+(ho.ha?' jam '+ho.ha.replace(':','.'):'')+' · ':'')+sc}));  
    }  
    if(ho&\&ho.sd)box.appendChild(h('p',{cls:'small',id:'hoBeres',text:'Shift beres jam '+ho.sd.replace(':','.')+' oleh '+nameOf(ho.sb)+(ho.sx?'. Saat itu '+ho.sx+' hal masih terbuka.':'.')}));  
    hoMust(box,D,sh,ho,rerender);  
    if(sm.st.active\|\|ho){box.appendChild(h('p',{cls:'hc-h',text:'Ringkasan per topik'}));hoTiles(box,hoTopics(D,sh,p,sm,ho),rerender);}  
  }

  /\* \================= PAKET H: jadwal maintenance, kotak tugas hari ini, absensi \=================  
     Item m\_ punya jadwal berulang: ev (tiap berapa), un (d hari, m bulan), an (jatuh tempo pertama), wd (hari tertentu untuk bulanan),  
     wn (batas kerja, hari), bg (mulai dihitung). Tiap jatuh tempo punya status: selesai (ada catatan n\_ dengan o \= tanggal jatuh tempo),  
     tertunda (belum dikerjakan, masih dalam batas), terlewat (batas lewat). Yang terlewat tetap bisa diselesaikan belakangan. \*/  
  var mtOpen=false,mtMsg='',absOpen=false,absMonth='',absWho='',absEdit='',absMsg='';  
  function wdayOf(D){var a=D.split('-');return new Date(Date.UTC(+a\[0\],+a\[1\]-1,+a\[2\])).getUTCDay();}  
  function mgSch(it){  
    if(it.ev\>0&\&it.un&\&validDate(it.an))return {ev:it.ev,un:it.un,an:it.an,wd:(typeof it.wd==='number'?it.wd:-1),wn:it.wn\|\|0,bg:validDate(it.bg)?it.bg:it.an,once:false};  
    if(it.pd\>0&\&validDate(it.nx))return {ev:it.pd,un:'m',an:it.nx,wd:-1,wn:0,bg:it.nx,once:false};  
    if(validDate(it.nx))return {ev:0,un:'',an:it.nx,wd:-1,wn:0,bg:'',once:true};  
    return null;  
  }  
  function mgIv(s){return s.once?30:(s.un==='m'?s.ev\*30:s.ev);}  
  function mgOccDue(s,k){  
    var b=s.un==='m'?addMonths(s.an,k\*s.ev):addDays(s.an,k\*s.ev);  
    if(s.un==='m'&\&s.wd\>=0)b=addDays(b,(s.wd-wdayOf(b)+7)%7);  
    return b;  
  }  
  function mgOccList(s,from,to){  
    var out=\[\],k=0,g=0;  
    if(s.once){if(s.an\<=to)out.push(s.an);return out;}  
    if(s.un==='d'){var dd=diffDays(s.an,from);if(dd\>0)k=Math.max(0,Math.floor(dd/s.ev)-1);}  
    else{var aa=s.an.split('-'),ff=from.split('-'),mm=(+ff\[0\]-+aa\[0\])\*12+(+ff\[1\]-+aa\[1\]);if(mm\>0)k=Math.max(0,Math.floor(mm/s.ev)-1);}  
    while(g++\<1200){var d=mgOccDue(s,k++);if(d\>to)break;if(d\>=from&\&d\>=s.bg)out.push(d);}  
    return out;  
  }  
  function mgLogsOf(id){  
    var out=\[\];Object.keys(S.kn).forEach(function(k){if(k.indexOf('n\_')\!==0)return;var e=S.kn\[k\];if(e&&\!e.x&\&e.i===id)out.push({id:k,e:e});});  
    return out;  
  }  
  function mgState(x,T){  
    var it=x.e,s=mgSch(it),r={sch:s,occ:\[\],cur:null,nxt:null,over:0,L:7,last:''};  
    if(\!s)return r;  
    var iv=mgIv(s);r.L=s.wn\>0?s.wn:(iv\<=7?Math.max(1,iv):7);  
    var logs=mgLogsOf(x.id),byO={},free=\[\];  
    logs.forEach(function(l){if(validDate(l.e.o)&&\!byO\[l.e.o\])byO\[l.e.o\]=l;else if(\!validDate(l.e.o))free.push(l);if(l.e.d\>r.last)r.last=l.e.d;});  
    var occ=mgOccList(s,addDays(T,-150),addDays(T,400));  
    free.sort(function(a,b){return a.e.d\<b.e.d?-1:1;});  
    free.forEach(function(l){var pick='';occ.forEach(function(d){if(d\<=l.e.d&&\!byO\[d\])pick=d;});if(pick)byO\[pick\]=l;});  
    occ.forEach(function(d){  
      var lg=byO\[d\],o={due:d,log:lg?lg.e:null,lid:lg?lg.id:'',st:'',age:0,late:0};  
      if(lg){o.st='done';o.late=Math.max(0,diffDays(d,lg.e.d));}  
      else if(d\>T)o.st='next';  
      else{o.age=diffDays(d,T);o.st=o.age\<r.L?'pend':'miss';}  
      r.occ.push(o);  
    });  
    var un=r.occ.filter(function(o){return o.st==='pend'\|\|o.st==='miss';});  
    if(un.length){r.cur=un\[un.length-1\];r.over=un.filter(function(o){return o.st==='miss'&\&o\!==r.cur;}).length;}  
    r.nxt=r.occ.filter(function(o){return o.st==='next';})\[0\]\|\|null;  
    return r;  
  }  
  function mgItems(){  
    var T=today(),out=\[\];Object.keys(S.kn).forEach(function(k){if(k.indexOf('m\_')\!==0)return;var e=S.kn\[k\];if(e&&\!e.x)out.push({id:k,e:e});});  
    out.forEach(function(x){var s=mgState(x,T),c=s.cur\|\|s.nxt;x.key=c?c.due:'9999-99-99';});  
    out.sort(function(a,b){return a.key\<b.key?-1:a.key\>b.key?1:(a.e.n\<b.e.n?-1:1);});  
    return out;  
  }  
  function mgDue(x,T){  
    var s=mgState(x,T),c=s.cur\|\|s.nxt;  
    if(\!c)return {d:null,st:'none',s:s,c:null};  
    var d=diffDays(T,c.due);  
    return {d:d,st:d\<0?'over':d\<=30?'soon':'ok',s:s,c:c};  
  }  
  function mgDueText(x,T){  
    var q=mgDue(x,T),s=q.s,c=q.c;  
    if(\!s.sch)return 'Belum ada jadwal';  
    if(\!c)return s.once?'Sudah selesai':'Tidak ada jadwal berikutnya';  
    if(c.st==='miss')return 'Terlewat: jadwal '+fmtShort(c.due)+' ('+c.age+' hari lalu)'+(s.over?' · '+s.over+' jadwal sebelumnya juga terlewat':'');  
    if(c.st==='pend')return c.age===0?'Jatuh tempo hari ini':'Tertunda sejak '+fmtShort(c.due)+' (batas '+fmtShort(addDays(c.due,s.L))+')';  
    var d=q.d;  
    return d===1?'Jatuh tempo besok ('+fmtShort(c.due)+')':'Jatuh tempo '+fmtShort(c.due)+' ('+d+' hari lagi)';  
  }  
  function mgDueList(T,maxDays){  
    return mgItems().filter(function(x){var q=mgDue(x,T);return q.st==='over'\|\|(q.d\!=null&\&q.d\<=maxDays);});  
  }  
  function mgFreqText(it){  
    if(it.ev\>0){  
      if(it.un==='m')return 'Tiap '+it.ev+' bulan'+(typeof it.wd==='number'?' (hari '+HARI\[it.wd\].toLowerCase()+')':'');  
      if(it.ev%7===0)return 'Tiap '+(it.ev/7)+' minggu';  
      return 'Tiap '+it.ev+' hari';  
    }  
    return it.pd?MGPDL\[it.pd\]:'Sekali saja';  
  }  
  function mgFreqChip(it){return h('span',{cls:'chip',text:mgFreqText(it)});}  
  /\* selesai dari kotak tugas hari ini \*/  
  function mgComplete(id,due){  
    var T=today();  
    return setKn('n\_'+T+'\_'+idn(),{i:id,d:T,o:due\|\|'',c:0,v:'',nt:'',b:me?me.id:'',a:clockT(),x:0});  
  }  
  function mgTodayList(T){  
    var out=\[\];  
    mgItems().forEach(function(x){  
      var s=mgState(x,T);if(\!s.sch)return;  
      var lead=mgIv(s.sch)\<=3?1:3,e=null;  
      if(s.cur)e={x:x,s:s,o:s.cur,k:s.cur.st};  
      else{  
        var dn=s.occ.filter(function(o){return o.st==='done'&\&o.log&\&o.log.d===T;});  
        if(dn.length)e={x:x,s:s,o:dn\[dn.length-1\],k:'done'};  
        else if(s.nxt&\&diffDays(T,s.nxt.due)\<=lead)e={x:x,s:s,o:s.nxt,k:'soon'};  
      }  
      if(e)out.push(e);  
    });  
    var rk={miss:0,pend:1,soon:2,done:3};  
    out.sort(function(a,b){return (rk\[a.k\]-rk\[b.k\])\|\|(a.o.due\<b.o.due?-1:1)\|\|(a.x.e.n\<b.x.e.n?-1:1);});  
    return out;  
  }  
  var MTLAB={miss:'Terlewat',pend:'Tertunda',soon:'Segera',done:'Selesai'};  
  function mgRowText(e,T){  
    var k=e.k,o=e.o;  
    if(k==='miss')return 'Jadwal '+fmtShort(o.due)+' · terlewat '+o.age+' hari'+(e.s.over?' · '+e.s.over+' jadwal lain juga terlewat':'');  
    if(k==='pend')return o.age===0?'Jatuh tempo hari ini':'Jadwal '+fmtShort(o.due)+' · batas '+fmtShort(addDays(o.due,e.s.L));  
    if(k==='soon'){var d=diffDays(T,o.due);return d===1?'Besok ('+fmtShort(o.due)+')':'H-'+d+' ('+fmtShort(o.due)+')';}  
    return 'Dicatat '+(o.log&\&o.log.a?'jam '+o.log.a.replace(':','.'):'hari ini')+(o.log&\&o.log.b?' oleh '+nameOf(o.log.b):'');  
  }  
  /\* kotak di atas Pilih area: Maintenance hari ini dan Prepare \*/  
  function renderMtBox(box,D){  
    var list=mgTodayList(D),todo=list.filter(function(e){return e.k==='miss'\|\|e.k==='pend';}),nd=list.filter(function(e){return e.k==='done';}).length,nm=list.filter(function(e){return e.k==='miss';}).length;  
    var st=skAuto(),sk=skOf(D,st);  
    var row=h('div',{cls:'mtrow',id:'mtRow'});  
    var b1=h('button',{type:'button',cls:'mtile'+(nm?' bad':todo.length?' gold':''),id:'mtTile','aria-expanded':mtOpen?'true':'false'});  
    b1.appendChild(h('small',{text:'Maintenance hari ini'}));  
    b1.appendChild(h('b',{text:todo.length?String(todo.length)+' perlu dikerjakan':(list.length?'Semua beres':'Tidak ada')}));  
    b1.appendChild(h('span',{text:(nm?nm+' terlewat · ':'')+(nd?nd+' selesai':list.length&&\!todo.length?'':(todo.length?'ketuk untuk membuka':'tidak ada jadwal'))}));  
    b1.addEventListener('click',function(){mtOpen=\!mtOpen;mtMsg='';renderKerja();});  
    var b2=h('button',{type:'button',cls:'mtile'+(sk?'':' gold'),id:'ppTile'});  
    b2.appendChild(h('small',{text:'Prepare'}));  
    b2.appendChild(h('b',{text:sk?'Stok sudah diisi':'Stok belum diisi'}));  
    b2.appendChild(h('span',{text:skLabel(st)+(sk&\&sk.a?' · jam '+sk.a.replace(':','.'):' · ketuk untuk mengisi')}));  
    b2.addEventListener('click',function(){skSt=st;skTouched=false;psSub='sisa';goTab('stok');});  
    row.appendChild(b1);row.appendChild(b2);box.appendChild(row);  
    if(\!mtOpen)return;  
    var pn=h('div',{cls:'card mtpanel',id:'mtPanel'});  
    pn.appendChild(h('h3',{text:'Maintenance dan langganan'}));  
    if(mtMsg)pn.appendChild(h('p',{cls:'small',id:'mtMsg',text:mtMsg}));  
    if(\!list.length)pn.appendChild(h('p',{cls:'small muted',id:'mtEmpty',text:'Tidak ada jadwal yang jatuh tempo atau mendekati hari ini.'}));  
    list.forEach(function(e){  
      var it=e.x.e,r=h('div',{cls:'mtitem k-'+e.k,'data-mt':e.x.id});  
      r.appendChild(h('div',{cls:'who'},h('b',{text:it.n}),h('span',{cls:'st mt-'+e.k,text:MTLAB\[e.k\]}),it.k==='lg'?h('span',{cls:'chip',text:'Langganan'}):null));  
      r.appendChild(h('p',{cls:'small',text:mgRowText(e,D)}));  
      if(it.nt&\&e.k\!=='done')r.appendChild(h('p',{cls:'small muted',text:it.nt}));  
      if(e.k==='done'){  
        var ub=h('button',{type:'button',cls:'btn quiet','data-mt-undo':e.o.lid,text:'Batalkan selesai'});  
        ub.addEventListener('click',function(){setKn(e.o.lid,{x:1});mtMsg='Dibatalkan: '+it.n+'.';renderKerja();});  
        r.appendChild(ub);  
      }else{  
        var ob=h('button',{type:'button',cls:'btn','data-mt-done':e.x.id,text:'Selesai'});  
        ob.addEventListener('click',function(){if(mgComplete(e.x.id,e.o.due))mtMsg='Selesai: '+it.n+'. Terima kasih.';else mtMsg='Gagal menyimpan. Coba lagi.';renderKerja();});  
        r.appendChild(ob);  
      }  
      pn.appendChild(r);  
    });  
    box.appendChild(pn);  
  }  
  /\* baris stok prepare di Closing Bar (pagi dan malam) \*/  
  function skTaskCard(box,D,def){  
    var st=def.tp,e=skOf(D,st),c=h('div',{cls:'card sktask'+(e?' ok':''),id:'skTask'});  
    c.appendChild(h('div',{cls:'who'},h('b',{text:'Isi stok prepare · '+skLabel(st).toLowerCase()}),h('span',{cls:'st '+(e?'setuju':'ajukan'),text:e?'sudah diisi':'belum diisi'})));  
    c.appendChild(h('p',{cls:'small muted',text:e?('Diisi oleh '+nameOf(e.b)+(e.a?' jam '+e.a.replace(':','.'):'')+'.'):'Catat sisa batch bahan prepare di kulkas prepare sebelum shift ditutup.'}));  
    var b=h('button',{type:'button',cls:e?'btn quiet':'btn',id:'bSkTask',text:e?'Lihat atau ubah stok prepare':'Isi stok prepare'});  
    b.addEventListener('click',function(){skSt=st;skTouched=false;psSub='sisa';goTab('stok');});  
    c.appendChild(b);box.appendChild(c);  
  }  
  /\* seed: item maintenance dan tugas checklist baru (id tetap, aman dijalankan berulang) \*/  
  var H\_MT=\[  
    \['m\_sd-acbar','mt','Cuci AC bar dan AC kantor',45,'d','2026-12-20',-1,0,'2026-12-20','Tiap 45 hari (1,5 bulan)'\],  
    \['m\_sd-minyak','mt','Jual minyak',2,'m','2026-12-06',-1,0,'2026-12-06',''\],  
    \['m\_sd-gasket','mt','Ganti karet gasket mesin espresso',4,'m','2027-01-02',-1,0,'2027-01-02','Terakhir diganti 2 September'\],  
    \['m\_sd-obat','mt','Obat mesin espresso',3,'d','2026-12-05',-1,0,'2026-12-06','Mulai 5 Desember'\],  
    \['m\_sd-alat','mt','Cek dan bersihkan alat',1,'m','2026-12-06',-1,0,'2026-12-06','Kipas kotak dan penyedot debu'\],  
    \['m\_sd-grinder','mt','Bongkar dan bersihkan grinder',1,'m','2026-12-13',0,0,'2026-12-13','Hari Minggu, sebulan sekali'\],  
    \['m\_sd-simpan','mt','Menata dan membersihkan rak bar',7,'d','2026-12-09',-1,0,'2026-12-09','Setiap Rabu, tata dan bersihkan: laci bar, utilitas, rak 1 dan 2, rak stok non bahan baku di bawah kasir (cup, tutup cup, plastik take away, straw, dll)'\],  
    \['m\_sd-esfrezer','mt','Bersihkan bunga es freezer',2,'m','2026-12-10',-1,5,'2026-12-10','Kerjakan tanggal 10 sampai 14, saat stok belum restok dan kulkas belum penuh (restok baru tanggal 15 sampai akhir bulan)'\],  
    \['m\_sd-claude','lg','Langganan Claude',1,'m','2026-12-28',-1,0,'2026-12-28','Setiap tanggal 28'\],  
    \['m\_sd-chasen','mt','Ganti chasen',2,'m','2026-12-10',-1,0,'2026-12-10',''\],  
    \['m\_sd-tupper','mt','Rendam tupperware Sandikala',7,'d','2026-12-05',-1,0,'2026-12-06','Dikerjakan saat closing: rendam dengan obat dan air hangat'\]  
  \];  
  var H\_TASKS=\[  
    \['h9-gl-sw',{tp:'sw',ar:'dpr',g:'Galon',x:'Pindahkan semua galon kosong ke area belakang kamar mandi',h:''}\],  
    \['h9-gl-cl',{tp:'cl',ar:'dpr',g:'Galon',x:'Pindahkan semua galon kosong ke area belakang kamar mandi',h:''}\],  
    \['h9-km-op',{tp:'op',ar:'km',g:'Semprot otomatis',x:'Nyalakan semprot otomatis Teh Keraton (spray kamar mandi)',h:''}\],  
    \['h9-km-cl',{tp:'cl',ar:'km',g:'Semprot otomatis',x:'Matikan semprot otomatis Teh Keraton',h:''}\]  
  \];  
  function seedH(){  
    var ch=false,u9=(S.wipeU\|\|0)+9,names={};  
    Object.keys(S.kn).forEach(function(k){if(k.indexOf('m\_')===0&\&S.kn\[k\]&&\!S.kn\[k\].x)names\[String(S.kn\[k\].n\|\|'').toLowerCase()\]=1;});  
    H\_MT.forEach(function(m){  
      if(S.kn\[m\[0\]\]\|\|names\[m\[2\].toLowerCase()\])return;  
      var c=cleanKn({k:m\[1\],n:m\[2\],pd:0,ev:m\[3\],un:m\[4\],an:m\[5\],wd:m\[6\],wn:m\[7\],bg:m\[8\],c:0,nx:'',v:'',nt:m\[9\],x:0,u:u9},m\[0\]);  
      if(c){S.kn\[m\[0\]\]=c;ch=true;}  
    });  
    /\* jadwal bulanan yang lama (pd \+ nx) dipindah ke jadwal baru supaya punya status \*/  
    Object.keys(S.kn).forEach(function(k){  
      if(k.indexOf('m\_')\!==0)return;var e=S.kn\[k\];if(\!e\|\|e.x\|\|e.ev\>0\|\|\!(e.pd\>0)\|\|\!validDate(e.nx))return;  
      var c=cp(e);c.ev=e.pd;c.un='m';c.an=e.nx;c.bg=e.nx;c.pd=0;c.nx='';c.u=now();var cc=cleanKn(c,k);if(cc){S.kn\[k\]=cc;ch=true;}  
    });  
    var base=Object.keys(S.tasks).reduce(function(m,k){return Math.max(m,S.tasks\[k\].o);},0),n=0;  
    H\_TASKS.forEach(function(t){if(S.tasks\[t\[0\]\])return;S.tasks\[t\[0\]\]={id:t\[0\],tp:t\[1\].tp,ar:t\[1\].ar,g:t\[1\].g,x:t\[1\].x,h:t\[1\].h,o:base+(++n)\*10,from:'',to:'',u:now()};ch=true;});  
    /\* pastry: dua jenis baru di Buttersome, juga kalau daftar jenis sudah pernah disimpan di Atur \*/  
    if(S.cfg&\&Array.isArray(S.cfg.sup)){  
      var c2=cp(S.cfg),chg=false;  
      c2.sup=c2.sup.map(function(u){  
        if(u.id\!=='bs')return u;var jn=(u.jn\|\|\[\]).slice();  
        H\_JN.forEach(function(nm){if(jn.length\<12&&\!jn.some(function(q){return jslug(q)===jslug(nm);})){jn.push(nm);chg=true;}});  
        var r=cp(u);r.jn=jn;return r;  
      });  
      if(chg){c2.u=now();S.cfg=cleanCfg(c2);ch=true;}  
    }  
    return ch;  
  }  
  /\* \================= ABSENSI: tabel bulanan, total jam kerja \=================  
     Satu baris per orang per hari (semua shift hari itu digabung). Total \= jam pulang dikurangi jam masuk, menyeberang tengah malam dihitung.  
     Detik tidak tercatat (app menyimpan jam:menit), jadi total dalam jam dan menit. \*/  
  function hmDur(a,b){if(\!a\|\|\!b)return null;var d=minOf(b)-minOf(a);if(d\<0)d+=1440;return d;}  
  function durTxt(m){if(m==null)return '-';var j=Math.floor(m/60),n=m%60;return j+' Jam '+n+' Menit';}  
  function durShort(m){var j=Math.floor(m/60),n=m%60;return j+' j '+n+' m';}  
  function absDay(D,uid){  
    var d=dayOf(D);if(\!d)return null;  
    var recs=\[\];\['pg','sr'\].forEach(function(sh){var a=d.att\[attKey(uid,sh)\];if(a&\&attOk(a)&\&a.a)recs.push(a);});  
    if(\!recs.length)return null;  
    var tot=0,open=false,lp=false,sf=false,late=false,nts=\[\],pul='';  
    recs.forEach(function(a){  
      var m=hmDur(a.a,a.b);if(m==null){open=true;}else{tot+=m;pul=a.b;}  
      if(a.lp)lp=true;if(a.sf)sf=true;if(attLate(a))late=true;if(a.nt)nts.push(a.nt);  
    });  
    var T=today(),st=\[\];  
    if(open&\&D===T)st.push('Masih bekerja');else if(open)st.push('Lupa absen pulang');  
    if(lp)st.push('Pulang otomatis');if(sf)st.push('Lanjut sore');if(late)st.push('Telat masuk');  
    if(\!st.length)st.push('Lengkap');  
    return {D:D,uid:uid,a:recs\[0\].a,b:open?'':pul,tot:open?(tot\|\|null):tot,open:open,st:st.join(', '),nt:nts.join('; '),recs:recs};  
  }  
  function absRows(ym,who){  
    var rows=\[\],f=ym+'-01',t=addDays(addMonths(f,1),-1),T=today();if(t\>T)t=T;  
    var ids=staffList(true).filter(function(u){return \!u.ad;}).map(function(u){return u.id;});  
    for(var D=t;D\>=f;D=addDays(D,-1)){  
      ids.forEach(function(uid){if(who&\&uid\!==who)return;var r=absDay(D,uid);if(r)rows.push(r);});  
      if(D===f)break;  
    }  
    rows.sort(function(a,b){return a.D\<b.D?1:a.D\>b.D?-1:(a.a\<b.a?1:-1);});  
    return rows;  
  }  
  function absNowMin(a){var n=minOf(clockT())-minOf(a);if(n\<0)n+=1440;return n;}  
  function renderAbsensi(box){  
    var hd=\!\!(me&&(isHead(me)\|\|me.ad)),T=today();  
    var back=h('button',{type:'button',cls:'btn quiet back',id:'bAbsBack',text:'← Kembali ke Lainnya'});  
    back.addEventListener('click',function(){absOpen=false;absEdit='';renderLain();window.scrollTo(0,0);});box.appendChild(back);  
    if(\!absMonth\|\|\!/^\\d{4}-\\d{2}\$/.test(absMonth))absMonth=T.slice(0,7);  
    var who=hd?absWho:me.id;  
    box.appendChild(h('h3',{cls:'amenu-h',text:'Absensi'}));  
    /\* hari ini \*/  
    var tc=h('div',{cls:'card',id:'absToday'});tc.appendChild(h('h3',{text:'Hari ini · '+fmt(T)}));  
    var ids=staffList(true).filter(function(u){return \!u.ad&&(hd\|\|u.id===me.id);}),any=false;  
    ids.forEach(function(u){  
      var r=absDay(T,u.id);if(\!r)return;any=true;  
      var txt=r.open?('masuk '+r.a.replace(':','.')+' · sudah bekerja '+durShort(absNowMin(r.a))):('masuk '+r.a.replace(':','.')+' · pulang '+(r.b\|\|'-').replace(':','.')+' · total '+durShort(r.tot\|\|0));  
      tc.appendChild(h('p',{cls:'small abs-today','data-abs-today':u.id},h('b',{text:u.n}),' '+txt));  
    });  
    if(\!any)tc.appendChild(h('p',{cls:'small muted',id:'absNone',text:'Belum ada yang absen masuk hari ini.'}));  
    box.appendChild(tc);  
    /\* bulan \*/  
    var nav=h('div',{cls:'abs-nav',id:'absNav'});  
    var pv=h('button',{type:'button',cls:'btn quiet',id:'absPrev',text:'‹ Bulan lalu'}),nx=h('button',{type:'button',cls:'btn quiet',id:'absNext',text:'Bulan depan ›'});  
    pv.addEventListener('click',function(){absMonth=addMonths(absMonth+'-01',-1).slice(0,7);absEdit='';renderLain();});  
    nx.addEventListener('click',function(){absMonth=addMonths(absMonth+'-01',1).slice(0,7);absEdit='';renderLain();});  
    if(absMonth\>=T.slice(0,7))nx.disabled=true;  
    var bn=\['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'\]\[+absMonth.slice(5,7)-1\];  
    nav.appendChild(pv);nav.appendChild(h('b',{id:'absMonthLab',text:bn+' '+absMonth.slice(0,4)}));nav.appendChild(nx);box.appendChild(nav);  
    if(hd){  
      var chips=h('div',{cls:'chips',id:'absWho'});  
      \[\['','Semua'\]\].concat(staffList(true).filter(function(u){return \!u.ad;}).map(function(u){return \[u.id,u.n\];})).forEach(function(o){  
        var b=h('button',{type:'button','data-who':o\[0\],'aria-pressed':absWho===o\[0\]?'true':'false',text:o\[1\]});  
        b.addEventListener('click',function(){absWho=o\[0\];absEdit='';renderLain();});chips.appendChild(b);  
      });box.appendChild(chips);  
    }  
    var rows=absRows(absMonth,who);  
    var oldest=addDays(T,-75);  
    if(absMonth+'-01'\<oldest)box.appendChild(h('p',{cls:'small muted',id:'absOld',text:'Data rinci absensi tersimpan sekitar 75 hari. Hari yang lebih lama bisa tidak lengkap di bulan ini.'}));  
    /\* total per orang \*/  
    var per={};rows.forEach(function(r){var p=per\[r.uid\]\|\|(per\[r.uid\]={n:0,k:0,m:0,open:0});p.n++;if(r.tot\!=null&&\!r.open){p.k++;p.m+=r.tot;}else if(r.tot\!=null){p.m+=r.tot;}if(r.open&\&r.D\!==T)p.open++;});  
    var sc=h('div',{cls:'card',id:'absSum'});sc.appendChild(h('h3',{text:'Total bulan ini'}));  
    var ks=Object.keys(per);  
    if(\!ks.length)sc.appendChild(h('p',{cls:'small muted',id:'absEmpty',text:'Belum ada absensi di bulan ini.'}));  
    else{  
      var st0=h('table',{cls:'rp-t',id:'absSumTable'}),hr0=h('tr');\['Nama','Hari','Total jam kerja','Rata-rata/hari'\].forEach(function(c){hr0.appendChild(h('th',{scope:'col',text:c}));});  
      st0.appendChild(h('thead',null,hr0));var tb0=h('tbody');  
      ks.sort(function(a,b){return per\[b\].m-per\[a\].m;}).forEach(function(uid){  
        var p=per\[uid\],tr=h('tr',{'data-sum':uid});  
        \[nameOf(uid)\|\|uid,String(p.n),durTxt(p.m),durTxt(p.k?Math.round(p.m/p.k):0)\].forEach(function(v){tr.appendChild(h('td',{text:v}));});  
        tb0.appendChild(tr);  
      });  
      st0.appendChild(tb0);sc.appendChild(h('div',{cls:'rp-wrap'},st0));  
      var fo=0;ks.forEach(function(u){fo+=per\[u\].open;});  
      if(fo)sc.appendChild(h('p',{cls:'small',id:'absOpenNote',text:fo+' hari belum ada jam pulang, jadi belum ikut dihitung. Head bisa mengisinya di tabel.'}));  
    }  
    box.appendChild(sc);  
    /\* tabel harian, terbaru di atas \*/  
    var tc2=h('div',{cls:'card',id:'absTableCard'});tc2.appendChild(h('h3',{text:'Rincian harian'}));  
    tc2.appendChild(h('p',{cls:'small muted',id:'absHint',text:'Geser tabel ke kanan untuk melihat Total Jam Kerja, Status, dan Catatan.'}));  
    if(\!rows.length)tc2.appendChild(h('p',{cls:'small muted',text:'Belum ada baris.'}));  
    else{  
      var tb=h('table',{cls:'rp-t abs-t',id:'absTable'}),hr=h('tr');  
      \['Tanggal','Nama','Jam Masuk','Jam Pulang','Total Jam Kerja','Status','Catatan'\].forEach(function(c){hr.appendChild(h('th',{scope:'col',text:c}));});  
      tb.appendChild(h('thead',null,hr));var tbd=h('tbody');  
      rows.forEach(function(r){  
        var key=r.D+'\|'+r.uid,tr=h('tr',{'data-abs':key});  
        tr.appendChild(h('td',{text:r.D}));tr.appendChild(h('td',{text:nameOf(r.uid)\|\|r.uid}));  
        tr.appendChild(h('td',{text:r.a}));tr.appendChild(h('td',{text:r.b\|\|'-'}));  
        tr.appendChild(h('td',{text:r.open&\&r.tot==null?'-':durTxt(r.tot)}));  
        tr.appendChild(h('td',{cls:r.open&\&r.D\!==T?'abs-warn':'',text:r.st}));  
        var ct=h('td',{});ct.appendChild(document.createTextNode(r.nt\|\|''));  
        if(hd){  
          var eb=h('button',{type:'button',cls:'btn quiet abs-eb','data-abs-edit':key,text:absEdit===key?'Tutup':(r.open&\&r.D\!==T?'Isi pulang':'Catatan')});  
          eb.addEventListener('click',function(){absEdit=absEdit===key?'':key;absMsg='';renderLain();});ct.appendChild(eb);  
        }  
        tr.appendChild(ct);tbd.appendChild(tr);  
        if(hd&\&absEdit===key){  
          var er=h('tr',{cls:'abs-editrow'}),ec=h('td',{colspan:'7'});  
          var last=r.recs\[r.recs.length-1\];  
          if(r.open&\&r.D\!==T){  
            var open=r.recs.filter(function(a){return \!a.b;})\[0\];  
            var ti=h('input',{type:'time',id:'absTime',value:'',step:'60'});  
            ec.appendChild(h('label',{cls:'f'},'Jam pulang '+nameOf(r.uid)+' ('+r.D+')',ti));  
            var sv=h('button',{type:'button',cls:'btn',id:'bAbsPulang',text:'Simpan jam pulang'});  
            sv.addEventListener('click',function(){  
              var v=ti.value;if(\!hm(v)){absMsg='Isi jam pulang dulu (format jam:menit).';renderLain();return;}  
              setAtt(r.D,r.uid,open.sh,{b:v,nt:(open.nt?open.nt+'; ':'')+'Jam pulang diisi head'});absEdit='';absMsg='Jam pulang disimpan.';renderLain();  
            });  
            ec.appendChild(sv);  
          }else{  
            var ni=h('input',{type:'text',id:'absNote',maxlength:'80',value:last.nt\|\|'',placeholder:'mis. lembur 1 jam',autocomplete:'off'});  
            ec.appendChild(h('label',{cls:'f'},'Catatan untuk '+nameOf(r.uid)+' ('+r.D+')',ni));  
            var sv2=h('button',{type:'button',cls:'btn',id:'bAbsNote',text:'Simpan catatan'});  
            sv2.addEventListener('click',function(){setAtt(r.D,r.uid,last.sh,{nt:ni.value.trim().slice(0,80)});absEdit='';absMsg='Catatan disimpan.';renderLain();});  
            ec.appendChild(sv2);  
          }  
          er.appendChild(ec);tbd.appendChild(er);  
        }  
      });  
      tb.appendChild(tbd);tc2.appendChild(h('div',{cls:'rp-wrap',id:'absWrap'},tb));  
      if(absMsg){tc2.appendChild(h('p',{cls:'small',id:'absMsg',text:absMsg}));}  
      var cpb=h('button',{type:'button',cls:'btn quiet',id:'bAbsCopy',text:'Salin tabel'}),cbox=h('textarea',{id:'absCopyBox',readonly:true,rows:'6',hidden:true}),cm=h('p',{cls:'small muted',id:'absCopyMsg'});  
      cpb.addEventListener('click',function(){  
        var lines=\[\['Tanggal','Nama','Jam Masuk','Jam Pulang','Total Jam Kerja','Status','Catatan'\].join('\\t')\];  
        rows.forEach(function(r){lines.push(\[r.D,nameOf(r.uid)\|\|r.uid,r.a,r.b\|\|'',r.open&\&r.tot==null?'':durTxt(r.tot),r.st,r.nt\].join('\\t'));});  
        var txt=lines.join('\\n');  
        if(rpCopy(txt))cm.textContent='Tersalin. Tempel di Google Sheets atau Excel.';else{cbox.hidden=false;cbox.value=txt;cbox.select();cm.textContent='Tekan lama di kotak, lalu Salin.';}  
      });  
      tc2.appendChild(cpb);tc2.appendChild(cm);tc2.appendChild(cbox);  
    }  
    absMsg='';  
    box.appendChild(tc2);  
    box.appendChild(h('p',{cls:'small muted',id:'absFoot',text:'Angka ini untuk melihat jam kerja, bukan untuk menghukum. Jam tercatat dari tombol Absen masuk dan Absen keluar di app ini (jam dan menit, tanpa detik). Absen tidak membuktikan orangnya benar-benar ada di kedai.'}));  
  }  
  backHooks.push(function(){if(curTab==='lain'&\&absOpen){absOpen=false;absEdit='';renderLain();return true;}return false;});  
  /\* \---------- form dan simpan item maintenance (jadwal baru) \---------- \*/  
  function mgCapture(){  
    var g=function(id){var e=\$('\#'+id);return e?e.value:null;};  
    var a=g('mgN');if(a\!==null)mgDraft.n=a;  
    a=g('mgC');if(a\!==null)mgDraft.c=a;  
    a=g('mgNx');if(a\!==null)mgDraft.nx=a;  
    a=g('mgV');if(a\!==null)mgDraft.v=a;  
    a=g('mgNt');if(a\!==null)mgDraft.nt=a;  
    a=g('mgD');if(a\!==null)mgDraft.d=a;  
    a=g('mgEv');if(a\!==null)mgDraft.ev=a;  
    a=g('mgWn');if(a\!==null)mgDraft.wn=a;  
  }  
  function mgDraftOf(it){  
    var ru='once',ev=1;  
    if(it.ev\>0){if(it.un==='m'){ru='m';ev=it.ev;}else if(it.ev%7===0){ru='w';ev=it.ev/7;}else{ru='d';ev=it.ev;}}  
    else if(it.pd\>0){ru='m';ev=it.pd;}  
    return {k:it.k,n:it.n,ru:ru,ev:ev,nx:it.ev\>0?it.an:it.nx,wd:typeof it.wd==='number'?it.wd:-1,wn:it.wn\|\|'',c:it.c\|\|'',v:it.v,nt:it.nt};  
  }  
  function mgSchedFields(card,f){  
    var ru=f.ru\|\|'once';if(\!f.ru)f.ru=ru;  
    card.appendChild(h('div',{cls:'mg-f'},h('span',{text:'Pengulangan'}),mgChips('mgRu',\[\['once','Sekali saja'\],\['d','Hari'\],\['w','Minggu'\],\['m','Bulan'\]\],ru,function(v){mgDraft.ru=v;if(v\!=='m')mgDraft.wd=-1;})));  
    if(ru\!=='once'){  
      card.appendChild(mgField('Tiap berapa '+(ru==='d'?'hari':ru==='w'?'minggu':'bulan'),h('input',{type:'text',inputmode:'numeric',id:'mgEv',value:f.ev==null?'1':String(f.ev),maxlength:'3',autocomplete:'off'})));  
      if(ru==='m')card.appendChild(h('div',{cls:'mg-f'},h('span',{text:'Hari tertentu (boleh dikosongkan)'}),mgChips('mgWd',\[\[-1,'Bebas'\],\[0,'Min'\],\[1,'Sen'\],\[2,'Sel'\],\[3,'Rab'\],\[4,'Kam'\],\[5,'Jum'\],\[6,'Sab'\]\],typeof f.wd==='number'?f.wd:-1,function(v){mgDraft.wd=+v;})));  
      card.appendChild(mgField('Batas kerja dalam hari (kosong \= otomatis)',h('input',{type:'text',inputmode:'numeric',id:'mgWn',value:f.wn==null?'':String(f.wn),maxlength:'2',autocomplete:'off'})));  
    }  
    card.appendChild(mgField(ru==='once'?'Jatuh tempo':'Jatuh tempo pertama (jadwal berikutnya dihitung dari sini)',h('input',{type:'date',id:'mgNx',value:f.nx\|\|''})));  
  }  
  function mgSaveItem(){  
    mgCapture();  
    var f=mgDraft,n=(f.n\|\|'').trim(),ru=f.ru\|\|'once';  
    if(\!n){mgMsg='Isi nama item dulu.';return false;}  
    if(f.nx&&\!validDate(f.nx)){mgMsg='Tanggal tidak valid.';return false;}  
    var dup=mgItems().some(function(x){return x.id\!==mgEdit&\&x.e.n.toLowerCase()===n.toLowerCase();});  
    if(dup){mgMsg='Nama ini sudah ada di daftar.';return false;}  
    var ev=0,un='',an='',nx='',wd='',wn=0,bg='',old=mgEdit?S.kn\[mgEdit\]:null;  
    if(ru==='once'){nx=f.nx\|\|'';}  
    else{  
      if(\!f.nx){mgMsg='Isi tanggal jatuh tempo pertama.';return false;}  
      var q=parseInt(String(f.ev==null?'':f.ev).replace(/\\D/g,''),10);  
      if(\!(q\>=1)){mgMsg='Isi "tiap berapa" dengan angka 1 atau lebih.';return false;}  
      if(ru==='m'){if(q\>24){mgMsg='Pengulangan bulanan maksimal 24 bulan.';return false;}ev=q;un='m';}  
      else{var dd=ru==='w'?q\*7:q;if(dd\>365){mgMsg='Pengulangan maksimal 365 hari.';return false;}ev=dd;un='d';}  
      an=f.nx;  
      if(ru==='m'&\&typeof f.wd==='number'&\&f.wd\>=0&\&f.wd\<=6)wd=f.wd;  
      var w=parseInt(String(f.wn==null?'':f.wn).replace(/\\D/g,''),10);wn=(w\>=1&\&w\<=60)?w:0;  
      bg=(old&\&old.an===an&\&validDate(old.bg))?old.bg:(an\>today()?an:today());  
    }  
    var patch={k:f.k==='lg'?'lg':'mt',n:n,pd:0,ev:ev,un:un,an:an,wd:wd,wn:wn,bg:bg,c:mgNum(f.c),nx:nx,v:(f.v\|\|'').trim(),nt:(f.nt\|\|'').trim(),x:0};  
    var id=mgEdit\|\|('m\_'+idn());  
    if(\!setKn(id,patch)){mgMsg='Data tidak valid.';return false;}  
    return true;  
  }  
  function mgSaveRec(){  
    mgCapture();  
    var it=S.kn\[mgRec\],f=mgDraft;  
    if(\!it){mgMsg='Item tidak ditemukan.';return false;}  
    if(\!validDate(f.d)\|\|f.d\>today()){mgMsg='Tanggal tidak valid. Tidak boleh di masa depan.';return false;}  
    var s=mgState({id:mgRec,e:it},f.d),occ='';  
    if(s.cur)occ=s.cur.due;  
    else if(s.sch&\&s.nxt&\&diffDays(f.d,s.nxt.due)\<=(mgIv(s.sch)\<=3?1:3))occ=s.nxt.due;  
    var id='n\_'+f.d+'\_'+idn();  
    if(\!setKn(id,{i:mgRec,d:f.d,o:occ,c:mgNum(f.c),v:(f.v\|\|'').trim(),nt:(f.nt\|\|'').trim(),b:me.id,a:clockT(),x:0})){mgMsg='Data tidak valid.';return false;}  
    return true;  
  }  
  /\* \================= MAINTENANCE DAN LANGGANAN \=================  
     Item (service AC, Spotify, Claude, dll) disimpan di S.kn\['m\_\<id\>'\], catatan per tanggal di S.kn\['n\_\<tanggal\>\_\<id\>'\].  
     Diisi dan diubah head dan admin di Raport \> Maintenance dan langganan. Staf hanya melihat ringkasan jatuh tempo. \*/  
  var MGPDL={0:'Sekali saja',1:'Tiap bulan',3:'Tiap 3 bulan',6:'Tiap 6 bulan',12:'Tiap tahun'};  
  var mgForm='',mgDraft={},mgEdit='',mgRec='',mgMsg='',mgDelArm='',mgDelLog='';  
  function addMonths(D,n){  
    var a=D.split('-'),y=+a\[0\],m=+a\[1\]-1+n,dd=+a\[2\];  
    y+=Math.floor(m/12);m=((m%12)+12)%12;  
    var last=new Date(y,m+1,0).getDate();if(dd\>last)dd=last;  
    return y+'-'+pad(m+1)+'-'+pad(dd);  
  }  
  function mgOldItems(){  
    var out=\[\];Object.keys(S.kn).forEach(function(k){if(k.indexOf('m\_')\!==0)return;var e=S.kn\[k\];if(e&&\!e.x)out.push({id:k,e:e});});  
    out.sort(function(a,b){  
      var x=a.e.nx\|\|'9999-99-99',y=b.e.nx\|\|'9999-99-99';  
      return x\<y?-1:x\>y?1:(a.e.n\<b.e.n?-1:1);  
    });  
    return out;  
  }  
  function mgLogs(){  
    var out=\[\];Object.keys(S.kn).forEach(function(k){if(k.indexOf('n\_')\!==0)return;var e=S.kn\[k\];if(e&&\!e.x)out.push({id:k,e:e});});  
    out.sort(function(a,b){return a.e.d\<b.e.d?1:a.e.d\>b.e.d?-1:((b.e.a\|\|'')\<(a.e.a\|\|'')?-1:1);});  
    return out;  
  }  
  /\* d \= hari menuju jatuh tempo (negatif \= terlambat), st: over, soon (30 hari), ok, none \*/  
  function mgOldDue(it,T){  
    if(\!it.nx)return {d:null,st:'none'};  
    var d=diffDays(T,it.nx);  
    return {d:d,st:d\<0?'over':d\<=30?'soon':'ok'};  
  }  
  function mgOldDueText(it,T){  
    var q=mgDue(it,T);  
    if(q.st==='none')return it.pd?'Belum ada jadwal':'Sekali saja';  
    if(q.d\<0)return 'Terlambat '+(-q.d)+' hari ('+fmtShort(it.nx)+')';  
    if(q.d===0)return 'Jatuh tempo hari ini';  
    if(q.d===1)return 'Jatuh tempo besok ('+fmtShort(it.nx)+')';  
    return 'Jatuh tempo '+fmtShort(it.nx)+' ('+q.d+' hari lagi)';  
  }  
  function mgOldDueList(T,maxDays){  
    return mgItems().filter(function(x){var q=mgDue(x.e,T);return q.st==='over'\|\|(q.d\!=null&\&q.d\<=maxDays);});  
  }  
  function mgNames(){var m={};mgItems().forEach(function(x){m\[x.id\]=x.e;});Object.keys(S.kn).forEach(function(k){if(k.indexOf('m\_')===0&&\!m\[k\])m\[k\]=S.kn\[k\];});return m;}  
  function mgNum(v){var n=parseInt(String(v\|\|'').replace(/\\D/g,''),10);return isFinite(n)?n:0;}  
  function mgCanEdit(){return \!\!(me&&(isHead(me)\|\|me.ad));}  
  function mgNextDue(it,d){  
    if(\!it.pd)return '';  
    var nx=it.nx?addMonths(it.nx,it.pd):addMonths(d,it.pd),g=0;  
    while(nx\<=d&\&g++\<400)nx=addMonths(nx,it.pd);  
    return nx;  
  }  
  function mgOldSaveItem(){  
    mgCapture();  
    var f=mgDraft,n=(f.n\|\|'').trim();  
    if(\!n){mgMsg='Isi nama item dulu.';return false;}  
    if(f.nx&&\!validDate(f.nx)){mgMsg='Tanggal jatuh tempo tidak valid.';return false;}  
    var dup=mgItems().some(function(x){return x.id\!==mgEdit&\&x.e.n.toLowerCase()===n.toLowerCase();});  
    if(dup){mgMsg='Nama ini sudah ada di daftar.';return false;}  
    var patch={k:f.k==='lg'?'lg':'mt',n:n,pd:f.pd\|\|0,c:mgNum(f.c),nx:f.pd\|\|f.nx?(f.nx\|\|''):'',v:(f.v\|\|'').trim(),nt:(f.nt\|\|'').trim(),x:0};  
    var id=mgEdit\|\|('m\_'+idn());  
    if(\!setKn(id,patch)){mgMsg='Data tidak valid.';return false;}  
    return true;  
  }  
  function mgOldSaveRec(){  
    mgCapture();  
    var it=S.kn\[mgRec\],f=mgDraft;  
    if(\!it){mgMsg='Item tidak ditemukan.';return false;}  
    if(\!validDate(f.d)\|\|f.d\>today()){mgMsg='Tanggal tidak valid. Tidak boleh di masa depan.';return false;}  
    var c=mgNum(f.c);  
    var id='n\_'+f.d+'\_'+idn();  
    if(\!setKn(id,{i:mgRec,d:f.d,c:c,v:(f.v\|\|'').trim(),nt:(f.nt\|\|'').trim(),b:me.id,a:clockT(),x:0})){mgMsg='Data tidak valid.';return false;}  
    setKn(mgRec,{nx:mgNextDue(it,f.d)});  
    return true;  
  }  
  function mgOldCapture(){  
    var g=function(id){var e=\$('\#'+id);return e?e.value:null;};  
    var a=g('mgN');if(a\!==null)mgDraft.n=a;  
    a=g('mgC');if(a\!==null)mgDraft.c=a;  
    a=g('mgNx');if(a\!==null)mgDraft.nx=a;  
    a=g('mgV');if(a\!==null)mgDraft.v=a;  
    a=g('mgNt');if(a\!==null)mgDraft.nt=a;  
    a=g('mgD');if(a\!==null)mgDraft.d=a;  
  }  
  function mgField(label,el){return h('label',{cls:'mg-f'},h('span',{text:label}),el);}  
  function mgChips(id,opts,cur,on){  
    var w=h('div',{cls:'chips',id:id});  
    opts.forEach(function(o){  
      var b=h('button',{type:'button','data-v':String(o\[0\]),'aria-pressed':String(cur)===String(o\[0\])?'true':'false',text:o\[1\]});  
      b.addEventListener('click',function(){mgCapture();on(o\[0\]);renderRaport();});w.appendChild(b);  
    });  
    return w;  
  }  
  function mgFormView(box){  
    var isRec=\!\!mgRec,f=mgDraft;  
    var card=h('div',{cls:'card',id:'mgFormCard'});  
    var it=isRec?S.kn\[mgRec\]:null;  
    card.appendChild(h('h3',{text:isRec?('Catat: '+(it?it.n:'')):(mgEdit?'Ubah item':'Tambah item')}));  
    if(isRec){  
      card.appendChild(h('p',{cls:'small muted',text:'Catat service atau pembayaran yang sudah terjadi. Jatuh tempo berikutnya maju otomatis sesuai pengulangan.'}));  
      card.appendChild(mgField('Tanggal',h('input',{type:'date',id:'mgD',value:f.d\|\|today(),max:today()})));  
      card.appendChild(mgField('Biaya (Rp)',h('input',{type:'text',inputmode:'numeric',id:'mgC',value:f.c==null?'':String(f.c),placeholder:'0',autocomplete:'off'})));  
      card.appendChild(mgField('Vendor atau tempat',h('input',{type:'text',id:'mgV',value:f.v\|\|'',maxlength:'50',autocomplete:'off'})));  
      card.appendChild(mgField('Catatan',h('input',{type:'text',id:'mgNt',value:f.nt\|\|'',maxlength:'300',autocomplete:'off'})));  
    }else{  
      card.appendChild(mgField('Nama item',h('input',{type:'text',id:'mgN',value:f.n\|\|'',maxlength:'50',placeholder:'mis. Service AC, Spotify, Claude',autocomplete:'off'})));  
      card.appendChild(h('div',{cls:'mg-f'},h('span',{text:'Jenis'}),mgChips('mgK',\[\['mt','Maintenance'\],\['lg','Langganan'\]\],f.k\|\|'mt',function(v){mgDraft.k=v;})));  
      mgSchedFields(card,f);  
      card.appendChild(mgField('Biaya biasa (Rp)',h('input',{type:'text',inputmode:'numeric',id:'mgC',value:f.c==null?'':String(f.c),placeholder:'0',autocomplete:'off'})));  
      card.appendChild(mgField('Vendor atau tempat',h('input',{type:'text',id:'mgV',value:f.v\|\|'',maxlength:'50',autocomplete:'off'})));  
      card.appendChild(mgField('Catatan',h('input',{type:'text',id:'mgNt',value:f.nt\|\|'',maxlength:'300',autocomplete:'off'})));  
    }  
    card.appendChild(h('p',{cls:'small',id:'mgMsg',style:'color:var(--miss)',text:mgMsg}));  
    var sv=h('button',{type:'button',cls:'btn',id:'bMgSave',text:'Simpan'}),ca=h('button',{type:'button',cls:'btn quiet',id:'bMgCancel',text:'Batal'});  
    sv.addEventListener('click',function(){  
      var ok=isRec?mgSaveRec():mgSaveItem();  
      if(ok){mgForm='';mgRec='';mgEdit='';mgDraft={};mgMsg='';}  
      renderRaport();  
    });  
    ca.addEventListener('click',function(){mgForm='';mgRec='';mgEdit='';mgDraft={};mgMsg='';renderRaport();});  
    card.appendChild(h('div',{cls:'btnrow'},sv,ca));  
    box.appendChild(card);  
  }  
  /\* daftar jadwal \+ catatan terbaru, dipasang di atas tabel riwayat sub-raport mt \*/  
  function mgUI(box){  
    if(mgForm){mgFormView(box);return true;}  
    var T=today(),items=mgItems();  
    var card=h('div',{cls:'card',id:'mgList'});  
    var hd=h('div',{cls:'who'},h('h3',{text:'Jadwal maintenance dan langganan'}));  
    var add=h('button',{type:'button',cls:'btn quiet',id:'bMgAdd',text:'+ Tambah item'});  
    add.addEventListener('click',function(){mgForm='item';mgEdit='';mgRec='';mgDraft={k:'mt',ru:'m',ev:1,wd:-1};mgMsg='';renderRaport();window.scrollTo(0,0);});  
    hd.appendChild(add);card.appendChild(hd);  
    if(\!items.length)card.appendChild(h('p',{cls:'small muted',id:'mgEmpty',text:'Belum ada item. Tambah satu, mis. Service AC atau Spotify.'}));  
    items.forEach(function(x){  
      var it=x.e,q=mgDue(x,T);  
      var row=h('div',{cls:'mg-row','data-mg':x.id});  
      row.appendChild(h('div',{cls:'who'},h('b',{text:it.n}),h('span',{cls:'chip',text:it.k==='lg'?'Langganan':'Maintenance'}),mgFreqChip(it)));  
      row.appendChild(h('p',{cls:'small mg-due'+(q.st==='over'?' over':q.st==='soon'?' soon':''),text:mgDueText(x,T)+(it.c?' · '+rp(it.c):'')}));  
      if(it.v\|\|it.nt)row.appendChild(h('p',{cls:'small muted',text:\[it.v,it.nt\].filter(Boolean).join(' · ')}));  
      var b1=h('button',{type:'button',cls:'btn quiet','data-mg-rec':x.id,text:'Catat'});  
      b1.addEventListener('click',function(){mgForm='rec';mgRec=x.id;mgEdit='';mgDraft={d:today(),c:it.c\|\|'',v:it.v\|\|'',nt:''};mgMsg='';renderRaport();window.scrollTo(0,0);});  
      var b2=h('button',{type:'button',cls:'btn quiet','data-mg-edit':x.id,text:'Ubah'});  
      b2.addEventListener('click',function(){mgForm='item';mgEdit=x.id;mgRec='';mgDraft=mgDraftOf(it);mgMsg='';renderRaport();window.scrollTo(0,0);});  
      var arm=mgDelArm===x.id;  
      var b3=h('button',{type:'button',cls:'btn quiet','data-mg-del':x.id,text:arm?'Yakin hapus?':'Hapus'});  
      b3.addEventListener('click',function(){  
        if(\!arm){mgDelArm=x.id;renderRaport();return;}  
        mgDelArm='';setKn(x.id,{x:1});renderRaport();  
      });  
      row.appendChild(h('div',{cls:'btnrow'},b1,b2,b3));card.appendChild(row);  
    });  
    box.appendChild(card);  
    /\* catatan terbaru, bisa dihapus kalau salah isi \*/  
    var logs=mgLogs().slice(0,5);  
    if(logs.length){  
      var lc=h('div',{cls:'card',id:'mgRecent'});lc.appendChild(h('h3',{text:'Catatan terbaru'}));  
      var nm=mgNames();  
      logs.forEach(function(l){  
        var e=l.e,it=nm\[e.i\],arm=mgDelLog===l.id;  
        var r=h('div',{cls:'mg-row','data-mg-log':l.id});  
        r.appendChild(h('p',{cls:'small',text:rpD(e.d)+' · '+(it?it.n:'(item dihapus)')+(e.c?' · '+rp(e.c):'')+(e.v?' · '+e.v:'')+(e.nt?' · '+e.nt:'')}));  
        var d=h('button',{type:'button',cls:'btn quiet','data-mg-dellog':l.id,text:arm?'Yakin hapus catatan?':'Hapus catatan'});  
        d.addEventListener('click',function(){if(\!arm){mgDelLog=l.id;renderRaport();return;}mgDelLog='';setKn(l.id,{x:1});renderRaport();});  
        r.appendChild(d);lc.appendChild(r);  
      });  
      box.appendChild(lc);  
    }  
    return false;  
  }

  /\* \================= KALIBRASI (bagian dari Pelaksana) dan ringkasan untuk serah terima \================= \*/  
  var calOpen='',calW=null,calCopy='';  
  function kalSh(D){  
    if(kShift&\&attOf(D,me.id,kShift))return kShift;  
    return nowBiz()\<bizMin(T('sw'))?'pg':'sr';  
  }  
  function kalCan(D,sh){  
    if(\!me\|\|me.ad)return false;  
    if(isHead(me))return true;  
    var a=attOf(D,me.id,sh);return \!\!(a&\&attOk(a));  
  }  
  function stClsK(s){return 'st '+stCls(s);}  
  function kalPeople(){  
    return staffList(false).filter(function(u){return \!u.ad&\&u.id\!==me.id;});  
  }  
  function copyFx(f){return cleanFx(f);}  
  function copyPr(a){return cleanPours(JSON.parse(JSON.stringify(a\|\|\[\])));}  
  /\* entri baru: terisi dari resep yang berlaku \*/  
  function kalNew(D,sh,L,prev){  
    var w={m:'new',x:0,st:'',b:me.n,uid:me.id,ak:'',a:clockT(),rd:'',p:cleanFx({}),fr:cleanFx({}),ts:{},nt:'',pr:\[\]};  
    if(prev){w.rd=prev.e.rd\|\|'';w.p=copyFx(frOf(prev.e));w.p.fp='';w.pr=copyPr(prev.e.pr);}  
    else if(L.kind==='fil'){var r=recOf(L.id.slice(2));w.p=cleanFx({gs:r.gr,ds:r.k,wt:r.a,tp:r.t,tm:r.tt,es:r.es});}  
    else{var e=espOf(L.id);if(e)w.p=cleanFx({gs:e.gr});}  
    if(L.kind==='fil'&&\!w.pr.length)w.pr=copyPr(recOf(L.id.slice(2)).pr);  
    return w;  
  }  
  function kalFinal(w,kind){  
    var fr=cleanFx({}),p=w.p\|\|{},f=w.fr\|\|{};  
    \['gs','ds','yl','tm','pt','wt','tp','fp','es'\].forEach(function(k){fr\[k\]=numTxt(f\[k\])\|\|numTxt(p\[k\]);});  
    fr.pi=(f.pi===0\|\|f.pi===1)?f.pi:(p.pi===0\|\|p.pi===1?p.pi:'');  
    return fr;  
  }  
  function kalText(D,sh,id,e){  
    var kind=kindOf(id),t=\[\];  
    t.push('KALIBRASI KOPI · '+(kind==='fil'?'Manual brew':'Espresso')+' · '+lineupName(id));  
    t.push(fmt(D)+' · Shift '+SH\[sh\].label);  
    t.push('Kalibrator: '+(e.b\|\|'-')+(e.ak?' (didampingi '+nameOf(e.ak)+')':'')+(e.a?' · '+e.a:''));  
    if(e.x){t.push('Tidak dipakai hari ini.');return t.join('\\n');}  
    if(e.rd)t.push('Roast date: '+fmtShort(e.rd)+' (hari ke-'+diffDays(e.rd,D)+')');  
    if(e.m==='pakai'){t.push('Memakai resep sebelumnya tanpa perubahan.');}  
    else{  
      var p=e.p\|\|{};  
      t.push('');t.push('Parameter tes: '+recLine(kind,p)+(kind==='esp'&\&ratioTxt(p.ds,p.yl)?' · ratio '+ratioTxt(p.ds,p.yl):'')+(kind==='fil'&\&ratioTxt(p.ds,p.wt)?' · ratio '+ratioTxt(p.ds,p.wt):''));  
      var ts=TSF.filter(function(k){return e.ts&\&e.ts\[k\];}).map(function(k){return TSN\[k\]+' '+({k:'Kurang',p:'Pas',b:'Berlebih'})\[e.ts\[k\]\];});  
      if(ts.length)t.push('Rasa: '+ts.join(', '));  
    }  
    var f=frOf(e);t.push('');t.push('Resep final: '+recLine(kind,f)+(kind==='esp'&\&ratioTxt(f.ds,f.yl)?' · ratio '+ratioTxt(f.ds,f.yl):'')+(kind==='fil'&\&ratioTxt(f.ds,f.wt)?' · ratio '+ratioTxt(f.ds,f.wt):''));  
    if(kind==='fil'&\&pourTxt(e.pr))t.push('Tuang: '+(e.pr\|\|\[\]).filter(function(x){return numTxt(x.a);}).map(function(x){return x.t+' '+numTxt(x.a)+' ml'+(x.w?' ('+x.w+')':'');}).join(' · '));  
    if(f.fp)t.push('Profil rasa final: '+f.fp);  
    t.push('Status: '+(STK\[e.st\]\|\|'-'));  
    if(e.nt)t.push('Catatan: '+e.nt);  
    return t.join('\\n');  
  }

  /\* ringkasan kecil di Checklist: kalibrasinya sendiri ada di panel Kalibrasi \*/  
  /\* hitungan untuk kartu ringkas: perlu aksi saya, menunggu rekan \*/  
  function kalSt(D,sh,L){  
    var en=kbOf(D,sh,L.id);  
    if(\!en)return {k:'new',en:null};  
    if(en.x)return {k:'skip',en:en};  
    if(en.m==='pakai')return {k:'pakai',en:en};  
    if(en.sk)return {k:'lewat',en:en};  
    var c=kbCf(en);  
    return {k:c.st==='cat'?'cat':(c.st==='ok'?'ok':'wait'),en:en,c:c};  
  }  
  function kalGrp(s,can){  
    if(s.k==='new'\|\|s.k==='cat')return can?'act':'wait';  
    if(s.k==='wait')return (can&\&s.en.uid\!==me.id)?'act':'wait';  
    return 'done';  
  }  
  function kalCounts(D,sh,can){  
    var r={act:\[\],wait:\[\],done:\[\]};  
    kalLineups(sh).forEach(function(L){var s=kalSt(D,sh,L);r\[kalGrp(s,can)\].push({L:L,s:s});});  
    return r;  
  }  
  var kalGo=false;  
  function renderKal(box,D){  
    var sh=kalSh(D),lus=kalLineups(sh);  
    if(\!lus.length\|\|me.ad)return;  
    var can=kalCan(D,sh),cn=kalCounts(D,sh,can);  
    var done=lus.filter(function(L){var e=kbOf(D,sh,L.id);return e&&\!e.x;}).length;  
    var card=h('div',{cls:'card',id:'kalLine'});  
    card.appendChild(h('div',{cls:'who'},h('h3',{text:'Kalibrasi · Shift '+SH\[sh\].label}),h('span',{cls:'st '+(done?'setuju':'ajukan'),text:done+' dari '+lus.length})));  
    var parts=\[\];  
    if(cn.act.length)parts.push(cn.act.length+' perlu aksi kamu');  
    if(cn.wait.length)parts.push(cn.wait.length+' menunggu');  
    if(parts.length)card.appendChild(h('p',{cls:'small',id:'kalLineSum',text:parts.join(' · ')}));  
    var miss=sh==='pg'?kalMissing(D):\[\];  
    if(miss.length)card.appendChild(h('div',{cls:'banner',id:'kalMiss',text:'Belum dikalibrasi: '+miss.join(', ')+'. Batas jam '+hmDot(bizMin(T('kl')))+'.'}));  
    var go=h('button',{type:'button',cls:'btn ghost',id:'bKalOpen',text:cn.act.length?'Mulai dari yang perlu aksi':'Buka Kalibrasi'});  
    go.addEventListener('click',function(){  
      var f=cn.act\[0\];  
      calW=null;calCopy='';cfNote='';  
      if(f&&(f.s.k==='new'\|\|f.s.k==='cat')){calOpen=f.L.id;cfOpen='';}  
      else if(f){calOpen='';cfOpen=f.L.id;}  
      kalGo=true;showTab('kal');window.scrollTo(0,0);  
    });  
    card.appendChild(go);box.appendChild(card);  
  }  
  /\* \---------- panel Kalibrasi: satu kartu per beans, tanpa pilih kategori \---------- \*/  
  var cfOpen='',cfNote='';  
  var CFCHIPS=\['Asam','Pahit','Encer','Kuat','Hambar','Kurang manis','Sepat'\];  
  backHooks.push(function(){if(curTab==='kal'&&(calOpen\|\|cfOpen)){calOpen='';calW=null;cfOpen='';cfNote='';renderKalPanel();return true;}return false;});  
  function kalRefresh(){if(curTab==='kal')renderKalPanel();else renderKerja();}  
  function kalTitle(L){return L.id==='r\_hot'?'Filter · Hot':L.id==='r\_ice'?'Filter · Es':L.n;}  
  function kalConfText(e){  
    var c=kbCf(e),t=\[\];  
    c.ok.forEach(function(k){t.push(nameOf(k)+' setuju');});  
    c.cat.forEach(function(k){t.push(nameOf(k)+': '+(e.cf\[k\].nt\|\|'ada catatan'));});  
    return t.join(' · ');  
  }  
  function kalCanPakai(L,prev){if(prev)return prev.e.st\!=='r';return L.kind==='fil'&&\!recOf(L.id.slice(2)).empty;}  
  /\* pakai resep yang berlaku tanpa mengubah apa pun \*/  
  function kalPakai(D,sh,L,prev){  
    var f0,pr,rd='',st='p';  
    if(prev){f0=copyFx(frOf(prev.e));pr=copyPr(prev.e.pr);rd=prev.e.rd\|\|'';st=prev.e.st\|\|'p';}  
    else{var r0=recOf(L.id.slice(2));f0=cleanFx({gs:r0.gr,ds:r0.k,wt:r0.a,tp:r0.t,tm:r0.tt,es:r0.es});pr=copyPr(r0.pr);}  
    kbSet(D,sh,L.id,{m:'pakai',x:0,st:st,b:me.n,uid:me.id,ak:'',a:clockT(),rd:rd,p:f0,fr:copyFx(f0),ts:{},nt:'',pr:pr});  
    calOpen='';calW=null;calCopy=L.id;kalRefresh();  
  }  
  /\* kartu satu beans: status di atas, satu aksi utama sesuai status \*/  
  function kalCard(box,D,sh,L,can,grp,s){  
    var en=s.en,prev=kbCur(L.id,D,sh),done=\!\!(en&&\!en.x);  
    var card=h('div',{cls:'card kp-kc kp-kc-'+grp,'data-lu':L.id,'data-kst':s.k});  
    var sub=L.kind==='esp'?(L.jn==='rg'?(sh==='pg'?'Wajib sebelum buka':'Pakai atau ubah resep pagi'):'Seasonal · catat kalau ada perubahan'):(L.sub\|\|'Standar · catat kalau ada penyesuaian');  
    var chip=en?(en.x?h('span',{cls:'st',text:'tidak dipakai'}):h('span',{cls:stClsK(en.st),text:STK\[en.st\]\|\|'tercatat'})):(L.req?h('span',{cls:'st ajukan',text:'Belum'}):null);  
    card.appendChild(h('div',{cls:'who'},h('div',null,h('b',{text:kalTitle(L)}),h('small',{cls:'muted',style:'display:block',text:sub})),chip\|\|document.createTextNode('')));  
    if(L.kind==='esp'){var kx=kalCtx(L.id);if(kx)card.appendChild(h('p',{cls:'small muted kp-ctx','data-ctx':L.id,text:kx}));}  
    var cur=en?en:(prev?prev.e:null);  
    if(cur&&\!(en&\&en.x)){  
      card.appendChild(h('p',{cls:'small kp-cur',text:(en?'Tercatat: ':'Resep saat ini: ')+(en&\&en.m==='pakai'?'dipakai tanpa ubah · ':'')+recLine(L.kind,frOf(cur))+(en?' · '+(en.b\|\|'')+(en.a?' '+en.a.replace(':','.'):''):(prev?' · '+SH\[prev.sh\].label+' '+fmtShort(prev.D):''))}));  
      if(L.kind==='fil'&\&pourTxt(cur.pr))card.appendChild(h('p',{cls:'small muted',text:'Tuang: '+pourTxt(cur.pr)}));  
    }else if(en&\&en.x)card.appendChild(h('p',{cls:'small muted',text:'Tidak dipakai hari ini.'}));  
    if(done&&(en.rc\|\|0)\>0){  
      var rh=(en.rh\|\|\[\]).slice(-1)\[0\];  
      card.appendChild(h('small',{cls:'kp-rc','data-rc':L.id,text:'Kalibrasi ulang '+en.rc+'x'+(en.why?' · alasan terakhir: '+kbWhyLabel(en.why):'')+(rh&\&rh.nt?' ('+rh.nt+')':'')}));  
    }  
    if(done&\&en.m\!=='pakai'){  
      var c=kbCf(en);  
      var ctxt=en.sk&\&c.st==='wait'?'Dilewati tanpa rekan'+(en.skb?' (oleh '+en.skb+')':''):(c.st==='wait'?'Menunggu konfirmasi dari staf lain':kalConfText(en));  
      card.appendChild(h('small',{cls:'kp-cf '+(c.st==='ok'?'ok':c.st==='cat'?'cat':(en.sk?'ok':'wait')),'data-cf-st':L.id,text:ctxt}));  
    }  
    var row=h('div',{cls:'btnrow'});  
    function openCal(){calOpen=L.id;calW=null;calCopy='';cfOpen='';cfNote='';renderKalPanel();}  
    if(can){  
      if(s.k==='new'){  
        var b0=h('button',{type:'button',cls:'btn','data-cal':L.id,text:'Mulai kalibrasi'});b0.addEventListener('click',openCal);row.appendChild(b0);  
        if(kalCanPakai(L,prev)){var pk=h('button',{type:'button',cls:'btn quiet',id:'bKalPakai\_'+L.id,'data-pakai':L.id,text:'Pakai resep ini'});pk.addEventListener('click',function(){kalPakai(D,sh,L,prev);});row.appendChild(pk);}  
        if(prev&\&prev.e.st==='r')card.appendChild(h('p',{cls:'small',style:'color:var(--miss)',text:'Status sebelumnya RE-CALIBRATE, jadi harus dikalibrasi ulang.'}));  
      }else if(s.k==='wait'&\&en.uid\!==me.id){  
        var cb0=h('button',{type:'button',cls:'btn','data-cicip':L.id,text:'Cicip sekarang'});cb0.addEventListener('click',function(){cfOpen=cfOpen===L.id?'':L.id;cfNote='';renderKalPanel();});row.appendChild(cb0);  
      }else if(s.k==='wait'\|\|s.k==='lewat'){  
        var mine=en.uid===me.id&&\!kbCf(en).n;  
        var ub=h('button',{type:'button',cls:'btn quiet','data-cal':L.id,text:mine?'Ubah':'Kalibrasi ulang'});ub.addEventListener('click',openCal);row.appendChild(ub);  
      }else if(s.k==='cat'\|\|s.k==='ok'\|\|s.k==='pakai'\|\|s.k==='skip'){  
        var rb=h('button',{type:'button',cls:s.k==='cat'?'btn':'btn quiet','data-cal':L.id,text:s.k==='skip'?'Isi':'Kalibrasi ulang'});rb.addEventListener('click',openCal);row.appendChild(rb);  
      }  
      /\* lewati konfirmasi kalau tidak ada rekan \*/  
      if(s.k==='cat'&\&en.cf&\&en.cf\[me.id\]&\&en.cf\[me.id\].v==='cat'){  
        var cg=h('button',{type:'button',cls:'btn quiet','data-cf-change':L.id,text:'Ubah jadi Rasa pas'});  
        cg.addEventListener('click',function(){kbConfirm(D,sh,L.id,'ok','');renderKalPanel();});row.appendChild(cg);  
      }  
      if(s.k==='wait'&&(en.uid===me.id\|\|isHead(me))){  
        var sk=h('button',{type:'button',cls:'btn quiet','data-skip':L.id,text:'Tidak ada rekan, lewati'});  
        sk.addEventListener('click',function(){kbSkip(D,sh,L.id);renderKalPanel();});row.appendChild(sk);  
      }  
    }  
    if(row.children.length)card.appendChild(row);  
    /\* cicip dan konfirmasi \*/  
    if(can&\&cfOpen===L.id&\&s.k==='wait'&\&en.uid\!==me.id&\&calOpen\!==L.id){  
      var cb=h('div',{cls:'kp-cfrow','data-cfrow':L.id});  
      cb.appendChild(h('small',{text:'Cicip dulu, lalu pilih hasilnya.'}));  
      var br=h('div',{cls:'btnrow'});  
      var ok1=h('button',{type:'button',cls:'btn','data-cf':'ok',text:'Rasa pas'});  
      ok1.addEventListener('click',function(){kbConfirm(D,sh,L.id,'ok','');cfOpen='';cfNote='';renderKalPanel();});  
      var ct1=h('button',{type:'button',cls:'btn ghost','data-cf':'cat',text:'Ada catatan'});  
      ct1.addEventListener('click',function(){cfNote=cfNote===L.id?'':L.id;renderKalPanel();});  
      br.append(ok1,ct1);cb.appendChild(br);  
      if(cfNote===L.id){  
        var picked={},chips=h('div',{cls:'chips',id:'kalCfChips'});  
        CFCHIPS.forEach(function(t){var b=h('button',{type:'button','aria-pressed':'false','data-chip':t,text:t});b.addEventListener('click',function(){picked\[t\]=\!picked\[t\];b.setAttribute('aria-pressed',picked\[t\]?'true':'false');});chips.appendChild(b);});  
        var ta=txtArea('','mis. turunkan grind 1 klik (opsional kalau sudah pilih di atas)',200,'kalCfNt');  
        var sd=h('button',{type:'button',cls:'btn',id:'bCfSend',text:'Kirim catatan'}),mg=h('p',{cls:'small',id:'kalCfMsg',style:'color:var(--miss)'});  
        sd.addEventListener('click',function(){  
          var cp0=CFCHIPS.filter(function(t){return picked\[t\];}),txt=(cp0.length?cp0.join(', ')+(ta.value.trim()?'. ':''):'')+ta.value.trim();  
          if(\!txt){mg.textContent='Pilih rasa atau tulis catatannya dulu.';return;}  
          kbConfirm(D,sh,L.id,'cat',txt);cfOpen='';cfNote='';renderKalPanel();  
        });  
        cb.append(h('small',{text:'Rasa yang terasa:'}),chips,fld('Catatan untuk kalibrator',ta),mg,sd);  
      }  
      card.appendChild(cb);  
    }  
    if(calCopy===L.id&\&en)card.appendChild(kalCopyBlock(D,sh,L.id,en));  
    if(calOpen===L.id&\&can)card.appendChild(kalForm(D,sh,L,en,prev));  
    box.appendChild(card);  
  }  
  function renderKalPanel(){  
    var box=\$('\#kal');if(\!box)return;box.textContent='';  
    var D=today(),sh=kalSh(D),can=kalCan(D,sh),all=kalLineups(sh);  
    if(QAREA==='kal'&&\!qUsed&&\!me.ad){  
      qUsed=true;  
      var first=all.filter(function(L){return L.req&&\!kbOf(D,sh,L.id);})\[0\]\|\|all.filter(function(L){return \!kbOf(D,sh,L.id);})\[0\];  
      if(first&\&can){calOpen=first.id;}  
    }  
    var cn=kalCounts(D,sh,can);  
    var top=h('div',{cls:'card',id:'kalTop'});  
    top.appendChild(h('div',{cls:'who'},h('h3',{text:'Kalibrasi hari ini · Shift '+SH\[sh\].label}),h('span',{cls:'small muted',text:fmtShort(D)})));  
    if(me.ad)top.appendChild(h('p',{cls:'small muted',id:'kalAdm',text:'Akun admin hanya melihat. Kalibrasi diisi oleh staf yang sedang absen.'}));  
    else if(\!can){  
      top.appendChild(h('p',{cls:'small muted',id:'kalNeedAbsen',text:'Absen dulu untuk mengisi kalibrasi. Siapa pun yang absen boleh mengisi, nama yang tercatat adalah yang login.'}));  
      var ab=h('button',{type:'button',cls:'btn',id:'bKalAbsen',text:'Absen sekarang'});ab.addEventListener('click',function(){showTab('kerja');window.scrollTo(0,0);});top.appendChild(ab);  
    }  
    top.appendChild(h('p',{cls:'small',id:'kalSum',text:cn.act.length+' perlu aksi kamu · '+cn.wait.length+' menunggu orang lain · '+cn.done.length+' selesai'}));  
    var miss=sh==='pg'?kalMissing(D):\[\];  
    if(miss.length)top.appendChild(h('div',{cls:'banner',id:'kalMiss',text:'Belum dikalibrasi: '+miss.join(', ')+'. Batas jam '+hmDot(bizMin(T('kl')))+'.'}));  
    var unc=kalUnc(D,sh);  
    if(unc.length)top.appendChild(h('p',{cls:'small',id:'kalUnc',text:'Belum dikonfirmasi: '+unc.join(', ')+(S.cfg&\&S.cfg.wk?'. Konfirmasi wajib.':'.')}));  
    top.appendChild(h('p',{cls:'small muted',text:'Satu kalibrasi per beans per shift. Kalau perlu diulang, pilih Kalibrasi ulang dan beri alasan.'}));  
    box.appendChild(top);  
    function group(key,title,list,collapsed){  
      if(\!list.length)return;  
      var wrap=h('div',{cls:'kp-kg','data-kg':key});  
      if(collapsed){  
        var d=h('details',{cls:'kp-kgd'},h('summary',{text:title+' ('+list.length+')'}));  
        list.forEach(function(x){kalCard(d,D,sh,x.L,can,key,x.s);});wrap.appendChild(d);  
      }else{  
        wrap.appendChild(h('p',{cls:'eyebrow',text:title+' ('+list.length+')'}));  
        list.forEach(function(x){kalCard(wrap,D,sh,x.L,can,key,x.s);});  
      }  
      box.appendChild(wrap);  
    }  
    group('act','Perlu aksi kamu',cn.act,false);  
    group('wait','Menunggu orang lain',cn.wait,false);  
    /\* kartu yang sedang dibuka tidak boleh tertutup \*/  
    var openInDone=cn.done.some(function(x){return x.L.id===calOpen\|\|x.L.id===calCopy;});  
    var dn=h('div',{cls:'kp-kg','data-kg':'done'});  
    if(cn.done.length){  
      var det=h('details',{cls:'kp-kgd',id:'kalDone'},h('summary',{text:'Selesai ('+cn.done.length+')'}));  
      if(openInDone)det.open=true;  
      cn.done.forEach(function(x){kalCard(det,D,sh,x.L,can,'done',x.s);});  
      dn.appendChild(det);box.appendChild(dn);  
    }  
    /\* pintasan Waste \*/  
    var tdy=0,tdg=0,tdn=0;lpAll().forEach(function(x){var e=x.e;if(e.t==='ws'&\&e.d===D&&(e.k==='ke'\|\|e.k==='kf')){tdg+=wsGrams(e);if(e.k==='ke')tdy+=e.q;else tdn++;}});  
    var wsb=h('button',{type:'button',cls:'btn quiet',id:'bKalWs',text:'Catat pull shot kalibrasi'}),wsf=h('button',{type:'button',cls:'btn quiet',id:'bKalWsF',text:'Catat brew kalibrasi'});  
    wsb.addEventListener('click',function(){lpOpenWs('ke');});wsf.addEventListener('click',function(){lpOpenWs('kf');});  
    box.appendChild(h('div',{cls:'card',id:'kalWsCard'},h('p',{cls:'small muted',id:'kalWsSum',text:'Hari ini: '+tdy+' pull shot, '+tdn+' brew filter, sekitar '+wsNum(tdg)+' g beans.'}),h('div',{cls:'btnrow'},wsb,wsf)));  
  }  
  /\* air total \= jumlah semua tuangan (tanpa es batu) \*/  
  function prNum(v){var n=parseFloat(String(v==null?'':v).replace(',','.'));return n\>0?n:0;}  
  function kalSumPr(w,P,refs,showRatio){  
    var t=0;w.pr.forEach(function(x){t+=prNum(x.a);});  
    if(t\>0){P.wt=String(Math.round(t\*10)/10).replace('.',',');if(refs.wt)refs.wt.value=P.wt;}  
    showRatio();  
  }  
  /\* ubah air total: tuangan ikut berubah sebanding, hanya sebagai titik awal, semua angka tetap bisa diedit \*/  
  function kalScale(w,v,refs,drawPr){  
    var tot=prNum(v),cur=0,last=-1;  
    w.pr.forEach(function(x,k){var n=prNum(x.a);cur+=n;if(n\>0)last=k;});  
    if(\!(tot\>0)\|\|\!(cur\>0)\|\|Math.abs(tot-cur)\<0.5)return;  
    var f=tot/cur,sum=0;  
    w.pr.forEach(function(x,k){var n=prNum(x.a);if(n\>0&\&k\!==last){var r=Math.round(n\*f);x.a=String(r);sum+=r;}});  
    if(last\>=0)w.pr\[last\].a=String(Math.max(0,Math.round(tot-sum)));  
    drawPr();  
  }  
  function kalCopyBlock(D,sh,id,en){  
    var wrap=h('div',{cls:'fgrp'},h('p',{cls:'small',text:'Teks untuk grup (kirim kalau perlu)'}));  
    var prev=h('textarea',{readonly:true,rows:'9',id:'kalPrev',cls:'prev'});prev.value=kalText(D,sh,id,en);  
    var cpb=h('button',{type:'button',cls:'btn quiet',id:'bKalCopy',text:'Salin teks laporan'}),cin=h('span',{cls:'saved'});  
    cpb.addEventListener('click',function(){  
      var txt=prev.value,done=false;  
      try{if(navigator.clipboard&\&navigator.clipboard.writeText){navigator.clipboard.writeText(txt).then(function(){cin.textContent='Tersalin';},function(){});done=true;}}catch(e){}  
      if(\!done){try{prev.focus();prev.select();done=document.execCommand('copy');}catch(e){}cin.textContent=done?'Tersalin':'Tekan lama teks di atas lalu pilih Salin.';}  
    });  
    wrap.append(prev,h('div',{cls:'btnrow'},cpb,cin));return wrap;  
  }  
  function kalForm(D,sh,L,en,prev){  
    if(\!calW\|\|calW.id\!==L.id\|\|calW.D\!==D\|\|calW.sh\!==sh){  
      var w=en?JSON.parse(JSON.stringify(en)):kalNew(D,sh,L,prev);  
      if(\!en)w.x=0;  
      calW={id:L.id,D:D,sh:sh,w:w,show:true};  
    }  
    var w=calW.w,kind=L.kind,c=h('div',{cls:'card kp-kform',id:'kalForm'});  
    var recal=\!\!en&&\!en.x&&\!(en.uid===me.id&&\!kbCf(en).n);  
    if(recal&\&calW.fresh\!==1){calW.fresh=1;w.why='';w.wn='';}  
    c.appendChild(h('h3',{text:(recal?'Kalibrasi ulang · ':(kind==='esp'?'Kalibrasi espresso · ':'Penyesuaian filter · '))+L.n}));  
    c.appendChild(h('p',{cls:'small',text:'Kalibrator: '+me.n+' · '+fmt(D)+' · Shift '+SH\[sh\].label}));  
    var ppl=kalPeople();  
    var ak=selIn(\[\['','Tidak ada'\]\].concat(ppl.map(function(u){return \[u.id,u.n+' ('+LEVEL\[u.lv\]+')'\];})),w.ak\|\|'','kalAk');  
    ak.addEventListener('change',function(){w.ak=ak.value;});  
    c.appendChild(fld('Didampingi (opsional, kalau lagi belajar kalibrasi)',ak));  
    if(kind==='esp'){var rd=h('input',{type:'date',id:'kalRd'});rd.value=w.rd\|\|'';rd.addEventListener('change',function(){w.rd=validDate(rd.value)?rd.value:'';});c.appendChild(fld('Roast date',rd));  
      if(w.rd&\&diffDays(w.rd,D)\<0)c.appendChild(h('p',{cls:'small',style:'color:var(--miss)',text:'Roast date di masa depan. Cek lagi tanggalnya.'}));  
      if(w.rd&&(\!prev\|\|prev.e.rd\!==w.rd)&\&prev)c.appendChild(h('p',{cls:'small muted',text:'Roast date berbeda dari kalibrasi sebelumnya. Sebaiknya kalibrasi ulang.'}));}  
    /\* resep yang berlaku \*/  
    if(prev){  
      var pb=h('div',{cls:'banner info',id:'kalPrev0'},h('b',{text:'Resep saat ini: '}),recLine(kind,frOf(prev.e)),' · '+SH\[prev.sh\].label+' '+fmtShort(prev.D)+' · '+(prev.e.b\|\|'')+(prev.e.st?' · '+STK\[prev.e.st\]:''));  
      c.appendChild(pb);  
      if(prev.e.st==='r')c.appendChild(h('p',{cls:'small',style:'color:var(--miss)',text:'Status sebelumnya RE-CALIBRATE, jadi harus dikalibrasi ulang.'}));  
    }else if(kind==='fil'){  
      var r0=recOf(L.id.slice(2));  
      c.appendChild(h('p',{cls:'small muted',text:r0.empty?'Resep standar belum diisi head. Isi angka yang dipakai sekarang.':'Standar: '+recLine('fil',{gs:r0.gr,ds:r0.k,wt:r0.a,tp:r0.t,tm:r0.tt})}));  
    }  
    /\* parameter \*/  
    var P=w.p;  
    var ratio=h('p',{cls:'small muted',id:'kalRatio'});  
    function showRatio(){ratio.textContent=kind==='esp'?(ratioTxt(P.ds,P.yl)?'Brew ratio '+ratioTxt(P.ds,P.yl):'Brew ratio dihitung dari dose dan yield.'):(ratioTxt(P.ds,P.wt)?'Brew ratio '+ratioTxt(P.ds,P.wt):'');}  
    var STEP={gs:1,ds:0.5,yl:1,tm:1,wt:10,tp:1,pt:1};  
    var refs={};  
    function pin(key,label,ph,id,onCommit){  
      var i=txtIn(P\[key\],ph,10,id);i.setAttribute('inputmode','decimal');refs\[key\]=i;i.addEventListener('input',function(){P\[key\]=i.value;showRatio();});  
      if(onCommit)i.addEventListener('change',function(){onCommit(i.value);});  
      function bump(dv){var v=parseFloat(String(i.value).replace(',','.'));if(isNaN(v))v=parseFloat(String(prev&\&frOf(prev.e)\[key\]\|\|'').replace(',','.'))\|\|0;v=Math.max(0,Math.round((v+dv)\*10)/10);i.value=String(v).replace('.',',').replace(/,0\$/,'');P\[key\]=i.value;showRatio();if(onCommit)onCommit(i.value);}  
      var mi=h('button',{type:'button',cls:'kal-b','aria-label':'Kurangi '+label,text:'−'}),pl=h('button',{type:'button',cls:'kal-b','aria-label':'Tambah '+label,text:'+'});  
      mi.addEventListener('click',function(e){e.preventDefault();bump(-(STEP\[key\]\|\|1));});pl.addEventListener('click',function(e){e.preventDefault();bump(STEP\[key\]\|\|1);});  
      return fld(label,h('div',{cls:'kal-num'},mi,i,pl));  
    }  
    c.appendChild(h('p',{cls:'eyebrow',text:kind==='esp'?'Parameter ekstraksi':'Parameter seduh'}));  
    if(kind==='esp'){  
      c.appendChild(h('div',{cls:'row2'},pin('gs','Grinder setting','mis. 14','kalGs'),pin('ds','Dose (g)','mis. 18','kalDs')));  
      c.appendChild(h('div',{cls:'row2'},pin('yl','Yield (g)','mis. 36','kalYl'),pin('tm','Waktu ekstraksi (dtk)','mis. 27','kalTm')));  
      var pi=h('div',{cls:'fgrp'},h('p',{cls:'small',text:'Pre-infusion'}));  
      var pr=h('div',{cls:'chips'});  
      \[\[1,'Ya'\],\[0,'Tidak'\]\].forEach(function(o){var b=h('button',{type:'button','aria-pressed':P.pi===o\[0\]?'true':'false','data-pi':String(o\[0\]),text:o\[1\]});b.addEventListener('click',function(){P.pi=P.pi===o\[0\]?'':o\[0\];kalRefresh();});pr.appendChild(b);});  
      pi.appendChild(pr);if(P.pi===1)pi.appendChild(pin('pt','Waktu pre-infusion (dtk)','mis. 3','kalPt'));  
      c.appendChild(pi);  
    }else{  
      c.appendChild(h('div',{cls:'row2'},pin('gs','Klik grinder','mis. 22','kalGs'),pin('ds','Kopi (g)','mis. 15','kalDs')));  
      c.appendChild(h('div',{cls:'row2'},pin('wt','Air total (ml)','mis. 240','kalWt',function(v){kalScale(w,v,refs,drawPr);}),pin('tp','Suhu (°C)','mis. 93','kalTp')));  
      if(L.id==='r\_ice')c.appendChild(pin('es','Es batu (g), tidak masuk rasio','mis. 100','kalEs'));  
      var tmI=txtIn(P.tm,'mis. 3:05',10,'kalTm');tmI.addEventListener('input',function(){P.tm=tmI.value;});c.appendChild(fld('Waktu total seduh',tmI));  
      /\* tabel tuangan: ml per tuang, bukan kumulatif \*/  
      c.appendChild(h('p',{cls:'eyebrow',text:'Tuangan (ml per tuang)'}));  
      var pbox=h('div',{id:'kalPours',cls:'kp-prs'});  
      var drawPr=function(){  
        pbox.textContent='';  
        w.pr.forEach(function(x,k){  
          var t=txtIn(x.t,'Tahap',24,'kalPt'+k),a=txtIn(x.a,'ml',8,'kalPa'+k),tw=txtIn(x.w,'0:00',8,'kalPw'+k);  
          a.setAttribute('inputmode','decimal');  
          t.addEventListener('input',function(){x.t=t.value;});tw.addEventListener('input',function(){x.w=tw.value;});  
          a.addEventListener('input',function(){x.a=a.value;kalSumPr(w,P,refs,showRatio);});  
          var rm=h('button',{type:'button',cls:'mini','aria-label':'Hapus '+x.t,text:'×'});rm.addEventListener('click',function(){w.pr.splice(k,1);kalSumPr(w,P,refs,showRatio);drawPr();});  
          pbox.appendChild(h('div',{cls:'kp-pr3'},t,a,tw,rm));  
        });  
        var ad=h('button',{type:'button',cls:'btn quiet',id:'bKalPrAdd',text:'Tambah tuangan'});  
        ad.addEventListener('click',function(){if(w.pr.length\<10){w.pr.push({t:w.pr.length?'Pour '+w.pr.length:'Bloom',a:'',w:'',v:'',g:''});drawPr();}});  
        pbox.appendChild(h('div',{cls:'kp-prh small muted',text:'Tahap · ml · waktu mulai. Air total \= jumlah semua tuangan, tanpa es batu. Ubah air total di atas untuk menyesuaikan semua tuangan sebanding, lalu koreksi satu per satu.'}));  
        pbox.appendChild(ad);  
      };  
      c.appendChild(pbox);drawPr();  
    }  
    c.appendChild(ratio);showRatio();  
    /\* rasa \*/  
    c.appendChild(h('p',{cls:'eyebrow',text:'Rasa (opsional, isi yang dinilai)'}));  
    (kind==='esp'?TSE:TSF).forEach(function(k){  
      var rowT=h('div',{cls:'kp-tsp','data-ts':k},h('span',{text:TSN\[k\]}));  
      var bs=h('div',{cls:'kp-tsb'});  
      \[\['k','Kurang'\],\['p','Pas'\],\['b','Berlebih'\]\].forEach(function(o){  
        var b=h('button',{type:'button','aria-pressed':w.ts\[k\]===o\[0\]?'true':'false','data-v':o\[0\],text:o\[1\]});  
        b.addEventListener('click',function(){if(w.ts\[k\]===o\[0\])delete w.ts\[k\];else w.ts\[k\]=o\[0\];Array.prototype.forEach.call(bs.children,function(x){x.setAttribute('aria-pressed',w.ts\[k\]===x.getAttribute('data-v')?'true':'false');});});  
        bs.appendChild(b);  
      });  
      rowT.appendChild(bs);c.appendChild(rowT);  
    });  
    var fp=txtIn(w.p.fp,'mis. cokelat, karamel, asam lembut',200,'kalFp');fp.addEventListener('input',function(){w.p.fp=fp.value;});c.appendChild(fld('Profil rasa (final)',fp));  
    /\* resep final \*/  
    var F=w.fr;  
    c.appendChild(detail('Resep final berbeda dari parameter tes?','kosong \= sama dengan parameter di atas',function(d){  
      function fin(key,label,id){var i=txtIn(F\[key\],'',10,id);i.addEventListener('input',function(){F\[key\]=i.value;});return fld(label,i);}  
      if(kind==='esp'){d.appendChild(h('div',{cls:'row2'},fin('gs','Grinder','kalFGs'),fin('ds','Dose','kalFDs')));d.appendChild(h('div',{cls:'row2'},fin('yl','Yield','kalFYl'),fin('tm','Waktu','kalFTm')));}  
      else{d.appendChild(h('div',{cls:'row2'},fin('gs','Klik','kalFGs'),fin('ds','Kopi','kalFDs')));d.appendChild(h('div',{cls:'row2'},fin('wt','Air','kalFWt'),fin('tp','Suhu','kalFTp')));}  
    },\!\!(F.gs\|\|F.ds\|\|F.yl\|\|F.tm\|\|F.wt\|\|F.tp)));  
    /\* alasan kalibrasi ulang \*/  
    if(recal){  
      c.appendChild(h('p',{cls:'eyebrow',text:'Alasan kalibrasi ulang (wajib)'}));  
      var wy=h('div',{cls:'chips',id:'kalWhy'}),wnBox=h('div',{id:'kalWnBox'});  
      function drawWn(){wnBox.textContent='';if(w.why==='lain'){var wn=txtIn(w.wn\|\|'','tulis alasannya',80,'kalWn');wn.addEventListener('input',function(){w.wn=wn.value;});wnBox.appendChild(fld('Keterangan alasan',wn));}}  
      KB\_WHY.forEach(function(o){  
        var b=h('button',{type:'button','aria-pressed':w.why===o\[0\]?'true':'false','data-why':o\[0\],text:o\[1\]});  
        b.addEventListener('click',function(){w.why=w.why===o\[0\]?'':o\[0\];Array.prototype.forEach.call(wy.children,function(x){x.setAttribute('aria-pressed',w.why===x.getAttribute('data-why')?'true':'false');});drawWn();});  
        wy.appendChild(b);  
      });  
      c.appendChild(wy);c.appendChild(wnBox);drawWn();  
    }  
    /\* status \*/  
    c.appendChild(h('p',{cls:'eyebrow',text:'Status'}));  
    var stc=h('div',{cls:'chips'});  
    \[\['p','PASS'\],\['m','MONITOR'\],\['r','RE-CALIBRATE'\]\].forEach(function(o){  
      var b=h('button',{type:'button','aria-pressed':w.st===o\[0\]?'true':'false','data-st':o\[0\],text:o\[1\]});  
      b.addEventListener('click',function(){w.st=w.st===o\[0\]?'':o\[0\];Array.prototype.forEach.call(stc.children,function(x){x.setAttribute('aria-pressed',w.st===x.getAttribute('data-st')?'true':'false');});});  
      stc.appendChild(b);  
    });  
    c.appendChild(stc);  
    c.appendChild(h('p',{cls:'small muted',text:'PASS: resep siap dipakai. MONITOR: perlu dipantau. RE-CALIBRATE: perlu diatur ulang.'}));  
    var nt=txtArea(w.nt,'Catatan (opsional)',300,'kalNt');nt.addEventListener('input',function(){w.nt=nt.value;});c.appendChild(fld('Catatan',nt));  
    var msg=h('p',{cls:'small',id:'kalMsg',style:'color:var(--miss)'});  
    var sv=h('button',{type:'button',cls:'btn',id:'bKalSave',text:'Kirim laporan kalibrasi'}),no=h('button',{type:'button',cls:'btn quiet',text:'Batal'});  
    sv.addEventListener('click',function(){  
      var miss=\[\];  
      if(\!numTxt(P.gs))miss.push(kind==='esp'?'grinder setting':'klik grinder');  
      if(\!numTxt(P.ds))miss.push(kind==='esp'?'dose':'kopi');  
      if(kind==='fil'&&\!numTxt(P.wt))miss.push('air total');  
      if(kind==='esp'){if(\!numTxt(P.yl))miss.push('yield');if(\!numTxt(P.tm))miss.push('waktu ekstraksi');}  
      if(\!w.st)miss.push('status');  
      if(recal&&\!w.why)miss.push('alasan kalibrasi ulang');  
      if(recal&\&w.why==='lain'&&\!String(w.wn\|\|'').trim())miss.push('keterangan alasan');  
      if(miss.length){msg.textContent='Belum diisi: '+miss.join(', ')+'.';return;}  
      var e1={m:(w.m==='pakai'?'new':(kind==='fil'?'adj':'new')),x:0,st:w.st,b:me.n,uid:me.id,ak:w.ak\|\|'',a:clockT(),rd:w.rd\|\|'',p:cleanFx(P),fr:kalFinal(w,kind),ts:w.ts,nt:w.nt,pr:kind==='fil'?cleanPours(w.pr):\[\]};  
      if(kind==='esp')e1.p.fp=numTxt(w.p.fp);  
      e1.cf={};e1.rc=(en&&\!en.x)?(en.rc\|\|0):0;e1.rh=(en&&\!en.x)?(en.rh\|\|\[\]):\[\];e1.why=(en&&\!en.x)?(en.why\|\|''):'';  
      if(recal){e1.rc=Math.min(9,e1.rc+1);e1.rh=e1.rh.concat(\[{b:en.b,a:en.a,st:en.st,why:w.why,nt:String(w.wn\|\|'').trim().slice(0,200)}\]).slice(-6);e1.why=w.why;}  
      kbSet(D,sh,L.id,e1);calOpen='';calW=null;calCopy=L.id;kalRefresh();  
    });  
    no.addEventListener('click',function(){calOpen='';calW=null;kalRefresh();});  
    var rowB=h('div',{cls:'btnrow'},sv,no);  
    if(kind==='esp'&&\!en){var xb=h('button',{type:'button',cls:'btn quiet',id:'bKalX',text:'Tidak dipakai hari ini'});xb.addEventListener('click',function(){kbSet(D,sh,L.id,{m:'new',x:1,st:'',b:me.n,uid:me.id,ak:'',a:clockT(),rd:'',p:{},fr:{},ts:{},nt:''});calOpen='';calW=null;kalRefresh();});rowB.appendChild(xb);}  
    c.append(msg,rowB);  
    return c;  
  }

  /\* ringkasan kalibrasi satu shift untuk serah terima \*/  
  function kalSummary(D,s){  
    var out={rows:\[\],cur:\[\],st:'',miss:\[\]};  
    var lus=kalLineups(s);  
    lus.forEach(function(L){  
      var en=kbOf(D,s,L.id),latest=kbLatest(L.id);  
      if(en&&\!en.x){  
        var old=kbCur(L.id,D,s);  
        out.rows.push({id:L.id,n:L.n,kind:L.kind,e:en,df:en.m==='pakai'?\[\]:kbDiff(en,old&\&old.e)});  
      }  
    });  
    out.st=worstSt(out.rows.map(function(r){return r.e.st;}));  
    /\* resep yang berlaku untuk shift berikutnya \*/  
    lus.forEach(function(L){  
      var lt=kbLatest(L.id);  
      if(\!lt)return;  
      out.cur.push({id:L.id,n:L.n,kind:L.kind,D:lt.D,sh:lt.sh,e:lt.e});  
    });  
    if(s==='pg')out.miss=kalMissing(D);  
    out.unc=kalUnc(D,s);  
    return out;  
  }  
  function kalSumBlock(body,sm,ho){  
    var any=sm.cur.length\|\|sm.miss.length\|\|(sm.unc&\&sm.unc.length)\|\|(ho&&(ho.gr\|\|ho.mc\|\|ho.bn\|\|ho.qi\|\|ho.pa));  
    if(\!any)return;  
    var wrap=h('div',{id:'hoKal'});  
    wrap.appendChild(h('p',{cls:'eyebrow'},'Kalibrasi dan resep',sm.st?h('span',{cls:stClsK(sm.st),text:'Final status: '+STK\[sm.st\],style:'margin-left:8px'}):null));  
    if(sm.cur.length){  
      var ul=h('ul',{cls:'mlist'});  
      sm.cur.forEach(function(x){  
        var df=\[\];sm.rows.forEach(function(r){if(r.id===x.id)df=r.df;});  
        var st=x.e.st;  
        ul.appendChild(h('li',null,h('span',{cls:'badge'+(st==='r'?' n':''),text:STK\[st\]\|\|'-'}),h('span',null,h('b',{text:x.n+': '}),recLine(x.kind,frOf(x.e)),h('span',{cls:'why',text:SH\[x.sh\].label+' '+fmtShort(x.D)+' · '+(x.e.b\|\|'-')+(df.length?' · berubah: '+df.join(', '):(x.e.m==='pakai'?' · tanpa perubahan':''))+(x.e.nt?' · '+x.e.nt:'')}))));  
      });  
      wrap.appendChild(ul);  
    }  
    if(sm.miss.length)wrap.appendChild(h('p',{cls:'small',style:'color:var(--miss)',text:'Belum dikalibrasi shift ini: '+sm.miss.join(', ')}));  
    if(sm.unc&\&sm.unc.length)wrap.appendChild(h('p',{cls:'small',id:'hoKalUnc',text:'Belum dikonfirmasi staf lain: '+sm.unc.join(', ')}));  
    if(ho){\[\['gr','Kondisi grinder'\],\['mc','Kondisi mesin'\],\['bn','Kondisi beans'\],\['qi','Quality issues'\],\['pa','Pending adjustment'\]\].forEach(function(f){if(ho\[f\[0\]\])wrap.appendChild(h('div',null,h('p',{cls:'eyebrow',text:f\[1\]}),h('p',{cls:'note',text:ho\[f\[0\]\]})));});}  
    body.appendChild(wrap);  
  }

  /\* \================= PEMERIKSA \================= \*/  
  var rView='antre',recDate='',rMonth='';  
  var retOpen={},approveAllArm=false;  
  function canApprove(D,s){  
    if(\!me)return false;if(me.ad)return true;  
    var a=attOf(D,me.id,s);return \!\!(a&&(a.ps==='hb'\|\|a.ps==='hp'));  
  }  
  function pendingApprovals(){  
    if(\!me\|\|\!isHead(me))return \[\];  
    var out=\[\],t=today(),days=\[t,addDays(t,-1)\];  
    days.forEach(function(D){  
      SHIFTS.forEach(function(sh){  
        if(\!canApprove(D,sh.id))return;  
        sessionsFor(D,sh.id).forEach(function(it){  
          if(it.def.tp==='pri'\|\|it.def.tp==='ru'\|\|\!it.ses)return;  
          var st=sstat(it.ses,it.def);  
          if(st==='ajukan')out.push({D:D,sh:sh.id,it:it,kind:'periksa'});  
          else if(me.ad&\&it.ses.ap&\&it.ses.ap.res==='ok'&\&it.ses.ap.self&&\!it.ses.ap.cf)out.push({D:D,sh:sh.id,it:it,kind:'konfirmasi'});  
        });  
      });  
    });  
    /\* permintaan lanjut shift sore \*/  
    days.forEach(function(D){  
      var d=dayOf(D);if(\!d)return;  
      Object.keys(d.att).forEach(function(k){  
        var a=d.att\[k\];  
        if(a.sh\!=='sr'\|\|a.rq\!=='p')return;  
        if(lanjutCan(D,a))out.unshift({D:D,sh:'sr',kind:'lanjut',uid:a.uid,att:a});  
      });  
    });  
    return out;  
  }  
  /\* area yang sudah dikirim staf tapi tidak muncul di antrean orang ini karena belum absen sebagai Head di shift itu \*/  
  function blockedApprovals(){  
    var out=\[\],t=today();  
    if(\!me\|\|\!isHead(me)\|\|me.ad)return out;  
    \[t,addDays(t,-1)\].forEach(function(D){SHIFTS.forEach(function(sh){  
      if(canApprove(D,sh.id))return;  
      var n=0;sessionsFor(D,sh.id).forEach(function(it){if(it.def.tp==='pri'\|\|it.def.tp==='ru'\|\|\!it.ses)return;if(sstat(it.ses,it.def)==='ajukan')n++;});  
      if(n)out.push({D:D,sh:sh.id,n:n});  
    });});  
    return out;  
  }  
  /\* head/admin boleh menyetujui; head tidak boleh menyetujui dirinya kecuali tidak ada head lain yang hadir \*/  
  function lanjutCan(D,a){  
    if(\!me\|\|\!isHead(me))return false;  
    if(a.uid\!==me.id)return true;  
    if(me.ad)return true;  
    return \!presence(D,'pg').concat(presence(D,'sr')).some(function(x){return x.uid\!==me.id&&\!x.b&\&S.staff\[x.uid\]&\&isHead(S.staff\[x.uid\])&&\!S.staff\[x.uid\].ad;});  
  }  
  function seg(items,sel,onPick){  
    var row=h('div',{cls:'seg',role:'group'});  
    items.forEach(function(it){var b=h('button',{type:'button','aria-pressed':it.id===sel?'true':'false',text:it.label});b.addEventListener('click',function(){onPick(it.id);});row.appendChild(b);});  
    return row;  
  }  
  function navRow(eye,title,onPrev,onNext,nextOk){  
    var p=h('button',{type:'button',cls:'round','aria-label':'Sebelumnya',text:'←'}),n=h('button',{type:'button',cls:'round','aria-label':'Berikutnya',text:'→',disabled:nextOk?null:true});  
    p.addEventListener('click',onPrev);n.addEventListener('click',onNext);  
    return h('div',{cls:'calhead'},p,h('div',null,h('p',{cls:'eyebrow',text:eye}),h('h2',{text:title})),n);  
  }  
  function renderPeriksa(){  
    var box=\$('\#periksa');box.textContent='';  
    var views=\[{id:'antre',label:'Antrean'},{id:'hari',label:'Hari'},{id:'minggu',label:'Minggu'},{id:'bulan',label:'Bulan'},{id:'analisa',label:'Analisa'}\];  
    if(me.ad)views.push({id:'orang',label:'Orang'});  
    if(\!recDate)recDate=today();  
    if(\!rMonth)rMonth=monthStart(today());  
    if(rView==='orang'&&\!me.ad)rView='antre';  
    box.appendChild(seg(views,rView,function(id){rView=id;renderPeriksa();}));  
    if(rView==='antre')viewAntre(box);else if(rView==='hari')viewHari(box);else if(rView==='minggu')viewMinggu(box);else if(rView==='bulan')viewBulan(box);else if(rView==='analisa')viewAnalisa(box);else viewOrang(box);  
  }

  /\* \---------- antrean approval \---------- \*/  
  function sesSummary(D,it){  
    var def=it.def,ses=it.ses,c=counts(D,def,it.uid);  
    var wrap=h('div',{cls:'panel',style:'gap:6px'});  
    wrap.appendChild(h('p',{cls:'small',text:'Selesai '+totalLine(c)+' · pemilik '+nameOf(ses.own)+(ses.hp&\&ses.hp.length?' · dibantu '+ses.hp.map(nameOf).join(', '):'')+' · mulai '+ses.a+' · kirim '+ses.sb+(ses.lt?' · TERLAMBAT':'')+(ses.ea?' · DIISI LEBIH AWAL':'')+(ses.rc?' · pernah dikembalikan '+ses.rc+'x':'')}));  
    if(def.ar==='ksr')wrap.appendChild(kasSummary(D,def));  
    if(def.ar\!=='ksr')refillSummary(wrap,D,def);  
    var det=h('details',{cls:'grp'});  
    det.appendChild(h('summary',null,h('span',{cls:'chev'}),h('span',{cls:'gt',text:'Rincian tugas'}),h('span',{cls:'cnt',text:totalLine(c)})));  
    def.tasks.forEach(function(t){  
      var e=enOf(D,def.sh,t,it.uid),s=e?e.s:'';  
      var row=h('div',{cls:'trow st-'+s},h('span',{cls:'cb',style:'cursor:default'},s==='o'?'✓':(s==='n'?'✕':'')),h('div',{cls:'tx'},h('span',{cls:'main',text:t.x}),  
        (s==='n')?h('span',{cls:'meta2',text:'Tidak dikerjakan: '+(e.w\|\|'tanpa alasan')}):null,  
        null));  
      det.appendChild(row);  
    });  
    wrap.appendChild(det);  
    return wrap;  
  }  
  /\* ringkasan kasir untuk head: angka laporan, selisih, supplier \*/  
  function kasSummary(D,def){  
    var k=kcOf(D,def.sh,def.tp),w=h('div',{cls:'kassum'});  
    if(\!k){w.appendChild(h('p',{cls:'small muted',text:'Belum ada isian kasir.'}));return w;}  
    if(def.tp==='bk'){  
      var d=(typeof k.kh==='number')?k.kh-MODAL():null;  
      w.appendChild(h('p',{cls:'small',text:'Kas di laci '+(typeof k.kh==='number'?rp(k.kh):'-')+(d===0?' (pas)':d==null?'':' ('+(d\<0?'kurang ':'lebih ')+rp(Math.abs(d))+')')+' · pecahan '+(k.pk==='ok'?'aman':k.pk==='tukar'?'perlu tukar':'-')+' · baterai '+(k.bt==='ok'?'aman':k.bt==='cas'?'perlu dicas':'-')}));  
    }else{  
      var c=kasCalc(k);  
      w.appendChild(h('p',{cls:'small',text:'Tunai '+rp(c.tn)+' · EDC '+rp(c.ed)+' · QRIS '+rp(c.qr)+' · Settlement '+rp(c.settle)+' · Setoran tunai '+(c.setoran==null?'-':rp(c.setoran))+' · Selisih '+(c.selisih==null?'-':(c.selisih===0?'pas':(c.selisih\<0?'kurang ':'lebih ')+rp(Math.abs(c.selisih))))}));  
      if(k.bl&\&k.bl.length)w.appendChild(h('p',{cls:'small',text:'Pembelian: '+k.bl.map(function(x){return x.n+' '+rp(x.v);}).join(', ')}));  
      SUPS().forEach(function(u){var x=k.sp&\&k.sp\[u.id\];if(x&&(x.s\|\|x.r))w.appendChild(h('p',{cls:'small',text:(u.k\|\|u.n)+' ('+u.n+'): sisa '+(x.s\|\|'-')+(x.r?' · restock datang':'')}));});  
    }  
    if(k.nt)w.appendChild(h('p',{cls:'note',text:'Catatan: '+k.nt}));  
    if(def.tp==='tk'&\&typeof k.tn==='number')kasRevBox(w,D,def,k);  
    return w;  
  }  
  /\* tombol tinjau selisih: head lain atau admin menandai selisih sudah dibaca dan dipahami \*/  
  function kasRevBox(w,D,def,k){  
    var c=kasCalc(k);if(c.selisih==null\|\|c.selisih===0)return;  
    var ok=kasRevOk(k,c),canR=isHead(me),ses=sesOf(D,def.sh+'\|tk\|ksr'),self=\!\!(ses&\&ses.own===me.id&&\!me.ad);  
    var box=h('div',{cls:'kasrev'});  
    if(ok){  
      box.appendChild(h('p',{cls:'small',text:'Sudah ditinjau oleh '+nameOf(k.rb)+' · '+fmtShort(k.rd)+' '+k.ra+(k.rn?' · '+k.rn:'')}));  
      if(canR){var un=h('button',{type:'button',cls:'btn quiet',text:'Batalkan tinjau'});un.addEventListener('click',function(){setKc(D,def.sh,'tk',{rb:'',rd:'',ra:'',rs:'',rn:''});renderAll();});box.appendChild(un);}  
    }else{  
      box.appendChild(h('p',{cls:'small bad',text:'Selisih ini belum ditinjau.'+(k.rb?' Angkanya berubah sejak ditinjau.':'')}));  
      if(canR&\&self)box.appendChild(h('p',{cls:'small muted',text:'Kamu yang menutup kasir ini. Minta head lain atau admin yang meninjau.'}));  
      else if(canR){  
        var ni=h('input',{type:'text',maxlength:'120',placeholder:'Catatan tinjau (boleh kosong)','aria-label':'Catatan tinjau'}),bt=h('button',{type:'button',cls:'btn',text:'Tandai sudah ditinjau'});  
        bt.addEventListener('click',function(){setKc(D,def.sh,'tk',{rb:me.id,rd:today(),ra:clockT(),rs:c.selisih,rn:ni.value.trim().slice(0,120)});renderAll();});  
        box.appendChild(ni);box.appendChild(bt);  
      }  
    }  
    w.appendChild(box);  
  }  
  function refillSummary(wrap,D,def){  
    if(\!itemsOf(def.ar).length\|\|def.tp==='pri'\|\|def.tp==='ru')return;  
    var l=rfList(D,def.sh,def.ar),rc=rcOf(D,def.sh,def.ar,def.tp);  
    wrap.appendChild(h('p',{cls:'small',text:'Refill: '+(l.length?l.map(function(e){return e.n;}).join(', '):'tidak ada yang direfill')+(needRefill(def)?(rc?' · dicek '+nameOf(rc.b)+' '+rc.a:' · BELUM dicek'):'')}));  
  }  
  /\* papan rencana area: siapa berencana memegang area apa \*/  
  function papanCard(){  
    var D=today(),c=h('div',{cls:'card'});c.appendChild(h('h3',{text:'Papan area hari ini'}));  
    var by={},any=false;  
    SHIFTS.forEach(function(sh){presence(D,sh.id).forEach(function(a){if(\!a.pa)return;a.pa.split(',').forEach(function(ar){any=true;(by\[ar\]=by\[ar\]\|\|\[\]).push(nameOf(a.uid)+' ('+sh.label+')');});});});  
    if(\!any){c.appendChild(h('p',{cls:'small muted',text:'Belum ada yang mengisi rencana area saat absen.'}));return c;}  
    var ul=h('ul',{cls:'rank'});  
    AREAS.forEach(function(a){if(by\[a.id\])ul.appendChild(h('li',null,h('span',{text:a.label}),h('b',{text:by\[a.id\].join(', ')})));});  
    c.appendChild(ul);return c;  
  }  
  function viewAntre(box){  
    box.appendChild(papanCard());  
    var kmiss=kalMissing(today());  
    if(kmiss.length)box.appendChild(h('div',{cls:'banner',id:'pKalMiss',text:'Kalibrasi espresso pagi belum diisi: '+kmiss.join(', ')+'.'}));  
    var blk=blockedApprovals();  
    if(blk.length)box.appendChild(h('div',{cls:'banner',id:'pBlocked',text:blk.map(function(x){return x.n+' area menunggu approval di shift '+SH\[x.sh\].label.toLowerCase()+' ('+fmtShort(x.D)+')';}).join('; ')+'. Lo baru bisa menyetujuinya kalau absen sebagai Head Bar atau Head Pengganti di shift itu.'}));  
    var list=pendingApprovals();  
    if(\!list.length){box.appendChild(h('p',{cls:'empty',text:'Nggak ada area yang menunggu. Area yang dikirim staf muncul di sini.'}));}  
    var listA=list.filter(function(p){return p.kind\!=='lanjut';});  
    if(me.ad&\&listA.length\>=2){  
      var all=h('button',{type:'button',cls:approveAllArm?'btn danger':'btn quiet',id:'bApproveAll',text:approveAllArm?'Yakin? Setujui '+listA.length+' area sekarang':'Setujui semua yang menunggu ('+listA.length+')'});  
      all.addEventListener('click',function(){  
        if(\!approveAllArm){approveAllArm=true;renderAll();return;}  
        approveAllArm=false;  
        list.forEach(function(p){  
          if(p.kind==='lanjut')return;  
          var ses=p.it.ses;if(\!ses)return;  
          if(p.kind==='konfirmasi'){var ap=cp(ses.ap);ap.cf=me.n;setSes(p.D,p.it.key,{ap:ap});}  
          else{var mo=ses.own===me.id;setSes(p.D,p.it.key,{ap:{res:'ok',by:me.n,at:clockT(),note:'',self:mo?1:0,cf:mo?me.n:''}});}  
        });  
        renderAll();  
      });  
      box.appendChild(all);  
    }  
    list.forEach(function(p){  
      if(p.kind==='lanjut'){  
        var lc=h('div',{cls:'card',id:'lanjut-'+p.uid});  
        lc.appendChild(h('div',{cls:'who'},h('h3',{text:'Lanjut shift sore: '+nameOf(p.uid)}),h('span',{cls:'chip',text:fmtShort(p.D)}),h('span',{cls:'st ajukan',text:'menunggu'})));  
        var pgA=attOf(p.D,p.uid,'pg');  
        lc.appendChild(h('p',{cls:'small',text:nameOf(p.uid)+' masuk pagi'+(pgA?' jam '+pgA.a:'')+' dan minta lanjut ke shift sore (sampai tutup).'+(p.uid===me.id?' Kamu tidak ada head lain, jadi boleh menyetujui sendiri (ditandai).':'')}));  
        var yes=h('button',{type:'button',cls:'btn','data-lanjut':p.uid,text:'Setujui lanjut'}),no=h('button',{type:'button',cls:'btn danger','data-tolak':p.uid,text:'Tolak'});  
        yes.addEventListener('click',function(){decideLanjut(p.D,p.uid,true,me.n,p.uid===me.id);renderAll();});  
        no.addEventListener('click',function(){decideLanjut(p.D,p.uid,false,me.n,false);renderAll();});  
        lc.appendChild(h('div',{cls:'btnrow'},yes,no));box.appendChild(lc);return;  
      }  
      var D=p.D,it=p.it,def=it.def,ses=it.ses,key=it.key;  
      var card=h('div',{cls:'card'+(p.kind==='konfirmasi'?' ok':'')});  
      card.appendChild(h('div',{cls:'who'},h('h3',{text:areaTitle(def)}),h('span',{cls:'chip',text:'Shift '+SH\[p.sh\].label+' · '+fmtShort(D)}),p.kind==='konfirmasi'?h('span',{cls:'st ajukan',text:'konfirmasi admin'}):null));  
      card.appendChild(sesSummary(D,it));  
      if(p.kind==='konfirmasi'){  
        card.appendChild(h('p',{cls:'small',text:'Diperiksa sendiri oleh '+ses.ap.by+' ('+ses.ap.at+'). Konfirmasi kalau sudah lo cek.'}));  
        var cf=h('button',{type:'button',cls:'btn',text:'Konfirmasi'});  
        cf.addEventListener('click',function(){var ap=cp(ses.ap);ap.cf=me.n;setSes(D,key,{ap:ap});renderAll();});  
        card.appendChild(cf);box.appendChild(card);return;  
      }  
      var mineOwn=ses.own===me.id;  
      if(mineOwn)card.appendChild(h('p',{cls:'small',text:'Area ini lo kerjakan sendiri. Kalau lo setujui, ditandai "diperiksa sendiri"'+(me.ad?'.':' dan dikonfirmasi admin belakangan.')}));  
      var ok=h('button',{type:'button',cls:'btn',text:'Setujui area ini'});  
      ok.addEventListener('click',function(){  
        setSes(D,key,{ap:{res:'ok',by:me.n,at:clockT(),note:'',self:(mineOwn?1:0),cf:(mineOwn&\&me.ad?me.n:'')}});renderAll();  
      });  
      var note=h('textarea',{maxlength:'300',placeholder:'Apa yang kurang? (wajib kalau dikembalikan)',id:'ret-'+key});note.value=retOpen\[key\]\|\|'';  
      note.addEventListener('input',function(){retOpen\[key\]=note.value;});  
      var ret=h('button',{type:'button',cls:'btn danger',text:'Kembalikan'});  
      var msg=h('p',{cls:'small',style:'color:var(--miss)'});  
      ret.addEventListener('click',function(){  
        if(\!note.value.trim()){msg.textContent='Tulis dulu apa yang kurang.';return;}  
        setSes(D,key,{ap:{res:'ret',by:me.n,at:clockT(),note:note.value.trim().slice(0,300),self:0,cf:''},rc:(ses.rc\|\|0)+1,sb:''});  
        delete retOpen\[key\];renderAll();  
      });  
      card.append(h('div',{cls:'btnrow'},ok),h('label',{cls:'f'},'Keterangan kalau ada yang kurang',note),msg,h('div',{cls:'btnrow'},ret));  
      box.appendChild(card);  
    });  
    /\* yang sedang dikerjakan \*/  
    var t=today(),prog=\[\];  
    SHIFTS.forEach(function(sh){if(\!canApprove(t,sh.id))return;sessionsFor(t,sh.id).forEach(function(it){  
      if(it.def.tp==='pri'\|\|it.def.tp==='ru')return;var st=sstat(it.ses,it.def);if(st==='kerja'\|\|st==='kembali')prog.push({sh:sh.id,it:it,st:st});});});  
    if(prog.length){  
      var c=h('div',{cls:'card'});c.appendChild(h('h3',{text:'Sedang dikerjakan atau dikembalikan'}));  
      var ul=h('ul',{cls:'rank'});prog.forEach(function(p){ul.appendChild(h('li',null,h('span',{text:areaTitle(p.it.def)+' · '+SH\[p.sh\].label}),h('b',{text:stLabel(p.st)}),h('small',{text:nameOf(p.it.ses.own)+(p.st==='kembali'&\&p.it.ses.ap?' · '+p.it.ses.ap.note:'')})));});  
      c.appendChild(ul);box.appendChild(c);  
    }  
  }

  /\* \---------- raport harian \---------- \*/  
  function streakCard(){  
    var s=streak(),c=h('div',{cls:'card'});  
    c.appendChild(h('div',{cls:'streak'},h('div',null,h('b',{text:String(s.now)}),h('span',{text:'hari tuntas berturut-turut'})),h('div',null,h('b',{text:String(s.best)}),h('span',{text:'rekor'}))));  
    var row=h('div',{cls:'chips'});  
    AREAS.forEach(function(a){if(a.id==='pri')return;var n=areaStreak(a.id);row.appendChild(h('span',{cls:'chip',text:a.label.replace('Umum: ','')+' '+n}));});  
    c.appendChild(h('p',{cls:'small muted',text:'Hari tuntas \= semua area disetujui dan semua tugas selesai. Telat hanya dicatat di raport. Angka di bawah: streak per area.'}));  
    c.appendChild(row);return c;  
  }  
  function viewHari(box){  
    var t=today();  
    box.appendChild(streakCard());  
    box.appendChild(navRow('Raport harian',fmtYear(recDate),function(){recDate=addDays(recDate,-1);renderPeriksa();},function(){recDate=addDays(recDate,1);renderPeriksa();},recDate\<t));  
    dayReport(box,recDate);  
  }  
  function dayReport(box,D){  
    var pl=planOf(D);  
    if(pl&\&pl.x){box.appendChild(h('p',{cls:'empty',text:'Kedai ditandai libur. Nggak ada yang dihitung.'}));return;}  
    var ds=dayStats(D);  
    if(\!ds.active){box.appendChild(h('p',{cls:'empty',text:'Belum ada data di tanggal ini.'}));return;}  
    box.appendChild(h('div',{cls:'card'},h('div',{cls:'big',text:pctTxt(ds.pct)}),h('p',{cls:'small muted',text:ds.done+' dari '+ds.total+' tugas selesai'+(D===t0()?' (hari ini, sementara)':'')})));  
    SHIFTS.forEach(function(sh){  
      var st=ds.sh\[sh.id\];if(\!st.active)return;  
      var head=headOn(D,sh.id).map(function(a){return nameOf(a.uid);}).join(', ');  
      var card=h('div',{cls:'card'});  
      card.appendChild(h('div',{cls:'who'},h('h3',{text:'Shift '+SH\[sh.id\].label}),h('span',{cls:'chip',text:pctTxt(st.pct)+' · '+st.done+'/'+st.total}),st.late?h('span',{cls:'st late',text:'terlambat '+st.late+'x'}):null,st.early?h('span',{cls:'st ajukan',text:'lebih awal '+st.early+'x'}):null,st.ret?h('span',{cls:'st kembali',text:'dikembalikan '+st.ret+'x'}):null));  
      var hadir=presence(D,sh.id).map(function(a){  
        var ex=\[\];if(a.jk&\&a.jk\!==a.sh&\&JKM\[a.jk\])ex.push(JKM\[a.jk\].label);if(attLate(a))ex.push('telat masuk');if(a.lp)ex.push('lupa pulang');if(a.sf)ex.push('lanjut disetujui sendiri');if(a.au)ex.push('otomatis dari Middle');  
        if(a.rs)ex.push('istirahat '+a.rs+(a.re?'-'+a.re:'')+(a.re&\&restMin(a)\>NN('rd')?' (telat balik)':''));  
        return nameOf(a.uid)+' ('+POS\[a.ps\]+' '+(a.a\|\|'-')+(a.b?'-'+a.b:'')+(ex.length?'; '+ex.join('; '):'')+')';});  
      card.appendChild(h('p',{cls:'small muted',text:'Hadir: '+(hadir.join(', ')\|\|'-')}));  
      var wrap=h('div',{cls:'cmpwrap'}),tb=h('table',{cls:'rp'});  
      tb.appendChild(h('thead',null,h('tr',null,h('th',{text:'Area'}),h('th',{text:'Pemilik'}),h('th',{text:'Mulai-Kirim'}),h('th',{text:'Selesai'}),h('th',{text:'Status'}))));  
      var tbody=h('tbody');  
      st.rows.forEach(function(r){  
        var ses=r.ses,def=r.item.def;  
        tbody.appendChild(h('tr',null,  
          h('td',{text:areaTitle(def)+(def.tp==='pri'?' ('+nameOf(r.item.uid)+')':'')+(r.scored?'':' \*')}),  
          h('td',{text:ses&\&ses.own?nameOf(ses.own)+(ses.hp&\&ses.hp.length?' \+'+ses.hp.map(nameOf).join(','):''):'-'}),  
          h('td',{text:ses&\&ses.a?(ses.a+'-'+(ses.sb\|\|'...')):'-'}),  
          h('td',{text:totalLine(r.c)+(r.c.no?' ('+r.c.no+' tidak)':'')}),  
          h('td',null,h('span',{cls:'st '+r.st,text:stLabel(r.st,def)}),ses&\&ses.lt?h('span',{cls:'st late',text:'telat'}):null,ses&\&ses.ea?h('span',{cls:'st ajukan',text:'lebih awal'}):null,(ses&\&ses.ap&\&ses.ap.res==='ok')?h('small',{text:' oleh '+ses.ap.by+(ses.ap.self?' (sendiri)':'')}):null,(ses&\&ses.ap&\&ses.ap.res==='ret')?h('small',{text:' "'+ses.ap.note+'"'}):null)));  
      });  
      tb.appendChild(tbody);wrap.appendChild(tb);card.appendChild(wrap);  
      /\* tidak dikerjakan \*/  
      var tidak=\[\];  
      st.rows.forEach(function(r){if(\!r.scored)return;r.item.def.tasks.forEach(function(t){  
        var e=enOf(D,sh.id,t,r.item.uid);  
        if(e&\&e.s==='n')tidak.push({t:t,def:r.item.def,why:e.w\|\|'tanpa alasan',who:nameOf(e.b),tag:'tidak'});  
        else if(\!e&\&r.item.def.tp\!=='pri'&\&D\<t0())tidak.push({t:t,def:r.item.def,why:'tidak dicentang',who:r.ses?nameOf(r.ses.own):'-',tag:'belum'});  
      });});  
      if(tidak.length){  
        var ul=h('ul',{cls:'mlist'});  
        tidak.slice(0,30).forEach(function(x){ul.appendChild(h('li',null,h('span',{cls:'badge n',text:x.tag}),h('span',null,x.t.x,h('span',{cls:'why',text:areaTitle(x.def)+' · '+x.who+' · '+x.why}))));});  
        card.appendChild(h('div',null,h('p',{cls:'eyebrow',text:'Tidak dikerjakan atau belum'}),ul));  
        if(tidak.length\>30)card.appendChild(h('p',{cls:'small muted',text:'dan '+(tidak.length-30)+' lainnya'}));  
      }  
      /\* serah terima \*/  
      var d=dayOf(D),ho=d&\&d.ho\[sh.id\];  
      if(ho&&(ho.hd\|\|ho.st\|\|ho.al\|\|ho.ps\|\|ho.gr\|\|ho.mc\|\|ho.bn\|\|ho.qi\|\|ho.pa)){  
        card.appendChild(h('div',null,h('p',{cls:'eyebrow',text:'Serah terima'+(ho.by?' · '+ho.by+(ho.ha?' '+ho.ha.replace(':','.'):''):'')}),h('p',{cls:'note',text:\[ho.hd&&'Head: '+ho.hd,ho.st&&'Stok: '+ho.st,ho.al&&'Alat: '+ho.al,ho.gr&&'Grinder: '+ho.gr,ho.mc&&'Mesin: '+ho.mc,ho.bn&&'Beans: '+ho.bn,ho.qi&&'Quality issues: '+ho.qi,ho.pa&&'Pending adjustment: '+ho.pa,ho.ps&&'Pesan: '+ho.ps\].filter(Boolean).join('\\n')})));  
      }  
      box.appendChild(card);  
    });  
    dayExtras(box,D);  
  }  
  function t0(){return today()}  
  /\* laporan kasir, refill, prepare, dan ronde untuk satu hari \*/  
  function dayExtras(box,D){  
    var d=dayOf(D);if(\!d)return;  
    /\* kasir \*/  
    var kc=h('div',{cls:'card'});kc.appendChild(h('h3',{text:'Kasir'}));var anyK=false;  
    SHIFTS.forEach(function(sh){  
      \['bk','tk'\].forEach(function(tp){  
        var k=kcOf(D,sh.id,tp);if(\!k)return;anyK=true;  
        var ses=sesOf(D,sh.id+'\|'+tp+'\|ksr');  
        kc.appendChild(h('p',{cls:'eyebrow',text:SH\[sh.id\].label+' · '+TH\[tp\].label+(ses&\&ses.own?' · '+nameOf(ses.own):'')}));  
        kc.appendChild(kasSummary(D,{sh:sh.id,tp:tp,ar:'ksr'}));  
        if(tp==='tk'&\&typeof k.tn==='number'){  
          var det=h('details',{cls:'grp'});det.appendChild(h('summary',null,h('span',{cls:'chev'}),h('span',{cls:'gt',text:'Teks laporan'})));  
          det.appendChild(h('textarea',{readonly:true,rows:'10',cls:'prev',text:kasText(D,sh.id,k)}));kc.appendChild(det);  
        }  
      });  
    });  
    if(anyK)box.appendChild(kc);  
    /\* kalibrasi \*/  
    var kl=h('div',{cls:'card',id:'pKalCard'});kl.appendChild(h('h3',{text:'Kalibrasi kopi'}));var anyKl=false;  
    SHIFTS.forEach(function(sh){  
      var sm=kalSummary(D,sh.id);  
      if(\!sm.rows.length&&\!sm.miss.length)return;anyKl=true;  
      kl.appendChild(h('p',{cls:'eyebrow'},SH\[sh.id\].label,sm.st?h('span',{cls:stClsK(sm.st),text:STK\[sm.st\],style:'margin-left:8px'}):null));  
      sm.rows.forEach(function(r){kl.appendChild(h('p',{cls:'small',text:r.n+': '+(r.e.m==='pakai'?'dipakai tanpa ubah · ':'')+recLine(r.kind,frOf(r.e))+' · '+(STK\[r.e.st\]\|\|'-')+' · '+(r.e.b\|\|'-')+(r.e.ak?' (didampingi '+nameOf(r.e.ak)+')':'')+(r.df.length?' · berubah: '+r.df.join(', '):'')}));});  
      if(sm.miss.length)kl.appendChild(h('p',{cls:'small',style:'color:var(--miss)',text:'Belum dikalibrasi: '+sm.miss.join(', ')}));  
    });  
    if(anyKl)box.appendChild(kl);  
    /\* refill \*/  
    var rf=h('div',{cls:'card'});rf.appendChild(h('h3',{text:'Refill perlengkapan'}));var anyR=false;  
    SHIFTS.forEach(function(sh){  
      AREAS.forEach(function(a){  
        var l=rfList(D,sh.id,a.id);if(\!l.length)return;anyR=true;  
        rf.appendChild(h('p',{cls:'small',text:SH\[sh.id\].label+' · '+a.label+': '+l.map(function(e){return e.n+' ('+nameOf(e.b)+' '+e.a+')';}).join(', ')}));  
      });  
    });  
    if(anyR)box.appendChild(rf);  
    /\* prepare \*/  
    var pl=ppList(D,'');  
    var tg=prepTarget(D),td=prepTargetDone(D);  
    if(pl.length\|\|tg.length){  
      var pp=h('div',{cls:'card'});pp.appendChild(h('h3',{text:'Prepare'}));  
      if(tg.length)pp.appendChild(h('p',{cls:'small',text:'Target jam '+PREP\_TARGET.replace(':','.')+': '+td.done+' dari '+td.total+' bahan selesai tepat waktu.'}));  
      var ul=h('ul',{cls:'mlist'});  
      pl.forEach(function(x){var e=x.e;ul.appendChild(h('li',null,h('span',{cls:'badge',text:e.a}),h('span',null,e.n,h('span',{cls:'why',text:e.q+(e.tg?' · produksi '+fmtShort(e.tg):'')+(e.bt?' · batch '+e.bt:'')+' · '+nameOf(e.b)+(e.nt?' · '+e.nt:'')}))));});  
      pp.appendChild(ul);  
      SHIFTS.forEach(function(sh){var pc=pcOf(D,sh.id);if(pc)pp.appendChild(h('p',{cls:'small muted',text:'Stok prepare dicek '+nameOf(pc.b)+' jam '+pc.a+' (shift '+SH\[sh.id\].label+')'}));});  
      box.appendChild(pp);  
    }  
    /\* ronde \*/  
    var rs=ronSlots(D).filter(function(x){return shiftActive(D,x.sh)\|\|x.e;});  
    if(rs.length){  
      var rn=h('div',{cls:'card'});rn.appendChild(h('h3',{text:'Cek Keliling'}));  
      var wrap=h('div',{cls:'cmpwrap'}),tb=h('table',{cls:'rp'});  
      tb.appendChild(h('thead',null,h('tr',null,h('th',{text:'Area'}),h('th',{text:'Jam'}),h('th',{text:'Hasil'}),h('th',{text:'Oleh'}),h('th',{text:'Dibenahi'}))));  
      var tbd=h('tbody');  
      rs.forEach(function(x){  
        var e=x.e;  
        tbd.appendChild(h('tr',null,h('td',{text:AR\[x.ar\].label}),h('td',{text:x.t.replace(':','.')}),  
          h('td',{text:e?(e.r==='ok'?'Rapi':'Temuan: '+e.is.join(', ')+(e.nt?' ('+e.nt+')':'')):(x.st==='missed'?'Terlewat':(x.st==='open'?'Menunggu':'Belum waktunya'))}),  
          h('td',{text:e?nameOf(e.b)+' '+e.a+(e.lt?' (telat)':''):'-'}),  
          h('td',{text:e&\&e.r==='tm'?(e.fx?nameOf(e.fb)+' '+e.fa:'belum'):'-'})));  
      });  
      tb.appendChild(tbd);wrap.appendChild(tb);rn.appendChild(wrap);box.appendChild(rn);  
    }  
  }

  /\* \---------- agregat rentang \---------- \*/  
  function rangeAgg(from,to){  
    var t=today(),a={n:0,closed:0,done:0,total:0,tuntas:0,ret:0,late:0,sh:{pg:{done:0,total:0},sr:{done:0,total:0}},area:{},why:{},retArea:{},days:{}};  
    for(var d=from;d\<=to&\&d\<=t;d=addDays(d,1)){  
      if(\!S.days\[d\])continue;  
      var ds=dayStats(d);a.days\[d\]=ds;  
      if(ds.closed){a.closed++;continue;}  
      if(\!ds.active)continue;  
      a.n++;a.done+=ds.done;a.total+=ds.total;  
      if(dayTuntas(d)===true)a.tuntas++;  
      SHIFTS.forEach(function(sh){  
        var st=ds.sh\[sh.id\];if(\!st.active)return;  
        a.sh\[sh.id\].done+=st.done;a.sh\[sh.id\].total+=st.total;  
        st.rows.forEach(function(r){  
          var def=r.item.def,ar=def.tp==='ru'?'ru':def.ar;  
          if(r.scored){var x=a.area\[ar\]\|\|(a.area\[ar\]={done:0,total:0});x.done+=r.c.done;x.total+=r.c.total;}  
          if(r.ses&\&r.ses.rc){a.ret+=r.ses.rc;a.retArea\[ar\]=(a.retArea\[ar\]\|\|0)+r.ses.rc;}  
          if(r.ses&\&r.ses.lt)a.late++;  
          def.tasks.forEach(function(tk){var e=enOf(d,sh.id,tk,r.item.uid);if(e&\&e.s==='n'){var w=e.w\|\|'tanpa alasan';a.why\[w\]=(a.why\[w\]\|\|0)+1;}});  
        });  
      });  
    }  
    a.pct=a.total?a.done/a.total:null;  
    return a;  
  }  
  function whyList(a,box){  
    var arr=Object.keys(a.why).map(function(k){return {k:k,n:a.why\[k\]};}).sort(function(x,y){return y.n-x.n;});  
    if(\!arr.length){box.appendChild(h('p',{cls:'empty',text:'Belum ada tugas yang tidak dikerjakan.'}));return;}  
    var ul=h('ul',{cls:'rank'});arr.slice(0,6).forEach(function(x){ul.appendChild(h('li',null,h('span',{text:x.k}),h('b',{text:x.n+' kali'})));});box.appendChild(ul);  
  }  
  function tallies(a){  
    return h('div',{cls:'tallies'},h('div',null,h('b',{text:String(a.tuntas)}),h('span',{text:'hari tuntas'})),h('div',null,h('b',{text:String(a.ret)}),h('span',{text:'kali dikembalikan'})),h('div',null,h('b',{text:String(a.late)}),h('span',{text:'terlambat'})));  
  }  
  function areaBars(a,box){  
    var ids=AREAS.map(function(x){return x.id;}).concat(\['ru'\]);  
    var any=false;  
    ids.forEach(function(id){  
      var x=a.area\[id\];if(\!x\|\|\!x.total)return;any=true;  
      var lab=id==='ru'?'Rutin':AR\[id\].label.replace('Umum: ','');  
      box.appendChild(h('div',{cls:'brow'},h('span',{text:lab}),h('span',{cls:'t'},h('i',{style:'width:'+Math.round(x.done/x.total\*100)+'%'})),h('span',{cls:'v',text:x.done+'/'+x.total+' · '+pctTxt(x.done/x.total)})));  
    });  
    if(\!any)box.appendChild(h('p',{cls:'empty',text:'Belum ada data.'}));  
  }

  /\* \---------- mingguan \---------- \*/  
  function viewMinggu(box){  
    var ws=weekStart(recDate),we=addDays(ws,6),t=today();  
    box.appendChild(streakCard());  
    box.appendChild(navRow('Raport mingguan',fmtShort(ws)+' sampai '+fmtShort(we),function(){recDate=addDays(ws,-7);renderPeriksa();},function(){recDate=addDays(ws,7);renderPeriksa();},we\<t));  
    var a=rangeAgg(ws,we);  
    if(\!a.n){box.appendChild(h('p',{cls:'empty',text:a.closed?'Semua hari di minggu ini libur.':'Belum ada data di minggu ini.'}));}  
    else{  
      var s=h('div',{cls:'card'});  
      s.appendChild(h('div',{cls:'big',text:pctTxt(a.pct)}));  
      s.appendChild(h('p',{cls:'small muted',text:a.done+' dari '+a.total+' tugas selesai dalam '+a.n+' hari'+(a.closed?' ('+a.closed+' libur)':'')}));  
      s.appendChild(tallies(a));  
      s.appendChild(h('p',{cls:'small',text:'Pagi '+pctTxt(a.sh.pg.total?a.sh.pg.done/a.sh.pg.total:null)+' · Sore '+pctTxt(a.sh.sr.total?a.sh.sr.done/a.sh.sr.total:null)}));  
      box.appendChild(s);  
      /\* matriks area x hari \*/  
      var part=h('div',{cls:'part'},h('h3',{text:'Area per hari'}));  
      var wrap=h('div',{cls:'cmpwrap'}),tb=h('table',{cls:'mx'});  
      var hr=h('tr',null,h('th',{cls:'rl',text:''}));  
      var days=\[\];for(var i=0;i\<7;i++){var dd=addDays(ws,i);days.push(dd);hr.appendChild(h('th',null,String(HARI\[wday(dd)\]).slice(0,3)+' '+parse(dd).getDate()));}  
      tb.appendChild(h('thead',null,hr));var tbd=h('tbody');  
      AREAS.forEach(function(ar){  
        var tr=h('tr',null,h('td',{cls:'rl',text:ar.label.replace('Umum: ','')}));  
        days.forEach(function(dd){  
          var dn=0,tt=0;  
          if(S.days\[dd\]&\&dd\<=t){var ds=a.days\[dd\];if(ds&\&ds.active)SHIFTS.forEach(function(sh){var st=ds.sh\[sh.id\];if(\!st.active)return;st.rows.forEach(function(r){if(r.item.def.ar===ar.id&\&r.scored){dn+=r.c.done;tt+=r.c.total;}});});}  
          var p=tt?dn/tt:null;  
          tr.appendChild(h('td',{cls:pctCls(p)+(dd\>t?' fut':''),text:p==null?'–':Math.round(p\*100)+'%'}));  
        });  
        tbd.appendChild(tr);  
      });  
      tb.appendChild(tbd);wrap.appendChild(tb);part.appendChild(wrap);box.appendChild(part);  
      var p2=h('div',{cls:'part'},h('h3',{text:'Per area'}));areaBars(a,p2);box.appendChild(p2);  
      var p3=h('div',{cls:'part'},h('h3',{text:'Alasan tidak dikerjakan'}));whyList(a,p3);box.appendChild(p3);  
      var ra=Object.keys(a.retArea);  
      if(ra.length){var p4=h('div',{cls:'part'},h('h3',{text:'Area yang sering dikembalikan'}));var ul=h('ul',{cls:'rank'});ra.sort(function(x,y){return a.retArea\[y\]-a.retArea\[x\];}).forEach(function(k){ul.appendChild(h('li',null,h('span',{text:k==='ru'?'Rutin':AR\[k\].label}),h('b',{text:a.retArea\[k\]+' kali'})));});p4.appendChild(ul);box.appendChild(p4);}  
    }  
    /\* review \*/  
    var rv=S.rv\[ws\]\|\|{pola:'',ubah:'',u:0};  
    var part2=h('div',{cls:'part'},h('h3',{text:'Review minggu ini'}),h('p',{cls:'q',text:'Satu pola yang kelihatan, dan satu perubahan untuk minggu depan.'}));  
    var tp=h('textarea',{maxlength:'600',id:'rvPola',placeholder:'Pola yang kelihatan'}),tu=h('textarea',{maxlength:'400',id:'rvUbah',placeholder:'Satu perubahan minggu depan'});tp.value=rv.pola;tu.value=rv.ubah;  
    var sv=h('button',{type:'button',cls:'btn quiet',text:'Simpan review'}),inf=h('span',{cls:'saved'});  
    sv.addEventListener('click',function(){S.rv\[ws\]={pola:tp.value,ubah:tu.value,u:now()};persist();inf.textContent='Tersimpan';});  
    part2.append(h('label',{cls:'f'},'Pola',tp),h('label',{cls:'f'},'Perubahan',tu),h('div',{cls:'btnrow'},sv,inf));  
    box.appendChild(part2);  
  }

  /\* \---------- bulanan \---------- \*/  
  function viewBulan(box){  
    var ms=rMonth,me2=monthEnd(ms),t=today();  
    box.appendChild(streakCard());  
    box.appendChild(navRow('Raport bulanan',BLNF\[parse(ms).getMonth()\]+' '+parse(ms).getFullYear(),function(){rMonth=addMonths(ms,-1);renderPeriksa();},function(){rMonth=addMonths(ms,1);renderPeriksa();},me2\<t));  
    var a=rangeAgg(ms,me2);  
    if(\!a.n)box.appendChild(h('p',{cls:'empty',text:a.closed?'Semua hari di bulan ini libur.':'Belum ada data di bulan ini.'}));  
    else{  
      var s=h('div',{cls:'card'});s.appendChild(h('div',{cls:'big',text:pctTxt(a.pct)}));  
      s.appendChild(h('p',{cls:'small muted',text:a.done+' dari '+a.total+' tugas selesai dalam '+a.n+' hari'+(a.closed?' ('+a.closed+' libur)':'')}));  
      s.appendChild(tallies(a));  
      s.appendChild(h('p',{cls:'small',text:'Pagi '+pctTxt(a.sh.pg.total?a.sh.pg.done/a.sh.pg.total:null)+' · Sore '+pctTxt(a.sh.sr.total?a.sh.sr.done/a.sh.sr.total:null)}));  
      box.appendChild(s);  
    }  
    var part=h('div',{cls:'part'},h('h3',{text:'Kalender'}));  
    var cal=h('div',{cls:'cal'});\['Sen','Sel','Rab','Kam','Jum','Sab','Min'\].forEach(function(n){cal.appendChild(h('span',{cls:'wd',text:n}));});  
    var first=(wday(ms)+6)%7;for(var i=0;i\<first;i++)cal.appendChild(h('span'));  
    for(var d=ms;d\<=me2;d=addDays(d,1)){  
      (function(dd){  
        var ds=a.days\[dd\],p=ds&\&ds.active&&\!ds.closed?ds.pct:null,fut=dd\>t;  
        var b=h('button',{type:'button',cls:(pctCls(p)\|\|'')+(dd===t?' today':''),disabled:(fut\|\|\!S.days\[dd\])?true:null},h('span',{text:String(parse(dd).getDate())}),h('small',{text:ds&\&ds.closed?'libur':(p==null?'':Math.round(p\*100)+'%')}));  
        b.addEventListener('click',function(){recDate=dd;rView='hari';renderPeriksa();});cal.appendChild(b);  
      })(d);  
    }  
    part.appendChild(cal);box.appendChild(part);  
    var p2=h('div',{cls:'part'},h('h3',{text:'Per area'}));areaBars(a,p2);box.appendChild(p2);  
    var p3=h('div',{cls:'part'},h('h3',{text:'Alasan tidak dikerjakan'}));whyList(a,p3);box.appendChild(p3);  
  }

  /\* \---------- per orang (admin) \---------- \*/  
  function viewOrang(box){  
    var ms=rMonth,me2=monthEnd(ms),t=today();  
    box.appendChild(navRow('Raport per orang',BLNF\[parse(ms).getMonth()\]+' '+parse(ms).getFullYear(),function(){rMonth=addMonths(ms,-1);renderPeriksa();},function(){rMonth=addMonths(ms,1);renderPeriksa();},me2\<t));  
    box.appendChild(h('p',{cls:'small muted',text:'Dibaca sebagai bahan pelatihan dan pembagian tugas, bukan alat menyalahkan.'}));  
    var st={};  
    staffList(true).forEach(function(s){if(s.ad)return;st\[s.id\]={s:s,hadir:0,area:0,bantu:0,selesai:0,ret:0,late:0};});  
    for(var d=ms;d\<=me2&\&d\<=t;d=addDays(d,1)){  
      var day=S.days\[d\];if(\!day)continue;  
      var seen={};Object.keys(day.att).forEach(function(k){var a=day.att\[k\];if(st\[a.uid\]&&\!seen\[a.uid\]&\&attOk(a)){seen\[a.uid\]=1;st\[a.uid\].hadir++;}});  
      Object.keys(day.ses).forEach(function(k){  
        var s=day.ses\[k\];if(\!s.own\|\|\!st\[s.own\])return;  
        if(k.indexOf('\|pri\|')\<0&\&k.indexOf('\|ru\|')\<0){st\[s.own\].area++;st\[s.own\].ret+=s.rc\|\|0;if(s.lt)st\[s.own\].late++;}  
        (s.hp\|\|\[\]).forEach(function(u){if(st\[u\])st\[u\].bantu++;});  
      });  
      Object.keys(day.en).forEach(function(k){var e=day.en\[k\];if(e.s==='o'&\&st\[e.b\])st\[e.b\].selesai++;});  
    }  
    var wrap=h('div',{cls:'cmpwrap'}),tb=h('table',{cls:'rp'});  
    tb.appendChild(h('thead',null,h('tr',null,h('th',{text:'Nama'}),h('th',{text:'Hadir'}),h('th',{text:'Area'}),h('th',{text:'Bantu'}),h('th',{text:'Tugas selesai'}),h('th',{text:'Dikembalikan'}),h('th',{text:'Telat'}))));  
    var tbd=h('tbody');  
    Object.keys(st).map(function(k){return st\[k\];}).forEach(function(x){  
      tbd.appendChild(h('tr',null,h('td',{text:x.s.n}),h('td',{text:String(x.hadir)}),h('td',{text:String(x.area)}),h('td',{text:String(x.bantu)}),h('td',{text:String(x.selesai)}),h('td',{text:String(x.ret)}),h('td',{text:String(x.late)})));  
    });  
    tb.appendChild(tbd);wrap.appendChild(tb);box.appendChild(wrap);  
  }

  /\* \---------- analisa (7 atau 30 hari) \---------- \*/  
  var anRange=7;  
  function topList(map,max){return Object.keys(map).map(function(k){return {k:k,n:map\[k\]};}).sort(function(a,b){return b.n-a.n\|\|(a.k\<b.k?-1:1);}).slice(0,max\|\|6);}  
  function rankBox(title,arr,unit,emptyTxt){  
    var part=h('div',{cls:'part'},h('h3',{text:title}));  
    if(\!arr.length){part.appendChild(h('p',{cls:'empty',text:emptyTxt}));return part;}  
    var ul=h('ul',{cls:'rank'});arr.forEach(function(x){ul.appendChild(h('li',null,h('span',{text:x.k}),h('b',{text:x.n+' '+unit})));});  
    part.appendChild(ul);return part;  
  }  
  function analisaData(from,to){  
    var t=today(),a={days:0,rIssue:{},rArea:{},rHour:{},rDow:{},rTotal:0,rMiss:0,rTemuan:0,rFixN:0,rFixMin:0,rLate:0,  
      rf:{},pp:{},tgDays:0,tgDone:0,tgTotal:0,self:0,selisih:\[\],bads:0};  
    for(var d=from;d\<=to&\&d\<=t;d=addDays(d,1)){  
      var day=S.days\[d\];if(\!day)continue;a.days++;  
      /\* ronde \*/  
      ronSlots(d).forEach(function(x){  
        if(\!shiftActive(d,x.sh)&&\!x.e)return;  
        if(\!x.e){if(x.st==='missed'){a.rTotal++;a.rMiss++;}return;}  
        a.rTotal++;if(x.e.lt)a.rLate++;  
        if(x.e.r==='tm'){  
          a.rTemuan++;  
          x.e.is.forEach(function(i){a.rIssue\[i\]=(a.rIssue\[i\]\|\|0)+1;});  
          if(\!x.e.is.length)a.rIssue\['(tanpa jenis)'\]=(a.rIssue\['(tanpa jenis)'\]\|\|0)+1;  
          var al=AR\[x.ar\].label;a.rArea\[al\]=(a.rArea\[al\]\|\|0)+1;  
          var hr=x.t.slice(0,2)+'.00';a.rHour\[hr\]=(a.rHour\[hr\]\|\|0)+1;  
          var dw=HARI\[wday(d)\];a.rDow\[dw\]=(a.rDow\[dw\]\|\|0)+1;  
          if(x.e.fx&\&x.e.fa&\&x.e.a){a.rFixN++;a.rFixMin+=Math.max(0,bizMin(x.e.fa)-bizMin(x.e.a));}  
        }  
      });  
      /\* refill \*/  
      Object.keys(day.rf).forEach(function(k){var e=day.rf\[k\];if(\!e.s)return;var ar=k.split('\|')\[1\],lab=(AR\[ar\]?AR\[ar\].label:ar)+' · '+e.n;a.rf\[lab\]=(a.rf\[lab\]\|\|0)+1;});  
      /\* prepare \*/  
      ppList(d,'').forEach(function(x){var n=x.e.n\|\|'?';a.pp\[n\]=(a.pp\[n\]\|\|0)+1;});  
      var tg=prepTarget(d);  
      if(tg.length&\&d\<t){var td=prepTargetDone(d);a.tgDays++;a.tgDone+=td.done;a.tgTotal+=td.total;}  
      /\* diperiksa sendiri dan selisih kasir \*/  
      Object.keys(day.ses).forEach(function(k){var s=day.ses\[k\];if(s.ap&\&s.ap.res==='ok'&\&s.ap.self)a.self++;});  
      SHIFTS.forEach(function(sh){var k=kcOf(d,sh.id,'tk');if(k&\&typeof k.fz==='number'&\&typeof k.tn==='number'){var c=kasCalc(k);a.selisih.push({d:d,s:sh.id,v:c.selisih,r:kasRevOk(k,c)});}});  
    }  
    return a;  
  }  
  function viewAnalisa(box){  
    var t=today(),from=addDays(t,-(anRange-1));  
    box.appendChild(seg(\[{id:'7',label:'7 hari'},{id:'30',label:'30 hari'}\],String(anRange),function(id){anRange=+id;renderPeriksa();}));  
    var a=analisaData(from,t);  
    if(\!a.days){box.appendChild(h('p',{cls:'empty',text:'Belum ada data di rentang ini.'}));return;}  
    var top=h('div',{cls:'card'});  
    top.appendChild(h('div',{cls:'tallies'},  
      h('div',null,h('b',{text:String(a.rTemuan)}),h('span',{text:'temuan keliling'})),  
      h('div',null,h('b',{text:String(a.rMiss)}),h('span',{text:'keliling terlewat'})),  
      h('div',null,h('b',{text:a.rFixN?Math.round(a.rFixMin/a.rFixN)+' mnt':'-'}),h('span',{text:'rata-rata dibenahi'}))));  
    top.appendChild(h('p',{cls:'small muted',text:'Dari '+a.rTotal+' cek keliling terjadwal pada '+a.days+' hari yang tercatat'+(a.rLate?', '+a.rLate+' diisi terlambat':'')+'.'}));  
    box.appendChild(top);  
    box.appendChild(rankBox('Temuan keliling paling sering',topList(a.rIssue),'kali','Belum ada temuan.'));  
    box.appendChild(rankBox('Area dengan temuan',topList(a.rArea),'kali','Belum ada temuan.'));  
    box.appendChild(rankBox('Jam rawan',topList(a.rHour),'kali','Belum ada temuan.'));  
    box.appendChild(rankBox('Hari rawan',topList(a.rDow),'kali','Belum ada temuan.'));  
    box.appendChild(rankBox('Refill paling sering',topList(a.rf,8),'kali','Belum ada refill tercatat.'));  
    box.appendChild(rankBox('Prepare paling sering dibuat',topList(a.pp,8),'kali','Belum ada prepare tercatat.'));  
    var tp=h('div',{cls:'part'},h('h3',{text:'Target prepare jam '+PREP\_TARGET.replace(':','.')}));  
    tp.appendChild(h('p',{cls:'small',text:a.tgDays?(a.tgDone+' dari '+a.tgTotal+' bahan selesai tepat waktu pada '+a.tgDays+' hari target.'):'Belum ada hari target yang lewat di rentang ini.'}));  
    box.appendChild(tp);  
    var kp=h('div',{cls:'part'},h('h3',{text:'Selisih kasir'}));  
    var bad=a.selisih.filter(function(x){return x.v\!==0;});  
    if(\!a.selisih.length)kp.appendChild(h('p',{cls:'empty',text:'Belum ada laporan tutup kasir.'}));  
    else{  
      kp.appendChild(h('p',{cls:'small',text:bad.length?(bad.length+' dari '+a.selisih.length+' laporan ada selisih, '+bad.filter(function(x){return x.r;}).length+' sudah ditinjau.'):('Semua '+a.selisih.length+' laporan pas.')}));  
      if(bad.length){var ul=h('ul',{cls:'rank'});bad.slice(0,8).forEach(function(x){ul.appendChild(h('li',null,h('span',{text:fmtShort(x.d)+' · '+SH\[x.s\].label}),h('b',{text:(x.v\<0?'kurang ':'lebih ')+rp(Math.abs(x.v))+(x.r?' · ditinjau':' · belum ditinjau')})));});kp.appendChild(ul);}  
    }  
    box.appendChild(kp);  
    var sf=h('div',{cls:'part'},h('h3',{text:'Area diperiksa sendiri oleh head'}));  
    sf.appendChild(h('p',{cls:'small',text:a.self+' area dalam '+anRange+' hari terakhir.'}));  
    box.appendChild(sf);  
  }

  /\* \================= LAINNYA dan PROFIL (navigasi tiga grup) \=================  
     Lainnya \= semua menu yang bukan tugas harian. Profil \= akun. Isinya hanya jalan pintas ke tab yang sudah ada,  
     jadi tidak ada data baru dan tidak ada fitur yang hilang dari navigasi lama. \*/  
  var LNI={  
    kasir:'\<svg viewBox="0 0 24 24" aria-hidden="true"\>\<path d="M6 3.5h12v17l-2.4-1.6-2.4 1.6-2.4-1.6-2.4 1.6L6 20.5z"/\>\<path d="M9 8.5h6M9 12h6"/\>\</svg\>',  
    px:'\<svg viewBox="0 0 24 24" aria-hidden="true"\>\<circle cx="9" cy="8" r="3.5"/\>\<path d="M2.5 19c.8-3.4 3.4-5 6.5-5s5.700 1.600 6.500 5"/\>\<path d="M16 6.500a3 3 0 0 1 0 5.500M18 14.300c1.800.7 3 2.200 3.500 4.700"/\>\</svg\>',  
    profil:'\<svg viewBox="0 0 24 24" aria-hidden="true"\>\<circle cx="12" cy="8" r="4"/\>\<path d="M4 20c1-4 4-6 8-6s7 2 8 6"/\>\</svg\>',  
    bel:'\<svg viewBox="0 0 24 24" aria-hidden="true"\>\<path d="M12 6.500C10 5 7 4.500 3.500 5v13c3.500-.5 6.500 0 8.500 1.500 2-1.500 5-2 8.500-1.500V5C17 4.500 14 5 12 6.500z"/\>\<path d="M12 6.500v13"/\>\</svg\>'  
  };  
  function lnIcon(k){var s=h('span',{cls:'ln-ic'});s.innerHTML=LNI\[k\]\|\|HI\[k\]\|\|'';return s;}  
  function lnItem(id,title,sub,fn,badge){  
    var b=h('button',{type:'button',cls:'ln-item','data-ln':id,'aria-label':title+(badge?', '+badge+' menunggu':'')},lnIcon(id),h('span',{cls:'ln-t'},h('b',{text:title}),h('small',{text:sub})));  
    if(badge)b.appendChild(h('em',{cls:'ln-bd',text:String(badge)}));  
    b.appendChild(h('span',{cls:'ln-go','aria-hidden':'true',text:'›'}));  
    b.addEventListener('click',function(){fn();window.scrollTo(0,0);});return b;  
  }  
  function lnGroup(box,title,items){  
    var list=items.filter(Boolean);if(\!list.length)return;  
    box.appendChild(h('p',{cls:'small sk-gh ln-gh',text:title}));  
    var card=h('div',{cls:'card ln-card'});list.forEach(function(x){card.appendChild(x);});box.appendChild(card);  
  }  
  function renderLain(){  
    var box=\$('\#lain');box.textContent='';  
    if(absOpen){renderAbsensi(box);return;}  
    var hd=isHd(),adm=\!\!me.ad;  
    var D=today(),kd=lpOpenKd().length;  
    lnGroup(box,'Kerja harian',\[  
      lnItem('abs','Absensi','Jam masuk, jam pulang, dan total jam kerja',function(){absOpen=true;absMonth='';absWho='';absEdit='';renderLain();window.scrollTo(0,0);}),  
      adm?null:lnItem('kasir','Kasir','Buka kasir, tutup kasir, stok jual',function(){showTab('kasir');}),  
      lnItem('kal','Kalibrasi','Espresso dan filter, konfirmasi tim',function(){showTab('kal');},adm?0:(kalUnc(D,kalSh(D)).length\|\|0)),  
      lnItem('kopi','Kopi','Resep, beans, referensi rasa',function(){showTab('kopi');}),  
      lnItem('bel','Belajar kopi','Delapan kartu dasar, plus materi lanjutan kalau sudah dibuka head',function(){showTab('bel');}),  
      lnItem('stok','Prepare dan stok','Sisa stok, pastry, tiramisu, prepare, resep prepare',function(){showTab('stok');}),  
      lnItem('laporan','Buat laporan','Belanja, barang rusak, kendala, restok',function(){showTab('laporan');},kd\|\|0),  
      lnItem('sop','Standar operasional','Resep menu, knowledge produk, SOP teknis',function(){showTab('sop');})  
    \]);  
    if(\!hd)lnGroup(box,'Laporan',\[lnItem('raport','Raport','Ringkasan checklist, kehadiran, kasir',function(){showTab('raport');})\]);  
    if(hd)lnGroup(box,'Pemeriksaan',\[  
      lnItem('periksa','Approval dan pemeriksa',pendingApprovals().length?pendingApprovals().length+' area menunggu approval':'Approval area, lanjut shift, raport per orang',function(){showTab('periksa');},pendingApprovals().length\|\|0),  
      lnItem('px','Raport personal','Pola kerja per orang: absen, cek keliling, kirim approval',function(){showTab('px');})  
    \]);  
    if(adm)lnGroup(box,'Atur sistem',\[  
      lnItem('atur','Perencana','Staf, tugas, jam, isi, QR, data',function(){showTab('atur');}),  
      lnItem('profil','Uji coba sebagai staf','Hanya di layar, tidak disimpan',function(){simEnter('junior');}),  
      lnItem('profil','Uji coba sebagai head','Hanya di layar, tidak disimpan',function(){simEnter('head');})  
    \]);  
    if(hd)lnGroup(box,'Akun',\[lnItem('profil','Profil dan akun','PIN, tema, absen keluar, keluar aplikasi',function(){showTab('profil');})\]);  
  }  
  function renderProfil(){  
    var box=\$('\#profil');box.textContent='';  
    var D=today(),att=myAtt(D,me.id),sh=att.length?pickShift(D):'',a=sh?attOf(D,me.id,sh):null;  
    var c=h('div',{cls:'card',id:'pfCard'});  
    c.appendChild(h('div',{cls:'who'},h('h3',{text:me.n}),h('span',{cls:'chip',text:me.ad?'Admin':LEVEL\[me.lv\]})));  
    c.appendChild(h('p',{cls:'small muted',id:'pfShift',text:me.ad?'Akun admin tidak absen.':(a?('Shift '+SH\[sh\].label+' · '+POS\[a.ps\]+' · masuk '+(a.a\|\|'').replace(':','.')+(a.b?' · sudah keluar '+a.b.replace(':','.'):'')):'Belum absen hari ini.')}));  
    if(a&&\!a.b&&\!me.ad){  
      var out=h('button',{type:'button',cls:'btn ghost',id:'pfOut',text:'Absen keluar'});  
      out.addEventListener('click',function(){goTab('kerja','\#bPulang');});c.appendChild(out);  
    }  
    box.appendChild(c);  
    var ac=h('div',{cls:'card',id:'pfAkun'});  
    ac.appendChild(h('h3',{text:'Akun'}));  
    var th=h('button',{type:'button',cls:'btn quiet',id:'pfTema',text:\$('\#bTheme').textContent});  
    th.addEventListener('click',function(){\$('\#bTheme').click();th.textContent=\$('\#bTheme').textContent;});  
    var pn=h('button',{type:'button',cls:'btn quiet',id:'pfPin',text:'Ganti PIN'});  
    pn.addEventListener('click',function(){\$('\#bPin').click();});  
    var ko=h('button',{type:'button',cls:'btn',id:'pfKeluar',text:'Keluar'});  
    ko.addEventListener('click',function(){\$('\#bOut').click();});  
    ac.appendChild(h('div',{cls:'btnrow'},th,pn));ac.appendChild(ko);  
    box.appendChild(ac);  
    var bd=h('div',{cls:'card',id:'pfBack'});  
    bd.appendChild(h('h3',{text:'Tes tombol Back HP'}));  
    bd.appendChild(h('p',{cls:'small muted',text:'Buka Kasir atau Kalibrasi dari Lainnya, lalu tekan tombol Back HP. Kalau Anda kembali ke Lainnya dan angka "Back diterima" naik satu, Back bekerja. Kalau web langsung tertutup, kirim baris di bawah ini ke Bachtiar.'}));  
    bd.appendChild(h('p',{cls:'small',id:'hDiag',text:''}));  
    box.appendChild(bd);hdiagShow();  
    ptTestCard(box);  
  }

  /\* \================= PERENCANA (admin) \================= \*/  
  var aView='hari',aSub='refill',aDate='',eStaff='',ePin='',eTask='',aTp='op',aAr='bar',effTomorrow=true,addOpen=false,wipeArm=false,pendingImport=null;  
  function renderAtur(){  
    var box=\$('\#atur');box.textContent='';  
    if(\!aDate)aDate=today();  
    box.appendChild(seg(\[{id:'hari',label:'Hari'},{id:'staf',label:'Staf'},{id:'tugas',label:'Tugas'},{id:'isi',label:'Isi'},{id:'jam',label:'Jam'},{id:'qr',label:'QR'},{id:'data',label:'Data'}\],aView,function(id){aView=id;eStaff='';eTask='';addOpen=false;renderAtur();}));  
    if(aView==='hari')aHari(box);else if(aView==='staf')aStaf(box);else if(aView==='tugas')aTugas(box);else if(aView==='isi')aIsi(box);else if(aView==='jam')aJam(box);else if(aView==='qr')aQr(box);else aData(box);  
  }  
  function aHari(box){  
    box.appendChild(h('p',{cls:'small muted',text:'Tugas harian berjalan otomatis tiap hari. Di sini lo cuma mengatur pengecualian: libur atau catatan khusus.'}));  
    box.appendChild(navRow('Pengecualian untuk',fmtYear(aDate),function(){aDate=addDays(aDate,-1);renderAtur();},function(){aDate=addDays(aDate,1);renderAtur();},true));  
    var pl=planOf(aDate)\|\|{x:0,n:''};  
    var chk=h('input',{type:'checkbox',id:'plClosed'});chk.checked=\!\!pl.x;  
    chk.addEventListener('change',function(){setPl(aDate,{x:chk.checked?1:0});renderAtur();});  
    box.appendChild(h('label',{cls:'chk'},chk,h('span',{text:'Kedai libur atau tutup di tanggal ini (nggak dihitung di raport)'})));  
    var ta=h('textarea',{maxlength:'400',id:'plNote',placeholder:'Contoh: stok susu datang jam 9, tamu rombongan jam 4'});ta.value=pl.n\|\|'';  
    var sv=h('button',{type:'button',cls:'btn',text:'Simpan catatan'}),inf=h('span',{cls:'saved'});  
    sv.addEventListener('click',function(){setPl(aDate,{n:ta.value});inf.textContent='Tersimpan';});  
    box.appendChild(h('label',{cls:'f'},'Catatan hari ini (tampil di layar staf)',ta));box.appendChild(h('div',{cls:'btnrow'},sv,inf));  
    var wk=wday(aDate),np=Object.keys(S.tasks).filter(function(id){var t=S.tasks\[id\];return inRange(t,aDate)&\&taskDay(t,aDate);}).length;  
    box.appendChild(h('p',{cls:'small muted',text:'Tugas teknis yang berlaku di '+fmt(aDate)+': '+np+'.'}));  
  }  
  /\* \---------- isi: refill, prepare, ronde, kasir \---------- \*/  
  function lines(txt){return String(txt\|\|'').split('\\n').map(function(x){return x.trim();}).filter(Boolean);}  
  function aIsi(box){  
    box.appendChild(seg(\[{id:'refill',label:'Refill'},{id:'prepare',label:'Prepare'},{id:'ronde',label:'Cek Keliling'},{id:'kasir',label:'Kasir'},{id:'kalib',label:'Kalibrasi'}\],aSub,function(id){aSub=id;renderAtur();}));  
    var inf=h('span',{cls:'saved'});  
    if(aSub==='refill'){  
      box.appendChild(h('p',{cls:'small muted',text:'Perlengkapan non baku yang direfil tiap shift. Satu baris satu item. Area tanpa item tidak perlu "Sudah cek refill".'}));  
      var tas={};  
      \['gst','bar','km','dpr','hlm'\].forEach(function(ar){  
        var ta=h('textarea',{rows:'5','data-ar':ar,id:'rfta-'+ar});ta.value=itemsOf(ar).join('\\n');tas\[ar\]=ta;  
        box.appendChild(h('label',{cls:'f'},AR\[ar\].label,ta));  
      });  
      var sv=h('button',{type:'button',cls:'btn',id:'rfSave',text:'Simpan item refill'});  
      sv.addEventListener('click',function(){  
        var items={};Object.keys(tas).forEach(function(ar){items\[ar\]=lines(tas\[ar\].value);});  
        setCfg({items:items});inf.textContent='Tersimpan';renderAtur();  
      });  
      box.appendChild(h('div',{cls:'btnrow'},sv,inf));  
    }else if(aSub==='prepare'){  
      box.appendChild(h('p',{cls:'small muted',text:'Daftar bahan stok kulkas prepare dan bahan tambahan. Isi minimum tiap bahan supaya shift berikutnya tahu apa yang perlu dibuat. Pilih hari target bila bahan prepare punya target jam 10.00 di hari tertentu.'}));  
      prepEditor(box,function(){renderAtur();});  
    }else if(aSub==='kalib'){  
      box.appendChild(h('p',{cls:'small muted',text:'Setiap kalibrasi espresso atau filter yang dikirim bisa dikonfirmasi staf lain di shift itu (rasa pas atau ada catatan). Konfirmasi tidak menghalangi kopi dibuat. Kalau "Wajib konfirmasi" dinyalakan, kalibrasi yang belum dikonfirmasi tampil sebagai perlu perhatian di Beranda, serah terima, dan Raport.'}));  
      var wkv=\!\!(S.cfg&\&S.cfg.wk);  
      var wr=h('div',{cls:'chips',id:'wkChips'});  
      \[\[0,'Konfirmasi tidak wajib'\],\[1,'Wajib konfirmasi'\]\].forEach(function(o){  
        var b=h('button',{type:'button','aria-pressed':(wkv?1:0)===o\[0\]?'true':'false','data-wk':String(o\[0\]),text:o\[1\]});  
        b.addEventListener('click',function(){setCfg({wk:o\[0\]});renderAtur();});wr.appendChild(b);  
      });  
      box.appendChild(wr);  
    }else if(aSub==='ronde'){  
      box.appendChild(h('p',{cls:'small muted',text:'Jam Cek Keliling dipakai bersama semua area. Centang area mana yang ikut tiap jam. Bar khusus head, tanpa jam tetap, cukup tentukan minimal cek per shift. Jenis temuan satu baris satu.'}));  
      var KA=\['gst','km','dpr','hlm'\],sel={},forms={};  
      var allT=\[\];  
      KA.forEach(function(ar){var r=ronOf(ar);sel\[ar\]={};if(r)r.t.forEach(function(t){sel\[ar\]\[t\]=1;if(allT.indexOf(t)\<0)allT.push(t);});});  
      allT.sort();  
      var parseT=function(v){var out=\[\];String(v).split(/\[,;\\s\]+/).forEach(function(x){var m=/^(\\d{1,2})\[:.\](\\d{2})\$/.exec(x.trim());if(\!m\|\|+m\[1\]\>23\|\|+m\[2\]\>59)return;var t=pad(+m\[1\])+':'+m\[2\];if(out.indexOf(t)\<0)out.push(t);});return out.sort();};  
      var kt=h('input',{type:'text',id:'kelT',placeholder:'09:00, 11:00, 17:00, 20:00'});kt.value=allT.join(', ');  
      var tbl=h('div',{cls:'card',id:'kelMatrix'});  
      var cur=allT.slice();  
      function drawM(){  
        tbl.textContent='';  
        tbl.appendChild(h('h3',{text:'Jadwal per area'}));  
        KA.forEach(function(ar){  
          var row=h('div',{cls:'who'},h('b',{text:AR\[ar\].label}));  
          var chips=h('div',{cls:'chips'});  
          cur.forEach(function(t){  
            var on=\!\!sel\[ar\]\[t\],b=h('button',{type:'button',id:'kc-'+ar+'-'+t.replace(':',''),'aria-pressed':on?'true':'false',text:t.replace(':','.')});  
            b.addEventListener('click',function(){if(sel\[ar\]\[t\])delete sel\[ar\]\[t\];else sel\[ar\]\[t\]=1;b.setAttribute('aria-pressed',sel\[ar\]\[t\]?'true':'false');});  
            chips.appendChild(b);  
          });  
          if(\!cur.length)chips.appendChild(h('span',{cls:'small muted',text:'Isi daftar jam di atas dulu.'}));  
          tbl.appendChild(row);tbl.appendChild(chips);  
        });  
      }  
      var ap=h('button',{type:'button',cls:'btn quiet',id:'kelApply',text:'Perbarui tabel'});  
      ap.addEventListener('click',function(){cur=parseT(kt.value);kt.value=cur.join(', ');drawM();});  
      box.appendChild(h('div',{cls:'card'},h('label',{cls:'f'},'Daftar jam Cek Keliling',kt),ap));  
      drawM();box.appendChild(tbl);  
      KA.concat(\['bar'\]).forEach(function(ar){  
        var r=ronOf(ar)\|\|{t:\[\],hd:0,mn:0,is:\[\]};  
        var card=h('div',{cls:'card'});card.appendChild(h('h3',{text:(ar==='bar'?'Bar (khusus head)':AR\[ar\].label)+' · jenis temuan'}));  
        var ta=h('textarea',{rows:'5',id:'rnI-'+ar});ta.value=r.is.join('\\n');  
        var mn=null;  
        if(ar==='bar'){mn=h('input',{type:'number',id:'rnMn',min:'0',max:'9',value:String(r.mn\|\|2)});card.appendChild(h('label',{cls:'f'},'Minimal cek per shift',mn));}  
        card.appendChild(h('label',{cls:'f'},'Jenis temuan',ta));  
        forms\[ar\]={ta:ta,mn:mn};box.appendChild(card);  
      });  
      var sv3=h('button',{type:'button',cls:'btn',id:'rnSave',text:'Simpan Cek Keliling'}),inf3=h('span',{cls:'saved'});  
      sv3.addEventListener('click',function(){  
        var ron={};  
        KA.forEach(function(ar){ron\[ar\]={t:cur.filter(function(t){return sel\[ar\]\[t\];}),hd:0,mn:0,is:lines(forms\[ar\].ta.value)};});  
        ron.bar={t:\[\],hd:1,mn:Math.max(0,Math.min(9,Math.round(+forms.bar.mn.value)\|\|0)),is:lines(forms.bar.ta.value)};  
        setCfg({ron:ron});inf3.textContent='Tersimpan';renderAtur();  
      });  
      box.appendChild(h('div',{cls:'btnrow'},sv3,inf3));  
    }else{  
      box.appendChild(h('p',{cls:'small muted',text:'Modal kas per shift dan supplier yang dipantau restocknya (interval dalam hari).'}));  
      var mk=h('input',{type:'text',inputmode:'numeric',id:'kmMk'});mk.value=String(MODAL());  
      box.appendChild(h('label',{cls:'f'},'Modal kasir (Rp)',mk));  
      var sups=SUPS().map(function(u){return {id:u.id,n:u.n,k:u.k,iv:u.iv,mn:(typeof u.mn==='number'?u.mn:4),un:u.un\|\|'pcs',jn:(u.jn\|\|\[\]).slice(),hg:u.hg\|\|0,hj:u.hj\|\|{},iq:u.iq\|\|0};});  
      var wr=h('div',{cls:'panel',style:'gap:10px'});  
      function draw2(){  
        wr.textContent='';  
        sups.forEach(function(u,i){  
          var card=h('div',{cls:'card'});  
          var n=h('input',{type:'text',maxlength:'30',value:u.n,'data-sn':String(i)}),k=h('input',{type:'text',maxlength:'20',value:u.k,'data-sk':String(i)}),iv=h('input',{type:'text',inputmode:'numeric',maxlength:'2',value:String(u.iv),'data-si':String(i)});  
          var mnI=h('input',{type:'text',inputmode:'numeric',maxlength:'2',value:String(u.mn),'data-sm':String(i)}),jnI=h('input',{type:'text',maxlength:'300',value:(u.jn\|\|\[\]).join(', '),placeholder:'kosongkan kalau cukup satu angka','data-sj':String(i)});  
          n.addEventListener('input',function(){u.n=n.value;});k.addEventListener('input',function(){u.k=k.value;});iv.addEventListener('input',function(){u.iv=+iv.value.replace(/\\D/g,'')\|\|4;});  
          mnI.addEventListener('input',function(){var v=mnI.value.replace(/\\D/g,'');u.mn=v===''?4:+v;});jnI.addEventListener('input',function(){u.jn=jnI.value.split(',').map(function(q){return q.trim();}).filter(Boolean);});  
          var iqI=h('input',{type:'text',inputmode:'numeric',maxlength:'3',value:u.iq?String(u.iq):'',placeholder:'kosongkan kalau tidak tetap','data-sq':String(i)});iqI.addEventListener('input',function(){var v=iqI.value.replace(/\\D/g,'');u.iq=v===''?0:+v;});  
          var rm=h('button',{type:'button',cls:'btn quiet',text:'Hapus supplier'});rm.addEventListener('click',function(){sups.splice(i,1);draw2();});  
          card.append(h('label',{cls:'f'},'Nama supplier',n),h('label',{cls:'f'},'Jenis barang (mis. Pastry)',k),h('label',{cls:'f'},'Restock tiap berapa hari',iv),h('label',{cls:'f'},'Menipis kalau sisa di bawah (jumlah total)',mnI),h('label',{cls:'f'},'Isi per kirim ('+(u.un\|\|'pcs')+'), dipakai sebagai isian cepat saat restock',iqI),h('label',{cls:'f'},'Rincian jenis, pisahkan koma (mis. pastry per jenis)',jnI),rm);wr.appendChild(card);  
        });  
      }  
      draw2();box.appendChild(wr);  
      var ad2=h('button',{type:'button',cls:'btn ghost',id:'supAdd',text:'+ Tambah supplier'});ad2.addEventListener('click',function(){sups.push({id:'s'+idn(),n:'',k:'',iv:4,mn:4,un:'pcs',jn:\[\]});draw2();});  
      var sv4=h('button',{type:'button',cls:'btn',id:'kmSave',text:'Simpan kasir'});  
      sv4.addEventListener('click',function(){  
        var m=money(mk.value.replace(/\\D/g,''));  
        setCfg({mk:m\|\|500000,sup:sups.filter(function(u){return u.n.trim();}).map(function(u){return {id:u.id,n:u.n.trim(),k:(u.k\|\|'').trim(),iv:u.iv,mn:u.mn,un:u.un,jn:u.jn,hg:u.hg\|\|0,hj:u.hj\|\|{},iq:u.iq\|\|0};})});  
        inf.textContent='Tersimpan';renderAtur();  
      });  
      box.appendChild(h('div',{cls:'btnrow'},ad2));box.appendChild(h('div',{cls:'btnrow'},sv4,inf));  
    }  
  }  
  function otherAdmins(id){return Object.keys(S.staff).filter(function(k){return k\!==id&\&S.staff\[k\].ad&&\!S.staff\[k\].off;}).length;}  
  function aStaf(box){  
    box.appendChild(h('p',{cls:'small muted',text:'PIN awal diisi admin berupa angka 4 sampai 8 digit. Staf wajib mengganti ke PIN angka sendiri saat login pertama. "Boleh head pengganti" untuk senior yang bisa naik jadi head kalau nggak ada head di shift itu.'}));  
    var list=staffList(true);  
    list.forEach(function(s){  
      var card=h('div',{cls:'card'+(s.off?' warn':'')});  
      if(eStaff===s.id){  
        var n=h('input',{type:'text',value:s.n,maxlength:'40'}),lv=h('select',null);  
        Object.keys(LEVEL).forEach(function(k){var o=h('option',{value:k,text:LEVEL\[k\]});if(k===s.lv)o.selected=true;lv.appendChild(o);});  
        var hd=h('input',{type:'checkbox'});hd.checked=\!\!s.hd;var ad=h('input',{type:'checkbox'});ad.checked=\!\!s.ad;var lm=h('input',{type:'checkbox',id:'stLm'});lm.checked=\!\!s.lm;  
        card.append(h('label',{cls:'f'},'Nama',n),h('label',{cls:'f'},'Level',lv),h('label',{cls:'chk'},hd,h('span',{text:'Boleh jadi head pengganti'})),h('label',{cls:'chk'},ad,h('span',{text:'Admin'})),h('label',{cls:'chk'},lm,h('span',{text:'Buka materi lanjutan (Level 2 dan 3)'})));  
        var ok=h('button',{type:'button',cls:'btn',text:'Simpan'}),no=h('button',{type:'button',cls:'btn quiet',text:'Batal'});  
        ok.addEventListener('click',function(){var nn=n.value.trim();if(\!nn){n.focus();return;}if(s.ad&&\!ad.checked&&\!otherAdmins(s.id)){showBanner('Harus ada minimal satu admin. Jadikan orang lain admin dulu.');return;}var c=cp(s);c.n=nn.slice(0,40);c.lv=lv.value;c.hd=hd.checked?1:0;c.ad=ad.checked?1:0;if(lm.checked)c.lm=1;else delete c.lm;c.u=now();S.staff\[s.id\]=c;persist();eStaff='';renderAll();});  
        no.addEventListener('click',function(){eStaff='';renderAtur();});  
        card.appendChild(h('div',{cls:'btnrow'},ok,no));  
      }else{  
        card.appendChild(h('div',{cls:'who'},h('b',{text:s.n}),h('span',{cls:'chip',text:LEVEL\[s.lv\]}),s.ad?h('span',{cls:'chip',text:'Admin'}):null,s.hd?h('span',{cls:'chip',text:'Head pengganti'}):null,s.lm?h('span',{cls:'chip',text:'Materi lanjutan'}):null,s.off?h('span',{cls:'st late',text:'nonaktif'}):null,s.pc?null:h('span',{cls:'st',text:'belum ganti PIN'})));  
        var b1=h('button',{type:'button',cls:'btn quiet',text:'Ubah'}),b2=h('button',{type:'button',cls:'btn quiet',text:'Reset PIN'}),b3=h('button',{type:'button',cls:'btn quiet',text:s.off?'Aktifkan':'Nonaktifkan'});  
        b1.addEventListener('click',function(){eStaff=s.id;renderAtur();});  
        b2.addEventListener('click',function(){ePin=(ePin===s.id?'':s.id);renderAtur();});  
        b3.addEventListener('click',function(){if(\!s.off&&(s.id===(me&\&me.id)\|\|(s.ad&&\!otherAdmins(s.id)))){showBanner('Akun ini nggak bisa dinonaktifkan: akun yang sedang dipakai atau satu-satunya admin.');return;}var c=cp(s);c.off=s.off?0:1;c.u=now();S.staff\[s.id\]=c;persist();renderAll();});  
        card.appendChild(h('div',{cls:'btnrow'},b1,b2,b3));  
        if(ePin===s.id){  
          var pi=h('input',{type:'text',inputmode:'numeric',maxlength:'8',placeholder:'PIN awal (4 sampai 8 angka)','data-pin-awal':s.id,autocomplete:'off'});  
          var pm=h('p',{cls:'small',style:'color:var(--miss)'});  
          var ps=h('button',{type:'button',cls:'btn','data-pin-save':s.id,text:'Simpan PIN awal'}),pn=h('button',{type:'button',cls:'btn quiet',text:'Batal'});  
          ps.addEventListener('click',function(){  
            if(\!/^\\d{4,8}\$/.test(pi.value)){pm.textContent='PIN awal harus angka saja, 4 sampai 8 digit.';return;}  
            var c=cp(s);pinSet(c,pi.value,0);c.u=now();S.staff\[s.id\]=c;persist();ePin='';renderAtur();  
          });  
          pn.addEventListener('click',function(){ePin='';renderAtur();});  
          card.appendChild(h('div',{cls:'edit'},h('label',{cls:'f'},'PIN awal baru untuk '+s.n,pi),pm,h('div',{cls:'btnrow'},ps,pn)));  
        }  
      }  
      box.appendChild(card);  
    });  
    var add=h('div',{cls:'card'});  
    var nn=h('input',{type:'text',placeholder:'Nama staf baru',maxlength:'40',id:'stName'}),lv2=h('select',{id:'stLv'});  
    Object.keys(LEVEL).forEach(function(k){lv2.appendChild(h('option',{value:k,text:LEVEL\[k\]}));});lv2.value='junior';  
    var ab=h('button',{type:'button',cls:'btn',text:'Tambah staf',id:'stAdd'});  
    var np=h('input',{type:'text',inputmode:'numeric',maxlength:'8',placeholder:'PIN awal (4 sampai 8 angka)',id:'stPin',autocomplete:'off'});  
    var nm=h('p',{cls:'small',id:'stPinMsg',style:'color:var(--miss)'});  
    ab.addEventListener('click',function(){  
      var n=nn.value.trim().slice(0,40);if(\!n){nn.focus();return;}  
      if(\!/^\\d{4,8}\$/.test(np.value)){nm.textContent='PIN awal harus angka saja, 4 sampai 8 digit.';return;}  
      var id='u-'+n.toLowerCase().replace(/\[^a-z0-9\]/g,'');if(id==='u-')id='u-'+Date.now().toString(36);  
      if(S.staff\[id\]&&\!S.staff\[id\].off){nn.value='';nn.placeholder='Nama itu sudah ada';return;}  
      var o=list.length?list\[list.length-1\].o+10:10;  
      S.staff\[id\]=pinSet({id:id,n:n,lv:lv2.value,ad:0,hd:0,pin:'',pk:'',pc:0,off:0,o:o,u:now()},np.value,0);persist();renderAtur();  
    });  
    add.append(h('h3',{text:'Tambah staf'}),nn,lv2,np,nm,ab);box.appendChild(add);  
  }

  function activeTaskList(tp,ar,D){  
    return Object.keys(S.tasks).map(function(id){return S.tasks\[id\];}).filter(function(t){return t.tp===tp&\&t.ar===ar&\&inRange(t,D);}).sort(byO);  
  }  
  function aTugas(box){  
    var eff=effTomorrow?addDays(today(),1):today();  
    if(goneMsg){box.appendChild(h('div',{cls:'banner info',id:'goneMsg',text:goneMsg}));goneMsg='';}  
    box.appendChild(h('p',{cls:'small muted',text:'Perubahan daftar tugas berlaku mulai tanggal yang dipilih. Riwayat hari lalu nggak berubah.'}));  
    var effSel=h('select',{id:'effSel'});\[\['besok','Berlaku mulai besok'\],\['hari','Berlaku mulai hari ini'\]\].forEach(function(x){var o=h('option',{value:x\[0\],text:x\[1\]});effSel.appendChild(o);});  
    effSel.value=effTomorrow?'besok':'hari';effSel.addEventListener('change',function(){effTomorrow=effSel.value==='besok';renderAtur();});  
    box.appendChild(effSel);  
    aGabAll(box,eff);  
    var tpSel=h('select',{id:'tpSel'});TAHAP.filter(function(x){return x.id\!=='pri'&\&x.id\!=='ru';}).forEach(function(x){tpSel.appendChild(h('option',{value:x.id,text:x.label}));});  
    var arSel=h('select',{id:'arSel'});AREAS.forEach(function(x){arSel.appendChild(h('option',{value:x.id,text:x.label}));});  
    tpSel.value=(aTp==='pri'\|\|aTp==='ru')?'op':aTp;arSel.value=aAr;  
    tpSel.addEventListener('change',function(){aTp=tpSel.value;renderAtur();});arSel.addEventListener('change',function(){aAr=arSel.value;renderAtur();});  
    box.appendChild(h('div',{cls:'row2'},h('label',{cls:'f'},'Tahap',tpSel),h('label',{cls:'f'},'Area',arSel)));  
    box.appendChild(h('p',{cls:'small muted',text:'Tugas head (Rutin) bisa dibuka dengan memilih area apa pun lalu tahap Rutin lewat tambah tugas di bawah.'}));  
    aGab(box,eff);  
    var tps=\[aTp\];var list=\[\];  
    tps.forEach(function(tp){list=list.concat(activeTaskList(tp,aAr,today()));});  
        var ru=activeTaskList('ru',aAr,today());  
    if(\!list.length)box.appendChild(h('p',{cls:'empty',text:'Belum ada tugas di '+TH\[aTp\].label+' · '+AR\[aAr\].label+'.'}));  
    list.forEach(function(t){box.appendChild(taskCard(t,eff));});  
    box.appendChild(h('p',{cls:'small muted',text:ru.length?('Area ini juga punya '+ru.length+' tugas Rutin (head). Pilih tahap lalu edit lewat tombol di bawah.'):''}));  
    if(ru.length){var rb=h('button',{type:'button',cls:'btn quiet',text:'Lihat tugas Rutin area ini'});rb.addEventListener('click',function(){aTp='ru';renderAtur();});box.appendChild(rb);}  
    aGone(box);  
    if(addOpen)box.appendChild(taskForm(null,eff));  
    else{var ab=h('button',{type:'button',cls:'btn ghost',text:'+ Tambah tugas di sini',id:'bAddTask'});ab.addEventListener('click',function(){addOpen=true;renderAtur();});box.appendChild(ab);}  
  }  
  /\* \---------- Gabung tugas (Paket G1) \---------- \*/  
  /\* Draf gabungan yang disetujui. Tiap blok 'tahap\|area': g \= daftar \[nama tugas gabungan, teks tugas bawaan dipisah \|\], r \= tugas yang pindah ke papan Refill, s \= tugas yang pindah ke SOP. Tugas bawaan yang tidak disebut tetap seperti semula. Tugas dikenali dari teksnya, jadi tugas yang sudah diubah atau dihapus di data kedai dilewati. Rutin (head), Pribadi, Buka kasir, dan Tutup kasir tidak disentuh. \*/  
  var GAB={  
    'op\|bar':{g:\[\['Nyalakan saklar dan PCB bar','Saklar 1 dan 4 ON\|Saklar 2 dan 3 ON jika mendung atau mulai gelap\|PCB 2 dan 3 ON\|PCB 4, 5, dan 7 ON'\],\['AC 18°C, kipas full','Ambil remote AC dari laci bar no. 2\|AC 18°C, kipas full, remote kembali ke laci'\],\['Boiler dan steam wand siap','Isi boiler espresso\|Panaskan boiler\|Knop steam wand tertutup'\],\['Kalibrasi espresso dan grinder, catat di log','Kalibrasi espresso dan grinder\|Catat hasil kalibrasi di log harian'\],\['Musik bar ON, playlist sesuai waktu','Musik bar ON\|Playlist dan volume sesuai waktu (Pagi)'\],\['Lap meja bar, showcase, kulkas, mesin','Lap meja bar depan dan belakang\|Bersihkan remah di showcase pastry\|Lap kaca showcase dalam dan luar\|Showcase, body kulkas, mesin espresso, grinder bersih'\],\['Set up bar belakang','Set up bar belakang\|Siapkan 2 gelas takar\|Knockbox terpasang trash bag\|Set up 2 porong di barmat\|Set up lap kerja sesuai warna'\],\['Set up mesin dan timbangan','Pasang gasket group dan screen shower\|Timbangan terpasang'\],\['Set up meja bar depan','Set up meja bar depan\|Kursi depan bar sejajar dari kanan ke kiri'\],\['Tempat sampah bar terpasang trash bag','Tempat sampah bar terpasang trash bag\|Kantong plastik terpasang di sampah bar'\],\['Cek sticky note, prepare bahan sesuai resep','Cek sticky note prepare dari closing kemarin\|Prepare bahan baku sesuai resep'\],\['Cek kertas nota, baterai timbangan, kabel ties, chemical','Cek kertas nota, baterai timbangan, kabel ties\|Cek chemical'\],\['Gelas siap: atas mesin dan freezer','Tata gelas di atas mesin sesuai layout\|Gelas di atas mesin sesuai standar\|Gelas di freezer'\],\['Set up manual brew','Set up manual brew\|Kettle elektrik penuh dan air panas stabil\|Display beans manual brew\|Rak mini perkakas manual brew bersih'\],\['Alat pastry siap','Lap baking rack tray, set up pastry sesuai label\|Alat pastry siap'\]\],r:\['Refill straw dan tisu kotak bar jika sisa setengah','Refill tisu, straw panjang dan pendek, cup dan tutup','Refill gula sachet dan dried fruit','Refill kebutuhan croissant','Refill air','Refill beans'\],s:\['PCB 6 ON hanya saat menyiram tanaman'\]},  
    'op\|gst':{g:\[\['Nyalakan lampu, kipas, dan musik guest area','Musik guest area ON\|Saklar lampu depan bar dan samping joglo\|Saklar joglo dan lampu tembak\|Nyalakan kipas 1-4'\],\['Lap meja dan kursi, sapu guest area dan joglo','Lap meja dan kursi guest area\|Sapu dari pojok depan bar sampai kanan bar\|Sapu joglo dari depan ke belakang'\],\['Angkut puntung, sapu depan kamar mandi, bersihkan sarang laba-laba','Angkut puntung rokok dan plastik\|Sapu depan kamar mandi 1 dan sudut kamar mandi 2\|Bersihkan sarang laba-laba'\],\['Set up meja a-b-c dan atas 1-4','Geser set up a-b-c dan atas 1-4, sapu, tata ulang\|Set up a, b, c\|Set up atas 4 ke 1'\],\['Set up bawah 1-4 dan F1-F5','Set up bawah 1-4\|Set up F1-F5'\],\['Set up Side Bar, cek kerapian, layout sesuai standar','Set up Side Bar 1 dan 2\|Cek ulang kerapian dari sudut ke sudut\|Layout stasiun dan guest area sesuai standar'\],\['Cek wastafel 2 dan kantong sampah terpasang','Cek wastafel 2 (guest area)\|Kantong plastik terpasang di sampah guest area'\]\],r:\['Refill non-baku guest area'\]},  
    'op\|km':{g:\[\['Nyalakan lampu kamar mandi dan mushola','Nyalakan lampu kamar mandi\|Saklar lampu mushola'\],\['Cek air bak, kapur barus, dan stella','Cek air bak\|Cek kapur barus dan stella'\],\['Cek sampah, tisu, sabun, dan wastafel 1','Cek tempat sampah\|Cek tisu dan sabun\|Cek wastafel 1 (dekat kamar mandi)\|Kantong plastik terpasang di sampah kamar mandi'\],\['Siram area kotor dan closet, bersihkan sarang laba-laba','Siram area kotor dan closet berbau\|Bersihkan sarang laba-laba di dalam'\]\]},  
    'op\|dpr':{g:\[\['Set up alat, bumbu, dan piring saus','Set up alat dapur\|Set up bumbu dapur\|Tata piring saus di atas microwave, cup saus, plate saji'\],\['Cek stok chiller snack dan es batu','Cek stok chiller snack\|Cek es batu chiller'\]\],r:\['Refill saus dan mayonnaise','Refill bumbu pepakan, gula halus churros, parsley','Cek tisu lipat snack'\]},  
    'op\|hlm':{g:\[\['Sapu halaman, angkut sampah, cek tempat sampah besar','Sapu halaman dengan sapu lidi\|Angkut sampah, cek ulang sisa daun\|Cek tempat sampah besar\|Area depan kantor dan depan kamar mandi tersapu'\],\['Gulung olor dan rapikan selang','Gulung olor rapi, kembalikan ke tempatnya\|Rapikan selang'\],\['Nyalakan pompa (PCB 6), siram pot dan pohon mangga','Nyalakan PCB 6 (pompa air)\|Siram tanaman pot\|Siram pohon mangga dan tanaman rambat'\],\['Siram pot belakang joglo dan tanaman luar pot','Siram pot belakang joglo\|Siram tanaman luar pot, basahi halaman dan paving'\]\]},  
    'op\|hd':{g:\[\['Semua area Opening dikirim, papan area dicek','Semua area Opening sudah dikirim dan diperiksa\|Papan area dicek: tidak ada area yang tertinggal'\]\]},  
    'cp\|bar':{g:\[\['Lap meja bar, body mesin, showcase, kaca bar','Lap meja bar, cuci dan lap alat yang menumpuk\|Lap body mesin espresso\|Lap showcase croissant dan kaca bar jika ada noda\|Showcase, body kulkas, mesin espresso, grinder dilap'\],\['Rapikan kulkas dan chiller, interior bebas noda','Rapikan kulkas dan chiller\|Interior kulkas bebas noda dan tumpahan'\],\['Cek es batu, prepare garpu dan pisau croissant','Cek es batu kotak dan bulat\|Prepare garpu dan pisau croissant'\]\],r:\['Refill water jug dan ketel manual brew','Refill non-baku'\]},  
    'cp\|gst':{g:\[\['Cek saklar dan PCB, nyalakan lampu, ganti playlist','Cek saklar dan PCB\|Nyalakan lampu sesuai situasi\|Ganti playlist sesuai shift baru'\],\['Sapu, lap meja dan kursi, bersihkan sudut','Sapu seluruh guest area\|Lap semua meja dan kursi kosong\|Bersihkan sudut jarang terjangkau'\],\['Refine posisi meja dan kursi, layout sesuai standar','Refine posisi meja dan kursi ke standar\|Layout stasiun dan guest area sesuai standar'\]\],r:\['Cek rak asbak, refill tisu, straw, gula sachet'\]},  
    'cp\|km':{g:\[\['Sapu dan set up standar opening, cek trash bag, tisu, sabun','Sapu dan set up sesuai standar opening\|Cek trash bag, tisu, sabun'\],\['Siram area kotor, laba-laba, mushola, kamar mandi tidak berbau','Siram area kotor atau bau, bersihkan laba-laba\|Mushola bersih dari debu dan bau\|Kamar mandi bersih dan tidak berbau'\]\]},  
    'cp\|dpr':{g:\[\['Set up ulang peralatan masak dan tisu pengering','Set up ulang peralatan masak ke spot masing-masing\|Set up ulang tisu pengering makanan'\]\]},  
    'cp\|hlm':{g:\[\['Bersih daun dan sampah, trash bag, potong daun kering','Bersih daun dan sampah di semua sudut\|Tempat sampah besar terpasang trash bag\|Potong daun kering atau menguning'\]\]},  
    'cp\|hd':{g:\[\['Closing pagi semua area dan tutup kasir sudah diperiksa','Closing pagi semua area sudah diperiksa\|Tutup kasir pagi sudah diperiksa'\]\]},  
    'sw\|hd':{g:\[\['Serah terima dibaca, papan area sore dicek','Serah terima dari pagi sudah dibaca\|Papan area sore dicek: semua area punya penanggung jawab'\]\]},  
    'cl\|bar':{g:\[\['Lap timbangan, meja bar depan dan belakang, area belakang grinder','Lap semua timbangan\|Lap meja bar depan\|Lap meja bar belakang\|Lap area belakang grinder dan bawah mesin espresso'\],\['Bersihkan washer, alat espresso, V60 dan area grinder','Bersihkan semua washer\|Lap alat espresso\|Bersihkan V60 dan area grinder'\],\['Alat kotor ke wastafel, cuci semua alat dan gelas','Masukkan alat kotor ke wastafel\|Cuci semua alat dan gelas, lap dengan lap hitam'\],\['Kosongkan hopper, matikan mesin espresso, lap drip tray','Kosongkan hopper grinder\|Matikan mesin espresso, lap drip tray'\],\['Cuci lap sesuai warna, sikat barmat, jemur lap','Cuci lap sesuai urutan warna\|Sikat barmat karet, jemur lap di gantungan outdoor'\],\['Lap kulkas (interior dan body), mesin espresso, showcase croissant','Lap interior kulkas sebelum masukkan stok\|Lap body kulkas, mesin espresso, showcase croissant'\],\['Catat stok di Drive dan persiapan shift berikutnya di sticky notes','Catat stok bahan baku di Drive Form Stok Operasional\|Catat persiapan shift berikutnya di sticky notes'\],\['Sapu dan pel area bar','Sapu seluruh area bar\|Pel area bar'\],\['Cuci tray oven dan capit, lap kering wastafel belakang','Cuci tray oven dan capit\|Lap kering wastafel belakang'\],\['Kembalikan alat ke spot, barang non-bahan baku ke rak no. 2','Kembalikan alat ke spot masing-masing\|Barang non-bahan baku ke rak no. 2'\]\],r:\['Refill non-baku untuk besok'\]},  
    'cl\|gst':{g:\[\['Clean up meja dan piring, cek bawah meja dan kursi','Clean up semua meja dan piring kosong\|Cek bawah meja dan kursi bebas sampah'\],\['Buang sampah, cuci tempat sampah, ganti trash bag','Buang sampah dapur, bar, dan depan bar\|Cuci tempat sampah operasional dan pel\|Ganti trash bag jika bau atau setengah penuh'\],\['Cek kamar mandi dan refill, siram, tutup bak','Cek kamar mandi dan refill yang kosong\|Siram kamar mandi, tutup bak, gayung di atas bak'\]\]},  
    'cl\|km':{g:\[\['Ganti sampah, siram dan bersihkan semua area','Mengganti tempat sampah jika penuh\|Menyiram dan membersihkan semua area kamar mandi'\],\['Bersihkan sawang dan jemur keset','Membersihkan sawang kamar mandi\|Menjemur keset kamar mandi'\]\],r:\['Refil bak mandi','Refil tissue','Refil sabun cuci tangan','Refil pengharum ruangan','Refil kapur barus'\]},  
    'cl\|dpr':{g:\[\['Bahan baku ke rak atas, alat kotor ke wastafel belakang','Bahan baku ke rak atas\|Alat kotor ke wastafel belakang'\],\['Lap kompor, meja kompor, microwave, dan chiller','Lap kompor dari minyak\|Lap meja kompor biru dan coklat\|Bersihkan microwave dan chiller preparasi'\],\['Gosok sink stainless, cek ulang wastafel','Gosok sink stainless\|Cek ulang wastafel dapur'\],\['Seka meja semen, cuci semua alat dan piring','Seka meja semen area sumur\|Cuci semua alat dan piring, tata miring di rak'\],\['Sapu dan pel dapur','Sapu dapur dan kukup sampah\|Pel dapur dengan pel khusus dapur'\],\['Kembalikan alat bar, pindahkan barang, sampah dan alat kebersihan ke depan','Alat bar di dapur kembali ke bar\|Barang tak terpakai ke gudang\|Sampah dan alat kebersihan ke depan'\]\]},  
    'cl\|hd':{g:\[\['Cas perangkat, matikan speaker, lampu, listrik non-esensial','Cas tablet, HP musik, timbangan\|Matikan speaker, lampu, listrik non-esensial'\]\],r:\['Refill air mineral mesin espresso'\]}  
  };  
  \['bar','gst','km','dpr','hlm'\].forEach(function(a){GAB\['sw\|'+a\]=GAB\['cp\|'+a\];});  
  /\* item papan Refill untuk tiap tugas R (kunci \= teks tugas bawaan). Tugas head (cl\|hd) masuk ke papan Bar. \*/  
  var GAB\_RF={  
    'Refill straw dan tisu kotak bar jika sisa setengah':\['Sedotan bar','Tissue bar'\],  
    'Refill tisu, straw panjang dan pendek, cup dan tutup':\['Tissue bar','Sedotan bar','Cup dan tutup'\],  
    'Refill gula sachet dan dried fruit':\['Gula sachet bar','Dried fruit (lemon, nanas, apple)'\],  
    'Refill kebutuhan croissant':\['Kebutuhan croissant'\],  
    'Refill air':\['Air galon espresso','Air galon dispenser','Air water jug','Air ketel manual brew'\],  
    'Refill beans':\['Beans manual brew'\],  
    'Refill water jug dan ketel manual brew':\['Air water jug','Air ketel manual brew'\],  
    'Refill non-baku':\['Sedotan bar','Tissue bar','Cup dan tutup','Dried fruit (lemon, nanas, apple)'\],  
    'Refill non-baku untuk besok':\['Sedotan bar','Tissue bar','Cup dan tutup','Dried fruit (lemon, nanas, apple)'\],  
    'Refill non-baku guest area':\['Tissue meja','Sedotan','Gula sachet','Tusuk gigi','Tisu roll wastafel','Sabun wastafel depan'\],  
    'Cek rak asbak, refill tisu, straw, gula sachet':\['Tissue meja','Sedotan','Gula sachet'\],  
    'Refill saus dan mayonnaise':\['Saus dan mayonnaise'\],  
    'Refill bumbu pepakan, gula halus churros, parsley':\['Bumbu pepakan, gula halus, parsley'\],  
    'Cek tisu lipat snack':\['Tisu lipat snack'\],  
    'Refil bak mandi':\['Air bak mandi'\],'Refil tissue':\['Tissue toilet'\],'Refil sabun cuci tangan':\['Sabun cuci tangan'\],'Refil pengharum ruangan':\['Pengharum ruangan'\],'Refil kapur barus':\['Kapur barus'\],  
    'Refill air mineral mesin espresso':\['Air galon espresso'\]  
  };  
  var GAB\_HINT={'Sedotan bar':'Straw panjang dan pendek','Tissue bar':'Tisu kotak bar','Gula sachet bar':'Gula sachet di bar','Dried fruit (lemon, nanas, apple)':'Lemon, nanas, apple','Kebutuhan croissant':'Paper, kertas minyak, paper bag, tisu origami, garpu dan pisau','Air galon espresso':'Galon mesin espresso','Air galon dispenser':'Galon Cleo dispenser','Air water jug':'Water jug','Air ketel manual brew':'Ketel manual brew, tetap panas','Beans manual brew':'Manual brew pack. Espresso oleh head bar','Tissue meja':'Tisu kotak, 2 spot','Tisu roll wastafel':'Wastafel depan','Air bak mandi':'Isi saat tinggal 3/4','Kapur barus':'Ganti jika sisa 1/4','Saus dan mayonnaise':'Isi sampai 3/4 botol jika sisa 1/4','Bumbu pepakan, gula halus, parsley':'Jika sisa 1/4','Tisu lipat snack':'Ambil dari gudang jika sisa 5 pcs'};  
  var GAB\_AREA={hd:'bar'};  
  var GAB\_C={},gstepOpen={},gabAsk='',gabMsg='';  
  function gabId(tp,ar,n){return 'g1-'+tp+'-'+ar+'-'+n;}  
  function gabBlock(tp,ar){  
    var key=tp+'\|'+ar,b=GAB\[key\];if(\!b)return null;  
    if(GAB\_C\[key\])return GAB\_C\[key\];  
    var olds=DEFAULT.filter(function(t){return t.tp===tp&\&t.ar===ar;}),titles=\[\],steps=\[\],map={};  
    b.g.forEach(function(g,n){  
      titles.push(g\[0\]);  
      var l=g\[1\].split('\|');  
      steps.push(l.map(function(x){var o=olds.filter(function(t){return t.x===x;})\[0\];return {x:x,h:o?(o.h\|\|''):''};}));  
      l.forEach(function(x){map\[x\]={a:'G',n:n};});  
    });  
    (b.r\|\|\[\]).forEach(function(x){map\[x\]={a:'R'};});  
    (b.s\|\|\[\]).forEach(function(x){map\[x\]={a:'S'};});  
    var keep=olds.filter(function(t){return \!map\[t.x\];}).length;  
    var blk={tp:tp,ar:ar,titles:titles,steps:steps,map:map,mapped:Object.keys(map).length,before:olds.length,after:titles.length+keep,refill:(b.r\|\|\[\]).length,sop:(b.s\|\|\[\]).length};  
    GAB\_C\[key\]=blk;return blk;  
  }  
  function gabSteps(id){  
    if(typeof id\!=='string'\|\|id.indexOf('g1-')\!==0)return \[\];  
    var p=id.split('-');if(p.length\<4)return \[\];  
    var blk=gabBlock(p\[1\],p\[2\]);return blk?(blk.steps\[+p\[3\]\]\|\|\[\]):\[\];  
  }  
  /\* tugas gabungan (semua generasi) untuk satu blok \*/  
  function gabTasks(tp,ar){  
    var pre='g1-'+tp+'-'+ar+'-',out=\[\];  
    Object.keys(S.tasks).forEach(function(id){if(id.indexOf(pre)===0)out.push(S.tasks\[id\]);});  
    return out;  
  }  
  /\* 'none' \= belum digabung, 'merged' \= sudah, null \= area ini tidak punya draf \*/  
  function gabStatus(tp,ar){  
    if(\!gabBlock(tp,ar))return null;  
    return gabTasks(tp,ar).some(function(t){return \!t.to;})?'merged':'none';  
  }  
  function gabFrom(tp,ar){  
    var f='';gabTasks(tp,ar).forEach(function(t){if(\!t.to&\&t.from\>f)f=t.from;});return f;  
  }  
  /\* generasi terbaru tugas gabungan nomor n (supaya teks yang pernah diedit ikut terbawa) \*/  
  function gabLatest(tp,ar,n){  
    var base=gabId(tp,ar,n),best=null;  
    Object.keys(S.tasks).forEach(function(id){  
      if(id\!==base&\&id.indexOf(base+'-')\!==0)return;  
      var t=S.tasks\[id\];if(\!best\|\|t.from\>best.from\|\|(t.from===best.from&\&t.u\>best.u))best=t;  
    });  
    return best;  
  }  
  function gabMatched(tp,ar,eff){  
    var blk=gabBlock(tp,ar),n=0,seen={};if(\!blk)return 0;  
    Object.keys(S.tasks).forEach(function(id){var t=S.tasks\[id\];if(id.indexOf('g1-')===0\|\|t.tp\!==tp\|\|t.ar\!==ar\|\|\!inRange(t,eff)\|\|\!blk.map\[t.x\]\|\|seen\[t.x\])return;seen\[t.x\]=1;n++;});  
    return n;  
  }  
  function gabApply(tp,ar,eff,quiet){  
    var blk=gabBlock(tp,ar);if(\!blk)return null;  
    var u=now(),res={made:0,ended:0,skip:\[\],items:\[\]},live={},per={},rfAdd=\[\];  
    Object.keys(S.tasks).forEach(function(id){  
      var t=S.tasks\[id\];  
      if(id.indexOf('g1-')===0\|\|t.tp\!==tp\|\|t.ar\!==ar\|\|\!inRange(t,eff)\|\|\!blk.map\[t.x\])return;  
      if(\!live\[t.x\])live\[t.x\]=t;  
    });  
    Object.keys(live).forEach(function(x){  
      var m=blk.map\[x\],t=live\[x\];  
      if(m.a==='G'){(per\[m.n\]=per\[m.n\]\|\|\[\]).push(t);}  
      else if(m.a==='R'){(GAB\_RF\[x\]\|\|\[\]).forEach(function(nm){if(rfAdd.indexOf(nm)\<0)rfAdd.push(nm);});}  
      var c=cp(t);c.to=eff;c.u=u;S.tasks\[t.id\]=c;res.ended++;  
    });  
    blk.titles.forEach(function(title,n){  
      var ms=per\[n\];  
      if(\!ms\|\|\!ms.length){res.skip.push(title);return;}  
      ms.sort(byO);  
      var lt=gabLatest(tp,ar,n),id=gabId(tp,ar,n);  
      /\* generasi baru kalau yang lama sudah pernah berlaku, supaya riwayat hari lalu tidak berubah \*/  
      if(lt){id=(lt.to&\&lt.from\<eff)?gabId(tp,ar,n)+'-'+eff.replace(/-/g,''):lt.id;}  
      S.tasks\[id\]={id:id,tp:tp,ar:ar,g:(lt&\&lt.g)\|\|ms\[0\].g,x:(lt&\&lt.x)\|\|title,h:(lt&\&lt.h)\|\|'',o:ms\[0\].o,from:eff,to:'',u:u};  
      res.made++;  
    });  
    var tgt=GAB\_AREA\[ar\]\|\|ar;  
    if(rfAdd.length){  
      var cur=itemsOf(tgt).slice();  
      rfAdd.forEach(function(nm){if(cur.indexOf(nm)\<0&\&cur.length\<20){cur.push(nm);res.items.push(nm);}});  
      if(res.items.length){var it=cp((S.cfg&\&S.cfg.items)\|\|{});it\[tgt\]=cur;setCfg({items:it});}  
    }  
    if(\!quiet)persist();  
    return res;  
  }  
  /\* Kembalikan: kalau tanggalnya belum berlaku (atau sama), tugas lama dipulihkan persis. Kalau gabungan sudah sempat berlaku, tugas lama dibuatkan salinan baru mulai tanggal ini, supaya riwayat hari-hari gabungan tidak berubah. \*/  
  function gabRevert(tp,ar,eff,quiet){  
    var u=now(),res={hidden:0,back:0},froms={};  
    gabTasks(tp,ar).forEach(function(t){  
      if(t.to)return;  
      froms\[t.from\]=1;var c=cp(t);c.to=eff;c.u=u;S.tasks\[t.id\]=c;res.hidden++;  
    });  
    Object.keys(S.tasks).map(function(id){return S.tasks\[id\];}).forEach(function(t){  
      if(t.id.indexOf('g1-')===0\|\|t.tp\!==tp\|\|t.ar\!==ar\|\|\!t.to\|\|\!froms\[t.to\])return;  
      if(eff\<=t.to){var c=cp(t);c.to='';c.u=u;S.tasks\[t.id\]=c;res.back++;return;}  
      var nid=('rv-'+eff.replace(/-/g,'')+'-'+t.id.replace(/^rv-\\d{8}-/,'')).slice(0,60);  
      S.tasks\[nid\]={id:nid,tp:t.tp,ar:t.ar,g:t.g,x:t.x,h:t.h,o:t.o,from:eff,to:'',u:u};res.back++;  
    });  
    if(\!quiet)persist();  
    return res;  
  }  
  function aGab(box,eff){  
    var blk=gabBlock(aTp,aAr);if(\!blk)return;  
    var st=gabStatus(aTp,aAr),key=aTp+'\|'+aAr,lab=thLabel(aTp)+' · '+AR\[aAr\].label;  
    var card=h('div',{cls:'card',id:'gabCard'});  
    card.appendChild(h('h3',{text:'Gabung tugas'}));  
    if(gabMsg){card.appendChild(h('div',{cls:'banner info',id:'gabMsg',text:gabMsg}));gabMsg='';}  
    card.appendChild(h('p',{cls:'small',text:'Draf yang sudah disetujui: '+blk.before+' tugas bawaan jadi '+blk.after+'.'+(blk.refill?' '+blk.refill+' pindah ke papan Refill.':'')+(blk.sop?' '+blk.sop+' pindah ke SOP.':'')}));  
    card.appendChild(h('p',{cls:'small muted',text:'Tugas lama tidak dihapus, hanya berhenti. Kapan saja bisa dikembalikan.'+(st==='merged'?'':' Cocok dengan data lo: '+gabMatched(aTp,aAr,eff)+' dari '+blk.mapped+' tugas yang akan digabung (yang sudah diubah atau dihapus dilewati).')}));  
    if(gabAsk===key){  
      var go=st==='merged';  
      var when=fmtShort(eff);  
      card.appendChild(h('div',{cls:'banner gold',id:'gabAsk',text:(go?'Kembalikan '+lab+' ke tugas lama mulai '+when+'? Tugas gabungan disembunyikan, tugas lama muncul lagi.':'Gabungkan '+lab+' mulai '+when+'? Paling aman mulai besok, bukan di tengah shift: centangan hari ini yang sudah masuk tidak ikut pindah ke tugas gabungan.')}));  
      var ok=h('button',{type:'button',cls:'btn',id:'gabOk',text:go?'Ya, kembalikan':'Ya, gabungkan'}),no=h('button',{type:'button',cls:'btn quiet',id:'gabNo',text:'Batal'});  
      ok.addEventListener('click',function(){  
        gabAsk='';  
        if(go){var r=gabRevert(aTp,aAr,eff);gabMsg='Dikembalikan: '+r.back+' tugas lama aktif lagi, '+r.hidden+' tugas gabungan disembunyikan. Item Refill yang sudah ditambahkan tetap ada di papan Refill.';}  
        else{  
          var r2=gabApply(aTp,aAr,eff);  
          gabMsg='Digabung mulai '+fmtShort(eff)+': '+r2.made+' tugas gabungan, '+r2.ended+' tugas lama berhenti.'+(r2.items.length?' Item baru di papan Refill: '+r2.items.join(', ')+'.':'')+(r2.skip.length?' Dilewati karena tugas lamanya tidak ada: '+r2.skip.join('; ')+'.':'');  
        }  
        renderAtur();  
      });  
      no.addEventListener('click',function(){gabAsk='';renderAtur();});  
      var br=h('div',{cls:'btnrow'});br.appendChild(ok);br.appendChild(no);card.appendChild(br);  
    }else if(st==='merged'){  
      card.appendChild(h('p',{cls:'small',id:'gabOn',text:'Sudah digabung (mulai '+fmtShort(gabFrom(aTp,aAr))+').'}));  
      var bb=h('button',{type:'button',cls:'btn quiet',id:'gabBack',text:'Kembalikan ke tugas lama'});  
      bb.addEventListener('click',function(){gabAsk=key;renderAtur();});card.appendChild(bb);  
    }else{  
      var gb=h('button',{type:'button',cls:'btn',id:'gabGo',text:'Gabungkan mulai '+fmtShort(eff)});  
      gb.addEventListener('click',function(){gabAsk=key;renderAtur();});card.appendChild(gb);  
    }  
    var det=h('details',null,h('summary',{text:'Lihat hasil gabungan ('+blk.titles.length+' tugas gabungan)'}));  
    var ul=h('ul',{cls:'sub2'});  
    blk.titles.forEach(function(t,n){ul.appendChild(h('li',null,t+' ',h('small',{text:'('+blk.steps\[n\].length+' langkah)'})));});  
    det.appendChild(ul);card.appendChild(det);  
    box.appendChild(card);  
  }

  /\* \---------- Gabung / kembalikan SEMUA blok sekaligus \---------- \*/  
  var gabAllAsk='',gabAllMsg='',gabAllRes=\[\],gabAllDate='';  
  function gabKeys(){return Object.keys(GAB).filter(function(k){return \!\!gabBlock(k.split('\|')\[0\],k.split('\|')\[1\]);});}  
  function gabBlockLabel(tp,ar){return AR\[ar\].label+' · '+thLabel(tp);}  
  function gabAllApply(eff){  
    var rows=\[\];  
    gabKeys().forEach(function(k){  
      var p=k.split('\|'),tp=p\[0\],ar=p\[1\],lab=gabBlockLabel(tp,ar);  
      if(gabStatus(tp,ar)==='merged'){rows.push({lab:lab,st:'lewat',t:'sudah digabung sebelumnya, dilewati'});return;}  
      var blk=gabBlock(tp,ar),m=gabMatched(tp,ar,eff),r=gabApply(tp,ar,eff,true);  
      rows.push({lab:lab,st:r.made?'ok':'nol',t:r.made+' tugas gabungan'+(blk.after\>blk.titles.length?' \+ '+(blk.after-blk.titles.length)+' tugas lain tidak diubah':'')+', '+r.ended+' tugas lama berhenti (cocok '+m+' dari '+blk.mapped+')'+(r.skip.length?'. Dilewati karena tugas lamanya tidak ada: '+r.skip.join('; '):'')+(r.items.length?'. Item baru di papan Refill: '+r.items.join(', '):'')});  
    });  
    persist();  
    return rows;  
  }  
  function gabAllRevert(eff){  
    var rows=\[\];  
    gabKeys().forEach(function(k){  
      var p=k.split('\|'),tp=p\[0\],ar=p\[1\],lab=gabBlockLabel(tp,ar);  
      if(gabStatus(tp,ar)\!=='merged'){rows.push({lab:lab,st:'lewat',t:'belum digabung, dilewati'});return;}  
      var r=gabRevert(tp,ar,eff,true);  
      rows.push({lab:lab,st:'ok',t:r.back+' tugas lama aktif lagi, '+r.hidden+' tugas gabungan disembunyikan'});  
    });  
    persist();  
    return rows;  
  }  
  function gabAllCount(){  
    var n={merged:0,none:0,total:0,before:0,matched:0};  
    gabKeys().forEach(function(k){  
      var p=k.split('\|'),st=gabStatus(p\[0\],p\[1\]);n.total++;  
      if(st==='merged')n.merged++;else{n.none++;}  
    });  
    return n;  
  }  
  function gabAllMatched(eff){  
    var a=0,b=0;  
    gabKeys().forEach(function(k){var p=k.split('\|');if(gabStatus(p\[0\],p\[1\])==='merged')return;a+=gabMatched(p\[0\],p\[1\],eff);b+=gabBlock(p\[0\],p\[1\]).mapped;});  
    return \[a,b\];  
  }  
  function validDate(s){return /^\\d{4}-\\d{2}-\\d{2}\$/.test(s\|\|'')&&\!isNaN(new Date(s+'T00:00:00').getTime());}  
  function aGabAll(box,eff0){  
    var c=gabAllCount(),T=today();  
    var eff=(gabAllDate&\&validDate(gabAllDate)&\&gabAllDate\>=T)?gabAllDate:eff0;  
    var card=h('div',{cls:'card',id:'gabAllCard'});  
    card.appendChild(h('h3',{text:'Gabung semua area'}));  
    if(gabAllMsg){card.appendChild(h('div',{cls:'banner info',id:'gabAllMsg',text:gabAllMsg}));gabAllMsg='';}  
    card.appendChild(h('p',{cls:'small',id:'gabAllInfo',text:c.merged+' dari '+c.total+' blok (tahap · area) sudah digabung, '+c.none+' belum.'}));  
    var dIn=h('input',{type:'date',id:'gabAllDate',value:eff,min:T});  
    dIn.addEventListener('change',function(){gabAllDate=dIn.value;gabAllAsk='';renderAtur();});  
    card.appendChild(h('label',{cls:'f'},'Berlaku mulai tanggal',dIn));  
    if(gabAllAsk==='go'\|\|gabAllAsk==='back'){  
      var go=gabAllAsk==='go',mt=gabAllMatched(eff);  
      var txt=go?('Gabungkan '+c.none+' blok mulai '+fmtShort(eff)+'? Cocok dengan data lo: '+mt\[0\]+' dari '+mt\[1\]+' tugas yang akan digabung (yang sudah diubah atau dihapus dilewati). Tugas lama tidak dihapus, hanya berhenti. '+(eff===T?'Berlaku hari ini, jadi centangan hari ini yang sudah masuk tidak ikut pindah. Paling aman mulai besok.':'Hari-hari sebelum tanggal itu tidak berubah.')):('Kembalikan '+c.merged+' blok ke tugas lama mulai '+fmtShort(eff)+'? Tugas gabungan disembunyikan, tugas lama muncul lagi. Hari-hari yang sudah lewat tidak berubah.');  
      card.appendChild(h('div',{cls:'banner gold',id:'gabAllAsk',text:txt}));  
      var ok=h('button',{type:'button',cls:'btn',id:'gabAllOk',text:go?'Ya, gabungkan semua':'Ya, kembalikan semua'}),no=h('button',{type:'button',cls:'btn quiet',id:'gabAllNo',text:'Batal'});  
      ok.addEventListener('click',function(){  
        var rows=go?gabAllApply(eff):gabAllRevert(eff);  
        var done=rows.filter(function(r){return r.st==='ok';}).length,skip=rows.filter(function(r){return r.st==='lewat';}).length,zero=rows.filter(function(r){return r.st==='nol';}).length;  
        gabAllMsg=(go?'Digabung mulai ':'Dikembalikan mulai ')+fmtShort(eff)+': '+done+' blok diproses, '+skip+' dilewati'+(zero?', '+zero+' blok tidak ada tugas yang cocok':'')+'. Rincian per blok ada di bawah.';  
        gabAllRes=rows;gabAllAsk='';renderAtur();  
      });  
      no.addEventListener('click',function(){gabAllAsk='';renderAtur();});  
      var br=h('div',{cls:'btnrow'});br.appendChild(ok);br.appendChild(no);card.appendChild(br);  
    }else{  
      var br2=h('div',{cls:'btnrow'});  
      if(c.none\>0){  
        var g=h('button',{type:'button',cls:'btn',id:'gabAllGo',text:'Gabungkan semua area mulai '+fmtShort(eff)});  
        g.addEventListener('click',function(){gabAllAsk='go';renderAtur();});br2.appendChild(g);  
      }  
      if(c.merged\>0){  
        var b=h('button',{type:'button',cls:'btn quiet',id:'gabAllBack',text:'Kembalikan semua ke tugas lama'});  
        b.addEventListener('click',function(){gabAllAsk='back';renderAtur();});br2.appendChild(b);  
      }  
      card.appendChild(br2);  
    }  
    if(gabAllRes.length){  
      var det=h('details',{open:'open',id:'gabAllDet'},h('summary',{text:'Rincian per blok ('+gabAllRes.length+')'}));  
      var ul=h('ul',{cls:'sub2'});  
      gabAllRes.forEach(function(r){ul.appendChild(h('li',null,h('b',{text:r.lab+': '}),r.t));});  
      det.appendChild(ul);card.appendChild(det);  
    }  
    box.appendChild(card);  
  }  
  var delOpen='',delPick=null,goneOpen=false,goneMsg='';  
  /\* tugas yang berhenti karena "Gabungkan" (Paket G1) bukan tugas terhapus: dikelola dari kartu Gabung tugas \*/  
  function mergeMarks(){  
    var m={};  
    Object.keys(S.tasks).forEach(function(id){var t=S.tasks\[id\];if(id.indexOf('g1-')===0)m\[t.tp+'\|'+t.ar+'\|'+t.from\]=1;});  
    return m;  
  }  
  function goneList(){  
    var marks=mergeMarks(),out=\[\];  
    Object.keys(S.tasks).forEach(function(id){  
      var t=S.tasks\[id\];  
      if(\!t.to\|\|t.to==='2000-01-01'\|\|id.indexOf('g1-')===0\|\|marks\[t.tp+'\|'+t.ar+'\|'+t.to\])return;  
      if(t.from&\&t.from\>=t.to)return;  
      out.push(t);  
    });  
    out.sort(function(a,b){return a.to\<b.to?1:a.to\>b.to?-1:byO(a,b);});  
    return out;  
  }  
  function delApply(t,date){  
    var c=cp(t);c.to=date;c.u=now();S.tasks\[t.id\]=c;persist();  
    goneMsg='"'+t.x+'" dihapus mulai '+fmtShort(date)+'. Bisa dipulihkan lagi di "Tugas terhapus" di bawah.';  
    delOpen='';delPick=null;goneOpen=true;  
  }  
  function delPanel(t){  
    var p=h('div',{cls:'edit',id:'delPanel'}),tdy=today(),tmr=addDays(tdy,1);  
    if(delPick&\&delPick.id===t.id){  
      p.appendChild(h('p',{cls:'small',text:'Yakin hapus "'+t.x+'" mulai '+fmtShort(delPick.date)+'? Hari-hari sebelumnya tidak berubah. Tugas ini masih bisa dipulihkan.'}));  
      var ok=h('button',{type:'button',cls:'btn',id:'delOk',text:'Ya, hapus'}),no=h('button',{type:'button',cls:'btn quiet',id:'delNo',text:'Batal'});  
      ok.addEventListener('click',function(){delApply(t,delPick.date);renderAtur();});  
      no.addEventListener('click',function(){delPick=null;delOpen='';renderAtur();});  
      p.appendChild(h('div',{cls:'btnrow'},ok,no));return p;  
    }  
    p.appendChild(h('p',{cls:'small',text:'Hapus tugas ini mulai kapan? Hari-hari sebelumnya tidak berubah.'}));  
    var b1=h('button',{type:'button',cls:'btn quiet','data-del':'now',text:'Mulai hari ini ('+fmtShort(tdy)+')'}),b2=h('button',{type:'button',cls:'btn quiet','data-del':'tmr',text:'Mulai besok ('+fmtShort(tmr)+')'});  
    b1.addEventListener('click',function(){delPick={id:t.id,date:tdy};renderAtur();});  
    b2.addEventListener('click',function(){delPick={id:t.id,date:tmr};renderAtur();});  
    var di=h('input',{type:'date',id:'delDate',min:tdy,value:tmr}),b3=h('button',{type:'button',cls:'btn quiet','data-del':'pick',text:'Pakai tanggal ini'});  
    b3.addEventListener('click',function(){var v=di.value;if(\!validDate(v)\|\|v\<tdy){di.focus();return;}delPick={id:t.id,date:v};renderAtur();});  
    var cx=h('button',{type:'button',cls:'btn quiet',id:'delCx',text:'Batal'});  
    cx.addEventListener('click',function(){delOpen='';delPick=null;renderAtur();});  
    p.appendChild(h('div',{cls:'btnrow'},b1,b2));  
    p.appendChild(h('label',{cls:'f'},'Atau pilih tanggal',di));  
    p.appendChild(h('div',{cls:'btnrow'},b3,cx));  
    return p;  
  }  
  function taskCard(t,eff){  
    var card=h('div',{cls:'card'});  
    if(eTask===t.id){card.appendChild(taskForm(t,eff));return card;}  
    card.appendChild(h('div',null,h('b',{text:t.x}),t.h?h('small',{cls:'muted',text:' '+t.h}):null));  
    card.appendChild(h('p',{cls:'small muted',text:'Grup: '+t.g+(t.from?' · mulai '+t.from:'')}));  
    var sched=\!\!(t.to&\&t.to\>today());  
    if(sched)card.appendChild(h('div',{cls:'banner info','data-sched':t.id,text:'Dijadwalkan terhapus mulai '+fmtShort(t.to)+'. Sampai tanggal itu tugas masih tampil.'}));  
    var e=h('button',{type:'button',cls:'btn quiet',text:'Ubah'});  
    e.addEventListener('click',function(){eTask=t.id;renderAtur();});  
    var btns=\[e\];  
    if(sched){  
      var ub=h('button',{type:'button',cls:'btn',text:'Batalkan hapus','data-undel':t.id});  
      ub.addEventListener('click',function(){var c=cp(t);c.to='';c.u=now();S.tasks\[t.id\]=c;persist();goneMsg='Hapus "'+t.x+'" dibatalkan.';renderAtur();});  
      btns.push(ub);  
    }else{  
      var r=h('button',{type:'button',cls:'btn quiet','data-delopen':t.id,text:'Hapus…'});  
      r.addEventListener('click',function(){delOpen=(delOpen===t.id)?'':t.id;delPick=null;renderAtur();});  
      btns.push(r);  
    }  
    var br=h('div',{cls:'btnrow'});btns.forEach(function(b){br.appendChild(b);});card.appendChild(br);  
    if(delOpen===t.id)card.appendChild(delPanel(t));  
    return card;  
  }  
  /\* daftar semua tugas yang sudah dihapus atau dijadwalkan hapus, dari semua tahap dan area \*/  
  function aGone(box){  
    var list=goneList(),tdy=today();  
    if(\!list.length)return;  
    var det=h('details',{cls:'card',id:'goneBox'});det.open=goneOpen;  
    det.addEventListener('toggle',function(){goneOpen=det.open;});  
    det.appendChild(h('summary',null,h('b',{text:'Tugas terhapus atau dijadwalkan hapus ('+list.length+')'})));  
    det.appendChild(h('p',{cls:'small muted',text:'Semua tahap dan area. Pulihkan membuat tugas muncul lagi mulai sekarang. Riwayat hari lalu tidak berubah.'}));  
    list.slice(0,120).forEach(function(t){  
      var sched=t.to\>tdy;  
      var row=h('div',{cls:'edit','data-gone':t.id},h('div',null,h('b',{text:t.x})),h('p',{cls:'small muted',text:thLabel(t.tp)+' · '+AR\[t.ar\].label+' · '+(sched?'dijadwalkan terhapus mulai ':'terhapus mulai ')+fmtShort(t.to)}));  
      var b=h('button',{type:'button',cls:'btn quiet','data-restore':t.id,text:sched?'Batalkan hapus':'Pulihkan'});  
      b.addEventListener('click',function(){var c=cp(t);c.to='';c.u=now();S.tasks\[t.id\]=c;persist();goneMsg=(sched?'Hapus dibatalkan: ':'Dipulihkan: ')+'"'+t.x+'".';goneOpen=true;renderAtur();});  
      row.appendChild(h('div',{cls:'btnrow'},b));  
      det.appendChild(row);  
    });  
    if(list.length\>120)det.appendChild(h('p',{cls:'small muted',text:'dan '+(list.length-120)+' lainnya (hanya 120 terbaru yang ditampilkan).'}));  
    box.appendChild(det);  
  }  
  function taskForm(t,eff){  
    var f=h('div',{cls:'edit'});  
    var x=h('input',{type:'text',maxlength:'160',id:'tkX',placeholder:'Tugas (singkat)'}),hh=h('input',{type:'text',maxlength:'240',id:'tkH',placeholder:'Keterangan teknis (opsional)'}),g=h('input',{type:'text',maxlength:'80',id:'tkG',placeholder:'Nama grup',list:'grpList'});  
    var dl=h('datalist',{id:'grpList'});var seen={};activeTaskList(aTp,aAr,today()).forEach(function(k){if(\!seen\[k.g\]){seen\[k.g\]=1;dl.appendChild(h('option',{value:k.g}));}});  
    x.value=t?t.x:'';hh.value=t?t.h:'';g.value=t?t.g:(Object.keys(seen)\[0\]\|\|'');  
    f.append(h('label',{cls:'f'},'Tugas',x),h('label',{cls:'f'},'Keterangan',hh),h('label',{cls:'f'},'Grup',g),dl);  
    var ok=h('button',{type:'button',cls:'btn',text:t?'Simpan':'Tambah',id:'tkOk'}),no=h('button',{type:'button',cls:'btn quiet',text:'Batal'});  
    ok.addEventListener('click',function(){  
      var xx=x.value.trim();if(\!xx){x.focus();return;}  
      if(t){var c=cp(t);c.x=xx.slice(0,160);c.h=hh.value.trim().slice(0,240);c.g=(g.value.trim()\|\|'Tugas').slice(0,80);c.u=now();S.tasks\[t.id\]=c;}  
      else{  
        var id='t'+Date.now().toString(36)+Math.floor(Math.random()\*1e4),sib=activeTaskList(aTp,aAr,today());  
        var o=Object.keys(S.tasks).reduce(function(m,k){return Math.max(m,S.tasks\[k\].o);},0)+10;  
        S.tasks\[id\]={id:id,tp:aTp,ar:aAr,g:(g.value.trim()\|\|'Tugas').slice(0,80),x:xx.slice(0,160),h:hh.value.trim().slice(0,240),o:o,from:eff,to:'',u:now()};  
      }  
      persist();eTask='';addOpen=false;renderAtur();  
    });  
    no.addEventListener('click',function(){eTask='';addOpen=false;renderAtur();});  
    f.appendChild(h('div',{cls:'btnrow'},ok,no));return f;  
  }

  /\* \---------- QR \---------- \*/  
  var qrLoaded=false,qrFail=false;  
  function loadQr(cb){  
    if(window.QRCode){qrLoaded=true;cb();return;}  
    if(qrFail){cb();return;}  
    var s=document.createElement('script');s.src='https\://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js';  
    s.onload=function(){qrLoaded=\!\!window.QRCode;cb();};s.onerror=function(){qrFail=true;cb();};  
    document.head.appendChild(s);  
  }  
  var TJ=\[\['kl','Batas kalibrasi espresso harian (pagi)'\],\['os','Opening dan Buka kasir pagi mulai'\],\['op','Batas kirim Opening dan Buka kasir pagi (jam buka \+ cek akhir)'\],\['cp','Closing pagi mulai (tampil dan bisa dikerjakan)'\],\['ce','Batas kirim Closing pagi dan Tutup kasir pagi'\],\['sw','Switch sore mulai (Middle pindah ke sore otomatis)'\],\['se','Switch sore ditutup'\],\['cs','Closing sore mulai (tampil dan bisa dikerjakan)'\],\['cl','Tutup kasir sore mulai'\],\['cx','Batas Closing sore (lewat tengah malam)'\],\['lk','Shift pagi dikunci, lupa pulang otomatis pulang'\],\['rs','Istirahat sore mulai'\]\];  
  var NJ=\[\['tl','Toleransi telat absen (menit)'\],\['rd','Jatah istirahat (menit)'\],\['kw','Cek Keliling tepat waktu sampai (menit setelah jam)'\],\['kt','Cek Keliling masih bisa diisi telat sampai (menit setelah jam)'\]\];  
  function aJam(box){  
    box.appendChild(h('p',{cls:'small muted',text:'Jam ini menentukan tahap mana yang terbuka waktu staf scan QR. Satu QR per area, isinya menyesuaikan jam dan shift orang yang scan. Telat hanya ditandai, tidak menggagalkan hari tuntas.'}));  
    var card=h('div',{cls:'card'}),ins={},nins={};  
    TJ.forEach(function(r){var i=h('input',{type:'time',id:'jm-'+r\[0\],value:T(r\[0\])});ins\[r\[0\]\]=i;card.appendChild(h('label',{cls:'f'},r\[1\],i));});  
    NJ.forEach(function(r){var i=h('input',{type:'number',min:'1',max:'240',id:'jn-'+r\[0\],value:String(NN(r\[0\]))});nins\[r\[0\]\]=i;card.appendChild(h('label',{cls:'f'},r\[1\],i));});  
    box.appendChild(card);  
    var sv=h('button',{type:'button',cls:'btn',text:'Simpan jam',id:'jmSave'}),inf=h('span',{cls:'saved'});  
    sv.addEventListener('click',function(){  
      var patch={};  
      for(var i=0;i\<TJ.length;i++){var v=ins\[TJ\[i\]\[0\]\].value;if(\!/^\\d{2}:\\d{2}\$/.test(v)){inf.textContent='Isi semua jam dulu.';return;}patch\[TJ\[i\]\[0\]\]=v;}  
      for(var j=0;j\<NJ.length;j++){var n=Math.round(+nins\[NJ\[j\]\[0\]\].value);if(\!(n\>=1&\&n\<=240)){inf.textContent='Menit harus 1 sampai 240.';return;}patch\[NJ\[j\]\[0\]\]=n;}  
      setCfg(patch);inf.textContent='Tersimpan';renderAll();  
    });  
    box.appendChild(h('div',{cls:'btnrow'},sv,inf));  
    box.appendChild(h('p',{cls:'small muted',text:'Staf tetap bisa pindah tahap lewat tombol "Bukan tahap ini?" di layar area. Head dan admin selalu bisa membuka tahap yang terkunci.'}));  
  }  
  function aQr(box){  
    box.appendChild(h('p',{cls:'small muted',text:'Cetak tiap QR dan tempel di areanya. Staf scan dengan kamera HP, login, lalu area itu langsung terbuka.'}));  
    if(\!BASEURL)box.appendChild(h('div',{cls:'banner info',text:'Alamat web app belum terbaca. Link di bawah memakai bagian "?area=" saja. Tempel di belakang link web app lo.'}));  
    var wrap=h('div',{cls:'panel',style:'gap:12px'});  
    AREAS.filter(function(a){return a.qr;}).forEach(function(a){  
      var link=(BASEURL\|\|'')+'?area='+a.id;  
      var card=h('div',{cls:'card qrbox'});card.appendChild(h('h3',{text:a.label}));  
      var er=h('div',{cls:'chips'});er.appendChild(h('span',{cls:'small muted',text:'Edit isi:'}));  
      (a.id==='ksr'?\['bk','tk'\]:a.id==='hd'?\['op','cp','sw','cl'\]:\['op','cp','sw','cl'\]).forEach(function(tp){  
        var n=Object.keys(S.tasks).filter(function(id){var t=S.tasks\[id\];return t.ar===a.id&\&t.tp===tp&\&inRange(t,today());}).length;  
        var eb=h('button',{type:'button',text:TH\[tp\].label+' ('+n+')'});  
        eb.addEventListener('click',function(){gotoEdit(a.id,tp);});er.appendChild(eb);  
      });  
      card.appendChild(er);  
      var holder=h('div',{id:'qr-'+a.id});card.appendChild(holder);card.appendChild(h('code',{text:link}));  
      wrap.appendChild(card);  
      loadQr(function(){if(qrLoaded&\&BASEURL){try{holder.textContent='';new window.QRCode(holder,{text:link,width:140,height:140});}catch(e){}}else if(\!holder.firstChild)holder.appendChild(h('p',{cls:'small muted',text:qrFail?'Pustaka QR nggak termuat. Pakai link di bawah untuk membuat QR.':'QR muncul setelah alamat web app terbaca.'}));});  
    });  
    \[\['kal','Kalibrasi (tempel dekat mesin espresso)','Langsung membuka panel Kalibrasi. Perlu login dan absen.'\],\['kop','Kopi (tempel di bar)','Buka tab Kopi, Bantu pilih. Referensi saja, tidak ada yang dicentang.'\]\].forEach(function(q){  
      var link2=(BASEURL\|\|'')+'?area='+q\[0\];  
      var c2=h('div',{cls:'card qrbox'});c2.appendChild(h('h3',{text:q\[1\]}));c2.appendChild(h('p',{cls:'small muted',text:q\[2\]}));  
      var hold2=h('div',{id:'qr-'+q\[0\]});c2.appendChild(hold2);c2.appendChild(h('code',{text:link2}));wrap.appendChild(c2);  
      loadQr(function(){if(qrLoaded&\&BASEURL){try{hold2.textContent='';new window.QRCode(hold2,{text:link2,width:140,height:140});}catch(e){}}else if(\!hold2.firstChild)hold2.appendChild(h('p',{cls:'small muted',text:qrFail?'Pustaka QR nggak termuat. Pakai link di bawah untuk membuat QR.':'QR muncul sebentar lagi…'}));});  
    });  
    box.appendChild(wrap);  
  }

  /\* \---------- data \---------- \*/  
  function downloadText(name,text){  
    try{var blob=new Blob(\[text\],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();document.body.removeChild(a);setTimeout(function(){URL.revokeObjectURL(a.href);},1000);return true;}catch(e){return false;}  
  }  
  function aData(box){  
    var szB=JSON.stringify(S).length,szK=Math.round(szB/1024);  
    box.appendChild(h('p',{cls:'small muted',id:'dataSize',text:'Ukuran data di perangkat ini: sekitar '+(szK\>=1024?(szK/1024).toFixed(1)+' MB':szK+' KB')+'. Versi app: '+BUILD\_L+'.'+(szB\>4\*1048576?' Data sudah besar. Kalau app terasa lambat, kabari Claude.':'')}));  
    box.appendChild(h('p',{cls:'small muted',text:'Cadangkan data secara berkala. Ini salinan seluruh catatan, staf, dan daftar tugas.'}));  
    if(SYNC){  
      var bk=h('div',{cls:'card',id:'bkCard'}),bkm=h('p',{cls:'small muted',id:'bkMsg',text:bkLast?'Cadangan otomatis terakhir: '+bkLast.slice(0,10)+'. Disimpan di folder "Cadangan Kopi Parang" di Drive, tiap 7 hari, 12 terakhir disimpan.':'Cadangan otomatis ke folder "Cadangan Kopi Parang" di Drive jalan tiap 7 hari saat aplikasi dibuka.'});  
      var bkb=h('button',{type:'button',cls:'btn quiet',id:'bBackupNow',text:'Cadangkan sekarang ke Drive'});  
      bkb.addEventListener('click',function(){  
        bkb.disabled=true;bkm.textContent='Menyalin…';  
        google.script.run.withSuccessHandler(function(r){bkb.disabled=false;if(r&\&r.denied){onDenied(r);return;}if(r&\&r.ok){bkLast=r.last\|\|bkLast;bkm.textContent='Cadangan dibuat di folder "Cadangan Kopi Parang" di Drive.';}else bkm.textContent='Cadangan gagal'+(r&\&r.err?': '+r.err:'.');})  
          .withFailureHandler(function(){bkb.disabled=false;bkm.textContent='Belum bisa menyalin (offline).';}).cadanganSekarang(KODE);  
      });  
      bk.append(h('h3',{text:'Cadangan otomatis'}),bkm,h('div',{cls:'btnrow'},bkb));box.appendChild(bk);  
    }  
    var ex=h('button',{type:'button',cls:'btn',text:'Cadangkan (.json)',id:'bExport'}),box2=h('textarea',{id:'exportBox',readonly:true,hidden:true,rows:'6'});  
    ex.addEventListener('click',function(){  
      var txt=JSON.stringify(S);  
      if(\!downloadText('kopi-parang-cadangan-'+today()+'.json',txt)){box2.hidden=false;box2.value=txt;box2.select();}  
    });  
    box.appendChild(h('div',{cls:'btnrow'},ex));box.appendChild(box2);  
    var file=h('input',{type:'file',accept:'application/json,.json',id:'fileImport',hidden:true});  
    var im=h('button',{type:'button',cls:'btn quiet',text:'Pulihkan dari file',id:'bImport'});  
    im.addEventListener('click',function(){file.value='';file.click();});  
    var conf=h('div',{cls:'banner info',hidden:true,id:'importConfirm'}),msg=h('p',{id:'importSummary'}),yes=h('button',{type:'button',cls:'btn',text:'Ganti data',id:'bImportYes'}),nox=h('button',{type:'button',cls:'btn quiet',text:'Batal'});  
    conf.append(msg,h('div',{cls:'btnrow',style:'margin-top:10px'},yes,nox));  
    file.addEventListener('change',function(){  
      var f=file.files&\&file.files\[0\];if(\!f)return;var rd=new FileReader();  
      rd.onload=function(){try{var pj=JSON.parse(String(rd.result));if(pj&\&pj.data&\&typeof pj.data==='object'&&\!pj.staff)pj=pj.data;var d=cleanAll(pj);var okAdm=Object.keys(d.staff).some(function(k){return d.staff\[k\].ad&&\!d.staff\[k\].off;});if(\!okAdm\|\|\!Object.keys(d.tasks).length){msg.textContent='File ini bukan cadangan v2 (nggak ada staf admin atau tugas). Data sekarang nggak diganti.';conf.hidden=false;pendingImport=null;yes.hidden=true;return;}yes.hidden=false;pendingImport=d;msg.textContent='File berisi '+Object.keys(d.staff).length+' staf, '+Object.keys(d.tasks).length+' tugas, '+Object.keys(d.days).length+' hari. Data sekarang akan diganti.';conf.hidden=false;}catch(e){msg.textContent='File nggak bisa dibaca.';conf.hidden=false;pendingImport=null;}};  
      rd.readAsText(f);  
    });  
    yes.addEventListener('click',function(){  
      if(\!pendingImport)return;var w=now();var next=pendingImport;pendingImport=null;  
      var u=w+1;lastU=u;  
      Object.keys(next.staff).forEach(function(k){next.staff\[k\].u=u;});Object.keys(next.tasks).forEach(function(k){next.tasks\[k\].u=u;});  
      Object.keys(next.rv).forEach(function(k){next.rv\[k\].u=u;});Object.keys(next.kn).forEach(function(k){next.kn\[k\].u=u;});Object.keys(next.sm\|\|{}).forEach(function(k){next.sm\[k\].u=u;});  
      if(next.cfg)next.cfg.u=u;  
      Object.keys(next.days).forEach(function(d){var day=next.days\[d\];DAYMAPS.forEach(function(k){Object.keys(day\[k\]).forEach(function(i){day\[k\]\[i\].u=u;});});if(day.pl)day.pl.u=u;});  
      next.wipeU=w;next.seeded=true;next.mig=next.mig\|\|0;S=next;migrate();persist();renderAll();  
    });  
    nox.addEventListener('click',function(){pendingImport=null;conf.hidden=true;});  
    box.append(h('div',{cls:'btnrow'},im),file,conf);  
    var wipe=h('button',{type:'button',cls:'btn quiet',text:'Mulai dari awal',id:'bWipe'}),wc=h('div',{cls:'banner',hidden:\!wipeArm,id:'wipeConfirm'}),wy=h('button',{type:'button',cls:'btn danger',text:'Ya, hapus semua',id:'bWipeYes'}),wn=h('button',{type:'button',cls:'btn quiet',text:'Batal'});  
    wc.append(h('p',{text:'Semua catatan, absen, staf, dan perubahan tugas dihapus di semua perangkat. Daftar kembali ke bawaan. Cadangkan dulu kalau masih perlu.'}),h('div',{cls:'btnrow',style:'margin-top:10px'},wy,wn));  
    wipe.addEventListener('click',function(){wipeArm=true;wc.hidden=false;});wn.addEventListener('click',function(){wipeArm=false;wc.hidden=true;});  
    wy.addEventListener('click',function(){var w=now();S=emptyState();S.wipeU=w;lastU=w+1;seed(w+1);persist();wipeArm=false;me=null;try{localStorage.removeItem(ME\_KEY);}catch(e){}renderAll();});  
    box.append(h('div',{cls:'btnrow'},wipe),wc);  
  }

  /\* \---------- tema \---------- \*/  
  var THEMES=\['system','light','dark'\],THEME\_LABEL={system:'Tema: ikut sistem',light:'Tema: terang',dark:'Tema: gelap'};  
  function applyTheme(t){var r=document.documentElement;if(t==='light'\|\|t==='dark')r.setAttribute('data-theme',t);else r.removeAttribute('data-theme');\$('\#bTheme').textContent=THEME\_LABEL\[t\]\|\|THEME\_LABEL.system;}  
  var theme='system';try{theme=localStorage.getItem(THEME\_KEY)\|\|'system';}catch(e){}  
  if(THEMES.indexOf(theme)\<0)theme='system';  
  applyTheme(theme);  
  \$('\#bTheme').addEventListener('click',function(){theme=THEMES\[(THEMES.indexOf(theme)+1)%3\];applyTheme(theme);try{localStorage.setItem(THEME\_KEY,theme);}catch(e){}});

  /\* \================= mulai \================= \*/  
  \$('\#lgGo').addEventListener('click',doLogin);  
  \$('\#lgPin').addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();doLogin();}});  
  \$('\#lgPin2').addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();doLogin();}});  
  var lastDay=today();  
  function checkDay(){var t=today();if(t===lastDay)return;lastDay=t;recDate=t;rMonth=monthStart(t);aDate=t;openKey='';kTahap='';safeRender();}  
  function maybePull(){if(\!SYNC\|\|document.hidden)return;if(Date.now()-lastPull\<5000)return;lastPull=Date.now();pull();}  
  document.addEventListener('visibilitychange',function(){if(\!document.hidden){checkDay();maybePull();}});  
  window.addEventListener('focus',function(){checkDay();maybePull();});  
  var lastSig='';  
  setInterval(function(){try{verCheck();offCheck();}catch(e){}checkDay();if(SYNC&&\!document.hidden&\&Date.now()-lastPull\>=30000){lastPull=Date.now();pull();}if(me&&\!document.hidden&&\!editing()){var sg=tickSig();if(\!openKey\|\|sg\!==lastSig)safeRender();lastSig=sg;}},30000);  
  window.addEventListener('storage',function(e){  
    if(e.key\!==KEY\|\|\!e.newValue)return;  
    try{S=mergeState(S,cleanAll(JSON.parse(e.newValue)));safeRender();}catch(x){}  
  });  
  var bkTried=false,bkLast='';  
  onReady=function(){if(\!me)restoreMe();smSyncSave();renderAll();try{verCheck();offCheck();}catch(e){}if(SYNC&&\!bkTried){bkTried=true;try{google.script.run.withSuccessHandler(function(r){if(r&\&r.denied){onDenied(r);return;}if(r&\&r.last)bkLast=r.last;}).withFailureHandler(function(){}).cadanganJikaPerlu(KODE);}catch(e){}}};

  storeOK=storageAvailable();  
  if(APP\_NAME){try{document.title=APP\_NAME;}catch(e){}}  
  if(storeOK){load();\$('\#storeNote').textContent='Tersimpan otomatis di browser ini.';}  
  else{\$('\#storeNote').textContent='Penyimpanan browser diblokir.';showBanner('Browser ini nggak mengizinkan penyimpanan (mungkin mode private). Catatan hanya tersimpan lewat sinkron Google Drive.');}  
  if(\!SYNC&&\!S.seeded&&\!Object.keys(S.tasks).length){seed(now());persist(true);}  
  if(\!SYNC){migrate();if(migPins())persist(true);}  
  restoreMe();  
  if(SYNC){  
    syncStatus('Menghubungkan ke Google Drive…');\$('\#storeNote').textContent='Sinkron ke Google Drive.';  
    renderAll();  
    var savedRev=null;try{savedRev=localStorage.getItem(REV\_KEY);}catch(e){}  
    kodeLoad();  
    if(KODE)pull();else showGate('');  
  }else renderAll();

  /\* hook uji \*/  
  window.\_\_kp={SUPS:SUPS,mgState:mgState,mgItems:mgItems,mgTodayList:mgTodayList,mgComplete:mgComplete,absRows:absRows,absDay:absDay,seedH:seedH,setKn:setKn,migrate:migrate,verCheck:verCheck,offCheck:offCheck,pinMatch:pinMatch,pinHashed:pinHashed,sha256:sha256,migPins:migPins,setKc:setKc,setCfg:setCfg,stSorted:stSorted,stNow:stNow,stSold:stSold,ptBytes:ptBytes,ptLines:ptLines,ptFallbackUrl:ptFallbackUrl,ptSupport:ptSupport,stdList:stdList,prepSku:prepSku,prepShelf:prepShelf,skNeeds:skNeeds,skFor:skFor,PREPS:PREPS,skSave:skSave,skNeedText:skNeedText,smSync:smSync,smBuild:smBuild,rpAgg:rpAgg,rpDates:rpDates,get ARCD(){return ARCD;},get S(){return S;},set S(v){S=v;},now:now,clock:function(d,t){TEST\_CLOCK=d?{d:d,t:t}:null;},renderAll:renderAll,sessionDefs:sessionDefs,dayStats:dayStats,streak:streak,today:today,mergeState:mergeState,cleanAll:cleanAll,canon:canon,kasCalc:kasCalc,kasText:kasText,supStatus:supStatus,ronSlots:ronSlots,kelTimes:kelTimes,flexCount:flexCount,T:T,NN:NN,JK:JK,doAbsen:doAbsen,midAuto:midAuto,autoPulang:autoPulang,canLanjut:canLanjut,reqLanjut:reqLanjut,decideLanjut:decideLanjut,startRest:startRest,restMin:restMin,endRest:endRest,restBlock:restBlock,attLate:attLate,stageLock:stageLock,stageOrder:stageOrder,setRn:setRn,lanjutCan:lanjutCan,shiftLockMin:shiftLockMin,itemsOf:itemsOf,prepTarget:prepTarget,cleanCfg:cleanCfg,cleanKc:cleanKc,migrate:migrate,simEnter:simEnter,simExit:simExit,needRead:needRead,markRead:markRead,pickShift:pickShift,cancelAtt:cancelAtt,spTotal:spTotal,supLevel:supLevel,hcProblems:hcProblems,mergeSes:newerSes,syncState:syncState,get SIM(){return SIM;},get me(){return me;},get synced(){return synced;}};  
})();