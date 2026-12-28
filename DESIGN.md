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
| green | `#13341E` | Sidebar, tombol utama, banner Dashboard dan Shift |
| fern | `#4E7145` | Batang grafik, kategori akustik, banner Produk |
| amber | `#EB9C35` | Tombol tambah aksesori, titik fretboard, tombol utama di tema gelap |
| rust | `#C4501B` | Tombol bayar, tombol tambah gitar, ikon menu aktif |
| sienna | `#8A2B13` | Teks peringatan, kategori efek, banner Pelanggan |
| cocoa | `#4A2C1A` | Kategori Semua, banner Laporan |
| paper / panel | `#FBF5EA` / `#FFFFFF` | Latar halaman dan kartu |
| ink | `#2A1A11` | Teks utama, cokelat sangat tua |

Tiap halaman punya satu warna banner sendiri supaya kasir tahu sedang di mana tanpa membaca judul. Teks putih hanya dipakai di atas green, fern, rust, sienna, dan cocoa. Di atas amber teksnya selalu ink, karena putih di sana sulit dibaca.

Alas foto studio memakai versi muda dari warna kategorinya (`paint` di `src/data/categories.js`).

## Halaman depan

Dinding toko gitar di atas fern, supaya beda dari layar buka toko yang hijau tua. Tiap bagian punya warna alas dan susunan sendiri, dan tiap bagian memperagakan aplikasinya dengan logika yang sama, bukan gambar hiasan.

- **Header:** menyatu dengan dinding saat di atas, lalu lepas jadi pil melayang. Penanda krem bergeser ke bagian yang sedang dibaca, dan piringan di logo berputar mengikuti gulir.
- **Dinding:** empat gitar utuh digantung selang-seling supaya bodi berada di samping leher tetangganya. Gitar berayun saat tersenggol kursor. Yang diketuk terbang ke nota dan meninggalkan siluet.
- **Album:** sebelas fitur sebagai lagu di sisi A (di depan pembeli) dan sisi B (di belakang meja). Ganti lagu berarti sampul lama ditarik dari tumpukan. Sampulnya memuat gambar layar asli dari `public/landing`. Kalau tampilan aplikasi berubah, gambar ini perlu dipotret ulang.
- **Pedal:** potongan, PPN, tukar tambah, dan DP memakai `cartTotals`, jadi urutannya selalu sama dengan kasir. Kenopnya `input range` asli, jadi bisa dipakai lewat keyboard.
- **Fretboard:** komponen yang sama dengan halaman Dashboard, diisi data contoh.
- **Catatan:** batasan template ditulis terang, masing-masing di samping sebuah pick. Tidak ada testimoni, logo klien, atau angka pemakaian, karena belum ada yang nyata.
- **Footer:** nama Senar besar dengan enam senar di depannya. Kursor yang lewat hanya menggetarkan senar, bunyinya keluar saat ditekan.

Bentuk khas halaman ini: gelombang tiga warna di batas bagian (`Wave`), tombol yang punya tebal dan turun saat ditekan (`press`), dan garis bawah tautan yang berubah jadi tiga warna (`groove`).

## Tiga role, tiga tampilan

- **Masuk:** tiap akun contoh adalah sampul piringan hitam. Yang dipilih tegak dan piringannya keluar. Sampul hilang sendiri kalau password contohnya sudah diganti.
- **Pembeli:** tanpa sidebar. Kolom cari jadi pusat header, menunya empat, dan di ponsel pindah ke bawah. Kartu barang rapat seperti lokapasar: foto kotak, harga paling menonjol, lalu harga lama, voucher, rating, dan jumlah terjual.
- **Kasir:** sidebar hanya berisi pekerjaan harian. Pesanan baru berbunyi dan muncul sebagai angka di menu.
- **Penjual:** pantauan di urutan pertama. Dashboard dibuka dengan status pesanan, lalu aktivitas dan laci, baru omzet.
- **Status pesanan** digambar sebagai leher gitar: tiga fret untuk Dikemas, Dikirim, dan Sampai, dan nada yang ditekan adalah posisi paket. Warna status sama di semua role: amber menunggu, cocoa dikemas, rust dikirim, fern sampai. Tulisannya selalu ikut, jadi arti tidak bergantung pada warna.
- **Stiker diskon** adalah stiker bergerigi khas sampul piringan hitam, miring di sudut kiri atas foto. Hanya muncul kalau admin memang memasang diskon, dan angkanya sama dengan yang dipotong.
- **Voucher** digambar sebagai karcis konser dengan takikan dan garis sobek. Warna menandai jenisnya: amber persen, fern rupiah, rust ongkir. Yang tidak bisa dipakai menjadi pucat dan menyebut alasannya.
- **Pilihan warna** selalu memakai contoh warna dan namanya. Kalau foto menampilkan warna lain, halaman detail mengatakannya.
- **Nota** adalah satu-satunya benda di halaman beli: kertas struk dengan tepi bawah sobek, berisi harga dan tombolnya. Barang, pengiriman, voucher, dan pembayaran ditulis langsung di atas halaman tanpa kartu, supaya mata selalu kembali ke nota. Di ponsel total dan tombolnya menempel di atas menu.
- **Sebelum memesan** hanya ada satu tombol berwarna penuh di nota, Pesan sekarang. Batalkan pesanan cukup tautan di bawahnya. Cara bayar yang tidak bisa dipakai ditulis sebagai kalimat beserta alasannya, bukan pilihan yang dimatikan.
- **Voucher di halaman pesan** hanya satu karcis: yang sedang dipakai, atau yang paling hemat. Sisanya ada di panel samping.
- **Detail pesanan** dibuka dengan statusnya dalam kata sehari-hari (Tinggal dibayar, Dalam perjalanan) di atas leher gitar, bersama satu tombol yang cocok untuk tahap itu. Nomor pesanan hanya keterangan kecil.
- **PPN yang sudah termasuk harga** ditulis di bawah total, karena bukan angka yang ikut dijumlahkan.
- **Barang tanpa foto** memakai label bergaris dengan namanya, tidak pernah foto barang lain.

## Layar buka kasir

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
| Senar kuning menjalar di leher status | Menunjukkan sejauh mana paket berjalan |
| Sampul akun tegak, piringan keluar | Menandai akun yang dipilih |
| Gitar di toko berayun pelan | Meneruskan dinding gitar dari halaman depan, diam kalau gerak dikurangi |
| Header landing lepas jadi pil | Memberi ruang baca setelah halaman bergulir |
| Titik fretboard muncul per fret | Mengajarkan arah baca, dari jam buka ke jam tutup |

Tidak ada gerak yang berulang terus. Semua gerak mati saat `prefers-reduced-motion: reduce`.

## Ikon

Phosphor dengan bobot bold. Dipilih karena punya ikon gitar, ampli, dan kunci pas yang relevan, dan garis tebalnya terbaca dari jarak kasir berdiri.
