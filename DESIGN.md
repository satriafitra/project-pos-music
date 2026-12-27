# DESIGN.md

Reading this as: aplikasi kasir (POS) untuk toko gitar, dipakai kasir berdiri sepanjang hari, dengan bahasa visual sampul piringan hitam tahun 70-an, dial ENERGY 3 / RHYTHM 3 / MOTION 2.

## Identitas

Senar adalah POS untuk toko alat musik. Karakternya datang dari benda yang dijual di toko itu: cat bodi, enam senar, fretboard, dan pelat depan ampli.

- **Piringan hitam:** logo, dan isi nota saat masih kosong.
- **Motif identitas:** enam senar dengan ketebalan berbeda. Senar dipetik (bergetar lalu diam) saat barang masuk nota, saat pindah halaman, dan saat pembayaran lunas. Getaran selalu berarti "tercatat".
- **Fretboard sebagai grafik:** 12 jam buka = 12 fret, 6 kategori = 6 senar. Bentuk ini dipilih karena jumlahnya memang pas.

## Warna

Palet dipilih pemilik proyek: hijau tua, cokelat, oranye, dan putih.

| Nama | Nilai | Dipakai untuk |
|---|---|---|
| green | `#13341E` | Sidebar, tombol utama, banner Ringkasan dan Shift |
| fern | `#4E7145` | Batang grafik, kategori akustik, banner Produk |
| amber | `#EB9C35` | Tombol tambah aksesori, titik fretboard, tombol utama di tema gelap |
| rust | `#C4501B` | Tombol bayar, tombol tambah gitar, ikon menu aktif |
| sienna | `#8A2B13` | Teks peringatan, kategori efek, banner Pelanggan |
| cocoa | `#4A2C1A` | Kategori Semua, banner Laporan |
| paper / panel | `#FBF5EA` / `#FFFFFF` | Latar halaman dan kartu |
| ink | `#2A1A11` | Teks utama, cokelat sangat tua |

Tiap halaman punya satu warna banner sendiri supaya kasir tahu sedang di mana tanpa membaca judul. Teks putih hanya dipakai di atas green, fern, rust, sienna, dan cocoa. Di atas amber teksnya selalu ink, karena putih di sana sulit dibaca.

Alas foto studio memakai versi muda dari warna kategorinya (`paint` di `src/data/categories.js`).

## Layar buka toko

Satu Telecaster melintang selebar layar, dan form buka shift adalah label harga yang digantung di lehernya. Layar ini bukan login: semua isian boleh kosong, dan satu tombol langsung masuk ke kasir. Di sebelahnya ada hal nyata yang menunggu dikerjakan hari itu.

## Tipografi

- **Caprasimo:** nama aplikasi, judul, harga, dan total. Huruf gemuk bulat khas sampul album 70-an.
- **Archivo lebar 100:** teks isi dan kontrol.
- **Archivo lebar 80:** SKU, nomor seri, dan catatan stok, supaya kolom padat tetap terbaca. Angka selalu tabular.

## Bentuk

- Tombol berbentuk pil, kolom isian 14px, kartu 26px.
- Foto alat musik memakai bingkai lengkung (arch). Aksesori tampil sebagai kartu pil kecil karena dikenali dari nama.
- Garis lengkung berlapis (`rings`) dan tiga garis (`stripes`) adalah motif retro. Dipakai di banner, kepala nota, dan kaki sidebar.
- Nota punya takikan di kiri dan kanan seperti tiket.

## Sidebar

Menu dibagi empat: Jual, Toko, Pantau, Atur. Tab halaman aktif berwarna sama dengan halamannya sehingga terlihat menyatu. Bisa diciutkan jadi ikon dengan label kecil, dan otomatis ciut di layar 1024 sampai 1279 px. Di ponsel menu pindah ke bilah bawah.

## Gerak

| Gerak | Tujuan |
|---|---|
| Foto terbang ke nota | Menunjukkan ke mana barang pergi |
| Senar bergetar | Konfirmasi barang tercatat |
| Piringan hitam berputar satu kali | Barang tercatat atau pembayaran lunas |
| Tab sidebar bergeser | Menunjukkan pindah dari halaman mana ke mana |
| Angka total bergulir | Menarik mata ke nilai yang berubah |
| Label berayun lalu diam | Menunjukkan bahwa form menggantung di gitar, sekali saat layar dibuka |
| Struk keluar dari atas | Menandai transaksi selesai |
| Kartu servis berpindah kolom | Mempertahankan orientasi |
| Titik fretboard muncul per fret | Mengajarkan arah baca, dari jam buka ke jam tutup |

Tidak ada gerak yang berulang terus. Semua gerak mati saat `prefers-reduced-motion: reduce`.

## Ikon

Phosphor dengan bobot bold. Dipilih karena punya ikon gitar, ampli, dan kunci pas yang relevan, dan garis tebalnya terbaca dari jarak kasir berdiri.
