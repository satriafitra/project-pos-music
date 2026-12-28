import { Suspense, useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { motion } from 'motion/react'
import { ChartLineUpIcon, GuitarIcon, MagnifyingGlassIcon, PackageIcon, ShoppingBagIcon, SignInIcon, UserIcon } from '@phosphor-icons/react'
import clsx from 'clsx'
import { Flights, Toasts } from './Overlay'
import Loading from './Loading'
import StorageWarning from './StorageWarning'
import Vinyl from './Vinyl'
import { useBasket } from '../features/shop/useBasket'
import { can } from '../lib/access'
import { isOpenOrder, isPickup, statusLabel } from '../lib/orders'
import { useAccount } from '../store/useAccount'
import { useShop } from '../store/useShop'
import { useUi } from '../store/useUi'

/* Tells the buyer when the shop moves one of their orders, also when that happened in another tab. */
function useOrderNews(account) {
  const orders = useShop((s) => s.orders)
  const toast = useUi((s) => s.toast)
  const seen = useRef(null)
  useEffect(() => {
    const mine = new Map(orders.filter((o) => o.accountId === account?.id).map((o) => [o.id, o]))
    for (const [id, o] of mine) {
      const last = o.history.at(-1)
      const before = seen.current?.get(id)
      if (before && before.status !== o.status && last.by !== account.name) {
        const text = isPickup(o)
          ? { dikemas: 'sedang disiapkan', dikirim: 'siap diambil di toko', diterima: 'sudah diambil' }[o.status]
          : { dikemas: 'sedang dikemas', dikirim: 'sudah dikirim', diterima: 'sudah sampai' }[o.status]
        toast(`${o.no} ${text ?? statusLabel(o.status).toLowerCase()}.`)
      }
    }
    seen.current = mine
  }, [orders, account, toast])
  return orders.filter((o) => o.accountId === account?.id && isOpenOrder(o)).length
}

function Search({ className }) {
  const { pathname } = useLocation()
  const [params, setParams] = useSearchParams()
  const [draft, setDraft] = useState('')
  const navigate = useNavigate()
  const live = pathname === '/toko'
  const value = live ? (params.get('cari') ?? '') : draft
  const change = (text) => {
    if (!live) return setDraft(text)
    const next = new URLSearchParams(params)
    if (text) next.set('cari', text)
    else next.delete('cari')
    setParams(next, { replace: true })
  }
  return (
    <form
      role="search"
      className={clsx('relative', className)}
      onSubmit={(e) => {
        e.preventDefault()
        if (!live) {
          navigate(`/toko?cari=${encodeURIComponent(draft.trim())}`)
          setDraft('')
        }
        document.getElementById('hasil')?.scrollIntoView({ block: 'start' })
      }}
    >
      <label htmlFor="cari-toko" className="sr-only">
        Cari gitar, merek, atau aksesori
      </label>
      <MagnifyingGlassIcon weight="bold" size={20} aria-hidden="true" className="pointer-events-none absolute left-4 top-3.5 text-coal" />
      <input
        id="cari-toko"
        type="search"
        autoComplete="off"
        placeholder="Cari gitar, merek, atau aksesori"
        value={value}
        onChange={(e) => change(e.target.value)}
        className="min-h-12 w-full rounded-full bg-cream pl-12 pr-4 text-base text-coal placeholder:text-[#6a5445]"
      />
    </form>
  )
}

function Badge({ n, className }) {
  if (!n) return null
  return (
    <motion.span key={n} initial={{ scale: 1.6 }} animate={{ scale: 1 }} className={clsx('grid h-5 min-w-5 place-items-center rounded-full bg-amber px-1 text-[12px] font-bold text-coal', className)}>
      {n}
    </motion.span>
  )
}

export default function ShopShell() {
  const account = useAccount()
  const { count } = useBasket()
  const running = useOrderNews(account)
  const { pathname } = useLocation()

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  const links = [
    { to: '/toko', end: true, label: 'Toko', icon: GuitarIcon },
    { to: '/toko/keranjang', label: 'Keranjang', icon: ShoppingBagIcon, n: count, what: 'barang' },
    { to: '/toko/pesanan', label: 'Pesanan', icon: PackageIcon, n: running, what: 'berjalan' },
    account ? { to: '/toko/akun', label: 'Akun', icon: UserIcon } : { to: '/masuk', label: 'Masuk', icon: SignInIcon, state: { from: pathname } },
  ]

  return (
    <div className="flex min-h-dvh flex-col pb-[calc(4rem+env(safe-area-inset-bottom))] lg:pb-0">
      <a href="#isi" className="sr-only z-50 rounded-ctl bg-pine p-3 text-on-pine focus:not-sr-only focus:fixed focus:left-3 focus:top-3">
        Lewati navigasi
      </a>
      <motion.header layoutRoot className="on-bar sticky top-0 z-30 bg-bar text-on-bar">
        <div className="mx-auto flex max-w-[1400px] items-center gap-3 px-4 py-3 sm:gap-6 xl:px-6">
          <Link to="/toko" aria-label="Senar, beranda toko" className="wide flex min-h-11 shrink-0 items-center gap-2.5 text-2xl">
            <Vinyl className="size-10" />
            <span className="max-sm:sr-only">Senar</span>
          </Link>
          <Search className="min-w-0 flex-1" />
          <nav aria-label="Utama" className="hidden lg:block">
            <ul className="flex gap-1">
              {links.map((l) => (
                <li key={l.to}>
                  <NavLink
                    to={l.to}
                    end={l.end}
                    state={l.state}
                    data-cart-target={l.to === '/toko/keranjang' ? '' : undefined}
                    className={({ isActive }) => clsx('relative flex min-h-11 items-center gap-2 rounded-full px-4 font-semibold transition-colors', isActive ? 'text-coal' : 'text-on-bar hover:bg-white/10')}
                  >
                    {({ isActive }) => (
                      <>
                        {isActive && <motion.span layoutId="tab-toko" className="absolute inset-0 rounded-full bg-cream" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
                        <l.icon weight="bold" size={19} aria-hidden="true" className="relative" />
                        <span className="relative">{l.label}</span>
                        {l.n > 0 && (
                          <span className="relative">
                            <Badge n={l.n} />
                            <span className="sr-only"> {l.what}</span>
                          </span>
                        )}
                      </>
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
          {can(account, 'monitor') && (
            <Link to="/ringkasan" title="Kembali ke dashboard" className="flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-2 rounded-full bg-amber px-3 font-semibold text-coal hover:bg-surf sm:px-4">
              <ChartLineUpIcon weight="bold" size={19} aria-hidden="true" />
              <span className="max-sm:sr-only">Dashboard</span>
            </Link>
          )}
        </div>
        <div aria-hidden="true" className="stripes h-1.5" />
      </motion.header>

      <main id="isi" tabIndex={-1} className="mx-auto w-full min-w-0 max-w-[1400px] flex-1 px-4 pb-16 pt-5 outline-none sm:pt-7 xl:px-6">
        <StorageWarning />
        <Suspense fallback={<Loading />}>
          <motion.div key={pathname} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.18 }}>
            <Outlet />
          </motion.div>
        </Suspense>
      </main>

      <footer className="on-bar bg-sienna text-cream">
        <div aria-hidden="true" className="stripes h-1.5" />
        <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-x-8 gap-y-2 px-4 py-6 xl:px-6">
          <p className="max-w-[60ch]">Toko contoh. Tidak ada uang yang berpindah dan tidak ada barang yang dikirim.</p>
          <div className="flex flex-wrap gap-x-6">
            <Link to="/" className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">
              Halaman depan
            </Link>
            <Link to="/kredit-foto" className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">
              Kredit foto
            </Link>
          </div>
        </div>
      </footer>

      <nav aria-label="Utama" className="on-bar fixed inset-x-0 bottom-0 z-30 bg-bar pb-[env(safe-area-inset-bottom)] text-on-bar lg:hidden">
        <ul className="grid grid-cols-4">
          {links.map((l) => (
            <li key={l.to}>
              <NavLink
                to={l.to}
                end={l.end}
                state={l.state}
                data-cart-target={l.to === '/toko/keranjang' ? '' : undefined}
                className={({ isActive }) => clsx('slim relative flex h-16 flex-col items-center justify-center gap-0.5 border-t-[3px] text-[13px]', isActive ? 'border-amber font-bold text-white' : 'border-transparent text-on-bar-soft')}
              >
                <l.icon weight="bold" size={22} aria-hidden="true" />
                {l.label}
                {l.n > 0 && (
                  <span className="absolute left-1/2 top-1 ml-2">
                    <Badge n={l.n} />
                    <span className="sr-only"> {l.what}</span>
                  </span>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <Flights />
      {/* Clear of the bar that carries the price and the buy button. */}
      <Toasts className="bottom-38" />
    </div>
  )
}
