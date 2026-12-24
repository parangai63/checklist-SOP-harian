# Laporan website Operasional Kopi Parang

17 Desember 2026

## Ringkasan

Website Operasional Kopi Parang selesai dibuat untuk semua fitur yang direncanakan, tetapi belum siap dipakai kedai. Website masih berjalan di satu komputer, isinya masih data contoh, dan belum pernah dicoba di HP atau tablet asli.

Website ini menggantikan aplikasi checklist lama yang berjalan di Google Apps Script. Yang diperbaiki adalah keamanan login, hak akses tiap orang, dan jejak setiap perubahan.

Sebanyak 121 tes otomatis lolos. Alur pemakaiannya juga sudah dicoba di Chrome dengan ukuran layar HP dan tablet.

## Yang dikerjakan pada sesi ini

Semua pekerjaan berikut selesai pada 17 Desember 2026, dari rancangan sampai fitur terakhir.

1. **Rancangan.** Kode aplikasi lama dan dokumen serah terima dipelajari, lalu spesifikasi baru disetujui.
2. **Fitur inti.** Login, absensi, checklist dan persetujuan, serah terima, kasir, dan pengaturan admin.
3. **Operasional harian.** Stok, belanja, laporan, cek keliling, istirahat, kalibrasi, resep, maintenance, dan centang saat sinyal putus.
4. **Pelengkap.** Raport, rekap jam kerja, event, pelanggan loyal, dan cetak label.
5. **Lima tambahan.** Cadangan data, pola kerja, Ngulik, belajar kopi bertahap, dan kartu proses beans.

Isi dari aplikasi lama yang sudah dipindahkan antara lain 306 tugas checklist, resep, SOP, data beans, dan materi belajar kopi. Catatan harian lama, seperti absensi dan belanja, belum dipindahkan.

## Fitur

Ada empat level akun: admin, head, senior, dan junior. Dalam tabel, "staf" berarti head, senior, dan junior.

### Pekerjaan tiap shift

| Fitur | Kegunaan | Pengguna |
|---|---|---|
| Login | Pilih nama dan masukkan PIN 8 angka. Salah 5 kali mengunci akun 15 menit. | Semua |
| Absensi | Absen dari HP pribadi dalam radius 100 meter, atau dari tablet kedai. Telat ditandai setelah 15 menit. | Staf |
| Checklist area | Tugas opening, switch, dan closing untuk tiap area, lalu dikirim ke head. | Staf |
| Persetujuan | Head menyetujui area atau mengembalikannya dengan alasan. | Head, admin |
| Serah terima | Catatan shift sebelumnya wajib dibaca sebelum checklist terbuka. | Staf |
| Kasir | Buka dan tutup kasir. Setoran dan selisih dihitung otomatis. | PJ kasir, head |
| Cek keliling dan refill | Jadwal cek area, temuan, dan isi ulang perlengkapan. | Staf |
| Istirahat | Giliran istirahat shift sore, dengan minimal satu orang menjaga bar. | Staf |

### Stok, belanja, dan kopi

| Fitur | Kegunaan | Pengguna |
|---|---|---|
| Prepare dan stok | Sisa bahan, daftar yang perlu dibuat, dan cetak label. | Staf |
| Stok supplier | Restok, return, sisa, dan jumlah terjual. Harga hanya terlihat head dan admin. | Staf |
| Belanja | Catat barang dan foto nota. Saldo langsung berkurang, lalu kembali kalau belanjanya ditolak. | Staf |
| Laporan | Kendala, barang rusak, dan waste. | Staf |
| Kalibrasi | Resep espresso dan filter per shift, dicicipi oleh rekan lain. | Staf |
| Resep dan panduan | Resep, SOP, beans, dan materi belajar kopi. Head dan admin mengubahnya dengan alasan. | Semua |
| Kartu proses beans | Proses, fermentasi, oksigen, dan air, lengkap dengan sumber infonya. | Semua |
| Ngulik | Catatan cicipan, ide, dan pertanyaan tamu untuk tiap beans. | Semua |
| Belajar kopi bertahap | Level 2 dan 3 terbuka setelah head mengizinkan. | Staf |
| Maintenance | Jadwal perawatan alat yang berulang. Langganan dan biaya hanya terlihat head dan admin. | Staf |

### Pemantauan dan pengaturan

| Fitur | Kegunaan | Pengguna |
|---|---|---|
| Dashboard | Semua hal yang menunggu tindakan head. | Head, admin |
| Raport | Ringkasan harian, mingguan, bulanan, dan per orang. Staf hanya melihat raportnya sendiri. | Semua |
| Pola kerja | Keterlambatan atau area dikembalikan yang sering berulang. | Head, admin |
| Rekap jam kerja | Per bulan, atau siklus tanggal 29 sampai 28. Staf hanya melihat jamnya sendiri. | Semua |
| Event dan pengumuman | Event, meeting, reservasi, task, dan tanda sudah dibaca. | Semua |
| Pelanggan loyal | Favorit, alergi, dan ulang tahun, dengan izin pelanggan. | Staf |
| Pengaturan | Staf, tugas, bahan, supplier, jam, hari libur, QR area, lokasi, dan perangkat. | Admin |
| Unduh Excel | Absensi, kasir, belanja dan dompet, waste, serta tagihan supplier. | Head, admin |
| Riwayat dan cadangan | Siapa mengubah apa dan kapan, serta unduhan seluruh data. | Admin |

## Cara pemakaian

Staf memulai dari halaman Tugas, sedangkan head dan admin memantau dari Dashboard. Menu lain ada di Lainnya.

### Masuk pertama kali

1. Buka alamat website. Selama uji coba, alamatnya `http://localhost:5175` di komputer pengembangan.
2. Pilih nama, lalu masukkan PIN 8 angka.
3. Ganti PIN awal dari admin saat diminta.

PIN akun contoh ada di [README](../README.md).

### Staf, dari awal sampai akhir shift

1. Di halaman Tugas, pilih jam kerja dan posisi, lalu tekan **Absen masuk**. Dari HP pribadi, izinkan akses lokasi.
2. Tekan **Baca serah terima** kalau ada catatan dari shift sebelumnya.
3. Buka area atau pindai QR area, lalu tekan **Mulai mengerjakan**.
4. Centang tugas yang selesai. Beri alasan untuk tugas yang tidak dikerjakan.
5. Kirim area ke head. Kalau dikembalikan, baca alasannya, perbaiki, lalu kirim lagi.
6. Catat belanja, kendala, prepare, kalibrasi, dan keliling saat terjadi.
7. Sebelum pulang, tulis serah terima, tekan **Absen keluar**, dan masukkan PIN.

### Head

1. Absen dengan posisi head bar.
2. Buka Dashboard, lalu setujui atau kembalikan area yang sudah dikirim.
3. Periksa belanja, selisih kas, lokasi absen, dan permintaan lanjut shift.
4. Buka Raport untuk melihat ringkasan dan pola kerja.
5. Buka materi Level 2 dan 3 untuk staf yang sudah siap.

### Admin

1. Simpan titik lokasi kedai saat berada di kedai.
2. Tambahkan akun staf, lalu berikan PIN awalnya langsung ke orangnya.
3. Tandai tablet kedai sebagai perangkat milik kedai. Tablet akan terkunci setelah 5 menit tidak dipakai.
4. Lengkapi bahan, supplier, jam, hari libur, dan jadwal keliling.
5. Cetak QR dan tempel di tiap area.
6. Unduh cadangan data seminggu sekali dan simpan di tempat aman. Isinya memuat nomor HP pelanggan dan data kas.

## Kekurangan

Kekurangan terbesar adalah website belum online dan belum diuji di kondisi kedai.

### Harus dibereskan sebelum dipakai kedai

| Kekurangan | Dampak | Yang dibutuhkan |
|---|---|---|
| Belum online | Staf belum bisa membukanya dari HP masing-masing. | Server. Paket gratis Vercel hanya untuk pemakaian non-komersial. |
| Belum diuji di HP, tablet, dan printer label asli | Masalah GPS, kamera, atau Bluetooth mungkin baru terlihat di kedai. | Uji coba di kedai |
| Pekerjaan terbaru hanya ada di satu komputer | Bisa hilang kalau komputernya rusak. | Repo GitHub berstatus Private |
| Catatan lama belum dipindahkan | Riwayat absensi, belanja, dan pelanggan mulai dari kosong. | Salinan data aplikasi lama |
| Sebagian isi belum lengkap | Minimum stok, umur simpan, harga supplier, saldo dompet, beberapa resep, dan kartu proses beans perlu diisi. | Data dari head dan admin |
| Cadangan masih manual | Data berisiko hilang kalau admin lupa mengunduh. | Server dengan cadangan harian |

### Batasan saat ini

- Absensi, kasir, dan persetujuan wajib online. Saat sinyal putus, hanya centang tugas dan isian stok yang bisa disimpan sementara.
- Lokasi GPS bisa dipalsukan. Absen yang jauh atau lokasinya tidak terbaca tetap tercatat, lalu dikonfirmasi head.
- Cetak label lewat Bluetooth tidak bisa dari iPhone atau Safari.
- Foto nota tidak ikut berkas cadangan.
- Angka penjualan dari Runchise masih disalin manual saat tutup kasir.

### Belum ada

- Hitung gaji dalam rupiah, karena aturannya belum ditentukan.
- Notifikasi ke HP, yang baru bisa dibuat setelah website online.
- Impor otomatis dari Runchise, yang membutuhkan contoh laporannya.
- Foto bukti closing.
- Cabang kedua dan sambungan ke aplikasi lain, yang sengaja ditunda.

## Langkah berikutnya

1. Coba website sebagai admin, head, senior, dan junior, lalu catat yang kurang atau salah.
2. Simpan project ke repo GitHub berstatus Private.
3. Pasang di Vercel dan Supabase untuk uji coba.
4. Uji di HP, tablet, dan printer label asli di kedai.
5. Lengkapi isi yang kosong dan pindahkan data lama.
6. Jalankan bersama aplikasi lama sampai hasilnya cocok, baru pindah sepenuhnya.
