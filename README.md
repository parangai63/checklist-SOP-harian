# Operasional Kopi Parang

App operasional kedai: login staf, absensi, checklist, kasir, dan stok. Pengganti app Google Apps Script. Aturan dan rancangan lengkap ada di [docs/SPESIFIKASI.md](docs/SPESIFIKASI.md).

## Progres

- [x] Kerangka project, login PIN, daftar perangkat, kelola staf, riwayat perubahan
- [x] Absensi: lokasi GPS, middle, lanjut shift, koreksi, rekap bulanan
- [x] Checklist dan approval, dashboard head dan admin, kelola tugas
- [x] Serah terima
- [x] Buka dan tutup kasir, tinjauan selisih, laporan kasir
- [x] Pengaturan admin: jam tahap, modal kasir, hari libur, QR area
- [x] Prepare dan stok, stok supplier
- [x] Laporan dan belanja: dompet, foto nota, approval, barang rusak, kendala, waste
- [x] Cek keliling, refill, istirahat
- [x] Kalibrasi, resep, SOP, beans, dan materi belajar
- [x] Maintenance dan langganan
- [x] Centang saat sinyal putus
- [x] Event, meeting, reservasi, task, dan pengumuman
- [x] Pelanggan loyal
- [x] Raport harian, mingguan, bulanan, dan per orang
- [x] Rekap jam kerja siklus tanggal 29 sampai 28
- [x] Cetak label prepare lewat printer thermal
- [x] Pola kerja di raport, Ngulik, belajar kopi bertahap, dan kartu proses beans
- [x] Unduh cadangan data dan pemulihannya
- [x] Unduh Excel: absensi, kasir, belanja dan dompet, waste dan barang rusak, dan supplier
- [x] Hapus catatan harian atau semua data, dan pulihkan cadangan (khusus admin)
- [ ] Uji coba di Vercel dan Supabase, lalu di HP dan tablet asli (setelah semua fitur selesai)

## Menjalankan di komputer

Butuh Node 20 ke atas dan Docker Desktop yang sudah menyala.

```bash
docker compose up -d

cd backend
npm install
cp .env.example .env
npm run db:deploy      # membuat tabel
npm run db:bawaan      # menambah tugas, bahan, dan supplier bawaan yang belum ada (sudah termasuk di db:contoh)
npm run db:contoh      # data contoh, hanya untuk database lokal yang kosong
npm run dev            # http://localhost:4200
```

Di terminal kedua:

```bash
cd frontend
npm install
npm run dev            # http://localhost:5175
```

Data contoh: PIN semua akun `25802580`. Ada satu akun untuk tiap role: Admin, Head Bar, Senior Bar, dan Junior Bar.

Resep dan nama beans ada di `data/isi-kedai.json`, yang sengaja tidak masuk Git. Simpan cadangannya sendiri. Tanpa berkas itu, `db:bawaan` tetap jalan dan resepnya kosong.

App yang sudah dibuild bisa dibuka tanpa sinyal (`npm run build` lalu `npm run preview`). Saat `npm run dev` bagian ini mati.

## Cetak label

Memakai Bluetooth langsung dari Chrome (Android atau komputer) dan hanya jalan di halaman HTTPS atau `localhost`. Coba dulu lewat Profil, lalu "Tes printer label". Safari dan iPhone tidak mendukungnya, jadi pakai "Cetak lewat perangkat".

## Cadangan dan pemulihan

Admin mengunduhnya dari Lainnya, lalu "Cadangan data". Berkasnya memuat nomor HP pelanggan dan data kas, jadi simpan di tempat yang aman dan jangan masukkan ke Git. PIN dan foto nota tidak ikut.

### Pulihkan data dari website

Khusus admin: Lainnya, "Cadangan data", lalu "Pulihkan data". Pilih berkasnya dan masukkan PIN. Hanya bisa saat aplikasi kosong (setelah "Hapus semua data"), dan berkasnya paling besar 4 MB. Admin yang memulihkan tetap memakai PIN-nya. PIN staf lain, termasuk admin lain, direset lewat halaman Staf.

### Pulihkan dari server

Untuk database baru yang kosong, atau berkas di atas 4 MB:

```bash
cd backend
npm run db:deploy
npm run db:pulihkan -- "C:/lokasi/cadangan-kopi-parang-2026-12-17.json.gz"
```

Jangan menjalankan `db:bawaan`, `db:contoh`, atau `siapkan` sebelumnya. Perintah ini menampilkan PIN awal admin satu kali. PIN staf lain direset admin lewat halaman Staf.

### Hapus catatan harian

Khusus admin: Lainnya, "Cadangan data", lalu "Hapus catatan harian". Cocok untuk membersihkan data uji coba. Pengamannya sama dengan "Hapus semua data", dengan kalimat `HAPUS CATATAN`. Staf dan PIN, tugas, bahan, supplier, resep, SOP, pelanggan, riwayat, dan pengaturan tetap ada. Daftar tabelnya di `backend/src/services/resetService.ts`; tabel baru wajib dimasukkan ke salah satu daftar.

### Hapus semua data

Khusus admin: Lainnya, "Cadangan data", lalu "Hapus semua data". Wajib mengunduh cadangan (paling lama 30 menit sebelumnya), mengetik `HAPUS SEMUA`, dan memasukkan PIN. Yang tersisa hanya akun admin itu, perangkatnya, dan satu catatan riwayat. Foto nota tidak ada di cadangan, jadi hilang permanen.

Untuk mengisi lagi tugas, bahan, dan dokumen bawaan, jalankan `npm run db:bawaan`. Kalau mau memulihkan cadangan, jangan jalankan itu dulu, karena pemulihan butuh aplikasi yang kosong.

## Tes

```bash
cd backend
npm test               # memakai database terpisah: operasional_test
npm run typecheck
```

## Server baru

1. Isi environment sesuai `backend/.env.example` dan `frontend/.env.example`. Di belakang proxy, `TRUST_PROXY` dan `CORS_ORIGIN` wajib diisi.
2. `npm run db:deploy`
3. `npm run siapkan` untuk membuat akun admin pertama. Jangan memakai `db:contoh`.

Repo ini harus Private. Data asli kedai, PIN, dan `.env` tidak boleh masuk Git.
