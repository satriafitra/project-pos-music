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
  SignOutIcon,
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
import Sidebar from './Sidebar'
import Strings from './Strings'
import Vinyl from './Vinyl'
import ExitDialog from '../features/shift/ExitDialog'
import StorageWarning from './StorageWarning'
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
    ],
  },
  {
    label: 'Atur',
    items: [
      { to: '/shift', label: 'Shift', icon: VaultIcon },
      { to: '/pengaturan', label: 'Pengaturan', icon: GearSixIcon },
    ],
  },
]
const ALL = GROUPS.flatMap((g) => g.items)
const THUMB = ALL.slice(0, 4)

const TITLES = { '/kredit-foto': 'Kredit foto' }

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

function TopBar({ quick }) {
  return (
    <header className="on-bar sticky top-0 z-30 bg-bar text-on-bar lg:hidden">
      <div className="flex h-14 items-center px-4">
        <NavLink to="/kasir" className="wide flex min-h-11 items-center gap-2.5 text-2xl">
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

function ThumbBar({ onExit }) {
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
                    isActive ? 'border-amber font-bold text-white' : 'border-transparent text-on-bar-soft',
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
              {ALL.slice(4).map((it) => (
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
  const quick = useQuickSettings()
  const [leaving, setLeaving] = useState(false)

  useEffect(() => {
    const name = ALL.find((i) => pathname.startsWith(i.to))?.label ?? TITLES[pathname]
    document.title = name ? `${name} | Senar` : 'Senar'
    window.scrollTo(0, 0)
  }, [pathname])

  if (!shift) return <Navigate to="/" replace state={{ from: pathname }} />

  return (
    <div className="min-h-dvh pb-[calc(4rem+env(safe-area-inset-bottom))] lg:flex lg:pb-0">
      <a href="#isi" className="sr-only z-50 rounded-ctl bg-pine p-3 text-on-pine focus:not-sr-only focus:fixed focus:left-3 focus:top-3">
        Lewati navigasi
      </a>
      <TopBar quick={quick} />
      <Sidebar groups={GROUPS} quick={quick} onExit={() => setLeaving(true)} />
      <main id="isi" tabIndex={-1} className="min-w-0 outline-none lg:flex-1">
        <StorageWarning />
        <Suspense fallback={<Loading />}>
          <motion.div key={pathname} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.18 }}>
            <Outlet />
          </motion.div>
        </Suspense>
      </main>
      <ThumbBar onExit={() => setLeaving(true)} />
      {leaving && <ExitDialog onClose={() => setLeaving(false)} />}
      <Flights />
      <Toasts />
    </div>
  )
}
