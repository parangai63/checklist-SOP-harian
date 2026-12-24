# Serah Terima Web App Kopi Parang untuk Tim IT 

Dec 8, 2026 · Kopiparangai 

Dokumen ini menjelaskan app operasional Kopi Parang agar tim IT bisa memindahkannya dari Google Apps Script ke server sendiri tanpa mengubah cara kerja staf. Bagian dari Ringkasan sampai Fitur yang direncanakan adalah informasi untuk IT. Bagian Pertanyaan untuk tim IT dan Pemahaman dasar adalah bantuan untuk pemilik saat berbicara dengan IT. 

## Ringkasan satu halaman 

- **Apa itu:** app web satu file (HTML) bernama Sistem Tiga Diri, dipakai staf Kopi Parang di HP dan tablet Android untuk checklist shift, kasir, stok prepare, maintenance, absensi, dan raport. 

- **Pemakai:** sekitar 8 akun staf (maksimal 10 orang), satu lokasi kedai. 

- **Cara kerja sekarang:** tampilan satu file HTML berbicara ke server Google Apps Script lewat 6 fungsi. Data seluruhnya disimpan sebagai satu file JSON di Google Drive milik pemilik. 

- **Yang diminta dari IT:** membuat server pengganti dengan 6 fungsi yang sama, penyimpanan yang lebih kuat, login yang dicek di server, dan cadangan harian. 

- **Yang tidak boleh berubah:** id area di QR cetakan, id tugas, id staf, awalan kunci data, dan aturan gabung data (bagian 9). 

- **Cara pemilik mengubah app:** pemilik meminta perubahan ke Claude, yang menghasilkan file HTML baru. IT memasang file itu. Server sebaiknya menyimpan data sebagai JSON apa adanya supaya tiap fitur baru tidak menunggu perubahan database. 

- **Batas informasi:** isi dokumen ini diambil dari kode tampilan (file HTML) dan riwayat pengerjaan. File server Apps Script (.gs) belum dibaca saat dokumen ini ditulis, jadi detail perilaku server harus dicek langsung dari file itu. 

## Pengenalan dan tujuan 

App ini menggantikan kehadiran fisik pemilik dan head di kedai dengan standar bersama yang tidak subjektif. Staf tahu urutan kerja, waktunya, dan apa yang sudah atau belum dikerjakan, tanpa perlu ditegur. 

### **Tujuan utama** 

1 / 16 

1. Setiap shift punya checklist yang jelas per area dan per tahap (opening, closing, dan lainnya). 

2. Serah terima antar shift terlihat: apa yang selesai, apa yang bermasalah. 

3. Kasir, stok prepare, dan maintenance tercatat di satu tempat dengan jejak waktu dan nama. 

4. Absensi dan total jam kerja tercatat di app yang sama, sebagai dasar gaji per jam. 

5. Pemilik dan head melihat raport harian, mingguan, bulanan, dan per orang. 

6. Data resep dan gramasi menjadi acuan satu sumber untuk staf. 

### **Prinsip produk** 

- Standar bersama yang lembut dan tidak menghukum. Pesan di layar menjelaskan apa yang perlu dilakukan, bukan menyalahkan. 

- Dipakai oleh barista yang sibuk di tablet atau HP, kadang dibaca dari jarak 1 sampai 2 meter. Target sentuh minimal 48 px, teks besar, status tidak hanya dibedakan lewat warna. 

- Fokus data pada gramasi dan resep. Harga jual dan harga beli sengaja tidak dimasukkan. 

- Pengingat hanya muncul saat app dibuka. Tidak ada notifikasi ke HP atau WhatsApp. 

## Pemakai dan peran 

Saat dokumen ini ditulis ada 8 akun: 1 admin, 3 head, 2 senior, dan 2 junior. Staf memilih namanya di layar masuk lalu memasukkan PIN. PIN awal bawaan sama untuk semua dan diganti sendiri saat masuk pertama kali (nilainya ada di kode, minta ke pemilik; jangan ditulis di dokumen ini). 

|Peran|Akun|Yang bisa dilakukan|
|---|---|---|
|Admin|Admin|Semua, termasuk Perencana (staf, tugas, jam, QR,<br>data)|
|Head bar|Bachtiar, Rangga, Alif|Checklist, kasir, raport, Pemeriksa (approval dan<br>lanjut shift), menandai selisih kasir ditinjau|
|Senior bar|Satria, Haki|Checklist, kasir, absensi sendiri, stok dan laporan|
|Junior bar|Dylan, Marco|Checklist dan absensi sendiri, laporan, belajar|



Posisi kerja yang dipilih saat absen: Head bar, Bar, Runner/Dapur, Head bar (pengganti), dan Kasir. Jam kerja yang dipilih: Pagi (06:00–15:00), Middle 1, Middle 2, dan Sore. Operasional hanya dua shift: pagi dan sore; shift middle ikut pagi lalu otomatis menjadi 

2 / 16 

sore. 

**Catatan untuk IT:** di tampilan, hak akses diatur dengan menyembunyikan menu sesuai peran. Belum terlihat bukti bahwa server memeriksa peran (file server belum dibaca), jadi anggap pemeriksaan di server belum ada. Di server baru, pemeriksaan peran sebaiknya dilakukan di server. Tabel di atas adalah ringkasan; rincian pasti per tombol harus dicek di kode. 

## Fitur dan menu 

Navigasi bawah punya empat grup. Staf melihat Tugas, Lainnya, dan Profil. Head dan admin juga melihat Dashboard (raport dan approval). 

|Menu|Isi|
|---|---|
|Beranda|Ringkasan, serah terima dari shift sebelumnya,<br>pintasan|
|Tugas (Checklist hari ini)|Pilih area, lalu tahap kerja. Dua kotak di atas "Pilih<br>area": "Maintenance hari ini" dan "Prepare"|
|Kasir|Buka kasir, tutup kasir (termasuk 9 jenis pastry),<br>stok jual|
|Absensi|Tap masuk dan keluar, jam masuk, jam pulang, total<br>jam kerja per hari dan per bulan|
|Prepare dan stok|Sisa stok, pastry, tiramisu, prepare, resep prepare|
|Buat laporan|Belanja, barang rusak, kendala, restok|
|Kopi|Resep, beans, referensi rasa|
|Standar operasional (SOP)|Resep menu, knowledge produk, SOP teknis|
|Kalibrasi|Espresso dan filter, konfirmasi tim|
|Belajar kopi|Delapan kartu dasar, plus materi lanjutan yang<br>dibuka head|
|Raport|Ringkasan checklist, kehadiran, kasir (harian,<br>mingguan, bulanan, per orang), dan daftar<br>Maintenance dan langganan|
|Raport personal|Pola kerja per orang: absen, cek keliling, kirim<br>approval|



3 / 16 

|Menu|Isi|
|---|---|
|Pemeriksa|Approval area, lanjut shift, raport per orang,<br>menandai selisih kasir ditinjau|
|Perencana (admin)|Staf, tugas, jam, isi, QR, data|
|Profil dan akun|PIN, tema, absen keluar, keluar aplikasi, uji coba<br>sebagai staf atau head|



**Area kerja** (dibuka lewat QR atau pilihan manual): Bar, Guest area, Kamar mandi, Dapur, Halaman, Kasir, dan Umum: Head. "Umum: Pribadi" ada di app tetapi tidak punya QR. 

**Tahap tugas per area:** Pribadi, Opening, Closing pagi, Switch (pergantian shift), Closing (malam), Rutin (khusus head), Buka kasir, dan Tutup kasir. Isinya lebih dari 300 butir tugas. 

**Maintenance dan langganan:** tiap item punya jadwal berulang (tiap beberapa hari atau bulan, bisa dikunci ke hari tertentu) dan status Selesai, Tertunda, atau Terlewat. Item yang mendekati jatuh tempo muncul di kotak "Maintenance hari ini" sebagai tugas harian. Stok prepare diisi saat closing bar, pagi dan sore. 

**Absensi:** staf melihat absennya sendiri. Head dan admin melihat semua, bisa menambah catatan, dan bisa mengisi jam pulang yang terlupa. Jam hanya disimpan sampai menit. 

## Alur kerja harian di kedai 

Staf memulai dari link QR yang tertempel di tiap area (QR memuat id area). Setelah memindai, staf langsung masuk ke area itu dan tetap melihat serah terima dari shift sebelumnya. 

1. Masuk: pilih nama dan PIN, lalu absen masuk dengan memilih jam kerja dan posisi. 

2. Opening: centang tugas di area (Bar, Guest area, Kamar mandi, Dapur, Halaman). Tugas bisa dikerjakan bersama dan dicatat siapa yang mencentang. 

3. Sepanjang hari: Switch saat pergantian shift pagi ke sore, plus tugas Rutin untuk head, Maintenance hari ini, dan Prepare. 

4. Closing pagi dan Closing malam: tugas penutup per area, termasuk mengisi stok prepare di area Bar. 

5. Kasir: buka kasir di awal, tutup kasir di akhir (hitung tunai, EDC, QRIS, setoran, dan 9 jenis pastry). Selisih kas ditampilkan dengan kata yang jelas, dan catatan wajib diisi kalau ada selisih. 

6. Kirim: area yang selesai dikirim untuk approval. Head memeriksa lewat Pemeriksa, lalu bisa menandai selisih kasir sudah ditinjau. 

4 / 16 

7. Absen keluar: staf menekan tap keluar. Kalau lupa, app mengisi pulang otomatis dan head bisa memperbaikinya. 

Aturan kunci: link QR dan id area yang sudah dicetak tidak boleh berubah. QR tidak membuktikan staf benar-benar ada di kedai. 

## Cara kerja teknis sekarang 

App terdiri dari tiga bagian: tampilan satu file HTML (sekitar 9.800 baris, JavaScript biasa tanpa framework; hanya dua sumber luar yang dimuat dari internet: font Plus Jakarta Sans dari Google Fonts, dan pustaka QR (qrcodejs) dari cdnjs untuk membuat QR di menu Perencana), server Google Apps Script, dan file JSON di Google Drive. Bagian ini dan dua berikutnya dibaca dari kode tampilan; detail di dalam server harus dicek dari file .gs (Kode, Data, Simpan, Arsip, Raport). 

### **Fungsi server yang dipanggil tampilan (6)** 

|Fungsi|Dipanggil dengan|Kegunaan|
|---|---|---|
|loadData|kode kedai, nomor revisi terakhir|Mengambil data terbaru dari<br>server|
|saveData|kode kedai, seluruh data (teks<br>JSON), nomor revisi dasar|Menyimpan data; membalas ok<br>dan revisi baru, atau data terbaru<br>kalau revisi ketinggalan|
|listArchive|kode kedai|Daftar bulan arsip yang tersedia|
|loadArchive|kode kedai, bulan|Mengambil arsip satu bulan untuk<br>raport lama|
|cadanganSekarang|kode kedai|Membuat cadangan sekarang<br>atas permintaan pemilik|
|cadanganJikaPerlu|kode kedai|Membuat cadangan otomatis bila<br>belum ada yang baru|



Setiap balasan bisa berisi tanda ditolak (denied) beserta alasannya, misalnya kode kedai belum diatur atau salah. Tampilan lalu menutup layar dan meminta kode. 

### **Cara sinkronisasi** 

1. Tampilan menyimpan salinan data di browser perangkat (penyimpanan lokal), jadi app tetap menampilkan data terakhir kalau sinyal putus. 

2. Setiap perubahan dikirim lewat saveData berisi seluruh data dan nomor revisi dasar. Pengiriman ditunda sebentar dan diulang dengan jeda bertahap bila gagal. 

5 / 16 

3. Kalau nomor revisi sudah ketinggalan, server membalas dengan data terbaru. Tampilan menggabungkannya per butir data: yang cap waktunya ( `u` ) paling baru menang. 

4. Server juga memberi tahu tanggal batas data detail ( `cut` ). Hari yang lebih lama dibuang dari data hidup dan dipindahkan server ke arsip bulanan. 

5. Ada pemeriksaan versi tampilan: perangkat yang masih memakai versi lama diberi banner supaya dimuat ulang. 

**Hal yang perlu disadari IT:** perangkat yang lama offline dan belum dimuat ulang bisa menimpa data yang lebih baru. Cap waktu `u` berasal dari jam perangkat, bukan jam server. 

## Penyimpanan dan model data 

Seluruh data hidup adalah satu objek JSON yang disimpan sebagai satu file di Google Drive milik pemilik. File itu terikat ke ID project Apps Script yang sama, sehingga project tidak boleh dibuat ulang atau disalin (app akan membuat file data kosong). Ukuran file JSON saat ini belum diketahui; minta pemilik mengekspornya dan lihat ukurannya sebelum merancang cara simpan. 

**Bentuk objek data (** **`S` )** 

|Kunci|Isi|
|---|---|
|schema, seeded, mig, wipeU|Nomor skema, penanda data awal sudah diisi,<br>nomor langkah migrasi data (sekarang 9), dan<br>penanda reset|
|cfg|Pengaturan admin (jam tahap, daftar item, supplier,<br>dan sejenisnya)|
|staff|Akun staf: id, nama, level, PIN dalam bentuk hash<br>(dihitung di tampilan), status|
|tasks|Butir tugas: id, tahap, area, urutan, teks|
|days|Data per tanggal (YYYY-MM-DD): absensi, sesi<br>area, kasir, centang tugas, catatan, serah terima,<br>dan lainnya|
|rv|Catatan review mingguan per pekan (pola dan<br>perubahan) di Raport per orang|
|kn|Pengetahuan dan data master, dikelompokkan<br>lewat awalan kunci (tabel di bawah)|



6 / 16 

|Kunci|Isi|
|---|---|
|sm|Ringkasan harian per tanggal untuk raport; tetap|
||ada setelah hari detail diarsipkan|



### **Awalan kunci di** **`kn`** 

|Awalan|Isi|
|---|---|
|b_|Beans|
|r_|Resep|
|p_|Resep prepare dan menu|
|e_|Espresso|
|s_|SOP|
|x_ (tanggal, cp atau cl)|Stok prepare saat closing pagi atau closing malam|
|l_ (tanggal, id)|Laporan: belanja, barang rusak, kendala, restok|
|m_|Item maintenance dan langganan, termasuk jadwal<br>berulang|
|n_ (tanggal, id)|Catatan selesai item maintenance|



### **Aturan data yang harus dipertahankan** 

- Id hanya huruf, angka, garis bawah, garis tegak, dan tanda hubung, maksimal 60 karakter. 

- Setiap butir punya cap waktu `u` . Saat dua perangkat mengubah butir yang sama, `u` yang lebih baru menang, butir per butir. 

- Tampilan membersihkan (menormalkan) setiap butir saat memuat dan menggabung. Dari sisi tampilan, server hanya menerima dan menyimpan teks JSON; server baru sebaiknya menolak kiriman yang terlalu besar atau bentuknya aneh. 

- Data detail harian hanya disimpan 75 hari terakhir. Hari yang lebih lama dipindahkan server ke arsip bulanan di Drive. Ringkasan harian (sm) hanya memuat jumlah hadir dan telat per orang, bukan jam kerja. 

- Halaman Absensi dan sebagian raport hanya membaca 75 hari terakhir. Raport lama bisa memuat arsip bulanan, halaman Absensi belum bisa. 

**Penyimpanan di perangkat** ( `localStorage` ): kode kedai (kp2_kode), siapa yang sedang masuk (kp2-me), revisi terakhir yang dilihat (kp2-rev), tema (kp2-tema), dan salinan seluruh data (kp2-data). 

7 / 16 

## Keamanan dan batas yang sudah diketahui 

App dibuat cepat dan sederhana untuk satu kedai. Daftar ini sengaja jujur supaya IT bisa menentukan apa yang diperbaiki di server baru. 

|Batas|Penjelasan|Usulan untuk server baru|
|---|---|---|
|PIN dicek di perangkat|Tampilan mengunduh daftar staf<br>beserta hash PIN, lalu<br>membandingkannya sendiri. PIN<br>pendek bisa ditebak dari hash itu|Login dicek di server, hash<br>PIN tidak dikirim ke<br>perangkat, ada token sesi dan<br>batas percobaan|
|Satu kode kedai<br>bersama|Semua perangkat memakai kode<br>yang sama untuk boleh<br>mengakses data|Akses per akun, kode<br>bersama dihapus atau<br>dijadikan lapisan tambahan|
|Peran hanya di|Menu disembunyikan sesuai|Pemeriksaan peran dan hak|
|tampilan|peran; belum terlihat<br>pemeriksaan di server|per tindakan di server|
|PIN awal sama untuk<br>semua|Staf baru masuk dengan PIN<br>bawaan lalu menggantinya<br>sendiri|Admin mengatur ulang PIN<br>per orang, PIN bawaan<br>dihapus|
|QR tidak<br>membuktikan<br>kehadiran|Siapa pun yang punya link bisa<br>membuka area|Jangan dijadikan bukti hadir;<br>bila perlu tambah cek lokasi<br>atau foto|
|Absensi tanpa<br>verifikasi|Tap masuk dan keluar tidak<br>memeriksa lokasi atau orangnya|Tentukan bersama pemilik<br>apakah perlu foto atau lokasi,<br>dan beri tahu staf|
|Cap waktu dari jam<br>perangkat|Jam HP yang salah bisa membuat<br>urutan butir keliru|Server memberi cap waktu<br>atau memeriksa selisih jam|
|Perangkat lama<br>menimpa data baru|HP yang lama offline lalu<br>menyimpan bisa menimpa butir<br>lebih baru|Pemeriksaan revisi per butir<br>di server, atau API per butir|
|Tanpa jejak perubahan|Tidak ada log lengkap siapa<br>mengubah apa dan kapan|Log audit, terutama untuk<br>absensi dan gaji|
|Data pribadi|Nama, jam kerja, dan rencana gaji<br>per jam adalah data pribadi staf|Batasi akses, enkripsi<br>cadangan, simpan sesuai<br>ketentuan perlindungan data|



8 / 16 

|Batas|Penjelasan|Usulan untuk server baru|
|---|---|---|
|Sumber luar|Font Google Fonts dan pustaka<br>QR dari cdnjs dimuat dari<br>internet|Simpan salinan di server<br>sendiri|
|Unduhan file di Apps<br>Script|Unduhan dari bingkai Apps Script<br>sering diblokir, jadi app memakai<br>tombol Salin|Di domain sendiri unduhan<br>bisa normal|



Tidak ada notifikasi push. Pengingat hanya muncul saat app dibuka. 

## Aturan yang tidak boleh berubah saat pindah 

1. **Id area dan link QR.** QR sudah dicetak dan tertempel. Link baru harus tetap membuka area yang sama; kalau domain berubah, link lama harus dialihkan ke domain baru. 

2. **Id tugas, id staf, dan awalan kunci data** (b_, r_, p_, e_, s_, x_, l_, m_, n_). Riwayat, raport, dan jadwal menempel di id itu. 

3. **Aturan gabung data** : butir dengan cap waktu `u` lebih baru menang, butir per butir. Jangan diganti menjadi "seluruh data terakhir menang". 

4. **Format tanggal YYYY-MM-DD dan jam HH:MM** , zona waktu WIB. Jam yang lewat tengah malam (misalnya 01:00) dihitung ke hari kerja yang sama. 

5. **Data lama tidak dihapus tanpa izin pemilik** , termasuk arsip bulanan dan cadangan. 

6. **Project Apps Script lama tidak dihapus dan tidak dibuat ulang** selama masa uji. Itu jalan kembali bila server baru bermasalah. 

7. **Kode kedai tidak boleh tertulis di dokumen atau chat.** Kirim lewat jalur aman. 

8. **Tampilan dan istilah yang sudah dipakai staf** (nama menu, nama tahap, label tombol) tidak diganti tanpa alasan. Staf sudah terbiasa. 

9. **Target sentuh minimal 48 px** dan teks yang terbaca dari jarak 1 sampai 2 meter, karena dipakai di bar yang sibuk. 

## Yang diserahkan ke IT dan rencana cutover 

### **Daftar serah terima** 

- File tampilan `KopiParang_SistemTigaDiri_Paket-H2.html` (versi terbaru saat dokumen ini ditulis) 

- File server Apps Script: Kode, Data, Simpan, Arsip, Raport (disalin pemilik dari project) Ekspor file JSON data utama (dilakukan pada hari cutover) 

- Folder arsip bulanan dan file cadangan di Drive 

9 / 16 

Daftar link QR dan id area yang sudah dicetak 

Daftar staf, peran, dan jam kerja (tanpa PIN) 

Kode kedai, lewat jalur aman 

- Dokumen ini 

Akses ke akun Google pemilik untuk membaca file di Drive (atau ekspor oleh pemilik sendiri) 

### **Rencana pindah yang disarankan** 

1. IT membuat server dan database, lalu mengisinya dengan salinan data untuk uji. 

2. Ganti 6 pemanggilan `google.script.run` di tampilan dengan panggilan ke API IT. Pemilik meminta perubahan ini ke Claude setelah IT memberi daftar alamat API dan bentuk data. 

3. Uji di tempat uji (staging) memakai tablet kedai, termasuk sinyal putus dan dua perangkat sekaligus. 

4. Trial paralel: Apps Script tetap menjadi sistem utama, server baru dicoba oleh sebagian staf. Bulan Desember 2026 gajian masih memakai sistem lama. 

5. Hari cutover pada jam sepi (setelah closing): bekukan Apps Script, ekspor data terakhir, impor ke server baru, alihkan link QR. 

6. Buka app di semua perangkat setelah pindah. Perangkat yang belum memuat versi baru bisa menimpa data. 

7. Simpan Apps Script lama sebagai cadangan selama beberapa bulan. 

**Cara perubahan berjalan setelah pindah:** pemilik meminta perubahan ke Claude, yang menghasilkan file HTML utuh. Pemilik menyerahkan file itu ke IT untuk dipasang. Server sebaiknya menyimpan data sebagai JSON apa adanya supaya perubahan tampilan tidak menunggu perubahan database. Semua tes yang dijalankan Claude adalah simulasi di browser, bukan di server atau tablet asli; belum ada uji di kedai. 

## Fitur yang direncanakan 

Fitur berikut mempengaruhi desain server, jadi IT perlu tahu sejak awal. Status per 8 Desember 2026. 

|Fitur|Status|Dampak ke server|
|---|---|---|
|Tombol "Tandai sudah|Sudah dibangun di Paket H2|Tambahan beberapa kolom di|
|ditinjau" untuk selisih kasir||data kasir; tidak butuh<br>perubahan server|



10 / 16 

|Fitur|Status|Dampak ke server|
|---|---|---|
|Absensi tap masuk dan<br>keluar, total jam per hari dan<br>per bulan|Sudah dibangun (Paket H),<br>dalam trial|Menyimpan data absensi<br>lebih dari 75 hari|
|Rekap gajian per siklus 29–<br>28, gaji per jam|Belum dibangun,<br>menunggu persetujuan<br>pemilik|Data absensi harus tersimpan<br>permanen dan bisa dibuka<br>ulang per siklus; periode bisa<br>dikunci setelah gajian|
|Izin, sakit, dan libur ditandai<br>head dan manager|Belum dibangun|Jenis status baru per hari per<br>orang; peran "manager"<br>belum ditentukan (admin dan<br>head, atau peran baru)|
|Tambah absen manual untuk<br>hari sebelum app dipakai|Usulan|Perlu jejak siapa menambah<br>dan alasannya|
|Arsip absensi: total menit<br>kerja per orang per hari<br>disimpan di ringkasan<br>harian, dan halaman Absensi<br>membaca arsip|Usulan|Server menyimpan ringkasan<br>dan arsip tanpa batas waktu|
|Foto bukti closing per area|Usulan, belum dibangun|Penyimpanan foto, batas<br>simpan, akses terbatas,<br>HTTPS wajib untuk kamera|
|Dashboard serah terima dan<br>shift di Beranda, laporan<br>shift otomatis, ekspor tabel<br>dari arsip bulanan, filter<br>lanjutan di Raport|Daftar tunggu|Tidak mengubah server|



### **Aturan gajian yang sudah ditetapkan pemilik** 

- Gaji dihitung per jam kerja. 

- Siklus 29 sampai 28: gajian tanggal 29 untuk periode 29 bulan lalu sampai 28 bulan ini. Rekap gajian penting di tanggal 29–28. 

- Bulan yang tidak punya tanggal 29: periode mulai tanggal 1 bulan berikutnya (usulan, belum disetujui pemilik). 

- Desember 2026: gajian tetap memakai sistem lama; absensi di app ini hanya trial paralel. 

- App tidak menampilkan rupiah; hanya hari dan jam. 

11 / 16 

## Pertanyaan untuk tim IT 

Kolom jawaban dikosongkan agar bisa diisi saat rapat. Pertanyaan yang diberi tanda di kolom pertama paling penting untuk diputuskan sebelum pengerjaan dimulai. 

|Tema|Pertanyaan|Kenapa penting|Jawaban<br>IT|
|---|---|---|---|
|Penting: Hosting|Server dihosting di mana,<br>memakai layanan terkelola<br>atau server mentah?|Menentukan beban<br>perawatan dan biaya||
|Penting: Biaya|Berapa biaya per bulan<br>(hosting, domain, sertifikat,<br>cadangan) dan biaya<br>pengerjaan?|Pemilik perlu bisa<br>membandingkan dengan<br>Apps Script yang gratis||
|Penting:<br>Perawatan|Siapa yang merawat, dan<br>siapa penggantinya kalau<br>orang utama tidak ada?|Server perlu orang yang<br>ditunjuk||
|Penting:<br>Gangguan|Kalau web mati jam 15:00<br>saat kedai ramai, siapa<br>dihubungi, dan berapa lama<br>perbaikannya?|Kedai tidak bisa berhenti<br>bekerja||
|Penting:<br>Pemasangan|Berapa lama dari file HTML<br>baru diserahkan sampai<br>tampil di kedai? Apakah<br>ada tombol unggah yang<br>bisa dipakai pemilik?|Pemilik sekarang bisa<br>memasang sendiri||
|Penting: Data|Apakah server menyimpan<br>data sebagai JSON apa<br>adanya, atau memakai<br>kolom kaku?|Kolom kaku membuat tiap<br>fitur baru menunggu<br>perubahan database||
|Penting:<br>Cadangan|Seberapa sering cadangan,<br>disimpan di mana, dan<br>siapa yang menguji<br>pemulihannya?|Data absensi dan gaji tidak<br>boleh hilang||
|Penting:<br>Keamanan|Apakah login per akun<br>dengan PIN di-hash di<br>server dan batas<br>percobaan?|PIN sekarang dicek di<br>perangkat||



12 / 16 

|Tema|Pertanyaan|Kenapa penting|Jawaban<br>IT|
|---|---|---|---|
|Penting: Rencana<br>kembali|Bagaimana kembali ke<br>Apps Script kalau ada<br>masalah saat cutover?|Menghindari kedai berhenti||
|Staging|Apakah ada tempat uji<br>terpisah sebelum ke kedai?|Perubahan diuji sebelum<br>dipakai staf||
|Domain dan QR|Apakah domain tetap, dan<br>link QR lama bisa dialihkan?|QR sudah dicetak||
|Offline|Bagaimana perilaku saat<br>sinyal putus, dan apakah<br>perlu dipasang sebagai app<br>di layar utama (PWA)?|Staf sering di area sinyal<br>lemah||
|Kamera|Apakah server bisa<br>menyimpan foto, dengan<br>batas ukuran dan batas<br>waktu simpan?|Foto bukti closing masuk<br>rencana||
|Log|Apakah ada log siapa<br>mengubah apa dan kapan?|Dibutuhkan untuk absensi<br>dan gaji||
|Data pribadi|Siapa yang boleh melihat<br>data staf, dan bagaimana<br>cadangannya diamankan?|Data absensi dan gaji adalah<br>data pribadi||
|Pemantauan|Siapa yang tahu kalau<br>server lambat, penuh, atau<br>mati?|Mencegah gangguan<br>diketahui dari staf||
|Migrasi data|Bagaimana data JSON dan<br>arsip bulanan dipindahkan<br>dan dicocokkan jumlahnya?|Tidak boleh ada data hilang||
|Dokumentasi|Apakah ada buku panduan<br>darurat tertulis dan akses<br>untuk pemilik?|Pemilik perlu tahu apa yang<br>dilakukan saat ada masalah||
|Waktu|Berapa lama pengerjaannya<br>dan apa kriteria selesai?|Memastikan harapan sama||



13 / 16 

## Pemahaman dasar dan inspirasi untuk pemilik 

Bagian ini untuk pemilik menjelaskan ke IT dengan bahasa sederhana. 

### **Analogi** 

- **Data di Drive, bukan di tablet.** Data seperti arsip di lemari kantor pusat. Tablet, HP, dan semua perangkat hanya jendela untuk melihat dan menulis ke lemari itu. Kalau satu tablet kehilangan sinyal, perangkat lain tetap bisa memakai app. 

- **Apps Script dan server sendiri.** Apps Script seperti menumpang di dapur teman: gratis dan praktis, tapi mengikuti aturannya. Server sendiri seperti dapur sendiri: bebas mengatur, tapi dibayar dan dirawat sendiri. 

- **Perawatan.** Seperti merawat mesin espresso: tetap perlu dicek, dibersihkan, dan diganti komponennya sebelum rusak. Untuk 10 pemakai bebannya kecil, tapi harus ada orang yang ditunjuk. 

- **Layanan terkelola.** Seperti berlangganan mesin dengan servis sudah termasuk. Biayanya mungkin lebih mahal, tapi pekerjaan perawatannya jauh lebih kecil. 

- **Staging.** Seperti latihan di bar belakang sebelum menu baru dijual. 

- **Cadangan.** Seperti buku catatan kedua yang disimpan di tempat lain. 

### **Yang tetap sama dan yang berubah** 

||Apps Script sekarang|Server sendiri nanti|
|---|---|---|
|Tampilan untuk staf|Sama|Sama|
|Pemasangan versi<br>baru|Pemilik tempel kode<br>sendiri|IT memasang (usahakan ada tombol<br>unggah)|
|Biaya|Gratis|Ada biaya hosting dan perawatan|
|Batas|Kuota dan aturan Google|Ditentukan IT dan anggaran|
|Data detail|75 hari, sisanya arsip|Bisa disimpan penuh|
|Cadangan|Otomatis ke Drive|Harus disiapkan IT|
|Login|PIN dicek di perangkat|Bisa dicek di server|
|Kalau rusak|Kembali ke versi<br>sebelumnya|IT perlu rencana kembali|



**Inspirasi: yang menjadi mungkin di server sendiri** (perlu dinilai IT, belum tentu semuanya dibuat) 

Login per akun dengan batas percobaan dan log siapa mengubah apa. 

14 / 16 

- Data absensi dan raport tersimpan penuh, rekap gajian bisa dibuka ulang kapan saja. Foto bukti closing dan bukti kondisi alat, lewat kamera di browser. 

- App bisa dipasang di layar utama HP seperti app biasa (PWA) dan bekerja lebih baik saat sinyal lemah. 

- Notifikasi pengingat (misalnya maintenance jatuh tempo) bila IT dan pemilik menyetujui. 

- Laporan harian otomatis ke email atau WhatsApp. 

- Cadangan harian otomatis ke tempat terpisah. 

- Tambah lokasi atau cabang di kemudian hari. 

## Glosarium 

|Istilah|Arti di app ini|
|---|---|
|Area|Tempat kerja: Bar, Guest area, Kamar mandi, Dapur,<br>Halaman, Kasir, Umum: Head|
|Tahap|Waktu tugas dalam satu hari: Opening, Closing<br>pagi, Switch, Closing, Rutin, Buka kasir, Tutup kasir|
|Switch|Pergantian shift dari pagi ke sore|
|Head|Penanggung jawab shift yang memeriksa dan<br>menyetujui|
|Kirim dan approval|Staf mengirim area yang selesai; head memeriksa<br>dan menyetujui|
|Prepare|Bahan setengah jadi yang disiapkan sebelum<br>dipakai, dan stoknya dicek saat closing|
|Serah terima|Catatan dari shift sebelumnya yang terlihat di area|
|Raport|Ringkasan checklist, kehadiran, dan kasir per hari,<br>minggu, bulan, dan orang|
|Selisih kas|Beda antara uang yang seharusnya dan yang<br>dihitung saat tutup kasir|
|Tinjau|Head atau admin menandai selisih kasir sudah<br>dibaca dan dipahami|
|Maintenance dan langganan|Tugas berulang yang jatuh tempo (cuci AC, ganti<br>gasket, langganan bulanan) dengan status Selesai,<br>Tertunda, Terlewat|



15 / 16 

|Istilah|Arti di app ini|
|---|---|
|Kode kedai|Kode bersama yang membuka akses data di server<br>(ACCESS_CODE di file Kode.gs)|
|QR|Link ke area tertentu; id area di dalamnya tidak<br>boleh berubah|
|Cap waktu<br>`u`|Waktu perubahan terakhir sebuah butir data;<br>menentukan siapa yang menang saat data<br>digabung|
|Cut|Tanggal batas data detail; hari lebih lama<br>dipindahkan ke arsip|
|Arsip bulanan|File per bulan di Drive berisi hari-hari lama|
|Staging|Tempat uji terpisah sebelum ke kedai|
|PWA|Web yang bisa dipasang di layar utama dan bekerja<br>seperti app|
|Cutover|Hari pindah dari sistem lama ke server baru|



16 / 16 

