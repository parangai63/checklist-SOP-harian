# Operasional Kopi Parang: Spesifikasi

Status: **disetujui 17 Desember 2026**. Progres pengerjaan ada di [README](../README.md).

Dokumen ini menjadi acuan utama saat coding. Kalau kode dan dokumen berbeda, sepakati dulu mana yang benar.

Sumber: kode Paket H2 (9 Des 2026), Serah Terima untuk Tim IT (8 Des 2026), dan Rangkuman Diskusi (9 Des 2026). File server `.gs` dan data asli belum pernah dibaca.

## 1. Tujuan

Membangun ulang app operasional Kopi Parang (sekarang di Google Apps Script) sebagai web app dengan server dan database sendiri. App dipakai sekitar 8 akun di satu kedai, lewat HP dan tablet Android.

Yang diperbaiki dari app lama:

- Login dan hak akses diperiksa di server, bukan di perangkat.
- Perubahan disimpan per catatan, bukan mengirim seluruh data sekaligus.
- Setiap perubahan penting punya jejak: siapa, kapan, dan nilai sebelumnya.
- Absensi tersimpan permanen, tidak hanya 75 hari, supaya bisa menjadi dasar gaji.

## 2. Keputusan yang sudah disepakati

| Hal | Keputusan |
|---|---|
| Cara pengerjaan | Bangun ulang, bukan memindahkan HTML lama |
| Hubungan dengan app lain | Berdiri sendiri. Tidak terhubung ke Parang Ops, Keuangan, atau Yantos |
| Belanja | Saldo dompet langsung berkurang dengan status "menunggu", lalu dikembalikan kalau ditolak |
| Kasir baru | Runchise menggantikan Majoo |
| Server sementara | Vercel dan Supabase, nanti disesuaikan saat server baru tersedia |

Konsekuensi app terpisah: absensi, stok, dan resep juga ada di Parang Ops. Selama belum dihubungkan, kedai perlu menentukan app mana yang diisi untuk tiap data supaya staf tidak mengisi dua kali.

## 3. Teknologi

| Bagian | Pilihan |
|---|---|
| Frontend | React 18, TypeScript, Vite 5, Tailwind 3, react-router |
| Backend | Express 4, TypeScript, Prisma 5 |
| Database | PostgreSQL (lokal lewat Docker, online di Supabase) |
| Tes | Vitest |
| Port lokal | Backend 4200, frontend 5175, PostgreSQL 5434 |

Struktur kode mengikuti Yantos: `routes` → `controllers` → `services`, dengan aturan hitung murni di `engine/` supaya mudah dites.

Supaya mudah pindah server nanti:

- Hanya memakai PostgreSQL standar lewat Prisma. Tidak memakai Supabase Auth atau fungsi khusus Supabase.
- Penyimpanan foto dibungkus satu modul, sehingga penyedianya bisa diganti.
- Backend tetap bisa berjalan sebagai server Node biasa.
- Alamat dan rahasia hanya dibaca dari environment.

## 4. Peran dan hak akses

Level akun dan posisi kerja adalah dua hal berbeda. Level melekat pada akun, posisi dipilih saat absen.

- **Level:** admin, head, senior, junior.
- **Posisi:** head bar, bar, runner/dapur, head pengganti, kasir.

| Tindakan | Junior dan senior | Head | Admin |
|---|---|---|---|
| Absen dan mengerjakan checklist | Ya | Ya | Tidak, akun admin hanya mengatur dan memeriksa |
| Mengisi kasir | Kalau menjadi PJ kasir, atau belum ada PJ | Ya | Tidak |
| Menyetujui area | Hanya saat absen sebagai head pengganti | Saat absen sebagai head di shift itu | Ya |
| Meninjau selisih kasir | Tidak | Ya, bukan kasnya sendiri | Ya |
| Menyetujui belanja | Tidak | Ya, bukan belanjanya sendiri | Ya |
| Memperbaiki absensi | Tidak | Ya, alasan wajib diisi | Ya, alasan wajib diisi |
| Melihat absensi orang lain | Tidak | Ya | Ya |
| Membuka materi kopi Level 2 dan 3 untuk staf | Tidak | Ya | Ya |
| Mengatur staf, tugas, dan jam | Tidak | Tidak | Ya |
| Mengunduh Excel absensi, kasir, belanja, supplier, dan waste | Tidak, termasuk head pengganti | Ya | Ya |
| Mengunduh cadangan data | Tidak | Tidak | Ya |
| Memulihkan cadangan data | Tidak | Tidak | Ya, saat aplikasi kosong, dengan PIN |
| Menghapus catatan harian | Tidak | Tidak | Ya, dengan cadangan, ketik ulang, dan PIN |
| Menghapus semua data | Tidak | Tidak | Ya, dengan cadangan, ketik ulang, dan PIN |

Head pengganti hanya untuk akun yang diizinkan admin, dan hanya kalau belum ada head di shift itu.

**Login:** pilih nama lalu PIN tepat 8 angka, sama untuk semua role. PIN disimpan sebagai hash scrypt di server dan tidak pernah dikirim ke perangkat. Percobaan salah dibatasi. PIN awal dibuat admin per orang dan wajib diganti saat login pertama.

PIN awal berupa 8 angka acak yang tampil sekali ke admin. Salah 5 kali mengunci akun 15 menit. Sesi berlaku 16 jam dan hanya di perangkat tempat masuknya.

Setiap akun bisa mengganti nama dan PIN sendiri di Profil. Nama tidak boleh kembar, dan perubahannya tercatat di riwayat. Catatan lama tetap memakai nama saat catatan itu dibuat.

Aplikasi langsung membuka daftar nama, tanpa pendaftaran perangkat. Artinya nama dan level staf bisa dilihat siapa pun yang tahu alamatnya. Perangkat dicatat otomatis saat PIN pertama kali benar, dan admin bisa mencabutnya.

## 5. Aturan waktu

- Zona waktu WIB. Tanggal `YYYY-MM-DD`, jam `HH:MM`.
- Hari kerja berganti jam 03.00. Jam 01.00 masih termasuk hari kerja sebelumnya.
- Waktu pencatatan memakai jam server.

| Jam kerja | Mulai | Selesai |
|---|---|---|
| Pagi | 06.00 | 15.00 |
| Middle 1 | 09.00 | 18.00 |
| Middle 2 | 13.00 | 22.00 |
| Sore | 15.00 | 24.00 |

Nilai awal berikut berasal dari app lama dan bisa diubah admin:

| Tahap | Dibuka | Batas kirim |
|---|---|---|
| Opening dan buka kasir pagi | 05.30 | 07.15 |
| Closing pagi | 12.00 | 15.30 |
| Tutup kasir pagi | 14.30 | 15.30 |
| Switch sore | 14.30 | 16.30 |
| Buka kasir sore | 14.30 | 15.30 |
| Closing sore | 20.00 | 01.00 |
| Tutup kasir sore | 21.00 | 01.00 |

## 6. Tahap 1: inti

### 6.1 Absensi
- Absen masuk memilih jam kerja dan posisi. Dibuka 30 menit sebelum jam masuk, dan ditandai telat setelah lewat 15 menit.
- Dari perangkat milik kedai, absen langsung sah. Perangkat ini ditandai admin dan terkunci otomatis setelah 5 menit tidak disentuh.
- Dari HP pribadi, lokasi GPS dibaca satu kali saat tombol absen masuk atau keluar ditekan. Dalam radius kedai (awal 100 meter) langsung sah. Di luar radius, kurang teliti, atau tidak terbaca: tetap tercatat, tetapi perlu konfirmasi head.
- Yang disimpan hanya jaraknya, bukan koordinat staf. Titik kedai diatur admin dari HP saat berada di kedai.
- GPS bisa dipalsukan. Kalau disalahgunakan, tambahkan QR yang berganti di tablet kedai.
- Absen keluar memakai PIN. Absen masuk yang salah pilih bisa dibatalkan selama belum mengerjakan tugas.
- Head memperbaiki jam dengan alasan, tetapi tidak untuk absennya sendiri.
- Middle mulai di pagi lalu otomatis pindah ke sore.
- Lanjut dari pagi ke sore perlu persetujuan head.
- Shift pagi yang lupa absen keluar ditutup otomatis jam 16.00 dan diberi tanda.
- Shift sore yang lupa absen keluar dibiarkan terbuka sampai head mengisinya.
- Total jam dihitung per hari dan per bulan.

### 6.2 Checklist dan approval
- Area: Bar, Guest area, Kamar mandi, Dapur, Halaman, Kasir, dan Head.
- Status area: belum → dikerjakan → menunggu approval → disetujui, atau dikembalikan dengan alasan.
- Staf yang memulai menjadi PIC. Yang ikut mencentang tercatat sebagai pembantu.
- Tugas yang tidak dikerjakan wajib diberi alasan.
- Semua tugas harus dicentang atau diberi alasan sebelum dikirim.
- Terlambat hanya ditandai, tidak menggagalkan pekerjaan.
- Head yang menyetujui areanya sendiri diberi tanda dan perlu konfirmasi admin.
- Menambah atau menghapus tugas berlaku mulai tanggal tertentu. Perubahan teks langsung berlaku, tetapi nama di riwayat tidak ikut berubah.
- Isi awal: daftar lengkap app lama (306 tugas, termasuk tugas isi ulang). Versi ringkas tidak dipakai.
- Head yang bertugas bisa mengambil alih area yang ditinggal pengerjanya, dan boleh mengisi susulan setelah shift ditutup.
- Tugas pribadi dan rutin head tidak perlu approval.

### 6.3 Serah terima
- Wajib dibaca sebelum mencentang tugas.
- Menampilkan tugas belum selesai, area yang dikembalikan, selisih kas, dan catatan head.
- Diambil dari shift terakhir yang ada orangnya, sampai 7 hari ke belakang, jadi hari libur terlewati.
- Yang ikut bekerja di shift sebelumnya (middle dan lanjut shift) tidak wajib membaca.
- Catatan head dan catatan prepare hanya bisa diisi head yang bertugas.

### 6.4 Kasir
- Diisi penanggung jawab kasir shift itu. Head bisa menggantikan.
- Buka kasir: kas di laci, pecahan, dan baterai. Modal awal Rp500.000, bisa diubah admin.
- Tutup kasir: tunai, EDC, QRIS, compliment, tagihan, kas fisik, pembelian, dan sisa pastry serta tiramisu.
- Setoran = kas fisik − modal.
- Selisih = setoran − (tunai − pembelian).
- Catatan wajib diisi kalau ada selisih. Head lain atau admin menandainya "sudah ditinjau". Tinjauan batal kalau angkanya berubah.
- Buka dan tutup kasir tidak bisa dimulai sebelum jamnya, kecuali oleh head.
- Angka kas hanya terlihat oleh pemegang kasir, head, dan admin.
- Daftar sisa yang wajib dihitung mengikuti menu Supplier milik admin.
- Tombol salin teks laporan untuk grup WhatsApp tetap ada.

**Runchise:** staf cukup menyalin total tunai, EDC, dan QRIS dari laporan Runchise. App tidak mencatat ulang transaksi penjualan. Impor file atau API baru dirancang setelah ada contoh laporan atau dokumentasi resminya.

### 6.5 Pengaturan admin
Staf, reset PIN, perangkat, tugas, jam tahap, modal kasir, hari libur, titik kedai, dan QR area. Jam pindah middle (14.30) dan jam shift ditutup (16.00 dan 01.00) tetap, karena mengubahnya akan mengubah hitungan absensi lama.

## 7. Tahap 2: operasional harian

- **Cek keliling:** jadwal awal 09.00, 11.00, 17.00, dan 20.00. Temuan ditandai sampai dibenahi. Sampai 30 menit dihitung tepat waktu, sampai 60 menit ditandai telat, setelah itu hanya head yang bisa mengisi susulan. Bar dicek head minimal 2 kali per shift, waktunya bebas. Semua jadwal, batas, dan jenis temuan diatur admin.
- **Refill** per area dan shift, tidak menahan tombol Kirim. Yang sudah diisi dan yang belum dicek ikut serah terima.
- **Istirahat** shift sore: mulai 21.00, 20 menit, sekali per absen, dengan minimal satu orang menjaga bar. Head bisa mengizinkan orang lain walau penjaga kurang.
- **Prepare dan stok:** sisa dicatat saat closing pagi dan malam. Yang di bawah minimum masuk daftar "perlu dibuat", dan berkurang begitu prepare dicatat. Bahan tanpa minimum hanya ditandai kalau habis. Target sebelum 10.00 mengikuti hari yang diatur admin.
- **Stok supplier:** restok, return, dan hitung sisa, sebagai dasar jumlah terjual dan tagihan. Tutup kasir yang dikirim otomatis menjadi hitungan sisa. Terjual hanya dihitung di antara dua hitungan sisa. Harga beli dan tagihan hanya terlihat oleh head dan admin.
- **Kalibrasi:** espresso dan filter per shift. Beans harian wajib dikalibrasi pagi sebelum 08.00 (bisa diubah admin). Rekan lain mencicipi lalu mengonfirmasi atau memberi catatan rasa. Shift berikutnya bisa memakai resep yang sama. Kalibrasi ulang wajib alasan, dan versi lamanya tersimpan.
- **Maintenance dan langganan:** jadwal berulang. Lewat waktu pengerjaannya ditandai terlewat. Langganan, biaya, dan vendor hanya terlihat head dan admin.
- **Laporan:** belanja, barang rusak, kendala, dan waste.
- **Resep dan panduan:** resep menu dan prepare, SOP, beans, dan materi belajar. Dibaca semua staf, diubah head dan admin dengan alasan. Setiap versi punya riwayat.

**Belanja:** staf mengisi barang, nominal, dan foto nota. Saldo langsung berkurang dengan status "menunggu". Head atau admin menyetujui atau menolak. Kalau ditolak, nominal kembali ke saldo dan catatannya tetap tersimpan.

- Tanpa nota, catatan alasannya wajib diisi.
- Head tidak menilai belanjanya sendiri. Admin bisa mengoreksi keputusan yang sudah dibuat.
- Pencatat bisa menghapus belanjanya selama masih menunggu.
- Isi dompet dan ambil uang dicatat head atau admin. Saldo boleh minus dan diberi tanda. Di bawah Rp50.000 dianggap menipis.
- Belanja dari laci kasir tetap dicatat di tutup kasir, bukan di dompet.
- Foto dikecilkan di perangkat, tanpa data lokasi, dan disimpan di database lewat `services/photoService.ts`.

**Kendala** tetap terbuka dan ikut setiap serah terima sampai head atau admin menandainya selesai.

**Waste:** kalibrasi espresso dihitung 20 g per pull shot, filter sesuai dose. Waste prepare mengurangi perkiraan stok prepare. Nama beans diambil dari daftar kalibrasi dan dokumen beans.

**Unduh Excel** (level head dan admin, setiap unduhan tercatat di riwayat):

- Absensi per bulan atau siklus gaji, semua staf atau satu orang: rekap jam kerja dan rincian tiap absen. Tanpa rupiah.
- Laporan kasir per bulan: tutup kasir, buka kasir, dan pembelian dari laci.
- Belanja dan dompet per bulan, dengan saldo awal dan akhir. Pembelian dari laci tidak ikut, supaya tidak terhitung dua kali.
- Waste dan barang rusak per bulan.
- Supplier per rentang tanggal, paling panjang satu tahun: terjual, tagihan, dan riwayat. Tagihan memakai harga saat diunduh, jadi unduh sebelum harga diganti.

**Sinyal putus:** centang tugas dan isian stok masuk antrean di perangkat, lalu dikirim saat tersambung. Absensi, kasir, dan approval wajib online. Yang bisa dibuka tanpa sinyal hanya halaman yang pernah dibuka dalam 12 jam terakhir. Kalau dua orang mencentang tugas yang sama, centang yang lebih baru menang. Isian yang ditolak server ditampilkan beserta alasannya.

## 8. Tahap 3: pelengkap

- **Raport** harian, mingguan (Senin sampai Minggu), dan bulanan, dihitung langsung dari catatan aslinya. Nilai checklist = tugas selesai dibagi tugas yang seharusnya selesai, hanya untuk shift yang ada orangnya dan batas kirimnya sudah lewat. Tugas pribadi dan rutin head tidak ikut. Raport kedai hanya untuk head dan admin. Staf melihat raportnya sendiri.
- **Rekap jam kerja** siklus tanggal 29 sampai 28, dinamai menurut bulan berakhirnya. Hanya hari dan jam, tanpa rupiah. Di tahun tanpa 29 Februari, siklus Maret mulai tanggal 1.
- **Event, meeting, task, dan pengumuman** dibuat head dan admin. Reservasi boleh dicatat staf yang bertugas. Tampil di halaman Tugas pada hari itu dan sehari sebelumnya, 3 hari sebelumnya kalau penting, dan 3 hari untuk pengumuman. Task tampil sampai selesai. Kalau isinya diubah, semua orang diminta membaca ulang. Nomor HP tamu tersembunyi dari staf setelah harinya lewat.
- **Pelanggan loyal:** hanya disimpan kalau pelanggannya setuju. Staf membukanya saat bertugas, dengan nomor HP disamarkan. Data yang dihapus benar-benar dikosongkan, dan riwayat perubahan hanya mencatat nama kolomnya.
- **Label prepare** 58 mm lewat Bluetooth (EPPOS RPP02), isinya sama seperti app lama: SKU, item, batch, tanggal produksi, kedaluwarsa, dan PIC. Cadangannya dialog cetak perangkat.
- **Pola kerja** di raport per orang: telat masuk, lupa absen keluar, area terlambat dikirim, dan area dikembalikan. Muncul kalau terjadi di 3 hari berbeda dalam 7 hari, dilihat dari 30 hari terakhir. Hanya head dan admin yang melihatnya, sebagai bahan ngobrol, bukan nilai.
- **Ngulik:** catatan tim per beans (cicip, ide, pertanyaan tamu, lain). Penulis bisa membatasinya untuk head dan admin saja. Dihapus oleh penulisnya, head, atau admin.
- **Belajar kopi bertahap:** kelompok yang diawali "Level 2" atau "Level 3" terkunci sampai head membukanya per staf. Isinya tidak dikirim ke perangkat selama terkunci. Satu materi Level 1 tampil di halaman Tugas setiap hari, bergiliran.
- **Kartu proses beans:** proses dasar, gaya fermentasi, oksigen, dan air dengan pilihan tetap, ditambah waktu dan suhu, pengeringan, serta sumber dan tanggal infonya. Selalu ditulis sebagai info dari sumber, bukan hasil uji kedai.

Belum termasuk: hitung gaji dalam rupiah, notifikasi HP, cabang kedua, dan foto bukti closing.

## 9. Rancangan data

**Tabel biasa** untuk catatan yang dihitung dan diaudit: staf, sesi login, perangkat, absensi, tugas, sesi area, centang tugas, approval, serah terima, kasir, belanja, dompet, stok, kalibrasi, maintenance, event, pelanggan, dan log aktivitas.

**JSON di dalam tabel** untuk isi yang bentuknya sering berubah: resep, SOP, data beans, dan materi belajar.

Aturan umum:

- Uang disimpan sebagai bilangan bulat rupiah.
- Data tidak dihapus permanen, hanya ditandai. Pengecualian: data pribadi pelanggan dikosongkan saat dihapus, dan admin bisa menghapus catatan harian atau semua data sekaligus.
- Log aktivitas menyimpan nilai lama dan baru untuk absensi, kasir, belanja, approval, dan staf.
- Dua orang mengubah catatan yang sama: simpanan kedua ditolak dengan pesan untuk memuat ulang. Centang tugas tidak terpengaruh karena disimpan per tugas.

## 10. Migrasi dari app lama

**Yang harus tetap sama:** ID area, ID tugas, ID staf, dan parameter QR `?area=`. Nilainya `bar`, `gst`, `km`, `dpr`, `hlm`, `ksr`, `hd`, ditambah `kal` (Kalibrasi) dan `kop` (Kopi).

**QR cetakan:** QR lama berisi alamat Apps Script. Jadi QR perlu dicetak ulang, atau app lama diubah menjadi halaman pengalih ke alamat baru.

Data master dan catatan di bagian `kn` memakai 16 awalan. Semuanya harus dipindahkan atau sengaja dilewati:

| Awalan | Isi | Awalan | Isi |
|---|---|---|---|
| `b_` | Beans | `n_` | Catatan maintenance |
| `r_` | Resep filter | `c_` * | Pelanggan |
| `e_` | Beans espresso | `v_` * | Event dan task |
| `s_` | SOP | `w_` * | Tanda sudah baca |
| `x_` | Stok prepare | `g_` * | Buku stok supplier |
| `l_` | Laporan | `q_` * | Riwayat perubahan resep |
| `p_` | Resep prepare dan menu | `y_` * | Catatan beans (Ngulik) |
| `m_` | Maintenance | `z_` * | Versi app, tidak dipindahkan |

Tanda * berarti tidak tercantum di dokumen Serah Terima.

PIN lama tidak dipindahkan. Admin membuat PIN awal baru untuk setiap orang.

Langkah pindah:

1. Skrip impor dijalankan berulang pada salinan data, lalu jumlah tiap jenis data dicocokkan.
2. Uji paralel setelah tahap 2 selesai. Apps Script tetap menjadi sistem utama.
3. Pindah setelah closing: bekukan app lama, ekspor, impor, cocokkan, lalu alihkan QR.
4. App lama disimpan sebagai jalan kembali.

## 11. Tampilan

- Bahasa, nama menu, dan istilah yang sudah dikenal staf dipertahankan.
- Navigasi bawah di HP dan tablet tegak: Tugas, Lainnya, dan Profil, ditambah Dashboard untuk head dan admin. Di layar lebar (1024 px ke atas) menjadi sidebar berisi semua menu, dan bisa diringkas menjadi deretan ikon.
- Tombol minimal 48 px, teks terbaca dari jarak 1 sampai 2 meter, dan status tidak hanya dibedakan warna.
- Gaya bersih dan lega sesuai hasil diskusi, dengan warna khas Kopi Parang: cokelat espresso, krem, dan hijau daun.
- Pesan tidak menyalahkan staf.

## 12. Keamanan dan cadangan

- Repo Git bersifat Private. Data asli, PIN, dan `.env` tidak masuk Git.
- Development memakai data contoh.
- Admin bisa mengunduh seluruh data sebagai satu berkas. PIN, sesi, perangkat, dan foto nota tidak ikut. Pemulihannya, dari website atau server, hanya saat datanya kosong. Setiap orang mendapat PIN baru, kecuali admin yang memulihkan dari website.
- Cadangan database harian ke tempat terpisah harus aktif dan pernah diuji pemulihannya sebelum dipakai kedai.

Batas paket gratis (dicek 17 Desember 2026):

- [Vercel Hobby](https://vercel.com/docs/plans/hobby) hanya untuk pemakaian non-komersial. Cukup untuk development, tetapi perlu paket berbayar atau server lain sebelum dipakai kedai.
- [Supabase Free](https://supabase.com/docs/guides/platform/free-project-pausing) menjeda project yang aktivitasnya terlalu rendah selama seminggu. [Cadangan otomatis tidak termasuk, dan database dibatasi 500 MB](https://supabase.com/pricing).

## 13. Kriteria selesai tahap 1

- Satu hari penuh, pagi sampai closing lewat tengah malam, bisa dijalankan dengan beberapa akun.
- Setiap hak akses di bagian 4 ditolak server kalau dilanggar, dan ada tesnya.
- Hitungan kasir, telat, jam kerja, dan pergantian hari punya tes otomatis.
- Dua perangkat bisa mencentang area yang sama tanpa kehilangan data.
- Nyaman dipakai di HP dan tablet Android.

## 14. Yang masih terbuka

| Hal | Dibutuhkan sebelum |
|---|---|
| Tenggat | Uji paralel |
| Contoh laporan tutup shift Runchise | Bagian kasir selesai |
| HTML asli, lima file `.gs`, ekspor JSON, dan contoh arsip | Migrasi |
| Paket berbayar atau server sendiri | Dipakai kedai |
| Siapa "manager" yang boleh menandai izin dan sakit | Rekap gajian |
| Aturan siklus gaji di bulan tanpa tanggal 29 | Rekap gajian |
