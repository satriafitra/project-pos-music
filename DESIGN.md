# DESIGN.md

Reading this as: aplikasi kasir (POS) untuk toko gitar, dipakai kasir berdiri sepanjang hari, dengan bahasa visual katalog warna gitar era 60-an, dial ENERGY 2 / RHYTHM 3 / MOTION 2.

## Identitas

Senar adalah POS untuk toko alat musik. Karakternya datang dari benda yang dijual di toko itu: cat bodi, enam senar, fretboard, dan pelat depan ampli.

- **Motif identitas:** enam senar dengan ketebalan berbeda. Senar dipetik (bergetar lalu diam) saat barang masuk nota, saat pindah halaman, dan saat pembayaran lunas. Getaran selalu berarti "tercatat".
- **Fretboard sebagai grafik:** 12 jam buka = 12 fret, 6 kategori = 6 senar. Bentuk ini dipilih karena jumlahnya memang pas.

## Warna

| Token | Terang | Gelap | Alasan |
|---|---|---|---|
| paper | `#EDF3F0` | `#0D1614` | Netral dengan sedikit hijau supaya foto kayu dan sunburst terasa hangat |
| panel | `#FFFFFF` | `#15211E` | Permukaan kerja |
| ink | `#12201C` | `#E6EFEB` | Teks utama |
| pine | `#0F4A3E` | `#8FCFBB` | Warna inti: status aktif, tombol sekunder, isi grafik |
| surf | `#BFE0D4` | `#BFE0D4` | Alas foto produk, diambil dari cat surf green |
| fiesta | `#BA2E1A` | `#F2705B` | Aksen tunggal: tombol yang memindahkan uang, dan hal yang perlu ditindak |

Aksen fiesta tidak dipakai untuk dekorasi. Tema terang adalah bawaan karena toko terang; tema gelap tersedia untuk toko berlampu redup.

## Tipografi

Archivo variabel dengan sumbu lebar. Satu keluarga huruf, tiga suara:

- **Lebar 125, tebal 700:** judul halaman dan total. Mirip huruf pelat depan ampli.
- **Lebar 100:** teks isi.
- **Lebar 80:** angka tabel, SKU, dan nomor seri, supaya kolom padat tetap terbaca. Angka selalu tabular.

## Bentuk

- Radius: 4px untuk kontrol, 10px untuk panel, bulat penuh hanya untuk titik fretboard dan penanda jumlah.
- Bayangan hanya untuk lapisan yang benar-benar di atas halaman: dialog, laci, toast.
- Gitar tampil sebagai foto besar karena dipilih dengan mata. Aksesori tampil sebagai baris padat karena dijual cepat dan dikenali dari nama.

## Gerak

| Gerak | Tujuan |
|---|---|
| Foto terbang ke nota | Menunjukkan ke mana barang pergi |
| Senar bergetar | Konfirmasi barang tercatat |
| Angka total bergulir | Menarik mata ke nilai yang berubah |
| Struk keluar dari atas | Menandai transaksi selesai |
| Kartu servis berpindah kolom | Mempertahankan orientasi |
| Titik fretboard muncul per fret | Mengajarkan arah baca, dari jam buka ke jam tutup |

Tidak ada gerak yang berulang terus. Semua gerak mati saat `prefers-reduced-motion: reduce`.

## Ikon

Phosphor dengan bobot bold. Dipilih karena punya ikon gitar, ampli, dan kunci pas yang relevan, dan garis tebalnya terbaca dari jarak kasir berdiri.
