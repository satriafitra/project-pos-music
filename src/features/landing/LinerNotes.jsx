import { motion } from 'motion/react'
import { BrowsersIcon, KeyIcon, PackageIcon, PrinterIcon, QrCodeIcon } from '@phosphor-icons/react'

const NOTES = [
  [KeyIcon, '#13341e', '#fff4e0', 'Login belum memakai server', 'Tiga role dan hak aksesnya sudah berjalan, tetapi diperiksa di browser. Sebelum dibuka ke umum, akun dan pesanan harus pindah ke server.'],
  [BrowsersIcon, '#c4501b', '#ffffff', 'Data tinggal di satu browser', 'Pembeli, kasir, dan penjual saling terhubung antar tab di browser yang sama. Perangkat lain belum ikut melihat pesanan dan stoknya.'],
  [QrCodeIcon, '#eb9c35', '#2a1a11', 'Kode QRIS hanya contoh', 'Alur bayarnya lengkap, tetapi kodenya tidak bisa dibayar sebelum disambungkan ke penyedia QRIS toko.'],
  [PrinterIcon, '#4e7145', '#ffffff', 'Struk lewat dialog cetak browser', 'Ukurannya disiapkan untuk kertas 80 mm. Coba dulu di printer Anda, karena margin tiap merek berbeda.'],
  [PackageIcon, '#8a2b13', '#ffffff', 'Isinya data contoh', 'Produk, pelanggan, dan transaksi awal bisa dikosongkan di Pengaturan, lalu diisi barang toko Anda.'],
]

/* Each limitation sits next to a guitar pick, dropped onto the page as the list is reached. */
export default function LinerNotes() {
  return (
    <dl>
      {NOTES.map(([Icon, fill, ink, title, body], i) => (
        <div key={title} className="group grid grid-cols-[4.5rem_minmax(0,1fr)] gap-x-5 border-t border-edge/50 py-7 first:border-t-0 first:pt-0 last:pb-0 sm:grid-cols-[6rem_minmax(0,1fr)] sm:gap-x-8">
          <motion.span
            aria-hidden="true"
            className="row-span-2 block"
            initial={{ y: -46, rotate: i % 2 ? 40 : -40, opacity: 0 }}
            whileInView={{ y: 0, rotate: i % 2 ? 7 : -8, opacity: 1 }}
            viewport={{ once: true, margin: '-12% 0px' }}
            transition={{ type: 'spring', stiffness: 190, damping: 13 }}
          >
            <span className="relative block transition-transform duration-500 ease-[cubic-bezier(0.3,1.8,0.5,1)] group-hover:rotate-[18deg]">
              <svg viewBox="0 0 100 108" className="block w-full drop-shadow-[0_7px_6px_rgb(42_26_17/0.3)]">
                <path d="M50 105 C42 105 6 50 3 28 C1 9 24 3 50 3 C76 3 99 9 97 28 C94 50 58 105 50 105Z" fill={fill} />
              </svg>
              <Icon weight="bold" color={ink} className="absolute left-1/2 top-[38%] size-[38%] -translate-1/2" />
            </span>
          </motion.span>
          <dt className="self-end text-xl font-semibold sm:text-2xl">{title}</dt>
          <dd className="mt-1.5 max-w-xl text-[17px] text-soft">{body}</dd>
        </div>
      ))}
    </dl>
  )
}
