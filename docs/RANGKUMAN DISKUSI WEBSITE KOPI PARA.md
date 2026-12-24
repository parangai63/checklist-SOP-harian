```
*RANGKUMAN DISKUSI WEBSITE KOPI PARANG*
Rabu, 9 Des 2026
```

```
*Gambaran umum*
```

```
Website yang awalnya hanya checklist harian kini diperluas jadi *pusat informasi
operasional*. Semua laporan, kendala, dan tugas harian masuk satu tempat, jadi
tidak perlu koordinasi lewat grup WA. Dibangun dengan Google Apps Script, dengan
3 peran: pelaksana (staf), perencana (admin), pemeriksa (digabung ke admin).
```

```
*Fitur yang dibahas*
1. *Login per staf*, hak akses berbeda: junior barista, senior barista, bar
runner, kasir, admin.
```

```
2. *Daily task per shift & area*
```

```
- Shift otomatis menurut jam (opening, switch shift, closing)
```

```
- Staf yang mengambil tugas tercatat sebagai PIC, yang membantu juga tercatat
namanya
- Setelah selesai masuk *approval admin*; admin bisa menyetujui atau
mengembalikan
3. *Serah terima shift*: catatan shift sebelumnya muncul sebagai pop-up dan
harus dibaca dulu sebelum mulai kerja.
```

```
4. *Cek keliling*: head mengecek area tiap jam dan mencatat temuan.
```

```
5. *Buka/tutup kasir*: laporan bisa di-copy ke grup WA. Isinya juga info
operasional (pecahan kembalian, stok pastry, selisih, belanja pakai uang kasir).
6. *Kalibrasi espresso*: hasil shift pagi bisa dilihat dan dipakai shift sore,
atau kalibrasi ulang.
```

```
7. *Prepare & stok*
```

```
- Sisa stok dicatat saat closing, ada batas minimal
```

```
- Dashboard memberi peringatan jika stok di bawah minimal, lalu muncul daftar
prepare otomatis
- Rencana cetak label prepare lewat printer thermal (nama, bahan, tanggal,
expired, PIC, unit)
```

```
- Resep hanya untuk dibaca
```

```
- Input restock dari supplier
8. *Laporan lain*: belanja (foto nota + approval), barang rusak, kendala, event,
reservasi, pelanggan loyal, waste, langganan servis (AC dll).
9. *Pengingat*: event/reservasi di dashboard makin merah saat tanggal mendekat.
10. *Dashboard*: filter 30 hari/bulan/tahun, rekap per staf (kehadiran, telat,
checklist) untuk evaluasi.
```

```
11. *Menu admin*: tambah staf, tugas, area, bahan prepare, resep tanpa ubah
kode.
```

```
*Arah & keputusan*
```

```
- Kasir lama (Majoo) akan diganti dan aplikasi barunya tidak punya absensi, jadi
absensi mau dimasukkan ke website ini
- Tampilan masih kaku, akan dirapikan dengan referensi desain yang bersih (mirip
Spotify)
- Update aplikasi tidak mengubah link, data perlu dibackup
```

```
*Yang masih perlu diputuskan*
```

```
- Server saat ini gratisan/prototipe. Perlu sewa/beli server atau tidak?
```

- `Siapa yang input data tutup kasir, dan bagaimana menghindari input dua kali?` 

```
- Belanja langsung mengurangi saldo dompet, atau menunggu approval?
```

- `Seberapa jauh absensi bisa dilakukan lewat Apps Script?` 

```
_Catatan: dibuat dari transkrip otomatis, mohon dikoreksi jika ada yang kurang
tepat._
```

