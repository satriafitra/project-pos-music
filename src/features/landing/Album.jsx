import { useState } from 'react'
import { AnimatePresence, motion, useReducedMotion, useSpring } from 'motion/react'
import { CaretLeftIcon, CaretRightIcon, PlayIcon } from '@phosphor-icons/react'
import clsx from 'clsx'

const SIDES = [
  {
    side: 'A',
    title: 'Di depan pembeli',
    tracks: [
      { id: 'toko', title: 'Toko online', bg: 'bg-fern', text: 'Pembeli mencari gitar, memilih warna dan versi, memakai voucher, lalu memesan. Stoknya sama dengan yang ada di rak toko.', alt: 'Toko online dengan kategori gitar dan pencarian' },
      { id: 'lacak', title: 'Lacak pesanan', bg: 'bg-amber', text: 'Dikemas, dikirim, lalu sampai. Selama paket belum berangkat, pembeli bisa membatalkan dan stoknya kembali sendiri.', alt: 'Halaman pesanan dengan status paket di sepanjang leher gitar' },
      { id: 'kasir', title: 'Kasir', bg: 'bg-green', text: 'Cari dengan nama, SKU, atau pindai barcode. Gitar bernomor seri dijual per unit, jadi nota selalu tahu gitar yang mana.', alt: 'Layar kasir dengan katalog gitar dan nota berisi tiga barang' },
      { id: 'bayar', title: 'Pembayaran', bg: 'bg-rust', text: 'Tunai, QRIS, kartu, atau transfer, boleh dibagi beberapa cara. Pembeli yang belum lunas bisa titip DP mulai 20%.', alt: 'Jendela pembayaran dengan pilihan metode dan uang pas' },
      { id: 'servis', title: 'Servis', bg: 'bg-amber', text: 'Alat yang masuk meja kerja bergeser dari diterima sampai siap diambil. Ongkosnya ditagih lewat nota kasir yang sama.', alt: 'Papan servis dengan empat tahap pekerjaan' },
      { id: 'pelanggan', title: 'Pelanggan', bg: 'bg-sienna', text: 'Gitar yang pernah dibeli, riwayat servis, sampai ukuran senar kesukaannya. Sisa DP terlihat di samping nama.', alt: 'Daftar pelanggan dengan total belanja dan sisa DP' },
    ],
  },
  {
    side: 'B',
    title: 'Di belakang meja',
    tracks: [
      { id: 'pesanan', title: 'Pesanan online', bg: 'bg-rust', text: 'Pesanan masuk berbunyi di layar kasir. Kasir mencocokkan pembayaran, mengemas, lalu mengisi nomor resi.', alt: 'Antrean pesanan online dengan jumlah per status' },
      { id: 'produk', title: 'Produk', bg: 'bg-fern', text: 'Senar dihitung per bungkus, gitar dicatat per nomor seri. Harga modal dan margin tampil di baris yang sama.', alt: 'Tabel produk dengan stok, harga jual, modal, dan margin' },
      { id: 'ringkasan', title: 'Dashboard', bg: 'bg-green', text: 'Penjual memantau pesanan online, laci kasir, omzet, dan aktivitas setiap role dari satu halaman.', alt: 'Dashboard dengan status pesanan online, aktivitas toko, dan laci kasir' },
      { id: 'laporan', title: 'Laporan', bg: 'bg-cocoa', text: 'Omzet harian, laba kotor tanpa PPN, dan PPN terkumpul. Semuanya bisa diunduh sebagai CSV.', alt: 'Laporan 30 hari dengan grafik omzet harian dan laba kotor' },
      { id: 'shift', title: 'Tutup laci', bg: 'bg-rust', text: 'Hitung uang per pecahan sebelum pulang. Kalau ada selisih, kasir menulis penyebabnya sebelum bisa keluar.', alt: 'Hitung isi laci per pecahan uang dengan selisihnya' },
    ],
  },
]
const TRACKS = SIDES.flatMap((s) => s.tracks.map((t, i) => ({ ...t, no: `${s.side}${i + 1}` })))
const EASE = [0.2, 0.8, 0.2, 1]

/* The sleeve on top of the crate. Changing track pulls the old one out and lets the next one come forward. */
function Sleeve({ track, turns, onStep }) {
  const reduce = useReducedMotion()
  const rotateX = useSpring(0, { stiffness: 160, damping: 18 })
  const rotateY = useSpring(0, { stiffness: 160, damping: 18 })
  const index = TRACKS.indexOf(track)
  const behind = [1, 2].map((n) => TRACKS[(index + n) % TRACKS.length])
  const tilt = (e) => {
    if (reduce) return
    const box = e.currentTarget.getBoundingClientRect()
    rotateY.set(((e.clientX - box.left) / box.width - 0.5) * 11)
    rotateX.set(((e.clientY - box.top) / box.height - 0.5) * -9)
  }
  const level = () => {
    rotateX.set(0)
    rotateY.set(0)
  }

  return (
    <div className="sticky top-28 pr-[14%]">
      <motion.div className="relative" style={{ rotateX, rotateY, transformPerspective: 1300 }} onPointerMove={tilt} onPointerLeave={level}>
        <motion.span
          key={turns}
          aria-hidden="true"
          className="vinyl absolute right-0 top-[4%] block aspect-square h-[92%] shadow-soft"
          initial={{ x: turns ? '-6%' : '21%', rotate: 0 }}
          animate={{ x: '21%', rotate: 420 }}
          transition={{ duration: 1.3, ease: EASE }}
        />
        <span aria-hidden="true" className={clsx('absolute inset-0 rotate-[3.4deg] rounded-[12px] shadow-soft transition-colors duration-500', behind[1].bg)} />
        <span aria-hidden="true" className={clsx('absolute inset-0 rotate-[-2.2deg] rounded-[12px] shadow-soft transition-colors duration-500', behind[0].bg)} />
        <div className="relative aspect-[1360/900]">
          <AnimatePresence initial={false}>
            <motion.div
              key={track.id}
              className={clsx('absolute inset-0 overflow-hidden rounded-[12px] shadow-lift', track.bg)}
              initial={{ scale: 0.95, rotate: -2.2, zIndex: 1 }}
              animate={{ scale: 1, rotate: 0, x: 0, y: 0, opacity: 1, zIndex: 1 }}
              exit={{ x: '-16%', y: '-26%', rotate: -13, opacity: 0, zIndex: 2 }}
              transition={{ duration: 0.5, ease: EASE }}
            >
              <span aria-hidden="true" className="stripes absolute inset-x-0 top-0 h-3" />
              <img
                src={`/landing/layar-${track.id}.webp`}
                alt={track.alt}
                width="1360"
                height="850"
                loading="lazy"
                className="absolute inset-x-[4.5%] bottom-[5.5%] top-[8%] h-[86.5%] w-[91%] rounded-[8px] object-cover object-top"
              />
            </motion.div>
          </AnimatePresence>
        </div>
      </motion.div>
      <div className="mt-8 flex items-center gap-4">
        <p className="mr-auto">
          <span className="wide block text-2xl">
            {track.no} {track.title}
          </span>
          <span className="text-soft">Gambar layar asli, memakai data contoh.</span>
        </p>
        {[
          ['Lagu sebelumnya', CaretLeftIcon, -1],
          ['Lagu berikutnya', CaretRightIcon, 1],
        ].map(([label, Icon, step]) => (
          <button
            key={label}
            type="button"
            aria-label={label}
            title={label}
            onClick={() => onStep(TRACKS[(index + step + TRACKS.length) % TRACKS.length].id)}
            className="press grid size-13 place-items-center rounded-full bg-amber text-coal [--deep:#8f5611] [--rise:5px]!"
          >
            <Icon weight="bold" size={22} aria-hidden="true" />
          </button>
        ))}
      </div>
    </div>
  )
}

export default function Album() {
  const [active, setActive] = useState('kasir')
  const [turns, setTurns] = useState(0)
  const track = TRACKS.find((t) => t.id === active)
  const play = (id) => {
    if (id === active) return
    setActive(id)
    setTurns((n) => n + 1)
  }

  return (
    <div className="grid gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,8fr)] lg:gap-14">
      <div className="space-y-9">
        {SIDES.map((s) => (
          <section key={s.side} aria-labelledby={`sisi-${s.side}`}>
            <h3 id={`sisi-${s.side}`} className="mb-1 text-lg font-semibold">
              Sisi {s.side}: {s.title.toLowerCase()}
            </h3>
            <ol>
              {s.tracks.map((t) => {
                const on = t.id === active
                return (
                  <li key={t.id} className="relative border-t border-edge/50">
                    <button
                      type="button"
                      aria-expanded={on}
                      aria-controls={`lagu-${t.id}`}
                      onClick={() => play(t.id)}
                      className={clsx('group flex min-h-14 w-full items-center gap-4 text-left transition-colors', on ? 'text-fiesta-deep' : 'hover:text-fiesta-deep')}
                    >
                      <span
                        aria-hidden="true"
                        className="stripes absolute inset-x-0 -top-px h-[5px] origin-left scale-x-0 transition-transform duration-400 ease-out group-hover:scale-x-100 group-focus-visible:scale-x-100"
                      />
                      <span className="slim relative grid size-9 shrink-0 place-items-center font-semibold">
                        <span className={clsx('transition-[opacity,scale] duration-200', !on && 'group-hover:scale-50 group-hover:opacity-0')}>{TRACKS.find((x) => x.id === t.id).no}</span>
                        {!on && (
                          <span aria-hidden="true" className="absolute inset-0 grid scale-50 place-items-center rounded-full bg-rust text-white opacity-0 transition-[opacity,scale] duration-200 group-hover:scale-100 group-hover:opacity-100">
                            <PlayIcon weight="fill" size={16} />
                          </span>
                        )}
                      </span>
                      <span className={clsx('wide text-2xl transition-transform duration-300 ease-out', !on && 'group-hover:translate-x-2')}>{t.title}</span>
                      <motion.span
                        aria-hidden="true"
                        className="vinyl ml-auto size-9"
                        initial={false}
                        animate={{ scale: on ? 1 : 0, rotate: on ? 360 : 0 }}
                        transition={{ duration: 0.6, ease: EASE }}
                      />
                    </button>
                    <motion.div
                      id={`lagu-${t.id}`}
                      inert={!on}
                      className="overflow-hidden"
                      initial={false}
                      animate={{ height: on ? 'auto' : 0, opacity: on ? 1 : 0 }}
                      transition={{ duration: 0.35, ease: EASE }}
                    >
                      <p className="max-w-md pb-5 pl-13 text-[17px] text-soft">{t.text}</p>
                      {on && (
                        <div className={clsx('mb-6 overflow-hidden rounded-[18px] px-5 pt-5 lg:hidden', t.bg)}>
                          <img
                            src={`/landing/layar-${t.id}-m.webp`}
                            alt={t.alt}
                            width="780"
                            height="1240"
                            loading="lazy"
                            className="mx-auto aspect-[78/100] w-full max-w-sm rounded-t-[16px] object-cover object-top"
                          />
                        </div>
                      )}
                    </motion.div>
                  </li>
                )
              })}
            </ol>
          </section>
        ))}
      </div>

      <div className="hidden lg:block">
        <Sleeve track={track} turns={turns} onStep={play} />
      </div>
    </div>
  )
}
