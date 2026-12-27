# project-pos-music

Senar, template aplikasi kasir (POS) dan toko online untuk toko gitar dan alat musik. Dibuat dengan React dan Vite.

## Menjalankan

```bash
npm install
npm run dev
```

Buka alamat yang muncul di terminal, tekan Masuk, lalu pilih salah satu akun contoh. Untuk versi produksi: `npm run build`, lalu `npm run preview`.

## Role dan akun contoh

| Role | Username | Password | Yang bisa dibuka |
|---|---|---|---|
| Penjual (admin) | `admin` | `admin123` | Semua menu, termasuk dashboard pemantauan, promo, laporan, akun, dan pengaturan |
| Kasir | `kasir` | `kasir123` | Kasir, pesanan online, transaksi, servis, stok produk tanpa harga modal, pelanggan, shift |
| Pembeli (pengguna) | `pengguna` | `pengguna123` | Toko online, voucher, keranjang, pesanan dan ulasan sendiri, akun sendiri |

Ganti password contoh lewat menu Akun sebelum dipakai. Hak akses tiap role ada di satu tabel, `src/lib/access.js`, yang dibaca oleh menu, alamat halaman, dan store.

Untuk mencoba alur pembeli dan kasir bersamaan, buka dua tab di browser yang sama. Sesi masuk berlaku per tab, dan pesanan baru langsung muncul di tab kasir.

## Alur pesanan online

1. Pembeli memilih warna dan versi, lalu menekan Beli sekarang atau Checkout. Pesanan terbuka di Pesanan saya dengan status Belum dipesan. Stok belum dipesan dan kasir belum melihatnya.
2. Di halaman itu pembeli memeriksa rincian harga, alamat, pengiriman, metode bayar, dan voucher. Pesan sekarang mengirim pesanan ke toko dan memesan stoknya. Batalkan pesanan memindahkannya ke tab Dibatalkan.
3. Kasir mencocokkan pembayaran, lalu Dikemas. Pesanan yang dibayar di depan tercatat sebagai nota.
4. Kasir mengisi nomor resi, lalu Dikirim.
5. Pembeli menekan Barang sudah sampai, lalu bisa memberi bintang dan ulasan. Pesanan COD baru tercatat sebagai nota di tahap ini.

Pembeli bisa membatalkan sampai paket dikirim. Setelah itu hanya toko yang bisa membatalkan, misalnya paket kembali. Pembatalan mengembalikan stok dan menandai notanya sebagai retur. Voucher yang terpakai juga kembali.

## Diskon, voucher, dan varian

- **Diskon barang** diatur admin per barang atau sekaligus lewat menu Promo. Berlaku di toko online dan di kasir. Kalau harga jadinya di bawah modal, halaman itu memberi peringatan.
- **Voucher** dibuat admin di menu yang sama: persen, rupiah, atau potongan ongkir, dengan potongan maksimal, belanja minimal, cakupan (semua, satu kategori, satu barang), jumlah, batas per pembeli, dan masa berlaku. Voucher hanya untuk pesanan online, satu per pesanan. Jumlah terpakai dihitung dari pesanan yang tidak batal.
- **Varian** (warna, versi, tambahan harga) diisi di form produk. Barang bernomor seri mencatat varian per unit, barang lain mencatat stok per varian.
- **Jumlah terjual** dihitung dari transaksi. **Rating** berasal dari ulasan pembeli yang pesanannya sudah sampai. Ulasan bawaan diberi tanda Ulasan contoh.

## Isi aplikasi

| Halaman | Kegunaan |
|---|---|
| Halaman depan (`/`) | Landing page: dinding gitar yang bisa diketuk, isi aplikasi, hitung nota, jam ramai, dan batasan template |
| Masuk dan daftar (`/masuk`, `/daftar`) | Login tiga role, daftar akun pembeli |
| Toko online (`/toko`) | Kartu barang dengan diskon, rating, dan jumlah terjual, detail dengan varian, keranjang, voucher, lacak, batalkan, dan ulas pesanan |
| Buka kasir (`/buka-kasir`) | Mulai shift dengan nama kasir dan kas awal laci |
| Pesanan | Antrean pesanan online per status, cek pembayaran, nomor resi, pembatalan |
| Kasir | Katalog, cari atau pindai SKU dan nomor seri, potongan, pelanggan, tahan nota, tukar tambah |
| Pembayaran | Tunai, QRIS, kartu, transfer, bayar terbagi, DP, dan struk siap cetak |
| Transaksi | Riwayat, cetak ulang, pelunasan DP, retur per barang, ekspor CSV |
| Servis | Papan pekerjaan 4 tahap, tagihan servis masuk ke nota kasir |
| Promo | Buat dan atur voucher, pasang diskon per barang atau sekaligus (khusus admin) |
| Produk | Varian warna dan versi, stok per jumlah atau per nomor seri, harga modal, batas stok, ekspor CSV |
| Pelanggan | Alat yang dibeli, riwayat servis, nota |
| Dashboard | Pantauan pesanan online, laci kasir, omzet toko dan online, aktivitas tiap role, hal yang perlu ditindak, grafik fretboard jam ramai |
| Laporan | Omzet harian, laba kotor, kategori, metode bayar, ekspor CSV |
| Shift | Uang laci dan catatan uang keluar masuk |
| Keluar | Tombol di menu. Menolak kalau nota masih terbuka, lalu hitung laci dan wajib menulis penyebab kalau ada selisih |
| Akun | Buat, ubah, nonaktifkan akun, ganti role dan password, tabel hak akses |
| Pengaturan | Data toko, PPN, ongkos kirim, petunjuk transfer, tema, suara, cadangan data |

Tombol `/` di halaman Kasir memindahkan kursor ke kolom cari.

## Yang perlu diketahui sebelum dipakai jualan

- Data disimpan di browser (IndexedDB). Belum ada server, jadi pembeli dan kasir hanya saling terhubung antar tab di browser yang sama, belum antarperangkat.
- Login dan hak akses diperiksa di browser. Orang yang paham teknis bisa melewatinya, jadi pindahkan pemeriksaannya ke server sebelum dibuka ke umum.
- Pembayaran online tidak memindahkan uang. Kode QRIS hanya contoh dan tidak bisa dibayar. Sambungkan penyedia pembayaran Anda.
- Produk, harga, pelanggan, dan transaksi awal adalah data contoh. Kosongkan lewat Pengaturan.
- Batas QRIS Rp10.000.000 per transaksi ada di `src/lib/pricing.js`. Tarif PPN bisa diubah di Pengaturan.

## Struktur

```
src/
  components/   komponen bersama: dialog, tombol, senar, foto, navigasi
  data/         kategori, data contoh, daftar foto dan lisensinya
  features/     bagian per fitur: kasir, toko online, pesanan, pemantauan, landing, grafik
  lib/          hitungan harga, hak akses, status pesanan, laporan, CSV, suara senar
  pages/        satu berkas per halaman, halaman pembeli di pages/shop
  store/        state Zustand
```

Arah desain dan alasannya ada di [DESIGN.md](DESIGN.md). Antarmuka ditulis dengan panduan [Anti-Slop](https://github.com/miqdadbadjuber/Anti-Slop).

## Foto

Foto berasal dari Wikimedia Commons dan Flickr dengan lisensi terbuka (CC0, CC BY, CC BY-SA). Atribusi lengkap ada di halaman `/kredit-foto` dan `src/data/photos.js`. Lisensi CC BY dan CC BY-SA mewajibkan atribusi itu tetap ada. Merek dan nama model adalah milik pemiliknya masing-masing.
