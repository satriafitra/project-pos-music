import { useRef } from 'react'
import { Link } from 'react-router-dom'
import { motion, useInView, useReducedMotion, useScroll, useTransform } from 'motion/react'
import { ArrowUpIcon } from '@phosphor-icons/react'
import { ROLES } from '../../lib/access'
import { useAccount } from '../../store/useAccount'
import { useUi } from '../../store/useUi'
import { LINKS, useGoTo } from './sections'
import OpenTill from './OpenTill'
import Rise from './Rise'
import StrumStrings from './StrumStrings'
import Wave from './Wave'

/* The last record: scrolling turns the platter, and the arm drops onto it once the section is in view. */
export function Closing() {
  const ref = useRef(null)
  const reduce = useReducedMotion()
  const seen = useInView(ref, { once: true, margin: '-35% 0px' })
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] })
  const rotate = useTransform(scrollYProgress, [0, 1], reduce ? [0, 0] : [-120, 260])
  return (
    <section ref={ref} aria-labelledby="mulai" className="on-bar relative overflow-hidden bg-green text-cream">
      <div className="relative mx-auto grid max-w-[1360px] px-5 pt-16 sm:px-8 lg:min-h-[min(50rem,88vh)] lg:pt-24">
        <div aria-hidden="true" className="pointer-events-none relative row-start-2 mx-auto mt-12 aspect-square w-[min(88vw,30rem)] lg:absolute lg:right-0 lg:top-10 lg:row-start-auto lg:mt-0 lg:w-[min(56vw,50rem)]">
          <motion.span style={{ rotate }} className="vinyl block size-full shadow-lift" />
          <motion.svg
            viewBox="0 0 200 400"
            className="absolute -right-[4%] -top-[4%] h-[72%] origin-[70%_12%] drop-shadow-[8px_14px_8px_rgb(8_18_10/0.5)]"
            initial={{ rotate: -24 }}
            animate={{ rotate: seen ? 12 : -24 }}
            transition={{ duration: 1.1, ease: [0.4, 0, 0.2, 1], delay: 0.2 }}
          >
            <circle cx="140" cy="48" r="40" fill="#4a2c1a" />
            <path d="M140 48 L140 250 Q140 300 104 336" fill="none" stroke="#f1ddb4" strokeWidth="11" strokeLinecap="round" />
            <circle cx="140" cy="48" r="20" fill="#eb9c35" />
            <rect x="-23" y="-13" width="58" height="30" rx="7" fill="#c4501b" transform="translate(98 342) rotate(-47)" />
          </motion.svg>
        </div>
        <div className="relative z-10 lg:max-w-[46rem] lg:self-center lg:pb-28">
          <Rise id="mulai" className="text-[clamp(3.2rem,9.4vw,8rem)] leading-[0.98]! [text-shadow:0_3px_26px_rgb(10_28_16/0.55)]">
            Toko buka, laci siap.
          </Rise>
          <p className="mt-6 max-w-md text-[17px] sm:text-lg">
            Kasirnya terbuka dengan 36 produk contoh dan enam alat di meja servis. Jual satu, retur satu, lalu tutup lacinya.
          </p>
          <div className="mt-9">
            <OpenTill />
          </div>
        </div>
      </div>
      <Wave to="#8a2b13" stripes={['#eb9c35', '#c4501b']} className="z-10 -mt-24 lg:-mt-32" />
    </section>
  )
}

const linkClass = 'group flex min-h-11 w-fit items-center'

/* The end of the page is a guitar: the name painted large, with six strings in front of it that can be played. */
export function Footer() {
  const goTo = useGoTo()
  const account = useAccount()
  const ring = useUi((s) => s.ring)
  return (
    <footer className="on-bar relative overflow-hidden bg-sienna text-cream">
      <div className="mx-auto grid max-w-[1360px] gap-x-10 gap-y-10 px-5 pt-8 sm:grid-cols-2 sm:px-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,3fr)_minmax(0,3fr)_auto]">
        <p className="wide max-w-sm text-2xl sm:col-span-2 lg:col-span-1">Template kasir untuk toko yang barang dagangannya bisa dimainkan.</p>
        <nav aria-label="Bagian halaman, bawah">
          <h2 className="mb-1 font-semibold text-[#f6c877]">Di halaman ini</h2>
          <ul>
            {LINKS.map(([id, label]) => (
              <li key={id}>
                <a href={`#${id}`} onClick={(e) => goTo(e, id)} className={linkClass}>
                  <span className="groove text-lg [--groove-end:#fff4e0]">{label}</span>
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-label="Aplikasi">
          <h2 className="mb-1 font-semibold text-[#f6c877]">Aplikasi</h2>
          <ul>
            {[
              ['/toko', 'Toko online'],
              account ? [ROLES[account.role].home, 'Kembali ke halaman saya'] : ['/masuk', 'Masuk'],
              ...(account ? [] : [['/daftar', 'Daftar akun pembeli']]),
              ['/kredit-foto', 'Kredit dan lisensi foto'],
            ].map(([to, label]) => (
              <li key={to}>
                <Link to={to} className={linkClass}>
                  <span className="groove text-lg [--groove-end:#fff4e0]">{label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <a href="#atas" onClick={(e) => goTo(e, 'atas')} className="group flex w-fit flex-row items-center gap-3 font-semibold lg:flex-col lg:gap-2">
          <span className="relative grid size-20 place-items-center">
            <span aria-hidden="true" className="vinyl absolute inset-0 transition-transform duration-700 ease-out group-hover:rotate-[-300deg] group-hover:scale-108" />
            <span aria-hidden="true" className="relative grid size-9 place-items-center rounded-full bg-cream text-coal transition-transform duration-300 group-hover:-translate-y-1">
              <ArrowUpIcon weight="bold" size={20} />
            </span>
          </span>
          Ke atas
        </a>
      </div>

      <div className="relative mt-10 select-none">
        <p aria-hidden="true" className="wide text-center text-[clamp(7rem,33vw,38rem)] leading-[0.86]! text-rust">
          Senar
        </p>
        <StrumStrings ring={ring} scale={1.25} className="absolute inset-x-0 bottom-[14%] top-[24%] h-[62%] w-full cursor-pointer text-cream" />
      </div>
      <p className="px-5 pb-6 pt-3 text-center">Gesek senarnya dengan kursor, atau tekan untuk membunyikannya.</p>
    </footer>
  )
}
