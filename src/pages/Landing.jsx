import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import { Flights } from '../components/Overlay'
import Album from '../features/landing/Album'
import BusyHours from '../features/landing/BusyHours'
import { Closing, Footer } from '../features/landing/Closing'
import Header from '../features/landing/Header'
import LinerNotes from '../features/landing/LinerNotes'
import OpenTill from '../features/landing/OpenTill'
import Pedals from '../features/landing/Pedals'
import Rise from '../features/landing/Rise'
import StrumStrings from '../features/landing/StrumStrings'
import Wall from '../features/landing/Wall'
import Wave from '../features/landing/Wave'
import { useUi } from '../store/useUi'

const HEADING = 'text-[clamp(2.4rem,5.4vw,4.6rem)]'
const EASE = [0.2, 0.8, 0.2, 1]

export default function Landing() {
  const ring = useUi((s) => s.ring)
  useEffect(() => {
    document.title = 'Senar, kasir untuk toko gitar'
    const target = window.location.hash && document.getElementById(window.location.hash.slice(1))
    if (target) target.scrollIntoView()
    else window.scrollTo(0, 0)
  }, [])

  return (
    <div className="overflow-x-clip">
      <Header />
      <main>
        <section id="atas" tabIndex={-1} aria-labelledby="judul" className="relative overflow-clip bg-fern pt-[76px] text-cream outline-none">
          <div className="mx-auto grid max-w-[1360px] gap-10 px-5 pt-8 sm:px-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-14 lg:pt-0">
            <div className="relative z-10 lg:self-center lg:pb-10 lg:pt-10">
              <Rise as="h1" now delay={0.1} id="judul" className="text-[clamp(2.9rem,12vw,4.6rem)] leading-[1.02]! lg:text-[clamp(2.3rem,4.9vw,4.4rem)]">
                Kasir yang hafal isi toko gitar Anda
              </Rise>
              <motion.div initial={{ y: 26, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.6, ease: EASE, delay: 0.55 }}>
                <p className="mt-5 max-w-md text-[17px] sm:text-lg">Nomor seri, tukar tambah, servis, DP, dan pesanan online dicatat di satu tempat.</p>
                <div className="on-bar mt-7 flex flex-wrap items-center gap-x-7 gap-y-4">
                  <OpenTill />
                  <Link to="/toko" className="group inline-flex min-h-11 items-center font-semibold">
                    <span className="groove [--groove-end:#fff4e0]">Belanja di toko online</span>
                  </Link>
                </div>
              </motion.div>
            </div>
            <Wall />
          </div>
          <StrumStrings ring={ring} className="relative z-10 mt-6 h-14 w-full cursor-pointer" />
          <Wave to="var(--paper)" stripes={['#eb9c35', '#c4501b', '#8a2b13']} className="-mt-8" />
        </section>

        <section id="isi" tabIndex={-1} aria-labelledby="isi-judul" className="mx-auto max-w-[1360px] px-5 pb-24 pt-14 outline-none sm:px-8 lg:pb-36 lg:pt-20">
          <Rise id="isi-judul" className={`mb-10 max-w-3xl lg:mb-16 ${HEADING}`}>
            Satu album untuk satu hari di toko
          </Rise>
          <Album />
        </section>

        <section id="hitung" tabIndex={-1} aria-labelledby="hitung-judul" className="relative overflow-hidden rounded-t-[50%_clamp(40px,7vw,120px)] bg-amber text-coal outline-none">
          <div className="mx-auto max-w-[1360px] px-5 pb-36 pt-24 sm:px-8 lg:pb-52 lg:pt-32">
            <div className="mx-auto mb-14 max-w-3xl text-center lg:mb-20">
              <Rise id="hitung-judul" className={HEADING}>
                Colok harga, keluar total
              </Rise>
              <p className="mx-auto mt-4 max-w-xl text-balance text-[17px]">
                Injak pedalnya dan putar kenopnya. Urutan hitungnya sama dengan di aplikasi: potongan, pajak, tukar tambah, lalu DP.
              </p>
            </div>
            <Pedals />
          </div>
        </section>

        <section id="jam-ramai" tabIndex={-1} aria-labelledby="jam" className="on-coal relative -mt-16 rounded-[44px] bg-coal text-cream outline-none sm:rounded-[72px]">
          <div className="mx-auto max-w-[1360px] px-5 py-20 sm:px-8 lg:py-28">
            <BusyHours />
          </div>
        </section>

        <section
          id="catatan"
          tabIndex={-1}
          aria-labelledby="catatan-judul"
          className="mx-auto grid max-w-[1360px] gap-12 px-5 pb-16 pt-24 outline-none sm:px-8 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] lg:gap-20 lg:pb-24 lg:pt-36"
        >
          <div>
            <Rise id="catatan-judul" className="text-[clamp(2.4rem,3.9vw,3.3rem)] lg:sticky lg:top-32">
              Baca ini sebelum dipakai jualan sungguhan
            </Rise>
          </div>
          <LinerNotes />
        </section>
        <Wave to="#13341e" stripes={['#eb9c35', '#c4501b', '#4e7145']} />
        <Closing />
      </main>
      <Footer />
      <Flights />
    </div>
  )
}
