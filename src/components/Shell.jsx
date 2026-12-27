import { Suspense, useEffect, useState } from 'react'
import { NavLink, Navigate, Outlet, useLocation } from 'react-router-dom'
import { motion } from 'motion/react'
import {
  CashRegisterIcon,
  ChartBarIcon,
  GearSixIcon,
  GuitarIcon,
  ListIcon,
  MoonIcon,
  ReceiptIcon,
  SpeakerHighIcon,
  SpeakerSlashIcon,
  SunIcon,
  UsersIcon,
  VaultIcon,
  WrenchIcon,
  PianoKeysIcon,
} from '@phosphor-icons/react'
import clsx from 'clsx'
import { Dialog } from './ui'
import { Flights, Toasts } from './Overlay'
import Strings from './Strings'
import { useShop } from '../store/useShop'

const GROUPS = [
  {
    label: 'Jual',
    items: [
      { to: '/kasir', label: 'Kasir', icon: CashRegisterIcon },
      { to: '/transaksi', label: 'Transaksi', icon: ReceiptIcon },
      { to: '/servis', label: 'Servis', icon: WrenchIcon },
    ],
  },
  {
    label: 'Toko',
    items: [
      { to: '/produk', label: 'Produk', icon: GuitarIcon },
      { to: '/pelanggan', label: 'Pelanggan', icon: UsersIcon },
    ],
  },
  {
    label: 'Pantau',
    items: [
      { to: '/ringkasan', label: 'Ringkasan', icon: PianoKeysIcon },
      { to: '/laporan', label: 'Laporan', icon: ChartBarIcon },
      { to: '/shift', label: 'Shift', icon: VaultIcon },
    ],
  },
]
const ALL = GROUPS.flatMap((g) => g.items)
const THUMB = ALL.slice(0, 4)

const TITLES = { '/pengaturan': 'Pengaturan', '/kredit-foto': 'Kredit foto' }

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

function TopBar() {
  const quick = useQuickSettings()
  const shift = useShop((s) => s.shift)
  return (
    <motion.header layoutRoot className="on-bar sticky top-0 z-30 bg-bar text-on-bar">
      <div className="flex h-14 items-stretch gap-5 px-4 lg:h-16 xl:gap-7 xl:px-6">
        <NavLink to="/kasir" className="wide flex items-center text-xl">
          Senar
        </NavLink>
        <nav aria-label="Utama" className="hidden min-w-0 items-stretch lg:flex">
          {GROUPS.map((g, gi) => (
            <ul key={g.label} aria-label={g.label} className={clsx('flex items-stretch', gi && 'ml-3 border-l border-white/15 pl-3')}>
              {g.items.map((it) => (
                <li key={it.to} className="flex">
                  <NavLink
                    to={it.to}
                    className={({ isActive }) =>
                      clsx(
                        'relative flex items-center gap-2 px-2.5 text-[15px] transition-colors xl:px-3',
                        isActive ? 'font-bold text-white' : 'font-medium text-on-bar-soft hover:text-white',
                      )
                    }
                  >
                    {({ isActive }) => (
                      <>
                        {it.label}
                        {isActive && (
                          <motion.span
                            layoutId="active-string"
                            className="absolute inset-x-2 bottom-0 h-[3px] bg-surf"
                            transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                          />
                        )}
                      </>
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>
          ))}
        </nav>
        <div className="ml-auto flex items-center">
          <span className="slim mr-2 hidden text-sm text-on-bar-soft sm:block">
            {shift ? `Kasir: ${shift.cashier}` : ''}
          </span>
          {quick.map((q) => (
            <button
              key={q.key}
              type="button"
              aria-label={q.label}
              title={q.label}
              onClick={q.run}
              className="grid size-11 place-items-center rounded-ctl text-on-bar-soft hover:bg-white/10 hover:text-white"
            >
              <q.icon weight="bold" size={20} aria-hidden="true" />
            </button>
          ))}
          <NavLink
            to="/pengaturan"
            aria-label="Pengaturan"
            title="Pengaturan"
            className={({ isActive }) =>
              clsx('hidden size-11 place-items-center rounded-ctl hover:bg-white/10 hover:text-white lg:grid', isActive ? 'text-surf' : 'text-on-bar-soft')
            }
          >
            <GearSixIcon weight="bold" size={20} aria-hidden="true" />
          </NavLink>
        </div>
      </div>
    </motion.header>
  )
}

function ThumbBar() {
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  const inMenu = !THUMB.some((t) => pathname.startsWith(t.to))
  return (
    <>
      <nav aria-label="Utama" className="on-bar fixed inset-x-0 bottom-0 z-30 bg-bar pb-[env(safe-area-inset-bottom)] text-on-bar lg:hidden">
        <ul className="grid grid-cols-5">
          {THUMB.map((it) => (
            <li key={it.to}>
              <NavLink
                to={it.to}
                className={({ isActive }) =>
                  clsx(
                    'slim flex h-16 flex-col items-center justify-center gap-0.5 border-t-[3px] text-[13px]',
                    isActive ? 'border-surf font-bold text-white' : 'border-transparent text-on-bar-soft',
                  )
                }
              >
                <it.icon weight="bold" size={22} aria-hidden="true" />
                {it.label}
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
                inMenu ? 'border-surf font-bold text-white' : 'border-transparent text-on-bar-soft',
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
              {[...ALL.slice(4), { to: '/pengaturan', label: 'Pengaturan', icon: GearSixIcon }].map((it) => (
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
            </ul>
          )}
        </Dialog>
      )}
    </>
  )
}

function Loading() {
  return (
    <div role="status" className="flex h-[60vh] flex-col items-center justify-center gap-4 text-soft">
      <Strings trigger={1} strum className="w-40" />
      Membuka halaman
    </div>
  )
}

export default function Shell() {
  const { pathname } = useLocation()
  const shift = useShop((s) => s.shift)

  useEffect(() => {
    const name = ALL.find((i) => pathname.startsWith(i.to))?.label ?? TITLES[pathname]
    document.title = name ? `${name} | Senar` : 'Senar'
    window.scrollTo(0, 0)
  }, [pathname])

  if (!shift) return <Navigate to="/" replace state={{ from: pathname }} />

  return (
    <div className="min-h-dvh pb-[calc(4rem+env(safe-area-inset-bottom))] lg:pb-0">
      <a href="#isi" className="sr-only z-50 rounded-ctl bg-pine p-3 text-on-pine focus:not-sr-only focus:fixed focus:left-3 focus:top-3">
        Lewati navigasi
      </a>
      <TopBar />
      <main id="isi" tabIndex={-1} className="outline-none">
        <Suspense fallback={<Loading />}>
          <motion.div key={pathname} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.18 }}>
            <Outlet />
          </motion.div>
        </Suspense>
      </main>
      <ThumbBar />
      <Flights />
      <Toasts />
    </div>
  )
}
