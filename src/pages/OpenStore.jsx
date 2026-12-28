import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { motion } from 'motion/react'
import { ArrowLeftIcon, SignOutIcon } from '@phosphor-icons/react'
import { Button, Field, MoneyInput } from '../components/ui'
import Strings from '../components/Strings'
import Vinyl from '../components/Vinyl'
import StorageWarning from '../components/StorageWarning'
import { formatDate, friendlyDate, gapText, rupiah } from '../lib/format'
import { useAccount } from '../store/useAccount'
import { useShop } from '../store/useShop'
import { useUi } from '../store/useUi'

const EASE = [0.2, 0.7, 0.2, 1]

export default function OpenStore() {
  const shift = useShop((s) => s.shift)
  const shifts = useShop((s) => s.shifts)
  const openShift = useShop((s) => s.openShift)
  const settings = useShop((s) => s.settings)
  const jobs = useShop((s) => s.jobs)
  const sales = useShop((s) => s.sales)
  const products = useShop((s) => s.products)
  const orders = useShop((s) => s.orders)
  const signOut = useShop((s) => s.signOut)
  const account = useAccount()
  const isAdmin = account.role === 'admin'
  const ring = useUi((s) => s.ring)
  const ringAll = useUi((s) => s.ringAll)
  const navigate = useNavigate()
  const last = shifts[0]
  const [cashier, setCashier] = useState(account.name)
  const [cash, setCash] = useState(last?.counted ?? 0)
  const [leaving, setLeaving] = useState(false)
  const timer = useRef(null)

  useEffect(() => {
    document.title = 'Buka kasir | Senar'
    window.scrollTo(0, 0)
    return () => clearTimeout(timer.current)
  }, [])

  if (shift && !leaving) return <Navigate to="/kasir" replace />

  const waiting = [
    { n: orders.filter((o) => o.status === 'baru').length, what: 'pesanan online belum dicek' },
    { n: jobs.filter((j) => j.stage === 'siap').length, what: 'servis siap diambil' },
    { n: sales.filter((s) => s.status === 'dp').length, what: 'nota DP belum lunas' },
    { n: products.filter((p) => p.price > 0 && p.stock <= p.minStock).length, what: 'barang perlu dipesan lagi' },
  ].filter((w) => w.n > 0)

  const submit = (e) => {
    e.preventDefault()
    if (leaving) return
    openShift(cashier.trim() || account.name, cash)
    setLeaving(true)
    ringAll()
    timer.current = setTimeout(() => navigate('/kasir'), 480)
  }

  // --g is the guitar's width. Its neck runs at 48.6% of its height, and the tag hangs from there.
  return (
    <main className="flex min-h-dvh flex-col overflow-hidden bg-green text-cream [--g:176vw] sm:[--g:130vw] lg:[--g:min(98vw,1900px,205vh)]">
      <StorageWarning />
      <header className="relative z-10 flex items-center justify-between gap-6 lg:justify-start px-5 pt-5 sm:px-10">
        <Link to="/" aria-label="Senar, ke halaman depan" className="on-bar wide flex min-h-11 items-center gap-3 rounded-full text-3xl">
          <Vinyl className="size-10" />
          Senar
        </Link>
        <p className="hidden sm:block lg:border-l lg:border-cream/30 lg:pl-6">
          {settings.storeName}, {formatDate(new Date(), 'EEEE d MMMM yyyy')}
        </p>
        {isAdmin ? (
          <Link to="/ringkasan" className="on-bar inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full bg-cream px-4 font-semibold text-coal transition-colors hover:bg-white sm:px-5">
            <ArrowLeftIcon weight="bold" size={18} aria-hidden="true" />
            Dashboard
          </Link>
        ) : (
          <button
            type="button"
            onClick={() => {
              navigate('/masuk')
              signOut()
            }}
            className="on-bar inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full bg-cream px-4 font-semibold text-coal transition-colors hover:bg-white sm:px-5"
          >
            <SignOutIcon weight="bold" size={18} aria-hidden="true" />
            Keluar
          </button>
        )}
      </header>

      <div className="relative mx-auto flex w-full flex-1 flex-col justify-center pb-8 pt-6 lg:w-(--g) lg:pt-2">
        <h1 className="wide relative z-10 px-5 text-[clamp(2.8rem,13vw,5.5rem)] sm:px-10 lg:hidden">Buka kasir hari ini</h1>

        <div className="relative h-[calc(var(--g)*0.165)] max-lg:mt-4 lg:h-[calc(var(--g)*0.162)]">
          <motion.span
            aria-hidden="true"
            className="absolute left-[83%] top-[calc(var(--g)*0.166)] size-[calc(var(--g)*0.455)] rounded-full bg-[radial-gradient(circle_closest-side,#8a2b13_67%,#c4501b_67.3%_79%,#eb9c35_79.3%_91%,#fff4e0_91.3%_99.5%,transparent)] max-lg:left-[78%]"
            initial={{ x: '-50%', y: '-50%', scale: 0.3 }}
            animate={{ x: '-50%', y: '-50%', scale: 1 }}
            transition={{ duration: 0.9, ease: EASE }}
          />
          <motion.img
            src="/cut/tele-52.webp"
            srcSet="/cut/tele-52-s.webp 900w, /cut/tele-52.webp 1900w"
            sizes="(min-width: 1024px) 98vw, 176vw"
            width="1900"
            height="632"
            fetchPriority="high"
            alt="Fender Telecaster 1952 warna butterscotch"
            className="absolute right-0 top-0 w-(--g) max-w-none drop-shadow-[0_18px_16px_rgb(8_32_25/0.3)] max-lg:-right-6"
            initial={{ x: '14%' }}
            animate={{ x: leaving ? '-6%' : 0 }}
            transition={{ duration: leaving ? 0.45 : 0.9, ease: EASE }}
          />
          <h1 className="wide absolute bottom-[calc(var(--g)*0.044)] left-10 hidden text-[calc(var(--g)*0.056)] leading-none lg:block">
            Buka kasir hari ini
          </h1>
        </div>

        <div className="relative z-10 grid gap-8 px-5 sm:px-10 lg:grid-cols-[minmax(0,58fr)_minmax(0,42fr)] lg:gap-0 lg:pr-0">
          <motion.div
            className="relative w-full max-w-xl pt-[calc(var(--g)*0.05)] [transform-origin:3.5rem_0] lg:ml-[13%] lg:w-[84%] lg:pt-[calc(var(--g)*0.042)] lg:[transform-origin:50%_0]"
            initial={{ rotate: -5 }}
            animate={leaving ? { y: 90, opacity: 0, rotate: 3 } : { rotate: [-5, 2.6, -1.3, 0.5, 0] }}
            transition={leaving ? { duration: 0.4, ease: 'easeIn' } : { duration: 1.7, ease: 'easeInOut', delay: 0.15 }}
          >
            <span
              aria-hidden="true"
              className="absolute left-14 top-[calc(var(--g)*-0.0235)] z-10 h-[calc(var(--g)*0.0735+26px)] w-[3px] -translate-x-1/2 rounded-full bg-amber lg:left-1/2 lg:h-[calc(var(--g)*0.0655+26px)]"
            />
            <div className="tag-shadow">
              <form onSubmit={submit} noValidate className="tag bg-panel px-5 text-ink pb-6 pt-4 sm:px-7">
                <span aria-hidden="true" className="ml-7 block size-5 rounded-full border-[3px] border-edge bg-green lg:mx-auto" />
                {last && (
                  <p role="status" className="mt-4 rounded-ctl bg-sunken px-4 py-2.5 text-sm">
                    <strong>{last.cashier}</strong> menutup shift, {friendlyDate(last.closedAt).toLowerCase()}. Isi laci: {gapText(last.counted - last.expected).replace(/^./, (c) => c.toLowerCase())}.
                  </p>
                )}
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <Field label="Nama kasir" hint="Tercetak di struk">
                    {(p) => (
                      <input
                        {...p}
                        className="field min-h-12!"
                        autoComplete="off"
                        maxLength={40}
                        placeholder="Kasir"
                        value={cashier}
                        onChange={(e) => setCashier(e.target.value)}
                      />
                    )}
                  </Field>
                  <Field label="Uang tunai di laci" hint={last ? `Tutup terakhir ${rupiah(last.counted)}` : 'Boleh nol'}>
                    {(p) => <MoneyInput {...p} className="[&_input]:min-h-12!" value={cash} onChange={setCash} />}
                  </Field>
                </div>
                <Button type="submit" variant="main" disabled={leaving} className="mt-5 min-h-14! w-full text-lg">
                  {leaving ? 'Membuka kasir...' : 'Masuk ke kasir'}
                </Button>
                <p className="mt-3 text-center text-sm text-soft">Masuk sebagai {account.username}</p>
              </form>
            </div>
          </motion.div>

          {waiting.length > 0 && (
            <motion.section
              aria-label="Yang menunggu hari ini"
              className="lg:pl-[8%] lg:pr-10 lg:pt-[calc(var(--g)*0.19)]"
              initial={{ y: 16 }}
              animate={{ y: 0 }}
              transition={{ duration: 0.6, ease: EASE }}
            >
              <div className="w-fit rounded-[24px] bg-cream py-4 pl-5 pr-8 text-coal shadow-lift max-sm:w-full">
              <h2 className="font-semibold">Menunggu hari ini</h2>
              <ul className="mt-1">
                {waiting.map((w) => (
                  <li key={w.what} className="flex items-baseline gap-3">
                    <span className="wide min-w-8 text-2xl">{w.n}</span>
                    {w.what}
                  </li>
                ))}
              </ul>
              </div>
            </motion.section>
          )}
        </div>
      </div>

      <Strings trigger={ring.n || 1} strum gap={7} className="relative w-full shrink-0" />
      <p className="relative px-5 pb-5 pt-1 text-sm sm:px-10">
        Versi template. Produk dan transaksi awal adalah contoh, dan data hanya tersimpan di browser ini.
      </p>
    </main>
  )
}
