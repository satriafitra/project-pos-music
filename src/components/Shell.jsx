import { Suspense, useEffect, useState } from 'react'
import { NavLink, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { motion } from 'motion/react'
import {
  CashRegisterIcon,
  ChartBarIcon,
  GearSixIcon,
  GuitarIcon,
  ListIcon,
  MoonIcon,
  PackageIcon,
  ReceiptIcon,
  SignOutIcon,
  SpeakerHighIcon,
  SpeakerSlashIcon,
  SunIcon,
  StorefrontIcon,
  UserGearIcon,
  UsersIcon,
  VaultIcon,
  TicketIcon,
  WrenchIcon,
  PianoKeysIcon,
} from '@phosphor-icons/react'
import clsx from 'clsx'
import { Confirm, Dialog } from './ui'
import { Flights, Toasts } from './Overlay'
import Sidebar from './Sidebar'
import Loading from './Loading'
import NewOrderBell from './NewOrderBell'
import Vinyl from './Vinyl'
import ExitDialog from '../features/shift/ExitDialog'
import StorageWarning from './StorageWarning'
import { can, canOpen } from '../lib/access'
import { useAccount } from '../store/useAccount'
import { useShop } from '../store/useShop'

// Each role sees only the pages it may open. The order puts what that person does most at the top.
const GROUPS = [
  {
    label: 'Pantau',
    items: [
      { to: '/ringkasan', label: 'Dashboard', icon: PianoKeysIcon },
      { to: '/laporan', label: 'Laporan', icon: ChartBarIcon },
    ],
  },
  {
    label: 'Jual',
    items: [
      { to: '/kasir', label: 'Kasir', icon: CashRegisterIcon },
      { to: '/pesanan', label: 'Pesanan', icon: PackageIcon },
      { to: '/transaksi', label: 'Transaksi', icon: ReceiptIcon },
      { to: '/servis', label: 'Servis', icon: WrenchIcon },
    ],
  },
  {
    label: 'Toko',
    items: [
      { to: '/produk', label: 'Produk', icon: GuitarIcon },
      { to: '/promo', label: 'Promo', icon: TicketIcon },
      { to: '/pelanggan', label: 'Pelanggan', icon: UsersIcon },
      { to: '/toko', label: 'Toko online', icon: StorefrontIcon },
    ],
  },
  {
    label: 'Atur',
    items: [
      { to: '/shift', label: 'Shift', icon: VaultIcon },
      { to: '/akun', label: 'Akun', icon: UserGearIcon },
      { to: '/pengaturan', label: 'Pengaturan', icon: GearSixIcon },
    ],
  },
]
const ALL = GROUPS.flatMap((g) => g.items)
const THUMBS = { admin: ['/ringkasan', '/pesanan', '/kasir', '/produk'], kasir: ['/kasir', '/pesanan', '/transaksi', '/servis'] }

function useMenu(account) {
  const waiting = useShop((s) => s.orders.filter((o) => o.status === 'baru').length)
  const groups = GROUPS.map((g) => ({
    ...g,
    items: g.items.filter((i) => canOpen(account, i.to)).map((i) => (i.to === '/pesanan' ? { ...i, n: waiting } : i)),
  })).filter((g) => g.items.length)
  const items = groups.flatMap((g) => g.items)
  const top = THUMBS[account.role] ?? []
  return { groups, thumb: top.map((to) => items.find((i) => i.to === to)), rest: items.filter((i) => !top.includes(i.to)) }
}

function useQuickSettings() {
  const { theme, sound } = useShop((s) => s.settings)
  const update = useShop((s) => s.updateSettings)
  return [
    {
      key: 'theme',
      label: theme === 'dark' ? 'Pakai tema terang' : 'Pakai tema gelap',
      icon: theme === 'dark' ? SunIcon : MoonIcon,
      run: () => update({ theme: theme === 'dark' ? 'light' : 'dark' }),
    },
    {
      key: 'sound',
      label: sound ? 'Matikan suara senar' : 'Nyalakan suara senar',
      icon: sound ? SpeakerHighIcon : SpeakerSlashIcon,
      run: () => update({ sound: !sound }),
    },
  ]
}

function TopBar({ quick, home }) {
  return (
    <header className="on-bar sticky top-0 z-30 bg-bar text-on-bar lg:hidden">
      <div className="flex h-14 items-center px-4">
        <NavLink to={home} className="wide flex min-h-11 items-center gap-2.5 text-2xl">
          <Vinyl className="size-8" />
          Senar
        </NavLink>
        <div className="ml-auto flex items-center">
          {quick.map((q) => (
            <button
              key={q.key}
              type="button"
              aria-label={q.label}
              title={q.label}
              onClick={q.run}
              className="grid size-11 place-items-center rounded-full text-on-bar-soft hover:bg-white/10 hover:text-white"
            >
              <q.icon weight="bold" size={20} aria-hidden="true" />
            </button>
          ))}
        </div>
      </div>
      <div aria-hidden="true" className="stripes h-1.5" />
    </header>
  )
}

function ThumbBar({ thumb, rest, onExit }) {
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  const inMenu = !thumb.some((t) => pathname.startsWith(t.to))
  return (
    <>
      <nav aria-label="Utama" className="on-bar fixed inset-x-0 bottom-0 z-30 bg-bar pb-[env(safe-area-inset-bottom)] text-on-bar lg:hidden">
        <ul className="grid grid-cols-5">
          {thumb.map((it) => (
            <li key={it.to}>
              <NavLink
                to={it.to}
                className={({ isActive }) =>
                  clsx(
                    'slim relative flex h-16 flex-col items-center justify-center gap-0.5 border-t-[3px] text-[13px]',
                    isActive ? 'border-amber font-bold text-white' : 'border-transparent text-on-bar-soft',
                  )
                }
              >
                <it.icon weight="bold" size={22} aria-hidden="true" />
                {it.label}
                {it.n > 0 && (
                  <span className="absolute left-1/2 top-1 ml-2 grid h-5 min-w-5 place-items-center rounded-full bg-amber px-1 text-[12px] font-bold text-coal">
                    {it.n}
                    <span className="sr-only"> menunggu</span>
                  </span>
                )}
              </NavLink>
            </li>
          ))}
          <li>
            <button
              type="button"
              onClick={() => setOpen(true)}
              aria-haspopup="dialog"
              className={clsx(
                'slim flex h-16 w-full flex-col items-center justify-center gap-0.5 border-t-[3px] text-[13px]',
                inMenu ? 'border-amber font-bold text-white' : 'border-transparent text-on-bar-soft',
              )}
            >
              <ListIcon weight="bold" size={22} aria-hidden="true" />
              Menu
            </button>
          </li>
        </ul>
      </nav>
      {open && (
        <Dialog title="Menu" side width={320} onClose={() => setOpen(false)}>
          {(close) => (
            <ul className="-mx-2">
              {rest.map((it) => (
                <li key={it.to}>
                  <NavLink
                    to={it.to}
                    onClick={close}
                    className={({ isActive }) =>
                      clsx('flex min-h-13 items-center gap-3 rounded-ctl px-3 text-lg', isActive ? 'bg-pine font-bold text-on-pine' : 'hover:bg-sunken')
                    }
                  >
                    <it.icon weight="bold" size={22} aria-hidden="true" />
                    {it.label}
                  </NavLink>
                </li>
              ))}
              <li className="mt-4 px-1">
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false)
                    onExit()
                  }}
                  className="flex min-h-13 w-full items-center justify-center gap-3 rounded-full bg-sienna text-lg font-semibold text-white"
                >
                  <SignOutIcon weight="bold" size={22} aria-hidden="true" />
                  Keluar
                </button>
              </li>
            </ul>
          )}
        </Dialog>
      )}
    </>
  )
}

export default function Shell() {
  const account = useAccount()
  // Someone without staff rights only ever sees the message from the page guard, not the shop's menu.
  if (!can(account, 'pesanan'))
    return (
      <main>
        <Outlet />
      </main>
    )
  return <StaffShell account={account} />
}

function StaffShell({ account }) {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const shift = useShop((s) => s.shift)
  const signOut = useShop((s) => s.signOut)
  const menu = useMenu(account)
  const isAdmin = can(account, 'monitor')
  const quick = useQuickSettings()
  const [leaving, setLeaving] = useState(false)

  useEffect(() => {
    const name = ALL.find((i) => pathname.startsWith(i.to))?.label
    document.title = name ? `${name} | Senar` : 'Senar'
    window.scrollTo(0, 0)
  }, [pathname])

  // A cashier always works inside a shift, so the drawer never fills up without an owner.
  if (!shift && !isAdmin) return <Navigate to="/buka-kasir" replace />

  return (
    <div className="min-h-dvh pb-[calc(4rem+env(safe-area-inset-bottom))] lg:flex lg:pb-0">
      <a href="#isi" className="sr-only z-50 rounded-ctl bg-pine p-3 text-on-pine focus:not-sr-only focus:fixed focus:left-3 focus:top-3">
        Lewati navigasi
      </a>
      <TopBar quick={quick} home={menu.thumb[0].to} />
      <Sidebar account={account} home={menu.thumb[0].to} groups={menu.groups} quick={quick} onExit={() => setLeaving(true)} />
      <main id="isi" tabIndex={-1} className="min-w-0 outline-none lg:flex-1">
        <StorageWarning />
        <Suspense fallback={<Loading />}>
          <motion.div key={pathname} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.18 }}>
            <Outlet />
          </motion.div>
        </Suspense>
      </main>
      <ThumbBar thumb={menu.thumb} rest={menu.rest} onExit={() => setLeaving(true)} />
      {leaving && !isAdmin && <ExitDialog onClose={() => setLeaving(false)} />}
      {leaving && isAdmin && (
        <Confirm
          title="Keluar dari akun penjual?"
          body={shift ? `Shift ${shift.cashier} tetap berjalan. Hanya akun Anda di tab ini yang keluar.` : 'Data toko tetap tersimpan. Anda perlu masuk lagi untuk memantau.'}
          action="Keluar"
          onConfirm={() => {
            navigate('/masuk')
            signOut()
          }}
          onClose={() => setLeaving(false)}
        />
      )}
      <NewOrderBell />
      <Flights />
      <Toasts />
    </div>
  )
}
