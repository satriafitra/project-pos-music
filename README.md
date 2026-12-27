# project-pos-music

Senar, template aplikasi kasir (POS) untuk toko gitar dan alat musik. Dibuat dengan React dan Vite.

## Menjalankan

```bash
npm install
npm run dev
```

Buka alamat yang muncul di terminal, lalu tekan Masuk ke kasir. Untuk versi produksi: `npm run build`, lalu `npm run preview`.

## Isi aplikasi

| Halaman | Kegunaan |
|---|---|
| Buka toko | Mulai shift dengan nama kasir dan kas awal laci |
| Kasir | Katalog, cari atau pindai SKU dan nomor seri, potongan, pelanggan, tahan nota, tukar tambah |
| Pembayaran | Tunai, QRIS, kartu, transfer, bayar terbagi, DP, dan struk siap cetak |
| Transaksi | Riwayat, cetak ulang, pelunasan DP, retur per barang, ekspor CSV |
| Servis | Papan pekerjaan 4 tahap, tagihan servis masuk ke nota kasir |
| Produk | Stok per jumlah atau per nomor seri, harga modal, batas stok, ekspor CSV |
| Pelanggan | Alat yang dibeli, riwayat servis, nota |
| Ringkasan | Omzet hari ini, hal yang perlu ditindak, grafik fretboard jam ramai |
| Laporan | Omzet harian, laba kotor, kategori, metode bayar, ekspor CSV |
| Shift | Uang laci dan catatan uang keluar masuk |
| Keluar | Tombol di menu. Menolak kalau nota masih terbuka, lalu hitung laci dan wajib menulis penyebab kalau ada selisih |
| Pengaturan | Data toko, PPN, tema, suara, cadangan data |

Tombol `/` di halaman Kasir memindahkan kursor ke kolom cari.

## Yang perlu diketahui sebelum dipakai jualan

- Data disimpan di browser (IndexedDB). Belum ada server, login, atau sinkronisasi antarperangkat.
- Kode QRIS di layar bayar hanya contoh dan tidak bisa dibayar. Sambungkan penyedia pembayaran Anda.
- Produk, harga, pelanggan, dan transaksi awal adalah data contoh. Kosongkan lewat Pengaturan.
- Batas QRIS Rp10.000.000 per transaksi ada di `src/lib/pricing.js`. Tarif PPN bisa diubah di Pengaturan.

## Struktur

```
src/
  components/   komponen bersama: dialog, tombol, senar, foto, navigasi
  data/         kategori, data contoh, daftar foto dan lisensinya
  features/     bagian per fitur: kasir, produk, servis, grafik
  lib/          hitungan harga, laporan, CSV, suara senar
  pages/        satu berkas per halaman
  store/        state Zustand
```

Arah desain dan alasannya ada di [DESIGN.md](DESIGN.md). Antarmuka ditulis dengan panduan [Anti-Slop](https://github.com/miqdadbadjuber/Anti-Slop).

## Foto

Foto berasal dari Wikimedia Commons dan Flickr dengan lisensi terbuka (CC0, CC BY, CC BY-SA). Atribusi lengkap ada di halaman `/kredit-foto` dan `src/data/photos.js`. Lisensi CC BY dan CC BY-SA mewajibkan atribusi itu tetap ada. Merek dan nama model adalah milik pemiliknya masing-masing.
